"""Cognito RS256 JWKS JWT verifier deriving server-side OWNER#<sub> principal."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

import jwt
from jwt import PyJWKClient

from seatshift.api.errors import ErrorCode, SeatShiftError

KeyResolver = Callable[[str], Any]


@dataclass(frozen=True, slots=True)
class Principal:
    """Authenticated caller derived exclusively from verified JWT claims."""

    sub: str

    @property
    def owner_id(self) -> str:
        return f"OWNER#{self.sub}"


class CognitoJwtVerifier:
    """Verify Cognito access and ID tokens using RS256 JWKS keys."""

    def __init__(
        self,
        *,
        issuer: str,
        client_id: str,
        key_resolver: KeyResolver | None = None,
    ) -> None:
        self.issuer = issuer.rstrip("/")
        self.client_id = client_id
        self._jwks_client = (
            PyJWKClient(f"{self.issuer}/.well-known/jwks.json") if key_resolver is None else None
        )
        self._key_resolver = key_resolver

    def _resolve_key(self, token: str) -> Any:
        if self._key_resolver is not None:
            header = jwt.get_unverified_header(token)
            kid = header.get("kid")
            if not isinstance(kid, str) or not kid:
                raise SeatShiftError(ErrorCode.UNAUTHENTICATED, 401, "Missing JWT kid header.")
            return self._key_resolver(kid)
        assert self._jwks_client is not None
        return self._jwks_client.get_signing_key_from_jwt(token).key

    def verify(self, token: str) -> Principal:
        """Validate token signature, issuer, audience/client_id, and expiration."""
        if not token or not isinstance(token, str):
            raise SeatShiftError(ErrorCode.UNAUTHENTICATED, 401, "Missing bearer token.")
        try:
            signing_key = self._resolve_key(token)
            claims: dict[str, Any] = jwt.decode(
                token,
                signing_key,
                algorithms=["RS256"],
                issuer=self.issuer,
                options={"require": ["exp", "iss", "sub"], "verify_aud": False},
            )
        except SeatShiftError:
            raise
        except jwt.PyJWTError as exc:
            raise SeatShiftError(
                ErrorCode.UNAUTHENTICATED, 401, "Invalid or expired bearer token."
            ) from exc

        token_use = claims.get("token_use")
        if token_use == "access":
            if claims.get("client_id") != self.client_id:
                raise SeatShiftError(ErrorCode.UNAUTHENTICATED, 401, "Invalid token client_id.")
        elif token_use == "id":
            aud = claims.get("aud")
            valid_aud = aud == self.client_id or (isinstance(aud, list) and self.client_id in aud)
            if not valid_aud:
                raise SeatShiftError(ErrorCode.UNAUTHENTICATED, 401, "Invalid token audience.")
        else:
            raise SeatShiftError(ErrorCode.UNAUTHENTICATED, 401, "Unsupported token_use claim.")

        sub = claims.get("sub")
        if not isinstance(sub, str) or not sub.strip():
            raise SeatShiftError(ErrorCode.UNAUTHENTICATED, 401, "Missing token subject claim.")

        return Principal(sub=sub)


class ClerkJwtVerifier:
    """Verify Clerk session JWTs for local/dev integration.

    Production AWS deployments remain on Cognito. Clerk is accepted only when
    explicitly selected by ``AUTH_MODE=clerk`` and configured with an exact
    issuer, so a local development identity cannot silently become a deploy
    credential.
    """

    def __init__(
        self,
        *,
        issuer: str,
        audience: str | None = None,
        key_resolver: KeyResolver | None = None,
    ) -> None:
        self.issuer = issuer.rstrip("/")
        self.audience = audience
        self._jwks_client = (
            PyJWKClient(f"{self.issuer}/.well-known/jwks.json") if key_resolver is None else None
        )
        self._key_resolver = key_resolver

    def _resolve_key(self, token: str) -> Any:
        if self._key_resolver is not None:
            header = jwt.get_unverified_header(token)
            kid = header.get("kid")
            if not isinstance(kid, str) or not kid:
                raise SeatShiftError(ErrorCode.UNAUTHENTICATED, 401, "Missing JWT kid header.")
            return self._key_resolver(kid)
        assert self._jwks_client is not None
        return self._jwks_client.get_signing_key_from_jwt(token).key

    def verify(self, token: str) -> Principal:
        """Validate the Clerk signature, issuer, optional audience, and subject."""
        if not token or not isinstance(token, str):
            raise SeatShiftError(ErrorCode.UNAUTHENTICATED, 401, "Missing bearer token.")
        try:
            claims: dict[str, Any] = jwt.decode(
                token,
                self._resolve_key(token),
                algorithms=["RS256"],
                issuer=self.issuer,
                audience=self.audience,
                options={
                    "require": ["exp", "iss", "sub"],
                    "verify_aud": self.audience is not None,
                },
            )
        except SeatShiftError:
            raise
        except jwt.PyJWTError as exc:
            raise SeatShiftError(
                ErrorCode.UNAUTHENTICATED, 401, "Invalid or expired bearer token."
            ) from exc
        sub = claims.get("sub")
        if not isinstance(sub, str) or not sub.strip():
            raise SeatShiftError(ErrorCode.UNAUTHENTICATED, 401, "Missing token subject claim.")
        return Principal(sub=sub)
