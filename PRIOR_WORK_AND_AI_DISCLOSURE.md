# Prior Work, Third-Party Libraries & AI Disclosure

## Hackathon Scope & Authorship

SeatShift was built during **WinterHacks 2026** (Dec 17–20, 2026) under a 3-role team split (`Role A`: optimization/verification/evaluation; `Role B`: platform/API/persistence/infra/integration; `Role C`: frontend UX).

- Canonical specifications and design docs reside in `docs/general/`, `docs/phases/`, and `docs/SeatShift_TEAM_EXECUTION_MASTER.md`.
- Role A merged PRs #1–#4 (solver/verifier/eval scaffold and README).
- Role B delivered Tasks 1–24 via TDD RED → GREEN cycles and atomic commits across PRs #5–#9 (`ADR-025`, Python 3.12 + `mypy` CI gate, FastAPI + canonical OpenAPI DTOs, pure domain engine, Cognito RS256 JWT auth, Mangum Lambda container + payload limits, least-privilege SAM template, hexagonal ports + `LocalStore` + DynamoDB/S3 adapters, `SolverBridge` fail-closed verifier, atomic 3-bucket quotas, solve/polling/commit/revision/export/delete routes, security boundary tests, latency harness, and teardown runbook).

## Third-Party Open-Source Libraries (Backend)

- `ortools`, `fastapi`, `pydantic`, `pydantic-settings`, `boto3`, `pyjwt[crypto]`, `cryptography`, `mangum`, `uvicorn`, `pytest`, `hypothesis`, `ruff`, `mypy`, `httpx`, `pyyaml`.

## AI Usage Disclosure

- **Runtime Product AI:** Optional natural-language rule drafting (`POST /events/{eventId}/draft-rules`, `R22`) is **disabled by default (`AI_ENABLED=false`)** in `infra/sam/template.yaml` and `Settings`. Core seating repair, verification, persistence, commit, history, export, and deletion are **100% deterministic**.
- **Engineering Assistance:** AI coding assistance was used during development for planning, test authoring, implementation scaffolding, and documentation; all changes were verified with local `ruff`, `mypy`, and `pytest` runs.

## Honest Runtime Disclosure

- All local unit, property, contract, security-boundary, and fake-backed integration tests pass (`93` total tests after Tasks 21–22).
- Live AWS `sam deploy`, `docker build`, and live cloud latency/CloudWatch/Bedrock runs are **not claimed as executed** yet because the workstation lacks AWS SAM CLI and active AWS STS credentials (`InvalidClientTokenId` observed on `aws sts get-caller-identity --region ap-south-1`).
