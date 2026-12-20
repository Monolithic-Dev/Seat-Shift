"""DynamoDB single-table adapter for Event HEAD/DRAFT/CREATE items."""

from __future__ import annotations

import json
import uuid
from typing import Any

from botocore.exceptions import ClientError

from seatshift.adapters.paging import newest_events_page
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.domain.canonical import EventSnapshot, parse_snapshot, state_hash
from seatshift.domain.changes import validate_snapshot
from seatshift.domain.event_info import EventInfo, parse_info
from seatshift.domain.layout import VenueLayout, content_hash, parse_layout
from seatshift.ports.clock import ClockPort, SystemClock, format_iso_utc
from seatshift.ports.repository import EventDetailRecord, EventRecord


def head_sk(event_id: str) -> str:
    return f"HEAD#{event_id}"


def draft_sk(event_id: str) -> str:
    return f"EVENT#{event_id}#DRAFT"


def create_idem_sk(idem_key: str) -> str:
    return f"CREATE#{idem_key}"


def rev_sk(event_id: str, revision: int) -> str:
    return f"EVENT#{event_id}#REV#{revision:08d}"


def layout_sk(event_id: str, revision: int) -> str:
    return f"EVENT#{event_id}#LAYOUT#{revision:08d}"


def audit_sk(event_id: str, revision: int) -> str:
    return f"EVENT#{event_id}#AUDIT#{revision}"


def publish_idem_sk(event_id: str, idem_key: str) -> str:
    return f"EVENT#{event_id}#IDEM#PUBLISH#{idem_key}"


def _to_json(payload: dict[str, object]) -> str:
    return json.dumps(payload, separators=(",", ":"))


def _layout_attribute(layout: VenueLayout | None) -> dict[str, Any]:
    return {"layoutJson": {"S": _to_json(layout.to_canonical_dict())}} if layout else {}


def decode_layout(item: dict[str, Any]) -> VenueLayout | None:
    return parse_layout(json.loads(item["layoutJson"]["S"])) if "layoutJson" in item else None


def _decode_event_record(item: dict[str, Any]) -> EventRecord:
    return EventRecord(
        event_id=str(item["eventId"]["S"]),
        title=str(item["title"]["S"]),
        status=item["status"]["S"],
        head_revision=int(item["headRevision"]["N"]),
        draft_version=int(item["draftVersion"]["N"]),
        updated_at=str(item["updatedAt"]["S"]),
        info=parse_info(json.loads(item["infoJson"]["S"])),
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
        info: EventInfo | None = None,
        layout: VenueLayout | None = None,
        idempotency_key: str | None = None,
    ) -> tuple[EventRecord, bool]:
        info = info or EventInfo()
        request_hash = content_hash(snapshot, info, layout)
        event_id = f"ev_{uuid.uuid4().hex[:16]}"
        now = format_iso_utc(self._clock.now())
        serialized = _to_json(snapshot.to_canonical_dict())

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
                        "infoJson": {"S": _to_json(info.to_dict())},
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
                        "snapshotHash": {"S": state_hash(snapshot)},
                        "draftVersion": {"N": "1"},
                        **_layout_attribute(layout),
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
                            "requestHash": {"S": request_hash},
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
                    if existing["requestHash"]["S"] != request_hash:
                        raise SeatShiftError(
                            ErrorCode.IDEMPOTENCY_MISMATCH,
                            409,
                            "Idempotency key already used with a different request.",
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
                info=info,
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
        # Keys are random IDs, so newest first means reading every summary. They are
        # about 1 KB each: a few hundred events per owner fit in one query.
        kwargs: dict[str, Any] = {
            "TableName": self._table_name,
            "KeyConditionExpression": "PK = :pk AND begins_with(SK, :prefix)",
            "ExpressionAttributeValues": {
                ":pk": {"S": owner_id},
                ":prefix": {"S": "HEAD#"},
            },
            "ConsistentRead": True,
        }
        records: list[EventRecord] = []
        while True:
            resp = self._client.query(**kwargs)
            records.extend(
                _decode_event_record(item)
                for item in resp["Items"]
                if item["status"]["S"] != "DELETING"
            )
            if "LastEvaluatedKey" not in resp:
                return newest_events_page(records, limit=limit, cursor=cursor)
            kwargs["ExclusiveStartKey"] = resp["LastEvaluatedKey"]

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
            layout=decode_layout(draft),
        )

    def update_draft(
        self,
        owner_id: str,
        event_id: str,
        *,
        expected_draft_version: int,
        snapshot: EventSnapshot,
        info: EventInfo,
        layout: VenueLayout | None,
    ) -> EventDetailRecord:
        now = format_iso_utc(self._clock.now())
        snap_hash = state_hash(snapshot)
        serialized = _to_json(snapshot.to_canonical_dict())
        next_version = expected_draft_version + 1
        try:
            self._client.transact_write_items(
                TransactItems=[
                    {
                        "Update": {
                            "TableName": self._table_name,
                            "Key": {"PK": {"S": owner_id}, "SK": {"S": head_sk(event_id)}},
                            "UpdateExpression": (
                                "SET title = :title, draftVersion = :next, "
                                "updatedAt = :now, infoJson = :info"
                            ),
                            "ConditionExpression": (
                                "attribute_exists(PK) AND draftVersion = :expected "
                                "AND #st <> :deleting"
                            ),
                            "ExpressionAttributeNames": {"#st": "status"},
                            "ExpressionAttributeValues": {
                                ":title": {"S": snapshot.title},
                                ":next": {"N": str(next_version)},
                                ":expected": {"N": str(expected_draft_version)},
                                ":now": {"S": now},
                                ":info": {"S": _to_json(info.to_dict())},
                                ":deleting": {"S": "DELETING"},
                            },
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
                                "draftVersion": {"N": str(next_version)},
                                **_layout_attribute(layout),
                            },
                        }
                    },
                ]
            )
        except ClientError as exc:
            err_code = exc.response.get("Error", {}).get("Code", "")
            if err_code == "TransactionCanceledException":
                raise SeatShiftError(
                    ErrorCode.STALE_REVISION,
                    409,
                    "Draft version does not match current version.",
                ) from exc
            raise SeatShiftError(
                ErrorCode.DEPENDENCY_UNAVAILABLE, 503, "Storage write failed."
            ) from exc

        detail = self.get_event(owner_id, event_id)
        if detail is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
        return detail

    def publish_baseline(
        self,
        owner_id: str,
        event_id: str,
        *,
        expected_draft_version: int,
        idempotency_key: str | None = None,
    ) -> EventDetailRecord:
        detail = self.get_event(owner_id, event_id)
        if detail is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
        if idempotency_key is not None:
            existing = self._client.get_item(
                TableName=self._table_name,
                Key={
                    "PK": {"S": owner_id},
                    "SK": {"S": publish_idem_sk(event_id, idempotency_key)},
                },
                ConsistentRead=True,
            ).get("Item")
            if existing is not None:
                return detail
        issues = validate_snapshot(detail.snapshot)
        if issues:
            raise SeatShiftError(
                ErrorCode.INVALID_INPUT,
                400,
                f"Baseline snapshot invalid: {issues[0]}",
            )
        now = format_iso_utc(self._clock.now())
        serialized = _to_json(detail.snapshot.to_canonical_dict())
        tx_items: list[dict[str, Any]] = [
            {
                "Update": {
                    "TableName": self._table_name,
                    "Key": {"PK": {"S": owner_id}, "SK": {"S": head_sk(event_id)}},
                    "UpdateExpression": (
                        "SET #st = :published, headRevision = :rev1, updatedAt = :now"
                    ),
                    "ConditionExpression": (
                        "attribute_exists(PK) AND headRevision = :zero "
                        "AND draftVersion = :expected AND #st <> :deleting"
                    ),
                    "ExpressionAttributeNames": {"#st": "status"},
                    "ExpressionAttributeValues": {
                        ":published": {"S": "PUBLISHED"},
                        ":rev1": {"N": "1"},
                        ":zero": {"N": "0"},
                        ":expected": {"N": str(expected_draft_version)},
                        ":now": {"S": now},
                        ":deleting": {"S": "DELETING"},
                    },
                }
            },
            {
                "Put": {
                    "TableName": self._table_name,
                    "Item": {
                        "PK": {"S": owner_id},
                        "SK": {"S": rev_sk(event_id, 1)},
                        "revision": {"N": "1"},
                        "parentRevision": {"N": "0"},
                        "createdAt": {"S": now},
                        "snapshotHash": {"S": detail.snapshot_hash},
                        "movedCount": {"N": "0"},
                        "penalty": {"N": "0"},
                        "snapshotJson": {"S": serialized},
                    },
                    "ConditionExpression": "attribute_not_exists(PK)",
                }
            },
            {
                "Put": {
                    "TableName": self._table_name,
                    "Item": {
                        "PK": {"S": owner_id},
                        "SK": {"S": audit_sk(event_id, 1)},
                        "revision": {"N": "1"},
                        "action": {"S": "PUBLISH_BASELINE"},
                        "createdAt": {"S": now},
                        "snapshotHash": {"S": detail.snapshot_hash},
                    },
                    "ConditionExpression": "attribute_not_exists(PK)",
                }
            },
        ]
        if detail.layout is not None:
            tx_items.append(
                {
                    "Put": {
                        "TableName": self._table_name,
                        "Item": {
                            "PK": {"S": owner_id},
                            "SK": {"S": layout_sk(event_id, 1)},
                            "revision": {"N": "1"},
                            "createdAt": {"S": now},
                            **_layout_attribute(detail.layout),
                        },
                        "ConditionExpression": "attribute_not_exists(PK)",
                    }
                }
            )
        if idempotency_key is not None:
            tx_items.append(
                {
                    "Put": {
                        "TableName": self._table_name,
                        "Item": {
                            "PK": {"S": owner_id},
                            "SK": {"S": publish_idem_sk(event_id, idempotency_key)},
                            "snapshotHash": {"S": detail.snapshot_hash},
                        },
                        "ConditionExpression": "attribute_not_exists(PK)",
                    }
                }
            )
        try:
            self._client.transact_write_items(TransactItems=tx_items)
        except ClientError as exc:
            err_code = exc.response.get("Error", {}).get("Code", "")
            if err_code == "TransactionCanceledException":
                raise SeatShiftError(
                    ErrorCode.STALE_REVISION,
                    409,
                    "Draft version conflict or baseline already published.",
                ) from exc
            raise SeatShiftError(
                ErrorCode.DEPENDENCY_UNAVAILABLE, 503, "Storage write failed."
            ) from exc

        published = self.get_event(owner_id, event_id)
        if published is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
        return published
