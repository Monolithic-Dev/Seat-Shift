"""Authenticated event lifecycle routes (tombstone delete)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from seatshift.api.auth import Principal
from seatshift.api.deps import get_current_principal
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.schemas import DeleteResultDTO
from seatshift.application.lifecycle import LifecycleService

router = APIRouter(tags=["lifecycle"])


def get_lifecycle_service(request: Request) -> LifecycleService:
    service: LifecycleService | None = getattr(request.app.state, "lifecycle_service", None)
    if service is None:
        raise SeatShiftError(
            ErrorCode.DEPENDENCY_UNAVAILABLE,
            503,
            "Lifecycle service is not configured.",
        )
    return service


@router.delete("/events/{event_id}", response_model=DeleteResultDTO)
async def delete_event(
    event_id: str,
    principal: Principal = Depends(get_current_principal),  # noqa: B008
    service: LifecycleService = Depends(get_lifecycle_service),  # noqa: B008
) -> DeleteResultDTO:
    return service.delete_event(principal.owner_id, event_id)
