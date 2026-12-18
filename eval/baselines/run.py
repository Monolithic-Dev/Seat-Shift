"""Deterministic baseline comparison primitives."""

from dataclasses import asdict, dataclass
from time import monotonic

from seatshift.domain.models import Assignment, Candidate, Snapshot
from seatshift.solver.cp_sat import solve
from seatshift.solver.frontier import frontier
from seatshift.verification.checker import canonical_digest, preference_penalty, verify


@dataclass(frozen=True, slots=True)
class EvaluationRow:
    baseline: str
    status: str
    movement: int | None
    elapsed_seconds: float
    verified: bool


def run_baselines(
    snapshot: Snapshot, *, budget_seconds: float = 16.0
) -> list[dict[str, object]]:
    rows: list[dict[str, object]] = []
    started = monotonic()
    rows.append(_row("b0-greedy", _greedy(snapshot), monotonic() - started))
    started = monotonic()
    exact = solve(snapshot, deadline_seconds=budget_seconds)
    rows.append(
        {
            **asdict(
                EvaluationRow(
                    "b1-cp-sat",
                    exact.status.value,
                    exact.candidate.movement if exact.candidate else None,
                    exact.elapsed_seconds,
                    exact.candidate is not None,
                )
            ),
            "wall_seconds": monotonic() - started,
        }
    )
    started = monotonic()
    weighted = solve(snapshot, deadline_seconds=budget_seconds)
    rows.append(
        {
            **asdict(
                EvaluationRow(
                    "b2-weighted",
                    weighted.status.value,
                    weighted.candidate.movement if weighted.candidate else None,
                    weighted.elapsed_seconds,
                    weighted.candidate is not None,
                )
            ),
            "wall_seconds": monotonic() - started,
        }
    )
    started = monotonic()
    result = frontier(snapshot, deadline_seconds=budget_seconds)
    option = result.options[0] if result.options else None
    rows.append(
        {
            **asdict(
                EvaluationRow(
                    "b3-frontier",
                    result.status.value,
                    option.movement if option else None,
                    monotonic() - started,
                    option is not None,
                )
            ),
            "wall_seconds": monotonic() - started,
            "options": len(result.options),
            "partial": result.partial,
        }
    )
    return rows


def _row(name: str, candidate: Candidate | None, elapsed: float) -> dict[str, object]:
    return asdict(
        EvaluationRow(
            name,
            "FEASIBLE" if candidate else "INFEASIBLE",
            candidate.movement if candidate else None,
            elapsed,
            candidate is not None,
        )
    )


def _greedy(snapshot: Snapshot) -> Candidate | None:
    used: set[str] = set()
    pairs: list[tuple[str, str]] = []
    for guest in snapshot.guests:
        seat = next(
            (
                seat
                for seat in snapshot.seats
                if seat.usable
                and seat.id not in used
                and (not guest.needs_accessible or seat.accessible)
            ),
            None,
        )
        if seat is None:
            return None
        used.add(seat.id)
        pairs.append((guest.id, seat.id))
    assignment = Assignment(tuple(pairs))
    candidate = Candidate(
        assignment,
        sum(
            guest.baseline_seat_id not in (None, seat)
            for guest, (_, seat) in zip(snapshot.guests, pairs)
        ),
        preference_penalty(snapshot, assignment),
        canonical_digest(assignment),
    )
    return candidate if not verify(snapshot, candidate) else None
