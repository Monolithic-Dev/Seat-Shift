"""DynamoDB atomic 3-bucket solve quota adapter with TTL expiry."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from botocore.exceptions import ClientError

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.ports.clock import ClockPort, SystemClock


def build_quota_tx_items(
    *,
    table_name: str,
    owner_id: str,
    now: datetime,
    global_cap: int = 500,
    hourly_cap: int = 30,
    daily_cap: int = 100,
) -> list[dict[str, Any]]:
    """Build atomic DynamoDB TransactItems for global, hourly, and daily quota counters."""
    epoch = int(now.timestamp())
    hour_key = now.strftime("%Y%m%d%H")
    day_key = now.strftime("%Y%m%d")

    def _bucket_update(pk: str, sk: str, cap: int, ttl_seconds: int) -> dict[str, Any]:
        return {
            "Update": {
                "TableName": table_name,
                "Key": {"PK": {"S": pk}, "SK": {"S": sk}},
                "UpdateExpression": "SET #cnt = if_not_exists(#cnt, :zero) + :one, #ttl = :ttl",
                "ConditionExpression": "attribute_not_exists(#cnt) OR #cnt < :cap",
                "ExpressionAttributeNames": {"#cnt": "count", "#ttl": "ttl"},
                "ExpressionAttributeValues": {
                    ":zero": {"N": "0"},
                    ":one": {"N": "1"},
                    ":cap": {"N": str(cap)},
                    ":ttl": {"N": str(epoch + ttl_seconds)},
                },
            }
        }

    return [
        _bucket_update("QUOTA#GLOBAL", "TOTAL", global_cap, 86_400 * 14),
        _bucket_update(f"QUOTA#{owner_id}", f"HOUR#{hour_key}", hourly_cap, 7_200),
        _bucket_update(f"QUOTA#{owner_id}", f"DAY#{day_key}", daily_cap, 172_800),
    ]


class DynamoQuotaAdapter:
    """Executes atomic conditional quota increments against DynamoDB."""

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

    def consume_solve_quota(
        self,
        owner_id: str,
        *,
        global_cap: int = 500,
        hourly_cap: int = 30,
        daily_cap: int = 100,
    ) -> bool:
        tx_items = build_quota_tx_items(
            table_name=self._table_name,
            owner_id=owner_id,
            now=self._clock.now(),
            global_cap=global_cap,
            hourly_cap=hourly_cap,
            daily_cap=daily_cap,
        )
        try:
            self._client.transact_write_items(TransactItems=tx_items)
            return True
        except ClientError as exc:
            err_code = exc.response.get("Error", {}).get("Code", "")
            if err_code == "TransactionCanceledException":
                return False
            raise SeatShiftError(
                ErrorCode.DEPENDENCY_UNAVAILABLE, 503, "Quota check failed."
            ) from exc
