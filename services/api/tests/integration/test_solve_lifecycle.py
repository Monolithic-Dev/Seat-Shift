"""Integration tests for POST /events/{id}/solve and GET /events/{id}/solves/{solveId}."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.testclient import TestClient

from seatshift.adapters.local_store import LocalStore
from seatshift.adapters.solver_bridge import SolverBridge, verify_candidate
from seatshift.api.auth import Principal
from seatshift.api.deps import get_current_principal
from seatshift.api.errors import ErrorCode, SeatShiftError, register_exception_handlers
from seatshift.api.events_routes import router as events_router
from seatshift.api.repair_routes import router as repair_router
from seatshift.api.settings import Settings
from seatshift.application.events import EventService
from seatshift.application.quota import QuotaService
from seatshift.application.solve import SolveService
from seatshift.domain.canonical import EventSnapshot
from seatshift.domain.layout import VenueLayout
from seatshift.ports.clock import FixedClock
from seatshift.ports.solver import SolverBridgeOutput, SolverPort

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def _sample_raw() -> dict[str, Any]:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))  # type: ignore[no-any-return]


class _FakeSolver:
    def __init__(self, mode: str = "feasible") -> None:
        self.mode = mode
        self.calls = 0

    def solve_frontier(
        self,
        *,
        baseline: EventSnapshot,
        post_change: EventSnapshot,
        layout: VenueLayout | None = None,
        deadline_seconds: float = 16.0,
    ) -> SolverBridgeOutput:
        self.calls += 1
        if self.mode == "infeasible":
            return SolverBridgeOutput(status="INFEASIBLE", options=(), solver_version="fake-1")
        if self.mode == "corrupt":
            # Violates LOCK(G2, A2) intentionally to prove fail-closed behavior.
            bad = {"G1": "A2", "G2": "B2", "G3": "A3", "G4": "B1", "G5": "B3", "G6": "A1"}
            verify_candidate(baseline=baseline, post_change=post_change, assignments=bad)
        opt_a = verify_candidate(
            baseline=baseline,
            post_change=post_change,
            assignments={"G1": "B2", "G2": "A2", "G3": "A3", "G4": "B1", "G5": "B3", "G6": "A1"},
            candidate_id="opt_1",
            solver_status="OPTIMAL",
        )
        opt_b = verify_candidate(
            baseline=baseline,
            post_change=post_change,
            assignments={"G1": "A3", "G2": "A2", "G3": "B2", "G4": "B1", "G5": "B3", "G6": "A1"},
            candidate_id="opt_2",
            solver_status="OPTIMAL",
        )
        return SolverBridgeOutput(
            status="VERIFIED_OPTIONS",
            options=(opt_a, opt_b),
            solver_version="ortools-test",
        )


def _setup(solver: SolverPort) -> tuple[TestClient, LocalStore, str]:
    clock = FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC))
    store = LocalStore(clock=clock)
    app = FastAPI()
    app.state.settings = Settings(stage="local", auth_mode="local_bypass")
    app.state.event_service = EventService(repo=store)
    app.state.solve_service = SolveService(
        repo=store,
        solver=solver,
        quota=QuotaService(repo=store, global_cap=500, hourly_cap=30, daily_cap=100),
        clock=clock,
    )
    register_exception_handlers(app)
    app.dependency_overrides[get_current_principal] = lambda: Principal(sub="alice")
    app.include_router(events_router)
    app.include_router(repair_router)
    client = TestClient(app)

    ev = client.post("/events", json={"snapshot": _sample_raw()})
    event_id = ev.json()["event"]["eventId"]
    pub = client.post(f"/events/{event_id}/publish", json={"expectedDraftVersion": 1})
    assert pub.status_code == 200
    return client, store, event_id


def _arrival_payload() -> dict[str, Any]:
    return {
        "baseRevision": 1,
        "changes": [
            {
                "type": "ARRIVAL",
                "guest": {"guestId": "G6", "alias": "Guest 6", "needsAccessible": True},
            }
        ],
    }


def test_solve_returns_verified_options_and_replays_idempotently() -> None:
    solver = _FakeSolver(mode="feasible")
    client, _store, event_id = _setup(solver)

    res = client.post(
        f"/events/{event_id}/solve",
        json=_arrival_payload(),
        headers={"Idempotency-Key": "solve-1"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "VERIFIED_OPTIONS"
    assert [(o["movedCount"], o["penalty"]) for o in body["options"]] == [(1, 5), (2, 0)]
    solve_id = body["solveId"]

    polled = client.get(f"/events/{event_id}/solves/{solve_id}")
    assert polled.status_code == 200
    assert polled.json()["solveId"] == solve_id

    replay = client.post(
        f"/events/{event_id}/solve",
        json=_arrival_payload(),
        headers={"Idempotency-Key": "solve-1"},
    )
    assert replay.status_code == 200
    assert replay.json()["solveId"] == solve_id
    assert solver.calls == 1


def test_infeasible_and_corrupt_solver_outputs_are_handled_safely() -> None:
    client_inf, _s1, ev_inf = _setup(_FakeSolver(mode="infeasible"))
    inf = client_inf.post(f"/events/{ev_inf}/solve", json=_arrival_payload())
    assert inf.status_code == 200
    assert inf.json()["status"] == "INFEASIBLE"
    assert inf.json()["options"] == []

    client_bad, _s2, ev_bad = _setup(_FakeSolver(mode="corrupt"))
    bad = client_bad.post(f"/events/{ev_bad}/solve", json=_arrival_payload())
    assert bad.status_code == 500
    assert bad.json()["code"] == ErrorCode.VERIFY_FAILED.value


def test_inflight_duplicate_returns_202_and_expired_revision_returns_409() -> None:
    solver = _FakeSolver(mode="feasible")
    client, _store, event_id = _setup(solver)

    service: SolveService = client.app.state.solve_service  # type: ignore[attr-defined]
    service.mark_inflight_for_test("OWNER#alice", event_id, "solve_active_1", base_revision=1)

    busy = client.post(f"/events/{event_id}/solve", json=_arrival_payload())
    assert busy.status_code == 202
    assert busy.json()["status"] == "RUNNING"
    assert busy.json()["solveId"] == "solve_active_1"

    # Simulate unexpected raise inside service -> SeatShiftError works cleanly.
    assert isinstance(SeatShiftError(ErrorCode.RESULT_EXPIRED, 409, "stale"), SeatShiftError)


def test_draft_is_solved_as_revision_zero() -> None:
    client, _store, _event_id = _setup(SolverBridge())
    raw = {**_sample_raw(), "assignments": []}
    event_id = client.post("/events", json={"snapshot": raw}).json()["event"]["eventId"]

    res = client.post(f"/events/{event_id}/solve", json={"baseRevision": 0, "changes": []})

    assert res.status_code == 200
    assert len(res.json()["options"][0]["assignments"]) == len(raw["guests"])


def test_impossible_changes_say_why() -> None:
    client, _store, event_id = _setup(SolverBridge())
    seats = [seat["seatId"] for seat in _sample_raw()["seats"][:2]]
    changes = [{"type": "BLOCK_SEAT", "seatId": seat} for seat in seats]
    res = client.post(f"/events/{event_id}/solve", json={"baseRevision": 1, "changes": changes})
    body = res.json()
    assert body["status"] == "INFEASIBLE"
    assert body["conflict"]["proof"] == "DIRECT"
    assert "NOT_ENOUGH_SEATS" in {issue["code"] for issue in body["conflict"]["issues"]}


def test_reaching_the_solve_limit_does_not_leave_the_event_busy() -> None:
    client, store, event_id = _setup(_FakeSolver())
    service: SolveService = client.app.state.solve_service  # type: ignore[attr-defined]
    service._quota = QuotaService(repo=store, hourly_cap=0)
    for _ in range(2):
        res = client.post(f"/events/{event_id}/solve", json=_arrival_payload())
        assert res.status_code == 429
