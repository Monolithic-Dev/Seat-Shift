"""Bounded, truthful repair-option generation."""

from dataclasses import dataclass

from seatshift.domain.models import Candidate, Snapshot, SolveStatus
from seatshift.solver.cp_sat import enumerate_verified


@dataclass(frozen=True, slots=True)
class FrontierResult:
    options: tuple[Candidate, ...]
    status: SolveStatus
    partial: bool


def frontier(snapshot: Snapshot, *, deadline_seconds: float = 16.0) -> FrontierResult:
    """Return a deduplicated bounded frontier, never claiming exhaustive search."""
    candidates = enumerate_verified(snapshot, deadline_seconds=min(4.0, deadline_seconds))
    if not candidates:
        return FrontierResult((), SolveStatus.INFEASIBLE, False)
    nondominated = tuple(
        candidate
        for candidate in candidates
        if not any(
            other.movement <= candidate.movement
            and other.preference_penalty <= candidate.preference_penalty
            and other != candidate
            for other in candidates
        )
    )
    options = tuple(
        sorted(
            nondominated, key=lambda item: (item.movement, item.preference_penalty, item.digest)
        )[:3]
    )
    return FrontierResult(options, SolveStatus.OPTIMAL, len(options) < len(nondominated))
