"""Application service for event draft CRUD and baseline lifecycle."""

from __future__ import annotations

from typing import Any

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.schemas import (
    EventDetailDTO,
    EventInfoDTO,
    EventPageDTO,
    EventSummaryDTO,
    SnapshotDTO,
    VenueLayoutDTO,
)
from seatshift.domain.canonical import EventSnapshot, parse_snapshot, state_hash
from seatshift.domain.event_info import EventInfo, parse_info
from seatshift.domain.layout import VenueLayout, parse_layout, validate_layout
from seatshift.ports.repository import EventDetailRecord, EventRecord, RepositoryPort


def _to_summary_dto(record: EventRecord) -> EventSummaryDTO:
    return EventSummaryDTO(
        eventId=record.event_id,
        title=record.title,
        status=record.status,
        headRevision=record.head_revision,
        draftVersion=record.draft_version,
        updatedAt=record.updated_at,
        info=EventInfoDTO.model_validate(record.info.to_dict()),
    )


def to_layout_dto(layout: VenueLayout | None) -> VenueLayoutDTO | None:
    return VenueLayoutDTO.model_validate(layout.to_canonical_dict()) if layout else None


def _to_detail_dto(detail: EventDetailRecord) -> EventDetailDTO:
    return EventDetailDTO(
        event=_to_summary_dto(detail.event),
        snapshot=SnapshotDTO.model_validate(detail.snapshot.to_canonical_dict()),
        snapshotHash=detail.snapshot_hash,
        layout=to_layout_dto(detail.layout),
    )


def parse_snapshot_dto(snapshot_dto: SnapshotDTO) -> EventSnapshot:
    """Convert strict OpenAPI SnapshotDTO into canonical EventSnapshot."""
    raw: dict[str, Any] = snapshot_dto.model_dump(mode="json")
    try:
        return parse_snapshot(raw)
    except ValueError as exc:
        raise SeatShiftError(ErrorCode.INVALID_INPUT, 400, str(exc)) from exc


def _parse_info_dto(info_dto: EventInfoDTO) -> EventInfo:
    try:
        return parse_info(info_dto.model_dump(mode="json"))
    except ValueError as exc:
        raise SeatShiftError(ErrorCode.INVALID_INPUT, 400, str(exc)) from exc


def _parse_layout_dto(layout_dto: VenueLayoutDTO) -> VenueLayout:
    try:
        return parse_layout(layout_dto.model_dump(mode="json"))
    except ValueError as exc:
        raise SeatShiftError(ErrorCode.INVALID_INPUT, 400, str(exc)) from exc


def _require_matching_layout(snapshot: EventSnapshot, layout: VenueLayout | None) -> None:
    issues = validate_layout(snapshot, layout) if layout else ()
    if issues:
        raise SeatShiftError(
            ErrorCode.INVALID_INPUT, 400, f"Layout does not match the snapshot: {issues[0]}"
        )


class EventService:
    """Orchestrates event creation, listing, and retrieval via RepositoryPort."""

    def __init__(self, repo: RepositoryPort) -> None:
        self._repo = repo

    def create_event(
        self,
        owner_id: str,
        snapshot_dto: SnapshotDTO,
        *,
        info_dto: EventInfoDTO | None = None,
        layout_dto: VenueLayoutDTO | None = None,
        idempotency_key: str | None = None,
    ) -> tuple[EventDetailDTO, bool]:
        snapshot = parse_snapshot_dto(snapshot_dto)
        info = _parse_info_dto(info_dto) if info_dto else None
        layout = _parse_layout_dto(layout_dto) if layout_dto else None
        _require_matching_layout(snapshot, layout)
        record, replayed = self._repo.create_event(
            owner_id,
            snapshot,
            info=info,
            layout=layout,
            idempotency_key=idempotency_key,
        )
        detail = EventDetailRecord(
            event=record,
            snapshot=snapshot,
            snapshot_hash=state_hash(snapshot),
            layout=layout,
        )
        return _to_detail_dto(detail), replayed

    def list_events(
        self,
        owner_id: str,
        *,
        limit: int = 20,
        cursor: str | None = None,
    ) -> EventPageDTO:
        items, next_cursor = self._repo.list_events(owner_id, limit=limit, cursor=cursor)
        return EventPageDTO(
            items=[_to_summary_dto(item) for item in items],
            nextCursor=next_cursor,
        )

    def get_event(self, owner_id: str, event_id: str) -> EventDetailDTO:
        detail = self._repo.get_event(owner_id, event_id)
        if detail is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
        return _to_detail_dto(detail)

    def update_draft(
        self,
        owner_id: str,
        event_id: str,
        *,
        expected_draft_version: int,
        snapshot_dto: SnapshotDTO,
        info_dto: EventInfoDTO | None = None,
        layout_dto: VenueLayoutDTO | None = None,
    ) -> EventDetailDTO:
        snapshot = parse_snapshot_dto(snapshot_dto)
        current = self._repo.get_event(owner_id, event_id)
        if current is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
        # The save fails if the draft version moved on after this read.
        info = _parse_info_dto(info_dto) if info_dto else current.event.info
        layout = _parse_layout_dto(layout_dto) if layout_dto else current.layout
        _require_matching_layout(snapshot, layout)
        detail = self._repo.update_draft(
            owner_id,
            event_id,
            expected_draft_version=expected_draft_version,
            snapshot=snapshot,
            info=info,
            layout=layout,
        )
        return _to_detail_dto(detail)

    def publish_baseline(
        self,
        owner_id: str,
        event_id: str,
        *,
        expected_draft_version: int,
        idempotency_key: str | None = None,
    ) -> EventDetailDTO:
        detail = self._repo.publish_baseline(
            owner_id,
            event_id,
            expected_draft_version=expected_draft_version,
            idempotency_key=idempotency_key,
        )
        return _to_detail_dto(detail)
