"""Independent fail-closed verifier for solver candidates."""

from hashlib import sha256

from seatshift.domain.models import Assignment, Candidate, RuleType, Snapshot


def canonical_digest(assignment: Assignment) -> str:
    payload = "|".join(f"{guest}={seat}" for guest, seat in assignment.guest_to_seat)
    return sha256(payload.encode("utf-8")).hexdigest()


def verify(snapshot: Snapshot, candidate: Candidate) -> tuple[str, ...]:
    errors: list[str] = []
    mapping = candidate.assignment.as_dict()
    seats = {seat.id: seat for seat in snapshot.seats}
    guests = {guest.id: guest for guest in snapshot.guests}
    if set(mapping) != set(guests):
        errors.append("assignment must contain every guest exactly once")
    if len(mapping.values()) != len(set(mapping.values())):
        errors.append("a seat is assigned to more than one guest")
    for guest_id, seat_id in mapping.items():
        seat = seats.get(seat_id)
        guest = guests.get(guest_id)
        if seat is None:
            errors.append(f"unknown seat: {seat_id}")
            continue
        if guest is not None and not seat.usable:
            errors.append(f"unusable seat: {seat_id}")
        if guest is not None and guest.needs_accessible and not seat.accessible:
            errors.append(f"accessibility violation: {guest_id}")
    table_by_guest = {
        guest: seats[seat].table_id for guest, seat in mapping.items() if seat in seats
    }
    for rule in snapshot.rules:
        left, right = rule.guest_ids
        if left not in table_by_guest or right not in table_by_guest:
            continue
        same = table_by_guest[left] == table_by_guest[right]
        violated = (rule.type in (RuleType.SAME_TABLE, RuleType.SAME_SEAT) and not same) or (
            rule.type == RuleType.DIFFERENT_TABLE and same
        )
        if violated and rule.hard:
            errors.append(f"rule violation: {rule.id}")
    expected_digest = canonical_digest(candidate.assignment)
    if candidate.digest != expected_digest:
        errors.append("candidate digest mismatch")
    expected_movement = sum(
        1
        for guest_id, seat_id in mapping.items()
        if guests[guest_id].baseline_seat_id not in (None, seat_id)
    )
    if candidate.movement != expected_movement:
        errors.append("movement score mismatch")
    if candidate.preference_penalty != preference_penalty(snapshot, candidate.assignment):
        errors.append("preference penalty mismatch")
    return tuple(sorted(set(errors)))


def preference_penalty(snapshot: Snapshot, assignment: Assignment) -> int:
    seats = {seat.id: seat for seat in snapshot.seats}
    mapping = assignment.as_dict()
    tables = {guest: seats[seat].table_id for guest, seat in mapping.items() if seat in seats}
    penalty = 0
    for rule in snapshot.rules:
        left, right = rule.guest_ids
        if left not in tables or right not in tables:
            continue
        same = tables[left] == tables[right]
        violated = (rule.type in (RuleType.SAME_TABLE, RuleType.SAME_SEAT) and not same) or (
            rule.type == RuleType.DIFFERENT_TABLE and same
        )
        if violated and not rule.hard:
            penalty += 1
    return penalty
