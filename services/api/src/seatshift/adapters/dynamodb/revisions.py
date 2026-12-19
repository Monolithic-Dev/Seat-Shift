"""Read-only DynamoDB adapter for immutable REV# records (zero update paths)."""

from __future__ import annotations

import json
from typing import Any

from seatshift.adapters.dynamodb.events import rev_sk
from seatshift.domain.canonical import parse_snapshot
from seatshift.ports.repository import RevisionRecord


def _decode_revision(item: dict[str, Any]) -> RevisionRecord:
    return RevisionRecord(
        revision=int(item["revision"]["N"]),
        parent_revision=int(item["parentRevision"]["N"]),
        created_at=str(item["createdAt"]["S"]),
        snapshot_hash=str(item["snapshotHash"]["S"]),
        moved_count=int(item["movedCount"]["N"]),
        penalty=int(item["penalty"]["N"]),
        snapshot=parse_snapshot(json.loads(item["snapshotJson"]["S"])),
    )


class DynamoRevisionsAdapter:
    """Descending read-only revision queries strictly partitioned by OWNER#<sub>."""

    def __init__(self, *, client: Any, table_name: str) -> None:
        self._client = client
        self._table_name = table_name

    def list_revisions(
        self,
        owner_id: str,
        event_id: str,
        *,
        limit: int = 20,
        cursor: str | None = None,
    ) -> tuple[list[RevisionRecord], str | None]:
        kwargs: dict[str, Any] = {
            "TableName": self._table_name,
            "KeyConditionExpression": "PK = :pk AND begins_with(SK, :prefix)",
            "ExpressionAttributeValues": {
                ":pk": {"S": owner_id},
                ":prefix": {"S": f"EVENT#{event_id}#REV#"},
            },
            "ScanIndexForward": False,
            "Limit": limit,
            "ConsistentRead": True,
        }
        if cursor is not None:
            kwargs["ExclusiveStartKey"] = {"PK": {"S": owner_id}, "SK": {"S": cursor}}
        resp = self._client.query(**kwargs)
        items = [_decode_revision(item) for item in resp.get("Items", [])]
        last_key = resp.get("LastEvaluatedKey")
        next_cursor = str(last_key["SK"]["S"]) if last_key else None
        return items, next_cursor

    def get_revision(
        self,
        owner_id: str,
        event_id: str,
        revision: int,
    ) -> RevisionRecord | None:
        item = self._client.get_item(
            TableName=self._table_name,
            Key={"PK": {"S": owner_id}, "SK": {"S": rev_sk(event_id, revision)}},
            ConsistentRead=True,
        ).get("Item")
        if item is None:
            return None
        return _decode_revision(item)
