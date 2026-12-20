"""The whole RepositoryPort on one DynamoDB table."""

from __future__ import annotations

from typing import Any

from seatshift.adapters.dynamodb.commit import DynamoCommitAdapter
from seatshift.adapters.dynamodb.events import DynamoEventsAdapter
from seatshift.adapters.dynamodb.lifecycle import DynamoLifecycleAdapter
from seatshift.adapters.dynamodb.quota import DynamoQuotaAdapter
from seatshift.adapters.dynamodb.revisions import DynamoRevisionsAdapter


class DynamoRepository(
    DynamoEventsAdapter,
    DynamoRevisionsAdapter,
    DynamoCommitAdapter,
    DynamoLifecycleAdapter,
    DynamoQuotaAdapter,
):
    """Joins the adapters, which all keep only a client, a table name and a clock."""


def create_table_if_missing(client: Any, table_name: str) -> None:
    """Create the table in a local DynamoDB. infra/sam/template.yaml does it on AWS."""
    try:
        client.create_table(
            TableName=table_name,
            BillingMode="PAY_PER_REQUEST",
            AttributeDefinitions=[
                {"AttributeName": "PK", "AttributeType": "S"},
                {"AttributeName": "SK", "AttributeType": "S"},
            ],
            KeySchema=[
                {"AttributeName": "PK", "KeyType": "HASH"},
                {"AttributeName": "SK", "KeyType": "RANGE"},
            ],
        )
    except client.exceptions.ResourceInUseException:
        pass  # It already exists.
