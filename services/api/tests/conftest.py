"""Shared fixtures."""

from __future__ import annotations

from collections.abc import Iterator

import boto3
import pytest
from moto import mock_aws

from seatshift.adapters.dynamodb.repository import DynamoRepository, create_table_if_missing
from seatshift.adapters.local_store import LocalStore
from seatshift.ports.repository import RepositoryPort


@pytest.fixture(params=["memory", "dynamodb"])
def repo(request: pytest.FixtureRequest) -> Iterator[RepositoryPort]:
    """Both repositories, so every test that uses this proves they behave alike."""
    if request.param == "memory":
        yield LocalStore()
        return
    with mock_aws():
        client = boto3.client(
            "dynamodb",
            region_name="ap-south-1",
            aws_access_key_id="test",
            aws_secret_access_key="test",
        )
        create_table_if_missing(client, "seatshift-test")
        yield DynamoRepository(client=client, table_name="seatshift-test")
