"""Canonical Stage 09 snapshot models, deterministic serialization, and SHA-256 hashing."""

from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from enum import StrEnum
from typing import Any, Literal

from seatshift.domain.rules import (
    MAX_GUESTS,
    MAX_RULES,
    MAX_SEATS,
    MAX_TABLES,
    CanonicalRule,
    CanonicalRuleType,
    HardPairRule,
    LockRule,
    SoftPairRule,
    validate_id,
    validate_nfc_text,
)


class Wish(StrEnum):
    """What a guest would like about their seat. Plans may leave a wish unmet."""

    WARM = "WARM"
    COOL = "COOL"
    QUIET = "QUIET"
    NO_DRAUGHT = "NO_DRAUGHT"
    LESS_CROWDED = "LESS_CROWDED"
    GOOD_VIEW = "GOOD_VIEW"
    NEAR_FOOD = "NEAR_FOOD"
    NEAR_DRINKS = "NEAR_DRINKS"
    NEAR_RESTROOM = "NEAR_RESTROOM"


MAX_WISHES = 5


@dataclass(frozen=True, slots=True)
class CanonicalGuest:
    """Canonical Guest matching OpenAPI schema."""

    guest_id: str
    alias: str
    needs_accessible: bool
    wishes: tuple[Wish, ...] = ()

    def __post_init__(self) -> None:
        validate_id(self.guest_id, field_name="guestId")
        validate_nfc_text(self.alias, field_name="alias", min_len=1, max_len=80)
        if not isinstance(self.needs_accessible, bool):
            raise ValueError("needsAccessible must be a boolean.")
        wishes = tuple(sorted({Wish(wish) for wish in self.wishes}))
        if len(wishes) > MAX_WISHES:
            raise ValueError(f"wishes cannot exceed {MAX_WISHES}.")
        object.__setattr__(self, "wishes", wishes)

    def to_dict(self) -> dict[str, object]:
        result: dict[str, object] = {
            "guestId": self.guest_id,
            "alias": self.alias,
            "needsAccessible": self.needs_accessible,
        }
        # Left out when empty, so plans saved before wishes keep their hash.
        if self.wishes:
            result["wishes"] = [wish.value for wish in self.wishes]
        return result


@dataclass(frozen=True, slots=True)
class CanonicalTable:
    """Canonical Table matching OpenAPI schema."""

    table_id: str
    label: str
    capacity: int

    def __post_init__(self) -> None:
        validate_id(self.table_id, field_name="tableId")
        validate_nfc_text(self.label, field_name="label", min_len=1, max_len=80)
        if isinstance(self.capacity, bool) or not isinstance(self.capacity, int):
            raise ValueError("capacity must be an integer.")
        if not (1 <= self.capacity <= 200):
            raise ValueError("capacity must be between 1 and 200.")

    def to_dict(self) -> dict[str, object]:
        return {
            "tableId": self.table_id,
            "label": self.label,
            "capacity": self.capacity,
        }


@dataclass(frozen=True, slots=True)
class CanonicalSeat:
    """Canonical Seat matching OpenAPI schema."""

    seat_id: str
    table_id: str
    accessible: bool
    usable: bool

    def __post_init__(self) -> None:
        validate_id(self.seat_id, field_name="seatId")
        validate_id(self.table_id, field_name="tableId")
        if not isinstance(self.accessible, bool) or not isinstance(self.usable, bool):
            raise ValueError("accessible and usable must be booleans.")

    def to_dict(self) -> dict[str, object]:
        return {
            "seatId": self.seat_id,
            "tableId": self.table_id,
            "accessible": self.accessible,
            "usable": self.usable,
        }


@dataclass(frozen=True, slots=True)
class CanonicalAssignment:
    """Canonical guest-to-seat assignment pair."""

    guest_id: str
    seat_id: str

    def __post_init__(self) -> None:
        validate_id(self.guest_id, field_name="guestId")
        validate_id(self.seat_id, field_name="seatId")

    def to_dict(self) -> dict[str, object]:
        return {"guestId": self.guest_id, "seatId": self.seat_id}


@dataclass(frozen=True, slots=True)
class EventSnapshot:
    """Immutable canonical Snapshot matching docs/general/contracts/openapi.yaml."""

    schema_version: int
    title: str
    guests: tuple[CanonicalGuest, ...]
    tables: tuple[CanonicalTable, ...]
    seats: tuple[CanonicalSeat, ...]
    rules: tuple[CanonicalRule, ...]
    assignments: tuple[CanonicalAssignment, ...]

    def __post_init__(self) -> None:
        if isinstance(self.schema_version, bool) or self.schema_version != 1:
            raise ValueError("schemaVersion must be 1.")
        validate_nfc_text(self.title, field_name="title", min_len=1, max_len=120)
        if len(self.guests) > MAX_GUESTS:
            raise ValueError(f"guests cannot exceed {MAX_GUESTS}.")
        # A draft may start as an empty hall. Publishing requires tables and seats.
        if len(self.tables) > MAX_TABLES:
            raise ValueError(f"tables cannot exceed {MAX_TABLES}.")
        if len(self.seats) > MAX_SEATS:
            raise ValueError(f"seats cannot exceed {MAX_SEATS}.")
        if len(self.rules) > MAX_RULES:
            raise ValueError(f"rules cannot exceed {MAX_RULES}.")
        if len(self.assignments) > MAX_GUESTS:
            raise ValueError(f"assignments cannot exceed {MAX_GUESTS}.")

    def to_canonical_dict(self) -> dict[str, object]:
        """Return deterministically sorted plain dict matching OpenAPI Snapshot."""
        return {
            "schemaVersion": self.schema_version,
            "title": self.title,
            "guests": [g.to_dict() for g in sorted(self.guests, key=lambda x: x.guest_id)],
            "tables": [t.to_dict() for t in sorted(self.tables, key=lambda x: x.table_id)],
            "seats": [s.to_dict() for s in sorted(self.seats, key=lambda x: x.seat_id)],
            "rules": [r.to_dict() for r in sorted(self.rules, key=lambda x: x.rule_id)],
            "assignments": [
                a.to_dict() for a in sorted(self.assignments, key=lambda x: (x.guest_id, x.seat_id))
            ],
        }


def canonical_json(payload: object) -> str:
    """Serialize payload deterministically (sorted keys, compact separators, UTF-8)."""
    return json.dumps(
        payload,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
        allow_nan=False,
    )


def state_hash(snapshot: EventSnapshot) -> str:
    """Compute SHA-256 hex digest of canonicalized EventSnapshot."""
    encoded = canonical_json(snapshot.to_canonical_dict()).encode("utf-8")
    return hashlib.sha256(encoded).hexdigest()


def _parse_rule(raw: dict[str, Any]) -> CanonicalRule:
    rule_type = raw.get("type")
    if rule_type == CanonicalRuleType.LOCK.value:
        return LockRule(
            rule_id=raw["ruleId"],
            guest_id=raw["guestId"],
            seat_id=raw["seatId"],
        )
    if rule_type in (
        CanonicalRuleType.HARD_SAME.value,
        CanonicalRuleType.HARD_DIFFERENT.value,
    ):
        hard_type: Literal[CanonicalRuleType.HARD_SAME, CanonicalRuleType.HARD_DIFFERENT] = (
            CanonicalRuleType.HARD_SAME
            if rule_type == CanonicalRuleType.HARD_SAME.value
            else CanonicalRuleType.HARD_DIFFERENT
        )
        return HardPairRule(
            rule_id=raw["ruleId"],
            type=hard_type,
            guest_a=raw["guestA"],
            guest_b=raw["guestB"],
        )
    if rule_type in (
        CanonicalRuleType.PREFER_SAME.value,
        CanonicalRuleType.PREFER_DIFFERENT.value,
    ):
        soft_type: Literal[CanonicalRuleType.PREFER_SAME, CanonicalRuleType.PREFER_DIFFERENT] = (
            CanonicalRuleType.PREFER_SAME
            if rule_type == CanonicalRuleType.PREFER_SAME.value
            else CanonicalRuleType.PREFER_DIFFERENT
        )
        return SoftPairRule(
            rule_id=raw["ruleId"],
            type=soft_type,
            guest_a=raw["guestA"],
            guest_b=raw["guestB"],
            weight=raw["weight"],
        )
    raise ValueError(f"Unsupported rule type: {rule_type!r}.")


def parse_snapshot(raw: dict[str, Any]) -> EventSnapshot:
    """Parse and validate a raw OpenAPI Snapshot mapping."""
    return EventSnapshot(
        schema_version=raw["schemaVersion"],
        title=raw["title"],
        guests=tuple(
            CanonicalGuest(
                guest_id=g["guestId"],
                alias=g["alias"],
                needs_accessible=g["needsAccessible"],
                wishes=tuple(g.get("wishes", ())),
            )
            for g in raw["guests"]
        ),
        tables=tuple(
            CanonicalTable(
                table_id=t["tableId"],
                label=t["label"],
                capacity=t["capacity"],
            )
            for t in raw["tables"]
        ),
        seats=tuple(
            CanonicalSeat(
                seat_id=s["seatId"],
                table_id=s["tableId"],
                accessible=s["accessible"],
                usable=s["usable"],
            )
            for s in raw["seats"]
        ),
        rules=tuple(_parse_rule(r) for r in raw["rules"]),
        assignments=tuple(
            CanonicalAssignment(guest_id=a["guestId"], seat_id=a["seatId"])
            for a in raw["assignments"]
        ),
    )
