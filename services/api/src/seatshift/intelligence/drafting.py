"""Fail-closed boundary for optional natural-language rule drafting.

No model call is made by this module. Enabling P1 requires an approved model
adapter, schema validation, prompt-injection tests, and explicit UI
confirmation; the manual editor remains the only available path today.
"""

from dataclasses import dataclass
from enum import StrEnum


class DraftStatus(StrEnum):
    DISABLED = "DISABLED"
    PROPOSED = "PROPOSED"
    CLARIFY = "CLARIFY"
    UNSUPPORTED = "UNSUPPORTED"


@dataclass(frozen=True, slots=True)
class DraftResult:
    status: DraftStatus
    questions: tuple[str, ...] = ()
    proposed_rules: tuple[dict[str, object], ...] = ()


def draft_rules(text: str, *, enabled: bool = False) -> DraftResult:
    """Return a truthful disabled result; never mutates a plan."""
    if not enabled:
        return DraftResult(DraftStatus.DISABLED)
    if not text.strip() or len(text) > 2048:
        return DraftResult(DraftStatus.UNSUPPORTED)
    return DraftResult(
        DraftStatus.CLARIFY, ("Model adapter is not configured; use the manual editor.",)
    )
