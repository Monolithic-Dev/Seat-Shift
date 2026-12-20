"""The services the running app builds from its settings."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from moto import mock_aws
from pydantic import ValidationError

from seatshift.api.auth import Principal
from seatshift.api.deps import get_current_principal
from seatshift.api.main import create_app
from seatshift.api.settings import Settings

SAMPLE = json.loads(
    (Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json").read_text("utf-8")
)


def _client(settings: Settings) -> TestClient:
    app = create_app(settings)
    app.dependency_overrides[get_current_principal] = lambda: Principal(sub="alice")
    return TestClient(app)


def test_local_app_creates_publishes_solves_commits_and_deletes() -> None:
    client = _client(Settings(stage="local", auth_mode="local_bypass"))
    event_id = client.post("/events", json={"snapshot": SAMPLE}).json()["event"]["eventId"]
    path = f"/events/{event_id}"
    assert client.post(f"{path}/publish", json={"expectedDraftVersion": 1}).status_code == 200

    arrival = {"guestId": "G6", "alias": "Guest 6", "needsAccessible": True}
    solved = client.post(
        f"{path}/solve",
        json={"baseRevision": 1, "changes": [{"type": "ARRIVAL", "guest": arrival}]},
    ).json()
    commit = {
        "solveId": solved["solveId"],
        "candidateId": solved["options"][0]["candidateId"],
        "expectedRevision": 1,
    }
    for replayed in (False, True):
        saved = client.post(f"{path}/commit", json=commit, headers={"Idempotency-Key": "c1"})
        assert saved.status_code == 200, saved.text
        assert saved.json()["replayed"] is replayed
    assert len(client.get(f"{path}/revisions").json()["items"]) == 2

    # Export needs a bucket; deleting does not.
    assert client.post(f"{path}/revisions/1/export").status_code == 503
    assert client.delete(path).json()["status"] == "DELETED"
    assert client.get("/events").json()["items"] == []


def test_deployed_app_without_a_table_never_falls_back_to_memory() -> None:
    assert _client(Settings(stage="dev")).get("/events").status_code == 503


@mock_aws
def test_table_name_selects_dynamodb() -> None:
    app = create_app(Settings(stage="dev", dynamodb_table_name="seatshift-dev"))
    assert type(app.state.event_service._repo).__name__ == "DynamoRepository"


def test_local_database_address_is_only_for_local_use() -> None:
    url = "http://localhost:8001"
    with pytest.raises(ValidationError):
        Settings(stage="prod", dynamodb_endpoint_url=url, dynamodb_table_name="t")
    with pytest.raises(ValidationError):
        Settings(stage="local", dynamodb_endpoint_url=url)
