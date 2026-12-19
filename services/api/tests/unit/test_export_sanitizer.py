"""Unit tests for spreadsheet formula-injection CSV neutralization (T16)."""

from __future__ import annotations

import pytest

from seatshift.application.export import sanitize_csv_cell


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("=SUM(A1:A2)", "'=SUM(A1:A2)"),
        ("+1+1", "'+1+1"),
        ("-cmd", "'-cmd"),
        ("@evil", "'@evil"),
        ("\tTab", "'\tTab"),
        ("\rCR", "'\rCR"),
        ("Guest 1", "Guest 1"),
        ("", ""),
    ],
)
def test_sanitize_csv_cell_neutralizes_formula_prefixes(raw: str, expected: str) -> None:
    assert sanitize_csv_cell(raw) == expected
