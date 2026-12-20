"""Application service for read-only immutable revision history."""

from __future__ import annotations

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.schemas import (
    RevisionDetailDTO,
    RevisionPageDTO,
    RevisionSummaryDTO,
    SnapshotDTO,
)
from seatshift.application.events import to_layout_dto
from seatshift.ports.repository import RepositoryPort, RevisionRecord


def _to_summary(rev: RevisionRecord) -> RevisionSummaryDTO:
    return RevisionSummaryDTO(
        revision=rev.revision,
        parentRevision=rev.parent_revision,
        createdAt=rev.created_at,
        snapshotHash=rev.snapshot_hash,
        movedCount=rev.moved_count,
        penalty=rev.penalty,
    )


class RevisionService:
    """Provides descending immutable revision reads strictly scoped to owner."""

    def __init__(self, repo: RepositoryPort) -> None:
        self._repo = repo

    def list_revisions(
        self,
        owner_id: str,
        event_id: str,
        *,
        limit: int = 20,
        cursor: str | None = None,
    ) -> RevisionPageDTO:
        items, next_cursor = self._repo.list_revisions(
            owner_id,
            event_id,
            limit=limit,
            cursor=cursor,
        )
        return RevisionPageDTO(
            items=[_to_summary(rev) for rev in items],
            nextCursor=next_cursor,
        )

    def get_revision(
        self,
        owner_id: str,
        event_id: str,
        revision: int,
    ) -> RevisionDetailDTO:
        rev = self._repo.get_revision(owner_id, event_id, revision)
        if rev is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Revision not found.")
        return RevisionDetailDTO(
            revision=_to_summary(rev),
            snapshot=SnapshotDTO.model_validate(rev.snapshot.to_canonical_dict()),
            layout=to_layout_dto(rev.layout),
        )
