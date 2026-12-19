"""Canonical OpenAPI error envelope and exception handlers."""

from __future__ import annotations

import re
import uuid
from enum import StrEnum

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from starlette.exceptions import HTTPException as StarletteHTTPException

_REQUEST_ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}$")


class ErrorCode(StrEnum):
    """Canonical error codes from docs/general/contracts/openapi.yaml."""

    INVALID_INPUT = "INVALID_INPUT"
    UNAUTHENTICATED = "UNAUTHENTICATED"
    FORBIDDEN = "FORBIDDEN"
    NOT_FOUND = "NOT_FOUND"
    STALE_REVISION = "STALE_REVISION"
    IDEMPOTENCY_MISMATCH = "IDEMPOTENCY_MISMATCH"
    REQUEST_IN_PROGRESS = "REQUEST_IN_PROGRESS"
    RATE_LIMITED = "RATE_LIMITED"
    VERIFY_FAILED = "VERIFY_FAILED"
    EXPORT_UNAVAILABLE = "EXPORT_UNAVAILABLE"
    FEATURE_DISABLED = "FEATURE_DISABLED"
    DEPENDENCY_UNAVAILABLE = "DEPENDENCY_UNAVAILABLE"
    RESULT_EXPIRED = "RESULT_EXPIRED"
    PAYLOAD_TOO_LARGE = "PAYLOAD_TOO_LARGE"
    INTERNAL_ERROR = "INTERNAL_ERROR"


class Issue(BaseModel):
    """Structured issue item inside Error envelope."""

    model_config = ConfigDict(extra="forbid", json_schema_serialization_defaults_required=True)

    code: str = Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")
    message: str = Field(max_length=400)
    refs: list[str] = Field(default_factory=list, max_length=20)


class ErrorEnvelope(BaseModel):
    """Canonical Error response schema."""

    model_config = ConfigDict(extra="forbid", json_schema_serialization_defaults_required=True)

    code: ErrorCode
    message: str = Field(max_length=500)
    requestId: str = Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")
    issues: list[Issue] = Field(default_factory=list, max_length=50)


class SeatShiftError(Exception):
    """Domain or application error mapped cleanly to HTTP responses."""

    def __init__(
        self,
        code: ErrorCode,
        status_code: int,
        message: str,
        issues: list[Issue] | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.status_code = status_code
        self.message = message[:500]
        self.issues = (issues or [])[:50]


def resolve_request_id(request: Request) -> str:
    """Return validated request ID from state/header or generate a new one."""
    state_id = getattr(request.state, "request_id", None)
    if isinstance(state_id, str) and _REQUEST_ID_RE.fullmatch(state_id):
        return state_id
    header_id = request.headers.get("x-request-id", "")
    if _REQUEST_ID_RE.fullmatch(header_id):
        return header_id
    return uuid.uuid4().hex


def error_response(
    request: Request,
    code: ErrorCode,
    status_code: int,
    message: str,
    issues: list[Issue] | None = None,
) -> JSONResponse:
    """Build a sanitized canonical JSON error response."""
    request_id = resolve_request_id(request)
    envelope = ErrorEnvelope(
        code=code,
        message=message[:500],
        requestId=request_id,
        issues=(issues or [])[:50],
    )
    return JSONResponse(
        status_code=status_code,
        content=envelope.model_dump(mode="json"),
        headers={"X-Request-Id": request_id},
    )


def _status_to_error_code(status_code: int) -> ErrorCode:
    mapping: dict[int, ErrorCode] = {
        400: ErrorCode.INVALID_INPUT,
        401: ErrorCode.UNAUTHENTICATED,
        403: ErrorCode.FORBIDDEN,
        404: ErrorCode.NOT_FOUND,
        409: ErrorCode.STALE_REVISION,
        413: ErrorCode.PAYLOAD_TOO_LARGE,
        422: ErrorCode.INVALID_INPUT,
        429: ErrorCode.RATE_LIMITED,
        503: ErrorCode.DEPENDENCY_UNAVAILABLE,
    }
    return mapping.get(status_code, ErrorCode.INTERNAL_ERROR)


def register_exception_handlers(app: FastAPI) -> None:
    """Install canonical, non-leaking exception handlers."""

    @app.exception_handler(SeatShiftError)
    async def handle_seatshift_error(request: Request, exc: SeatShiftError) -> JSONResponse:
        return error_response(
            request=request,
            code=exc.code,
            status_code=exc.status_code,
            message=exc.message,
            issues=exc.issues,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        issues: list[Issue] = []
        for err in exc.errors()[:50]:
            loc = "_".join(str(part) for part in err.get("loc", ())) or "body"
            safe_ref = re.sub(r"[^A-Za-z0-9_-]", "_", loc)[:64] or "body"
            issues.append(
                Issue(
                    code="VALIDATION_ERROR",
                    message=str(err.get("msg", "Invalid field"))[:400],
                    refs=[safe_ref],
                )
            )
        return error_response(
            request=request,
            code=ErrorCode.INVALID_INPUT,
            status_code=400,
            message="Request validation failed.",
            issues=issues,
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(request: Request, exc: StarletteHTTPException) -> JSONResponse:
        code = _status_to_error_code(exc.status_code)
        detail = exc.detail if isinstance(exc.detail, str) else "Request failed."
        return error_response(
            request=request,
            code=code,
            status_code=exc.status_code,
            message=detail,
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, _exc: Exception) -> JSONResponse:
        return error_response(
            request=request,
            code=ErrorCode.INTERNAL_ERROR,
            status_code=500,
            message="Internal server error.",
        )
