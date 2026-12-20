"""Contract sync test asserting Pydantic DTOs match docs/general/contracts/openapi.yaml."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest
import yaml
from pydantic import ValidationError

from seatshift.api import schemas

REPO_ROOT = Path(__file__).resolve().parents[4]
OPENAPI_PATH = REPO_ROOT / "docs" / "general" / "contracts" / "openapi.yaml"
FIXTURE_PATH = Path(__file__).resolve().parents[1] / "fixtures" / "six_seat_sample.json"


def _load_openapi() -> dict[str, Any]:
    return yaml.safe_load(OPENAPI_PATH.read_text(encoding="utf-8"))  # type: ignore[no-any-return]


def test_openapi_has_all_14_canonical_operations() -> None:
    spec = _load_openapi()
    operation_ids = {
        op["operationId"]
        for path_item in spec["paths"].values()
        for op in path_item.values()
        if isinstance(op, dict) and "operationId" in op
    }
    expected = {
        "health",
        "listEvents",
        "createEvent",
        "getEvent",
        "updateDraft",
        "publish",
        "solve",
        "getSolve",
        "commit",
        "listRevisions",
        "getRevision",
        "exportRevision",
        "draftRules",
        "deleteEvent",
    }
    assert operation_ids == expected


def test_six_seat_sample_validates_and_rejects_extra_fields() -> None:
    raw = json.loads(FIXTURE_PATH.read_text(encoding="utf-8"))
    dto = schemas.SnapshotDTO.model_validate(raw)
    assert dto.schemaVersion == 1
    assert len(dto.tables) == 2

    raw_extra = dict(raw, unexpectedField="nope")
    with pytest.raises(ValidationError):
        schemas.SnapshotDTO.model_validate(raw_extra)


def test_dto_required_fields_match_openapi_components() -> None:
    spec = _load_openapi()
    components: dict[str, Any] = spec["components"]["schemas"]
    mapping = {
        "Guest": schemas.GuestDTO,
        "Table": schemas.TableDTO,
        "Seat": schemas.SeatDTO,
        "Assignment": schemas.AssignmentDTO,
        "Snapshot": schemas.SnapshotDTO,
        "EventInfo": schemas.EventInfoDTO,
        "Environment": schemas.EnvironmentDTO,
        "Placement": schemas.PlacementDTO,
        "Hall": schemas.HallDTO,
        "TableLayout": schemas.TableLayoutDTO,
        "SeatLayout": schemas.SeatLayoutDTO,
        "Structure": schemas.StructureDTO,
        "Service": schemas.ServiceDTO,
        "Zone": schemas.ZoneDTO,
        "VenueLayout": schemas.VenueLayoutDTO,
        "CreateEvent": schemas.CreateEventDTO,
        "UpdateDraft": schemas.UpdateDraftDTO,
        "Publish": schemas.PublishDTO,
        "SolveRequest": schemas.SolveRequestDTO,
        "CommitRequest": schemas.CommitRequestDTO,
        "EventSummary": schemas.EventSummaryDTO,
        "EventDetail": schemas.EventDetailDTO,
        "EventPage": schemas.EventPageDTO,
        "RevisionSummary": schemas.RevisionSummaryDTO,
        "RevisionPage": schemas.RevisionPageDTO,
        "RevisionDetail": schemas.RevisionDetailDTO,
        "Move": schemas.MoveDTO,
        "Violation": schemas.ViolationDTO,
        "UnmetWish": schemas.UnmetWishDTO,
        "SolverRun": schemas.SolverRunDTO,
        "Option": schemas.OptionDTO,
        "Conflict": schemas.ConflictDTO,
        "SolveResult": schemas.SolveResultDTO,
        "CommitResult": schemas.CommitResultDTO,
        "ExportResult": schemas.ExportResultDTO,
        "DraftRulesRequest": schemas.DraftRulesRequestDTO,
        "DraftRulesResult": schemas.DraftRulesResultDTO,
        "DeleteResult": schemas.DeleteResultDTO,
    }
    for name, model in mapping.items():
        schema_json = model.model_json_schema()
        expected_required = set(components[name].get("required", []))
        actual_required = set(schema_json.get("required", []))
        assert actual_required == expected_required, (
            f"{name}: {actual_required} != {expected_required}"
        )
        assert model.model_config.get("extra") == "forbid", f"{name} must forbid extra fields"
