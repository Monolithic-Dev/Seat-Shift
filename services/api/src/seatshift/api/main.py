"""FastAPI application entrypoint and liveness slice."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Literal

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field

from seatshift.api.errors import register_exception_handlers, resolve_request_id
from seatshift.api.limits import PayloadLimitMiddleware
from seatshift.api.settings import Settings


class HealthResponse(BaseModel):
    """Canonical Health schema from docs/general/contracts/openapi.yaml."""

    model_config = ConfigDict(extra="forbid")

    status: Literal["ok"] = "ok"
    version: str = Field(min_length=1, max_length=80)


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the SeatShift FastAPI application."""
    cfg = settings if settings is not None else Settings()
    app = FastAPI(
        title="SeatShift planning API",
        version=cfg.app_version,
        docs_url="/docs" if cfg.stage == "local" else None,
        redoc_url=None,
    )
    app.state.settings = cfg

    app.add_middleware(
        PayloadLimitMiddleware,
        max_request_bytes=cfg.max_request_bytes,
        max_response_bytes=cfg.max_response_bytes,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Idempotency-Key", "X-Request-Id"],
        expose_headers=["X-Request-Id"],
    )

    @app.middleware("http")
    async def attach_request_id(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        request_id = resolve_request_id(request)
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-Id"] = request_id
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "no-referrer")
        return response

    register_exception_handlers(app)

    @app.get("/health", response_model=HealthResponse, tags=["system"])
    async def health() -> HealthResponse:
        return HealthResponse(status="ok", version=cfg.app_version)

    return app


app = create_app()
