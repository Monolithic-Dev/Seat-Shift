"""Integration tests for Event Draft CRUD slice (POST/GET /events, GET /events/{id})."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.testclient import TestClient

from seatshift.adapters.local_store import LocalStore
from seatshift.api.auth import Principal
from seatshift.api.deps import get_current_principal
from seatshift.api.errors import register_exception_handlers
from seatshift.api.events_routes import router as events_router
from seatshift.api.settings import Settings
from seatshift.application.events import EventService
from seatshift.ports.clock import FixedClock

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def _sample_raw() -> dict[str, Any]:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))  # type: ignore[no-any-return]


def _make_app(owner_sub: str, store: LocalStore) -> FastAPI:
    app = FastAPI()
    app.state.settings = Settings(stage="local", auth_mode="local_bypass")
    app.state.event_service = EventService(repo=store)
    register_exception_handlers(app)
    app.dependency_overrides[get_current_principal] = lambda: Principal(sub=owner_sub)
    app.include_router(events_router)
    return app


def test_create_list_get_events_with_idempotency_and_owner_isolation() -> None:
    store = LocalStore(clock=FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC)))
    alice = TestClient(_make_app("alice", store))
    bob = TestClient(_make_app("bob", store))
    payload = {"snapshot": _sample_raw()}

    created = alice.post("/events", json=payload, headers={"Idempotency-Key": "ev-create-1"})
    assert created.status_code == 201
    event_id = created.json()["event"]["eventId"]

    replayed = alice.post("/events", json=payload, headers={"Idempotency-Key": "ev-create-1"})
    assert replayed.status_code == 200
    assert replayed.json()["event"]["eventId"] == event_id

    listed_alice = alice.get("/events")
    assert listed_alice.status_code == 200
    assert [item["eventId"] for item in listed_alice.json()["items"]] == [event_id]

    detail_alice = alice.get(f"/events/{event_id}")
    assert detail_alice.status_code == 200
    assert len(detail_alice.json()["snapshotHash"]) == 64

    # Cross-tenant isolation: Bob sees zero events and gets 404 without leaking existence.
    listed_bob = bob.get("/events")
    assert listed_bob.status_code == 200
    assert listed_bob.json()["items"] == []
    assert bob.get(f"/events/{event_id}").status_code == 404


def test_create_event_rejects_idempotency_mismatch() -> None:
    store = LocalStore(clock=FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC)))
    alice = TestClient(_make_app("alice", store))
    snap_a = _sample_raw()
    snap_b = _sample_raw()
    snap_b["title"] = "Different Title"

    first = alice.post("/events", json={"snapshot": snap_a}, headers={"Idempotency-Key": "same-k"})
    assert first.status_code == 201

    conflict = alice.post(
        "/events", json={"snapshot": snap_b}, headers={"Idempotency-Key": "same-k"}
    )
    assert conflict.status_code == 409
    assert conflict.json()["code"] == "IDEMPOTENCY_MISMATCH"
