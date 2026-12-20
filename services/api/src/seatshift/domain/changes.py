"""Cross-entity snapshot validator and pure deterministic change transition engine."""

from __future__ import annotations

from collections import Counter
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal

from seatshift.domain.canonical import (
    CanonicalAssignment,
    CanonicalGuest,
    CanonicalSeat,
    CanonicalTable,
    EventSnapshot,
)
from seatshift.domain.rules import (
    MAX_CHANGES,
    MAX_GUESTS,
    MAX_RULES,
    CanonicalRule,
    CanonicalRuleType,
    HardPairRule,
    LockRule,
)


class DomainValidationError(ValueError):
    """Raised when a change batch or snapshot violates canonical domain invariants."""


@dataclass(frozen=True, slots=True)
class ArrivalChange:
    guest: CanonicalGuest
    type: Literal["ARRIVAL"] = "ARRIVAL"


@dataclass(frozen=True, slots=True)
class CancelChange:
    guest_id: str
    type: Literal["CANCEL"] = "CANCEL"


@dataclass(frozen=True, slots=True)
class BlockSeatChange:
    seat_id: str
    type: Literal["BLOCK_SEAT"] = "BLOCK_SEAT"


@dataclass(frozen=True, slots=True)
class UnblockSeatChange:
    seat_id: str
    type: Literal["UNBLOCK_SEAT"] = "UNBLOCK_SEAT"


@dataclass(frozen=True, slots=True)
class SetAccessibleChange:
    guest_id: str
    needs_accessible: bool
    type: Literal["SET_ACCESSIBLE"] = "SET_ACCESSIBLE"


@dataclass(frozen=True, slots=True)
class SetSeatAccessibleChange:
    seat_id: str
    accessible: bool
    type: Literal["SET_SEAT_ACCESSIBLE"] = "SET_SEAT_ACCESSIBLE"


@dataclass(frozen=True, slots=True)
class AddRuleChange:
    rule: CanonicalRule
    type: Literal["ADD_RULE"] = "ADD_RULE"


@dataclass(frozen=True, slots=True)
class RemoveRuleChange:
    rule_id: str
    type: Literal["REMOVE_RULE"] = "REMOVE_RULE"


CanonicalChange = (
    ArrivalChange
    | CancelChange
    | BlockSeatChange
    | UnblockSeatChange
    | SetAccessibleChange
    | SetSeatAccessibleChange
    | AddRuleChange
    | RemoveRuleChange
)


def _duplicate_ids(items: Sequence[str], code: str) -> list[str]:
    counts = Counter(items)
    return [f"{code}:{item_id}" for item_id, count in sorted(counts.items()) if count > 1]


def validate_snapshot(snapshot: EventSnapshot) -> tuple[str, ...]:
    """Check cross-entity invariants and return deterministic issue code strings."""
    issues: list[str] = []
    if not snapshot.tables:
        issues.append("NO_TABLES")
    if not snapshot.seats:
        issues.append("NO_SEATS")
    issues.extend(_duplicate_ids([g.guest_id for g in snapshot.guests], "DUPLICATE_GUEST"))
    issues.extend(_duplicate_ids([t.table_id for t in snapshot.tables], "DUPLICATE_TABLE"))
    issues.extend(_duplicate_ids([s.seat_id for s in snapshot.seats], "DUPLICATE_SEAT"))
    issues.extend(_duplicate_ids([r.rule_id for r in snapshot.rules], "DUPLICATE_RULE"))

    tables: dict[str, CanonicalTable] = {t.table_id: t for t in snapshot.tables}
    seats: dict[str, CanonicalSeat] = {s.seat_id: s for s in snapshot.seats}
    guests: dict[str, CanonicalGuest] = {g.guest_id: g for g in snapshot.guests}

    seats_per_table: Counter[str] = Counter()
    for seat in snapshot.seats:
        if seat.table_id not in tables:
            issues.append(f"UNKNOWN_TABLE:{seat.seat_id}:{seat.table_id}")
        else:
            seats_per_table[seat.table_id] += 1

    for table_id, count in sorted(seats_per_table.items()):
        if count > tables[table_id].capacity:
            issues.append(f"TABLE_SEAT_OVER_CAPACITY:{table_id}")

    seen_guests: set[str] = set()
    seen_seats: set[str] = set()
    assigned: dict[str, str] = {}
    table_guests: Counter[str] = Counter()

    for item in snapshot.assignments:
        if item.guest_id in seen_guests:
            issues.append(f"DUPLICATE_ASSIGNED_GUEST:{item.guest_id}")
        if item.seat_id in seen_seats:
            issues.append(f"DUPLICATE_ASSIGNED_SEAT:{item.seat_id}")
        seen_guests.add(item.guest_id)
        seen_seats.add(item.seat_id)
        guest = guests.get(item.guest_id)
        assigned_seat = seats.get(item.seat_id)
        if guest is None:
            issues.append(f"UNKNOWN_ASSIGNED_GUEST:{item.guest_id}")
            continue
        if assigned_seat is None:
            issues.append(f"UNKNOWN_ASSIGNED_SEAT:{item.seat_id}")
            continue
        if not assigned_seat.usable:
            issues.append(f"UNUSABLE_SEAT_ASSIGNED:{item.guest_id}:{item.seat_id}")
        if guest.needs_accessible and not assigned_seat.accessible:
            issues.append(f"ACCESSIBILITY_VIOLATION:{item.guest_id}:{item.seat_id}")
        assigned[item.guest_id] = item.seat_id
        table_guests[assigned_seat.table_id] += 1

    for table_id, count in sorted(table_guests.items()):
        if table_id in tables and count > tables[table_id].capacity:
            issues.append(f"TABLE_OVER_CAPACITY:{table_id}")

    for rule in snapshot.rules:
        if isinstance(rule, LockRule):
            if rule.guest_id not in guests:
                issues.append(f"UNKNOWN_RULE_GUEST:{rule.rule_id}:{rule.guest_id}")
            if rule.seat_id not in seats:
                issues.append(f"UNKNOWN_RULE_SEAT:{rule.rule_id}:{rule.seat_id}")
            if rule.guest_id in assigned and assigned[rule.guest_id] != rule.seat_id:
                issues.append(f"LOCK_VIOLATION:{rule.rule_id}:{rule.guest_id}")
        else:
            if rule.guest_a not in guests:
                issues.append(f"UNKNOWN_RULE_GUEST:{rule.rule_id}:{rule.guest_a}")
            if rule.guest_b not in guests:
                issues.append(f"UNKNOWN_RULE_GUEST:{rule.rule_id}:{rule.guest_b}")
            if (
                isinstance(rule, HardPairRule)
                and rule.guest_a in assigned
                and rule.guest_b in assigned
            ):
                table_a = seats[assigned[rule.guest_a]].table_id
                table_b = seats[assigned[rule.guest_b]].table_id
                if rule.type == CanonicalRuleType.HARD_SAME and table_a != table_b:
                    issues.append(f"HARD_SAME_VIOLATION:{rule.rule_id}")
                if rule.type == CanonicalRuleType.HARD_DIFFERENT and table_a == table_b:
                    issues.append(f"HARD_DIFFERENT_VIOLATION:{rule.rule_id}")

    return tuple(issues)


def _rule_references_guest(rule: CanonicalRule, guest_id: str) -> bool:
    if isinstance(rule, LockRule):
        return rule.guest_id == guest_id
    return rule.guest_a == guest_id or rule.guest_b == guest_id


def apply_changes(snapshot: EventSnapshot, changes: Sequence[CanonicalChange]) -> EventSnapshot:
    """Apply an ordered batch of changes purely, returning a new immutable EventSnapshot."""
    if len(changes) > MAX_CHANGES:
        raise DomainValidationError(f"Cannot apply more than {MAX_CHANGES} changes per request.")

    guests: dict[str, CanonicalGuest] = {g.guest_id: g for g in snapshot.guests}
    seats: dict[str, CanonicalSeat] = {s.seat_id: s for s in snapshot.seats}
    rules: dict[str, CanonicalRule] = {r.rule_id: r for r in snapshot.rules}
    assignments: dict[str, CanonicalAssignment] = {a.guest_id: a for a in snapshot.assignments}

    for change in changes:
        if isinstance(change, ArrivalChange):
            if change.guest.guest_id in guests:
                raise DomainValidationError(f"DUPLICATE_GUEST:{change.guest.guest_id}")
            if len(guests) >= MAX_GUESTS:
                raise DomainValidationError(f"MAX_GUESTS_EXCEEDED:{MAX_GUESTS}")
            guests[change.guest.guest_id] = change.guest
        elif isinstance(change, CancelChange):
            if change.guest_id not in guests:
                raise DomainValidationError(f"UNKNOWN_GUEST:{change.guest_id}")
            del guests[change.guest_id]
            assignments.pop(change.guest_id, None)
            rules = {
                rid: rule
                for rid, rule in rules.items()
                if not _rule_references_guest(rule, change.guest_id)
            }
        elif isinstance(change, BlockSeatChange):
            seat = seats.get(change.seat_id)
            if seat is None:
                raise DomainValidationError(f"UNKNOWN_SEAT:{change.seat_id}")
            seats[change.seat_id] = CanonicalSeat(
                seat_id=seat.seat_id,
                table_id=seat.table_id,
                accessible=seat.accessible,
                usable=False,
            )
        elif isinstance(change, UnblockSeatChange):
            seat = seats.get(change.seat_id)
            if seat is None:
                raise DomainValidationError(f"UNKNOWN_SEAT:{change.seat_id}")
            seats[change.seat_id] = CanonicalSeat(
                seat_id=seat.seat_id,
                table_id=seat.table_id,
                accessible=seat.accessible,
                usable=True,
            )
        elif isinstance(change, SetAccessibleChange):
            guest = guests.get(change.guest_id)
            if guest is None:
                raise DomainValidationError(f"UNKNOWN_GUEST:{change.guest_id}")
            guests[change.guest_id] = CanonicalGuest(
                guest_id=guest.guest_id,
                alias=guest.alias,
                needs_accessible=change.needs_accessible,
            )
        elif isinstance(change, SetSeatAccessibleChange):
            seat = seats.get(change.seat_id)
            if seat is None:
                raise DomainValidationError(f"UNKNOWN_SEAT:{change.seat_id}")
            seats[change.seat_id] = CanonicalSeat(
                seat_id=seat.seat_id,
                table_id=seat.table_id,
                accessible=change.accessible,
                usable=seat.usable,
            )
        elif isinstance(change, AddRuleChange):
            if change.rule.rule_id in rules:
                raise DomainValidationError(f"DUPLICATE_RULE:{change.rule.rule_id}")
            if len(rules) >= MAX_RULES:
                raise DomainValidationError(f"MAX_RULES_EXCEEDED:{MAX_RULES}")
            rules[change.rule.rule_id] = change.rule
        elif isinstance(change, RemoveRuleChange):
            if change.rule_id not in rules:
                raise DomainValidationError(f"UNKNOWN_RULE:{change.rule_id}")
            del rules[change.rule_id]

    return EventSnapshot(
        schema_version=snapshot.schema_version,
        title=snapshot.title,
        guests=tuple(guests[k] for k in sorted(guests)),
        tables=snapshot.tables,
        seats=tuple(seats[k] for k in sorted(seats)),
        rules=tuple(rules[k] for k in sorted(rules)),
        assignments=tuple(assignments[k] for k in sorted(assignments)),
    )
