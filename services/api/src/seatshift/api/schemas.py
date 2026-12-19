"""Strict Pydantic v2 DTOs matching docs/general/contracts/openapi.yaml."""

from __future__ import annotations

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

from seatshift.api.errors import Issue

IdStr = Annotated[str, Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")]
Sha256Hex = Annotated[str, Field(min_length=64, max_length=64, pattern=r"^[a-f0-9]{64}$")]
DateTimeStr = Annotated[str, Field(min_length=1, max_length=64)]


class StrictModel(BaseModel):
    """Base DTO forbidding unknown properties."""

    model_config = ConfigDict(extra="forbid")


class GuestDTO(StrictModel):
    guestId: IdStr
    alias: str = Field(min_length=1, max_length=80)
    needsAccessible: bool


class TableDTO(StrictModel):
    tableId: IdStr
    label: str = Field(min_length=1, max_length=80)
    capacity: int = Field(ge=1, le=200)


class SeatDTO(StrictModel):
    seatId: IdStr
    tableId: IdStr
    accessible: bool
    usable: bool


class AssignmentDTO(StrictModel):
    guestId: IdStr
    seatId: IdStr


class LockDTO(StrictModel):
    ruleId: IdStr
    type: Literal["LOCK"]
    guestId: IdStr
    seatId: IdStr


class HardPairDTO(StrictModel):
    ruleId: IdStr
    type: Literal["HARD_SAME", "HARD_DIFFERENT"]
    guestA: IdStr
    guestB: IdStr


class SoftPairDTO(StrictModel):
    ruleId: IdStr
    type: Literal["PREFER_SAME", "PREFER_DIFFERENT"]
    guestA: IdStr
    guestB: IdStr
    weight: int = Field(ge=1, le=10)


RuleDTO = LockDTO | HardPairDTO | SoftPairDTO


class SnapshotDTO(StrictModel):
    schemaVersion: Literal[1]
    title: str = Field(min_length=1, max_length=120)
    guests: list[GuestDTO] = Field(min_length=0, max_length=200)
    tables: list[TableDTO] = Field(min_length=1, max_length=30)
    seats: list[SeatDTO] = Field(min_length=1, max_length=200)
    rules: list[RuleDTO] = Field(min_length=0, max_length=500)
    assignments: list[AssignmentDTO] = Field(min_length=0, max_length=200)


class ChangeArrivalDTO(StrictModel):
    type: Literal["ARRIVAL"]
    guest: GuestDTO


class ChangeCancelDTO(StrictModel):
    type: Literal["CANCEL"]
    guestId: IdStr


class ChangeBlockSeatDTO(StrictModel):
    type: Literal["BLOCK_SEAT"]
    seatId: IdStr


class ChangeUnblockSeatDTO(StrictModel):
    type: Literal["UNBLOCK_SEAT"]
    seatId: IdStr


class ChangeSetAccessibleDTO(StrictModel):
    type: Literal["SET_ACCESSIBLE"]
    guestId: IdStr
    needsAccessible: bool


class ChangeSetSeatAccessibleDTO(StrictModel):
    type: Literal["SET_SEAT_ACCESSIBLE"]
    seatId: IdStr
    accessible: bool


class ChangeAddRuleDTO(StrictModel):
    type: Literal["ADD_RULE"]
    rule: RuleDTO


class ChangeRemoveRuleDTO(StrictModel):
    type: Literal["REMOVE_RULE"]
    ruleId: IdStr


ChangeDTO = (
    ChangeArrivalDTO
    | ChangeCancelDTO
    | ChangeBlockSeatDTO
    | ChangeUnblockSeatDTO
    | ChangeSetAccessibleDTO
    | ChangeSetSeatAccessibleDTO
    | ChangeAddRuleDTO
    | ChangeRemoveRuleDTO
)


class CreateEventDTO(StrictModel):
    snapshot: SnapshotDTO


class UpdateDraftDTO(StrictModel):
    expectedDraftVersion: int = Field(ge=0, le=1_000_000)
    snapshot: SnapshotDTO


class PublishDTO(StrictModel):
    expectedDraftVersion: int = Field(ge=0, le=1_000_000)


class SolveRequestDTO(StrictModel):
    baseRevision: int = Field(ge=1, le=1_000_000)
    changes: list[ChangeDTO] = Field(min_length=0, max_length=50)


class CommitRequestDTO(StrictModel):
    solveId: IdStr
    candidateId: IdStr
    expectedRevision: int = Field(ge=1, le=1_000_000)


class EventSummaryDTO(StrictModel):
    eventId: IdStr
    title: str = Field(max_length=120)
    status: Literal["DRAFT", "PUBLISHED", "DELETING"]
    headRevision: int = Field(ge=0, le=1_000_000)
    draftVersion: int = Field(ge=0, le=1_000_000)
    updatedAt: DateTimeStr


class EventDetailDTO(StrictModel):
    event: EventSummaryDTO
    snapshot: SnapshotDTO
    snapshotHash: Sha256Hex


class EventPageDTO(StrictModel):
    items: list[EventSummaryDTO] = Field(min_length=0, max_length=50)
    nextCursor: str | None = Field(max_length=1024)


class RevisionSummaryDTO(StrictModel):
    revision: int = Field(ge=1, le=1_000_000)
    parentRevision: int = Field(ge=0, le=1_000_000)
    createdAt: DateTimeStr
    snapshotHash: Sha256Hex
    movedCount: int = Field(ge=0, le=200)
    penalty: int = Field(ge=0, le=5000)


class RevisionPageDTO(StrictModel):
    items: list[RevisionSummaryDTO] = Field(min_length=0, max_length=50)
    nextCursor: str | None = Field(max_length=1024)


class RevisionDetailDTO(StrictModel):
    revision: RevisionSummaryDTO
    snapshot: SnapshotDTO


class MoveDTO(StrictModel):
    guestId: IdStr
    fromSeat: IdStr
    toSeat: IdStr


class ViolationDTO(StrictModel):
    ruleId: IdStr
    weight: int = Field(ge=1, le=10)


class DiscoveredPairDTO(StrictModel):
    movedCount: int = Field(ge=0, le=200)
    penalty: int = Field(ge=0, le=5000)


class SolverRunDTO(StrictModel):
    objective: Literal["MOVES", "PENALTY_THEN_MOVES"]
    budget: int | None = Field(ge=0, le=200)
    status: Literal["OPTIMAL", "FEASIBLE", "INFEASIBLE", "UNKNOWN", "MODEL_INVALID", "NOT_RUN"]
    elapsedMs: int = Field(ge=0, le=30_000)
    objectiveValue: int | None = Field(ge=0, le=1_010_000)
    objectiveBound: float | None


class OptionDTO(StrictModel):
    candidateId: IdStr
    assignments: list[AssignmentDTO] = Field(min_length=0, max_length=200)
    movedCount: int = Field(ge=0, le=200)
    penalty: int = Field(ge=0, le=5000)
    moves: list[MoveDTO] = Field(min_length=0, max_length=200)
    violations: list[ViolationDTO] = Field(min_length=0, max_length=500)
    solverStatus: Literal["OPTIMAL", "FEASIBLE"]
    verified: Literal[True]


class ConflictDTO(StrictModel):
    proof: Literal["DIRECT", "SOLVER_SUFFICIENT", "UNCONFIRMED"]
    issues: list[Issue] = Field(min_length=0, max_length=50)


class SolveResultDTO(StrictModel):
    solveId: IdStr
    baseRevision: int = Field(ge=1, le=1_000_000)
    inputHash: Sha256Hex
    status: Literal["RUNNING", "VERIFIED_OPTIONS", "PARTIAL", "INFEASIBLE", "UNKNOWN", "FAILED"]
    options: list[OptionDTO] = Field(min_length=0, max_length=3)
    runs: list[SolverRunDTO] = Field(min_length=0, max_length=4)
    conflict: ConflictDTO | None
    postChangeFacts: SnapshotDTO | None
    elapsedMs: int = Field(ge=0, le=30_000)
    expiresAt: DateTimeStr
    solverVersion: str = Field(max_length=80)
    discoveredPairs: list[DiscoveredPairDTO] = Field(min_length=0, max_length=4)
    message: str = Field(max_length=500)


class CommitResultDTO(StrictModel):
    eventId: IdStr
    revision: RevisionSummaryDTO
    candidateId: IdStr
    replayed: bool


class ExportResultDTO(StrictModel):
    revision: int = Field(ge=1, le=1_000_000)
    format: Literal["csv", "json"]
    sha256: Sha256Hex
    downloadUrl: str = Field(max_length=4096)
    expiresAt: DateTimeStr


class DraftRulesRequestDTO(StrictModel):
    baseRevision: int = Field(ge=0, le=1_000_000)
    text: str = Field(min_length=1, max_length=2048)
    guestIds: list[IdStr] = Field(min_length=0, max_length=200)


class DraftRulesResultDTO(StrictModel):
    status: Literal["PROPOSED", "CLARIFY", "UNSUPPORTED"]
    rules: list[RuleDTO] = Field(min_length=0, max_length=20)
    questions: list[str] = Field(min_length=0, max_length=10)


class DeleteResultDTO(StrictModel):
    eventId: IdStr
    status: Literal["DELETING", "DELETED"]
