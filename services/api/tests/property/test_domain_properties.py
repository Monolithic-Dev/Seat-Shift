"""Property tests for canonical snapshot invariants and pure change transitions."""

from __future__ import annotations

import json
from pathlib import Path

from hypothesis import given, settings
from hypothesis import strategies as st

from seatshift.domain.canonical import CanonicalGuest, parse_snapshot, state_hash
from seatshift.domain.changes import (
    ArrivalChange,
    BlockSeatChange,
    SetSeatAccessibleChange,
    UnblockSeatChange,
    apply_changes,
)

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"
_BASE_RAW = json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))


@settings(max_examples=40)
@given(
    seat_id=st.sampled_from(["A1", "A2", "A3", "B1", "B2", "B3"]),
    accessible=st.booleans(),
)
def test_set_seat_accessible_never_mutates_baseline(seat_id: str, accessible: bool) -> None:
    baseline = parse_snapshot(_BASE_RAW)
    original_hash = state_hash(baseline)

    updated = apply_changes(
        baseline,
        [SetSeatAccessibleChange(seat_id=seat_id, accessible=accessible)],
    )

    assert state_hash(baseline) == original_hash
    seat = next(s for s in updated.seats if s.seat_id == seat_id)
    assert seat.accessible is accessible


@settings(max_examples=40)
@given(
    guest_num=st.integers(min_value=10, max_value=999),
    needs_acc=st.booleans(),
)
def test_block_unblock_round_trip_preserves_state_hash(guest_num: int, needs_acc: bool) -> None:
    baseline = parse_snapshot(_BASE_RAW)
    original_hash = state_hash(baseline)

    toggled = apply_changes(
        baseline,
        [BlockSeatChange(seat_id="B2"), UnblockSeatChange(seat_id="B2")],
    )
    assert state_hash(toggled) == original_hash

    arrived = apply_changes(
        baseline,
        [
            ArrivalChange(
                guest=CanonicalGuest(
                    guest_id=f"G{guest_num}",
                    alias=f"Guest {guest_num}",
                    needs_accessible=needs_acc,
                )
            )
        ],
    )
    assert len(arrived.guests) == len(baseline.guests) + 1
    assert state_hash(baseline) == original_hash
