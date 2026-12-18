"""Deterministic bounded assignment solver.

The interface is intentionally solver-library agnostic.  The current exact
engine uses branch-and-bound so local tests remain reproducible without native
runtime dependencies; the boundary is ready for the OR-Tools CP-SAT adapter.
"""

from time import monotonic

from seatshift.domain.models import Assignment, Candidate, Guest, Snapshot, SolveResult, SolveStatus
from seatshift.verification.checker import canonical_digest, verify


def enumerate_verified(snapshot: Snapshot, *, deadline_seconds: float = 16.0) -> tuple[Candidate, ...]:
    """Enumerate verified assignments for bounded frontier/evaluation use.

    This is deliberately bounded by the caller's deadline and is only used for
    small supported instances. Large production instances should be handled by
    the CP-SAT adapter at this same interface.
    """
    started = monotonic()
    seats = tuple(seat for seat in snapshot.seats if seat.usable)
    found: list[Candidate] = []

    def visit(index: int, used: set[str], pairs: list[tuple[str, str]]) -> None:
        if monotonic() - started >= deadline_seconds:
            return
        if index == len(snapshot.guests):
            assignment = Assignment(tuple(pairs))
            candidate = Candidate(assignment, _movement(snapshot.guests, assignment), 0, canonical_digest(assignment))
            if not verify(snapshot, candidate):
                found.append(candidate)
            return
        guest = snapshot.guests[index]
        for seat in seats:
            if seat.id in used or (guest.needs_accessible and not seat.accessible):
                continue
            pairs.append((guest.id, seat.id))
            if _partial_rules_hold(snapshot, dict(pairs), index):
                visit(index + 1, used | {seat.id}, pairs)
            pairs.pop()

    if len(seats) >= len(snapshot.guests):
        visit(0, set(), [])
    return tuple(found)


def solve(snapshot: Snapshot, *, deadline_seconds: float = 16.0) -> SolveResult:
    started = monotonic()
    seats = tuple(seat for seat in snapshot.seats if seat.usable)
    guests = snapshot.guests
    if len(seats) < len(guests):
        return SolveResult(SolveStatus.INFEASIBLE, None, ("not enough usable seats",), monotonic() - started)
    best: Candidate | None = None
    timed_out = False

    def visit(index: int, used: set[str], pairs: list[tuple[str, str]]) -> None:
        nonlocal best, timed_out
        if monotonic() - started >= deadline_seconds:
            timed_out = True
            return
        if index == len(guests):
            assignment = Assignment(tuple(pairs))
            movement = _movement(guests, assignment)
            candidate = Candidate(assignment, movement, 0, canonical_digest(assignment))
            if verify(snapshot, candidate):
                return
            if best is None or (candidate.movement, candidate.preference_penalty) < (
                best.movement,
                best.preference_penalty,
            ):
                best = candidate
            return
        guest = guests[index]
        for seat in seats:
            if seat.id in used or (guest.needs_accessible and not seat.accessible):
                continue
            pairs.append((guest.id, seat.id))
            if _partial_rules_hold(snapshot, dict(pairs), index):
                visit(index + 1, used | {seat.id}, pairs)
            pairs.pop()

    visit(0, set(), [])
    elapsed = monotonic() - started
    if best is None:
        status = SolveStatus.UNKNOWN if timed_out else SolveStatus.INFEASIBLE
    else:
        status = SolveStatus.FEASIBLE if timed_out else SolveStatus.OPTIMAL
    return SolveResult(status, best, (), elapsed)


def _movement(guests: tuple[Guest, ...], assignment: Assignment) -> int:
    baseline = {guest.id: guest.baseline_seat_id for guest in guests}
    return sum(1 for guest, seat in assignment.guest_to_seat if baseline[guest] not in (None, seat))


def _partial_rules_hold(snapshot: Snapshot, mapping: dict[str, str], index: int) -> bool:
    seats = {seat.id: seat for seat in snapshot.seats}
    tables = {guest: seats[seat].table_id for guest, seat in mapping.items()}
    for rule in snapshot.rules:
        left, right = rule.guest_ids
        if left not in tables or right not in tables:
            continue
        same = tables[left] == tables[right]
        if rule.type.value == "SAME_TABLE" and not same:
            return False
        if rule.type.value == "DIFFERENT_TABLE" and same:
            return False
    return True

