from seatshift.domain.models import Guest, Seat, Snapshot, Table
from seatshift.solver.frontier import frontier


def test_frontier_returns_unique_verified_options() -> None:
    model = Snapshot(
        (Table("t1", 2), Table("t2", 2)),
        (Seat("a", "t1"), Seat("b", "t1"), Seat("c", "t2"), Seat("d", "t2")),
        (Guest("g1", "a"), Guest("g2", "b")),
    )
    result = frontier(model)
    assert result.options
    assert len({option.digest for option in result.options}) == len(result.options)
    assert all(option.movement >= 0 for option in result.options)

