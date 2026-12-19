"""Application service for atomic conditional revision commits."""

from __future__ import annotations

from seatshift.adapters.local_store import LocalStore
from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.schemas import CommitResultDTO, RevisionSummaryDTO
from seatshift.application.solve import SolveService
from seatshift.domain.canonical import EventSnapshot, parse_snapshot
from seatshift.ports.clock import ClockPort, SystemClock


class CommitService:
    """Commits a verified solver candidate as an immutable next revision."""

    def __init__(
        self,
        *,
        repo: LocalStore,
        solves: SolveService,
        clock: ClockPort | None = None,
    ) -> None:
        self._repo = repo
        self._solves = solves
        self._clock: ClockPort = clock if clock is not None else SystemClock()

    def commit(
        self,
        owner_id: str,
        event_id: str,
        *,
        solve_id: str,
        candidate_id: str,
        expected_revision: int,
        idempotency_key: str | None = None,
    ) -> CommitResultDTO:
        # Check idempotent replay before checking solve expiration (since revision already moved).
        if idempotency_key is not None:
            replayed_entry = self._repo._commit_idem.get((owner_id, event_id, idempotency_key))
            if replayed_entry is not None:
                prev_rev, prev_cid = replayed_entry
                if prev_cid != candidate_id:
                    raise SeatShiftError(
                        ErrorCode.IDEMPOTENCY_MISMATCH,
                        409,
                        "Idempotency key already used with a different candidate.",
                    )
                return CommitResultDTO(
                    eventId=event_id,
                    revision=RevisionSummaryDTO(
                        revision=prev_rev.revision,
                        parentRevision=prev_rev.parent_revision,
                        createdAt=prev_rev.created_at,
                        snapshotHash=prev_rev.snapshot_hash,
                        movedCount=prev_rev.moved_count,
                        penalty=prev_rev.penalty,
                    ),
                    candidateId=candidate_id,
                    replayed=True,
                )

        solve_result = self._solves.get_solve(owner_id, event_id, solve_id)
        if solve_result.baseRevision != expected_revision:
            raise SeatShiftError(
                ErrorCode.STALE_REVISION,
                409,
                "Expected revision does not match solve base revision.",
            )
        selected = next((o for o in solve_result.options if o.candidateId == candidate_id), None)
        if selected is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Candidate option not found.")
        if solve_result.postChangeFacts is None:
            raise SeatShiftError(ErrorCode.VERIFY_FAILED, 500, "Missing post-change snapshot.")

        raw_snapshot = solve_result.postChangeFacts.model_dump(mode="json")
        raw_snapshot["assignments"] = [a.model_dump(mode="json") for a in selected.assignments]
        committed_snapshot: EventSnapshot = parse_snapshot(raw_snapshot)

        rev, replayed = self._repo.commit_revision(
            owner_id,
            event_id,
            expected_revision=expected_revision,
            snapshot=committed_snapshot,
            moved_count=selected.movedCount,
            penalty=selected.penalty,
            candidate_id=candidate_id,
            idempotency_key=idempotency_key,
        )
        return CommitResultDTO(
            eventId=event_id,
            revision=RevisionSummaryDTO(
                revision=rev.revision,
                parentRevision=rev.parent_revision,
                createdAt=rev.created_at,
                snapshotHash=rev.snapshot_hash,
                movedCount=rev.moved_count,
                penalty=rev.penalty,
            ),
            candidateId=candidate_id,
            replayed=replayed,
        )
