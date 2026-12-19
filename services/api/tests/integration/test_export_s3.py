"""Integration tests for deterministic S3 CSV/JSON exports and presigned TTL (T16, T21)."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.testclient import TestClient

from seatshift.adapters.local_store import LocalStore
from seatshift.adapters.s3_exports import S3ExportsAdapter
from seatshift.api.auth import Principal
from seatshift.api.deps import get_current_principal
from seatshift.api.errors import register_exception_handlers
from seatshift.api.events_routes import router as events_router
from seatshift.api.revision_routes import router as revision_router
from seatshift.api.settings import Settings
from seatshift.application.events import EventService
from seatshift.application.export import ExportService
from seatshift.application.revisions import RevisionService
from seatshift.ports.clock import FixedClock

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def _sample_raw() -> dict[str, Any]:
    return json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))  # type: ignore[no-any-return]


class _FakeS3:
    def __init__(self) -> None:
        self.puts: list[dict[str, Any]] = []
        self.presigns: list[dict[str, Any]] = []

    def put_object(self, **kwargs: Any) -> None:
        self.puts.append(kwargs)

    def generate_presigned_url(self, operation: str, Params: dict[str, Any], ExpiresIn: int) -> str:
        self.presigns.append({"op": operation, "params": Params, "expires": ExpiresIn})
        return f"https://seatshift-exports.s3.ap-south-1.amazonaws.com/{Params['Key']}?sig=ok"

    def list_objects_v2(self, **_kwargs: Any) -> dict[str, Any]:
        return {"Contents": []}

    def delete_objects(self, **_kwargs: Any) -> dict[str, Any]:
        return {}


def test_export_csv_and_json_neutralize_formulas_and_use_sse_s3() -> None:
    clock = FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC))
    store = LocalStore(clock=clock)
    fake_s3 = _FakeS3()
    storage = S3ExportsAdapter(client=fake_s3, bucket_name="seatshift-exports-dev")

    app = FastAPI()
    app.state.settings = Settings(stage="local", auth_mode="local_bypass")
    app.state.event_service = EventService(repo=store)
    app.state.revision_service = RevisionService(repo=store)
    app.state.export_service = ExportService(repo=store, storage=storage, clock=clock)
    register_exception_handlers(app)
    app.dependency_overrides[get_current_principal] = lambda: Principal(sub="alice")
    app.include_router(events_router)
    app.include_router(revision_router)
    client = TestClient(app)

    hostile = _sample_raw()
    hostile["guests"][0]["alias"] = "=HYPERLINK('http://evil')"
    ev = client.post("/events", json={"snapshot": hostile})
    event_id = ev.json()["event"]["eventId"]
    client.post(f"/events/{event_id}/publish", json={"expectedDraftVersion": 1})

    csv_resp = client.post(f"/events/{event_id}/revisions/1/export?format=csv")
    assert csv_resp.status_code == 200
    body = csv_resp.json()
    assert body["format"] == "csv"
    assert len(body["sha256"]) == 64
    assert body["downloadUrl"].startswith("https://")
    assert fake_s3.puts[0]["ServerSideEncryption"] == "AES256"
    assert fake_s3.presigns[0]["expires"] <= 300
    uploaded_csv = fake_s3.puts[0]["Body"].decode("utf-8")
    assert "'=HYPERLINK('http://evil')" in uploaded_csv

    json_resp = client.post(f"/events/{event_id}/revisions/1/export?format=json")
    assert json_resp.status_code == 200
    assert json_resp.json()["format"] == "json"
