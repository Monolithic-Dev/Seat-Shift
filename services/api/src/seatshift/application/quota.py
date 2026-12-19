"""Application quota admission service (zero boto3 imports)."""

from __future__ import annotations

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.ports.repository import RepositoryPort


class QuotaService:
    """Enforces 3-bucket solve quotas (global, per-owner hourly, per-owner daily)."""

    def __init__(
        self,
        repo: RepositoryPort,
        *,
        global_cap: int = 500,
        hourly_cap: int = 30,
        daily_cap: int = 100,
    ) -> None:
        self._repo = repo
        self.global_cap = global_cap
        self.hourly_cap = hourly_cap
        self.daily_cap = daily_cap

    def admit(self, owner_id: str, *, is_replay: bool = False) -> None:
        """Consume one unit across all three quota buckets unless request is a replay."""
        if is_replay:
            return
        admitted = self._repo.consume_solve_quota(
            owner_id,
            global_cap=self.global_cap,
            hourly_cap=self.hourly_cap,
            daily_cap=self.daily_cap,
        )
        if not admitted:
            raise SeatShiftError(
                ErrorCode.RATE_LIMITED,
                429,
                "Solve quota exceeded. Retry after current quota window resets.",
            )
