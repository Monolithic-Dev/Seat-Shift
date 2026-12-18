from seatshift.domain.models import Guest, Rule, RuleType, Seat, Snapshot, SolveStatus, Table
from seatshift.solver.cp_sat import solve


def test_solver_finds_zero_movement_assignment() -> None:
    model = Snapshot(
        (Table("t1", 2),),
        (Seat("s1", "t1"), Seat("s2", "t1")),
        (Guest("g1", "s1"), Guest("g2", "s2")),
    )
    result = solve(model)
    assert result.status is SolveStatus.OPTIMAL
    assert result.candidate is not None
    assert result.candidate.movement == 0


def test_solver_rejects_insufficient_usable_seats() -> None:
    model = Snapshot((Table("t1", 1),), (Seat("s1", "t1", usable=False),), (Guest("g1"),))
    result = solve(model)
    assert result.status is SolveStatus.INFEASIBLE


def test_soft_rule_is_scored_without_making_model_infeasible() -> None:
    model = Snapshot(
        (Table("t1", 1), Table("t2", 1)),
        (Seat("s1", "t1"), Seat("s2", "t2")),
        (Guest("g1", "s1"), Guest("g2", "s2")),
        (Rule("prefer-together", RuleType.SAME_TABLE, ("g1", "g2"), hard=False),),
    )
    result = solve(model)
    assert result.status is SolveStatus.OPTIMAL
    assert result.candidate is not None
    assert result.candidate.preference_penalty == 1


def test_soft_same_table_penalty_is_zero_when_guests_share_table() -> None:
    model = Snapshot(
        (Table("t1", 2), Table("t2", 2)),
        (Seat("s1", "t1"), Seat("s2", "t1"), Seat("s3", "t2"), Seat("s4", "t2")),
        (Guest("g1", "s1"), Guest("g2", "s2")),
        (Rule("prefer-together", RuleType.SAME_TABLE, ("g1", "g2"), hard=False),),
    )
    result = solve(model)
    assert result.candidate is not None
    assert result.candidate.preference_penalty == 0


def test_table_capacity_is_enforced_independently_of_physical_seats() -> None:
    model = Snapshot(
        (Table("t1", 1),),
        (Seat("s1", "t1"), Seat("s2", "t1")),
        (Guest("g1"), Guest("g2")),
    )
    assert solve(model).status is SolveStatus.INFEASIBLE
