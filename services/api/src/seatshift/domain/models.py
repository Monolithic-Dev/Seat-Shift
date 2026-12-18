"""Canonical, transport-independent seating models.

The module deliberately contains no HTTP, AWS, or solver imports.  IDs are
stable strings and all collections are immutable at the domain boundary.
"""

from dataclasses import dataclass
from enum import StrEnum
from typing import Final


class RuleType(StrEnum):
    SAME_TABLE = "SAME_TABLE"
    DIFFERENT_TABLE = "DIFFERENT_TABLE"
    SAME_SEAT = "SAME_SEAT"
    ACCESSIBLE = "ACCESSIBLE"


class SolveStatus(StrEnum):
    OPTIMAL = "OPTIMAL"
    FEASIBLE = "FEASIBLE"
    INFEASIBLE = "INFEASIBLE"
    UNKNOWN = "UNKNOWN"
    MODEL_INVALID = "MODEL_INVALID"


MAX_GUESTS: Final = 200
MAX_SEATS: Final = 200
MAX_TABLES: Final = 30
MAX_RULES: Final = 500


@dataclass(frozen=True, slots=True)
class Table:
    id: str
    capacity: int

    def __post_init__(self) -> None:
        if not self.id or self.capacity <= 0:
            raise ValueError("table id and positive capacity are required")


@dataclass(frozen=True, slots=True)
class Seat:
    id: str
    table_id: str
    usable: bool = True
    accessible: bool = False


@dataclass(frozen=True, slots=True)
class Guest:
    id: str
    baseline_seat_id: str | None = None
    needs_accessible: bool = False


@dataclass(frozen=True, slots=True)
class Rule:
    id: str
    type: RuleType
    guest_ids: tuple[str, ...]
    hard: bool = True


@dataclass(frozen=True, slots=True)
class Snapshot:
    tables: tuple[Table, ...]
    seats: tuple[Seat, ...]
    guests: tuple[Guest, ...]
    rules: tuple[Rule, ...] = ()

    def __post_init__(self) -> None:
        _validate_snapshot(self)


@dataclass(frozen=True, slots=True)
class Assignment:
    guest_to_seat: tuple[tuple[str, str], ...]

    def as_dict(self) -> dict[str, str]:
        return dict(self.guest_to_seat)


@dataclass(frozen=True, slots=True)
class Candidate:
    assignment: Assignment
    movement: int
    preference_penalty: int
    digest: str


@dataclass(frozen=True, slots=True)
class SolveResult:
    status: SolveStatus
    candidate: Candidate | None
    violations: tuple[str, ...] = ()
    elapsed_seconds: float = 0.0


def _validate_snapshot(snapshot: Snapshot) -> None:
    if len(snapshot.guests) > MAX_GUESTS or len(snapshot.seats) > MAX_SEATS:
        raise ValueError("snapshot exceeds guest or seat limit")
    if len(snapshot.tables) > MAX_TABLES or len(snapshot.rules) > MAX_RULES:
        raise ValueError("snapshot exceeds table or rule limit")
    table_ids = [table.id for table in snapshot.tables]
    seat_ids = [seat.id for seat in snapshot.seats]
    guest_ids = [guest.id for guest in snapshot.guests]
    if len(set(table_ids)) != len(table_ids) or len(set(seat_ids)) != len(seat_ids):
        raise ValueError("duplicate table or seat id")
    if len(set(guest_ids)) != len(guest_ids):
        raise ValueError("duplicate guest id")
    table_set, seat_map, guest_set = (
        set(table_ids),
        {seat.id: seat for seat in snapshot.seats},
        set(guest_ids),
    )
    for seat in snapshot.seats:
        if seat.table_id not in table_set:
            raise ValueError(f"unknown table for seat {seat.id}")
    for guest in snapshot.guests:
        if guest.baseline_seat_id is not None and guest.baseline_seat_id not in seat_map:
            raise ValueError(f"unknown baseline seat for guest {guest.id}")
    for rule in snapshot.rules:
        if (
            not rule.id
            or len(rule.guest_ids) != 2
            or any(g not in guest_set for g in rule.guest_ids)
        ):
            raise ValueError(f"invalid rule {rule.id}")
