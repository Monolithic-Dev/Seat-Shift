"""Unit tests for hexagonal persistence ports and transactional LocalStore fake."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

import pytest

from seatshift.adapters.local_store import LocalStore
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.domain.canonical import EventSnapshot, parse_snapshot, state_hash
from seatshift.domain.event_info import EventInfo
from seatshift.ports.clock import FixedClock

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def _sample_snapshot() -> EventSnapshot:
    return parse_snapshot(json.loads(FIXTURE_PATH.read_text(encoding="utf-8")))


def test_create_list_get_event_enforces_owner_isolation_and_idempotency() -> None:
    clock = FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC))
    store = LocalStore(clock=clock)
    snap = _sample_snapshot()

    created, replayed = store.create_event("OWNER#alice", snap, idempotency_key="key-1")
    assert replayed is False
    assert created.status == "DRAFT"
    assert created.draft_version == 1
    assert created.head_revision == 0

    again, replayed_again = store.create_event("OWNER#alice", snap, idempotency_key="key-1")
    assert replayed_again is True
    assert again.event_id == created.event_id

    alice_items, next_cursor = store.list_events("OWNER#alice", limit=10, cursor=None)
    assert [item.event_id for item in alice_items] == [created.event_id]
    assert next_cursor is None

    bob_items, _ = store.list_events("OWNER#bob", limit=10, cursor=None)
    assert bob_items == []
    assert store.get_event("OWNER#bob", created.event_id) is None


def test_update_draft_cas_and_publish_baseline_atomicity() -> None:
    clock = FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC))
    store = LocalStore(clock=clock)
    snap = _sample_snapshot()
    created, _ = store.create_event("OWNER#alice", snap, idempotency_key=None)

    updated = store.update_draft(
        "OWNER#alice",
        created.event_id,
        expected_draft_version=1,
        snapshot=snap,
        info=EventInfo(),
        layout=None,
    )
    assert updated.event.draft_version == 2
    assert updated.snapshot_hash == state_hash(snap)

    with pytest.raises(SeatShiftError) as stale:
        store.update_draft(
            "OWNER#alice",
            created.event_id,
            expected_draft_version=1,
            snapshot=snap,
            info=EventInfo(),
            layout=None,
        )
    assert stale.value.code == ErrorCode.STALE_REVISION

    published = store.publish_baseline(
        "OWNER#alice", created.event_id, expected_draft_version=2, idempotency_key="pub-1"
    )
    assert published.event.status == "PUBLISHED"
    assert published.event.head_revision == 1
    revisions, _ = store.list_revisions("OWNER#alice", created.event_id, limit=10, cursor=None)
    assert len(revisions) == 1
    assert revisions[0].revision == 1
    assert revisions[0].parent_revision == 0


def test_consume_solve_quota_enforces_three_buckets_atomically() -> None:
    clock = FixedClock(datetime(2026, 12, 19, 12, 0, tzinfo=UTC))
    store = LocalStore(clock=clock)

    assert store.consume_solve_quota("OWNER#alice", global_cap=2, hourly_cap=2, daily_cap=2) is True
    assert store.consume_solve_quota("OWNER#alice", global_cap=2, hourly_cap=2, daily_cap=2) is True
    assert (
        store.consume_solve_quota("OWNER#alice", global_cap=2, hourly_cap=2, daily_cap=2) is False
    )
