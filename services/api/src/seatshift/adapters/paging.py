"""Paging shared by the repository implementations."""

from __future__ import annotations

from collections.abc import Iterable

from seatshift.ports.repository import EventRecord


def newest_events_page(
    records: Iterable[EventRecord], *, limit: int, cursor: str | None
) -> tuple[list[EventRecord], str | None]:
    """Return one page, most recently updated first. The cursor is the last event ID."""
    items = sorted(records, key=lambda r: (r.updated_at, r.event_id), reverse=True)
    start = 0
    if cursor is not None:
        start = next((i + 1 for i, item in enumerate(items) if item.event_id == cursor), 0)
    page = items[start : start + limit]
    has_more = start + limit < len(items)
    return page, page[-1].event_id if page and has_more else None
