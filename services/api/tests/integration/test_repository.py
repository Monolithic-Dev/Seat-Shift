"""Behaviour every RepositoryPort implementation must share."""

from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.domain.canonical import EventSnapshot, parse_snapshot
from seatshift.domain.event_info import EventInfo
from seatshift.domain.layout import parse_layout
from seatshift.ports.repository import RepositoryPort

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"
OWNER = "OWNER#alice"


class _TickingClock:
    """Moves on a second per reading, so saves have an order."""

    def __init__(self) -> None:
        self._now = datetime(2026, 12, 20, tzinfo=UTC)

    def now(self) -> datetime:
        self._now += timedelta(seconds=1)
        return self._now


def _snapshot(title: str = "Team dinner") -> EventSnapshot:
    raw = json.loads((FIXTURES / "six_seat_sample.json").read_text(encoding="utf-8"))
    return parse_snapshot({**raw, "title": title})


def _save(repo: RepositoryPort, event_id: str, version: int) -> None:
    repo.update_draft(
        OWNER,
        event_id,
        expected_draft_version=version,
        snapshot=_snapshot(),
        info=EventInfo(),
        layout=None,
    )


def _commit(repo: RepositoryPort, event_id: str, expected: int, candidate: str, key: str) -> bool:
    revision, replayed = repo.commit_revision(
        OWNER,
        event_id,
        expected_revision=expected,
        snapshot=_snapshot(),
        moved_count=2,
        penalty=5,
        candidate_id=candidate,
        idempotency_key=key,
    )
    assert revision.revision == 2
    return replayed


def test_events_list_newest_first_across_pages(repo: RepositoryPort) -> None:
    repo._clock = _TickingClock()  # type: ignore[attr-defined]
    ids = [repo.create_event(OWNER, _snapshot(f"Event {n}"))[0].event_id for n in range(5)]
    _save(repo, ids[0], version=1)
    repo.mark_deleting(OWNER, ids[2])

    first, cursor = repo.list_events(OWNER, limit=2)
    second, end = repo.list_events(OWNER, limit=2, cursor=cursor)
    assert [e.event_id for e in (*first, *second)] == [ids[0], ids[4], ids[3], ids[1]]
    assert end is None


def test_create_replays_the_same_request_and_rejects_a_different_one(
    repo: RepositoryPort,
) -> None:
    layout = parse_layout(json.loads((FIXTURES / "six_seat_layout.json").read_text("utf-8")))
    first, replayed = repo.create_event(OWNER, _snapshot(), layout=layout, idempotency_key="k")
    assert not replayed
    assert repo.create_event(OWNER, _snapshot(), layout=layout, idempotency_key="k") == (
        first,
        True,
    )
    with pytest.raises(SeatShiftError) as mismatch:
        repo.create_event(OWNER, _snapshot(), idempotency_key="k")
    assert mismatch.value.code == ErrorCode.IDEMPOTENCY_MISMATCH


def test_stale_draft_is_refused(repo: RepositoryPort) -> None:
    event_id = repo.create_event(OWNER, _snapshot())[0].event_id
    _save(repo, event_id, version=1)
    with pytest.raises(SeatShiftError) as stale:
        _save(repo, event_id, version=1)
    assert stale.value.code == ErrorCode.STALE_REVISION


def test_commit_replays_by_key_and_refuses_a_stale_revision(repo: RepositoryPort) -> None:
    event_id = repo.create_event(OWNER, _snapshot())[0].event_id
    repo.publish_baseline(OWNER, event_id, expected_draft_version=1)

    assert repo.find_commit(OWNER, event_id, "k") is None
    assert _commit(repo, event_id, 1, "opt_1", "k") is False
    assert _commit(repo, event_id, 1, "opt_1", "k") is True
    found = repo.find_commit(OWNER, event_id, "k")
    assert found is not None
    assert (found[0].revision, found[0].moved_count, found[1]) == (2, 2, "opt_1")

    with pytest.raises(SeatShiftError) as mismatch:
        _commit(repo, event_id, 1, "opt_2", "k")
    assert mismatch.value.code == ErrorCode.IDEMPOTENCY_MISMATCH
    with pytest.raises(SeatShiftError) as stale:
        _commit(repo, event_id, 1, "opt_1", "another-key")
    assert stale.value.code == ErrorCode.STALE_REVISION


def test_deleting_removes_everything(repo: RepositoryPort) -> None:
    event_id = repo.create_event(OWNER, _snapshot())[0].event_id
    repo.publish_baseline(OWNER, event_id, expected_draft_version=1)
    repo.mark_deleting(OWNER, event_id)
    assert repo.get_event(OWNER, event_id) is None
    repo.cleanup_deleted(OWNER, event_id)
    assert repo.get_revision(OWNER, event_id, 1) is None
    assert repo.list_events(OWNER) == ([], None)


def test_solve_quota_stops_at_its_limit(repo: RepositoryPort) -> None:
    assert [repo.consume_solve_quota(OWNER, hourly_cap=2) for _ in range(3)] == [True, True, False]
