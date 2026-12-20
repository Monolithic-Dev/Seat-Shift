"""Saving the event form and the 3D hall through the API."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from seatshift.api.auth import Principal
from seatshift.api.deps import get_current_principal
from seatshift.api.errors import register_exception_handlers
from seatshift.api.events_routes import router as events_router
from seatshift.api.revision_routes import router as revision_router
from seatshift.api.settings import Settings
from seatshift.application.events import EventService
from seatshift.application.revisions import RevisionService
from seatshift.domain.canonical import parse_snapshot
from seatshift.ports.repository import RepositoryPort

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"
INFO = {
    "description": "Evening reception",
    "eventType": "WEDDING",
    "eventDate": "2027-02-14",
    "startTime": "18:00",
    "endTime": "00:30",
    "expectedGuests": 5,
    "templateId": "wedding-banquet",
}


def _load(name: str) -> dict[str, Any]:
    return json.loads((FIXTURES / name).read_text(encoding="utf-8"))  # type: ignore[no-any-return]


@pytest.fixture
def client(repo: RepositoryPort) -> TestClient:
    app = FastAPI()
    app.state.settings = Settings(stage="local", auth_mode="local_bypass")
    app.state.event_service = EventService(repo=repo)
    app.state.revision_service = RevisionService(repo=repo)
    register_exception_handlers(app)
    app.dependency_overrides[get_current_principal] = lambda: Principal(sub="alice")
    app.include_router(events_router)
    app.include_router(revision_router)
    return TestClient(app)


def _create(client: TestClient) -> str:
    body = {
        "snapshot": _load("six_seat_sample.json"),
        "info": INFO,
        "layout": _load("six_seat_layout.json"),
    }
    created = client.post("/events", json=body)
    assert created.status_code == 201, created.text
    return str(created.json()["event"]["eventId"])


def test_created_event_returns_its_info_and_layout(client: TestClient) -> None:
    event_id = _create(client)
    assert client.get("/events").json()["items"][0]["info"] == INFO

    layout = client.get(f"/events/{event_id}").json()["layout"]
    assert layout["tables"][0]["placement"]["x"] == -2.5
    assert layout["tables"][0]["environment"]["temperature"] == "WARM"
    assert [s["seatId"] for s in layout["seats"]] == ["A1", "A2", "A3", "B1", "B2", "B3"]


def test_moving_a_table_changes_the_layout_but_not_the_plan(client: TestClient) -> None:
    event_id = _create(client)
    before = client.get(f"/events/{event_id}").json()
    before["layout"]["tables"][0]["placement"]["x"] = -3.25
    saved = client.put(
        f"/events/{event_id}/draft",
        json={
            "expectedDraftVersion": 1,
            "snapshot": before["snapshot"],
            "layout": before["layout"],
        },
    )
    assert saved.status_code == 200, saved.text
    assert saved.json()["layout"]["tables"][0]["placement"]["x"] == -3.25
    assert saved.json()["snapshotHash"] == before["snapshotHash"]
    assert saved.json()["event"]["info"] == INFO


def test_draft_rejects_a_layout_that_no_longer_matches(client: TestClient) -> None:
    event_id = _create(client)
    snapshot = _load("six_seat_sample.json")
    snapshot["tables"].append({"tableId": "C", "label": "Table C", "capacity": 2})
    response = client.put(
        f"/events/{event_id}/draft", json={"expectedDraftVersion": 1, "snapshot": snapshot}
    )
    assert response.status_code == 400
    assert "TABLE_NOT_PLACED:C" in response.json()["message"]


def test_revisions_keep_the_layout_they_were_published_with(
    client: TestClient, repo: RepositoryPort
) -> None:
    event_id = _create(client)
    published = client.post(f"/events/{event_id}/publish", json={"expectedDraftVersion": 1})
    assert published.status_code == 200

    draft = published.json()
    draft["layout"]["tables"][0]["placement"]["x"] = 0
    client.put(
        f"/events/{event_id}/draft",
        json={"expectedDraftVersion": 1, "snapshot": draft["snapshot"], "layout": draft["layout"]},
    )
    repo.commit_revision(
        "OWNER#alice",
        event_id,
        expected_revision=1,
        snapshot=parse_snapshot(_load("six_seat_sample.json")),
        moved_count=0,
        penalty=0,
        candidate_id="opt_1",
    )
    for revision in (1, 2):
        detail = client.get(f"/events/{event_id}/revisions/{revision}").json()
        assert detail["layout"]["tables"][0]["placement"]["x"] == -2.5


def test_events_created_without_a_form_still_work(client: TestClient) -> None:
    created = client.post("/events", json={"snapshot": _load("six_seat_sample.json")})
    assert created.status_code == 201
    assert created.json()["layout"] is None
    assert created.json()["event"]["info"]["eventType"] == "OTHER"
