"""Unit tests for the stored 3D hall and the event form's metadata."""

from __future__ import annotations

import copy
import json
from pathlib import Path
from typing import Any

import pytest

from seatshift.domain.canonical import EventSnapshot, parse_snapshot
from seatshift.domain.changes import validate_snapshot
from seatshift.domain.event_info import EventInfo
from seatshift.domain.layout import content_hash, parse_layout, validate_layout

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"


def _raw_layout() -> dict[str, Any]:
    return json.loads((FIXTURES / "six_seat_layout.json").read_text(encoding="utf-8"))  # type: ignore[no-any-return]


def _raw_snapshot() -> dict[str, Any]:
    return json.loads((FIXTURES / "six_seat_sample.json").read_text(encoding="utf-8"))  # type: ignore[no-any-return]


def _snapshot() -> EventSnapshot:
    return parse_snapshot(_raw_snapshot())


def test_layout_round_trips_without_change() -> None:
    layout = parse_layout(_raw_layout())
    assert parse_layout(layout.to_canonical_dict()) == layout
    assert layout.to_canonical_dict()["hall"] == _raw_layout()["hall"]


def test_numbers_are_rounded_and_angles_wrap() -> None:
    raw = _raw_layout()
    raw["tables"][0]["placement"].update(x=-0.00001, z=1.23456, rotationY=-90)
    placement = parse_layout(raw).tables[0].placement
    assert (placement.x, placement.z, placement.rotation_y) == (0.0, 1.235, 270.0)
    assert str(placement.x) == "0.0"


@pytest.mark.parametrize(
    ("path", "value"),
    [
        (("hall", "width"), 2.9),
        (("hall", "height"), float("nan")),
        (("tables", 0, "placement", "width"), 0),
        (("tables", 0, "placement", "x"), True),
        (("tables", 0, "shape"), "STAR"),
        (("tables", 1, "tableId"), "A"),
        (("seats", 0, "environment", "temperature"), "HOT"),
        (("services", 0, "capacity"), 0),
        (("layoutVersion",), 2),
    ],
)
def test_invalid_layouts_are_rejected(path: tuple[Any, ...], value: object) -> None:
    raw = _raw_layout()
    target: Any = raw
    for key in path[:-1]:
        target = target[key]
    target[path[-1]] = value
    with pytest.raises(ValueError):
        parse_layout(raw)


def test_layout_must_place_exactly_the_snapshot_tables_and_seats() -> None:
    raw = _raw_layout()
    assert validate_layout(_snapshot(), parse_layout(raw)) == ()

    raw["seats"].pop()
    raw["tables"][0]["tableId"] = "C"
    assert validate_layout(_snapshot(), parse_layout(raw)) == (
        "TABLE_NOT_PLACED:A",
        "UNKNOWN_PLACED_TABLE:C",
        "SEAT_NOT_PLACED:B3",
    )


def test_content_hash_covers_info_and_layout() -> None:
    snapshot, layout = _snapshot(), parse_layout(_raw_layout())
    moved_raw = copy.deepcopy(_raw_layout())
    moved_raw["tables"][0]["placement"]["x"] = -3
    hashes = {
        content_hash(snapshot, EventInfo(), None),
        content_hash(snapshot, EventInfo(), layout),
        content_hash(snapshot, EventInfo(), parse_layout(moved_raw)),
        content_hash(snapshot, EventInfo(description="Evening only"), layout),
    }
    assert len(hashes) == 4


def test_empty_hall_is_a_valid_draft_but_cannot_be_published() -> None:
    raw = _raw_snapshot()
    raw.update(guests=[], tables=[], seats=[], rules=[], assignments=[])
    assert validate_snapshot(parse_snapshot(raw)) == ("NO_TABLES", "NO_SEATS")


def test_event_info_accepts_multi_line_text_and_rejects_bad_dates() -> None:
    EventInfo(description="Doors at six.\nDinner at seven.", event_date="2027-02-28")
    for bad in (
        {"event_date": "2027-02-30"},
        {"event_date": "20270228"},
        {"start_time": "25:00"},
        {"start_time": "18:00:30"},
        {"expected_guests": 0},
        {"description": "tab\there"},
    ):
        with pytest.raises(ValueError):
            EventInfo(**bad)  # type: ignore[arg-type]
