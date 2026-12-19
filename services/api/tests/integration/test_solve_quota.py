"""Integration tests for atomic 3-bucket solve quota admission (global/hourly/daily)."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime
from typing import Any

import pytest

from seatshift.adapters.dynamodb.quota import DynamoQuotaAdapter, build_quota_tx_items
from seatshift.adapters.local_store import LocalStore
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.application.quota import QuotaService
from seatshift.ports.clock import FixedClock


def test_quota_service_rejects_after_cap_and_skips_replays() -> None:
    store = LocalStore(clock=FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC)))
    service = QuotaService(repo=store, global_cap=10, hourly_cap=2, daily_cap=5)

    service.admit("OWNER#alice", is_replay=False)
    service.admit("OWNER#alice", is_replay=False)
    # Replays never consume quota even when saturated.
    service.admit("OWNER#alice", is_replay=True)

    with pytest.raises(SeatShiftError) as exc:
        service.admit("OWNER#alice", is_replay=False)
    assert exc.value.status_code == 429
    assert exc.value.code == ErrorCode.RATE_LIMITED


def test_concurrent_quota_saturation_stops_strictly_at_cap() -> None:
    store = LocalStore(clock=FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC)))
    service = QuotaService(repo=store, global_cap=500, hourly_cap=5, daily_cap=100)

    def attempt(_idx: int) -> bool:
        try:
            service.admit("OWNER#alice", is_replay=False)
            return True
        except SeatShiftError as exc:
            assert exc.code == ErrorCode.RATE_LIMITED
            return False

    with ThreadPoolExecutor(max_workers=10) as pool:
        results = list(pool.map(attempt, range(20)))

    assert sum(1 for ok in results if ok) == 5


def test_dynamo_quota_adapter_builds_three_conditional_buckets_with_ttl() -> None:
    captured: list[dict[str, Any]] = []

    class _FakeDynamo:
        def transact_write_items(self, **kwargs: Any) -> None:
            captured.extend(kwargs["TransactItems"])

    now = datetime(2026, 12, 19, 12, 30, tzinfo=UTC)
    adapter = DynamoQuotaAdapter(
        client=_FakeDynamo(),
        table_name="seatshift-dev",
        clock=FixedClock(now),
    )

    admitted = adapter.consume_solve_quota(
        "OWNER#alice",
        global_cap=500,
        hourly_cap=30,
        daily_cap=100,
    )

    assert admitted is True
    assert len(captured) == 3
    pks = {item["Update"]["Key"]["PK"]["S"] for item in captured}
    assert "QUOTA#GLOBAL" in pks
    assert "QUOTA#OWNER#alice" in pks
    tx_direct = build_quota_tx_items(
        table_name="seatshift-dev",
        owner_id="OWNER#alice",
        now=now,
        global_cap=500,
        hourly_cap=30,
        daily_cap=100,
    )
    assert all("ttl" in item["Update"]["UpdateExpression"] for item in tx_direct)
