from seatshift.intelligence.drafting import DraftStatus, draft_rules


def test_drafting_is_disabled_without_model_access() -> None:
    result = draft_rules("seat g1 with g2", enabled=False)
    assert result.status is DraftStatus.DISABLED
    assert result.proposed_rules == ()

