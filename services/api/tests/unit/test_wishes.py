"""Which seats grant a wish, worked out from the hall."""

from __future__ import annotations

from dataclasses import replace

from seatshift.domain.canonical import CanonicalSeat, CanonicalTable, EventSnapshot, Wish
from seatshift.domain.layout import (
    Access,
    Environment,
    Hall,
    Noise,
    Placement,
    SeatLayout,
    Service,
    ServiceType,
    TableCategory,
    TableLayout,
    TableShape,
    Temperature,
    VenueLayout,
    Zone,
)
from seatshift.domain.wishes import wishes_met_by_seat

PLAN = EventSnapshot(
    schema_version=1,
    title="Event",
    guests=(),
    tables=(CanonicalTable("t", "T", 1),),
    seats=(CanonicalSeat("s", "t", accessible=False, usable=True),),
    rules=(),
    assignments=(),
)


def _place(x: float, z: float, size: float = 1.0, turn: float = 0.0) -> Placement:
    return Placement(x=x, y=0, z=z, rotation_y=turn, width=size, height=1, depth=size)


def _hall(table_turn: float = 0.0) -> VenueLayout:
    """One seat, a metre in front of a table at the centre."""
    return VenueLayout(
        layout_version=1,
        hall=Hall("Hall", 40, 40, 4, Environment(temperature=Temperature.WARM)),
        tables=(
            TableLayout(
                "t",
                TableShape.ROUND,
                TableCategory.STANDARD,
                _place(0, 0, turn=table_turn),
                Environment(),
            ),
        ),
        seats=(SeatLayout("s", 0, 1, 0, Environment()),),
        structures=(),
        services=(),
        zones=(),
    )


def _met(layout: VenueLayout) -> frozenset[Wish]:
    return wishes_met_by_seat(PLAN, layout)["s"]


def test_a_seat_takes_its_conditions_from_the_nearest_place_that_sets_them() -> None:
    cold = Zone("z", "Z", _place(0, 0, 10), Access.PUBLIC, Environment(Temperature.COLD))
    small = Zone("y", "Y", _place(0, 1, 2), Access.PUBLIC, Environment(noise=Noise.QUIET))
    assert _met(_hall()) == {Wish.WARM}
    assert _met(replace(_hall(), zones=(cold, small))) == {Wish.COOL, Wish.QUIET}


def test_turning_the_table_carries_the_seat_into_another_zone() -> None:
    # A quarter turn moves the seat from (0, 1) to (1, 0).
    zone = Zone("z", "Z", _place(1, 0, 0.5), Access.PUBLIC, Environment(noise=Noise.QUIET))
    assert Wish.QUIET not in _met(replace(_hall(), zones=(zone,)))
    assert Wish.QUIET in _met(replace(_hall(table_turn=90), zones=(zone,)))


def test_only_an_open_service_is_near() -> None:
    buffet = Service(
        "b", ServiceType.BUFFET, "Buffet", _place(0, 7), None, True, True, Access.PUBLIC
    )
    far = replace(buffet, placement=_place(0, 9))
    assert Wish.NEAR_FOOD in _met(replace(_hall(), services=(buffet,)))
    assert Wish.NEAR_FOOD not in _met(replace(_hall(), services=(far,)))
    assert Wish.NEAR_FOOD not in _met(replace(_hall(), services=(replace(buffet, open=False),)))
