"""Authenticated immutable revision history routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Request

from seatshift.api.auth import Principal
from seatshift.api.deps import get_current_principal
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.schemas import RevisionDetailDTO, RevisionPageDTO
from seatshift.application.revisions import RevisionService

router = APIRouter(tags=["revisions"])


def get_revision_service(request: Request) -> RevisionService:
    service: RevisionService | None = getattr(request.app.state, "revision_service", None)
    if service is None:
        raise SeatShiftError(
            ErrorCode.DEPENDENCY_UNAVAILABLE,
            503,
            "Revision service is not configured.",
        )
    return service


@router.get("/events/{event_id}/revisions", response_model=RevisionPageDTO)
async def list_revisions(
    event_id: str,
    limit: int = Query(default=20, ge=1, le=50),
    cursor: str | None = Query(default=None, max_length=1024),
    principal: Principal = Depends(get_current_principal),  # noqa: B008
    service: RevisionService = Depends(get_revision_service),  # noqa: B008
) -> RevisionPageDTO:
    return service.list_revisions(
        principal.owner_id,
        event_id,
        limit=limit,
        cursor=cursor,
    )


@router.get(
    "/events/{event_id}/revisions/{revision_number}",
    response_model=RevisionDetailDTO,
)
async def get_revision(
    event_id: str,
    revision_number: int,
    principal: Principal = Depends(get_current_principal),  # noqa: B008
    service: RevisionService = Depends(get_revision_service),  # noqa: B008
) -> RevisionDetailDTO:
    return service.get_revision(principal.owner_id, event_id, revision_number)
