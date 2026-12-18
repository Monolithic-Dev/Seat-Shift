"""Deterministic baseline comparison primitives."""

from dataclasses import asdict, dataclass
from time import monotonic

from seatshift.domain.models import Snapshot
from seatshift.solver.cp_sat import solve


@dataclass(frozen=True, slots=True)
class EvaluationRow:
    baseline: str
    status: str
    movement: int | None
    elapsed_seconds: float
    verified: bool


def run_baselines(snapshot: Snapshot, *, budget_seconds: float = 16.0) -> list[dict[str, object]]:
    started = monotonic()
    result = solve(snapshot, deadline_seconds=budget_seconds)
    row = EvaluationRow(
        baseline="seatshift-bounded-exact",
        status=result.status.value,
        movement=result.candidate.movement if result.candidate else None,
        elapsed_seconds=result.elapsed_seconds,
        verified=result.candidate is not None,
    )
    # Keep the denominator explicit: every requested run gets a row, including
    # infeasible and unknown outcomes. Additional B0-B3 adapters can append
    # rows without changing the report schema.
    return [{**asdict(row), "wall_seconds": monotonic() - started}]

