"""Integration tests for atomic conditional commit and concurrent race safety (T14)."""

from __future__ import annotations

import json
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.testclient import TestClient

from seatshift.adapters.dynamodb.commit import build_commit_tx_items
from seatshift.adapters.local_store import LocalStore
from seatshift.adapters.solver_bridge import verify_candidate
from seatshift.api.auth import Principal
from seatshift.api.deps import get_current_principal
from seatshift.api.errors import register_exception_handlers
from seatshift.api.events_routes import router as events_router
from seatshift.api.repair_routes import router as repair_router
from seatshift.api.settings import Settings
from seatshift.application.commit import CommitService
from seatshift.application.events import EventService
from seatshift.application.quota import QuotaService
from seatshift.application.solve import SolveService
from seatshift.domain.canonical import EventSnapshot, parse_snapshot
from seatshift.domain.layout import VenueLayout
from seatshift.ports.clock import FixedClock
from seatshift.ports.solver import SolverBridgeOutput

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def _sample_raw() -> dict[str, Any]:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))  # type: ignore[no-any-return]


class _DeterministicSolver:
    def solve_frontier(
        self,
        *,
        baseline: EventSnapshot,
        post_change: EventSnapshot,
        layout: VenueLayout | None = None,
        deadline_seconds: float = 16.0,
    ) -> SolverBridgeOutput:
        opt_a = verify_candidate(
            baseline=baseline,
            post_change=post_change,
            assignments={"G1": "B2", "G2": "A2", "G3": "A3", "G4": "B1", "G5": "B3", "G6": "A1"},
            candidate_id="opt_1",
            solver_status="OPTIMAL",
        )
        return SolverBridgeOutput(
            status="VERIFIED_OPTIONS",
            options=(opt_a,),
            solver_version="ortools-test",
        )


def _setup() -> tuple[TestClient, LocalStore, str, str]:
    clock = FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC))
    store = LocalStore(clock=clock)
    solve_service = SolveService(
        repo=store,
        solver=_DeterministicSolver(),
        quota=QuotaService(repo=store, global_cap=500, hourly_cap=30, daily_cap=100),
        clock=clock,
    )
    app = FastAPI()
    app.state.settings = Settings(stage="local", auth_mode="local_bypass")
    app.state.event_service = EventService(repo=store)
    app.state.solve_service = solve_service
    app.state.commit_service = CommitService(repo=store, solves=solve_service, clock=clock)
    register_exception_handlers(app)
    app.dependency_overrides[get_current_principal] = lambda: Principal(sub="alice")
    app.include_router(events_router)
    app.include_router(repair_router)
    client = TestClient(app)

    ev = client.post("/events", json={"snapshot": _sample_raw()})
    event_id = ev.json()["event"]["eventId"]
    client.post(f"/events/{event_id}/publish", json={"expectedDraftVersion": 1})
    sol = client.post(
        f"/events/{event_id}/solve",
        json={
            "baseRevision": 1,
            "changes": [
                {
                    "type": "ARRIVAL",
                    "guest": {"guestId": "G6", "alias": "Guest 6", "needsAccessible": True},
                }
            ],
        },
    )
    assert sol.status_code == 200
    return client, store, event_id, sol.json()["solveId"]


def test_parallel_commit_race_allows_exactly_one_commit() -> None:
    client, _store, event_id, solve_id = _setup()

    def attempt(idx: int) -> int:
        resp = client.post(
            f"/events/{event_id}/commit",
            json={"solveId": solve_id, "candidateId": "opt_1", "expectedRevision": 1},
            headers={"Idempotency-Key": f"commit-race-{idx}"},
        )
        return resp.status_code

    with ThreadPoolExecutor(max_workers=4) as pool:
        statuses = sorted(pool.map(attempt, range(2)))

    assert statuses == [200, 409]


def test_commit_idempotent_replay_and_missing_candidate() -> None:
    client, _store, event_id, solve_id = _setup()

    bad = client.post(
        f"/events/{event_id}/commit",
        json={"solveId": solve_id, "candidateId": "opt_missing", "expectedRevision": 1},
    )
    assert bad.status_code == 404

    first = client.post(
        f"/events/{event_id}/commit",
        json={"solveId": solve_id, "candidateId": "opt_1", "expectedRevision": 1},
        headers={"Idempotency-Key": "commit-idem-1"},
    )
    assert first.status_code == 200
    assert first.json()["revision"]["revision"] == 2
    assert first.json()["replayed"] is False

    replay = client.post(
        f"/events/{event_id}/commit",
        json={"solveId": solve_id, "candidateId": "opt_1", "expectedRevision": 1},
        headers={"Idempotency-Key": "commit-idem-1"},
    )
    assert replay.status_code == 200
    assert replay.json()["revision"]["revision"] == 2
    assert replay.json()["replayed"] is True


def test_dynamo_commit_tx_builder_enforces_head_revision_condition() -> None:
    snap = parse_snapshot(_sample_raw())
    tx_items = build_commit_tx_items(
        table_name="seatshift-dev",
        owner_id="OWNER#alice",
        event_id="ev_1",
        expected_revision=1,
        new_revision=2,
        snapshot=snap,
        moved_count=1,
        penalty=5,
        candidate_id="opt_1",
        now="2026-12-19T12:00:00Z",
        idempotency_key="idem-1",
    )
    assert len(tx_items) == 4
    assert "headRevision = :expected" in tx_items[0]["Update"]["ConditionExpression"]
