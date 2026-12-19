"""Application service for bounded repair solves, single-flight 202, and polling."""

from __future__ import annotations

import hashlib
import time
import uuid
from datetime import timedelta
from threading import RLock
from typing import Literal

from seatshift.api.errors import ErrorCode, SeatShiftError
from seatshift.api.schemas import (
    AssignmentDTO,
    ChangeAddRuleDTO,
    ChangeArrivalDTO,
    ChangeBlockSeatDTO,
    ChangeCancelDTO,
    ChangeDTO,
    ChangeRemoveRuleDTO,
    ChangeSetAccessibleDTO,
    ChangeSetSeatAccessibleDTO,
    ChangeUnblockSeatDTO,
    DiscoveredPairDTO,
    HardPairDTO,
    LockDTO,
    MoveDTO,
    OptionDTO,
    RuleDTO,
    SnapshotDTO,
    SoftPairDTO,
    SolveResultDTO,
    ViolationDTO,
)
from seatshift.application.quota import QuotaService
from seatshift.domain.canonical import CanonicalGuest, canonical_json, state_hash
from seatshift.domain.changes import (
    AddRuleChange,
    ArrivalChange,
    BlockSeatChange,
    CancelChange,
    CanonicalChange,
    DomainValidationError,
    RemoveRuleChange,
    SetAccessibleChange,
    SetSeatAccessibleChange,
    UnblockSeatChange,
    apply_changes,
)
from seatshift.domain.rules import (
    CanonicalRule,
    CanonicalRuleType,
    HardPairRule,
    LockRule,
    SoftPairRule,
)
from seatshift.ports.clock import ClockPort, SystemClock, format_iso_utc
from seatshift.ports.repository import RepositoryPort
from seatshift.ports.solver import SolverPort, VerifiedCandidate


def _rule_dto_to_domain(rule: RuleDTO) -> CanonicalRule:
    if isinstance(rule, LockDTO):
        return LockRule(rule_id=rule.ruleId, guest_id=rule.guestId, seat_id=rule.seatId)
    if isinstance(rule, HardPairDTO):
        rtype: Literal[CanonicalRuleType.HARD_SAME, CanonicalRuleType.HARD_DIFFERENT] = (
            CanonicalRuleType.HARD_SAME
            if rule.type == "HARD_SAME"
            else CanonicalRuleType.HARD_DIFFERENT
        )
        return HardPairRule(
            rule_id=rule.ruleId,
            type=rtype,
            guest_a=rule.guestA,
            guest_b=rule.guestB,
        )
    assert isinstance(rule, SoftPairDTO)
    stype: Literal[CanonicalRuleType.PREFER_SAME, CanonicalRuleType.PREFER_DIFFERENT] = (
        CanonicalRuleType.PREFER_SAME
        if rule.type == "PREFER_SAME"
        else CanonicalRuleType.PREFER_DIFFERENT
    )
    return SoftPairRule(
        rule_id=rule.ruleId,
        type=stype,
        guest_a=rule.guestA,
        guest_b=rule.guestB,
        weight=rule.weight,
    )


def _changes_dto_to_domain(changes: list[ChangeDTO]) -> list[CanonicalChange]:
    result: list[CanonicalChange] = []
    for change in changes:
        if isinstance(change, ChangeArrivalDTO):
            result.append(
                ArrivalChange(
                    guest=CanonicalGuest(
                        guest_id=change.guest.guestId,
                        alias=change.guest.alias,
                        needs_accessible=change.guest.needsAccessible,
                    )
                )
            )
        elif isinstance(change, ChangeCancelDTO):
            result.append(CancelChange(guest_id=change.guestId))
        elif isinstance(change, ChangeBlockSeatDTO):
            result.append(BlockSeatChange(seat_id=change.seatId))
        elif isinstance(change, ChangeUnblockSeatDTO):
            result.append(UnblockSeatChange(seat_id=change.seatId))
        elif isinstance(change, ChangeSetAccessibleDTO):
            result.append(
                SetAccessibleChange(
                    guest_id=change.guestId,
                    needs_accessible=change.needsAccessible,
                )
            )
        elif isinstance(change, ChangeSetSeatAccessibleDTO):
            result.append(
                SetSeatAccessibleChange(
                    seat_id=change.seatId,
                    accessible=change.accessible,
                )
            )
        elif isinstance(change, ChangeAddRuleDTO):
            result.append(AddRuleChange(rule=_rule_dto_to_domain(change.rule)))
        elif isinstance(change, ChangeRemoveRuleDTO):
            result.append(RemoveRuleChange(rule_id=change.ruleId))
    return result


def _candidate_to_dto(cand: VerifiedCandidate) -> OptionDTO:
    return OptionDTO(
        candidateId=cand.candidate_id,
        assignments=[
            AssignmentDTO(guestId=gid, seatId=sid) for gid, sid in sorted(cand.assignments.items())
        ],
        movedCount=cand.moved_count,
        penalty=cand.penalty,
        moves=[MoveDTO(guestId=g, fromSeat=old, toSeat=new) for g, old, new in cand.moves],
        violations=[ViolationDTO(ruleId=rid, weight=w) for rid, w in cand.violations],
        solverStatus=cand.solver_status,
        verified=True,
    )


class SolveService:
    """Coordinates bounded repair solves, single-flight concurrency, and polling."""

    def __init__(
        self,
        *,
        repo: RepositoryPort,
        solver: SolverPort,
        quota: QuotaService,
        clock: ClockPort | None = None,
        ttl_seconds: int = 900,
    ) -> None:
        self._repo = repo
        self._solver = solver
        self._quota = quota
        self._clock: ClockPort = clock if clock is not None else SystemClock()
        self._ttl_seconds = ttl_seconds
        self._lock = RLock()
        self._solves: dict[tuple[str, str, str], SolveResultDTO] = {}
        self._idem: dict[tuple[str, str, str], tuple[str, str]] = {}
        self._inflight: dict[tuple[str, str], tuple[str, int]] = {}

    def mark_inflight_for_test(
        self,
        owner_id: str,
        event_id: str,
        solve_id: str,
        *,
        base_revision: int,
    ) -> None:
        """Seed an active in-flight marker for single-flight 202 tests."""
        with self._lock:
            self._inflight[(owner_id, event_id)] = (solve_id, base_revision)

    def submit_solve(
        self,
        owner_id: str,
        event_id: str,
        *,
        base_revision: int,
        changes: list[ChangeDTO],
        idempotency_key: str | None = None,
        deadline_seconds: float = 16.0,
    ) -> tuple[SolveResultDTO, int]:
        """Run or replay a bounded repair solve. Returns (SolveResultDTO, HTTP status)."""
        rev = self._repo.get_revision(owner_id, event_id, base_revision)
        if rev is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Base revision not found.")
        event_detail = self._repo.get_event(owner_id, event_id)
        if event_detail is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
        if event_detail.event.head_revision != base_revision:
            raise SeatShiftError(
                ErrorCode.STALE_REVISION,
                409,
                "Event head revision has advanced.",
            )

        try:
            domain_changes = _changes_dto_to_domain(changes)
            post_change = apply_changes(rev.snapshot, domain_changes)
        except (DomainValidationError, ValueError) as exc:
            raise SeatShiftError(ErrorCode.INVALID_INPUT, 400, str(exc)) from exc

        input_hash = hashlib.sha256(
            canonical_json(
                {
                    "baseHash": rev.snapshot_hash,
                    "postHash": state_hash(post_change),
                }
            ).encode("utf-8")
        ).hexdigest()
        expires_at = format_iso_utc(self._clock.now() + timedelta(seconds=self._ttl_seconds))

        with self._lock:
            if idempotency_key is not None:
                idem_lookup = self._idem.get((owner_id, event_id, idempotency_key))
                if idem_lookup is not None:
                    prev_solve_id, prev_hash = idem_lookup
                    if prev_hash != input_hash:
                        raise SeatShiftError(
                            ErrorCode.IDEMPOTENCY_MISMATCH,
                            409,
                            "Idempotency key already used with a different solve request.",
                        )
                    return self._solves[(owner_id, event_id, prev_solve_id)], 200

            active = self._inflight.get((owner_id, event_id))
            if active is not None:
                active_solve_id, active_rev = active
                running = SolveResultDTO(
                    solveId=active_solve_id,
                    baseRevision=active_rev,
                    inputHash=input_hash,
                    status="RUNNING",
                    options=[],
                    runs=[],
                    conflict=None,
                    postChangeFacts=None,
                    elapsedMs=0,
                    expiresAt=expires_at,
                    solverVersion="pending",
                    discoveredPairs=[],
                    message="Another solve is currently running for this event.",
                )
                return running, 202

            solve_id = f"sol_{uuid.uuid4().hex[:16]}"
            self._inflight[(owner_id, event_id)] = (solve_id, base_revision)

        self._quota.admit(owner_id, is_replay=False)
        started = time.monotonic()
        try:
            output = self._solver.solve_frontier(
                baseline=rev.snapshot,
                post_change=post_change,
                deadline_seconds=deadline_seconds,
            )
            elapsed_ms = min(30_000, int((time.monotonic() - started) * 1000))
            options_dto = [_candidate_to_dto(opt) for opt in output.options[:3]]
            pairs_dto = [
                DiscoveredPairDTO(movedCount=opt.movedCount, penalty=opt.penalty)
                for opt in options_dto[:4]
            ]
            message = (
                "Verified repair options generated."
                if output.status == "VERIFIED_OPTIONS"
                else "No feasible seating plan satisfies all hard constraints."
            )
            result = SolveResultDTO(
                solveId=solve_id,
                baseRevision=base_revision,
                inputHash=input_hash,
                status=output.status,
                options=options_dto,
                runs=[],
                conflict=None,
                postChangeFacts=SnapshotDTO.model_validate(post_change.to_canonical_dict()),
                elapsedMs=elapsed_ms,
                expiresAt=expires_at,
                solverVersion=output.solver_version[:80],
                discoveredPairs=pairs_dto,
                message=message,
            )
            with self._lock:
                self._solves[(owner_id, event_id, solve_id)] = result
                if idempotency_key is not None:
                    self._idem[(owner_id, event_id, idempotency_key)] = (solve_id, input_hash)
            return result, 200
        finally:
            with self._lock:
                self._inflight.pop((owner_id, event_id), None)

    def get_solve(self, owner_id: str, event_id: str, solve_id: str) -> SolveResultDTO:
        with self._lock:
            result = self._solves.get((owner_id, event_id, solve_id))
        if result is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Solve result not found.")
        event_detail = self._repo.get_event(owner_id, event_id)
        if event_detail is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
        if event_detail.event.head_revision != result.baseRevision:
            raise SeatShiftError(
                ErrorCode.RESULT_EXPIRED,
                409,
                "Solve result expired because the event revision advanced.",
            )
        return result
