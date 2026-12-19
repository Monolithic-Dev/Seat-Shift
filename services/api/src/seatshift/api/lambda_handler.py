"""AWS Lambda HTTP API v2 ASGI entrypoint using Mangum."""

from __future__ import annotations

from typing import Any

from mangum import Mangum

from seatshift.api.main import app

_mangum = Mangum(app, lifespan="off")


def handler(event: dict[str, Any], context: Any) -> dict[str, Any]:
    """Invoke the SeatShift FastAPI application from AWS Lambda."""
    response: dict[str, Any] = _mangum(event, context)
    return response
