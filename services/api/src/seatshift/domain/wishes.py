"""Which seats offer what guests wish for, worked out from the hall."""

from __future__ import annotations

import math

from seatshift.domain.canonical import EventSnapshot, Wish
from seatshift.domain.layout import (
    Environment,
    Level,
    Noise,
    Placement,
    ServiceType,
    StageView,
    Temperature,
    VenueLayout,
)

# What an unmet wish adds to a plan's penalty. Pair preferences weigh 1 to 10.
WISH_WEIGHT = 3
# A seat this close to the edge of a service is near it, in metres.
NEAR_METRES = 6.0

_NEAR_SERVICES: dict[Wish, frozenset[ServiceType]] = {
    Wish.NEAR_FOOD: frozenset({ServiceType.BUFFET, ServiceType.CATERING}),
    Wish.NEAR_DRINKS: frozenset({ServiceType.BEVERAGE}),
    Wish.NEAR_RESTROOM: frozenset({ServiceType.RESTROOM}),
}


def wishes_met_by_seat(snapshot: EventSnapshot, layout: VenueLayout) -> dict[str, frozenset[Wish]]:
    """The wishes each seat grants. Seats without a place in the hall are left out."""
    tables = {table.table_id: table for table in layout.tables}
    places = {seat.seat_id: seat for seat in layout.seats}
    zones = sorted(layout.zones, key=lambda z: (z.placement.width * z.placement.depth, z.zone_id))
    met: dict[str, frozenset[Wish]] = {}
    for seat in snapshot.seats:
        table = tables.get(seat.table_id)
        place = places.get(seat.seat_id)
        if table is None or place is None:
            continue
        x, z = _turn(place.x, place.z, table.placement.rotation_y)
        x, z = x + table.placement.x, z + table.placement.z
        surroundings = [
            place.environment,
            table.environment,
            *(zone.environment for zone in zones if _distance(zone.placement, x, z) == 0),
            layout.hall.environment,
        ]
        near = {
            wish
            for wish, types in _NEAR_SERVICES.items()
            if any(
                service.open
                and service.type in types
                and _distance(service.placement, x, z) <= NEAR_METRES
                for service in layout.services
            )
        }
        met[seat.seat_id] = frozenset(_comforts(_nearest(surroundings)) | near)
    return met


def _nearest(surroundings: list[Environment]) -> Environment:
    """Take each condition from the first place that sets it."""

    def first(name: str) -> object:
        values = (getattr(environment, name) for environment in surroundings)
        return next((value for value in values if value is not None), None)

    return Environment(
        temperature=first("temperature"),  # type: ignore[arg-type]
        draught=first("draught"),  # type: ignore[arg-type]
        noise=first("noise"),  # type: ignore[arg-type]
        stage_view=first("stage_view"),  # type: ignore[arg-type]
        crowd=first("crowd"),  # type: ignore[arg-type]
    )


def _comforts(conditions: Environment) -> set[Wish]:
    offered = {
        Wish.WARM: conditions.temperature == Temperature.WARM,
        Wish.COOL: conditions.temperature == Temperature.COLD,
        Wish.QUIET: conditions.noise == Noise.QUIET,
        Wish.NO_DRAUGHT: conditions.draught == Level.LOW,
        Wish.LESS_CROWDED: conditions.crowd == Level.LOW,
        Wish.GOOD_VIEW: conditions.stage_view == StageView.GOOD,
    }
    return {wish for wish, is_offered in offered.items() if is_offered}


def _turn(x: float, z: float, degrees: float) -> tuple[float, float]:
    """Turn a point about the vertical axis, in the same direction as three.js."""
    angle = math.radians(degrees)
    return (
        x * math.cos(angle) + z * math.sin(angle),
        z * math.cos(angle) - x * math.sin(angle),
    )


def _distance(placement: Placement, x: float, z: float) -> float:
    """Metres from a point to the edge of an object, or 0 inside it."""
    along_x, along_z = _turn(x - placement.x, z - placement.z, -placement.rotation_y)
    return math.hypot(
        max(0.0, abs(along_x) - placement.width / 2),
        max(0.0, abs(along_z) - placement.depth / 2),
    )
