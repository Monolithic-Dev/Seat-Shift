"""Plain reasons why nobody could seat these guests, found without the solver."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass

from seatshift.domain.canonical import EventSnapshot
from seatshift.domain.rules import CanonicalRuleType, HardPairRule, LockRule

# The most IDs one conflict may list.
_MAX_REFS = 20


@dataclass(frozen=True, slots=True)
class Conflict:
    code: str
    message: str
    refs: tuple[str, ...] = ()


def find_conflicts(snapshot: EventSnapshot) -> tuple[Conflict, ...]:
    """Each conflict alone proves that no plan exists. An empty result proves nothing."""
    return (*_too_few_seats(snapshot), *_bad_locks(snapshot), *_bad_groups(snapshot))


def _too_few_seats(snapshot: EventSnapshot) -> list[Conflict]:
    usable = [seat for seat in snapshot.seats if seat.usable]
    accessible = [seat for seat in usable if seat.accessible]
    needing = [guest.guest_id for guest in snapshot.guests if guest.needs_accessible]
    found = []
    if len(snapshot.guests) > len(usable):
        found.append(
            Conflict(
                "NOT_ENOUGH_SEATS",
                f"There are {len(snapshot.guests)} guests but only {len(usable)} usable seats.",
            )
        )
    if len(needing) > len(accessible):
        found.append(
            Conflict(
                "NOT_ENOUGH_ACCESSIBLE_SEATS",
                f"{len(needing)} guests need an accessible seat"
                f" but only {len(accessible)} can be used.",
                tuple(needing[:_MAX_REFS]),
            )
        )
    return found


def _bad_locks(snapshot: EventSnapshot) -> list[Conflict]:
    seats = {seat.seat_id: seat for seat in snapshot.seats}
    guests = {guest.guest_id: guest for guest in snapshot.guests}
    holder: dict[str, str] = {}
    found = []
    for rule in snapshot.rules:
        if not isinstance(rule, LockRule):
            continue
        guest, seat = guests[rule.guest_id], seats[rule.seat_id]
        other = holder.setdefault(seat.seat_id, guest.guest_id)
        if not seat.usable:
            message = f"{guest.alias} is fixed to a seat that cannot be used."
        elif guest.needs_accessible and not seat.accessible:
            message = f"{guest.alias} needs an accessible seat but is fixed to another kind."
        elif other != guest.guest_id:
            message = f"{guests[other].alias} and {guest.alias} are fixed to the same seat."
        else:
            continue
        found.append(Conflict("IMPOSSIBLE_LOCK", message, (guest.guest_id, seat.seat_id)))
    return found


def _bad_groups(snapshot: EventSnapshot) -> list[Conflict]:
    """Check each set of guests who must share a table."""
    pairs = [rule for rule in snapshot.rules if isinstance(rule, HardPairRule)]
    group_of = {guest.guest_id: {guest.guest_id} for guest in snapshot.guests}
    for rule in pairs:
        if rule.type == CanonicalRuleType.HARD_SAME:
            merged = group_of[rule.guest_a] | group_of[rule.guest_b]
            for guest_id in merged:
                group_of[guest_id] = merged

    seats_at: dict[str, int] = defaultdict(int)
    for seat in snapshot.seats:
        if seat.usable:
            seats_at[seat.table_id] += 1
    largest = max(
        (min(seats_at[table.table_id], table.capacity) for table in snapshot.tables), default=0
    )
    aliases = {guest.guest_id: guest.alias for guest in snapshot.guests}
    found = []
    for group in {min(group): group for group in group_of.values()}.values():
        if len(group) > max(largest, 1):
            found.append(
                Conflict(
                    "GROUP_TOO_BIG",
                    f"{len(group)} guests must share a table,"
                    f" but the largest open table seats {largest}.",
                    tuple(sorted(group)[:_MAX_REFS]),
                )
            )
    for rule in pairs:
        if rule.type == CanonicalRuleType.HARD_DIFFERENT and rule.guest_b in group_of[rule.guest_a]:
            found.append(
                Conflict(
                    "TOGETHER_AND_APART",
                    f"{aliases[rule.guest_a]} and {aliases[rule.guest_b]} must sit"
                    " both together and apart.",
                    (rule.guest_a, rule.guest_b),
                )
            )
    return found
