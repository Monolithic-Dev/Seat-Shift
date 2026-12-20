"""The 3D hall: where everything stands, how big it is and what it is like there.

The snapshot stays the only source for who can sit where: it owns seats, table
capacity, accessibility and whether a seat is usable. The layout adds geometry to
the same table and seat IDs, so moving a table never changes a seating plan.

Lengths are metres and angles are degrees. The origin is the centre of the hall
floor: x runs along the width, y points up and z runs along the depth.
"""

from __future__ import annotations

import hashlib
import math
from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Any

from seatshift.domain.canonical import EventSnapshot, canonical_json
from seatshift.domain.event_info import EventInfo
from seatshift.domain.rules import MAX_SEATS, MAX_TABLES, validate_id, validate_nfc_text

LAYOUT_VERSION = 1
MAX_STRUCTURES = 60
MAX_SERVICES = 30
MAX_ZONES = 20

MIN_HALL_SIDE = 3.0
MAX_HALL_SIDE = 100.0
MIN_HALL_HEIGHT = 2.0
MAX_HALL_HEIGHT = 30.0
MIN_SIZE = 0.01
MAX_SERVICE_CAPACITY = 10_000


class Temperature(StrEnum):
    WARM = "WARM"
    NEUTRAL = "NEUTRAL"
    COLD = "COLD"


class Level(StrEnum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class Noise(StrEnum):
    QUIET = "QUIET"
    MODERATE = "MODERATE"
    LOUD = "LOUD"


class StageView(StrEnum):
    GOOD = "GOOD"
    MODERATE = "MODERATE"
    POOR = "POOR"


class Access(StrEnum):
    PUBLIC = "PUBLIC"
    STAFF_ONLY = "STAFF_ONLY"
    RESTRICTED = "RESTRICTED"


class TableShape(StrEnum):
    ROUND = "ROUND"
    RECTANGLE = "RECTANGLE"
    # Chairs without a table top, such as a theatre row.
    ROW = "ROW"


class TableCategory(StrEnum):
    STANDARD = "STANDARD"
    VIP = "VIP"


class StructureType(StrEnum):
    STAGE = "STAGE"
    DANCE_FLOOR = "DANCE_FLOOR"
    ENTRANCE = "ENTRANCE"
    EMERGENCY_EXIT = "EMERGENCY_EXIT"
    DOOR = "DOOR"
    WINDOW = "WINDOW"
    WALL = "WALL"
    PILLAR = "PILLAR"
    WALKWAY = "WALKWAY"
    STAIRS = "STAIRS"
    RAMP = "RAMP"
    DECORATION = "DECORATION"


class ServiceType(StrEnum):
    BUFFET = "BUFFET"
    BEVERAGE = "BEVERAGE"
    CATERING = "CATERING"
    PHOTO_BOOTH = "PHOTO_BOOTH"
    GIFT_COUNTER = "GIFT_COUNTER"
    MEDICAL = "MEDICAL"
    RESTROOM = "RESTROOM"
    REGISTRATION = "REGISTRATION"
    INFORMATION = "INFORMATION"


def _number(value: object, name: str, low: float, high: float) -> float:
    """Return a finite number in range, rounded to a millimetre."""
    if isinstance(value, bool) or not isinstance(value, int | float) or not math.isfinite(value):
        raise ValueError(f"{name} must be a finite number.")
    if not (low <= value <= high):
        raise ValueError(f"{name} must be between {low} and {high}.")
    # Adding zero turns -0.0 into 0.0, so equal layouts serialize the same way.
    return round(float(value), 3) + 0.0


def _set_number(target: object, name: str, label: str, low: float, high: float) -> None:
    object.__setattr__(target, name, _number(getattr(target, name), label, low, high))


def _set_angle(target: object) -> None:
    angle = _number(getattr(target, "rotation_y"), "rotationY", -360.0, 360.0)  # noqa: B009
    object.__setattr__(target, "rotation_y", round(angle % 360.0, 3))


@dataclass(frozen=True, slots=True)
class Environment:
    """What an area is like. `None` means "same as whatever surrounds it".

    Each value is looked up on the seat, then its table, then the smallest zone
    that contains the seat, then the hall.
    """

    temperature: Temperature | None = None
    draught: Level | None = None
    noise: Noise | None = None
    stage_view: StageView | None = None
    crowd: Level | None = None

    def to_dict(self) -> dict[str, object]:
        values = {
            "temperature": self.temperature,
            "draught": self.draught,
            "noise": self.noise,
            "stageView": self.stage_view,
            "crowd": self.crowd,
        }
        return {name: value.value for name, value in values.items() if value is not None}


@dataclass(frozen=True, slots=True)
class Placement:
    """Position of the centre of an object's base, its turn and its size."""

    x: float
    y: float
    z: float
    rotation_y: float
    width: float
    height: float
    depth: float

    def __post_init__(self) -> None:
        for name in ("x", "z"):
            _set_number(self, name, name, -MAX_HALL_SIDE, MAX_HALL_SIDE)
        _set_number(self, "y", "y", 0.0, MAX_HALL_HEIGHT)
        _set_angle(self)
        for name in ("width", "depth"):
            _set_number(self, name, name, MIN_SIZE, MAX_HALL_SIDE)
        _set_number(self, "height", "height", MIN_SIZE, MAX_HALL_HEIGHT)

    def to_dict(self) -> dict[str, object]:
        return {
            "x": self.x,
            "y": self.y,
            "z": self.z,
            "rotationY": self.rotation_y,
            "width": self.width,
            "height": self.height,
            "depth": self.depth,
        }


@dataclass(frozen=True, slots=True)
class Hall:
    name: str
    width: float
    depth: float
    height: float
    environment: Environment = field(default_factory=Environment)

    def __post_init__(self) -> None:
        validate_nfc_text(self.name, field_name="hall.name", min_len=1, max_len=80)
        _set_number(self, "width", "hall.width", MIN_HALL_SIDE, MAX_HALL_SIDE)
        _set_number(self, "depth", "hall.depth", MIN_HALL_SIDE, MAX_HALL_SIDE)
        _set_number(self, "height", "hall.height", MIN_HALL_HEIGHT, MAX_HALL_HEIGHT)

    def to_dict(self) -> dict[str, object]:
        return {
            "name": self.name,
            "width": self.width,
            "depth": self.depth,
            "height": self.height,
            "environment": self.environment.to_dict(),
        }


@dataclass(frozen=True, slots=True)
class TableLayout:
    """Geometry for the snapshot table with the same ID."""

    table_id: str
    shape: TableShape
    category: TableCategory
    placement: Placement
    environment: Environment = field(default_factory=Environment)

    def __post_init__(self) -> None:
        validate_id(self.table_id, field_name="tableId")

    def to_dict(self) -> dict[str, object]:
        return {
            "tableId": self.table_id,
            "shape": self.shape.value,
            "category": self.category.value,
            "placement": self.placement.to_dict(),
            "environment": self.environment.to_dict(),
        }


@dataclass(frozen=True, slots=True)
class SeatLayout:
    """Geometry for the snapshot seat with the same ID.

    The position and turn are relative to the seat's table, so moving or turning
    a table carries its chairs along.
    """

    seat_id: str
    x: float
    z: float
    rotation_y: float
    environment: Environment = field(default_factory=Environment)

    def __post_init__(self) -> None:
        validate_id(self.seat_id, field_name="seatId")
        for name in ("x", "z"):
            _set_number(self, name, name, -MAX_HALL_SIDE, MAX_HALL_SIDE)
        _set_angle(self)

    def to_dict(self) -> dict[str, object]:
        return {
            "seatId": self.seat_id,
            "x": self.x,
            "z": self.z,
            "rotationY": self.rotation_y,
            "environment": self.environment.to_dict(),
        }


@dataclass(frozen=True, slots=True)
class Structure:
    structure_id: str
    type: StructureType
    label: str
    placement: Placement

    def __post_init__(self) -> None:
        validate_id(self.structure_id, field_name="structureId")
        validate_nfc_text(self.label, field_name="label", min_len=1, max_len=80)

    def to_dict(self) -> dict[str, object]:
        return {
            "structureId": self.structure_id,
            "type": self.type.value,
            "label": self.label,
            "placement": self.placement.to_dict(),
        }


@dataclass(frozen=True, slots=True)
class Service:
    service_id: str
    type: ServiceType
    label: str
    placement: Placement
    capacity: int | None
    open: bool
    accessible: bool
    access: Access

    def __post_init__(self) -> None:
        validate_id(self.service_id, field_name="serviceId")
        validate_nfc_text(self.label, field_name="label", min_len=1, max_len=80)
        if self.capacity is not None and not (1 <= self.capacity <= MAX_SERVICE_CAPACITY):
            raise ValueError(f"capacity must be between 1 and {MAX_SERVICE_CAPACITY}.")

    def to_dict(self) -> dict[str, object]:
        return {
            "serviceId": self.service_id,
            "type": self.type.value,
            "label": self.label,
            "placement": self.placement.to_dict(),
            "capacity": self.capacity,
            "open": self.open,
            "accessible": self.accessible,
            "access": self.access.value,
        }


@dataclass(frozen=True, slots=True)
class Zone:
    """A rectangular area of the floor, such as a warm corner or a staff area."""

    zone_id: str
    label: str
    placement: Placement
    access: Access
    environment: Environment = field(default_factory=Environment)

    def __post_init__(self) -> None:
        validate_id(self.zone_id, field_name="zoneId")
        validate_nfc_text(self.label, field_name="label", min_len=1, max_len=80)

    def to_dict(self) -> dict[str, object]:
        return {
            "zoneId": self.zone_id,
            "label": self.label,
            "placement": self.placement.to_dict(),
            "access": self.access.value,
            "environment": self.environment.to_dict(),
        }


@dataclass(frozen=True, slots=True)
class VenueLayout:
    layout_version: int
    hall: Hall
    tables: tuple[TableLayout, ...]
    seats: tuple[SeatLayout, ...]
    structures: tuple[Structure, ...]
    services: tuple[Service, ...]
    zones: tuple[Zone, ...]

    def __post_init__(self) -> None:
        if isinstance(self.layout_version, bool) or self.layout_version != LAYOUT_VERSION:
            raise ValueError(f"layoutVersion must be {LAYOUT_VERSION}.")
        _check_list("tables", [t.table_id for t in self.tables], MAX_TABLES)
        _check_list("seats", [s.seat_id for s in self.seats], MAX_SEATS)
        _check_list("structures", [s.structure_id for s in self.structures], MAX_STRUCTURES)
        _check_list("services", [s.service_id for s in self.services], MAX_SERVICES)
        _check_list("zones", [z.zone_id for z in self.zones], MAX_ZONES)

    def to_canonical_dict(self) -> dict[str, object]:
        """Return a plain dict sorted by ID, ready to store."""
        return {
            "layoutVersion": self.layout_version,
            "hall": self.hall.to_dict(),
            "tables": [t.to_dict() for t in sorted(self.tables, key=lambda x: x.table_id)],
            "seats": [s.to_dict() for s in sorted(self.seats, key=lambda x: x.seat_id)],
            "structures": [
                s.to_dict() for s in sorted(self.structures, key=lambda x: x.structure_id)
            ],
            "services": [s.to_dict() for s in sorted(self.services, key=lambda x: x.service_id)],
            "zones": [z.to_dict() for z in sorted(self.zones, key=lambda x: x.zone_id)],
        }


def _check_list(name: str, ids: list[str], limit: int) -> None:
    if len(ids) > limit:
        raise ValueError(f"layout {name} cannot exceed {limit}.")
    repeated = sorted(item for item, count in Counter(ids).items() if count > 1)
    if repeated:
        raise ValueError(f"layout {name} repeat the ID {repeated[0]}.")


def validate_layout(snapshot: EventSnapshot, layout: VenueLayout) -> tuple[str, ...]:
    """Check that the layout places exactly the snapshot's tables and seats."""
    return (
        *_compare_ids(
            "TABLE",
            (t.table_id for t in snapshot.tables),
            (t.table_id for t in layout.tables),
        ),
        *_compare_ids(
            "SEAT",
            (s.seat_id for s in snapshot.seats),
            (s.seat_id for s in layout.seats),
        ),
    )


def _compare_ids(kind: str, planned: Iterable[str], placed: Iterable[str]) -> list[str]:
    planned_ids, placed_ids = set(planned), set(placed)
    return [
        *(f"{kind}_NOT_PLACED:{item}" for item in sorted(planned_ids - placed_ids)),
        *(f"UNKNOWN_PLACED_{kind}:{item}" for item in sorted(placed_ids - planned_ids)),
    ]


def content_hash(snapshot: EventSnapshot, info: EventInfo, layout: VenueLayout | None) -> str:
    """Fingerprint everything a create request saves, to recognise a retry."""
    payload = {
        "snapshot": snapshot.to_canonical_dict(),
        "info": info.to_dict(),
        "layout": layout.to_canonical_dict() if layout else None,
    }
    return hashlib.sha256(canonical_json(payload).encode("utf-8")).hexdigest()


def _parse_environment(raw: dict[str, Any]) -> Environment:
    def value[E: StrEnum](name: str, kind: type[E]) -> E | None:
        found = raw.get(name)
        return None if found is None else kind(found)

    return Environment(
        temperature=value("temperature", Temperature),
        draught=value("draught", Level),
        noise=value("noise", Noise),
        stage_view=value("stageView", StageView),
        crowd=value("crowd", Level),
    )


def _parse_placement(raw: dict[str, Any]) -> Placement:
    return Placement(
        x=raw["x"],
        y=raw["y"],
        z=raw["z"],
        rotation_y=raw["rotationY"],
        width=raw["width"],
        height=raw["height"],
        depth=raw["depth"],
    )


def parse_layout(raw: dict[str, Any]) -> VenueLayout:
    """Parse and validate a raw VenueLayout mapping."""
    hall = raw["hall"]
    return VenueLayout(
        layout_version=raw["layoutVersion"],
        hall=Hall(
            name=hall["name"],
            width=hall["width"],
            depth=hall["depth"],
            height=hall["height"],
            environment=_parse_environment(hall["environment"]),
        ),
        tables=tuple(
            TableLayout(
                table_id=t["tableId"],
                shape=TableShape(t["shape"]),
                category=TableCategory(t["category"]),
                placement=_parse_placement(t["placement"]),
                environment=_parse_environment(t["environment"]),
            )
            for t in raw["tables"]
        ),
        seats=tuple(
            SeatLayout(
                seat_id=s["seatId"],
                x=s["x"],
                z=s["z"],
                rotation_y=s["rotationY"],
                environment=_parse_environment(s["environment"]),
            )
            for s in raw["seats"]
        ),
        structures=tuple(
            Structure(
                structure_id=s["structureId"],
                type=StructureType(s["type"]),
                label=s["label"],
                placement=_parse_placement(s["placement"]),
            )
            for s in raw["structures"]
        ),
        services=tuple(
            Service(
                service_id=s["serviceId"],
                type=ServiceType(s["type"]),
                label=s["label"],
                placement=_parse_placement(s["placement"]),
                capacity=s["capacity"],
                open=s["open"],
                accessible=s["accessible"],
                access=Access(s["access"]),
            )
            for s in raw["services"]
        ),
        zones=tuple(
            Zone(
                zone_id=z["zoneId"],
                label=z["label"],
                placement=_parse_placement(z["placement"]),
                access=Access(z["access"]),
                environment=_parse_environment(z["environment"]),
            )
            for z in raw["zones"]
        ),
    )
