"""Plain reasons for a plan that cannot exist."""

from __future__ import annotations

from seatshift.domain.canonical import (
    CanonicalGuest,
    CanonicalSeat,
    CanonicalTable,
    EventSnapshot,
)
from seatshift.domain.conflicts import find_conflicts
from seatshift.domain.rules import CanonicalRule, CanonicalRuleType, HardPairRule, LockRule

SAME, APART = CanonicalRuleType.HARD_SAME, CanonicalRuleType.HARD_DIFFERENT


def _codes(*rules: CanonicalRule, guests: int = 3, needing: int = 0, closed: int = 0) -> list[str]:
    """Two tables of two. The first seat is accessible, and the last `closed` are shut."""
    seats = [("s0", "a"), ("s1", "a"), ("s2", "b"), ("s3", "b")]
    snapshot = EventSnapshot(
        schema_version=1,
        title="Event",
        guests=tuple(CanonicalGuest(f"g{i}", f"Guest {i}", i < needing) for i in range(guests)),
        tables=(CanonicalTable("a", "A", 2), CanonicalTable("b", "B", 2)),
        seats=tuple(
            CanonicalSeat(seat, table, accessible=i == 0, usable=i < 4 - closed)
            for i, (seat, table) in enumerate(seats)
        ),
        rules=rules,
        assignments=(),
    )
    return [conflict.code for conflict in find_conflicts(snapshot)]


def test_a_possible_plan_has_no_conflicts() -> None:
    assert _codes(HardPairRule("r", SAME, "g0", "g1"), LockRule("l", "g2", "s3")) == []


def test_too_few_seats() -> None:
    assert _codes(guests=4, closed=1) == ["NOT_ENOUGH_SEATS"]
    assert _codes(needing=2) == ["NOT_ENOUGH_ACCESSIBLE_SEATS"]


def test_impossible_locks() -> None:
    assert _codes(LockRule("l", "g0", "s3"), closed=1) == ["IMPOSSIBLE_LOCK"]
    assert _codes(LockRule("l", "g0", "s1"), needing=1) == ["IMPOSSIBLE_LOCK"]
    assert _codes(LockRule("l", "g0", "s1"), LockRule("m", "g1", "s1")) == ["IMPOSSIBLE_LOCK"]


def test_groups_that_cannot_share_a_table() -> None:
    chain = (HardPairRule("r", SAME, "g0", "g1"), HardPairRule("s", SAME, "g1", "g2"))
    assert _codes(*chain) == ["GROUP_TOO_BIG"]
    assert _codes(chain[0], HardPairRule("t", APART, "g1", "g0")) == ["TOGETHER_AND_APART"]
