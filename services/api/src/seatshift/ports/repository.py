"""Persistence repository port decoupled from DynamoDB internals."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal, Protocol

from seatshift.domain.canonical import EventSnapshot

EventStatus = Literal["DRAFT", "PUBLISHED", "DELETING"]


@dataclass(frozen=True, slots=True)
class EventRecord:
    event_id: str
    title: str
    status: EventStatus
    head_revision: int
    draft_version: int
    updated_at: str


@dataclass(frozen=True, slots=True)
class EventDetailRecord:
    event: EventRecord
    snapshot: EventSnapshot
    snapshot_hash: str


@dataclass(frozen=True, slots=True)
class RevisionRecord:
    revision: int
    parent_revision: int
    created_at: str
    snapshot_hash: str
    moved_count: int
    penalty: int
    snapshot: EventSnapshot


class RepositoryPort(Protocol):
    """Single-table persistence contract for SeatShift."""

    def create_event(
        self,
        owner_id: str,
        snapshot: EventSnapshot,
        *,
        idempotency_key: str | None = None,
    ) -> tuple[EventRecord, bool]: ...

    def list_events(
        self,
        owner_id: str,
        *,
        limit: int = 20,
        cursor: str | None = None,
    ) -> tuple[list[EventRecord], str | None]: ...

    def get_event(self, owner_id: str, event_id: str) -> EventDetailRecord | None: ...

    def update_draft(
        self,
        owner_id: str,
        event_id: str,
        *,
        expected_draft_version: int,
        snapshot: EventSnapshot,
    ) -> EventDetailRecord: ...

    def publish_baseline(
        self,
        owner_id: str,
        event_id: str,
        *,
        expected_draft_version: int,
        idempotency_key: str | None = None,
    ) -> EventDetailRecord: ...

    def list_revisions(
        self,
        owner_id: str,
        event_id: str,
        *,
        limit: int = 20,
        cursor: str | None = None,
    ) -> tuple[list[RevisionRecord], str | None]: ...

    def get_revision(
        self,
        owner_id: str,
        event_id: str,
        revision: int,
    ) -> RevisionRecord | None: ...

    def consume_solve_quota(
        self,
        owner_id: str,
        *,
        global_cap: int = 500,
        hourly_cap: int = 30,
        daily_cap: int = 100,
    ) -> bool: ...
