"""Authenticated repair routes (solve, poll solve)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Header, Request, Response

from seatshift.api.auth import Principal
from seatshift.api.deps import get_current_principal
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.schemas import (
    CommitRequestDTO,
    CommitResultDTO,
    SolveRequestDTO,
    SolveResultDTO,
)
from seatshift.application.commit import CommitService
from seatshift.application.solve import SolveService

router = APIRouter(tags=["repair"])


def get_solve_service(request: Request) -> SolveService:
    service: SolveService | None = getattr(request.app.state, "solve_service", None)
    if service is None:
        raise SeatShiftError(
            ErrorCode.DEPENDENCY_UNAVAILABLE,
            503,
            "Solve service is not configured.",
        )
    return service


@router.post(
    "/events/{event_id}/solve",
    response_model=SolveResultDTO,
    operation_id="solve",
    responses={202: {"model": SolveResultDTO, "description": "Solve still running"}},
)
# Not async: solving takes seconds, and would stop every other request meanwhile.
def solve_event(
    event_id: str,
    body: SolveRequestDTO,
    response: Response,
    principal: Principal = Depends(get_current_principal),  # noqa: B008
    service: SolveService = Depends(get_solve_service),  # noqa: B008
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
) -> SolveResultDTO:
    result, status_code = service.submit_solve(
        principal.owner_id,
        event_id,
        base_revision=body.baseRevision,
        changes=body.changes,
        idempotency_key=idempotency_key,
    )
    response.status_code = status_code
    return result


@router.get("/events/{event_id}/solves/{solve_id}", response_model=SolveResultDTO)
async def get_solve(
    event_id: str,
    solve_id: str,
    principal: Principal = Depends(get_current_principal),  # noqa: B008
    service: SolveService = Depends(get_solve_service),  # noqa: B008
) -> SolveResultDTO:
    return service.get_solve(principal.owner_id, event_id, solve_id)


def get_commit_service(request: Request) -> CommitService:
    service: CommitService | None = getattr(request.app.state, "commit_service", None)
    if service is None:
        raise SeatShiftError(
            ErrorCode.DEPENDENCY_UNAVAILABLE,
            503,
            "Commit service is not configured.",
        )
    return service


@router.post(
    "/events/{event_id}/commit",
    response_model=CommitResultDTO,
    operation_id="commit",
)
async def commit_event(
    event_id: str,
    body: CommitRequestDTO,
    principal: Principal = Depends(get_current_principal),  # noqa: B008
    service: CommitService = Depends(get_commit_service),  # noqa: B008
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
) -> CommitResultDTO:
    return service.commit(
        principal.owner_id,
        event_id,
        solve_id=body.solveId,
        candidate_id=body.candidateId,
        expected_revision=body.expectedRevision,
        idempotency_key=idempotency_key,
    )
