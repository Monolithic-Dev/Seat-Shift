"""Contract tests for payload size limit middleware and Mangum Lambda handler."""

from __future__ import annotations

import json

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.testclient import TestClient

from seatshift.api.errors import register_exception_handlers
from seatshift.api.lambda_handler import handler
from seatshift.api.limits import PayloadLimitMiddleware


def _build_app(max_req: int = 204_800, max_resp: int = 409_600) -> FastAPI:
    app = FastAPI()
    app.add_middleware(
        PayloadLimitMiddleware,
        max_request_bytes=max_req,
        max_response_bytes=max_resp,
    )
    register_exception_handlers(app)

    @app.post("/echo")
    async def echo() -> dict[str, str]:
        return {"ok": "true"}

    @app.get("/huge")
    async def huge() -> JSONResponse:
        return JSONResponse({"data": "x" * (max_resp + 1024)})

    return app


def test_rejects_request_exceeding_200_kib() -> None:
    client = TestClient(_build_app())
    oversized = b"a" * 204_801

    response = client.post(
        "/echo",
        content=oversized,
        headers={"Content-Type": "application/json", "X-Request-Id": "req-413"},
    )

    assert response.status_code == 413
    body = response.json()
    assert body["code"] == "PAYLOAD_TOO_LARGE"
    assert body["requestId"] == "req-413"


def test_rejects_oversized_response_before_serialization() -> None:
    client = TestClient(_build_app(max_resp=1024))

    response = client.get("/huge", headers={"X-Request-Id": "req-resp-big"})

    assert response.status_code == 413
    body = response.json()
    assert body["code"] == "PAYLOAD_TOO_LARGE"
    assert body["requestId"] == "req-resp-big"


def test_request_within_limit_succeeds() -> None:
    client = TestClient(_build_app())

    response = client.post("/echo", json={"small": True})

    assert response.status_code == 200
    assert response.json() == {"ok": "true"}


def test_lambda_handler_serves_http_api_v2_health_event() -> None:
    event = {
        "version": "2.0",
        "routeKey": "GET /health",
        "rawPath": "/health",
        "rawQueryString": "",
        "headers": {"host": "api.seatshift.example", "x-request-id": "req-lambda-1"},
        "requestContext": {
            "accountId": "123456789012",
            "apiId": "api-id",
            "http": {
                "method": "GET",
                "path": "/health",
                "protocol": "HTTP/1.1",
                "sourceIp": "127.0.0.1",
                "userAgent": "pytest",
            },
            "requestId": "req-lambda-1",
            "routeKey": "GET /health",
            "stage": "$default",
            "time": "19/Dec/2026:10:00:00 +0000",
            "timeEpoch": 1797674400000,
        },
        "isBase64Encoded": False,
    }

    result = handler(event, None)

    assert result["statusCode"] == 200
    payload = json.loads(result["body"])
    assert payload["status"] == "ok"
    assert "version" in payload
