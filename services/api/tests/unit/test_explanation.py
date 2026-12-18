from seatshift.domain.models import Guest, Seat, Snapshot, Table
from seatshift.verification.explanation import explain_infeasibility


def test_explanation_reports_capacity_shortfall() -> None:
    model = Snapshot((Table("t1", 1),), (Seat("s1", "t1", usable=False),), (Guest("g1"),))
    assert explain_infeasibility(model) == ("usable seat capacity is lower than guest count",)

