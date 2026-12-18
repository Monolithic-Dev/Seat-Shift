import importlib.util
from pathlib import Path

from seatshift.domain.models import Guest, Seat, Snapshot, Table


def oracle_best():
    path = Path(__file__).parents[4] / "eval" / "oracles" / "exhaustive.py"
    spec = importlib.util.spec_from_file_location("exhaustive_oracle", path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.best


def test_exhaustive_oracle_finds_zero_move_solution() -> None:
    model = Snapshot(
        (Table("t1", 2),),
        (Seat("s1", "t1"), Seat("s2", "t1")),
        (Guest("g1", "s1"), Guest("g2", "s2")),
    )
    result = oracle_best()(model)
    assert result is not None
    assert result.movement == 0

