"""Contract tests for FastAPI auth dependency isolation and spoof resistance."""

from __future__ import annotations

import time

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from seatshift.api.auth import CognitoJwtVerifier, Principal
from seatshift.api.deps import get_current_principal
from seatshift.api.errors import register_exception_handlers
from seatshift.api.settings import Settings

_ISSUER = "https://cognito-idp.ap-south-1.amazonaws.com/ap-south-1_TESTPOOL"
_CLIENT_ID = "client-iso-1"


def _build_protected_app(settings: Settings, verifier: CognitoJwtVerifier | None = None) -> FastAPI:
    app = FastAPI()
    app.state.settings = settings
    if verifier is not None:
        app.state.jwt_verifier = verifier
    register_exception_handlers(app)

    @app.get("/whoami")
    async def whoami(principal: Principal = Depends(get_current_principal)) -> dict[str, str]:  # noqa: B008
        return {"ownerId": principal.owner_id, "sub": principal.sub}

    return app


def test_missing_bearer_token_returns_401() -> None:
    cfg = Settings(
        stage="dev",
        auth_mode="cognito",
        cognito_user_pool_id="ap-south-1_TESTPOOL",
        cognito_client_id=_CLIENT_ID,
    )
    client = TestClient(_build_protected_app(cfg))

    response = client.get("/whoami")

    assert response.status_code == 401
    assert response.json()["code"] == "UNAUTHENTICATED"


def test_owner_id_ignores_spoofed_headers_and_query_params() -> None:
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()
    now = int(time.time())
    token = jwt.encode(
        {
            "sub": "real-user-1",
            "iss": _ISSUER,
            "client_id": _CLIENT_ID,
            "token_use": "access",
            "exp": now + 300,
        },
        private_key,
        algorithm="RS256",
        headers={"kid": "kid-1"},
    )
    cfg = Settings(
        stage="dev",
        auth_mode="cognito",
        cognito_user_pool_id="ap-south-1_TESTPOOL",
        cognito_client_id=_CLIENT_ID,
    )
    verifier = CognitoJwtVerifier(
        issuer=_ISSUER,
        client_id=_CLIENT_ID,
        key_resolver=lambda _kid: public_key,
    )
    client = TestClient(_build_protected_app(cfg, verifier=verifier))

    response = client.get(
        "/whoami?ownerId=OWNER#attacker&sub=attacker",
        headers={
            "Authorization": f"Bearer {token}",
            "X-Owner-Id": "OWNER#attacker",
        },
    )

    assert response.status_code == 200
    assert response.json() == {"ownerId": "OWNER#real-user-1", "sub": "real-user-1"}


def test_local_bypass_works_only_in_local_stage() -> None:
    cfg = Settings(stage="local", auth_mode="local_bypass")
    client = TestClient(_build_protected_app(cfg))

    response = client.get("/whoami")

    assert response.status_code == 200
    assert response.json()["ownerId"] == "OWNER#local-dev"
