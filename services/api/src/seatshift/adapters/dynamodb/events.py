"""DynamoDB single-table adapter for Event HEAD/DRAFT/CREATE items."""

from __future__ import annotations

import json
import uuid
from typing import Any

from botocore.exceptions import ClientError

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.domain.canonical import EventSnapshot, parse_snapshot, state_hash
from seatshift.ports.clock import ClockPort, SystemClock, format_iso_utc
from seatshift.ports.repository import EventDetailRecord, EventRecord


def head_sk(event_id: str) -> str:
    return f"HEAD#{event_id}"


def draft_sk(event_id: str) -> str:
    return f"EVENT#{event_id}#DRAFT"


def create_idem_sk(idem_key: str) -> str:
    return f"CREATE#{idem_key}"


def _decode_event_record(item: dict[str, Any]) -> EventRecord:
    return EventRecord(
        event_id=str(item["eventId"]["S"]),
        title=str(item["title"]["S"]),
        status=item["status"]["S"],
        head_revision=int(item["headRevision"]["N"]),
        draft_version=int(item["draftVersion"]["N"]),
        updated_at=str(item["updatedAt"]["S"]),
    )


class DynamoEventsAdapter:
    """Single-table DynamoDB implementation for Event Draft CRUD."""

    def __init__(
        self,
        *,
        client: Any,
        table_name: str,
        clock: ClockPort | None = None,
    ) -> None:
        self._client = client
        self._table_name = table_name
        self._clock: ClockPort = clock if clock is not None else SystemClock()

    def create_event(
        self,
        owner_id: str,
        snapshot: EventSnapshot,
        *,
        idempotency_key: str | None = None,
    ) -> tuple[EventRecord, bool]:
        snap_hash = state_hash(snapshot)
        event_id = f"ev_{uuid.uuid4().hex[:16]}"
        now = format_iso_utc(self._clock.now())
        serialized = json.dumps(snapshot.to_canonical_dict(), separators=(",", ":"))

        items: list[dict[str, Any]] = [
            {
                "Put": {
                    "TableName": self._table_name,
                    "Item": {
                        "PK": {"S": owner_id},
                        "SK": {"S": head_sk(event_id)},
                        "eventId": {"S": event_id},
                        "title": {"S": snapshot.title},
                        "status": {"S": "DRAFT"},
                        "headRevision": {"N": "0"},
                        "draftVersion": {"N": "1"},
                        "updatedAt": {"S": now},
                    },
                    "ConditionExpression": "attribute_not_exists(PK)",
                }
            },
            {
                "Put": {
                    "TableName": self._table_name,
                    "Item": {
                        "PK": {"S": owner_id},
                        "SK": {"S": draft_sk(event_id)},
                        "eventId": {"S": event_id},
                        "snapshotJson": {"S": serialized},
                        "snapshotHash": {"S": snap_hash},
                        "draftVersion": {"N": "1"},
                    },
                    "ConditionExpression": "attribute_not_exists(PK)",
                }
            },
        ]
        if idempotency_key is not None:
            items.append(
                {
                    "Put": {
                        "TableName": self._table_name,
                        "Item": {
                            "PK": {"S": owner_id},
                            "SK": {"S": create_idem_sk(idempotency_key)},
                            "eventId": {"S": event_id},
                            "snapshotHash": {"S": snap_hash},
                        },
                        "ConditionExpression": "attribute_not_exists(PK)",
                    }
                }
            )
        try:
            self._client.transact_write_items(TransactItems=items)
        except ClientError as exc:
            err_code = exc.response.get("Error", {}).get("Code", "")
            if err_code == "TransactionCanceledException" and idempotency_key is not None:
                existing = self._client.get_item(
                    TableName=self._table_name,
                    Key={"PK": {"S": owner_id}, "SK": {"S": create_idem_sk(idempotency_key)}},
                    ConsistentRead=True,
                ).get("Item")
                if existing is not None:
                    if existing["snapshotHash"]["S"] != snap_hash:
                        raise SeatShiftError(
                            ErrorCode.IDEMPOTENCY_MISMATCH,
                            409,
                            "Idempotency key already used with a different snapshot.",
                        ) from exc
                    head = self._client.get_item(
                        TableName=self._table_name,
                        Key={"PK": {"S": owner_id}, "SK": {"S": head_sk(existing["eventId"]["S"])}},
                        ConsistentRead=True,
                    )["Item"]
                    return _decode_event_record(head), True
            raise SeatShiftError(
                ErrorCode.DEPENDENCY_UNAVAILABLE, 503, "Storage write failed."
            ) from exc

        return (
            EventRecord(
                event_id=event_id,
                title=snapshot.title,
                status="DRAFT",
                head_revision=0,
                draft_version=1,
                updated_at=now,
            ),
            False,
        )

    def list_events(
        self,
        owner_id: str,
        *,
        limit: int = 20,
        cursor: str | None = None,
    ) -> tuple[list[EventRecord], str | None]:
        kwargs: dict[str, Any] = {
            "TableName": self._table_name,
            "KeyConditionExpression": "PK = :pk AND begins_with(SK, :prefix)",
            "ExpressionAttributeValues": {
                ":pk": {"S": owner_id},
                ":prefix": {"S": "HEAD#"},
            },
            "Limit": limit,
            "ConsistentRead": True,
        }
        if cursor is not None:
            kwargs["ExclusiveStartKey"] = {"PK": {"S": owner_id}, "SK": {"S": cursor}}
        resp = self._client.query(**kwargs)
        records = [
            _decode_event_record(item)
            for item in resp.get("Items", [])
            if item.get("status", {}).get("S") != "DELETING"
        ]
        last_key = resp.get("LastEvaluatedKey")
        next_cursor = str(last_key["SK"]["S"]) if last_key else None
        return records, next_cursor

    def get_event(self, owner_id: str, event_id: str) -> EventDetailRecord | None:
        head = self._client.get_item(
            TableName=self._table_name,
            Key={"PK": {"S": owner_id}, "SK": {"S": head_sk(event_id)}},
            ConsistentRead=True,
        ).get("Item")
        if head is None or head.get("status", {}).get("S") == "DELETING":
            return None
        draft = self._client.get_item(
            TableName=self._table_name,
            Key={"PK": {"S": owner_id}, "SK": {"S": draft_sk(event_id)}},
            ConsistentRead=True,
        ).get("Item")
        if draft is None:
            return None
        snapshot = parse_snapshot(json.loads(draft["snapshotJson"]["S"]))
        return EventDetailRecord(
            event=_decode_event_record(head),
            snapshot=snapshot,
            snapshot_hash=str(draft["snapshotHash"]["S"]),
        )
