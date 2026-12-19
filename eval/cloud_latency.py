"""Cloud latency benchmark harness for SeatShift Lambda HTTP API endpoints.

Measures cold/warm p50, p95, and max latency against the 21s calibration threshold
inside the 25s AWS Lambda / 30s HTTP API envelope. Never fabricates metrics.
"""

from __future__ import annotations

import argparse
import json
import math
import time
import urllib.request
from typing import Any


def _percentile(sorted_values: list[float], pct: float) -> float:
    if not sorted_values:
        return 0.0
    rank = max(
        0,
        min(len(sorted_values) - 1, math.ceil((pct / 100.0) * len(sorted_values)) - 1),
    )
    return round(sorted_values[rank], 2)


def summarize_latencies(
    samples_ms: list[float], *, budget_ms: float = 21_000.0
) -> dict[str, Any]:
    """Return min, p50, p95, max, and whether calibration threshold was exceeded."""
    ordered = sorted(samples_ms)
    max_ms = round(ordered[-1], 2) if ordered else 0.0
    return {
        "count": len(ordered),
        "min_ms": round(ordered[0], 2) if ordered else 0.0,
        "p50_ms": _percentile(ordered, 50.0),
        "p95_ms": _percentile(ordered, 95.0),
        "max_ms": max_ms,
        "budget_ms": budget_ms,
        "exceeds_calibration_threshold": max_ms > budget_ms,
    }


def probe_health(api_url: str, *, runs: int = 5) -> dict[str, Any]:
    """Measure live /health round-trip latencies against a deployed API URL."""
    url = f"{api_url.rstrip('/')}/health"
    samples: list[float] = []
    for _ in range(max(1, runs)):
        started = time.perf_counter()
        with urllib.request.urlopen(url, timeout=30) as resp:
            _ = resp.read()
        samples.append((time.perf_counter() - started) * 1000.0)
    return summarize_latencies(samples)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Benchmark SeatShift cloud HTTP API latency."
    )
    parser.add_argument("--api-url", default="", help="Deployed API Gateway base URL.")
    parser.add_argument("--runs", type=int, default=5, help="Number of probe requests.")
    args = parser.parse_args()
    if not args.api_url:
        print(
            json.dumps(
                {"status": "skipped", "reason": "No --api-url provided."}, indent=2
            )
        )
        return
    print(json.dumps(probe_health(args.api_url, runs=args.runs), indent=2))


if __name__ == "__main__":
    main()
