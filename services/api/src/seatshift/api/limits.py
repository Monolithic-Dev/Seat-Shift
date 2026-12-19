"""HTTP payload size limit middleware enforcing 200 KiB request / 400 KiB response caps."""

from __future__ import annotations

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response
from starlette.types import ASGIApp

from seatshift.api.errors import ErrorCode, error_response


class PayloadLimitMiddleware(BaseHTTPMiddleware):
    """Reject oversized request and response bodies before Lambda serialization."""

    def __init__(
        self,
        app: ASGIApp,
        *,
        max_request_bytes: int = 204_800,
        max_response_bytes: int = 409_600,
    ) -> None:
        super().__init__(app)
        self.max_request_bytes = max_request_bytes
        self.max_response_bytes = max_response_bytes

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        content_length = request.headers.get("content-length")
        if content_length is not None:
            try:
                declared = int(content_length)
            except ValueError:
                return error_response(
                    request,
                    ErrorCode.INVALID_INPUT,
                    400,
                    "Invalid Content-Length header.",
                )
            if declared > self.max_request_bytes:
                return error_response(
                    request,
                    ErrorCode.PAYLOAD_TOO_LARGE,
                    413,
                    f"Request body exceeds {self.max_request_bytes} bytes.",
                )

        if request.method in {"POST", "PUT", "PATCH"}:
            body = await request.body()
            if len(body) > self.max_request_bytes:
                return error_response(
                    request,
                    ErrorCode.PAYLOAD_TOO_LARGE,
                    413,
                    f"Request body exceeds {self.max_request_bytes} bytes.",
                )

        response = await call_next(request)
        resp_length = response.headers.get("content-length")
        if resp_length is not None and resp_length.isdigit():
            if int(resp_length) > self.max_response_bytes:
                return error_response(
                    request,
                    ErrorCode.PAYLOAD_TOO_LARGE,
                    413,
                    f"Response body exceeds {self.max_response_bytes} bytes.",
                )
        return response
