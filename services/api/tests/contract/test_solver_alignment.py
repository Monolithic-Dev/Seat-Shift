"""Contract tests checking SolverBridge fail-closed behavior against Role A's solver."""

from __future__ import annotations

import json
from pathlib import Path

from seatshift.adapters.solver_bridge import verify_candidate
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.domain.canonical import CanonicalGuest, parse_snapshot
from seatshift.domain.changes import ArrivalChange, apply_changes

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def test_verify_candidate_rejects_over_capacity_and_inaccessible_seat() -> None:
    baseline = parse_snapshot(json.loads(FIXTURE_PATH.read_text(encoding="utf-8")))
    post = apply_changes(
        baseline,
        [
            ArrivalChange(
                guest=CanonicalGuest(guest_id="G6", alias="Guest 6", needs_accessible=True)
            )
        ],
    )

    # Place G6 (needsAccessible=True) into non-accessible B2.
    bad_acc = {
        "G1": "A1",
        "G2": "A2",
        "G3": "A3",
        "G4": "B1",
        "G5": "B3",
        "G6": "B2",
    }
    try:
        verify_candidate(baseline=baseline, post_change=post, assignments=bad_acc)
        raise AssertionError("Expected VERIFY_FAILED")
    except SeatShiftError as exc:
        assert exc.code == ErrorCode.VERIFY_FAILED
        assert exc.status_code == 500

    # Duplicate seat usage must fail closed.
    dup_seat = {
        "G1": "A1",
        "G2": "A2",
        "G3": "A3",
        "G4": "B1",
        "G5": "B3",
        "G6": "A1",
    }
    try:
        verify_candidate(baseline=baseline, post_change=post, assignments=dup_seat)
        raise AssertionError("Expected VERIFY_FAILED")
    except SeatShiftError as exc:
        assert exc.code == ErrorCode.VERIFY_FAILED
        assert exc.status_code == 500
