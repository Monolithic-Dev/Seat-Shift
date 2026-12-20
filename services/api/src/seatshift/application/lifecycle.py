"""Application service for tombstone event deletion and resumable cleanup."""

from __future__ import annotations

import hashlib

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.schemas import DeleteResultDTO
from seatshift.ports.repository import RepositoryPort
from seatshift.ports.storage import StoragePort


class LifecycleService:
    """Marks event DELETING, purges S3 export prefix, and removes event records."""

    def __init__(self, *, repo: RepositoryPort, storage: StoragePort | None) -> None:
        self._repo = repo
        self._storage = storage
        self._deleted: set[tuple[str, str]] = set()

    def delete_event(self, owner_id: str, event_id: str) -> DeleteResultDTO:
        owner_hash = hashlib.sha256(owner_id.encode("utf-8")).hexdigest()[:16]
        prefix = f"exports/{owner_hash}/{event_id}/"

        try:
            self._repo.mark_deleting(owner_id, event_id)
        except SeatShiftError as exc:
            if exc.code == ErrorCode.NOT_FOUND and (owner_id, event_id) in self._deleted:
                return DeleteResultDTO(eventId=event_id, status="DELETED")
            raise

        # Without export storage there are no exported files to remove.
        if self._storage is not None:
            self._storage.delete_prefix(prefix=prefix)
        self._repo.cleanup_deleted(owner_id, event_id)
        self._deleted.add((owner_id, event_id))
        return DeleteResultDTO(eventId=event_id, status="DELETED")
