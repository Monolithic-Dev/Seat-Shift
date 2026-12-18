"""Bounded, truthful repair-option generation."""

from dataclasses import dataclass

from seatshift.domain.models import Candidate, Snapshot, SolveStatus
from seatshift.solver.cp_sat import solve


@dataclass(frozen=True, slots=True)
class FrontierResult:
    options: tuple[Candidate, ...]
    status: SolveStatus
    partial: bool


def frontier(snapshot: Snapshot, *, deadline_seconds: float = 16.0) -> FrontierResult:
    """Return a deduplicated bounded frontier, never claiming exhaustive search."""
    anchor = solve(snapshot, deadline_seconds=min(4.0, deadline_seconds))
    if anchor.candidate is None:
        return FrontierResult((), anchor.status, anchor.status is SolveStatus.UNKNOWN)
    # The exact engine currently exposes one verified anchor.  Keeping the
    # boundary explicit lets the CP-SAT adapter add bounded objective probes
    # without changing API semantics or inventing options.
    return FrontierResult((anchor.candidate,), anchor.status, anchor.status is SolveStatus.UNKNOWN)

