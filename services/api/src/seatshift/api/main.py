"""FastAPI application entrypoint and liveness slice."""

from __future__ import annotations

from collections.abc import Awaitable, Callable
from typing import Any, Literal

from fastapi import APIRouter, FastAPI, Request, Response, Security
from fastapi.middleware.cors import CORSMiddleware
from fastapi.routing import APIRoute
from fastapi.security import HTTPBearer
from pydantic import BaseModel, ConfigDict, Field

from seatshift.api.errors import ErrorEnvelope, register_exception_handlers, resolve_request_id
from seatshift.api.events_routes import router as events_router
from seatshift.api.lifecycle_routes import router as lifecycle_router
from seatshift.api.limits import PayloadLimitMiddleware
from seatshift.api.repair_routes import router as repair_router
from seatshift.api.revision_routes import router as revisions_router
from seatshift.api.services import attach_services
from seatshift.api.settings import Settings

# Documents bearer auth in OpenAPI and adds Swagger's Authorize button. It never
# rejects a request: get_current_principal does the actual verification.
_bearer_docs = HTTPBearer(
    scheme_name="bearerAuth",
    bearerFormat="JWT",
    description="Cognito access token.",
    auto_error=False,
)

# Every failure uses ErrorEnvelope, and validation errors are 400. Declaring 4XX
# also stops FastAPI from documenting its default 422 HTTPValidationError body.
_ERROR_RESPONSES: dict[int | str, dict[str, Any]] = {
    "4XX": {"model": ErrorEnvelope, "description": "Request rejected"},
    "5XX": {"model": ErrorEnvelope, "description": "Server or dependency failure"},
}

_PROTECTED_ROUTERS: tuple[APIRouter, ...] = (
    events_router,
    repair_router,
    revisions_router,
    lifecycle_router,
)


def _camel_case_operation_id(route: APIRoute) -> str:
    """Turn create_event into createEvent, matching the contract's operationIds."""
    head, *tail = route.name.split("_")
    return head + "".join(part.capitalize() for part in tail)


class HealthResponse(BaseModel):
    """Canonical Health schema from docs/general/contracts/openapi.yaml."""

    model_config = ConfigDict(extra="forbid", json_schema_serialization_defaults_required=True)

    status: Literal["ok"] = "ok"
    version: str = Field(min_length=1, max_length=80)


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the SeatShift FastAPI application."""
    cfg = settings if settings is not None else Settings()
    is_local = cfg.stage == "local"
    app = FastAPI(
        title="SeatShift planning API",
        version=cfg.app_version,
        openapi_url="/openapi.json" if is_local else None,
        docs_url="/docs" if is_local else None,
        redoc_url=None,
        generate_unique_id_function=_camel_case_operation_id,
    )
    app.state.settings = cfg
    attach_services(app, cfg)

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

    for router in _PROTECTED_ROUTERS:
        app.include_router(
            router,
            dependencies=[Security(_bearer_docs)],
            responses=_ERROR_RESPONSES,
        )

    return app


app = create_app()
