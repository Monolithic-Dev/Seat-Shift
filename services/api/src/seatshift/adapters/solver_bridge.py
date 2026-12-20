"""Connects the solver to the application, and checks every plan it returns."""

from __future__ import annotations

import hashlib
from collections import Counter
from collections.abc import Mapping
from dataclasses import replace
from typing import Literal

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.domain.canonical import EventSnapshot, Wish, canonical_json
from seatshift.domain.layout import VenueLayout
from seatshift.domain.rules import (
    CanonicalRuleType,
    HardPairRule,
    LockRule,
    SoftPairRule,
)
from seatshift.domain.wishes import WISH_WEIGHT, wishes_met_by_seat
from seatshift.ports.solver import SolverBridgeOutput, SolverRun, VerifiedCandidate


def verify_candidate(
    *,
    baseline: EventSnapshot,
    post_change: EventSnapshot,
    assignments: dict[str, str],
    wishes_met: Mapping[str, frozenset[Wish]] | None = None,
    candidate_id: str = "cand_1",
    solver_status: Literal["OPTIMAL", "FEASIBLE"] = "OPTIMAL",
) -> VerifiedCandidate:
    """Independently verify a candidate assignment fail-closed against Stage 09 rules.

    Raises SeatShiftError(VERIFY_FAILED, 500) on any hard-rule, capacity, accessibility,
    lock, or assignment-completeness violation. Never trusts solver-computed M or P.
    """
    guests = {g.guest_id: g for g in post_change.guests}
    seats = {s.seat_id: s for s in post_change.seats}
    tables = {t.table_id: t for t in post_change.tables}
    baseline_map = {a.guest_id: a.seat_id for a in baseline.assignments}

    if set(assignments.keys()) != set(guests.keys()):
        raise SeatShiftError(
            ErrorCode.VERIFY_FAILED,
            500,
            "Candidate assignment guest set does not match active guests.",
        )

    used_seats: set[str] = set()
    table_counts: Counter[str] = Counter()
    for guest_id, seat_id in sorted(assignments.items()):
        seat = seats.get(seat_id)
        if seat is None:
            raise SeatShiftError(ErrorCode.VERIFY_FAILED, 500, f"Unknown seat: {seat_id}.")
        if seat_id in used_seats:
            raise SeatShiftError(ErrorCode.VERIFY_FAILED, 500, f"Duplicate seat: {seat_id}.")
        if not seat.usable:
            raise SeatShiftError(ErrorCode.VERIFY_FAILED, 500, f"Unusable seat: {seat_id}.")
        if guests[guest_id].needs_accessible and not seat.accessible:
            raise SeatShiftError(
                ErrorCode.VERIFY_FAILED,
                500,
                f"Guest {guest_id} requires an accessible seat.",
            )
        used_seats.add(seat_id)
        table_counts[seat.table_id] += 1

    for table_id, count in table_counts.items():
        table = tables.get(table_id)
        if table is None or count > table.capacity:
            raise SeatShiftError(
                ErrorCode.VERIFY_FAILED,
                500,
                f"Table {table_id} exceeds capacity.",
            )

    for rule in sorted(post_change.rules, key=lambda r: r.rule_id):
        if isinstance(rule, LockRule):
            if assignments.get(rule.guest_id) != rule.seat_id:
                raise SeatShiftError(
                    ErrorCode.VERIFY_FAILED,
                    500,
                    f"Lock rule {rule.rule_id} violated.",
                )
        elif isinstance(rule, HardPairRule):
            table_a = seats[assignments[rule.guest_a]].table_id
            table_b = seats[assignments[rule.guest_b]].table_id
            if rule.type == CanonicalRuleType.HARD_SAME and table_a != table_b:
                raise SeatShiftError(
                    ErrorCode.VERIFY_FAILED, 500, f"Hard rule {rule.rule_id} violated."
                )
            if rule.type == CanonicalRuleType.HARD_DIFFERENT and table_a == table_b:
                raise SeatShiftError(
                    ErrorCode.VERIFY_FAILED, 500, f"Hard rule {rule.rule_id} violated."
                )

    violations = broken_preferences(post_change, assignments)
    unmet_wishes = find_unmet_wishes(post_change, assignments, wishes_met)

    # M counts only surviving baseline guests whose assigned seat changed (new arrivals excluded).
    moves: list[tuple[str, str, str]] = []
    for guest_id in sorted(assignments):
        old_seat = baseline_map.get(guest_id)
        new_seat = assignments[guest_id]
        if old_seat is not None and old_seat != new_seat:
            moves.append((guest_id, old_seat, new_seat))

    digest = hashlib.sha256(canonical_json(assignments).encode("utf-8")).hexdigest()
    return VerifiedCandidate(
        candidate_id=candidate_id,
        assignments=dict(sorted(assignments.items())),
        moved_count=len(moves),
        penalty=total_penalty(violations, unmet_wishes),
        moves=tuple(moves),
        violations=violations,
        digest=digest,
        solver_status=solver_status,
        unmet_wishes=unmet_wishes,
    )


def broken_preferences(
    snapshot: EventSnapshot, assignments: Mapping[str, str]
) -> tuple[tuple[str, int], ...]:
    """Soft rules the plan breaks, with their weights. Unseated guests break none."""
    table_of = {seat.seat_id: seat.table_id for seat in snapshot.seats}
    broken = []
    for rule in sorted(snapshot.rules, key=lambda r: r.rule_id):
        if not isinstance(rule, SoftPairRule):
            continue
        if rule.guest_a not in assignments or rule.guest_b not in assignments:
            continue
        together = table_of[assignments[rule.guest_a]] == table_of[assignments[rule.guest_b]]
        if together != (rule.type == CanonicalRuleType.PREFER_SAME):
            broken.append((rule.rule_id, rule.weight))
    return tuple(broken)


def find_unmet_wishes(
    snapshot: EventSnapshot,
    assignments: Mapping[str, str],
    wishes_met: Mapping[str, frozenset[Wish]] | None,
) -> tuple[tuple[str, Wish], ...]:
    """Wishes that seated guests do not get. Without a hall there is nothing to judge by."""
    if wishes_met is None:
        return ()
    return tuple(
        (guest.guest_id, wish)
        for guest in sorted(snapshot.guests, key=lambda g: g.guest_id)
        if guest.guest_id in assignments
        for wish in guest.wishes
        if wish not in wishes_met.get(assignments[guest.guest_id], frozenset())
    )


def total_penalty(
    violations: tuple[tuple[str, int], ...], unmet_wishes: tuple[tuple[str, Wish], ...]
) -> int:
    return sum(weight for _, weight in violations) + WISH_WEIGHT * len(unmet_wishes)


class SolverBridge:
    """Runs the solver and re-verifies every plan fail-closed."""

    def solve_frontier(
        self,
        *,
        baseline: EventSnapshot,
        post_change: EventSnapshot,
        layout: VenueLayout | None = None,
        deadline_seconds: float = 16.0,
    ) -> SolverBridgeOutput:
        # Imported here so that the API starts without loading the native solver.
        from seatshift.solver.repair import find_repairs
        from seatshift.solver.runtime import native_solver_version

        guest_ids = {guest.guest_id for guest in post_change.guests}
        old_seats = {
            item.guest_id: item.seat_id
            for item in baseline.assignments
            if item.guest_id in guest_ids
        }
        wishes_met = wishes_met_by_seat(post_change, layout) if layout else None
        found = find_repairs(
            post_change, old_seats, wishes_met=wishes_met, deadline_seconds=deadline_seconds
        )
        plans = [
            verify_candidate(
                baseline=baseline,
                post_change=post_change,
                assignments=run.assignments,
                wishes_met=wishes_met,
                solver_status="OPTIMAL" if run.status == "OPTIMAL" else "FEASIBLE",
            )
            for run in found
            if run.assignments is not None
        ]
        status: Literal["VERIFIED_OPTIONS", "INFEASIBLE", "UNKNOWN"] = "UNKNOWN"
        if plans:
            status = "VERIFIED_OPTIONS"
        elif found[0].status == "INFEASIBLE":
            status = "INFEASIBLE"
        return SolverBridgeOutput(
            status=status,
            options=_best_trade_offs(plans),
            solver_version=native_solver_version(),
            runs=tuple(
                SolverRun(
                    objective=run.objective,
                    budget=run.budget,
                    status=run.status,
                    elapsed_seconds=run.elapsed_seconds,
                    objective_value=run.objective_value,
                    objective_bound=run.objective_bound,
                )
                for run in found
            ),
        )


def _best_trade_offs(plans: list[VerifiedCandidate]) -> tuple[VerifiedCandidate, ...]:
    """Keep plans that cost fewer moves or fewer unmet preferences than every other."""
    kept: list[VerifiedCandidate] = []
    for plan in sorted(plans, key=lambda p: (p.moved_count, p.penalty, p.digest)):
        if not kept or plan.penalty < kept[-1].penalty:
            kept.append(plan)
    return tuple(replace(plan, candidate_id=f"opt_{i}") for i, plan in enumerate(kept, start=1))
