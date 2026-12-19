"""Tests for FastAPI settings guards, /health slice, and error envelope."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.main import create_app
from seatshift.api.settings import Settings


def test_health_returns_canonical_shape_and_request_id() -> None:
    app = create_app(Settings(stage="local", app_version="0.1.0"))
    client = TestClient(app)

    response = client.get("/health", headers={"X-Request-Id": "req-health-1"})

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "version": "0.1.0"}
    assert response.headers["x-request-id"] == "req-health-1"
    assert response.headers["x-content-type-options"] == "nosniff"


def test_invalid_request_id_header_is_replaced() -> None:
    app = create_app(Settings(stage="local"))
    client = TestClient(app)

    response = client.get("/health", headers={"X-Request-Id": "bad id!!\n"})

    assert response.status_code == 200
    request_id = response.headers["x-request-id"]
    assert len(request_id) == 32
    assert request_id.isalnum()


def test_local_bypass_forbidden_outside_local_stage() -> None:
    with pytest.raises(ValueError, match="local_bypass"):
        Settings(stage="dev", auth_mode="local_bypass")


def test_local_bypass_forbidden_in_aws_lambda_runtime(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("AWS_LAMBDA_FUNCTION_NAME", "seatshift-api-dev")
    with pytest.raises(ValueError, match="local_bypass"):
        Settings(stage="local", auth_mode="local_bypass")


def test_seatshift_error_maps_to_canonical_envelope() -> None:
    app = create_app(Settings(stage="local"))

    @app.get("/boom")
    async def boom() -> None:
        raise SeatShiftError(ErrorCode.FORBIDDEN, 403, "Access denied.")

    client = TestClient(app)
    response = client.get("/boom", headers={"X-Request-Id": "req-403"})

    assert response.status_code == 403
    assert response.json() == {
        "code": "FORBIDDEN",
        "message": "Access denied.",
        "requestId": "req-403",
        "issues": [],
    }


def test_unexpected_exception_does_not_leak_traceback() -> None:
    app = create_app(Settings(stage="local"))

    @app.get("/crash")
    async def crash() -> None:
        raise RuntimeError("secret database password leaked")

    client = TestClient(app, raise_server_exceptions=False)
    response = client.get("/crash", headers={"X-Request-Id": "req-500"})

    assert response.status_code == 500
    body = response.json()
    assert body["code"] == "INTERNAL_ERROR"
    assert body["message"] == "Internal server error."
    assert body["requestId"] == "req-500"
    assert "secret" not in response.text
