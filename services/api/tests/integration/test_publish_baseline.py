"""Integration tests for PUT /events/{id}/draft CAS and POST /events/{id}/publish."""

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


def _make_client(store: LocalStore) -> TestClient:
    app = FastAPI()
    app.state.settings = Settings(stage="local", auth_mode="local_bypass")
    app.state.event_service = EventService(repo=store)
    register_exception_handlers(app)
    app.dependency_overrides[get_current_principal] = lambda: Principal(sub="alice")
    app.include_router(events_router)
    return TestClient(app)


def test_update_draft_cas_and_publish_revision_1() -> None:
    store = LocalStore(clock=FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC)))
    client = _make_client(store)

    created = client.post("/events", json={"snapshot": _sample_raw()})
    assert created.status_code == 201
    event_id = created.json()["event"]["eventId"]

    updated_snap = _sample_raw()
    updated_snap["title"] = "Updated Winter Seating"
    upd = client.put(
        f"/events/{event_id}/draft",
        json={"expectedDraftVersion": 1, "snapshot": updated_snap},
    )
    assert upd.status_code == 200
    assert upd.json()["event"]["draftVersion"] == 2
    assert upd.json()["event"]["title"] == "Updated Winter Seating"

    stale = client.put(
        f"/events/{event_id}/draft",
        json={"expectedDraftVersion": 1, "snapshot": updated_snap},
    )
    assert stale.status_code == 409
    assert stale.json()["code"] == "STALE_REVISION"

    pub = client.post(
        f"/events/{event_id}/publish",
        json={"expectedDraftVersion": 2},
        headers={"Idempotency-Key": "pub-rev1"},
    )
    assert pub.status_code == 200
    assert pub.json()["event"]["status"] == "PUBLISHED"
    assert pub.json()["event"]["headRevision"] == 1

    pub_replay = client.post(
        f"/events/{event_id}/publish",
        json={"expectedDraftVersion": 2},
        headers={"Idempotency-Key": "pub-rev1"},
    )
    assert pub_replay.status_code == 200
    assert pub_replay.json()["event"]["headRevision"] == 1


def test_publish_rejects_invalid_baseline_snapshot() -> None:
    store = LocalStore(clock=FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC)))
    client = _make_client(store)

    invalid_snap = _sample_raw()
    # Guest G2 sits at non-accessible A2; mark needing accessible to violate baseline.
    invalid_snap["guests"][1]["needsAccessible"] = True
    created = client.post("/events", json={"snapshot": invalid_snap})
    assert created.status_code == 201
    event_id = created.json()["event"]["eventId"]

    pub = client.post(f"/events/{event_id}/publish", json={"expectedDraftVersion": 1})
    assert pub.status_code == 400
    assert pub.json()["code"] == "INVALID_INPUT"
