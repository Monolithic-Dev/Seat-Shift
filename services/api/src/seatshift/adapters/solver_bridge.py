"""Fail-closed adapter bridge between canonical Stage 09 models and Role A's solver."""

from __future__ import annotations

import hashlib
from collections import Counter
from typing import Literal

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.domain.canonical import EventSnapshot, canonical_json
from seatshift.domain.rules import (
    CanonicalRuleType,
    HardPairRule,
    LockRule,
    SoftPairRule,
)
from seatshift.ports.solver import SolverBridgeOutput, VerifiedCandidate


def verify_candidate(
    *,
    baseline: EventSnapshot,
    post_change: EventSnapshot,
    assignments: dict[str, str],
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

    violations: list[tuple[str, int]] = []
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
        elif isinstance(rule, SoftPairRule):
            table_a = seats[assignments[rule.guest_a]].table_id
            table_b = seats[assignments[rule.guest_b]].table_id
            broken = (rule.type == CanonicalRuleType.PREFER_SAME and table_a != table_b) or (
                rule.type == CanonicalRuleType.PREFER_DIFFERENT and table_a == table_b
            )
            if broken:
                violations.append((rule.rule_id, rule.weight))

    # M counts only surviving baseline guests whose assigned seat changed (new arrivals excluded).
    moves: list[tuple[str, str, str]] = []
    for guest_id in sorted(assignments):
        old_seat = baseline_map.get(guest_id)
        new_seat = assignments[guest_id]
        if old_seat is not None and old_seat != new_seat:
            moves.append((guest_id, old_seat, new_seat))

    penalty = sum(weight for _, weight in violations)
    digest = hashlib.sha256(canonical_json(assignments).encode("utf-8")).hexdigest()
    return VerifiedCandidate(
        candidate_id=candidate_id,
        assignments=dict(sorted(assignments.items())),
        moved_count=len(moves),
        penalty=penalty,
        moves=tuple(moves),
        violations=tuple(violations),
        digest=digest,
        solver_status=solver_status,
    )


def _to_role_a_snapshot(baseline: EventSnapshot, post_change: EventSnapshot) -> object:
    """Translate canonical Stage 09 snapshot into Role A's domain.models.Snapshot."""
    from seatshift.domain.models import Guest, Rule, RuleType, Seat, Snapshot, Table

    baseline_map = {a.guest_id: a.seat_id for a in baseline.assignments}
    tables = tuple(Table(id=t.table_id, capacity=t.capacity) for t in post_change.tables)
    seats = tuple(
        Seat(id=s.seat_id, table_id=s.table_id, usable=s.usable, accessible=s.accessible)
        for s in post_change.seats
    )
    guests = tuple(
        Guest(
            id=g.guest_id,
            baseline_seat_id=baseline_map.get(g.guest_id),
            needs_accessible=g.needs_accessible,
        )
        for g in post_change.guests
    )
    rules: list[Rule] = []
    for rule in post_change.rules:
        if isinstance(rule, LockRule):
            continue
        if isinstance(rule, HardPairRule):
            rtype = (
                RuleType.SAME_TABLE
                if rule.type == CanonicalRuleType.HARD_SAME
                else RuleType.DIFFERENT_TABLE
            )
            rules.append(Rule(id=rule.rule_id, type=rtype, guest_ids=(rule.guest_a, rule.guest_b)))
        elif isinstance(rule, SoftPairRule):
            rtype = (
                RuleType.SAME_TABLE
                if rule.type == CanonicalRuleType.PREFER_SAME
                else RuleType.DIFFERENT_TABLE
            )
            rules.append(
                Rule(
                    id=rule.rule_id,
                    type=rtype,
                    guest_ids=(rule.guest_a, rule.guest_b),
                    hard=False,
                )
            )
    return Snapshot(tables=tables, seats=seats, guests=guests, rules=tuple(rules))


class RoleASolverBridge:
    """Calls Role A's solver.frontier and re-verifies every candidate fail-closed."""

    def solve_frontier(
        self,
        *,
        baseline: EventSnapshot,
        post_change: EventSnapshot,
        deadline_seconds: float = 16.0,
    ) -> SolverBridgeOutput:
        from seatshift.domain.models import Snapshot, SolveStatus
        from seatshift.solver.frontier import frontier
        from seatshift.solver.runtime import native_solver_version

        role_a_snap = _to_role_a_snapshot(baseline, post_change)
        assert isinstance(role_a_snap, Snapshot)
        result = frontier(role_a_snap, deadline_seconds=deadline_seconds)
        version = native_solver_version()

        if result.status == SolveStatus.INFEASIBLE:
            return SolverBridgeOutput(status="INFEASIBLE", options=(), solver_version=version)
        if result.status in (SolveStatus.UNKNOWN, SolveStatus.MODEL_INVALID):
            return SolverBridgeOutput(status="UNKNOWN", options=(), solver_version=version)

        verified_options: list[VerifiedCandidate] = []
        status_label: Literal["OPTIMAL", "FEASIBLE"] = (
            "OPTIMAL" if result.status == SolveStatus.OPTIMAL else "FEASIBLE"
        )
        for idx, cand in enumerate(result.options, start=1):
            verified_options.append(
                verify_candidate(
                    baseline=baseline,
                    post_change=post_change,
                    assignments=cand.assignment.as_dict(),
                    candidate_id=f"opt_{idx}",
                    solver_status=status_label,
                )
            )
        return SolverBridgeOutput(
            status="VERIFIED_OPTIONS",
            options=tuple(verified_options),
            solver_version=version,
        )
