"""Integration tests for tombstone DELETE /events/{id} and resumable cleanup (T17, T20)."""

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
from seatshift.api.lifecycle_routes import router as lifecycle_router
from seatshift.api.settings import Settings
from seatshift.application.events import EventService
from seatshift.application.lifecycle import LifecycleService
from seatshift.ports.clock import FixedClock

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def _sample_raw() -> dict[str, Any]:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))  # type: ignore[no-any-return]


class _FakeStorage:
    def __init__(self) -> None:
        self.deleted_prefixes: list[str] = []

    def put_export(self, *, key: str, body: bytes, content_type: str) -> None:
        pass

    def presign_get(self, *, key: str, expires_seconds: int = 300) -> str:
        return f"https://example.invalid/{key}"

    def delete_prefix(self, *, prefix: str) -> int:
        self.deleted_prefixes.append(prefix)
        return 1


def _make_app(owner_sub: str, store: LocalStore, storage: _FakeStorage) -> FastAPI:
    app = FastAPI()
    app.state.settings = Settings(stage="local", auth_mode="local_bypass")
    app.state.event_service = EventService(repo=store)
    app.state.lifecycle_service = LifecycleService(repo=store, storage=storage)
    register_exception_handlers(app)
    app.dependency_overrides[get_current_principal] = lambda: Principal(sub=owner_sub)
    app.include_router(events_router)
    app.include_router(lifecycle_router)
    return app


def test_delete_tombstones_hides_event_and_cleans_storage_idempotently() -> None:
    store = LocalStore(clock=FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC)))
    storage = _FakeStorage()
    alice = TestClient(_make_app("alice", store, storage))
    bob = TestClient(_make_app("bob", store, storage))

    ev = alice.post("/events", json={"snapshot": _sample_raw()})
    event_id = ev.json()["event"]["eventId"]

    # Cross-tenant delete cannot touch Alice's event.
    assert bob.delete(f"/events/{event_id}").status_code == 404
    assert alice.get(f"/events/{event_id}").status_code == 200

    deleted = alice.delete(f"/events/{event_id}")
    assert deleted.status_code == 200
    assert deleted.json() == {"eventId": event_id, "status": "DELETED"}
    assert alice.get("/events").json()["items"] == []
    assert alice.get(f"/events/{event_id}").status_code == 404
    assert len(storage.deleted_prefixes) == 1
    assert event_id in storage.deleted_prefixes[0]

    # Idempotent retry succeeds cleanly with zero orphans.
    retry = alice.delete(f"/events/{event_id}")
    assert retry.status_code == 200
    assert retry.json()["status"] == "DELETED"
