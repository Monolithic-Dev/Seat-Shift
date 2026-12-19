"""DynamoDB atomic tombstone and resumable batched delete adapter."""

from __future__ import annotations

from typing import Any

from botocore.exceptions import ClientError

from seatshift.adapters.dynamodb.events import head_sk
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.ports.clock import ClockPort, SystemClock, format_iso_utc


class DynamoLifecycleAdapter:
    """Tombstones HEAD# before executing resumable batched deletion across EVENT# keys."""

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

    def mark_deleting(self, owner_id: str, event_id: str) -> str:
        now = format_iso_utc(self._clock.now())
        try:
            self._client.update_item(
                TableName=self._table_name,
                Key={"PK": {"S": owner_id}, "SK": {"S": head_sk(event_id)}},
                UpdateExpression="SET #st = :deleting, updatedAt = :now",
                ConditionExpression="attribute_exists(PK)",
                ExpressionAttributeNames={"#st": "status"},
                ExpressionAttributeValues={
                    ":deleting": {"S": "DELETING"},
                    ":now": {"S": now},
                },
            )
            return "DELETING"
        except ClientError as exc:
            err_code = exc.response.get("Error", {}).get("Code", "")
            if err_code == "ConditionalCheckFailedException":
                raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.") from exc
            raise SeatShiftError(
                ErrorCode.DEPENDENCY_UNAVAILABLE, 503, "Tombstone update failed."
            ) from exc

    def cleanup_deleted(self, owner_id: str, event_id: str) -> int:
        deleted = 0
        prefix = f"EVENT#{event_id}#"
        while True:
            resp = self._client.query(
                TableName=self._table_name,
                KeyConditionExpression="PK = :pk AND begins_with(SK, :prefix)",
                ExpressionAttributeValues={
                    ":pk": {"S": owner_id},
                    ":prefix": {"S": prefix},
                },
                ProjectionExpression="PK, SK",
                Limit=25,
                ConsistentRead=True,
            )
            items = resp.get("Items", [])
            if not items:
                break
            requests = [
                {"DeleteRequest": {"Key": {"PK": item["PK"], "SK": item["SK"]}}} for item in items
            ]
            self._client.batch_write_item(RequestItems={self._table_name: requests})
            deleted += len(requests)

        self._client.delete_item(
            TableName=self._table_name,
            Key={"PK": {"S": owner_id}, "SK": {"S": head_sk(event_id)}},
        )
        return deleted + 1
