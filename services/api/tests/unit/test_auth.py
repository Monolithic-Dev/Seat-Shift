"""Unit tests for RS256 Cognito JWT verification and principal extraction."""

from __future__ import annotations

import time
from typing import Any

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

from seatshift.api.auth import ClerkJwtVerifier, CognitoJwtVerifier
from seatshift.api.errors import ErrorCode, SeatShiftError

_ISSUER = "https://cognito-idp.ap-south-1.amazonaws.com/ap-south-1_TESTPOOL"
_CLIENT_ID = "test-client-id-123"
_CLERK_ISSUER = "https://seatshift-dev.clerk.accounts.dev"
_CLERK_AUDIENCE = "seatshift-api"


def _make_keypair() -> tuple[rsa.RSAPrivateKey, rsa.RSAPublicKey]:
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    return private_key, private_key.public_key()


def _sign_token(
    private_key: rsa.RSAPrivateKey,
    *,
    sub: str = "user-abc-123",
    iss: str = _ISSUER,
    client_id: str = _CLIENT_ID,
    exp_offset: int = 300,
    token_use: str = "access",
) -> str:
    now = int(time.time())
    payload: dict[str, Any] = {
        "sub": sub,
        "iss": iss,
        "token_use": token_use,
        "exp": now + exp_offset,
        "iat": now,
    }
    if token_use == "access":
        payload["client_id"] = client_id
    else:
        payload["aud"] = client_id
    return jwt.encode(payload, private_key, algorithm="RS256", headers={"kid": "kid-1"})


def test_valid_access_token_returns_owner_principal() -> None:
    priv, pub = _make_keypair()
    verifier = CognitoJwtVerifier(
        issuer=_ISSUER,
        client_id=_CLIENT_ID,
        key_resolver=lambda _kid: pub,
    )
    token = _sign_token(priv, sub="alice-42", token_use="access")

    principal = verifier.verify(token)

    assert principal.sub == "alice-42"
    assert principal.owner_id == "OWNER#alice-42"


def test_valid_id_token_returns_owner_principal() -> None:
    priv, pub = _make_keypair()
    verifier = CognitoJwtVerifier(
        issuer=_ISSUER,
        client_id=_CLIENT_ID,
        key_resolver=lambda _kid: pub,
    )
    token = _sign_token(priv, sub="bob-99", token_use="id")

    principal = verifier.verify(token)

    assert principal.owner_id == "OWNER#bob-99"


def test_expired_token_fails_closed() -> None:
    priv, pub = _make_keypair()
    verifier = CognitoJwtVerifier(
        issuer=_ISSUER,
        client_id=_CLIENT_ID,
        key_resolver=lambda _kid: pub,
    )
    token = _sign_token(priv, exp_offset=-60)

    with pytest.raises(SeatShiftError) as exc:
        verifier.verify(token)
    assert exc.value.status_code == 401
    assert exc.value.code == ErrorCode.UNAUTHENTICATED


def test_wrong_issuer_or_client_id_fails_closed() -> None:
    priv, pub = _make_keypair()
    verifier = CognitoJwtVerifier(
        issuer=_ISSUER,
        client_id=_CLIENT_ID,
        key_resolver=lambda _kid: pub,
    )

    with pytest.raises(SeatShiftError):
        verifier.verify(_sign_token(priv, iss="https://evil.example/pool"))
    with pytest.raises(SeatShiftError):
        verifier.verify(_sign_token(priv, client_id="other-client"))


def test_tampered_signature_fails_closed() -> None:
    priv_a, _pub_a = _make_keypair()
    _priv_b, pub_b = _make_keypair()
    verifier = CognitoJwtVerifier(
        issuer=_ISSUER,
        client_id=_CLIENT_ID,
        key_resolver=lambda _kid: pub_b,
    )

    with pytest.raises(SeatShiftError) as exc:
        verifier.verify(_sign_token(priv_a))
    assert exc.value.code == ErrorCode.UNAUTHENTICATED


def test_clerk_token_returns_owner_principal() -> None:
    priv, pub = _make_keypair()
    verifier = ClerkJwtVerifier(
        issuer=_CLERK_ISSUER,
        audience=_CLERK_AUDIENCE,
        key_resolver=lambda _kid: pub,
    )
    now = int(time.time())
    token = jwt.encode(
        {"sub": "clerk-user", "iss": _CLERK_ISSUER, "aud": _CLERK_AUDIENCE, "exp": now + 300},
        priv,
        algorithm="RS256",
        headers={"kid": "kid-1"},
    )

    assert verifier.verify(token).owner_id == "OWNER#clerk-user"


def test_clerk_wrong_audience_fails_closed() -> None:
    priv, pub = _make_keypair()
    verifier = ClerkJwtVerifier(
        issuer=_CLERK_ISSUER,
        audience=_CLERK_AUDIENCE,
        key_resolver=lambda _kid: pub,
    )
    now = int(time.time())
    token = jwt.encode(
        {"sub": "clerk-user", "iss": _CLERK_ISSUER, "aud": "other-api", "exp": now + 300},
        priv,
        algorithm="RS256",
        headers={"kid": "kid-1"},
    )

    with pytest.raises(SeatShiftError) as exc:
        verifier.verify(token)
    assert exc.value.code == ErrorCode.UNAUTHENTICATED
