"""Deterministic bounded assignment solver.

The interface is intentionally solver-library agnostic.  The current exact
engine uses branch-and-bound so local tests remain reproducible without native
runtime dependencies; the boundary is ready for the OR-Tools CP-SAT adapter.
"""

from time import monotonic

from ortools.sat.python import cp_model

from seatshift.domain.models import Assignment, Candidate, Guest, Snapshot, SolveResult, SolveStatus
from seatshift.verification.checker import canonical_digest, preference_penalty, verify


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
            candidate = Candidate(assignment, _movement(snapshot.guests, assignment), preference_penalty(snapshot, assignment), canonical_digest(assignment))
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
    return _solve_cp_sat(snapshot, deadline_seconds=deadline_seconds)


def _solve_cp_sat(snapshot: Snapshot, *, deadline_seconds: float) -> SolveResult:
    started = monotonic()
    seats = tuple(seat for seat in snapshot.seats if seat.usable)
    guests = snapshot.guests
    if len(seats) < len(guests):
        return SolveResult(SolveStatus.INFEASIBLE, None, ("not enough usable seats",), monotonic() - started)
    model = cp_model.CpModel()
    assignment = {
        (guest.id, seat.id): model.new_bool_var(f"seat_{guest.id}_{seat.id}")
        for guest in guests
        for seat in seats
    }
    for guest in guests:
        allowed = [assignment[(guest.id, seat.id)] for seat in seats if not guest.needs_accessible or seat.accessible]
        if not allowed:
            return SolveResult(SolveStatus.INFEASIBLE, None, (f"no accessible seat for {guest.id}",), monotonic() - started)
        model.add_exactly_one(allowed)
    for seat in seats:
        model.add_at_most_one(assignment[(guest.id, seat.id)] for guest in guests)
    for rule in snapshot.rules:
        left, right = rule.guest_ids
        left_tables = {
            table.id: [assignment[(left, seat.id)] for seat in seats if seat.table_id == table.id]
            for table in snapshot.tables
        }
        right_tables = {
            table.id: [assignment[(right, seat.id)] for seat in seats if seat.table_id == table.id]
            for table in snapshot.tables
        }
        if rule.hard and rule.type.value == "SAME_TABLE":
            for table in snapshot.tables:
                model.add(sum(left_tables[table.id]) == sum(right_tables[table.id]))
        elif rule.hard and rule.type.value == "DIFFERENT_TABLE":
            for table in snapshot.tables:
                model.add(sum(left_tables[table.id]) + sum(right_tables[table.id]) <= 1)
    moved = []
    for guest in guests:
        if guest.baseline_seat_id is None:
            continue
        baseline = assignment.get((guest.id, guest.baseline_seat_id))
        if baseline is not None:
            moved.append(1 - baseline)
        else:
            moved.append(1)
    preference_terms = []
    for rule in snapshot.rules:
        if rule.hard or rule.type.value not in ("SAME_TABLE", "DIFFERENT_TABLE"):
            continue
        left, right = rule.guest_ids
        for table in snapshot.tables:
            left_here = model.new_bool_var(f"soft_left_{rule.id}_{table.id}")
            right_here = model.new_bool_var(f"soft_right_{rule.id}_{table.id}")
            model.add(left_here == sum(assignment[(left, seat.id)] for seat in seats if seat.table_id == table.id))
            model.add(right_here == sum(assignment[(right, seat.id)] for seat in seats if seat.table_id == table.id))
            together = model.new_bool_var(f"soft_{rule.id}_{table.id}")
            model.add_bool_and([left_here, right_here]).only_enforce_if(together)
            model.add_bool_or([left_here.Not(), right_here.Not()]).only_enforce_if(together.Not())
            if rule.type.value == "SAME_TABLE":
                preference_terms.append(1 - together)
            else:
                preference_terms.append(together)
    model.minimize(sum(moved) * 1000 + sum(preference_terms))
    solver = cp_model.CpSolver()
    solver.parameters.max_time_in_seconds = max(0.001, deadline_seconds)
    solver.parameters.num_search_workers = 1
    solver.parameters.random_seed = 20261218
    status = solver.solve(model)
    elapsed = monotonic() - started
    status_map = {
        cp_model.OPTIMAL: SolveStatus.OPTIMAL,
        cp_model.FEASIBLE: SolveStatus.FEASIBLE,
        cp_model.INFEASIBLE: SolveStatus.INFEASIBLE,
        cp_model.UNKNOWN: SolveStatus.UNKNOWN,
        cp_model.MODEL_INVALID: SolveStatus.MODEL_INVALID,
    }
    result_status = status_map.get(status, SolveStatus.UNKNOWN)
    if result_status not in (SolveStatus.OPTIMAL, SolveStatus.FEASIBLE):
        return SolveResult(result_status, None, (), elapsed)
    pairs = tuple(
        (guest.id, seat.id)
        for guest in guests
        for seat in seats
        if solver.value(assignment[(guest.id, seat.id)])
    )
    candidate_assignment = Assignment(pairs)
    candidate = Candidate(candidate_assignment, _movement(guests, candidate_assignment), preference_penalty(snapshot, candidate_assignment), canonical_digest(candidate_assignment))
    errors = verify(snapshot, candidate)
    if errors:
        return SolveResult(SolveStatus.MODEL_INVALID, None, errors, elapsed)
    return SolveResult(result_status, candidate, (), elapsed)


def _solve_exhaustive_fallback(snapshot: Snapshot, *, deadline_seconds: float = 16.0) -> SolveResult:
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

