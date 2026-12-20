"""Application service for bounded repair solves, single-flight 202, and polling."""

from __future__ import annotations

import hashlib
import time
import uuid
from dataclasses import replace
from datetime import timedelta
from threading import RLock
from typing import Literal

from seatshift.api.errors import ErrorCode, Issue, SeatShiftError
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
    ConflictDTO,
    DiscoveredPairDTO,
    HardPairDTO,
    LockDTO,
    MoveDTO,
    OptionDTO,
    RuleDTO,
    SnapshotDTO,
    SoftPairDTO,
    SolveResultDTO,
    SolverRunDTO,
    UnmetWishDTO,
    ViolationDTO,
)
from seatshift.application.quota import QuotaService
from seatshift.domain.canonical import (
    CanonicalGuest,
    EventSnapshot,
    canonical_json,
    state_hash,
)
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
    validate_snapshot,
)
from seatshift.domain.conflicts import find_conflicts
from seatshift.domain.rules import (
    CanonicalRule,
    CanonicalRuleType,
    HardPairRule,
    LockRule,
    SoftPairRule,
)
from seatshift.ports.clock import ClockPort, SystemClock, format_iso_utc
from seatshift.ports.repository import EventDetailRecord, RepositoryPort, RevisionRecord
from seatshift.ports.solve_store import SolveStorePort
from seatshift.ports.solver import SolverPort, SolverRun, VerifiedCandidate

_MESSAGES = {
    "VERIFIED_OPTIONS": "Every plan was checked against the rules.",
    "INFEASIBLE": "No seating plan can meet all the rules.",
    "UNKNOWN": "No plan was found in the time allowed. One may still exist.",
    "FAILED": "The search failed. The saved plan is unchanged.",
}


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
                        wishes=tuple(change.guest.wishes),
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
        unmetWishes=[UnmetWishDTO(guestId=gid, wish=wish) for gid, wish in cand.unmet_wishes],
        solverStatus=cand.solver_status,
        verified=True,
    )


def _run_to_dto(run: SolverRun) -> SolverRunDTO:
    return SolverRunDTO(
        objective=run.objective,
        budget=run.budget,
        status=run.status,
        elapsedMs=min(30_000, int(run.elapsed_seconds * 1000)),
        objectiveValue=run.objective_value,
        objectiveBound=run.objective_bound,
    )


def _explain(snapshot: EventSnapshot) -> ConflictDTO:
    conflicts = find_conflicts(snapshot)[:50]
    return ConflictDTO(
        proof="DIRECT" if conflicts else "UNCONFIRMED",
        issues=[Issue(code=c.code, message=c.message, refs=list(c.refs)) for c in conflicts],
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
        deadline_seconds: float = 8.0,
        solve_store: SolveStorePort | None = None,
    ) -> None:
        self._repo = repo
        self._solver = solver
        self._quota = quota
        self._clock: ClockPort = clock if clock is not None else SystemClock()
        self._ttl_seconds = ttl_seconds
        self._deadline_seconds = deadline_seconds
        self._solve_store = solve_store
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
    ) -> tuple[SolveResultDTO, int]:
        """Run or replay a bounded repair solve. Returns (SolveResultDTO, HTTP status).

        Revision 0 is the draft, so plans can be tried before publishing.
        """
        event_detail = self._repo.get_event(owner_id, event_id)
        if event_detail is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Event not found.")
        if event_detail.event.head_revision != base_revision:
            raise SeatShiftError(
                ErrorCode.STALE_REVISION,
                409,
                "Event head revision has advanced.",
            )
        # Revision 0 is the draft, which was just read.
        base: EventDetailRecord | RevisionRecord | None = event_detail
        if base_revision > 0:
            base = self._repo.get_revision(owner_id, event_id, base_revision)
        if base is None:
            raise SeatShiftError(ErrorCode.NOT_FOUND, 404, "Base revision not found.")
        baseline, layout = base.snapshot, base.layout

        try:
            domain_changes = _changes_dto_to_domain(changes)
            post_change = apply_changes(baseline, domain_changes)
        except (DomainValidationError, ValueError) as exc:
            raise SeatShiftError(ErrorCode.INVALID_INPUT, 400, str(exc)) from exc
        # Who sits where may be wrong, since the solver is about to replace it.
        issues = validate_snapshot(replace(post_change, assignments=()))
        if issues:
            raise SeatShiftError(
                ErrorCode.INVALID_INPUT, 400, f"These guests cannot be seated yet: {issues[0]}"
            )

        input_hash = hashlib.sha256(
            canonical_json(
                {
                    "baseHash": state_hash(baseline),
                    "postHash": state_hash(post_change),
                    "layout": layout.to_canonical_dict() if layout else None,
                }
            ).encode("utf-8")
        ).hexdigest()
        expires_at = format_iso_utc(self._clock.now() + timedelta(seconds=self._ttl_seconds))

        with self._lock:
            if idempotency_key is not None:
                idem_lookup = self._idem.get((owner_id, event_id, idempotency_key))
                if idem_lookup is None and self._solve_store is not None:
                    idem_lookup = self._solve_store.get_idempotency(
                        owner_id, event_id, idempotency_key
                    )
                    if idem_lookup is not None:
                        self._idem[(owner_id, event_id, idempotency_key)] = idem_lookup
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

        try:
            self._quota.admit(owner_id, is_replay=False)
            started = time.monotonic()
            output = self._solver.solve_frontier(
                baseline=baseline,
                post_change=post_change,
                layout=layout,
                deadline_seconds=self._deadline_seconds,
            )
            elapsed_ms = min(30_000, int((time.monotonic() - started) * 1000))
            options_dto = [_candidate_to_dto(opt) for opt in output.options[:3]]
            pairs_dto = [
                DiscoveredPairDTO(movedCount=opt.movedCount, penalty=opt.penalty)
                for opt in options_dto[:4]
            ]
            result = SolveResultDTO(
                solveId=solve_id,
                baseRevision=base_revision,
                inputHash=input_hash,
                status=output.status,
                options=options_dto,
                runs=[_run_to_dto(run) for run in output.runs],
                conflict=_explain(post_change) if output.status == "INFEASIBLE" else None,
                postChangeFacts=SnapshotDTO.model_validate(post_change.to_canonical_dict()),
                elapsedMs=elapsed_ms,
                expiresAt=expires_at,
                solverVersion=output.solver_version[:80],
                discoveredPairs=pairs_dto,
                message=_MESSAGES[output.status],
            )
            with self._lock:
                self._solves[(owner_id, event_id, solve_id)] = result
                if idempotency_key is not None:
                    self._idem[(owner_id, event_id, idempotency_key)] = (solve_id, input_hash)
            if self._solve_store is not None:
                self._solve_store.put_solve(
                    owner_id,
                    event_id,
                    result,
                    int(self._clock.now().timestamp()) + self._ttl_seconds,
                )
                if idempotency_key is not None:
                    self._solve_store.put_idempotency(
                        owner_id, event_id, idempotency_key, solve_id, input_hash
                    )
            return result, 200
        finally:
            with self._lock:
                self._inflight.pop((owner_id, event_id), None)

    def get_solve(self, owner_id: str, event_id: str, solve_id: str) -> SolveResultDTO:
        with self._lock:
            result = self._solves.get((owner_id, event_id, solve_id))
        if result is None and self._solve_store is not None:
            result = self._solve_store.get_solve(owner_id, event_id, solve_id)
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
