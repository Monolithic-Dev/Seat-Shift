"""What the event form collects: descriptive facts that never affect the solver."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, time
from enum import StrEnum
from typing import Any

from seatshift.domain.rules import validate_id, validate_nfc_text

MAX_DESCRIPTION = 1000
MAX_EXPECTED_GUESTS = 10_000


class EventType(StrEnum):
    WEDDING = "WEDDING"
    CORPORATE = "CORPORATE"
    CONFERENCE = "CONFERENCE"
    NETWORKING = "NETWORKING"
    OTHER = "OTHER"


@dataclass(frozen=True, slots=True)
class EventInfo:
    """Event metadata. The title lives in the snapshot, not here.

    Dates and times are wall-clock values at the venue, without a time zone. An
    end time before the start time means the event ends the next day.
    """

    description: str = ""
    event_type: EventType = EventType.OTHER
    event_date: str | None = None
    start_time: str | None = None
    end_time: str | None = None
    expected_guests: int | None = None
    template_id: str | None = None

    def __post_init__(self) -> None:
        # Descriptions may span lines; other control characters stay rejected.
        validate_nfc_text(
            self.description.replace("\n", " "),
            field_name="description",
            min_len=0,
            max_len=MAX_DESCRIPTION,
        )
        if self.event_date is not None and (
            date.fromisoformat(self.event_date).isoformat() != self.event_date
        ):
            raise ValueError("eventDate must be YYYY-MM-DD.")
        for name, value in (("startTime", self.start_time), ("endTime", self.end_time)):
            if value is not None and time.fromisoformat(value).strftime("%H:%M") != value:
                raise ValueError(f"{name} must be HH:MM.")
        if self.expected_guests is not None and not (
            1 <= self.expected_guests <= MAX_EXPECTED_GUESTS
        ):
            raise ValueError(f"expectedGuests must be between 1 and {MAX_EXPECTED_GUESTS}.")
        if self.template_id is not None:
            validate_id(self.template_id, field_name="templateId")

    def to_dict(self) -> dict[str, object]:
        return {
            "description": self.description,
            "eventType": self.event_type.value,
            "eventDate": self.event_date,
            "startTime": self.start_time,
            "endTime": self.end_time,
            "expectedGuests": self.expected_guests,
            "templateId": self.template_id,
        }


def parse_info(raw: dict[str, Any]) -> EventInfo:
    """Parse and validate a raw EventInfo mapping."""
    return EventInfo(
        description=raw["description"],
        event_type=EventType(raw["eventType"]),
        event_date=raw["eventDate"],
        start_time=raw["startTime"],
        end_time=raw["endTime"],
        expected_guests=raw["expectedGuests"],
        template_id=raw["templateId"],
    )
