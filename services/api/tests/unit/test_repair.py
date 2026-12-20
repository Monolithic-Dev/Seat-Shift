"""The solver, from the six-seat sample up to a 160-guest event."""

from __future__ import annotations

import json
from dataclasses import replace
from pathlib import Path

import pytest

from seatshift.adapters.solver_bridge import SolverBridge
from seatshift.domain.canonical import (
    CanonicalAssignment,
    CanonicalGuest,
    CanonicalSeat,
    CanonicalTable,
    EventSnapshot,
    Wish,
    parse_snapshot,
)
from seatshift.domain.changes import (
    AddRuleChange,
    ArrivalChange,
    BlockSeatChange,
    CancelChange,
    CanonicalChange,
    SetAccessibleChange,
    apply_changes,
)
from seatshift.domain.rules import CanonicalRuleType, HardPairRule, LockRule, SoftPairRule
from seatshift.ports.solver import SolverBridgeOutput
from seatshift.solver.repair import find_repairs

FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def _event(tables: int, seats_each: int, guests: int) -> EventSnapshot:
    """Guests fill the tables in order, in parties of four who prefer to sit together."""
    seats = [
        CanonicalSeat(f"t{t:02}s{i}", f"t{t:02}", accessible=i == 0, usable=True)
        for t in range(tables)
        for i in range(seats_each)
    ]
    people = [
        CanonicalGuest(f"g{i:03}", f"Guest {i}", needs_accessible=False) for i in range(guests)
    ]
    return EventSnapshot(
        schema_version=1,
        title="Event",
        guests=tuple(people),
        tables=tuple(CanonicalTable(f"t{t:02}", f"Table {t}", seats_each) for t in range(tables)),
        seats=tuple(seats),
        rules=tuple(
            SoftPairRule(f"r{i:03}", CanonicalRuleType.PREFER_SAME, f"g{i - 1:03}", f"g{i:03}", 5)
            for i in range(guests)
            if i % 4
        ),
        assignments=tuple(
            CanonicalAssignment(guest.guest_id, seat.seat_id)
            for guest, seat in zip(people, seats, strict=False)
        ),
    )


def _solve(baseline: EventSnapshot, changes: list[CanonicalChange]) -> SolverBridgeOutput:
    return SolverBridge().solve_frontier(
        baseline=baseline, post_change=apply_changes(baseline, changes), deadline_seconds=8.0
    )


def _family(size: int) -> list[CanonicalChange]:
    arrivals = [
        ArrivalChange(CanonicalGuest(f"new{i}", f"New {i}", needs_accessible=i == 0))
        for i in range(size)
    ]
    together = [
        AddRuleChange(
            HardPairRule(f"family{i}", CanonicalRuleType.HARD_SAME, f"new{i - 1}", f"new{i}")
        )
        for i in range(1, size)
    ]
    return [*arrivals, *together]


def test_six_seat_sample_gives_both_trade_offs() -> None:
    baseline = parse_snapshot(json.loads(FIXTURE_PATH.read_text(encoding="utf-8")))
    output = _solve(baseline, [ArrivalChange(CanonicalGuest("G6", "Guest 6", True))])
    assert [(o.moved_count, o.penalty) for o in output.options] == [(1, 5), (2, 0)]
    assert [o.candidate_id for o in output.options] == ["opt_1", "opt_2"]


def test_frontier_uses_documented_bounded_move_budgets() -> None:
    baseline = parse_snapshot(json.loads(FIXTURE_PATH.read_text(encoding="utf-8")))
    post_change = apply_changes(
        baseline, [ArrivalChange(CanonicalGuest("G6", "Guest 6", True))]
    )
    old = {item.guest_id: item.seat_id for item in baseline.assignments}

    runs = find_repairs(post_change, old, deadline_seconds=8.0)

    assert len(runs) == 4
    assert [run.budget for run in runs[1:]] == [
        runs[0].moved_count + 1,
        runs[0].moved_count + 3,
        runs[0].moved_count + 7,
    ]


CLOSE_TABLE: list[CanonicalChange] = [BlockSeatChange(f"t03s{i}") for i in range(8)]
CANCELLED: list[CanonicalChange] = [CancelChange(f"g{i:03}") for i in range(6)]
NEEDS_ACCESS: list[CanonicalChange] = [SetAccessibleChange("g050", True)]


@pytest.mark.parametrize(
    ("changes", "fewest_moves"),
    [
        pytest.param(_family(4), 0, id="family arrives"),
        pytest.param(CANCELLED, 0, id="guests cancel"),
        pytest.param(CLOSE_TABLE, 8, id="table closes"),
        pytest.param(NEEDS_ACCESS, 1, id="guest needs an accessible seat"),
        pytest.param([*_family(4), *CANCELLED, *CLOSE_TABLE], 8, id="several at once"),
    ],
)
def test_every_scenario_is_solved_for_160_guests(
    changes: list[CanonicalChange], fewest_moves: int
) -> None:
    output = _solve(_event(22, 8, 160), changes)
    assert output.status == "VERIFIED_OPTIONS"
    assert output.options[0].moved_count == fewest_moves
    assert output.options[0].solver_status == "OPTIMAL"


def test_seats_everyone_from_an_empty_plan() -> None:
    empty = replace(_event(22, 8, 160), assignments=())
    (option,) = _solve(empty, []).options
    assert len(option.assignments) == 160
    assert (option.moved_count, option.penalty) == (0, 0)


def test_locked_guest_is_moved_to_the_locked_seat() -> None:
    event = _event(3, 4, 6)
    lock = AddRuleChange(LockRule("lock", "g000", "t02s3"))
    assert _solve(event, [lock]).options[0].assignments["g000"] == "t02s3"


def test_impossible_is_proven_and_running_out_of_time_is_not() -> None:
    event = _event(2, 4, 8)
    assert _solve(event, _family(1)).status == "INFEASIBLE"

    (run, *_) = find_repairs(
        replace(_event(25, 8, 198), assignments=()), {}, deadline_seconds=0.000001
    )
    assert run.status == "UNKNOWN"


def test_wishes_are_traded_against_moves() -> None:
    event = _event(2, 2, 2)
    event = replace(event, guests=(replace(event.guests[0], wishes=(Wish.WARM,)), event.guests[1]))
    seats = {seat.seat_id: frozenset[Wish]() for seat in event.seats}
    seats["t01s0"] = frozenset({Wish.WARM})
    old = {item.guest_id: item.seat_id for item in event.assignments}

    runs = find_repairs(event, old, wishes_met=seats, deadline_seconds=8.0)

    # Guests 0 and 1 prefer to share a table, which costs 5. An unmet wish costs 3.
    assert (runs[0].moved_count, runs[0].penalty) == (0, 3)
    assert any((run.moved_count, run.penalty) == (2, 0) for run in runs)
    happiest = next(run for run in runs if (run.moved_count, run.penalty) == (2, 0))
    assert happiest.assignments is not None
    assert happiest.assignments["g000"] == "t01s0"
