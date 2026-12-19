"""Deterministic revision exports (canonical JSON and formula-safe CSV)."""

from __future__ import annotations

import csv
import hashlib
import io
from datetime import timedelta
from typing import Literal

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.schemas import ExportResultDTO
from seatshift.domain.canonical import EventSnapshot, canonical_json
from seatshift.ports.clock import ClockPort, SystemClock, format_iso_utc
from seatshift.ports.repository import RepositoryPort
from seatshift.ports.storage import StoragePort

_FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def sanitize_csv_cell(value: str) -> str:
    """Neutralize spreadsheet formula-injection prefixes with a leading single quote."""
    if value and value.startswith(_FORMULA_PREFIXES):
        return f"'{value}"
    return value


def render_revision_csv(snapshot: EventSnapshot) -> bytes:
    """Render deterministic formula-safe UTF-8 CSV seating assignments."""
    guests = {g.guest_id: g for g in snapshot.guests}
    seats = {s.seat_id: s for s in snapshot.seats}
    tables = {t.table_id: t for t in snapshot.tables}
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow(["guestId", "alias", "seatId", "tableId", "tableLabel", "accessible"])
    for assignment in sorted(snapshot.assignments, key=lambda a: (a.guest_id, a.seat_id)):
        guest = guests[assignment.guest_id]
        seat = seats[assignment.seat_id]
        table = tables[seat.table_id]
        writer.writerow(
            [
                sanitize_csv_cell(guest.guest_id),
                sanitize_csv_cell(guest.alias),
                sanitize_csv_cell(seat.seat_id),
                sanitize_csv_cell(table.table_id),
                sanitize_csv_cell(table.label),
                "true" if seat.accessible else "false",
            ]
        )
    return buf.getvalue().encode("utf-8")


def render_revision_json(snapshot: EventSnapshot) -> bytes:
    """Render deterministic canonical UTF-8 JSON snapshot."""
    return canonical_json(snapshot.to_canonical_dict()).encode("utf-8")


class ExportService:
    """Generates private SSE-S3 exports and short-lived presigned download URLs."""

    def __init__(
        self,
        *,
        repo: RepositoryPort,
        storage: StoragePort,
        clock: ClockPort | None = None,
        url_ttl_seconds: int = 300,
    ) -> None:
        self._repo = repo
        self._storage = storage
        self._clock: ClockPort = clock if clock is not None else SystemClock()
        self._url_ttl_seconds = min(300, max(1, url_ttl_seconds))

    def export_revision(
        self,
        owner_id: str,
        event_id: str,
        revision: int,
        *,
        fmt: Literal["csv", "json"],
    ) -> ExportResultDTO:
        rev = self._repo.get_revision(owner_id, event_id, revision)
        if rev is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Revision not found.")

        if fmt == "csv":
            body = render_revision_csv(rev.snapshot)
            content_type = "text/csv; charset=utf-8"
        else:
            body = render_revision_json(rev.snapshot)
            content_type = "application/json; charset=utf-8"

        owner_hash = hashlib.sha256(owner_id.encode("utf-8")).hexdigest()[:16]
        key = f"exports/{owner_hash}/{event_id}/rev-{revision}.{fmt}"
        sha256_hex = hashlib.sha256(body).hexdigest()

        self._storage.put_export(key=key, body=body, content_type=content_type)
        download_url = self._storage.presign_get(key=key, expires_seconds=self._url_ttl_seconds)
        expires_at = format_iso_utc(self._clock.now() + timedelta(seconds=self._url_ttl_seconds))

        return ExportResultDTO(
            revision=revision,
            format=fmt,
            sha256=sha256_hex,
            downloadUrl=download_url,
            expiresAt=expires_at,
        )
