"""Typed runtime settings with fail-closed security guards."""

from __future__ import annotations

import os
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

Stage = Literal["local", "dev", "prod"]
AuthMode = Literal["cognito", "clerk", "local_bypass"]


class Settings(BaseSettings):
    """Runtime configuration validated at API startup."""

    model_config = SettingsConfigDict(
        env_prefix="",
        case_sensitive=False,
        extra="ignore",
    )

    app_version: str = Field(default="0.1.0", min_length=1, max_length=80)
    stage: Stage = "local"
    aws_region: str = Field(default="ap-south-1", min_length=1, max_length=32)

    auth_mode: AuthMode = "cognito"
    cognito_user_pool_id: str | None = None
    cognito_client_id: str | None = None
    clerk_issuer: str | None = None
    clerk_jwt_audience: str | None = None

    dynamodb_table_name: str | None = None
    # A DynamoDB Local address. Never set for the real service.
    dynamodb_endpoint_url: str | None = None
    export_bucket_name: str | None = None
    cors_origins: str = "http://localhost:3000"

    max_guests: int = Field(default=200, ge=1, le=200)
    max_seats: int = Field(default=200, ge=1, le=200)
    max_tables: int = Field(default=30, ge=1, le=30)
    max_rules: int = Field(default=500, ge=0, le=500)
    max_changes: int = Field(default=50, ge=1, le=50)
    solver_deadline_seconds: float = Field(default=8.0, gt=0.0, le=16.0)
    max_request_bytes: int = Field(default=204_800, gt=0, le=204_800)
    max_response_bytes: int = Field(default=409_600, gt=0, le=409_600)

    ai_enabled: bool = False

    @model_validator(mode="after")
    def _block_unsafe_auth_bypass(self) -> Settings:
        if self.auth_mode == "local_bypass":
            in_aws_runtime = bool(
                os.getenv("AWS_EXECUTION_ENV") or os.getenv("AWS_LAMBDA_FUNCTION_NAME")
            )
            if self.stage != "local" or in_aws_runtime:
                raise ValueError(
                    "AUTH_MODE=local_bypass is strictly forbidden outside local runtime."
                )
        return self

    @model_validator(mode="after")
    def _keep_local_database_local(self) -> Settings:
        if self.dynamodb_endpoint_url:
            if self.stage != "local":
                raise ValueError("DYNAMODB_ENDPOINT_URL is only for STAGE=local.")
            if not self.dynamodb_table_name:
                raise ValueError("DYNAMODB_ENDPOINT_URL needs DYNAMODB_TABLE_NAME.")
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins without empty entries."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]
