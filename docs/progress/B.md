# Role B Progress Log — Platform & Integration Lead

**Scope:** `B01`–`B10` & `INT01`–`INT04`  
**Active Branch:** `feat/role-b-tasks-1-5` (based on `main` @ `5631757`)  
**Target Region:** `ap-south-1` (explicit override; workstation default is `ap-northeast-1`)  
**Cost Ceiling:** `$12` AWS budget cap

## Environment Pre-Flight (2026-12-19)

| Tool / Check | Status | Notes |
|---|---|---|
| `uv` | Installed (`0.11.2`) | Use `uv python install 3.12` (system `python` is `3.9.11`) |
| `node` / `pnpm` | Installed (`v22.16.0` / `12.4.1`) | Root workspace ready for Role C's `@seatshift/web` |
| `docker` | Installed (`29.5.3`) | Used for `linux/amd64` Lambda container in Task 8 |
| `aws-cli` | Installed (`2.34.63`) | Always pass `--region ap-south-1` |
| `sam` CLI | Pending install | Required before Task 10 (`infra/sam/template.yaml` deploy) |
| AWS STS & Budget | Pending verification | Verify caller identity & `$12` alert before provisioning |

## Task Checklist (Slice Batch 1: Tasks 1–5)

- [x] **Task 1:** Record ADR-025 Alignment Decisions (`docs/adr/ADR-025-bootstrap-alignment.md`, `docs/progress/B.md`, `docs/progress/INTEGRATION.md`)
- [x] **Task 2:** Pin Python 3.12 CI Gate (`.python-version`, `services/api/pyproject.toml`, `services/api/uv.lock`, `.github/workflows/ci.yml`)
- [x] **Task 3:** Configure Root JS Workspace Governance (`pnpm-workspace.yaml`, `package.json`, `.github/CODEOWNERS`, `.github/pull_request_template.md`, `CONTRIBUTING.md`)
- [x] **Task 4:** Implement FastAPI Settings Health Slice (`services/api/src/seatshift/api/{__init__,settings,errors,main}.py`, `tests/unit/test_health.py`)
- [x] **Task 5:** Implement Canonical Domain Validators (`services/api/src/seatshift/domain/{rules,canonical}.py`, `tests/fixtures/six_seat_sample.json`, `tests/unit/test_canonical.py`)

## Notes

- Role A's `services/api/src/seatshift/domain/models.py`, `solver/`, `verification/`, `intelligence/`, and `eval/` remain untouched in Tasks 1–5 to avoid merge conflicts and keep existing tests green.
- Canonical Stage 09 models live in `domain/canonical.py` and `domain/rules.py` for clean compatibility and adapter bridging in Task 14.
