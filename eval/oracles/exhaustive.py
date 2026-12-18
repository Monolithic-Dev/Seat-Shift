"""Independent exhaustive oracle for tiny seating instances."""

from itertools import permutations

from seatshift.domain.models import Assignment, Candidate, Snapshot
from seatshift.verification.checker import canonical_digest, verify


def best(snapshot: Snapshot) -> Candidate | None:
    usable = tuple(seat.id for seat in snapshot.seats if seat.usable)
    if len(usable) < len(snapshot.guests):
        return None
    winner: Candidate | None = None
    for seats in permutations(usable, len(snapshot.guests)):
        assignment = Assignment(
            tuple((guest.id, seat) for guest, seat in zip(snapshot.guests, seats))
        )
        movement = sum(
            guest.baseline_seat_id not in (None, seat)
            for guest, (_, seat) in zip(snapshot.guests, assignment.guest_to_seat)
        )
        candidate = Candidate(assignment, movement, 0, canonical_digest(assignment))
        if verify(snapshot, candidate):
            continue
        if winner is None or candidate.movement < winner.movement:
            winner = candidate
    return winner
