"""DynamoDB atomic conditional commit transaction builder and adapter."""

from __future__ import annotations

import json
from typing import Any

from botocore.exceptions import ClientError

from seatshift.adapters.dynamodb.events import audit_sk, head_sk, rev_sk
from seatshift.adapters.dynamodb.revisions import decode_revision
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.domain.canonical import EventSnapshot, state_hash
from seatshift.ports.clock import ClockPort, SystemClock, format_iso_utc
from seatshift.ports.repository import RevisionRecord


def commit_idem_sk(event_id: str, idem_key: str) -> str:
    return f"EVENT#{event_id}#IDEM#COMMIT#{idem_key}"


def build_commit_tx_items(
    *,
    table_name: str,
    owner_id: str,
    event_id: str,
    expected_revision: int,
    new_revision: int,
    snapshot: EventSnapshot,
    moved_count: int,
    penalty: int,
    candidate_id: str,
    now: str,
    idempotency_key: str | None = None,
) -> list[dict[str, Any]]:
    """Build atomic TransactWriteItems asserting headRevision == expected_revision."""
    snap_hash = state_hash(snapshot)
    serialized = json.dumps(snapshot.to_canonical_dict(), separators=(",", ":"))
    tx_items: list[dict[str, Any]] = [
        {
            "Update": {
                "TableName": table_name,
                "Key": {"PK": {"S": owner_id}, "SK": {"S": head_sk(event_id)}},
                "UpdateExpression": "SET headRevision = :new_rev, updatedAt = :now",
                "ConditionExpression": (
                    "attribute_exists(PK) AND headRevision = :expected AND #st <> :deleting"
                ),
                "ExpressionAttributeNames": {"#st": "status"},
                "ExpressionAttributeValues": {
                    ":new_rev": {"N": str(new_revision)},
                    ":expected": {"N": str(expected_revision)},
                    ":now": {"S": now},
                    ":deleting": {"S": "DELETING"},
                },
            }
        },
        {
            "Put": {
                "TableName": table_name,
                "Item": {
                    "PK": {"S": owner_id},
                    "SK": {"S": rev_sk(event_id, new_revision)},
                    "revision": {"N": str(new_revision)},
                    "parentRevision": {"N": str(expected_revision)},
                    "createdAt": {"S": now},
                    "snapshotHash": {"S": snap_hash},
                    "movedCount": {"N": str(moved_count)},
                    "penalty": {"N": str(penalty)},
                    "snapshotJson": {"S": serialized},
                },
                "ConditionExpression": "attribute_not_exists(PK)",
            }
        },
        {
            "Put": {
                "TableName": table_name,
                "Item": {
                    "PK": {"S": owner_id},
                    "SK": {"S": audit_sk(event_id, new_revision)},
                    "revision": {"N": str(new_revision)},
                    "action": {"S": "COMMIT_REPAIR"},
                    "candidateId": {"S": candidate_id},
                    "createdAt": {"S": now},
                    "snapshotHash": {"S": snap_hash},
                },
                "ConditionExpression": "attribute_not_exists(PK)",
            }
        },
    ]
    if idempotency_key is not None:
        tx_items.append(
            {
                "Put": {
                    "TableName": table_name,
                    "Item": {
                        "PK": {"S": owner_id},
                        "SK": {"S": commit_idem_sk(event_id, idempotency_key)},
                        "revision": {"N": str(new_revision)},
                        "candidateId": {"S": candidate_id},
                        "snapshotHash": {"S": snap_hash},
                    },
                    "ConditionExpression": "attribute_not_exists(PK)",
                }
            }
        )
    return tx_items


class DynamoCommitAdapter:
    """Executes conditional DynamoDB revision commits."""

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

    def commit_revision(
        self,
        owner_id: str,
        event_id: str,
        *,
        expected_revision: int,
        snapshot: EventSnapshot,
        moved_count: int,
        penalty: int,
        candidate_id: str,
        idempotency_key: str | None = None,
    ) -> tuple[RevisionRecord, bool]:
        revision = RevisionRecord(
            revision=expected_revision + 1,
            parent_revision=expected_revision,
            created_at=format_iso_utc(self._clock.now()),
            snapshot_hash=state_hash(snapshot),
            moved_count=moved_count,
            penalty=penalty,
            snapshot=snapshot,
        )
        tx_items = build_commit_tx_items(
            table_name=self._table_name,
            owner_id=owner_id,
            event_id=event_id,
            expected_revision=expected_revision,
            new_revision=revision.revision,
            snapshot=snapshot,
            moved_count=moved_count,
            penalty=penalty,
            candidate_id=candidate_id,
            now=revision.created_at,
            idempotency_key=idempotency_key,
        )
        try:
            self._client.transact_write_items(TransactItems=tx_items)
            return revision, False
        except ClientError as exc:
            err_code = exc.response.get("Error", {}).get("Code", "")
            if err_code != "TransactionCanceledException":
                raise SeatShiftError(
                    ErrorCode.DEPENDENCY_UNAVAILABLE, 503, "Commit transaction failed."
                ) from exc
            previous = (
                self.find_commit(owner_id, event_id, idempotency_key) if idempotency_key else None
            )
            if previous is None:
                raise SeatShiftError(
                    ErrorCode.STALE_REVISION,
                    409,
                    "Revision conflict while committing candidate.",
                ) from exc
            saved, saved_candidate_id = previous
            if saved_candidate_id != candidate_id:
                raise SeatShiftError(
                    ErrorCode.IDEMPOTENCY_MISMATCH,
                    409,
                    "Idempotency key already used with a different candidate.",
                ) from exc
            return saved, True

    def find_commit(
        self, owner_id: str, event_id: str, idempotency_key: str
    ) -> tuple[RevisionRecord, str] | None:
        """Return the revision an earlier request with this key saved, and its candidate."""
        receipt = self._client.get_item(
            TableName=self._table_name,
            Key={"PK": {"S": owner_id}, "SK": {"S": commit_idem_sk(event_id, idempotency_key)}},
            ConsistentRead=True,
        ).get("Item")
        if receipt is None:
            return None
        saved = self._client.get_item(
            TableName=self._table_name,
            Key={
                "PK": {"S": owner_id},
                "SK": {"S": rev_sk(event_id, int(receipt["revision"]["N"]))},
            },
            ConsistentRead=True,
        )["Item"]
        return decode_revision(saved), str(receipt["candidateId"]["S"])
