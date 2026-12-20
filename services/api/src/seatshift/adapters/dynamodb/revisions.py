"""Read-only DynamoDB adapter for immutable REV# records (zero update paths)."""

from __future__ import annotations

import json
from dataclasses import replace
from typing import Any

from seatshift.adapters.dynamodb.events import decode_layout, layout_sk, rev_sk
from seatshift.domain.canonical import parse_snapshot
from seatshift.domain.layout import VenueLayout
from seatshift.ports.repository import RevisionRecord


def decode_revision(item: dict[str, Any]) -> RevisionRecord:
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
        items = [decode_revision(item) for item in resp.get("Items", [])]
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
        layout = self._get_layout(owner_id, event_id, revision)
        return replace(decode_revision(item), layout=layout)

    def _get_layout(self, owner_id: str, event_id: str, revision: int) -> VenueLayout | None:
        """Find the hall a revision uses: the last one published up to then.

        Repairs never move furniture, so they do not save another copy.
        """
        items = self._client.query(
            TableName=self._table_name,
            KeyConditionExpression="PK = :pk AND SK BETWEEN :first AND :last",
            ExpressionAttributeValues={
                ":pk": {"S": owner_id},
                ":first": {"S": layout_sk(event_id, 0)},
                ":last": {"S": layout_sk(event_id, revision)},
            },
            ScanIndexForward=False,
            Limit=1,
            ConsistentRead=True,
        ).get("Items", [])
        return decode_layout(items[0]) if items else None
