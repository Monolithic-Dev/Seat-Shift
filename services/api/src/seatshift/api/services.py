"""Builds the application services the routes read from `app.state`."""

from __future__ import annotations

from typing import Any

import boto3
from botocore.config import Config
from fastapi import FastAPI

from seatshift.adapters.dynamodb.repository import DynamoRepository, create_table_if_missing
from seatshift.adapters.dynamodb.solve import DynamoSolveAdapter
from seatshift.adapters.local_store import LocalStore
from seatshift.adapters.s3_exports import S3ExportsAdapter
from seatshift.adapters.solver_bridge import SolverBridge
from seatshift.api.settings import Settings
from seatshift.application.commit import CommitService
from seatshift.application.events import EventService
from seatshift.application.export import ExportService
from seatshift.application.lifecycle import LifecycleService
from seatshift.application.quota import QuotaService
from seatshift.application.revisions import RevisionService
from seatshift.application.solve import SolveService
from seatshift.ports.repository import RepositoryPort
from seatshift.ports.storage import StoragePort


def attach_services(app: FastAPI, settings: Settings) -> None:
    """Wire the services. Any left out make their routes answer 503."""
    repo = _build_repository(settings)
    if repo is None:
        return
    storage: StoragePort | None = None
    if settings.export_bucket_name:
        storage = S3ExportsAdapter(
            client=boto3.client(
                "s3",
                region_name=settings.aws_region,
                endpoint_url=f"https://s3.{settings.aws_region}.amazonaws.com",
                config=Config(signature_version="s3v4", s3={"addressing_style": "virtual"}),
            ),
            bucket_name=settings.export_bucket_name,
        )
        app.state.export_service = ExportService(repo=repo, storage=storage)

    solve_store = None
    if settings.dynamodb_table_name is not None:
        solve_store = DynamoSolveAdapter(
            client=_build_dynamodb_client(settings),
            table_name=settings.dynamodb_table_name,
        )
    solves = SolveService(
        repo=repo,
        solver=SolverBridge(),
        quota=QuotaService(repo),
        deadline_seconds=settings.solver_deadline_seconds,
        solve_store=solve_store,
    )
    app.state.event_service = EventService(repo)
    app.state.revision_service = RevisionService(repo)
    app.state.solve_service = solves
    app.state.commit_service = CommitService(repo=repo, solves=solves)
    app.state.lifecycle_service = LifecycleService(repo=repo, storage=storage)


def _build_repository(settings: Settings) -> RepositoryPort | None:
    table_name = settings.dynamodb_table_name
    if table_name is None:
        # Memory is lost on restart, so a deployed API must not fall back to it.
        return LocalStore() if settings.stage == "local" else None
    client = _build_dynamodb_client(settings)
    if settings.dynamodb_endpoint_url is not None:
        create_table_if_missing(client, table_name)
    return DynamoRepository(client=client, table_name=table_name)


def _build_dynamodb_client(settings: Settings) -> Any:
    """Build one consistently configured DynamoDB client for all adapters."""
    if settings.dynamodb_endpoint_url is None:
        return boto3.client("dynamodb", region_name=settings.aws_region)
    return boto3.client(
        "dynamodb",
        region_name=settings.aws_region,
        endpoint_url=settings.dynamodb_endpoint_url,
        # DynamoDB Local accepts any keys. These keep real ones away from it.
        aws_access_key_id="local",
        aws_secret_access_key="local",
    )
