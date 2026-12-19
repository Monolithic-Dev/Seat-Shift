"""Integration tests for GET /events/{id}/revisions and revision detail isolation."""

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
from seatshift.api.revision_routes import router as revision_router
from seatshift.api.settings import Settings
from seatshift.application.events import EventService
from seatshift.application.revisions import RevisionService
from seatshift.domain.canonical import parse_snapshot
from seatshift.ports.clock import FixedClock

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def _sample_raw() -> dict[str, Any]:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))  # type: ignore[no-any-return]


def _make_app(owner_sub: str, store: LocalStore) -> FastAPI:
    app = FastAPI()
    app.state.settings = Settings(stage="local", auth_mode="local_bypass")
    app.state.event_service = EventService(repo=store)
    app.state.revision_service = RevisionService(repo=store)
    register_exception_handlers(app)
    app.dependency_overrides[get_current_principal] = lambda: Principal(sub=owner_sub)
    app.include_router(events_router)
    app.include_router(revision_router)
    return app


def test_list_revisions_descending_with_cursor_and_owner_isolation() -> None:
    store = LocalStore(clock=FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC)))
    alice = TestClient(_make_app("alice", store))
    bob = TestClient(_make_app("bob", store))

    ev = alice.post("/events", json={"snapshot": _sample_raw()})
    event_id = ev.json()["event"]["eventId"]
    alice.post(f"/events/{event_id}/publish", json={"expectedDraftVersion": 1})

    snap = parse_snapshot(_sample_raw())
    for rev_num in range(1, 5):
        store.commit_revision(
            "OWNER#alice",
            event_id,
            expected_revision=rev_num,
            snapshot=snap,
            moved_count=rev_num,
            penalty=0,
            candidate_id=f"opt_{rev_num}",
        )

    page1 = alice.get(f"/events/{event_id}/revisions?limit=2")
    assert page1.status_code == 200
    assert [i["revision"] for i in page1.json()["items"]] == [5, 4]
    cursor = page1.json()["nextCursor"]
    assert cursor is not None

    page2 = alice.get(f"/events/{event_id}/revisions?limit=2&cursor={cursor}")
    assert page2.status_code == 200
    assert [i["revision"] for i in page2.json()["items"]] == [3, 2]

    detail = alice.get(f"/events/{event_id}/revisions/1")
    assert detail.status_code == 200
    assert detail.json()["revision"]["revision"] == 1
    assert detail.json()["revision"]["movedCount"] == 0

    assert bob.get(f"/events/{event_id}/revisions/1").status_code == 404
    assert alice.get(f"/events/{event_id}/revisions/99").status_code == 404
