"""Clock port for deterministic timestamps in tests and production."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Protocol


class ClockPort(Protocol):
    """Provides current UTC datetime."""

    def now(self) -> datetime: ...


class SystemClock:
    """Real UTC wall clock."""

    def now(self) -> datetime:
        return datetime.now(UTC)


class FixedClock:
    """Deterministic clock for unit and integration tests."""

    def __init__(self, value: datetime) -> None:
        self._value = value.astimezone(UTC) if value.tzinfo else value.replace(tzinfo=UTC)

    def now(self) -> datetime:
        return self._value

    def advance(self, value: datetime) -> None:
        self._value = value.astimezone(UTC) if value.tzinfo else value.replace(tzinfo=UTC)


def format_iso_utc(value: datetime) -> str:
    """Format a datetime as canonical UTC ISO-8601 string."""
    return value.astimezone(UTC).replace(microsecond=0).isoformat().replace("+00:00", "Z")
