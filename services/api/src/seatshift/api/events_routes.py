"""Authenticated Event Draft CRUD HTTP routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Header, Query, Request, Response

from seatshift.api.auth import Principal
from seatshift.api.deps import get_current_principal
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.schemas import (
    CreateEventDTO,
    EventDetailDTO,
    EventPageDTO,
    PublishDTO,
    UpdateDraftDTO,
)
from seatshift.application.events import EventService

router = APIRouter(tags=["events"])


def get_event_service(request: Request) -> EventService:
    service: EventService | None = getattr(request.app.state, "event_service", None)
    if service is None:
        raise SeatShiftError(
            ErrorCode.DEPENDENCY_UNAVAILABLE,
            503,
            "Event repository is not configured.",
        )
    return service


@router.post(
    "/events",
    response_model=EventDetailDTO,
    status_code=201,
    responses={200: {"model": EventDetailDTO, "description": "Idempotent replay"}},
)
async def create_event(
    body: CreateEventDTO,
    response: Response,
    principal: Principal = Depends(get_current_principal),  # noqa: B008
    service: EventService = Depends(get_event_service),  # noqa: B008
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
) -> EventDetailDTO:
    detail, replayed = service.create_event(
        principal.owner_id,
        body.snapshot,
        info_dto=body.info,
        layout_dto=body.layout,
        idempotency_key=idempotency_key,
    )
    if replayed:
        response.status_code = 200
    return detail


@router.get("/events", response_model=EventPageDTO)
async def list_events(
    limit: int = Query(default=20, ge=1, le=50),
    cursor: str | None = Query(default=None, max_length=1024),
    principal: Principal = Depends(get_current_principal),  # noqa: B008
    service: EventService = Depends(get_event_service),  # noqa: B008
) -> EventPageDTO:
    return service.list_events(principal.owner_id, limit=limit, cursor=cursor)


@router.get("/events/{event_id}", response_model=EventDetailDTO)
async def get_event(
    event_id: str,
    principal: Principal = Depends(get_current_principal),  # noqa: B008
    service: EventService = Depends(get_event_service),  # noqa: B008
) -> EventDetailDTO:
    return service.get_event(principal.owner_id, event_id)


@router.put("/events/{event_id}/draft", response_model=EventDetailDTO)
async def update_draft(
    event_id: str,
    body: UpdateDraftDTO,
    principal: Principal = Depends(get_current_principal),  # noqa: B008
    service: EventService = Depends(get_event_service),  # noqa: B008
) -> EventDetailDTO:
    return service.update_draft(
        principal.owner_id,
        event_id,
        expected_draft_version=body.expectedDraftVersion,
        snapshot_dto=body.snapshot,
        info_dto=body.info,
        layout_dto=body.layout,
    )


@router.post(
    "/events/{event_id}/publish",
    response_model=EventDetailDTO,
    operation_id="publish",
)
async def publish_baseline(
    event_id: str,
    body: PublishDTO,
    principal: Principal = Depends(get_current_principal),  # noqa: B008
    service: EventService = Depends(get_event_service),  # noqa: B008
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
) -> EventDetailDTO:
    return service.publish_baseline(
        principal.owner_id,
        event_id,
        expected_draft_version=body.expectedDraftVersion,
        idempotency_key=idempotency_key,
    )
