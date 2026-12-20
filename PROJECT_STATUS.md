# SeatShift Project Status (`P0 local integration closeout`)

**Updated:** 2026-12-20  
**Target Stack:** AWS `ap-south-1` (`Mumbai`), serverless (`<= $12` budget ceiling), `AI_ENABLED=false` default.

## Completed P0 Role B Scope (`Tasks 1–24`)

| Group | Tasks | Status | Evidence |
|---|---|---|---|
| **0 · Bootstrap & Governance** | Tasks 1–3 | Complete | `ADR-025`, `.python-version` (`3.12`), `uv.lock`, `mypy` CI gate, `pnpm-workspace.yaml`, `CODEOWNERS`, `CONTRIBUTING.md` |
| **1 · Health & Contract Freeze** | Tasks 4–7 | Complete | `settings.py`, `errors.py`, `main.py` (`GET /health`), `domain/{rules,canonical,changes}.py`, `six_seat_sample.json`, `api/schemas.py`, `test_openapi_sync.py` |
| **2 · Container, Auth & SAM** | Tasks 8–10 | Code & Tests Complete (`sam deploy` blocked by missing CLI/STS) | `limits.py`, `lambda_handler.py`, `Dockerfile`, `auth.py`, `deps.py`, `infra/sam/template.yaml`, `test_sam_template.py` |
| **3 · Drafts & Publish** | Tasks 11–13 | Complete | `ports/`, `LocalStore`, `EventService`, `DynamoEventsAdapter`, `POST/GET /events`, `PUT /draft`, `POST /publish` |
| **4 · Solver Bridge & Quotas** | Tasks 14–16 | Complete | `SolverPort`, fail-closed `SolverBridge`, `QuotaService`, `DynamoQuotaAdapter`, `SolveService`, `DynamoSolveAdapter`, `POST /solve`, `GET /solves/{solveId}` |
| **5 · Commit, History, S3 & Delete** | Tasks 17–20 | Complete | `CommitService`, `DynamoCommitAdapter` (`[200, 409]` race proven), `RevisionService`, `DynamoRevisionsAdapter`, `ExportService` (formula-safe CSV + SSE-S3), `LifecycleService`, `DynamoLifecycleAdapter`, `DELETE /events/{id}` |
| **6 · Hardening, Latency & Release** | Tasks 21–24 | Code & Docs Complete (live AWS checks pending) | `SECURITY.md`, `test_aws_security.py`, `eval/cloud_latency.py`, `PRIOR_WORK_AND_AI_DISCLOSURE.md`, `infra/sam/TEARDOWN.md` |

## Pending External Blockers (Before Live Demo)

1. Install **AWS SAM CLI** and configure valid AWS credentials. Verified 20 December 2026: AWS CLI `2.36.25` is installed, but `sam` is unavailable and `aws sts get-caller-identity --region ap-south-1` returns `NoCredentials`.
2. Confirm `<= $12` AWS billing budget alert, then run `docker build` + `sam deploy` (`infra/sam/README.md`).
3. Execute live `eval/cloud_latency.py --api-url <ApiUrl>` and live DynamoDB/S3/CloudWatch smoke checks (`INT01`–`INT04`).
4. Optional **Task 25 (P1):** Bedrock Nova Lite `draftRules` (`AI_ENABLED=false` default) — deferred until P0 live demo passes.
5. Role A alignment is implemented in the production `solver/repair.py` path: `LOCK`, `table.capacity`, weighted `P`, and the bounded four-call CP-SAT frontier (`m`, `m+1`, `m+3`, `m+7`) are covered by unit/integration tests. The legacy `solver/cp_sat.py` and `solver/frontier.py` modules remain evaluation-only and are not used by `SolverBridge`.
6. Role C frontend implementation is present under `apps/web/`; GitHub CI now passes lint, typecheck, tests, and production build. Browser smoke coverage is implemented for 390px, 768px, and 1440px Chromium viewports; authenticated journeys still require real Clerk/Cognito credentials. Cloud integration evidence remains before calling the product release-ready.

## Current repository audit

The repository is at **P0 local integration closeout**: backend routes, local and DynamoDB/S3 adapters, solver bridge, generated API types, event workspace, hall editor, simulation, guest wishes, and CI configuration are present. Backend evidence is strong (`161` tests passed locally after the Role A frontier merge, with Ruff and strict mypy passing); GitHub CI also passed API, frontend lint/typecheck/tests/build, browser journeys, and axe accessibility checks.

The following are not proven by repository code alone: live Cognito/API Gateway/Lambda behavior, real AWS DynamoDB/S3 permissions, latency/cost at the advertised cap, authenticated browser journeys with real Clerk/Cognito credentials, signed-out playback, rollback, and final release evidence. Do not mark P0 release complete until `INT01`–`INT04` have real artifacts.
