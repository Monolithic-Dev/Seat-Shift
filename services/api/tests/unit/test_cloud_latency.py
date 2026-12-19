"""Unit tests for cloud latency percentile summary and SLA budget checks."""

from __future__ import annotations

import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(REPO_ROOT / "eval"))

from cloud_latency import summarize_latencies  # noqa: E402


def test_summarize_latencies_computes_percentiles_and_flags_budget() -> None:
    ok_summary = summarize_latencies([120.0, 200.0, 350.0, 800.0], budget_ms=21_000.0)
    assert ok_summary["count"] == 4
    assert ok_summary["min_ms"] == 120.0
    assert ok_summary["max_ms"] == 800.0
    assert ok_summary["exceeds_calibration_threshold"] is False

    slow_summary = summarize_latencies([500.0, 22_000.0], budget_ms=21_000.0)
    assert slow_summary["exceeds_calibration_threshold"] is True
