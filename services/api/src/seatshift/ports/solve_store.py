"""Persistence port for durable solve result polling."""

from typing import Protocol

from seatshift.api.schemas import SolveResultDTO


class SolveStorePort(Protocol):
    """Store completed solve results outside the Lambda process lifetime."""

    def put_solve(self, owner_id: str, event_id: str, result: SolveResultDTO, ttl: int) -> None: ...

    def get_solve(self, owner_id: str, event_id: str, solve_id: str) -> SolveResultDTO | None: ...

    def get_idempotency(
        self, owner_id: str, event_id: str, idempotency_key: str
    ) -> tuple[str, str] | None: ...

    def put_idempotency(
        self, owner_id: str, event_id: str, idempotency_key: str, solve_id: str, input_hash: str
    ) -> None: ...
