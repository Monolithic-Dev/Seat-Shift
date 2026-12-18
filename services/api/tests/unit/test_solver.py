from seatshift.domain.models import Guest, Seat, Snapshot, Table, SolveStatus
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

