"""Solver port decoupling application orchestration from OR-Tools internals."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal, Protocol

from seatshift.domain.canonical import EventSnapshot, Wish
from seatshift.domain.layout import VenueLayout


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
    unmet_wishes: tuple[tuple[str, Wish], ...] = ()


@dataclass(frozen=True, slots=True)
class SolverRun:
    """One search the solver made, and how far it got."""

    objective: Literal["MOVES", "PENALTY_THEN_MOVES"]
    budget: int | None
    status: Literal["OPTIMAL", "FEASIBLE", "INFEASIBLE", "UNKNOWN", "MODEL_INVALID"]
    elapsed_seconds: float
    objective_value: int | None
    objective_bound: float | None


@dataclass(frozen=True, slots=True)
class SolverBridgeOutput:
    """Bounded verified frontier result returned by SolverPort."""

    status: Literal["VERIFIED_OPTIONS", "INFEASIBLE", "UNKNOWN", "FAILED"]
    options: tuple[VerifiedCandidate, ...]
    solver_version: str
    runs: tuple[SolverRun, ...] = ()


class SolverPort(Protocol):
    """Contract for generating bounded, independently verified repair options."""

    def solve_frontier(
        self,
        *,
        baseline: EventSnapshot,
        post_change: EventSnapshot,
        layout: VenueLayout | None = None,
        deadline_seconds: float = 16.0,
    ) -> SolverBridgeOutput: ...
