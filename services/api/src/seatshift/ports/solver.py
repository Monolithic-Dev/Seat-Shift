"""Solver port decoupling application orchestration from OR-Tools internals."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal, Protocol

from seatshift.domain.canonical import EventSnapshot


@dataclass(frozen=True, slots=True)
class VerifiedCandidate:
    """Independently verified candidate assignment with exact M/P metrics."""

    candidate_id: str
    assignments: dict[str, str]
    moved_count: int
    penalty: int
    moves: tuple[tuple[str, str, str], ...]
    violations: tuple[tuple[str, int], ...]
    digest: str
    solver_status: Literal["OPTIMAL", "FEASIBLE"]


@dataclass(frozen=True, slots=True)
class SolverBridgeOutput:
    """Bounded verified frontier result returned by SolverPort."""

    status: Literal["VERIFIED_OPTIONS", "INFEASIBLE", "UNKNOWN", "FAILED"]
    options: tuple[VerifiedCandidate, ...]
    solver_version: str


class SolverPort(Protocol):
    """Contract for generating bounded, independently verified repair options."""

    def solve_frontier(
        self,
        *,
        baseline: EventSnapshot,
        post_change: EventSnapshot,
        deadline_seconds: float = 16.0,
    ) -> SolverBridgeOutput: ...
