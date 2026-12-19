# ADR-025: Bootstrap Alignment and Canonical Integration Decisions

- **Status:** Accepted
- **Date:** 2026-12-19
- **Owner:** Role B (Platform / Integration Lead)
- **Baseline Commit:** `5631757` (`main`, Role A PRs #1–#4 merged)

## Context

Three minor path and naming discrepancies exist across the SeatShift documentation set, and Role A's early engine scaffold (`5631757`) diverges from the canonical Stage 09 OpenAPI contract in `docs/general/contracts/openapi.yaml`. Resolving these decisions up front prevents path conflicts, broken tests, and uncoordinated edits across Roles A, B, and C.

## Decisions

1. **SAM Template Path Standard:**
   Standardize on `infra/sam/template.yaml` (matching `docs/SeatShift_TEAM_EXECUTION_MASTER.md` §11) rather than `infra/template.yaml` referenced in `docs/phases/PHASE_01.md`.
2. **Master Execution Document Name:**
   Canonical reference is `docs/SeatShift_TEAM_EXECUTION_MASTER.md` (superseding shorthand references to `docs/TEAM_EXECUTION_MASTER.md`).
3. **Root JS Workspace Convention:**
   Root `pnpm-workspace.yaml` includes `apps/*` and root `package.json` proxies frontend scripts (`dev`, `build`, `lint`, `typecheck`, `test`, `openapi:types`) to `@seatshift/web` once Role C lands `apps/web/package.json`.
4. **Canonical Stage 09 Domain Separation:**
   Role B adds canonical Stage 09 domain models (`schemaVersion=1`, `title`, `Table.label`, `Guest.alias`, `Snapshot.assignments`, `LOCK`, `HARD_SAME`, `HARD_DIFFERENT`, `PREFER_SAME`, `PREFER_DIFFERENT`, `weight` 1–10, and the 8 `Change` variants) in `services/api/src/seatshift/domain/canonical.py` and `domain/rules.py` without modifying Role A's existing `domain/models.py`, keeping all Role A unit tests green while Role A aligns `solver/` and `verification/` in a follow-up PR.
5. **AWS Region and Cost Ceiling:**
   All AWS CLI and SAM operations explicitly pass `--region ap-south-1` (`Mumbai`), overriding the local workstation default (`ap-northeast-1`). Total hackathon spend stays bounded by a `$12` ceiling alert, keeping P0 strictly serverless (Amplify + Cognito PKCE + HTTP API JWT + Lambda `x86_64` ECR container + DynamoDB `TransactWriteItems` + Private SSE-S3 presigned exports + CloudWatch + SAM). No Step Functions or SQS in P0.
6. **6-Seat Canonical Sample Fixture:**
   Shared cross-role fixture (`services/api/tests/fixtures/six_seat_sample.json`) uses the exact Appendix B / Master Doc specification: Tables `A` and `B` (capacity `3` each), seats `A1`–`A3` (`A1` accessible) and `B1`–`B3`, baseline guests `G1`–`G5` (`G1@A1`, `G2@A2`, `G3@A3`, `G4@B1`, `B2` empty, `G5@B3`), `LOCK(G2, A2)`, and `PREFER_SAME(G1, G2, weight=5)`. When `G6` arrives requiring accessible seating, Option A gives `(M=1, P=5)` and Option B gives `(M=2, P=0)`.

## Consequences

- Role A's existing PR #1–#4 unit tests remain intact until Role A aligns `solver/` and `verification/`.
- Role B can execute `B01`–`B06` immediately on branch `feat/role-b-tasks-1-5` without blocking on `apps/web/` or solver PR #5.
- All subsequent ADRs and infra configs reference `infra/sam/template.yaml` and `ap-south-1` consistently.
