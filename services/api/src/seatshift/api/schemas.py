"""Strict Pydantic v2 DTOs matching docs/general/contracts/openapi.yaml."""

from __future__ import annotations

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field

from seatshift.api.errors import Issue
from seatshift.domain.canonical import MAX_WISHES, Wish
from seatshift.domain.event_info import MAX_DESCRIPTION, MAX_EXPECTED_GUESTS, EventType
from seatshift.domain.layout import (
    MAX_HALL_HEIGHT,
    MAX_HALL_SIDE,
    MAX_SERVICE_CAPACITY,
    MAX_SERVICES,
    MAX_STRUCTURES,
    MAX_ZONES,
    MIN_HALL_HEIGHT,
    MIN_HALL_SIDE,
    MIN_SIZE,
    Access,
    Level,
    Noise,
    ServiceType,
    StageView,
    StructureType,
    TableCategory,
    TableShape,
    Temperature,
)
from seatshift.domain.rules import MAX_SEATS, MAX_TABLES

IdStr = Annotated[str, Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")]
Sha256Hex = Annotated[str, Field(min_length=64, max_length=64, pattern=r"^[a-f0-9]{64}$")]
DateTimeStr = Annotated[str, Field(min_length=1, max_length=64)]
LabelStr = Annotated[str, Field(min_length=1, max_length=80)]
DateStr = Annotated[str, Field(pattern=r"^\d{4}-\d{2}-\d{2}$")]
TimeStr = Annotated[str, Field(pattern=r"^\d{2}:\d{2}$")]
# Metres from the centre of the hall, or from the centre of a seat's table.
OffsetMetres = Annotated[float, Field(ge=-MAX_HALL_SIDE, le=MAX_HALL_SIDE)]
Degrees = Annotated[float, Field(ge=-360, le=360)]

# 500 broken preferences of weight 10, and 1,000 unmet wishes of weight 3.
MAX_PENALTY = 8000


class StrictModel(BaseModel):
    """Base DTO forbidding unknown properties."""

    model_config = ConfigDict(extra="forbid")


class GuestDTO(StrictModel):
    guestId: IdStr
    alias: str = Field(min_length=1, max_length=80)
    needsAccessible: bool
    wishes: list[Wish] = Field(default_factory=list, max_length=MAX_WISHES)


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
    tables: list[TableDTO] = Field(min_length=0, max_length=30)
    seats: list[SeatDTO] = Field(min_length=0, max_length=200)
    rules: list[RuleDTO] = Field(min_length=0, max_length=500)
    assignments: list[AssignmentDTO] = Field(min_length=0, max_length=200)


class EventInfoDTO(StrictModel):
    description: str = Field(max_length=MAX_DESCRIPTION)
    eventType: EventType
    eventDate: DateStr | None
    startTime: TimeStr | None
    endTime: TimeStr | None
    expectedGuests: int | None = Field(ge=1, le=MAX_EXPECTED_GUESTS)
    templateId: IdStr | None


class EnvironmentDTO(StrictModel):
    temperature: Temperature | None = None
    draught: Level | None = None
    noise: Noise | None = None
    stageView: StageView | None = None
    crowd: Level | None = None


class PlacementDTO(StrictModel):
    x: OffsetMetres
    y: float = Field(ge=0, le=MAX_HALL_HEIGHT)
    z: OffsetMetres
    rotationY: Degrees
    width: float = Field(ge=MIN_SIZE, le=MAX_HALL_SIDE)
    height: float = Field(ge=MIN_SIZE, le=MAX_HALL_HEIGHT)
    depth: float = Field(ge=MIN_SIZE, le=MAX_HALL_SIDE)


class HallDTO(StrictModel):
    name: LabelStr
    width: float = Field(ge=MIN_HALL_SIDE, le=MAX_HALL_SIDE)
    depth: float = Field(ge=MIN_HALL_SIDE, le=MAX_HALL_SIDE)
    height: float = Field(ge=MIN_HALL_HEIGHT, le=MAX_HALL_HEIGHT)
    environment: EnvironmentDTO


class TableLayoutDTO(StrictModel):
    tableId: IdStr
    shape: TableShape
    category: TableCategory
    placement: PlacementDTO
    environment: EnvironmentDTO


class SeatLayoutDTO(StrictModel):
    seatId: IdStr
    x: OffsetMetres
    z: OffsetMetres
    rotationY: Degrees
    environment: EnvironmentDTO


class StructureDTO(StrictModel):
    structureId: IdStr
    type: StructureType
    label: LabelStr
    placement: PlacementDTO


class ServiceDTO(StrictModel):
    serviceId: IdStr
    type: ServiceType
    label: LabelStr
    placement: PlacementDTO
    capacity: int | None = Field(ge=1, le=MAX_SERVICE_CAPACITY)
    open: bool
    accessible: bool
    access: Access


class ZoneDTO(StrictModel):
    zoneId: IdStr
    label: LabelStr
    placement: PlacementDTO
    access: Access
    environment: EnvironmentDTO


class VenueLayoutDTO(StrictModel):
    layoutVersion: Literal[1]
    hall: HallDTO
    tables: list[TableLayoutDTO] = Field(max_length=MAX_TABLES)
    seats: list[SeatLayoutDTO] = Field(max_length=MAX_SEATS)
    structures: list[StructureDTO] = Field(max_length=MAX_STRUCTURES)
    services: list[ServiceDTO] = Field(max_length=MAX_SERVICES)
    zones: list[ZoneDTO] = Field(max_length=MAX_ZONES)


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
    info: EventInfoDTO | None = None
    layout: VenueLayoutDTO | None = None


class UpdateDraftDTO(StrictModel):
    """Omitted info or layout keep their saved values."""

    expectedDraftVersion: int = Field(ge=0, le=1_000_000)
    snapshot: SnapshotDTO
    info: EventInfoDTO | None = None
    layout: VenueLayoutDTO | None = None


class PublishDTO(StrictModel):
    expectedDraftVersion: int = Field(ge=0, le=1_000_000)


class SolveRequestDTO(StrictModel):
    baseRevision: int = Field(ge=0, le=1_000_000)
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
    info: EventInfoDTO


class EventDetailDTO(StrictModel):
    event: EventSummaryDTO
    snapshot: SnapshotDTO
    snapshotHash: Sha256Hex
    layout: VenueLayoutDTO | None


class EventPageDTO(StrictModel):
    items: list[EventSummaryDTO] = Field(min_length=0, max_length=50)
    nextCursor: str | None = Field(max_length=1024)


class RevisionSummaryDTO(StrictModel):
    revision: int = Field(ge=1, le=1_000_000)
    parentRevision: int = Field(ge=0, le=1_000_000)
    createdAt: DateTimeStr
    snapshotHash: Sha256Hex
    movedCount: int = Field(ge=0, le=200)
    penalty: int = Field(ge=0, le=MAX_PENALTY)


class RevisionPageDTO(StrictModel):
    items: list[RevisionSummaryDTO] = Field(min_length=0, max_length=50)
    nextCursor: str | None = Field(max_length=1024)


class RevisionDetailDTO(StrictModel):
    revision: RevisionSummaryDTO
    snapshot: SnapshotDTO
    layout: VenueLayoutDTO | None


class MoveDTO(StrictModel):
    guestId: IdStr
    fromSeat: IdStr
    toSeat: IdStr


class ViolationDTO(StrictModel):
    ruleId: IdStr
    weight: int = Field(ge=1, le=10)


class UnmetWishDTO(StrictModel):
    guestId: IdStr
    wish: Wish


class DiscoveredPairDTO(StrictModel):
    movedCount: int = Field(ge=0, le=200)
    penalty: int = Field(ge=0, le=MAX_PENALTY)


class SolverRunDTO(StrictModel):
    objective: Literal["MOVES", "PENALTY_THEN_MOVES"]
    budget: int | None = Field(ge=0, le=200)
    status: Literal["OPTIMAL", "FEASIBLE", "INFEASIBLE", "UNKNOWN", "MODEL_INVALID", "NOT_RUN"]
    elapsedMs: int = Field(ge=0, le=30_000)
    objectiveValue: int | None = Field(ge=0, le=2_000_000)
    objectiveBound: float | None


class OptionDTO(StrictModel):
    candidateId: IdStr
    assignments: list[AssignmentDTO] = Field(min_length=0, max_length=200)
    movedCount: int = Field(ge=0, le=200)
    penalty: int = Field(ge=0, le=MAX_PENALTY)
    moves: list[MoveDTO] = Field(min_length=0, max_length=200)
    violations: list[ViolationDTO] = Field(min_length=0, max_length=500)
    unmetWishes: list[UnmetWishDTO] = Field(max_length=1000)
    solverStatus: Literal["OPTIMAL", "FEASIBLE"]
    verified: Literal[True]


class ConflictDTO(StrictModel):
    proof: Literal["DIRECT", "SOLVER_SUFFICIENT", "UNCONFIRMED"]
    issues: list[Issue] = Field(min_length=0, max_length=50)


class SolveResultDTO(StrictModel):
    solveId: IdStr
    baseRevision: int = Field(ge=0, le=1_000_000)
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
