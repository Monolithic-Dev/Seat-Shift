"""Finds seating plans for events of any supported size, using OR-Tools CP-SAT.

Choosing one of 200 seats for each guest is slow, because most of the seats at a
table are alike. Guests therefore choose a group of seats that share a table,
accessibility and the wishes they grant. A guest placed in the group of their old
seat keeps that exact seat, so the number of moves is still exact.
"""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Mapping
from dataclasses import dataclass
from time import monotonic
from typing import Literal

from ortools.sat.python import cp_model

from seatshift.domain.canonical import CanonicalGuest, EventSnapshot, Wish
from seatshift.domain.rules import CanonicalRuleType, HardPairRule, LockRule, SoftPairRule
from seatshift.domain.wishes import WISH_WEIGHT

Objective = Literal["MOVES", "PENALTY_THEN_MOVES"]
RunStatus = Literal["OPTIMAL", "FEASIBLE", "INFEASIBLE", "UNKNOWN", "MODEL_INVALID"]
# A sum over no variables is a plain 0. OR-Tools' LinearExprT also allows numpy numbers.
_Expr = cp_model.LinearExpr | int

# With two runs or more, the first may use this share of the time left.
_FIRST_SHARE = 0.5
_FRONTIER_MOVE_OFFSETS = (1, 3, 7)
_STATUS: dict[cp_model.CpSolverStatus, RunStatus] = {
    cp_model.OPTIMAL: "OPTIMAL",
    cp_model.FEASIBLE: "FEASIBLE",
    cp_model.INFEASIBLE: "INFEASIBLE",
    cp_model.UNKNOWN: "UNKNOWN",
    cp_model.MODEL_INVALID: "MODEL_INVALID",
}


@dataclass(frozen=True, slots=True)
class RepairRun:
    """One search: its goal, and what came of it."""

    objective: Objective
    # The most moves the search allowed, if it had a limit.
    budget: int | None
    status: RunStatus
    elapsed_seconds: float
    objective_value: int | None
    objective_bound: float | None
    assignments: dict[str, str] | None
    moved_count: int = 0
    penalty: int = 0


@dataclass(frozen=True, slots=True)
class _SeatGroup:
    table_id: str
    accessible: bool
    wishes: frozenset[Wish]


class _RepairModel:
    def __init__(
        self,
        snapshot: EventSnapshot,
        old_seats: Mapping[str, str],
        wishes_met: Mapping[str, frozenset[Wish]] | None,
    ) -> None:
        self._guests = sorted(snapshot.guests, key=lambda g: g.guest_id)
        self._locks = {r.guest_id: r.seat_id for r in snapshot.rules if isinstance(r, LockRule)}
        self._seats_in: dict[_SeatGroup, list[str]] = defaultdict(list)
        self._group_of: dict[str, _SeatGroup] = {}
        for seat in sorted(snapshot.seats, key=lambda s: s.seat_id):
            if seat.usable:
                granted = (wishes_met or {}).get(seat.seat_id, frozenset())
                group = _SeatGroup(seat.table_id, seat.accessible, granted)
                self._seats_in[group].append(seat.seat_id)
                self._group_of[seat.seat_id] = group
        # A seat that is gone, or that two guests claim, cannot be kept.
        self._old: dict[str, str] = {}
        claimed = set(self._locks.values())
        for guest in self._guests:
            old_seat = old_seats.get(guest.guest_id)
            if old_seat in self._group_of and (
                old_seat not in claimed or self._locks.get(guest.guest_id) == old_seat
            ):
                self._old[guest.guest_id] = old_seat
                claimed.add(old_seat)
        self._had_seat = set(old_seats)
        self._model = cp_model.CpModel()
        self._pick: dict[str, dict[_SeatGroup, cp_model.IntVar]] = {}
        self._is_possible = self._add_guests() and self._add_seats(snapshot)
        self._moves, self._max_moves = self._count_moves()
        self._penalty, self._max_penalty = self._add_rules(snapshot, wishes_met is not None)
        for guest_id, old_seat in self._old.items():
            for group, pick in self._pick.get(guest_id, {}).items():
                self._model.add_hint(pick, group == self._group_of[old_seat])

    def _add_guests(self) -> bool:
        """Give every guest exactly one group. False if a guest has none to pick."""
        for guest in self._guests:
            groups = self._groups_for(guest)
            if not groups:
                return False
            self._pick[guest.guest_id] = {
                group: self._model.new_bool_var(f"{guest.guest_id}/{i}")
                for i, group in enumerate(groups)
            }
            self._model.add_exactly_one(self._pick[guest.guest_id].values())
        return True

    def _groups_for(self, guest: CanonicalGuest) -> list[_SeatGroup]:
        locked_seat = self._locks.get(guest.guest_id)
        groups = list(self._seats_in)
        if locked_seat is not None:
            groups = [g for g in groups if locked_seat in self._seats_in[g]]
        return [g for g in groups if g.accessible or not guest.needs_accessible]

    def _add_seats(self, snapshot: EventSnapshot) -> bool:
        locked = list(self._locks.values())
        if len(set(locked)) < len(locked):
            return False
        at_table: dict[str, list[cp_model.IntVar]] = defaultdict(list)
        for group, seats in self._seats_in.items():
            takers = [picks[group] for picks in self._pick.values() if group in picks]
            self._model.add(sum(takers) <= len(seats))
            at_table[group.table_id] += takers
        for table in snapshot.tables:
            self._model.add(sum(at_table[table.table_id]) <= table.capacity)
        return True

    def _count_moves(self) -> tuple[_Expr, int]:
        guest_ids = [g.guest_id for g in self._guests if g.guest_id in self._had_seat]
        stays = [
            self._pick[guest_id][self._group_of[self._old[guest_id]]]
            for guest_id in guest_ids
            if guest_id in self._old
            and self._group_of[self._old[guest_id]] in self._pick.get(guest_id, {})
            and self._locks.get(guest_id) in (None, self._old[guest_id])
        ]
        return len(guest_ids) - sum(stays), len(guest_ids)

    def _add_rules(self, snapshot: EventSnapshot, scores_wishes: bool) -> tuple[_Expr, int]:
        costs: list[_Expr] = []
        highest = 0
        tables = [table.table_id for table in snapshot.tables]
        for rule in snapshot.rules:
            if isinstance(rule, LockRule):
                continue
            is_same = rule.type in (CanonicalRuleType.HARD_SAME, CanonicalRuleType.PREFER_SAME)
            broken: _Expr = 0
            if isinstance(rule, SoftPairRule):
                broken = self._model.new_bool_var(f"broken/{rule.rule_id}")
                costs.append(broken * rule.weight)
                highest += rule.weight
            for table_id in tables:
                a, b = self._at(rule.guest_a, table_id), self._at(rule.guest_b, table_id)
                if not is_same:
                    self._model.add(a + b <= 1 + broken)
                elif isinstance(rule, HardPairRule):
                    self._model.add(a == b)
                else:
                    self._model.add(a - b <= broken)
        for guest in self._guests if scores_wishes else ():
            highest += WISH_WEIGHT * len(guest.wishes)
            costs += [
                pick * (WISH_WEIGHT * len(set(guest.wishes) - group.wishes))
                for group, pick in self._pick.get(guest.guest_id, {}).items()
                if set(guest.wishes) - group.wishes
            ]
        return sum(costs), highest

    def _at(self, guest_id: str, table_id: str) -> _Expr:
        picks = self._pick.get(guest_id, {})
        return sum(pick for group, pick in picks.items() if group.table_id == table_id)

    def search(self, objective: Objective, *, budget: int | None, seconds: float) -> RepairRun:
        started = monotonic()
        if not self._is_possible:
            return RepairRun(objective, budget, "INFEASIBLE", 0.0, None, None, None)
        model = self._model.clone()
        if budget is not None:
            model.add(self._moves <= budget)
        # The second goal only decides between plans that tie on the first.
        if objective == "MOVES":
            model.minimize(self._moves * (self._max_penalty + 1) + self._penalty)
        else:
            model.minimize(self._penalty * (self._max_moves + 1) + self._moves)
        solver = cp_model.CpSolver()
        solver.parameters.max_time_in_seconds = max(0.01, seconds)
        solver.parameters.num_workers = 8
        solver.parameters.random_seed = 20261218
        status = _STATUS.get(solver.solve(model), "UNKNOWN")
        elapsed = monotonic() - started
        if status not in ("OPTIMAL", "FEASIBLE"):
            return RepairRun(objective, budget, status, elapsed, None, None, None)
        return RepairRun(
            objective,
            budget,
            status,
            elapsed,
            round(solver.objective_value),
            solver.best_objective_bound,
            self._seat_guests(solver),
            moved_count=solver.value(self._moves),
            penalty=solver.value(self._penalty),
        )

    def _seat_guests(self, solver: cp_model.CpSolver) -> dict[str, str]:
        """Turn the chosen groups into exact seats."""
        seated = dict(self._locks)
        arriving: list[tuple[str, _SeatGroup]] = []
        for guest_id, picks in self._pick.items():
            if guest_id in seated:
                continue
            group = next(group for group, pick in picks.items() if solver.value(pick))
            old_seat = self._old.get(guest_id)
            if old_seat is not None and self._group_of[old_seat] == group:
                seated[guest_id] = old_seat
            else:
                arriving.append((guest_id, group))
        taken = set(seated.values())
        free = {
            group: [seat for seat in seats if seat not in taken]
            for group, seats in self._seats_in.items()
        }
        for guest_id, group in arriving:
            seated[guest_id] = free[group].pop(0)
        return seated


def find_repairs(
    snapshot: EventSnapshot,
    old_seats: Mapping[str, str],
    *,
    wishes_met: Mapping[str, frozenset[Wish]] | None = None,
    deadline_seconds: float = 16.0,
) -> tuple[RepairRun, ...]:
    """Run the bounded four-call repair frontier.

    `old_seats` is where the guests sat before, including seats that are now gone.
    Wishes are only scored when `wishes_met` is given.

    The first call establishes the minimum movement ``m``. The remaining three
    calls search the explicitly bounded movement budgets ``m+1``, ``m+3`` and
    ``m+7``. This is a sampled, non-exhaustive frontier by design.
    """
    deadline = monotonic() + deadline_seconds
    model = _RepairModel(snapshot, old_seats, wishes_met)
    if not old_seats:
        # Nobody can move, so the only question is how good the plan is.
        return (model.search("PENALTY_THEN_MOVES", budget=None, seconds=deadline_seconds),)
    fewest = model.search("MOVES", budget=None, seconds=deadline_seconds * _FIRST_SHARE)
    if fewest.status in ("INFEASIBLE", "MODEL_INVALID"):
        return (fewest,)
    runs: list[RepairRun] = [fewest]
    for index, offset in enumerate(_FRONTIER_MOVE_OFFSETS):
        time_left = max(0.01, deadline - monotonic())
        seconds = time_left / (len(_FRONTIER_MOVE_OFFSETS) - index)
        runs.append(
            model.search(
                "PENALTY_THEN_MOVES",
                budget=fewest.moved_count + offset,
                seconds=seconds,
            )
        )
    return tuple(runs)
