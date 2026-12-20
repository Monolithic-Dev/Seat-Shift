"""FastAPI dependency providers for authentication and typed settings."""

from __future__ import annotations

import os

from fastapi import Request

from seatshift.api.auth import ClerkJwtVerifier, CognitoJwtVerifier, Principal
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.settings import Settings


def get_settings(request: Request) -> Settings:
    """Return validated application settings attached to app state."""
    cfg: Settings = request.app.state.settings
    return cfg


def get_current_principal(request: Request) -> Principal:
    """Extract and verify caller Principal strictly from verified bearer JWT."""
    cfg = get_settings(request)
    if cfg.auth_mode == "local_bypass":
        if cfg.stage != "local" or os.getenv("AWS_LAMBDA_FUNCTION_NAME"):
            raise SeatShiftError(
                ErrorCode.UNAUTHENTICATED, 401, "Local auth bypass is forbidden in this runtime."
            )
        return Principal(sub="local-dev")

    auth_header = request.headers.get("authorization", "")
    parts = auth_header.split(" ", 1)
    if len(parts) != 2 or parts[0].lower() != "bearer" or not parts[1].strip():
        raise SeatShiftError(ErrorCode.UNAUTHENTICATED, 401, "Missing bearer token.")
    token = parts[1].strip()

    verifier: CognitoJwtVerifier | ClerkJwtVerifier | None = getattr(
        request.app.state, "jwt_verifier", None
    )
    if cfg.auth_mode == "clerk":
        if not cfg.clerk_issuer:
            raise SeatShiftError(
                ErrorCode.DEPENDENCY_UNAVAILABLE, 503, "Clerk authentication is not configured."
            )
        if verifier is None or not isinstance(verifier, ClerkJwtVerifier):
            verifier = ClerkJwtVerifier(
                issuer=cfg.clerk_issuer,
                audience=cfg.clerk_jwt_audience,
            )
            request.app.state.jwt_verifier = verifier
        return verifier.verify(token)

    if verifier is None:
        if not cfg.cognito_user_pool_id or not cfg.cognito_client_id:
            raise SeatShiftError(
                ErrorCode.DEPENDENCY_UNAVAILABLE,
                503,
                "Cognito authentication is not configured.",
            )
        issuer = f"https://cognito-idp.{cfg.aws_region}.amazonaws.com/{cfg.cognito_user_pool_id}"
        verifier = CognitoJwtVerifier(issuer=issuer, client_id=cfg.cognito_client_id)
        request.app.state.jwt_verifier = verifier

    return verifier.verify(token)
