"""In-memory transactional repository fake mirroring DynamoDB semantics."""

from __future__ import annotations

import uuid
from dataclasses import dataclass, replace
from threading import RLock

from seatshift.adapters.paging import newest_events_page
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.domain.canonical import EventSnapshot, state_hash
from seatshift.domain.changes import validate_snapshot
from seatshift.domain.event_info import EventInfo
from seatshift.domain.layout import VenueLayout, content_hash
from seatshift.ports.clock import ClockPort, SystemClock, format_iso_utc
from seatshift.ports.repository import EventDetailRecord, EventRecord, RevisionRecord


@dataclass
class _StoredEvent:
    owner_id: str
    record: EventRecord
    draft: EventSnapshot
    draft_hash: str
    layout: VenueLayout | None
    revisions: dict[int, RevisionRecord]
    # Keyed by the revision that published each layout.
    layouts: dict[int, VenueLayout]


class LocalStore:
    """Thread-safe in-memory RepositoryPort implementation for tests and local dev."""

    def __init__(self, clock: ClockPort | None = None) -> None:
        self._clock: ClockPort = clock if clock is not None else SystemClock()
        self._lock = RLock()
        self._events: dict[tuple[str, str], _StoredEvent] = {}
        self._create_idem: dict[tuple[str, str], tuple[str, str]] = {}
        self._publish_idem: dict[tuple[str, str, str], str] = {}
        self._commit_idem: dict[tuple[str, str, str], tuple[RevisionRecord, str]] = {}
        self._quota_global: int = 0
        self._quota_hourly: dict[tuple[str, str], int] = {}
        self._quota_daily: dict[tuple[str, str], int] = {}

    def create_event(
        self,
        owner_id: str,
        snapshot: EventSnapshot,
        *,
        info: EventInfo | None = None,
        layout: VenueLayout | None = None,
        idempotency_key: str | None = None,
    ) -> tuple[EventRecord, bool]:
        info = info or EventInfo()
        request_hash = content_hash(snapshot, info, layout)
        with self._lock:
            if idempotency_key is not None:
                idem_key = (owner_id, idempotency_key)
                existing = self._create_idem.get(idem_key)
                if existing is not None:
                    existing_event_id, existing_hash = existing
                    if existing_hash != request_hash:
                        raise SeatShiftError(
                            ErrorCode.IDEMPOTENCY_MISMATCH,
                            409,
                            "Idempotency key already used with a different request.",
                        )
                    return self._events[(owner_id, existing_event_id)].record, True

            event_id = f"ev_{uuid.uuid4().hex[:16]}"
            now = format_iso_utc(self._clock.now())
            record = EventRecord(
                event_id=event_id,
                title=snapshot.title,
                status="DRAFT",
                head_revision=0,
                draft_version=1,
                updated_at=now,
                info=info,
            )
            self._events[(owner_id, event_id)] = _StoredEvent(
                owner_id=owner_id,
                record=record,
                draft=snapshot,
                draft_hash=state_hash(snapshot),
                layout=layout,
                revisions={},
                layouts={},
            )
            if idempotency_key is not None:
                self._create_idem[(owner_id, idempotency_key)] = (event_id, request_hash)
            return record, False

    def list_events(
        self,
        owner_id: str,
        *,
        limit: int = 20,
        cursor: str | None = None,
    ) -> tuple[list[EventRecord], str | None]:
        with self._lock:
            records = [
                stored.record
                for (item_owner, _), stored in self._events.items()
                if item_owner == owner_id and stored.record.status != "DELETING"
            ]
            return newest_events_page(records, limit=limit, cursor=cursor)

    def get_event(self, owner_id: str, event_id: str) -> EventDetailRecord | None:
        with self._lock:
            stored = self._events.get((owner_id, event_id))
            if stored is None or stored.record.status == "DELETING":
                return None
            return EventDetailRecord(
                event=stored.record,
                snapshot=stored.draft,
                snapshot_hash=stored.draft_hash,
                layout=stored.layout,
            )

    def update_draft(
        self,
        owner_id: str,
        event_id: str,
        *,
        expected_draft_version: int,
        snapshot: EventSnapshot,
        info: EventInfo,
        layout: VenueLayout | None,
    ) -> EventDetailRecord:
        with self._lock:
            stored = self._events.get((owner_id, event_id))
            if stored is None:
                raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
            if stored.record.status == "DELETING":
                raise SeatShiftError(ErrorCode.STALE_REVISION, 409, "Event is deleting.")
            if stored.record.draft_version != expected_draft_version:
                raise SeatShiftError(
                    ErrorCode.STALE_REVISION,
                    409,
                    "Draft version does not match current version.",
                )
            now = format_iso_utc(self._clock.now())
            snap_hash = state_hash(snapshot)
            stored.draft = snapshot
            stored.draft_hash = snap_hash
            stored.layout = layout
            stored.record = replace(
                stored.record,
                title=snapshot.title,
                draft_version=stored.record.draft_version + 1,
                updated_at=now,
                info=info,
            )
            return EventDetailRecord(
                event=stored.record,
                snapshot=stored.draft,
                snapshot_hash=stored.draft_hash,
                layout=stored.layout,
            )

    def publish_baseline(
        self,
        owner_id: str,
        event_id: str,
        *,
        expected_draft_version: int,
        idempotency_key: str | None = None,
    ) -> EventDetailRecord:
        with self._lock:
            stored = self._events.get((owner_id, event_id))
            if stored is None:
                raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
            if stored.record.status == "DELETING":
                raise SeatShiftError(ErrorCode.STALE_REVISION, 409, "Event is deleting.")
            if idempotency_key is not None:
                idem_key = (owner_id, event_id, idempotency_key)
                if idem_key in self._publish_idem:
                    return EventDetailRecord(
                        event=stored.record,
                        snapshot=stored.draft,
                        snapshot_hash=stored.draft_hash,
                        layout=stored.layout,
                    )
            if stored.record.head_revision >= 1:
                raise SeatShiftError(
                    ErrorCode.STALE_REVISION,
                    409,
                    "Baseline revision already published.",
                )
            if stored.record.draft_version != expected_draft_version:
                raise SeatShiftError(
                    ErrorCode.STALE_REVISION,
                    409,
                    "Draft version does not match current version.",
                )
            issues = validate_snapshot(stored.draft)
            if issues:
                raise SeatShiftError(
                    ErrorCode.INVALID_INPUT,
                    400,
                    f"Baseline snapshot invalid: {issues[0]}",
                )
            now = format_iso_utc(self._clock.now())
            rev1 = RevisionRecord(
                revision=1,
                parent_revision=0,
                created_at=now,
                snapshot_hash=stored.draft_hash,
                moved_count=0,
                penalty=0,
                snapshot=stored.draft,
            )
            stored.revisions[1] = rev1
            if stored.layout is not None:
                stored.layouts[1] = stored.layout
            stored.record = replace(
                stored.record,
                status="PUBLISHED",
                head_revision=1,
                updated_at=now,
            )
            if idempotency_key is not None:
                self._publish_idem[(owner_id, event_id, idempotency_key)] = stored.draft_hash
            return EventDetailRecord(
                event=stored.record,
                snapshot=stored.draft,
                snapshot_hash=stored.draft_hash,
                layout=stored.layout,
            )

    def list_revisions(
        self,
        owner_id: str,
        event_id: str,
        *,
        limit: int = 20,
        cursor: str | None = None,
    ) -> tuple[list[RevisionRecord], str | None]:
        with self._lock:
            stored = self._events.get((owner_id, event_id))
            if stored is None:
                return [], None
            revs = sorted(stored.revisions.values(), key=lambda r: r.revision, reverse=True)
            start = 0
            if cursor is not None and cursor.isdigit():
                target = int(cursor)
                for idx, rev in enumerate(revs):
                    if rev.revision == target:
                        start = idx + 1
                        break
            page = revs[start : start + limit]
            next_cursor = str(page[-1].revision) if start + limit < len(revs) and page else None
            return page, next_cursor

    def get_revision(
        self,
        owner_id: str,
        event_id: str,
        revision: int,
    ) -> RevisionRecord | None:
        with self._lock:
            stored = self._events.get((owner_id, event_id))
            if stored is None:
                return None
            found = stored.revisions.get(revision)
            if found is None:
                return None
            # Repairs keep the hall as it was, so use the last one published.
            published = max((r for r in stored.layouts if r <= revision), default=None)
            return found if published is None else replace(found, layout=stored.layouts[published])

    def consume_solve_quota(
        self,
        owner_id: str,
        *,
        global_cap: int = 500,
        hourly_cap: int = 30,
        daily_cap: int = 100,
    ) -> bool:
        with self._lock:
            now = self._clock.now()
            hour_bucket = (owner_id, now.strftime("%Y%m%d%H"))
            day_bucket = (owner_id, now.strftime("%Y%m%d"))
            if self._quota_global >= global_cap:
                return False
            if self._quota_hourly.get(hour_bucket, 0) >= hourly_cap:
                return False
            if self._quota_daily.get(day_bucket, 0) >= daily_cap:
                return False
            self._quota_global += 1
            self._quota_hourly[hour_bucket] = self._quota_hourly.get(hour_bucket, 0) + 1
            self._quota_daily[day_bucket] = self._quota_daily.get(day_bucket, 0) + 1
            return True

    def commit_revision(
        self,
        owner_id: str,
        event_id: str,
        *,
        expected_revision: int,
        snapshot: EventSnapshot,
        moved_count: int,
        penalty: int,
        candidate_id: str,
        idempotency_key: str | None = None,
    ) -> tuple[RevisionRecord, bool]:
        with self._lock:
            stored = self._events.get((owner_id, event_id))
            if stored is None:
                raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
            if stored.record.status == "DELETING":
                raise SeatShiftError(ErrorCode.STALE_REVISION, 409, "Event is deleting.")
            if idempotency_key is not None:
                idem_key = (owner_id, event_id, idempotency_key)
                existing = self._commit_idem.get(idem_key)
                if existing is not None:
                    prev_rev, prev_cid = existing
                    if prev_cid != candidate_id:
                        raise SeatShiftError(
                            ErrorCode.IDEMPOTENCY_MISMATCH,
                            409,
                            "Idempotency key already used with a different candidate.",
                        )
                    return prev_rev, True
            if stored.record.head_revision != expected_revision:
                raise SeatShiftError(
                    ErrorCode.STALE_REVISION,
                    409,
                    "Event head revision has advanced.",
                )
            new_rev_num = expected_revision + 1
            now = format_iso_utc(self._clock.now())
            snap_hash = state_hash(snapshot)
            rev = RevisionRecord(
                revision=new_rev_num,
                parent_revision=expected_revision,
                created_at=now,
                snapshot_hash=snap_hash,
                moved_count=moved_count,
                penalty=penalty,
                snapshot=snapshot,
            )
            stored.revisions[new_rev_num] = rev
            stored.record = replace(
                stored.record,
                title=snapshot.title,
                status="PUBLISHED",
                head_revision=new_rev_num,
                updated_at=now,
            )
            if idempotency_key is not None:
                self._commit_idem[(owner_id, event_id, idempotency_key)] = (rev, candidate_id)
            return rev, False

    def find_commit(
        self, owner_id: str, event_id: str, idempotency_key: str
    ) -> tuple[RevisionRecord, str] | None:
        with self._lock:
            return self._commit_idem.get((owner_id, event_id, idempotency_key))

    def mark_deleting(self, owner_id: str, event_id: str) -> str:
        with self._lock:
            stored = self._events.get((owner_id, event_id))
            if stored is None:
                raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
            now = format_iso_utc(self._clock.now())
            stored.record = replace(
                stored.record,
                status="DELETING",
                updated_at=now,
            )
            return "DELETING"

    def cleanup_deleted(self, owner_id: str, event_id: str) -> int:
        with self._lock:
            removed = self._events.pop((owner_id, event_id), None)
            if removed is None:
                return 0
            self._publish_idem = {
                k: v
                for k, v in self._publish_idem.items()
                if not (k[0] == owner_id and k[1] == event_id)
            }
            self._commit_idem = {
                k: v
                for k, v in self._commit_idem.items()
                if not (k[0] == owner_id and k[1] == event_id)
            }
            return 1 + len(removed.revisions)
