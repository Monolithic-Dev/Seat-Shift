import importlib.util
from pathlib import Path

from seatshift.domain.models import Guest, Seat, Snapshot, Table


def test_baseline_runner_keeps_all_outcomes_in_report() -> None:
    path = Path(__file__).parents[1] / "baselines" / "run.py"
    spec = importlib.util.spec_from_file_location("baseline_runner", path)
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    model = Snapshot(
        (Table("t1", 2),),
        (Seat("s1", "t1"), Seat("s2", "t1")),
        (Guest("g1", "s1"), Guest("g2", "s2")),
    )
    rows = module.run_baselines(model)
    assert [row["baseline"] for row in rows] == [
        "b0-greedy",
        "b1-cp-sat",
        "b2-weighted",
        "b3-frontier",
    ]
    assert all("status" in row and "verified" in row for row in rows)
