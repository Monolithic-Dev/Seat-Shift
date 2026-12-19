"""Canonical Stage 09 rule models and strict NFC/identifier validators."""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from enum import StrEnum
from typing import Literal

ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{1,64}$")

MAX_GUESTS = 200
MAX_SEATS = 200
MAX_TABLES = 30
MAX_RULES = 500
MAX_CHANGES = 50
MIN_RULE_WEIGHT = 1
MAX_RULE_WEIGHT = 10


class CanonicalRuleType(StrEnum):
    """Canonical rule discriminators from docs/general/contracts/openapi.yaml."""

    LOCK = "LOCK"
    HARD_SAME = "HARD_SAME"
    HARD_DIFFERENT = "HARD_DIFFERENT"
    PREFER_SAME = "PREFER_SAME"
    PREFER_DIFFERENT = "PREFER_DIFFERENT"


def validate_nfc_text(value: str, *, field_name: str, min_len: int = 1, max_len: int = 80) -> str:
    """Validate string length and require Unicode NFC normalization."""
    if not isinstance(value, str):
        raise ValueError(f"{field_name} must be a string.")
    if value != unicodedata.normalize("NFC", value):
        raise ValueError(f"{field_name} must be Unicode NFC-normalized.")
    if not (min_len <= len(value) <= max_len):
        raise ValueError(f"{field_name} length must be between {min_len} and {max_len}.")
    if any(unicodedata.category(ch) == "Cc" for ch in value):
        raise ValueError(f"{field_name} must not contain control characters.")
    return value


def validate_id(value: str, *, field_name: str = "id") -> str:
    """Validate canonical identifier against ^[A-Za-z0-9_-]{1,64}$."""
    if not isinstance(value, str) or not ID_PATTERN.fullmatch(value):
        raise ValueError(f"{field_name} must match ^[A-Za-z0-9_-]{{1,64}}$.")
    return value


def validate_weight(weight: int) -> int:
    """Validate soft rule preference weight in [1, 10]."""
    if isinstance(weight, bool) or not isinstance(weight, int):
        raise ValueError("weight must be an integer.")
    if not (MIN_RULE_WEIGHT <= weight <= MAX_RULE_WEIGHT):
        raise ValueError(f"weight must be between {MIN_RULE_WEIGHT} and {MAX_RULE_WEIGHT}.")
    return weight


@dataclass(frozen=True, slots=True)
class LockRule:
    """Hard pin requiring guest_id to sit at seat_id."""

    rule_id: str
    guest_id: str
    seat_id: str
    type: Literal[CanonicalRuleType.LOCK] = CanonicalRuleType.LOCK

    def __post_init__(self) -> None:
        validate_id(self.rule_id, field_name="ruleId")
        validate_id(self.guest_id, field_name="guestId")
        validate_id(self.seat_id, field_name="seatId")
        if self.type != CanonicalRuleType.LOCK:
            raise ValueError("LockRule type must be LOCK.")

    def to_dict(self) -> dict[str, object]:
        return {
            "ruleId": self.rule_id,
            "type": self.type.value,
            "guestId": self.guest_id,
            "seatId": self.seat_id,
        }


@dataclass(frozen=True, slots=True)
class HardPairRule:
    """Hard constraint linking two distinct guests."""

    rule_id: str
    type: Literal[CanonicalRuleType.HARD_SAME, CanonicalRuleType.HARD_DIFFERENT]
    guest_a: str
    guest_b: str

    def __post_init__(self) -> None:
        validate_id(self.rule_id, field_name="ruleId")
        validate_id(self.guest_a, field_name="guestA")
        validate_id(self.guest_b, field_name="guestB")
        if self.type not in (CanonicalRuleType.HARD_SAME, CanonicalRuleType.HARD_DIFFERENT):
            raise ValueError("HardPairRule type must be HARD_SAME or HARD_DIFFERENT.")
        if self.guest_a == self.guest_b:
            raise ValueError("HardPairRule requires two distinct guests.")

    def to_dict(self) -> dict[str, object]:
        return {
            "ruleId": self.rule_id,
            "type": self.type.value,
            "guestA": self.guest_a,
            "guestB": self.guest_b,
        }


@dataclass(frozen=True, slots=True)
class SoftPairRule:
    """Weighted preference linking two distinct guests (weight 1..10)."""

    rule_id: str
    type: Literal[CanonicalRuleType.PREFER_SAME, CanonicalRuleType.PREFER_DIFFERENT]
    guest_a: str
    guest_b: str
    weight: int

    def __post_init__(self) -> None:
        validate_id(self.rule_id, field_name="ruleId")
        validate_id(self.guest_a, field_name="guestA")
        validate_id(self.guest_b, field_name="guestB")
        validate_weight(self.weight)
        if self.type not in (CanonicalRuleType.PREFER_SAME, CanonicalRuleType.PREFER_DIFFERENT):
            raise ValueError("SoftPairRule type must be PREFER_SAME or PREFER_DIFFERENT.")
        if self.guest_a == self.guest_b:
            raise ValueError("SoftPairRule requires two distinct guests.")

    def to_dict(self) -> dict[str, object]:
        return {
            "ruleId": self.rule_id,
            "type": self.type.value,
            "guestA": self.guest_a,
            "guestB": self.guest_b,
            "weight": self.weight,
        }


CanonicalRule = LockRule | HardPairRule | SoftPairRule
