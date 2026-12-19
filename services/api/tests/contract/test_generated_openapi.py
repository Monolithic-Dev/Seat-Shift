"""The running app's OpenAPI document, which the web app generates its types from."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import yaml
from fastapi.testclient import TestClient

from seatshift.api.main import create_app
from seatshift.api.settings import Settings

REPO_ROOT = Path(__file__).resolve().parents[4]
CONTRACT_PATH = REPO_ROOT / "docs" / "general" / "contracts" / "openapi.yaml"

# Optional P1 feature with no route yet.
NOT_IMPLEMENTED = {"draftRules"}


def _served_spec() -> dict[str, Any]:
    client = TestClient(create_app(Settings(stage="local")))
    response = client.get("/openapi.json")
    assert response.status_code == 200
    spec: dict[str, Any] = response.json()
    return spec


def _operations(spec: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {
        op["operationId"]: op
        for path_item in spec["paths"].values()
        for op in path_item.values()
        if isinstance(op, dict) and "operationId" in op
    }


def test_served_operation_ids_match_contract() -> None:
    contract = yaml.safe_load(CONTRACT_PATH.read_text(encoding="utf-8"))
    assert set(_operations(_served_spec())) == set(_operations(contract)) - NOT_IMPLEMENTED


def test_served_spec_documents_real_errors_and_bearer_auth() -> None:
    spec = _served_spec()
    schemas = spec["components"]["schemas"]
    assert "HTTPValidationError" not in schemas
    assert set(schemas["ErrorEnvelope"]["required"]) == {"code", "message", "requestId", "issues"}
    for operation_id, op in _operations(spec).items():
        if operation_id == "health":
            assert "security" not in op
            continue
        assert op["security"] == [{"bearerAuth": []}], operation_id
        assert "422" not in op["responses"], operation_id
        for status in ("4XX", "5XX"):
            schema = op["responses"][status]["content"]["application/json"]["schema"]
            assert schema == {"$ref": "#/components/schemas/ErrorEnvelope"}, operation_id


def test_docs_are_served_only_locally() -> None:
    local = TestClient(create_app(Settings(stage="local")))
    deployed = TestClient(create_app(Settings(stage="prod")))
    for path in ("/docs", "/openapi.json"):
        assert local.get(path).status_code == 200
        assert deployed.get(path).status_code == 404


def test_event_routes_reject_missing_token() -> None:
    client = TestClient(create_app(Settings(stage="local")))
    response = client.get("/events")
    assert response.status_code == 401
    assert response.json()["code"] == "UNAUTHENTICATED"
