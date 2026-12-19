"""Unit tests for validate_snapshot and pure apply_changes (all 8 change types)."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from seatshift.domain.canonical import CanonicalGuest, EventSnapshot, parse_snapshot, state_hash
from seatshift.domain.changes import (
    AddRuleChange,
    ArrivalChange,
    BlockSeatChange,
    CancelChange,
    DomainValidationError,
    RemoveRuleChange,
    SetAccessibleChange,
    SetSeatAccessibleChange,
    UnblockSeatChange,
    apply_changes,
    validate_snapshot,
)
from seatshift.domain.rules import CanonicalRuleType, HardPairRule, LockRule

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def _load_sample() -> EventSnapshot:
    return parse_snapshot(json.loads(FIXTURE_PATH.read_text(encoding="utf-8")))


def test_six_seat_baseline_passes_validate_snapshot() -> None:
    snapshot = _load_sample()
    assert validate_snapshot(snapshot) == ()


def test_arrival_adds_guest_without_mutating_baseline() -> None:
    baseline = _load_sample()
    before_hash = state_hash(baseline)
    g6 = CanonicalGuest(guest_id="G6", alias="Guest 6", needs_accessible=True)

    updated = apply_changes(baseline, [ArrivalChange(guest=g6)])

    assert state_hash(baseline) == before_hash
    assert len(baseline.guests) == 5
    assert any(g.guest_id == "G6" and g.needs_accessible for g in updated.guests)
    assert all(a.guest_id != "G6" for a in updated.assignments)
    assert state_hash(updated) != before_hash


def test_cancel_removes_guest_assignment_and_referencing_rules() -> None:
    baseline = _load_sample()

    updated = apply_changes(baseline, [CancelChange(guest_id="G2")])

    assert all(g.guest_id != "G2" for g in updated.guests)
    assert all(a.guest_id != "G2" for a in updated.assignments)
    # Both lock-g2 and pref-1 reference G2 and must be pruned.
    assert updated.rules == ()


def test_block_and_unblock_seat_toggle_usability() -> None:
    baseline = _load_sample()

    blocked = apply_changes(baseline, [BlockSeatChange(seat_id="B2")])
    seat_b2 = next(s for s in blocked.seats if s.seat_id == "B2")
    assert seat_b2.usable is False

    unblocked = apply_changes(blocked, [UnblockSeatChange(seat_id="B2")])
    seat_b2_restored = next(s for s in unblocked.seats if s.seat_id == "B2")
    assert seat_b2_restored.usable is True


def test_set_accessible_and_set_seat_accessible_update_flags() -> None:
    baseline = _load_sample()

    updated = apply_changes(
        baseline,
        [
            SetAccessibleChange(guest_id="G1", needs_accessible=True),
            SetSeatAccessibleChange(seat_id="B2", accessible=True),
        ],
    )

    g1 = next(g for g in updated.guests if g.guest_id == "G1")
    b2 = next(s for s in updated.seats if s.seat_id == "B2")
    assert g1.needs_accessible is True
    assert b2.accessible is True


def test_add_and_remove_rule_changes() -> None:
    baseline = _load_sample()
    new_rule = HardPairRule(
        rule_id="hard-sep",
        type=CanonicalRuleType.HARD_DIFFERENT,
        guest_a="G1",
        guest_b="G4",
    )

    added = apply_changes(baseline, [AddRuleChange(rule=new_rule)])
    assert any(r.rule_id == "hard-sep" for r in added.rules)

    removed = apply_changes(added, [RemoveRuleChange(rule_id="hard-sep")])
    assert all(r.rule_id != "hard-sep" for r in removed.rules)


def test_rejects_more_than_50_changes() -> None:
    baseline = _load_sample()
    changes = [BlockSeatChange(seat_id="B2") for _ in range(51)]

    with pytest.raises(DomainValidationError, match="50"):
        apply_changes(baseline, changes)


def test_rejects_unknown_targets_and_duplicate_arrival() -> None:
    baseline = _load_sample()

    with pytest.raises(DomainValidationError, match="UNKNOWN"):
        apply_changes(baseline, [CancelChange(guest_id="G999")])

    with pytest.raises(DomainValidationError, match="DUPLICATE"):
        apply_changes(
            baseline,
            [
                ArrivalChange(
                    guest=CanonicalGuest(guest_id="G1", alias="Dup", needs_accessible=False)
                )
            ],
        )


def test_validate_snapshot_detects_inaccessible_assignment_and_lock_conflict() -> None:
    raw = json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))
    # Seat G2 (assigned to non-accessible A2) requiring accessible seating.
    raw["guests"][1]["needsAccessible"] = True
    bad_acc = parse_snapshot(raw)
    acc_issues = validate_snapshot(bad_acc)
    assert any("ACCESSIB" in code for code in acc_issues)

    # Add conflicting lock pinning G2 to A1 while already assigned to A2.
    raw_lock = json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))
    raw_lock["rules"].append(LockRule(rule_id="lock-bad", guest_id="G2", seat_id="A1").to_dict())
    bad_lock = parse_snapshot(raw_lock)
    lock_issues = validate_snapshot(bad_lock)
    assert any("LOCK" in code for code in lock_issues)
