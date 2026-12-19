"""Unit tests for SolverBridge fail-closed verification on the canonical 6-seat fixture."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from seatshift.adapters.solver_bridge import verify_candidate
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.domain.canonical import CanonicalGuest, EventSnapshot, parse_snapshot
from seatshift.domain.changes import ArrivalChange, apply_changes

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def _sample_baseline_and_post() -> tuple[EventSnapshot, EventSnapshot]:
    baseline = parse_snapshot(json.loads(FIXTURE_PATH.read_text(encoding="utf-8")))
    post = apply_changes(
        baseline,
        [
            ArrivalChange(
                guest=CanonicalGuest(guest_id="G6", alias="Guest 6", needs_accessible=True)
            )
        ],
    )
    return baseline, post


def test_option_a_verifies_m1_p5_excluding_arrival_from_m() -> None:
    baseline, post = _sample_baseline_and_post()
    assignments = {
        "G1": "B2",
        "G2": "A2",
        "G3": "A3",
        "G4": "B1",
        "G5": "B3",
        "G6": "A1",
    }

    verified = verify_candidate(baseline=baseline, post_change=post, assignments=assignments)

    assert verified.moved_count == 1
    assert verified.penalty == 5
    assert verified.moves == (("G1", "A1", "B2"),)
    assert verified.violations == (("pref-1", 5),)


def test_option_b_verifies_m2_p0_zero_violations() -> None:
    baseline, post = _sample_baseline_and_post()
    assignments = {
        "G1": "A3",
        "G2": "A2",
        "G3": "B2",
        "G4": "B1",
        "G5": "B3",
        "G6": "A1",
    }

    verified = verify_candidate(baseline=baseline, post_change=post, assignments=assignments)

    assert verified.moved_count == 2
    assert verified.penalty == 0
    assert verified.moves == (("G1", "A1", "A3"), ("G3", "A3", "B2"))
    assert verified.violations == ()


def test_corrupted_lock_violation_fails_closed_with_verify_failed() -> None:
    baseline, post = _sample_baseline_and_post()
    # Illegally move locked G2 off A2.
    bad_assignments = {
        "G1": "A2",
        "G2": "B2",
        "G3": "A3",
        "G4": "B1",
        "G5": "B3",
        "G6": "A1",
    }

    with pytest.raises(SeatShiftError) as exc:
        verify_candidate(baseline=baseline, post_change=post, assignments=bad_assignments)
    assert exc.value.status_code == 500
    assert exc.value.code == ErrorCode.VERIFY_FAILED
