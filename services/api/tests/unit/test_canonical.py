"""Unit tests for canonical Stage 09 models, validators, and deterministic hashing."""

from __future__ import annotations

import json
import unicodedata
from pathlib import Path

import pytest

from seatshift.domain.canonical import canonical_json, parse_snapshot, state_hash
from seatshift.domain.rules import (
    CanonicalRuleType,
    HardPairRule,
    LockRule,
    SoftPairRule,
    validate_id,
    validate_nfc_text,
)

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def test_six_seat_sample_loads_and_hashes_deterministically() -> None:
    raw = json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))
    snapshot_a = parse_snapshot(raw)

    reordered = dict(raw)
    reordered["guests"] = list(reversed(raw["guests"]))
    reordered["seats"] = list(reversed(raw["seats"]))
    reordered["rules"] = list(reversed(raw["rules"]))
    reordered["assignments"] = list(reversed(raw["assignments"]))
    snapshot_b = parse_snapshot(reordered)

    assert len(snapshot_a.tables) == 2
    assert len(snapshot_a.seats) == 6
    assert len(snapshot_a.guests) == 5
    assert state_hash(snapshot_a) == state_hash(snapshot_b)
    assert len(state_hash(snapshot_a)) == 64


def test_canonical_json_is_key_order_independent() -> None:
    left = {"b": 2, "a": {"y": True, "x": [1, 2]}}
    right = {"a": {"x": [1, 2], "y": True}, "b": 2}
    assert canonical_json(left) == canonical_json(right)
    assert canonical_json(left) == '{"a":{"x":[1,2],"y":true},"b":2}'


@pytest.mark.parametrize("bad_id", ["", "has space", "bad/slash", "a" * 65, "semi;colon"])
def test_validate_id_rejects_invalid_patterns(bad_id: str) -> None:
    with pytest.raises(ValueError, match="must match"):
        validate_id(bad_id)


def test_validate_nfc_text_rejects_non_nfc_and_control_chars() -> None:
    decomposed = unicodedata.normalize("NFD", "café")
    with pytest.raises(ValueError, match="NFC"):
        validate_nfc_text(decomposed, field_name="alias")
    with pytest.raises(ValueError, match="control"):
        validate_nfc_text("Guest\nOne", field_name="alias")


def test_rule_validation_enforces_distinct_guests_and_weight_bounds() -> None:
    lock = LockRule(rule_id="lock-1", guest_id="G2", seat_id="A2")
    assert lock.to_dict() == {"ruleId": "lock-1", "type": "LOCK", "guestId": "G2", "seatId": "A2"}

    with pytest.raises(ValueError, match="distinct"):
        HardPairRule(
            rule_id="hp-1",
            type=CanonicalRuleType.HARD_SAME,
            guest_a="G1",
            guest_b="G1",
        )

    with pytest.raises(ValueError, match="between 1 and 10"):
        SoftPairRule(
            rule_id="sp-1",
            type=CanonicalRuleType.PREFER_SAME,
            guest_a="G1",
            guest_b="G2",
            weight=11,
        )
    with pytest.raises(ValueError, match="between 1 and 10"):
        SoftPairRule(
            rule_id="sp-2",
            type=CanonicalRuleType.PREFER_DIFFERENT,
            guest_a="G1",
            guest_b="G2",
            weight=0,
        )
