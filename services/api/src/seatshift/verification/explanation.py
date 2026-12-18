"""Deterministic explanations for proven validation failures."""

from seatshift.domain.models import RuleType, Snapshot


def explain_infeasibility(snapshot: Snapshot) -> tuple[str, ...]:
    explanations: list[str] = []
    usable = sum(seat.usable for seat in snapshot.seats)
    if usable < len(snapshot.guests):
        explanations.append("usable seat capacity is lower than guest count")
    accessible = sum(seat.usable and seat.accessible for seat in snapshot.seats)
    required = sum(guest.needs_accessible for guest in snapshot.guests)
    if accessible < required:
        explanations.append("accessible seat capacity is lower than accessible guest count")
    for rule in snapshot.rules:
        if rule.type is RuleType.SAME_SEAT:
            explanations.append(f"rule {rule.id} requests an unsupported shared-seat constraint")
    return tuple(explanations)

