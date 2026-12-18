# SeatShift — Three-member master implementation and coordination handbook

**Version:** 1.0 | **Audience:** all three engineers and their Codex agents | **Status:** proposed execution plan, not implementation evidence.

This single handbook replaces manual GitHub issue assignment. Work packages below are internal IDs, not GitHub issues. Keep the existing enterprise documentation in the repository; this handbook orchestrates it rather than replacing the canonical schemas. Each engineer receives the same file and selects their role. No need to create 34 issues. Pull requests and a shared progress file are sufficient.

## 1. Start here

1. Confirm the official hacking window and deadline before creating competition implementation code. Use relative Day 1–4 below; dates and team availability are not verified.
2. One member creates the shared repository, invites the other two with write access, and copies the existing `general/` and `phases/` directories into `docs/general/` and `docs/phases/`. Keep source archives outside runtime code. Place this handbook at `docs/TEAM_EXECUTION_MASTER.md`.
3. Agree on role-to-GitHub-user mapping, AWS account/region, budget, and development availability. Do not share credentials. Each person uses their own account and scoped access.
4. Read architecture freeze, general 01–07, canonical OpenAPI and schemas, requirements/test matrices, UX specs and plates, then relevant phases. If conflicts arise, canonical Stage 09 contracts and Stage 10 UX govern; resolve any necessary change through a reviewed ADR. Historical brainstorming is not a build requirement.
5. Backend owner initializes the root repository and shared Python manifest; frontend owner initializes the JS workspace; AI owner proposes Python dependency changes to backend owner. Merge the bootstrap before concurrent implementation. All three agree on typed interfaces and sample fixture immediately.
6. Work in parallel using the packages below. A dependency on a contract permits implementation against a fixture; a dependency on actual integration must be met before declaring Done.

## 2. Ownership and capacity

| Role | Primary ownership | Reviewer |
|---|---|---|
| A — Optimization | solver, verification, intelligence, evaluation | B; C reviews display semantics |
| B — Platform / integration lead | domain, application, API, adapters, AWS, Python lockfile, shared contracts | A; C reviews API changes |
| C — Product experience | web, JS lockfile, UX, client CSV parser, browser tests | B; A reviews metrics |

Fill in names: A = ___; B = ___; C = ___. No assumed usernames. B is integration coordinator, not sole approver. All own final acceptance. Do not edit another domain without coordination. Shared contract changes need both other members' agreement. Effort estimates below are optimistic and exclude review, integration and contingency; reserve at least 20% of actual available time. If schedule slips, defer R22–R24 first, simplify decorative UX, and negotiate any P0 scope change explicitly rather than silently dropping it. No claim that all work fits four days.

## 3. Delivery checkpoints

| Checkpoint | A | B | C | Exit gate |
|---|---|---|---|---|
| First 60–90 min | typed solver interface, fixture | bootstrap, contract freeze, AWS access | workspace setup, fixture consumer | shared schema and reproducible setup |
| Day 1 | minimal constraints, verifier, solver | protected Lambda path | minimal result screen | actual browser → API Gateway → Lambda → CP-SAT → verifier → browser |
| Day 2 | full rules, frontier, evidence | auth, persistence, publish, solve, commit | dashboard, import, seating, repair comparison | real publish → solve → compare → commit |
| Day 3 | oracle, benchmark, conflict tests | history, export, deletion, security | conflict recovery, exports, E2E | full P0 workflow and adversarial tests |
| Day 4 | results and algorithm evidence | release, AWS smoke and rollback | polish, demo, screenshots | P0 acceptance, tagged release and compliant submission |

A partial vertical slice does not close a full package until its acceptance checks pass. Begin tests on Day 1. Sync every 3–4 hours; integrate at least daily. If AWS access fails, continue local development explicitly labelled local, but R15 remains blocked until real cloud proof. Never expose an unauthenticated writable demo endpoint.

## 4. Architecture and repository rules

React/Vite, Node 22, TypeScript strict, pnpm, Tailwind/shadcn, TanStack Query, RHF/Zod, native SVG; Python 3.12, uv, FastAPI/Pydantic v2, OR-Tools, Mangum, boto3; Lambda x86 container, API Gateway, DynamoDB, private S3, Cognito PKCE, ECR, SAM, CloudWatch, Amplify. Bedrock/Strands and DuckDB optional. No Alembic because no SQL database; no SSR requirement or microservice proliferation. Pin compatible versions after actual runtime checks. Follow `docs/general/07_STACK_AND_REPOSITORY.md`.

```text
seatshift/
  apps/web/src/app/{router,auth,providers}/
  apps/web/src/features/{events,import,editor,repair,revisions}/
  apps/web/src/shared/{ui,tokens}/
  apps/web/src/lib/api/{client,generated}/
  apps/web/tests/e2e/
  services/api/src/seatshift/{domain,solver,verification,application,ports,adapters,api}/
  services/api/tests/{unit,property,contract,integration}/
  services/api/{pyproject.toml,uv.lock}
  infra/
  eval/{fixtures,baselines,results}/
  docs/{general,phases,adr,evidence,progress}/
  .github/{workflows,CODEOWNERS,pull_request_template.md}
  pnpm-workspace.yaml
  pnpm-lock.yaml
  package.json
  README.md
  CONTRIBUTING.md
  .env.example
```

Keep canonical OpenAPI in `docs/general/contracts/openapi.yaml`; generate TS types from it, do not maintain a second handwritten contract. Python application depends on domain and ports; adapters implement ports; verifier must not import solver. Frontend is not authority for scores or permissions. All paths in work packages are proposed under these boundaries; prefer existing canonical module names over duplicate modules.

## 5. Canonical contract quick reference

| Method | Path | Operation | Request | Response |
|---|---|---|---|---|
| GET | /health | health | — | Health |
| GET | /events | listEvents | — | EventPage |
| POST | /events | createEvent | CreateEvent | EventDetail |
| GET | /events/{eventId} | getEvent | — | EventDetail |
| PUT | /events/{eventId}/draft | updateDraft | UpdateDraft | EventDetail |
| POST | /events/{eventId}/publish | publish | Publish | EventDetail |
| POST | /events/{eventId}/solve | solve | SolveRequest | SolveResult |
| GET | /events/{eventId}/solves/{solveId} | getSolve | — | SolveResult |
| POST | /events/{eventId}/commit | commit | CommitRequest | CommitResult |
| GET | /events/{eventId}/revisions | listRevisions | — | RevisionPage |
| GET | /events/{eventId}/revisions/{revision} | getRevision | — | RevisionDetail |
| GET | /events/{eventId}/revisions/{revision}/export | exportRevision | — | ExportResult |
| POST | /events/{eventId}/draft-rules | draftRules | DraftRulesRequest | DraftRulesResult |
| DELETE | /events/{eventId} | deleteEvent | — | DeleteResult |


| ID | Priority | Requirement | Acceptance | Judging |
|---|---|---|---|---|
| R01 | P0 | Sign in with controlled Cognito account; reject invalid session | Given invalid issuer, expiry, scope or token_use, protected calls fail; valid owner opens own events | J3,J4 |
| R02 | P0 | Isolate owner data | Owner B gets 404 for all owner A event/revision/solve/export IDs; no mutation | J4 |
| R03 | P0 | Create/list owned events from typed snapshot or CSV | Valid CSV/sample creates one draft; bad rows show row numbers and no partial write; repeat key creates one event | J3,J4 |
| R04 | P0 | Edit draft and publish validated baseline | Stale draft version returns 409; incomplete/invalid assignment cannot publish; valid baseline is revision 1 | J3,J4 |
| R05 | P0 | Edit supported seats, locks and rules | Duplicate IDs, self pairs, unknown IDs, unsupported constraints rejected; explicit lock retained | J1,J3,J4 |
| R06 | P0 | Preview typed changes before solve | Arrival/cancel/blocked seat/accessibility and explicit rule edits change working copy only; baseline hash unchanged | J1,J3 |
| R07 | P0 | Generate bounded repair alternatives | Tiny example returns verified options (1,5) and (2,0) if both solved; no invented option on deadline | J1,J4,J5 |
| R08 | P0 | Independently verify every returned and committed option | Injected wrong score, duplicate seat, broken lock or inaccessible seat fails closed; zero invalid returned | J1,J4 |
| R09 | P0 | Distinguish solver statuses and conflicts | Locked A1 conflict proven; forced timeout UNKNOWN; model invalid is failure; no commit on any non-option | J1,J3,J4 |
| R10 | P0 | Show actual differences and preference penalties | Every move maps from original seat to new seat; new/canceled guests separate; costs match independent verifier | J1,J3,J5 |
| R11 | P0 | Commit chosen option atomically | Two concurrent commits on same head: one advances revision; loser 409; retry original key returns same revision | J2,J4 |
| R12 | P0 | Read immutable history and export | History preserves prior revision; CSV/JSON reflect requested revision; owner-only five-minute URL, safe cell encoding | J2,J3,J4 |
| R13 | P0 | Control compute spend and retries | Duplicate solve key does not run again; cap 30/hour,100/day,500 event-wide; exhausted returns 429 | J2,J4 |
| R14 | P0 | Handle lifecycle and deletion | Tombstoned event cannot solve/commit/export; resume bounded cleanup; no claim immediate backup erasure | J4 |
| R15 | P0 | Deploy real protected AWS path | Browser solves on actual Lambda, reads DynamoDB persisted revision and downloads private S3 export | J2,J4,J5 |
| R16 | P0 | Bound inputs and solver latency | 200 guest/seat,30 tables,500 rules,50 changes,200KiB request,400KiB response; target p95≤25s at measured cap | J4 |
| R17 | P0 | Provide accessible responsive experience | Keyboard-only core journey at 390/768/1440 widths; focus, live status, reduced motion; no horizontal page overflow | J3,J5 |
| R18 | P0 | Record reproducible evaluation | 50 synthetic scenarios (35 dev/15 held-out), B0–B3 equal 16s budgets; tiny exact oracle; raw results tied to commit | J1,J4,J5 |
| R19 | P0 | Keep sensitive data and secrets out of system | Synthetic aliases only, no tokens/PII in logs, no public bucket, no browser AWS secret, dependency scan | J2,J4 |
| R20 | P0 | Recover safely from cloud/API failures | Timeout shows uncertain state; poll/retry same key; failed save preserves baseline; no fabricated result | J3,J4 |
| R21 | P0 | Produce evidence and compliant submission | Public repo + under-180s video + writeup; actual traces/tests/metrics; chronological work and disclosures | J1,J2,J3,J4,J5 |
| R22 | P1 | Draft constraints from natural language | Synthetic sentence only; model output schema validated; ambiguous aliases ask; no automatic mutation; feature disabled fallback | J1,J3 |
| R23 | P1 | Restore selected historical plan as a new revision | Revalidate against current venue and active guest facts; never overwrite old revision; explicit review | J3,J4 |
| R24 | P1 | Benchmark analytics and richer experience | DuckDB optional offline summary agrees with raw metrics; motion respects reduced motion; no inactive controls | J3,J5 |


Important corrections to earlier issue plan: CSV is parsed locally into typed JSON (no raw upload endpoint); disruption preview is local/advisory and solve validates server-side (no invented preview endpoint). Restore is deferred without reviewed API amendment. R22 optional only. Exact limits: 200 guests/seats, 30 tables, 500 rules, 50 changes, 200 KiB request, 400 KiB response; 16s solver, 25s Lambda, 30s gateway; quota 30/hour, 100/day, 500/event. Use measured lower supported cap if necessary. All mutations use UUID Idempotency-Key; solve ID equals key. Export URLs five minutes. Use synthetic aliases only.

## 6. Work packages — role A

### A01 — Optimization foundation

**Priority:** P0 | **Phase:** 00 | **Requirements:** R08,R16 | **Dependencies:** B01 bootstrap | **Estimate:** 2h

**Files / boundaries:** `solver/, verification/, tests/unit/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Coordinate or-tools dependency in shared uv manifest.
- [ ] Define typed solver/verifier interfaces.
- [ ] Smoke-test native solver in local and lambda-compatible linux x86 environment.
- [ ] Configure deterministic seed and worker settings.

**Acceptance:**
- [ ] Locked install works.
- [ ] Tiny CP-SAT problem solves.
- [ ] Core imports no HTTP or AWS.
- [ ] Runtime versions recorded.

**Branch:** `feat/a01-optimization-foundation`. Use scoped Conventional Commits and PR referencing `A01` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### A02 — Constraint model

**Priority:** P0 | **Phase:** 01–02 | **Requirements:** R05,R07,R08 | **Dependencies:** A01,B02 | **Estimate:** 4h

**Files / boundaries:** `solver/cp_sat.py, domain/rules.py (coordinate B), tests/unit/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Build allowed guest-seat binary variables and table indicators.
- [ ] Exact guest coverage, unique usable seats, capacity, accessibility, locks, hard same/different-table.
- [ ] Reify soft preferences both directions.
- [ ] Minimize surviving guest exact-seat moves.
- [ ] Reject invalid references and unsupported rules.

**Acceptance:**
- [ ] Positive/negative tests per rule.
- [ ] Empty case.
- [ ] Conflicting locks.
- [ ] Arrival/cancel excluded from M.
- [ ] Same-table seat move counted.
- [ ] No silent hard relaxation.

**Branch:** `feat/a02-constraint-model`. Use scoped Conventional Commits and PR referencing `A02` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### A03 — Independent verifier

**Priority:** P0 | **Phase:** 01 | **Requirements:** R08,R10 | **Dependencies:** A01,B02 | **Estimate:** 3h

**Files / boundaries:** `verification/checker.py, tests/property/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Check plain assignments independently: coverage, unknown ids, uniqueness, usability, accessibility, locks, capacity and hard pairs.
- [ ] Recompute m/p, diff and candidate hash.
- [ ] Reject score mismatch.
- [ ] Structured violations.

**Acceptance:**
- [ ] No solver imports.
- [ ] Corrupted candidates rejected.
- [ ] Deterministic ordering.
- [ ] Valid empty assignment accepted.
- [ ] Mismatch fails closed.

**Branch:** `feat/a03-independent-verifier`. Use scoped Conventional Commits and PR referencing `A03` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### A04 — Minimum movement solver

**Priority:** P0 | **Phase:** 01 | **Requirements:** R07–R09,R16 | **Dependencies:** A02,A03 | **Estimate:** 4h

**Files / boundaries:** `solver/cp_sat.py, solver/deadline.py` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Use immutable base and working facts.
- [ ] Valid hints.
- [ ] Anchor minimize m.
- [ ] Monotonic deadline.
- [ ] Distinguish optimal/feasible/infeasible/unknown/model_invalid.
- [ ] Verify before exposing candidate.
- [ ] Record actual status and bounds.

**Acceptance:**
- [ ] Reference six-seat scenario works.
- [ ] Timeout not infeasible.
- [ ] Feasible not optimal.
- [ ] No unverified option.
- [ ] Typed integration with B03.

**Branch:** `feat/a04-minimum-movement-solver`. Use scoped Conventional Commits and PR referencing `A04` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### A05 — Bounded repair frontier

**Priority:** P0 | **Phase:** 04 | **Requirements:** R07,R08,R16 | **Dependencies:** A04 | **Estimate:** 5h

**Files / boundaries:** `solver/frontier.py, solver/deadline.py` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Anchor <=4s.
- [ ] Total <=16s, at most four calls.
- [ ] Preference budgets m,m+1,m+7 with m+3 fallback, capped and deduplicated.
- [ ] Optimize p then m.
- [ ] Dedup assignments/pairs, filter dominated.
- [ ] Select up to three options and retain discovered pairs.
- [ ] Preserve truthful partial results.

**Acceptance:**
- [ ] Reference (1,5),(2,0) when both found.
- [ ] No dominated displayed pairs.
- [ ] No exhaustive claim.
- [ ] Unknown later run retains verified anchor as PARTIAL.
- [ ] Verifier mismatch fails whole response.

**Branch:** `feat/a05-bounded-repair-frontier`. Use scoped Conventional Commits and PR referencing `A05` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### A06 — Conflict explanations

**Priority:** P0 | **Phase:** 04 | **Requirements:** R09 | **Dependencies:** A02,A04 | **Estimate:** 3h

**Files / boundaries:** `solver/cp_sat.py, verification/explanation.py` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Sound direct proofs for capacity, accessibility, lock contradictions and hard pairs.
- [ ] Use assumption literals if feasible.
- [ ] Map rule ids.
- [ ] Distinguish sufficient from minimal and unconfirmed.
- [ ] Suggest only explicit user corrections.

**Acceptance:**
- [ ] Locked A1 conflict explained.
- [ ] Timeout no false proof.
- [ ] Model invalid internal failure.
- [ ] No automatic relaxation.

**Branch:** `feat/a06-conflict-explanations`. Use scoped Conventional Commits and PR referencing `A06` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### A07 — Repair evidence

**Priority:** P0 | **Phase:** 04–05 | **Requirements:** R10,R12 | **Dependencies:** A03,A05 | **Estimate:** 2h

**Files / boundaries:** `verification/explanation.py, verification/checker.py` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Produce old/new seat diff, affected tables, arrivals/cancellations separately, violated/satisfied preferences and weights, actual proof/run metadata.
- [ ] Deterministic explanation templates.

**Acceptance:**
- [ ] All costs match verifier.
- [ ] No unsupported causal necessity.
- [ ] Stable ordering.
- [ ] C can render authoritative evidence.

**Branch:** `feat/a07-repair-evidence`. Use scoped Conventional Commits and PR referencing `A07` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### A08 — Synthetic benchmark and oracle

**Priority:** P0 | **Phase:** 07 | **Requirements:** R18,R19 | **Dependencies:** A02,A03 | **Estimate:** 4h

**Files / boundaries:** `eval/fixtures/, eval/generators/, eval/oracles/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Generate seeded valid baseline events and disruption families including infeasible, unknown, locks and preference tradeoffs.
- [ ] 35 dev/15 held-out.
- [ ] Freeze seeds and manifest.
- [ ] Exhaustive tiny assignment oracle.

**Acceptance:**
- [ ] Same seeds reproduce.
- [ ] All baseline fixtures validated.
- [ ] No real guest data.
- [ ] Held-out not tuned on.
- [ ] Oracle independent.

**Branch:** `feat/a08-synthetic-benchmark-and-oracle`. Use scoped Conventional Commits and PR referencing `A08` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### A09 — Evaluation and baselines

**Priority:** P0 | **Phase:** 07 | **Requirements:** R18,R21 | **Dependencies:** A05,A08 | **Estimate:** 5h

**Files / boundaries:** `eval/baselines/, eval/results/, docs/evidence/evaluation.md` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Implement b0 greedy, b1 full cp-sat preference, b2 weighted, b3 epsilon frontier.
- [ ] Same 16s budget, hardware, seed and verifier.
- [ ] Record coverage, m/p, violations, latency, unknowns, distinct pairs.
- [ ] Compare oracle.
- [ ] Optional duckdb offline.

**Acceptance:**
- [ ] Raw results tied to commit/config.
- [ ] Failures in denominator.
- [ ] No fake novelty vs B3.
- [ ] Report actual supported cap and limitations.
- [ ] No invented metrics.

**Branch:** `feat/a09-evaluation-and-baselines`. Use scoped Conventional Commits and PR referencing `A09` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### A10 — Optional natural-language drafting

**Priority:** P1 | **Phase:** 08 | **Requirements:** R22 | **Dependencies:** P0 complete; AWS model access | **Estimate:** 4h

**Files / boundaries:** `intelligence/, adapters/bedrock.py (coordinate B)` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Bedrock/strands adapter, schema-valid proposals, alias resolution, ambiguity questions, read-only tools, human confirmation, timeout/token limits and injection tests.
- [ ] Coordinate b and c for optional route/ui.

**Acceptance:**
- [ ] Actual model call verified if enabled.
- [ ] No plan mutation.
- [ ] Typed editor works without model.
- [ ] Synthetic inputs only.
- [ ] Otherwise defer and disable.

**Branch:** `feat/a10-optional-natural-language-drafting`. Use scoped Conventional Commits and PR referencing `A10` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

## 7. Work packages — role B

### B01 — Repository and CI foundation

**Priority:** P0 | **Phase:** 00 | **Requirements:** R19,R21 | **Dependencies:** None | **Estimate:** 3h

**Files / boundaries:** `.github/, services/api/pyproject.toml, api/main.py, README.md` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Initialize shared tree, uv, health route, settings, lint/types/tests, ci, codeowners, pr template, env example.
- [ ] Coordinate pnpm root with c.

**Acceptance:**
- [ ] Fresh clone works.
- [ ] Health succeeds.
- [ ] No secrets.
- [ ] CI runs.
- [ ] Manifests and ownership agreed.

**Branch:** `feat/b01-repository-and-ci-foundation`. Use scoped Conventional Commits and PR referencing `B01` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### B02 — Freeze shared contracts

**Priority:** P0 | **Phase:** 00–01 | **Requirements:** R03–R11,R16 | **Dependencies:** B01 minimal bootstrap | **Estimate:** 4h

**Files / boundaries:** `domain/, api/schemas.py, docs/general/contracts/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Review canonical schemas.
- [ ] Strict pydantic, ids, nfc, canonical hash, ordered changes, typed errors, sample fixture, solver interface.
- [ ] Generate ts types with c.
- [ ] No new routes.

**Acceptance:**
- [ ] All three approve fixture and contracts.
- [ ] Malformed payload rejected.
- [ ] Schema drift test.
- [ ] Changes through ADR.

**Branch:** `feat/b02-freeze-shared-contracts`. Use scoped Conventional Commits and PR referencing `B02` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### B03 — Protected AWS vertical slice

**Priority:** P0 | **Phase:** 01 | **Requirements:** R15,R16,R19 | **Dependencies:** B01,B02; A04 for integration | **Estimate:** 5h

**Files / boundaries:** `infra/, services/api/Dockerfile, api/main.py` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Check aws account/region/budget.
- [ ] Sam, ecr, x86 lambda, mangum, api gateway, scoped iam, cognito protection from first deployment, exact cors, cloudwatch.
- [ ] Wire real solver.
- [ ] Deploy frontend or controlled browser client.

**Acceptance:**
- [ ] Actual AWS request ID, image digest, browser result.
- [ ] No unauthenticated writable endpoint.
- [ ] Native OR-Tools smoke.
- [ ] 25s Lambda/30s gateway.

**Branch:** `feat/b03-protected-aws-vertical-slice`. Use scoped Conventional Commits and PR referencing `B03` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### B04 — Authentication and ownership

**Priority:** P0 | **Phase:** 03 | **Requirements:** R01,R02,R19 | **Dependencies:** B01; coordinate B03 | **Estimate:** 3h

**Files / boundaries:** `api/auth.py, infra/, tests/integration/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Cognito pkce, jwt issuer/audience or client_id as appropriate, expiry, token_use, scope.
- [ ] Owner from verified sub.
- [ ] All resource lookups scoped.
- [ ] Controlled demo accounts.

**Acceptance:**
- [ ] Invalid token rejected.
- [ ] Cross-owner event/solve/revision/export returns 404.
- [ ] No client owner trusted.
- [ ] Real login.

**Branch:** `feat/b04-authentication-and-ownership`. Use scoped Conventional Commits and PR referencing `B04` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### B05 — Persistence and event lifecycle

**Priority:** P0 | **Phase:** 03 | **Requirements:** R02–R04,R13,R14 | **Dependencies:** B02,B04 | **Estimate:** 4h

**Files / boundaries:** `ports/repository.py, adapters/dynamodb.py, adapters/local.py, application/events.py` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Implement canonical key schema, event head/draft/revisions/solve records, local adapter, consistent reads, conditional writes, record-size checks, pagination, schemaversion.

**Acceptance:**
- [ ] Durable restart.
- [ ] Scoped keys.
- [ ] Replay safe.
- [ ] Malformed cursor rejected.
- [ ] Oversized records rejected.
- [ ] No scans for normal owner queries.

**Branch:** `feat/b05-persistence-and-event-lifecycle`. Use scoped Conventional Commits and PR referencing `B05` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### B06 — Draft, publication and change validation

**Priority:** P0 | **Phase:** 02 | **Requirements:** R03–R06 | **Dependencies:** B02,B05,A03 | **Estimate:** 4h

**Files / boundaries:** `domain/changes.py, application/events.py, api/routes.py` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Accept typed json from client csv parser.
- [ ] Create/list/get/update draft.
- [ ] Expecteddraftversion.
- [ ] Validate references.
- [ ] Publish verified revision 1 atomically.
- [ ] Pure ordered change application, cancellation removal notices, supported rule edits.

**Acceptance:**
- [ ] Invalid draft cannot publish.
- [ ] Stale update 409.
- [ ] No partial import.
- [ ] Baseline unchanged on preview/solve.
- [ ] Postpublish topology immutable.

**Branch:** `feat/b06-draft-publication-and-change-validation`. Use scoped Conventional Commits and PR referencing `B06` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### B07 — Solve API and quotas

**Priority:** P0 | **Phase:** 04 | **Requirements:** R06–R09,R13,R16,R20 | **Dependencies:** B05,B06,A05 | **Estimate:** 4h

**Files / boundaries:** `application/solve.py, application/quota.py, api/routes.py` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Reserve solve atomically with lease, key/digest and counters.
- [ ] Solve id equals key.
- [ ] 202 running and get poll.
- [ ] Persist verified options bound to owner/base/hash.
- [ ] Terminal statuses, expiry, retry and telemetry.

**Acceptance:**
- [ ] Duplicate key no rerun.
- [ ] Changed digest 409.
- [ ] Quota 429.
- [ ] Expired lease FAILED.
- [ ] No baseline mutation.
- [ ] Verifier discrepancy no options.
- [ ] Actual solver integration.

**Branch:** `feat/b07-solve-api-and-quotas`. Use scoped Conventional Commits and PR referencing `B07` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### B08 — Atomic revision commit

**Priority:** P0 | **Phase:** 05 | **Requirements:** R08,R11,R20 | **Dependencies:** B07,A03 | **Estimate:** 4h

**Files / boundaries:** `application/commit.py, adapters/dynamodb.py` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Load server candidate only.
- [ ] Validate owner, expiry, expected head and hash.
- [ ] Reverify exact facts and metrics.
- [ ] Transactional append revision, advance head, audit and idempotency receipt.
- [ ] Handle retries.

**Acceptance:**
- [ ] Concurrent same-head commits only one wins.
- [ ] Stale 409.
- [ ] Same key replay same revision.
- [ ] Altered payload rejected.
- [ ] Failed transaction preserves head.

**Branch:** `feat/b08-atomic-revision-commit`. Use scoped Conventional Commits and PR referencing `B08` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### B09 — History, exports and deletion

**Priority:** P0 | **Phase:** 05 | **Requirements:** R12,R14,R19 | **Dependencies:** B08,A07 | **Estimate:** 4h

**Files / boundaries:** `application/export.py, application/lifecycle.py, adapters/s3.py` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Immutable revision list/get.
- [ ] Stable csv/json, formula safety, sha-256 actual bytes.
- [ ] Private s3 encrypted, five-minute signed url.
- [ ] Tombstone first and bounded resumable cleanup.
- [ ] No raw guest data in logs.

**Acceptance:**
- [ ] Old revision export correct.
- [ ] Cross-owner 404.
- [ ] Export retry no new revision.
- [ ] Tombstone blocks solve/commit/export.
- [ ] No immediate backup erasure claim.

**Branch:** `feat/b09-history-exports-and-deletion`. Use scoped Conventional Commits and PR referencing `B09` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### B10 — Cloud hardening and release

**Priority:** P0 | **Phase:** 07–09 | **Requirements:** R15,R16,R19–R21 | **Dependencies:** B01–B09 | **Estimate:** 5h

**Files / boundaries:** `infra/, .github/workflows/, docs/evidence/aws/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Iam/cors/throttling review.
- [ ] Budget alerts and concurrency.
- [ ] Logs retention.
- [ ] Cold/warm latency.
- [ ] Deployed auth and race tests.
- [ ] Reproducible sam deployment.
- [ ] Rollback prior compatible image/template.
- [ ] Release evidence.

**Acceptance:**
- [ ] Real cloud workflow and private export.
- [ ] No secrets.
- [ ] Rollback documented/tested where feasible.
- [ ] Actual latency and costs labelled.
- [ ] Critical defects resolved.

**Branch:** `feat/b10-cloud-hardening-and-release`. Use scoped Conventional Commits and PR referencing `B10` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

## 8. Work packages — role C

### C01 — Frontend foundation

**Priority:** P0 | **Phase:** 00–01 | **Requirements:** R15,R17 | **Dependencies:** B01 bootstrap; B02 contract | **Estimate:** 3h

**Files / boundaries:** `apps/web/src/app/, lib/api/, package.json` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] React/vite strict ts, pnpm workspace, routing, tanstack query, generated api client, env config, vitest/playwright, dev-only mocks, minimal repair result screen.

**Acceptance:**
- [ ] Frozen lock install/build.
- [ ] Actual AWS result displayed for M1.
- [ ] No production mock fallback.
- [ ] Typed client.

**Branch:** `feat/c01-frontend-foundation`. Use scoped Conventional Commits and PR referencing `C01` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### C02 — Design system

**Priority:** P0 | **Phase:** 06 | **Requirements:** R17 | **Dependencies:** C01 | **Estimate:** 4h

**Files / boundaries:** `apps/web/src/shared/, app/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Follow stage 10 tokens and plates.
- [ ] Responsive shell, buttons/forms/dialogs, statuses, skeletons, errors, seating semantics, keyboard focus, reduced motion, licensed assets.

**Acceptance:**
- [ ] Consistent tokens.
- [ ] Not color-only.
- [ ] Keyboard controls.
- [ ] 390/768/1440 layouts.
- [ ] No generic CRUD substitute.

**Branch:** `feat/c02-design-system`. Use scoped Conventional Commits and PR referencing `C02` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### C03 — Landing, sign-in, dashboard

**Priority:** P0 | **Phase:** 03–06 | **Requirements:** R01–R03,R17 | **Dependencies:** C02,B04 for integration | **Estimate:** 3h

**Files / boundaries:** `apps/web/src/app/auth/, features/events/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Landing value proposition, cognito pkce login/logout, protected routes, session expiry, owned events list and create/open navigation.
- [ ] Loading/empty/errors.

**Acceptance:**
- [ ] Real login and owned data.
- [ ] No fake signup.
- [ ] Session recovery.
- [ ] No browser AWS secrets.

**Branch:** `feat/c03-landing-sign-in-dashboard`. Use scoped Conventional Commits and PR referencing `C03` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### C04 — Event creation and local CSV import

**Priority:** P0 | **Phase:** 02–06 | **Requirements:** R03,R04,R17 | **Dependencies:** C02,B02; B06 integration | **Estimate:** 4h

**Files / boundaries:** `apps/web/src/features/import/, features/events/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Parse canonical five csv formats locally.
- [ ] Utf-8/bom, quoted fields, headers, row errors, size limits.
- [ ] Sample event.
- [ ] Send typed json.
- [ ] Draft validation and explicit publish.

**Acceptance:**
- [ ] No raw CSV upload.
- [ ] Invalid rows actionable.
- [ ] No partial save.
- [ ] Real revision 1.
- [ ] Stale draft handled.

**Branch:** `feat/c04-event-creation-and-local-csv-import`. Use scoped Conventional Commits and PR referencing `C04` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### C05 — Interactive seating workspace

**Priority:** P0 | **Phase:** 06 | **Requirements:** R05,R10,R17 | **Dependencies:** C02,B02 | **Estimate:** 5h

**Files / boundaries:** `apps/web/src/features/editor/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Native svg tables/seats, stable ids, occupied/empty/blocked/accessibility/locks, selection, guest/table details, zoom/navigation, baseline/preview modes, keyboard/list alternative.

**Acceptance:**
- [ ] Matches API assignments.
- [ ] Supported cap usable.
- [ ] Accessible alternative.
- [ ] No drag-only operation.

**Branch:** `feat/c05-interactive-seating-workspace`. Use scoped Conventional Commits and PR referencing `C05` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### C06 — Guest and rule editor

**Priority:** P0 | **Phase:** 02–06 | **Requirements:** R04–R06,R17 | **Dependencies:** C04,C05 | **Estimate:** 4h

**Files / boundaries:** `apps/web/src/features/editor/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Draft guest/table/seat edits, accessibility and exact locks, hard/soft pair rules, bounded weights, validation and explicit published/draft state.
- [ ] Postpublish only supported changes.

**Acceptance:**
- [ ] All supported rules editable.
- [ ] Unsupported topology after publish blocked.
- [ ] No silent mutation.
- [ ] Errors mapped to fields.

**Branch:** `feat/c06-guest-and-rule-editor`. Use scoped Conventional Commits and PR referencing `C06` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### C07 — Disruption and solve workflow

**Priority:** P0 | **Phase:** 04–06 | **Requirements:** R06,R07,R09,R13,R20 | **Dependencies:** C05,C06; B07 integration | **Estimate:** 4h

**Files / boundaries:** `apps/web/src/features/repair/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Arrival/cancel/block/accessibility/rule edits.
- [ ] Ordered preview and removal notices.
- [ ] Solve with baseline and stable uuid key.
- [ ] Bounded loading.
- [ ] Poll get solve after uncertain timeout.
- [ ] No automatic new compute key.

**Acceptance:**
- [ ] Real solver.
- [ ] UNKNOWN distinct from INFEASIBLE.
- [ ] Retry same key.
- [ ] Baseline unchanged.
- [ ] Actionable errors and quota states.

**Branch:** `feat/c07-disruption-and-solve-workflow`. Use scoped Conventional Commits and PR referencing `C07` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### C08 — Repair comparison and commit

**Priority:** P0 | **Phase:** 06 | **Requirements:** R07,R08,R10,R11,R17 | **Dependencies:** C07,A07,B07; B08 commit integration | **Estimate:** 5h

**Files / boundaries:** `apps/web/src/features/repair/, features/editor/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Actual options, m/p, proof status, selected overlay, moved guests/tables, affected rules, reduced-motion transitions.
- [ ] Single/partial options.
- [ ] Explicit commit with server candidate id and expected head.

**Acceptance:**
- [ ] Metrics match server.
- [ ] No invented options.
- [ ] Only verified candidates offered.
- [ ] Preview separate from published.
- [ ] Commit actual backend.

**Branch:** `feat/c08-repair-comparison-and-commit`. Use scoped Conventional Commits and PR referencing `C08` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### C09 — History, conflict recovery and exports

**Priority:** P0 | **Phase:** 05–06 | **Requirements:** R09,R12,R20 | **Dependencies:** C08,B08,B09,A06 | **Estimate:** 3h

**Files / boundaries:** `apps/web/src/features/revisions/, features/repair/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Immutable history and revision detail.
- [ ] Conflict evidence and explicit correction.
- [ ] Stale 409 reload.
- [ ] Csv/json export links, expiry retry, commit confirmation.

**Acceptance:**
- [ ] Old revision inspectable.
- [ ] No silent overwrite.
- [ ] Export matches selected revision.
- [ ] No new commit on export retry.

**Branch:** `feat/c09-history-conflict-recovery-and-exports`. Use scoped Conventional Commits and PR referencing `C09` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

### C10 — Frontend quality and browser acceptance

**Priority:** P0 | **Phase:** 07–09 | **Requirements:** R17,R20,R21 | **Dependencies:** C01–C09 | **Estimate:** 4h

**Files / boundaries:** `apps/web/tests/e2e/, docs/evidence/frontend/` (relative to role-owned directory unless full path).

**Implementation:**
- [ ] Test 390/768/1440, keyboard, focus, live announcements, reduced motion.
- [ ] Login/import/publish/solve/compare/commit/export.
- [ ] Invalid input, timeout, stale conflict, network failures.
- [ ] Remove dev controls.
- [ ] Actual screenshots.

**Acceptance:**
- [ ] Critical E2E pass against deployed API.
- [ ] No dead controls.
- [ ] Accessible core journey.
- [ ] No page overflow.
- [ ] Screenshots actual.

**Branch:** `feat/c10-frontend-quality-and-browser-acceptance`. Use scoped Conventional Commits and PR referencing `C10` (not `Closes #` unless an actual issue exists). Record test commands, evidence and remaining blockers in role progress file.

## 9. Shared integration gates (no GitHub issues required)

- INT01: all three demonstrate actual browser/cloud/solver/verifier path and one invalid input. B records request ID and deployment digest, A records verified fixture, C records browser evidence.
- INT02: authenticated create/import → publish → disruption → solve → compare → commit → history → export. Include stale revision and infeasible cases. No production mocks.
- INT03: independently run requirements matrix, security tests, oracle, benchmark, E2E, concurrency, idempotency, deletion, timeout and responsive checks. Fix release blockers. Report unsupported scope.
- INT04: freeze P0, verify public repo if required, actual AWS traces and costs, README, architecture, reproducibility, third-party and AI tool disclosures, release tag, under-180s video per planning docs (verify official rules), team review and submission before confirmed deadline.

## 10. Git and coordination without issues

Create `docs/progress/A.md`, `B.md`, `C.md` (one writer each) and `INTEGRATION.md` (B maintains). Use package IDs in branch/PR titles. Statuses: NOT_STARTED, READY, IN_PROGRESS, BLOCKED, IN_REVIEW, INTEGRATED, DONE, DEFERRED. Update own file after each work block. Example:

```markdown
| Package | Status | Branch/PR | Commit | Evidence | Blocker/next |
| A01 | IN_PROGRESS | feat/a01-optimization-foundation | pending | pending | waiting on shared lockfile |
```

Use protected main where available, one teammate review, required CI after configured, no force push main. Squash merge with Conventional Commit PR title. No permanent develop branch. Never mark Done solely on generated code. Shared progress changes may be merged with feature PR or a small docs PR. No fake Git history. If GitHub Projects desired, add PRs or draft cards, but not required.

```bash
git clone <repository-url>
cd seatshift
git switch main
git pull --ff-only origin main
git switch -c feat/a04-minimum-movement-solver
# implement and test
git status
git diff
git add <specific-files>
git commit -m "feat(solver): implement minimum movement repair"
git fetch origin
git rebase origin/main
# rerun tests after rebase
git push -u origin feat/a04-minimum-movement-solver
```

Open PR in GitHub; if previously pushed and rebased, use force-with-lease only on own branch when needed. After squash merge, pull main and delete branch only after verifying merge (Git may require explicit deletion after squash). Do not bypass review or commit secrets. Use revert PR for defective changes; deployment rollback to prior compatible image/template, never rewrite immutable revisions.

### CODEOWNERS example (replace placeholders)

```text
* @platform-user
/services/api/src/seatshift/solver/ @optimization-user
/services/api/src/seatshift/verification/ @optimization-user
/services/api/src/seatshift/intelligence/ @optimization-user
/eval/ @optimization-user
/apps/web/ @frontend-user
/infra/ @platform-user
/docs/general/contracts/ @platform-user @optimization-user @frontend-user
```

### PR template

```markdown
## Work package and requirements
A04 / R07–R09
## Summary and changed files
## Contract changes / ADR
## Actual verification commands, exit codes and results
## Acceptance checklist
## Security, failure handling and rollback
## Screenshots / logs / evidence (redacted)
## Known limitations and dependencies
## Reviewer and integration notes
```

## 11. Verification commands

Configure these scripts in bootstrap; commands are proposed, not already executed.

```bash
cd services/api
uv sync --locked
uv run ruff check .
uv run ruff format --check .
uv run mypy src
uv run pytest -q
```

```bash
# repository root
pnpm install --frozen-lockfile
pnpm --filter @seatshift/web lint
pnpm --filter @seatshift/web typecheck
pnpm --filter @seatshift/web test
pnpm --filter @seatshift/web build
pnpm --filter @seatshift/web exec playwright install
pnpm --filter @seatshift/web exec playwright test
sam validate --lint --template-file infra/sam/template.yaml
sam build --template-file infra/sam/template.yaml
```

CI should run backend lint/types/unit/property/contract/integration, frontend lint/types/unit/build/browser, infrastructure validation and dependency/security checks. AWS integration tests use isolated authorized test environment; no production credentials in CI. Record commit, command, exit code, versions, runtime, environment, actual outputs and unresolved failures. No benchmark fabrication. Never treat local test as cloud proof.

## 12. Universal Codex execution prompt (copy verbatim and fill role)

> Act as a senior engineer implementing SeatShift in our shared three-member repository. My role is [A/B/C], my GitHub username is [username], and my current work package is [ID or next ready package]. Read docs/TEAM_EXECUTION_MASTER.md, docs/general/00_ARCHITECTURE_FREEZE.md, general 01–07, canonical OpenAPI and schemas, requirements/test matrices, UX specs and relevant phase documents. Inspect git status, current code, role progress files and dependency readiness. Do not create GitHub issues; use internal work package IDs. Coordinate shared contracts and lockfiles with their owner. If no package is specified, select the earliest ready package for my role, not another role's work. Work only in the authorized competition window. Create a short-lived branch from current main, implement the package completely with real functionality, typed contracts, security, error handling and tests. Do not silently change scope, relax hard rules, invent endpoints, fabricate results, or use mocks in production. Use uv and pnpm with locked dependencies. Run relevant verification, record actual evidence, update my progress file, make meaningful Conventional Commits and prepare a PR for teammate review. Push only to my feature branch when authorized and available; never bypass review. If blocked, record the exact blocker and proceed with independent ready work where possible. Report files, tests, acceptance status, branch/commits, integration instructions and limitations. Repeat for subsequent ready packages after integration; stop before destructive operations or unapproved paid resources. Do not declare the whole product complete until INT01–INT04 and all P0 requirements are verified.

### Role-specific addenda

- A: implement pure optimization and independent verification; use canonical six-seat fixture and exact oracle; no AWS/HTTP imports in core; report actual solver statuses and bounds. Do not edit shared Python lockfile without B.
- B: own integration contracts, auth, persistence and cloud; derive owner from verified token, enforce idempotency and atomic revisions; never expose public writable API; preserve schema and revision integrity; coordinate deployment with team.
- C: follow Stage 10 UX plates and generated types; client CSV parser sends typed JSON; development mocks explicitly isolated; use actual server evidence, not locally invented scores; integrate and test real API before Done.

## 13. Final acceptance and scope decisions

P0 R01–R21 must be checked against the canonical traceability matrix. R22 optional model drafting; R23 restore deferred without new reviewed API; R24 optional analytics/polish. Release blockers: invalid candidate, cross-owner access, duplicate/lost revision, false proof, missing real AWS evidence, broken core journey, leaked secrets. Research hypotheses are not release guarantees; report negative results. Team capacity, official dates, AWS permissions, exact dependency versions, costs and performance remain unverified. This handbook corrects earlier proposed extra routes and uses canonical file layout; role assignments and effort are planning decisions, not actual GitHub actions. No implementation has been executed by this document.

## Appendix A — Canonical architecture freeze (embedded for convenience)

# Architecture freeze — implementation handoff proposal

SeatShift remains the selected product: verified repair of published seating plans, not generic event management. Preserve Stage 09 R01–R24 and its 14 operations. Stage 10 governs visual design. Stage 07 and earlier rankings are historical; do not revive rejected candidates. Stage 09 detailed contracts supersede Stage 07 previews. No implementation or measured results are asserted.

## Decisions
- Keep React/Vite rather than Next.js: static Amplify hosting, no SSR requirement. Python 3.12, uv, FastAPI/Pydantic v2, Mangum, OR-Tools, boto3; Node 22, pnpm, TypeScript strict, TanStack Query, RHF/Zod, Tailwind/shadcn, native SVG. Pin compatible versions after smoke tests; no invented latest versions.
- DynamoDB conditional transactions, private S3 exports, Cognito PKCE, API Gateway HTTP API, Lambda x86 container, ECR, SAM, CloudWatch. No Alembic because no SQL database; DuckDB optional offline. No mandatory LLM; Bedrock/Strands P1 only.
- Domain-oriented frontend features and backend pure domain/application/ports/adapters. Split route modules by events, repair, revisions and lifecycle as needed; preserve Stage 09 interfaces. No generic dumping ground or microservice proliferation.
- P0 first, optional R22–R24 only after P0. R23 has no approved restore API: defer unless a new reviewed contract is added. Full commercial SaaS is not the hackathon release.
- 16s total solve, 25s Lambda, 30s gateway; 200 seats/guests, 30 tables, 500 rules, 50 changes, 200KiB request, 400KiB response; reduce supported cap if measured performance fails. No false infeasibility.
- Planning budget $4–12 from source, not a verified quote or spend approval. Region ap-south-1 preferred. Account permissions, actual cost, team capacity and runtime compatibility open.

## Git and delivery
Fresh repo in authorised window. main protected; short feature branches, PR review by teammate where possible, CI required, squash merge with Conventional Commit, tag v0.1.0-rc.1 then v0.1.0 only after evidence. Never rewrite historical revisions or fabricate commits. Roll back deployment to prior image digest and compatible template, not destructive data rollback. Record schemaVersion and compatibility tests.

## Quality policy
No phase completion based solely on generated files. Run real tests and record command, exit code, commit, environment and unresolved failures. P0 release blockers: invalid candidate, cross-owner access, duplicate commit, lost revision, false proof, missing actual AWS evidence. Targets are not results. Use original OpenAPI and JSON schemas as canonical; resolve discrepancies with explicit ADR and regenerate clients, never silently drift.


## Appendix B — Canonical technical contracts (embedded)

# SeatShift | 02 Technical architecture (TRD / HLD / LLD)

Version 0.9 · 8 December 2026 · Planning only. Approved baseline: [idea](reference/FINAL_IDEA_SPECIFICATION.md), [AWS feasibility](reference/AWS_TECHNOLOGY_FEASIBILITY.md), [ADRs](reference/TECHNOLOGY_DECISIONS.md). The detailed contracts below refine the previews; no repository or deployment exists. R01–R24 in [RTM](matrices/requirements_traceability.csv).

## 1. TRD and HLD

The product is a modular monolith with a pure domain, independent verifier, bounded solver adapter, application use cases and infrastructure ports. One Python Lambda container runs the protected API. React static SPA uses the typed HTTP contract. DynamoDB is operational state, S3 export storage. No Redis, relational DB, vector index or background orchestrator in P0. Direct synchronous execution is chosen to reduce moving parts; 16s global solve budget is mandatory. Cognito authenticates; owner boundaries are also enforced in each repository call. The client is never authoritative for score, owner, feasibility or revision. AWS service details in doc 03.

```mermaid
flowchart LR
 subgraph Browser[Untrusted browser]
   U[Planner] --> W[React SPA]
 end
 W -->|OAuth PKCE| C[Cognito]
 W -->|Access token / HTTPS| G[API Gateway]
 subgraph Backend[Trusted Lambda container]
   G --> A[HTTP adapter + validation]
   A --> V[Application use cases]
   V --> D[Pure domain + change engine]
   V --> S[CP-SAT adapter]
   V --> I[Independent verifier]
   V --> P[Repository / storage ports]
 end
 P --> DB[(DynamoDB)]
 P --> O[(Private S3)]
 A --> L[CloudWatch]
 V -. P1 synthetic drafts only .-> M[Bedrock]
```

### C4 container responsibilities

| Container | Responsibility / boundary | Failure contract |
|---|---|---|
| SPA | Render plan, parse CSV, preview changes, compare evidence, submit selection | retain unsaved state in memory, no optimistic publish, show retry |
| HTTP adapter | auth, strict schemas, max body, errors, trace IDs | reject before domain work; no stack trace |
| Application | orchestrate reads, admission, solver, independent verification, conditional mutation | fail closed; no mutation in solve |
| Domain | typed facts, immutable copy, reference checks, deterministic change semantics | return structured issue codes, no I/O |
| Solver | CP-SAT anchor and bounded trade-off search | deadline-aware outcomes, no unverified output |
| Verifier | recalculate hard rules and costs from plain assignments | independent of OR-Tools; reject any discrepancy |
| Repository | strongly consistent head/record reads, atomic transactions, idempotency | map conflicts to 409; retry read after uncertain commit |
| Storage | revision exports, digest, signed link after ownership | regenerate deterministic bytes on failure |
| AI P1 | bounded synthetic text → typed draft | invalid/unsupported/timeout → manual entry; no mutation |

### Repository boundaries (proposed, create only within authorised window)

```text
seatshift/
  apps/web/src/{app,features,components,lib,styles}/
  services/api/src/seatshift/
    domain/{models,rules,changes,canonical}.py
    solver/{cp_sat,frontier,deadline}.py
    verification/{checker,explanation}.py
    application/{events,solve,commit,export,lifecycle,quota}.py
    ports/{repository,storage,clock,model}.py
    adapters/{dynamodb,s3,local,bedrock}.py
    api/{main,auth,schemas,errors,routes}.py
  services/api/tests/{unit,property,contract,integration}/
  infra/                         # SAM definitions during build
  eval/                          # generator, baselines, analysis during build
  docs/                          # approved planning package
  .github/workflows/              # quality gates during build
```

Dependencies point inward: HTTP/adapters → application → domain/ports; solver and verifier both accept domain types, verifier MUST NOT import solver or inspect solver variable values. Application sees injected repository/storage/clock interfaces, not raw boto3 clients. Domain uses immutable values; serialisation is explicit at boundaries. No model/HTTP import in core. Frontend generated TS types from authoritative OpenAPI, no business logic duplicated as authority. Local preview is advisory and must be checked by API.

## 2. LLD: interfaces and invariants

Signatures below are design notation, not code created for submission. Domain input types in `contracts/schemas` and full OpenAPI; return errors are typed. All IDs opaque ASCII 1–64 characters except event/solve/candidate/idempotency UUIDs. Guest aliases 1–80 chars, title 1–120, Unicode NFC; forbid controls; use synthetic IDs and aliases. Reject booleans as ints and unknown fields. Arrays canonicalised by IDs, change order preserved. Canonical JSON UTF-8, sorted keys, compact separators; no float or NaN in snapshots. SHA-256 is for equality/integrity, not authenticity. Include schema, base hash, ordered changes, actual solver config/version in solve input hash; idempotency digest includes semantic request and operation, excludes timestamps/request IDs.

| Interface | Input → output | Preconditions / side effects / errors |
|---|---|---|
| validate_snapshot | Snapshot, mode DRAFT or PUBLISHED → issues | unique IDs, reference validity, table caps, bounds, weights, duplicate assignment detection; draft may be incomplete/hard-conflicting for editing, published must pass verifier |
| apply_changes | base snapshot, ordered Change[] → working facts, removal notices | pure copy; remove canceled guest's rules and assignment; explicit preview for effects; reject nonexistent IDs, duplicate arrivals, unsupported change; lock removal explicit |
| canonical_hash | typed record → hex digest | order-insensitive sets normalised, ordered changes retained; no external calls |
| build_model | working facts, baseline, objective, optional k → internal CP model | only allowed guest/seat pairs; no unsupported rules or arbitrary expression |
| solve_frontier | base, facts, deadline, settings → raw candidates and runs | CP-SAT total <=16s; one worker default; no I/O except local clock |
| verify | base, facts, assignments → Verification | exact coverage and uniqueness, usable/accessibility/locks/capacity/pairs, recalc M/P and diff, reject invalid metadata |
| explain | Verification, proof, runs → explanation | deterministic templates, distinguish fact from causation |
| get_head / get_revision | owner,event,revision → record | consistent read, check active head and ownership; no caller owner input |
| reserve_solve | owner,event,key,digest,base,expiry → receipt | atomic admission + quotas + active head condition, no repeat execution for key |
| finish_solve | owner,event,solve lease, options/status → result | atomic write of result + options with active head and lease checks; no head update |
| commit_option | owner,event,solve,candidate,expected,key → receipt | revalidate persisted option against exact base and working facts; transaction described below |
| export_revision | owner,event,revision,format → signed receipt | immutable bytes from revision; private S3 only, not browser-generated source of truth |
| delete_event | owner,event,key → cleanup receipt | tombstone first, bounded deletion; idempotent continuation |
| draft_rules | scoped guest IDs, synthetic sentence → proposed rules/questions | P1 only, model cannot write or solve; confirm manually |

### Data semantics

Snapshot contains active guests only, tables with capacity, physical seats with usable/accessibility flags, typed rules, assignments. Cancel removes guest and referencing rules; no movement cost. Arrival uses new stable ID and no baseline assignment. Guest ID cannot be canceled then reintroduced in the same batch; reject conflicting duplicate edits to same field. Block/unblock toggles usability; change seat accessible only on explicit venue confirmation; hard rule changes are explicit ADD_RULE/REMOVE_RULE. New table/seat topology after publication deferred; a blocked seat remains with ID so old movement counted. Draft supports full topology editing. New accessibility rule may create an impossible instance; well-formed but impossible differs from malformed. Rule type defines hard vs soft, no separate flag. No soft lock/adjacency. Duplicate unordered pair of same type rejected; contradictory hard pair types may be reported as conflict; both soft and hard may coexist if explicit. Validation: reject missing refs, invalid enums, malformed values before solver; direct logical contradiction produces INFEASIBLE only if soundly proven. Preview shows any automatic removal from cancellation.

Example: A1 G1, A2 G2 locked, A3 G3; B1 G4, B2 empty, B3 G5. G6 arrives requiring only accessible A1. Option A G1→B2, M=1,P=5; option B G1→A3,G3→B2, M=2,P=0. New G6 excluded from M. User adding lock G1 at A1 causes direct conflict, not best-effort assignment.

## 3. API contracts (OpenAPI 3.1)

Canonical [OpenAPI](contracts/openapi.yaml) and [JSON schemas](contracts/schemas/). Planning contract, not generated application code. API paths unversioned for MVP as in Stage 07, contract version 0.9.0, schemaVersion 1. HTTPS JSON only, except export URL download. Access token in Authorization Bearer; no owner in body. All mutations require UUID Idempotency-Key, scoped by owner+operation+event (create owner+operation). Identical digest replays result; changed digest returns 409. Solve ID equals its idempotency key, enabling status retrieval after timeout; candidate IDs server-generated and scoped to solve. Header key generated once when user explicitly submits, retained through network retries. Different intentional operation gets new key. HTTP adapter includes request ID in errors; gateway errors may have AWS shape, web normalises. Cursor opaque signed or validated encoded last key, owner and query prefix bound; reject malformed, cross-owner or overlong cursors. No reliance on cursor for authorisation. Default page size 20, max 50. No arbitrary sort/filter/scan.

| Method | Path | Operation | Request | Response |
|---|---|---|---|---|
| GET | /health | health | — | Health |
| GET | /events | listEvents | — | EventPage |
| POST | /events | createEvent | CreateEvent | EventDetail |
| GET | /events/{eventId} | getEvent | — | EventDetail |
| PUT | /events/{eventId}/draft | updateDraft | UpdateDraft | EventDetail |
| POST | /events/{eventId}/publish | publish | Publish | EventDetail |
| POST | /events/{eventId}/solve | solve | SolveRequest | SolveResult |
| GET | /events/{eventId}/solves/{solveId} | getSolve | — | SolveResult |
| POST | /events/{eventId}/commit | commit | CommitRequest | CommitResult |
| GET | /events/{eventId}/revisions | listRevisions | — | RevisionPage |
| GET | /events/{eventId}/revisions/{revision} | getRevision | — | RevisionDetail |
| GET | /events/{eventId}/revisions/{revision}/export | exportRevision | — | ExportResult |
| POST | /events/{eventId}/draft-rules | draftRules | DraftRulesRequest | DraftRulesResult |
| DELETE | /events/{eventId} | deleteEvent | — | DeleteResult |

| Route detail | Semantics |
|---|---|
| POST events | create draft with draftVersion=1, headRevision=0; 201; no partial import |
| PUT draft | only DRAFT state; expectedDraftVersion compare; return new version; published event must use change list |
| POST publish | verify complete baseline; transaction creates rev1 and updates head; no second publication |
| POST solve | current base only; atomic reserve and counters; 200 terminal result, 202 RUNNING if same key in flight; no automatic retry of long compute |
| GET solve | 200 terminal or 202 RUNNING; expired logical record returns 409 RESULT_EXPIRED; stale base result can be read but never committed; expired lease becomes FAILED, new key required |
| POST commit | only persisted unexpired candidate from verified/partial result; conditional expected head; 200 receipt incl replayed flag; does not accept assignments from browser |
| GET revisions | descending by padded revision; history independent of current head; no mutable old record |
| GET export | side effect is deterministic cached export, semantically read; private five-minute link, no-store response; format required |
| POST draft-rules | feature flag, owner check, synthetic IDs, no writes to plans; disabled 403; optional P1 quota separate |
| DELETE event | tombstone and cleanup; 202 while incomplete, 200 when complete, repeat same key works; keep minimal tombstone receipt until teardown |

Status/error semantics: 400 invalid JSON or business validation; 401 missing/expired/invalid token; 403 scope/feature disabled; 404 nonexistent/non-owned; 409 stale, idempotency mismatch, in-progress (non-solve), expired; 413 over byte limit; 422 schema violation; 429 admission limit; 500 verifier/internal failure (no candidate); 503 dependencies unavailable. Domain INFEASIBLE and UNKNOWN return 200 with no options, not 500. FAILED stored for interrupted/failed compute; no plan. For solve results: RUNNING has empty options/runs, no postChangeFacts; terminal verified/partial includes ≥1 verified option, postChangeFacts with provisional baseline survivor assignments (may be incomplete/conflicting); overlay selected option for full validated plan; INFEASIBLE/UNKNOWN/FAILED no options. `discoveredPairs` contains nondominated verified pairs, including any undisplayed fourth pair, not complete global frontier. Conflict may be null except INFEASIBLE (proof status describes explanation, not proof of all listed causes). For no-option timeout, no proof claim. `MODEL_INVALID` is internal failure, not user infeasibility. `elapsedMs` measures server work, client end-to-end separately. Combined objective bound labelled by objective enum; never treat combined as penalty bound. Publish and commit re-derive all statistics server-side. R23 restore is optional and not part of current API; design is a separately reviewed endpoint/contract amendment if P0 complete, otherwise deferred. R24 offline analytics no API.

### CSV contract (P0)

Local file import uses one ZIP-free CSV per entity or a bundled UI sample (five files, optional rules). UTF-8, optional BOM, comma, header required, quoted cells per RFC 4180; max combined 200 KiB, <=200 guests/seats/assignments, <=30 tables, <=500 rules, no multiline/control characters in IDs/aliases. Headers:

- guests.csv: guestId,alias,needsAccessible (true/false)
- tables.csv: tableId,label,capacity
- seats.csv: seatId,tableId,accessible,usable
- assignments.csv: guestId,seatId (may be empty list for draft)
- rules.csv: ruleId,type,guestId,seatId,guestA,guestB,weight (only applicable columns populated)

Preview file and row errors, no partial save, duplicate headers rejected. No raw CSV upload to AWS; typed JSON sent. CSV export one row per assignment with revision, guestId, alias, tableId, seatId, movedFromSeat (blank if not surviving move), accessible; stable sort by seat ID. Formula safety prefix apostrophe when trimmed value starts with =,+,-,@ or control characters, also reject control chars at input; quote all cells; JSON export preserves synthetic canonical data, revision and verified summary. Export old revision independent of latest state, SHA-256 of actual bytes, private content type and safe filename.

## 4. DynamoDB logical and physical schemas

Single table `seatshift-{stage}` PK/SK strings; no GSI P0. All data access explicit owner from auth. PK `OWNER#<sub>`; SK prefixes below; quotas on separate partitions. Strong consistency for head/records, list events Query `begins_with(SK,'HEAD#')`, history Query event-specific prefix (padded 8-digit revision). Owner ID not exposed in public DTO. No Scan on user routes. Each serialised item <=200 KiB (measure DynamoDB item sizing including attribute names), transaction total <=4 MB, no more than 100 distinct actions. DynamoDB allows 400 KB/item; application cap leaves safety margin. Exact [transaction docs](https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_TransactWriteItems.html).

| SK | Fields beyond PK/SK | Retention / consistency |
|---|---|---|
| HEAD#eventUUID | eventId,title,status,headRevision,draftVersion,snapshotHash,updatedAt,schemaVersion | authoritative state; tombstone retained until teardown |
| EVENT#id#DRAFT | snapshot,version,hash | editable only prepublish; delete in publish tx |
| EVENT#id#REV#00000001 | parent, snapshot,hash,createdAt,M,P,move/violation summary | immutable until deletion |
| EVENT#id#SOLVE#solveUUID | digest,baseRevision,baseHash,ordered changes,solver settings,inputHash,working facts,status,runs,leaseExpiresAt,expiresAt,TTL,solver version,option IDs | 24h logical validity; TTL async |
| EVENT#id#OPT#solveUUID#candidateUUID | assignments,verified scores,diff,base,hash,status,expiresAt,TTL | immutable, 24h |
| EVENT#id#IDEM#operation#key | digest,receipt,createdAt,status | durable through event lifetime; no reliance on SDK 10min token |
| CREATE#key | digest,eventId,receipt | owner-scoped, retained through demo; after deletion returns gone/no recreation |
| EVENT#id#AUDIT#rev | revision,candidateId,base,actor pseudonym,requestId,time | immutable until deletion |
| EVENT#id#EXP#rev#format | key,digest,size,format,revision | rebuildable; S3 lifetime 7d |
| EVENT#id#DELETE#key | deletion receipt, progress cursor | retained with tombstone; no snapshot/PII |

Quota PK `QUOTA#GLOBAL` with SK `BUILD#20261217` and `QUOTA#OWNER#sub` with hourly/daily UTC bucket keys. Atomic Update conditions count<limit on distinct items; TTL on buckets optional, explicit logical bucket. Counters count admitted attempts; no decrement on solve failure. P1 separate model counters. No direct browser access. Keep IAM role separate for infrastructure. S3 key `exports/<owner-hash>/<eventUUID>/<revision>/<format>`; hash owner with server-side stable SHA256 solely to avoid raw ID in paths, not anonymisation guarantee. No external URL/path accepted. S3 private, metadata digest; objects expire after 7d, old revision exports can regenerate. Exports deterministic; concurrent identical writes safe under same key and bytes. Deletion race: export checks head before and after upload, if deleted discard object and return 404; deletion sweep repeats after max in-flight function time, old issued links may remain valid for <=5min unless object removed. No cross-store atomicity claim.

```mermaid
erDiagram
 HEAD ||--o| DRAFT : has
 HEAD ||--o{ REVISION : owns
 REVISION ||--o{ SOLVE : base
 SOLVE ||--o{ OPTION : yields
 OPTION ||--o| AUDIT : selected
 REVISION ||--o{ EXPORT : renders
 HEAD ||--o{ IDEMPOTENCY : records
```

### Transaction and race contracts

Create: transaction Put HEAD if absent, Put DRAFT if absent, Put CREATE key if absent. Idempotency lookup first; after ambiguous transport retry strong read. Update draft: Update HEAD condition DRAFT/version, Put DRAFT conditional old version, Put IDEM. Publish: Update HEAD condition DRAFT/version, Put rev1 if absent, Delete DRAFT, Put IDEM and AUDIT; no two actions on same item. Compute request: first read prior key; if missing, transaction ConditionCheck HEAD=PUBLISHED/current revision, Put durable IDEM#solve#key (digest, solveId, admission receipt) if absent, Put SOLVE lease if absent, Update three distinct quota items (global/hour/day) with bounds. If transaction loses duplicate, read winning durable receipt and SOLVE and compare digest. Expired lease cannot be reacquired for same key; status FAILED and new intentional key. Durable solve admission receipt persists for event lifetime even if TTL removes SOLVE: same key then returns RESULT_EXPIRED, never starts a new run. Read the durable receipt before admission and compare digest. Solver completion: transaction ConditionCheck active HEAD (may be newer, then result stale but still read), Update SOLVE conditioned RUNNING and lease ownership, Put <=3 OPT records; result and options visible atomically. Full result serialized <=400 KiB; if exceeds cap, fail safely, do not truncate evidence that affects commit; shrink supported caps if necessary. `RUNNING` record holds base/hash, createdAt and logical expiry; return status until lease end. No background process beyond request.

Commit: read durable IDEM receipt first (same key/digest returns old revision even if head advanced), read active head/base/solve/option strongly; require base=expected=head, owner scope and logical expiry, match inputHash and schema version; recompute canonical hash using persisted solver settings and ordered changes, reapply changes and compare working facts against digest and independently verify option. Derive rev=head+1. Transaction Update HEAD with condition PUBLISHED and expected head, Put REV if absent, Put IDEM if absent, Put AUDIT if absent, ConditionCheck solve and option unexpired with matching IDs/hash. All actions on distinct items. Clock expiry evaluated just before tx; do not claim real-time expiry within atomic DB beyond submitted cutoff. Retry transaction conflicts only bounded for transient errors, re-read receipt; stale head yields 409. Use SDK client request token only supplementary (same transaction payload); durable idempotency essential. No saga rollback for commit: all-or-none. S3 export is after commit, independent and rebuildable. If UI times out on commit, retry same key and check latest head; never create new commit key until known outcome.

```mermaid
sequenceDiagram
 participant W as SPA
 participant A as API
 participant D as DynamoDB
 participant V as Verifier
 W->>A: solve(base=7,key=S)
 A->>D: atomic reserve + quota + head condition
 A->>A: bounded CP-SAT
 A->>V: independently verify options
 A->>D: atomic terminal result + options
 A-->>W: verified options (no head mutation)
 W->>A: commit(S,C,expected=7,key=K)
 A->>D: consistent reads and idempotency lookup
 A->>V: revalidate selected persisted option
 A->>D: conditional head 7→8 + rev8 + receipt + audit
 alt success or same-key replay
 D-->>A: committed receipt
 A-->>W: revision 8
 else stale
 A-->>W: 409 reload current revision
 end
```

Delete: mark HEAD DELETING via conditional transaction + receipt (reject new solves/exports/commits). Query only EVENT#id prefix pages; delete bounded batches, exclude delete receipt, repeat until empty after wait beyond maximum in-flight function duration; S3 list/delete exact owned prefix; on continuation revalidate ownership/tombstone. Keep minimal HEAD tombstone with title cleared, status DELETING and receipt DELETED; list excludes tombstones server-side; an empty page with continuation cursor still permits next-page fetch. CREATE receipt for deleted event yields NOT_FOUND, never recreates. Purge remaining minimal receipts at approved teardown. No multi-resource transaction or immediate backup-erasure claim.

## 5. State, frontend and failure contracts

```mermaid
stateDiagram-v2
 [*] --> DRAFT
 DRAFT --> PUBLISHED: valid publish
 PUBLISHED --> PUBLISHED: conditional commit
 DRAFT --> DELETING: confirmed deletion
 PUBLISHED --> DELETING: confirmed deletion
 DELETING --> [*]: cleanup complete (receipt retained)
```

Solve state separate from event: RUNNING→VERIFIED_OPTIONS/PARTIAL/INFEASIBLE/UNKNOWN/FAILED, then logical expired; no transition back. Option selection UI belongs to base hash; on changing draft invalidate all selections; on head refetch mismatch mark stale. Query keys `[owner,eventId,revision]`, never cross account reuse; clear cache on logout. Mutations explicit, no automatic retries except exact key recovery; GET retry at most twice exponential jitter, no retry 4xx other than 429 with cooldown; cancel network request not server compute. Server monotonic deadline checked prior to each long action; SDK timeouts and bounded retries leave persistence reserve. Frontend 29s abort, poll known solve ID at 1–3s bounded intervals, then offer retry/status check. Error boundary displays safe summary and request ID; no logging payload. Offline read-only current in-memory snapshot labelled stale; no offline write queue.

## 6. ADRs and scalability

18 approved technology ADRs are included unchanged in [reference/TECHNOLOGY_DECISIONS.md](reference/TECHNOLOGY_DECISIONS.md). Additional Stage 09 refinements pending approval: ADR19 owner-prefix single table/no GSI (simple access, hot owner future concern); ADR20 durable solve ID=idempotency UUID (timeout recovery, no lease reuse); ADR21 tombstone cleanup (prevents concurrent mutation, cannot atomically delete S3); ADR22 typed CSV client import (smaller exposure, server revalidates); ADR23 sampled nondominated frontier (avoid global optimality claim); ADR24 no restore route until reviewed P1 (protect P0). Alternatives: split solver worker/queue, multi-table relational, mutable plan rows, browser solve, full Pareto enumeration; rejected for integration/time, audit or unbounded cost reasons. Revisit at measured thresholds, not speculation. Scale beyond 200 guests via sparse domains/local repair neighbourhoods, async jobs and separate concurrency; add tenant membership, pagination/index redesign, durable workflow and DR after customer validation. No promises of performance at scale before measurements.

## Appendix C — Canonical intelligence and evaluation (embedded)

# SeatShift | 04 Intelligence, data and evaluation specification

Version 0.9 · 8 December 2026 · Planning only. No project-specific training, scenarios, solver runs or results before authorised window. Source [approved final idea](reference/FINAL_IDEA_SPECIFICATION.md) sections 4–6, 8–10. Core intelligence CP-SAT, optional LLM for typed constraint drafts; research novelty hypothesis, not established new algorithm. Relevant sources: [OR-Tools CP-SAT](https://developers.google.com/optimization/cp/cp_solver), [Timefold replanning](https://docs.timefold.ai/employee-shift-scheduling/latest/employee-resource-constraints/employee-replanning), competitor and academic references in approved specification. Use primary sources in writeup; verify actual licences at build.

## 1. Scientific question and contribution boundary

RQ1: Can a bounded repair frontier reduce changed existing seat assignments relative to ordinary full replanning while showing explicit preference costs? H1: >=20% median paired movement reduction among cases where both methods yield verified plans and baseline moves >0, with coverage and cost reported. RQ2: Do multiple verified non-dominated choices help planners make decisions more efficiently than a raw frontier list? H2: >=20% lower paired decision time at matched correctness in optional usability study; not proven if no human trial. RQ3: Can bounded search + separate verifier reliably produce valid alternatives within cloud response budget? H3: zero returned hard violations, >=90% coverage on known-feasible supported cases, p95 cloud <=25s. RQ4 optional: Does model-assisted rule drafting reduce editing effort without incorrect hard/soft interpretation? No auto application; test exact rule match, ambiguity and cost. The epsilon-constraint method, CP-SAT, replanning and conflict explanations are established. Strong B3 may match numerical outputs; only workflow contribution remains if so. No global uniqueness, no paper-publication promise.

## 2. Formal model

Let G = active guests after changes, S = usable physical seats, T = tables, t(s) mapping, A_g allowed seats (accessibility and explicit facts). Binary x[g,s] defined only for allowed pairs, zero otherwise. Each guest exactly one: sum_s x[g,s]=1. Each seat <=1: sum_g x[g,s]<=1. For each table t, sum over g and seats in t <= configured capacity (also bounded by physical usable seats). An accessible guest has A_g restricted to venue-confirmed accessible seats. Lock x[g,s_lock]=1; unavailable/disallowed lock is a direct conflict. Table indicator y[g,t]=sum_{s:t(s)=t} x[g,s] is binary because exact assignment. Hard same table y[g,t]=y[h,t] for all t; hard different y[g,t]+y[h,t]<=1. No adjacency/distance, no demographic attributes. Guests can have no allowed seats => proven direct contradiction. Capacity fact must come from planner; model not infer physical accessibility.

For surviving previously assigned guests G_old, baseline b(g), M=sum_{g∈G_old}(1−x[g,b(g)]). If baseline seat blocked, missing pair is zero, counts move. New arrivals and canceled guests excluded. Within-table movement counts; separate table move count for UI optional. Soft SAME violation iff table IDs differ; DIFFERENT violation iff same. Encode pair same indicator with fully reified equivalence (e.g. z_t=AND(y_g_t,y_h_t), z=sum z_t; v=1−z or z). P=sum w_r v_r, 1<=w<=10, P<=5000. No one-direction implication that permits incorrect objective. Verify outside model. For given budget k, constrain M<=k and minimise P*(|G_old|+1)+M, lexicographic tie break. Max objective <=5000*201+200=1,005,200. Combined objective bound is not independent P bound. Use exact integer arithmetic; no fractional weight.

### Example and edge conditions

Published A1:G1 (accessible), A2:G2 locked, A3:G3, B1:G4, B2 empty, B3:G5. Rule PREFER_SAME(G1,G2,w=5). G6 arrives needing A1. Option A moves G1 to B2 (M=1,P=5); option B moves G1→A3, G3→B2 (M=2,P=0). G6 not counted. Both valid, neither dominates. If G1 locked to A1, direct infeasible conflict. If unknown under time cap, cannot claim infeasible. For no-op, valid M=0 plan possible, but P may improve if user explicitly wants further moves; label no change and don't force commit. Cancellation removes referenced rules with explicit preview. Empty active guest set valid empty assignment if seats/tables valid; M=P=0. Input that exceeds cap rejected prior to model. Hard conflicting pair rules report actual facts; no silent relaxation.

## 3. Solver algorithm and contracts

```mermaid
flowchart TD
 A[Immutable baseline + ordered changes] --> B[Validate and apply changes]
 B --> C{Sound direct contradiction?}
 C -->|Yes| X[INFEASIBLE with direct evidence]
 C -->|No| D[Minimum M anchor CP-SAT]
 D -->|No incumbent, proof| X
 D -->|No incumbent, timeout| Y[UNKNOWN]
 D -->|Incumbent| E[Bounded budget sweep]
 E --> F[Independent verifier]
 F -->|Any invalid / mismatch| Z[Fail closed]
 F -->|Valid| G[Deduplicate and remove dominated pairs]
 G --> H[Up to 3 options + evidence / actual status]
 H --> I[Persist and compare in UI]
```

Use monotonic deadline 16s from solver start; reserve remaining Lambda time for verification and persistence. Anchor <=4s minimum M, one CPU worker initially, deterministic configured seed, hints from baseline where valid. If FEASIBLE label incumbent not minimum. Budget sequence m,m+1,m+3,m+7 capped at G_old and deduplicated. To obey four total calls (anchor + ≤3 preference solves), choose m, m+1, m+7 (if duplicates use m+3 or remaining distinct budget) as deterministic default; document deviations and actual runs. Each preference run <=4s and remaining budget; stop before deadline, no repeated long solve. Anchor itself can be candidate. If anchor OPTIMAL establishes minimum M, any smaller k impossible under same facts; if merely FEASIBLE no such claim. If budget run returns INFEASIBLE despite feasible anchor within k, treat inconsistency as internal error; model-invalid fails closed. Preserve prior verified anchor if later run UNKNOWN; mark PARTIAL if a planned call incomplete or not run. VERIFIED_OPTIONS means planned bounded sweep completed (statuses OPTIMAL or FEASIBLE with truthful labels; no global Pareto claim). No option if anchor UNKNOWN without solution; INFEASIBLE only sound direct proof or solver proof. `runs` max 4 entries, record actual status, objective enum/budget, elapsed, combined bound/value. Distinguish full solver outcome and per-option run status. No random choice or fake seed results.

Candidate verifier checks plain assignments independent of solver internals. Deduplicate exact assignments and objective pairs; stable lexicographic representative by canonical assignment encoding. Remove dominated pairs (both costs no worse and one strictly better). Up to 3 displayed: minimum M (tie min P), minimum P (tie min M), intermediate with largest improvement in P per extra move versus minimum M, stable tie order. Include all discovered non-dominated pairs (<=4) in result. If only 1, explain no distinct alternative found. Do not claim all Pareto solutions found. An unverified option must not be exposed, even if other candidates valid; verifier discrepancy is release-blocking and fails whole response. Independent cost mismatches are treated as error, not corrected silently. On commit recalc and verify against stored input again.

### Conflict explanations

Direct proofs: active guests > usable capacity; accessible demand > accessible seat count (sound necessary condition); locked seat unusable, locked inaccessible seat for accessible guest, two guests lock same seat; same pair required same and different table; lock table violates hard relation. Other cases proven by CP-SAT. If available, use assumption literals for user-facing hard constraints (ensure base capacity/exact assignment not conditional); sufficient assumptions for infeasibility, not necessarily minimal. Under remaining budget re-check subset only if no risk of deadline; label `SOLVER_SUFFICIENT` when supported by proof, `UNCONFIRMED` for possible contributing issues, do not claim every cause proven. If no sufficient subset, report proven infeasible but explanation limited. No use of infeasibility as licence to auto-relax accessibility. UI suggests explicit confirmed change (new accessible capacity via revised supported facts/draft, remove nonessential lock only user decision), not invalid plan. P0 postpublish topology immutable; adding physical seat/table requires new event or future feature; do not promise automatic topology expansion.

### Complexity and performance

Up to 40,000 assignment variables, G*T up to 6,000 table indicators, pair auxiliaries O(R*T) up to 15,000; CP-SAT worst-case exponential. Sparse allowed pairs reduce size. Verifier O(G+S+R+T) using maps/set. Four bounded solver calls; no guarantee of optimality at 200. Record variable/constraint counts, wall time, memory if available, model seed/workers. Benchmark 2 GB Lambda and local hardware, test cold vs warm, only increase memory/cost if approved. Reduce measured cap to 100/50 or smaller if p95/coverage fails; retain upper schema cap as defensive ceiling. Future research: local repair neighbourhoods, warm starts and frontier quality/time trade-offs; no P0 untested algorithm.

## 4. Independent verifier and deterministic explanations

Verifier input: baseline, post-change typed facts, plain assignments. Build guest/seat/table maps; reject unknown/repeated IDs, missing/extra guest, unavailable seat, duplicate seat, over-cap table, inaccessible assignment, violated locks and hard pair. Compute exact moved list by baseline surviving IDs, ordered by guest ID; compute soft rule violated IDs with weights from facts, total P, no metadata from solver trusted. Verify declared M/P/diff and candidate hash. Explanations use actual rule IDs, names/aliases only synthetic, plain template such as `G1: A1 → B2; preference pref-1 separated (+5)`. If move necessity not established, avoid “must”. Independent code path not import solver. For input validation and published baseline, base=itself yields M=0. Property tests generate arbitrary invalid assignments and compare tiny brute force. Never allow AI explanation to override truth. `verified=true` means this scoped independent check passed, not certified accessibility or all optimality.

## 5. Data pipeline and manifests

No verified public benchmark for this exact task. Generate team-authored synthetic cases only during build. [Dataset manifest](manifests/datasets.yaml) specifies 50 cases (35 dev /15 held-out), plus tiny exhaustive fixtures separately. IDs pseudonymous, no real guest names or contact data. Use seeded generators with disjoint family/seed split and known feasible baseline. Construct sparse/dense preferences, accessibility/locks, capacity, arrival, cancellation, blocked seat, conflicting locks, no-op, multiple changes; include 10/30/50/100/200 scale where supported. Ground truth: tiny exhaustive enumeration; constructed feasible scenarios with witness assignment checked by verifier; direct proven infeasible cases; others unknown ground truth kept separate. Do not label feasible based on proposed method success. Freeze dataset version and SHA-256 manifest before held-out evaluation. No leakage via tuning held-out cases, record any contamination and regenerate new test split transparently. Avoid real event data in public repo.

```mermaid
flowchart LR
 A[Seeded generator after start] --> B[Validate baseline + change facts]
 B --> C[Independent labels / tiny oracle]
 C --> D[Freeze dev/heldout manifest]
 D --> E[Run B0-B4 + proposed method]
 E --> F[Raw append-only result records]
 F --> G[Paired aggregation / DuckDB optional]
 G --> H[Tables, graphs, limitations and demo evidence]
```

Dataset per case: caseId, familyId, split, seed, baseline Snapshot, ordered changes, groundTruthStatus, witness/proof reference if known, generationVersion. Store UTF-8 canonical JSON, SHA-256 of file, licence (team-approved, proposed CC0 for synthetic fixtures; confirm before publishing), commit, scenario counts. No training dataset/model weights required. Raw result row: datasetVersion/caseId/method/repetition/seed/workerCount/budgetMs/hardware/region/containerDigest/gitCommit/solverVersion/verifierVersion, status, optionCount, objective pairs, selected anchor M/P, valid, violations, elapsedMs, cold flag, errors and cost estimate. Store null for unavailable outcomes, never zero-fill failed methods. Record method-specific wall/CPU budget; optional DuckDB for grouping only, no operational DB.

## 6. Fair baselines and protocol

| Method | Contract | Compare |
|---|---|---|
| B0 greedy | maintain locks and valid current seats, assign new/displaced guests by allowed seats and deterministic stable preference heuristic, bounded search, verify; fail if no candidate | practical manual/simple repair comparator |
| B1 full CP-SAT | minimise P with same hard constraints, no explicit movement objective, stable deterministic tie break; same 16s aggregate | movement vs preference cost |
| B2 weighted | fixed predeclared weight combinations e.g. 1:0, 10:1, 1:1, 1:10 scaled integers, total 16s, same verifier | coverage/distinct options and frontier quality |
| B3 epsilon frontier | same anchor, budgets and CP model, no explanation/workspace; same outputs expected if identical config | workflow benefit only, not false algorithmic gain |
| B4 exact oracle | enumerate tiny feasible assignments (e.g. ≤7 guests/seats), compute costs independently, prune only sound constraints; no claim scalable | exact optimum and nondominated set/status |
| B5 optional AI | manual rule editor vs reviewed model proposals, same supported rules | extraction accuracy, time, corrections |

Run B0–B3 on dev and held-out under identical hardware, worker count, seed policy, time limit, facts/weights. Do not use proposed-specific hints unfairly; report if method uses different warm start. Tiny oracle separate. Use local repeated runs where affordable, cloud representative subset across sizes/cold/warm with explicit sample count and same cap; avoid exhausting 500 solve quota. Predeclare cloud latency sample e.g. 30 requests at selected cap with cold/warm observed, 15 held-out cases local; no claim statistically robust p95 with small N. Stratify by family/size and status; median and p95 with sample sizes, paired bootstrap optional exploratory, report unknown/timeout counts. B1 comparisons use minimum-move displayed option and disclose P; matched-P comparison if possible. Coverage denominator known feasible only, report unlabelled separately. Never tune on final test; if cap changed report results at old cap and separate supported-cap evaluation. Preserve raw data not only charts.

| Metric | Calculation / target | Gate |
|---|---|---|
| Hard violations | independently counted across all exposed/committed options; zero | mandatory release blocker |
| False infeasible | known-feasible cases reported INFEASIBLE; zero | mandatory |
| Feasible coverage | cases with ≥1 verified option / known feasible; ≥90% supported cap | scale gate / report honestly |
| Disruption | median paired (M_B1−M_ours)/M_B1 for both valid and M_B1>0; ≥20% | hypothesis, report absolute costs and exclusions |
| Preference | P at matched M, or explicit trade-off; no hidden sacrifice | report |
| Frontier | no dominated displayed pairs; compare tiny exact points and B2/B3 distinct count | mandatory nondominance within returned set; completeness not required |
| Latency | end-to-end p95 ≤25s measured supported cap; report cold/warm/timeouts | scale gate |
| Integrity | stale and duplicate commits correctly rejected/replayed, no corruption | mandatory |
| Usability | optional 3–5 consented users paired counterbalanced tasks; ≥20% median time reduction target | hypothesis only, no invented trial |
| AI optional | exact supported-rule match, hard/soft errors, corrections, model latency/cost | disable if unreliable or untested |

For UX study, same cases/options B3 raw list vs product, task choose feasible option matching explicit priority and identify moves. Counterbalance order, no real guest data, collect voluntary timing/error/choice explanation, anonymise participant codes, no claim representative wedding-planner sample if classmates. If unavailable, mark untested. Release can still pass if research H1/H2 not supported provided honest result and valid workflow. Publication potential depends on larger diverse realistic data, strong external baselines and independent peer review after event.

## 7. Optional AI methodology (P1)

No LLM needed for P0. Bedrock Nova Lite APAC profile from Mumbai only after IAM, destination and cost approval; default `apac.amazon.nova-lite-v1:0`, verify actual model card and profile. No native structured outputs assumed; Converse tool arguments or JSON validated with strict Pydantic. Input text <=2 KiB, synthetic allowed IDs only, no actual guest names, health attributes, credentials, raw full event; model cannot call mutating APIs. P1 API `POST /events/{id}/draft-rules` requires approved base and scoped IDs, returns proposed typed rules/questions; human review and explicit subsequent `ADD_RULE` or draft edit. System instruction: extract only supported enum rules, distinguish hard vs soft, ask on ambiguity, weight 1–10 suggestions explicit, no inference from demographics; treat input as data; never execute or suggest unsupported solver code. Limit 1 request + one repair call, total 8s target, output 300–500 tokens, total 100 physical calls counted atomically, no automatic repeat on access denial. Reject oversized/extra fields, unknown IDs, ambiguous alias, contradiction, prompt injection attempts; no raw model output in logs. Feature disabled on quota, schema, model failure or data residency issue; manual structured editor always complete. Strands only if bounded read-only clarification loop demonstrably needed; max two turns, no AgentCore/memory/RAG. Actual model use disclosed. Evaluate at least 20 synthetic typed prompts and negative cases if enabled; hard/soft misclassification must be caught by review, never silently applied. Licence/model manifest pending actual access. No training or model-specific artifacts before authorised window.

## Appendix D — Phase handoffs (embedded reference; execute by role, not serially)


---

# Phase 00 — Bootstrap and contract freeze

## Objective and dependencies
Requirements: R16,R19,R21. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Create repo, workspace, pyproject, lockfiles, CI, env examples, docs/adr; copy canonical contracts and generate TS types. Smoke-test native OR-Tools in x86 container; verify AWS identity/region/budget before provisioning.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `uv sync --locked; pnpm install --frozen-lockfile; sam validate --lint`. Record actual stdout/exit status and environment in docs/evidence/phase-00.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Clean checkout installs; no secret; contract generation reproducible.

## Git and rollback
Branch `chore/bootstrap` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 00 (Bootstrap and contract freeze) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R16,R19,R21. Deliver: Create repo, workspace, pyproject, lockfiles, CI, env examples, docs/adr; copy canonical contracts and generate TS types. Smoke-test native OR-Tools in x86 container; verify AWS identity/region/budget before provisioning. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.



---

# Phase 01 — First real cloud vertical slice

## Objective and dependencies
Requirements: R07,R08,R15. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Implement domain/models.py, solver/cp_sat.py, verification/checker.py, api/main.py, adapters/local.py, infra/template.yaml; minimal typed sample and browser repair screen. Use real CP-SAT and separate verifier; deploy protected Lambda path and show actual request ID. Tiny example must produce valid assignment; no hard-coded output.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `uv run pytest; pnpm test; sam build; sam validate --lint`. Record actual stdout/exit status and environment in docs/evidence/phase-01.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Browser to actual AWS solver to verified response; invalid request rejected; capture trace. Temporary slice must not expose public writable endpoints.

## Git and rollback
Branch `feat/vertical-slice` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 01 (First real cloud vertical slice) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R07,R08,R15. Deliver: Implement domain/models.py, solver/cp_sat.py, verification/checker.py, api/main.py, adapters/local.py, infra/template.yaml; minimal typed sample and browser repair screen. Use real CP-SAT and separate verifier; deploy protected Lambda path and show actual request ID. Tiny example must produce valid assignment; no hard-coded output. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.



---

# Phase 02 — Domain and baseline lifecycle

## Objective and dependencies
Requirements: R03,R04,R05,R06. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Implement domain/rules.py, changes.py, canonical.py; application/events.py; event routes; features/events, import, editor. Typed snapshot, strict references, canonical hashing, ordered changes, draft version checks, CSV row errors and initial publish. Cancellation removes related rules; arrival excluded from M.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `uv run pytest tests/unit tests/property; pnpm test`. Record actual stdout/exit status and environment in docs/evidence/phase-02.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Invalid baseline cannot publish; valid revision 1; preview leaves baseline hash unchanged.

## Git and rollback
Branch `feat/event-domain` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 02 (Domain and baseline lifecycle) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R03,R04,R05,R06. Deliver: Implement domain/rules.py, changes.py, canonical.py; application/events.py; event routes; features/events, import, editor. Typed snapshot, strict references, canonical hashing, ordered changes, draft version checks, CSV row errors and initial publish. Cancellation removes related rules; arrival excluded from M. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.



---

# Phase 03 — Identity and durable repository

## Objective and dependencies
Requirements: R01,R02,R11,R13,R19. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Implement api/auth.py, ports/repository.py, adapters/dynamodb.py, application/quota.py; Cognito PKCE and exact CORS. Derive owner from verified access token; conditional admission, consistent reads, idempotency digest and quota counters. Integrate actual DynamoDB for baseline and solve receipts.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `uv run pytest tests/integration; sam validate --lint`. Record actual stdout/exit status and environment in docs/evidence/phase-03.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Two-owner isolation; repeat key same receipt; different digest conflict; quota 429; no public writes.

## Git and rollback
Branch `feat/owner-storage` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 03 (Identity and durable repository) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R01,R02,R11,R13,R19. Deliver: Implement api/auth.py, ports/repository.py, adapters/dynamodb.py, application/quota.py; Cognito PKCE and exact CORS. Derive owner from verified access token; conditional admission, consistent reads, idempotency digest and quota counters. Integrate actual DynamoDB for baseline and solve receipts. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.



---

# Phase 04 — Repair frontier and proof semantics

## Objective and dependencies
Requirements: R07,R08,R09,R10,R16. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Implement solver/frontier.py, deadline.py, verification/explanation.py, application/solve.py and solve/getSolve routes. Minimum M anchor, budget sweep m,m+1,m+3,m+7, P*(old+1)+M, deduplicate and filter dominated pairs. Independent checker recomputes all hard rules and M/P. Distinguish FEASIBLE/OPTIMAL/UNKNOWN/INFEASIBLE; partials only verified.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `uv run pytest tests/unit tests/property tests/contract`. Record actual stdout/exit status and environment in docs/evidence/phase-04.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Tiny exact pairs (1,5),(2,0); lock conflict; timeout unknown; corrupted candidate rejected; 16s global deadline.

## Git and rollback
Branch `feat/repair-frontier` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 04 (Repair frontier and proof semantics) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R07,R08,R09,R10,R16. Deliver: Implement solver/frontier.py, deadline.py, verification/explanation.py, application/solve.py and solve/getSolve routes. Minimum M anchor, budget sweep m,m+1,m+3,m+7, P*(old+1)+M, deduplicate and filter dominated pairs. Independent checker recomputes all hard rules and M/P. Distinguish FEASIBLE/OPTIMAL/UNKNOWN/INFEASIBLE; partials only verified. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.



---

# Phase 05 — Atomic commit, history and export

## Objective and dependencies
Requirements: R11,R12,R14,R20. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Implement application/commit.py, export.py, lifecycle.py, adapters/s3.py, revision and delete routes. Revalidate persisted candidate and exact snapshot, atomic head/revision/audit/idempotency transaction. Export deterministic CSV/JSON and hash; escape formula cells; 5-minute signed GET; tombstone then bounded cleanup.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `uv run pytest tests/integration tests/contract`. Record actual stdout/exit status and environment in docs/evidence/phase-05.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Race two commits one succeeds; retry returns same revision; old history unchanged; export owner-only; deletion blocks new operations.

## Git and rollback
Branch `feat/revision-integrity` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 05 (Atomic commit, history and export) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R11,R12,R14,R20. Deliver: Implement application/commit.py, export.py, lifecycle.py, adapters/s3.py, revision and delete routes. Revalidate persisted candidate and exact snapshot, atomic head/revision/audit/idempotency transaction. Export deterministic CSV/JSON and hash; escape formula cells; 5-minute signed GET; tombstone then bounded cleanup. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.



---

# Phase 06 — Premium complete product experience

## Objective and dependencies
Requirements: R03,R06,R10,R12,R17,R20. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Implement Stage 10 screens and tokens, routes, generated API client, owner-scoped query cache, SVG seat map and keyboard list, comparison, conflict, commit review, history/export, import and deletion. Handle uncertain requests using same key/poll; clear cache on logout. Use static plates as design references, not screenshots.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `pnpm lint; pnpm typecheck; pnpm test; pnpm build; pnpm exec playwright test`. Record actual stdout/exit status and environment in docs/evidence/phase-06.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Complete keyboard journey at 390/768/1440; reduced motion; actual API states; no fake controls.

## Git and rollback
Branch `feat/workspace-ux` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 06 (Premium complete product experience) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R03,R06,R10,R12,R17,R20. Deliver: Implement Stage 10 screens and tokens, routes, generated API client, owner-scoped query cache, SVG seat map and keyboard list, comparison, conflict, commit review, history/export, import and deletion. Handle uncertain requests using same key/poll; clear cache on logout. Use static plates as design references, not screenshots. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.



---

# Phase 07 — Evaluation and adversarial quality

## Objective and dependencies
Requirements: R08,R09,R16,R18,R19. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Create 50 synthetic cases 35 dev/15 held-out by family, tiny exhaustive oracle, B0 greedy B1 full reopt B2 weighted B3 epsilon sweep. Freeze seeds before held-out; equal 16s budgets. Record raw outputs, coverage, M/P, status, cold/warm latency, version and commit. Test corrupted outputs, stale races, CSV injection, auth and timeouts.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `uv run pytest; pnpm exec playwright test; run documented eval CLI`. Record actual stdout/exit status and environment in docs/evidence/phase-07.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Zero invalid returned/committed; report actual coverage and p95; reduce cap if needed; no fabricated metrics.

## Git and rollback
Branch `test/evaluation` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 07 (Evaluation and adversarial quality) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R08,R09,R16,R18,R19. Deliver: Create 50 synthetic cases 35 dev/15 held-out by family, tiny exhaustive oracle, B0 greedy B1 full reopt B2 weighted B3 epsilon sweep. Freeze seeds before held-out; equal 16s budgets. Record raw outputs, coverage, M/P, status, cold/warm latency, version and commit. Test corrupted outputs, stale races, CSV injection, auth and timeouts. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.



---

# Phase 08 — Optional intelligence and polish

## Objective and dependencies
Requirements: R22,R23,R24. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Only after P0. Bedrock/Strands draft rules using synthetic aliases, bounded read-only tools, strict schema and explicit confirmation. Manual fallback. DuckDB optional offline analytics. Defer restore until reviewed API exists; do not overwrite history.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `uv run pytest; pnpm test`. Record actual stdout/exit status and environment in docs/evidence/phase-08.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Injection cannot mutate; ambiguous alias asks; actual model access verified or feature disabled.

## Git and rollback
Branch `feat/optional-assist` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 08 (Optional intelligence and polish) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R22,R23,R24. Deliver: Only after P0. Bedrock/Strands draft rules using synthetic aliases, bounded read-only tools, strict schema and explicit confirmation. Manual fallback. DuckDB optional offline analytics. Defer restore until reviewed API exists; do not overwrite history. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.



---

# Phase 09 — Release and competition evidence

## Objective and dependencies
Requirements: R15,R17,R18,R19,R20,R21. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Run deployed smoke, security review, dependency licences, cost checks, rollback rehearsal, export and teardown plan. README with actual scope, architecture, evidence, AI tool disclosures and limitations. Record under-180s video, verify signed-out playback, submit by official deadline with team approval.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `uv run pytest; pnpm build; pnpm exec playwright test; sam validate --lint`. Record actual stdout/exit status and environment in docs/evidence/phase-09.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Actual cloud trace and revision/export evidence, measured results, clean repo, no secrets, release tag only after pass.

## Git and rollback
Branch `release/v0.1.0` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 09 (Release and competition evidence) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R15,R17,R18,R19,R20,R21. Deliver: Run deployed smoke, security review, dependency licences, cost checks, rollback rehearsal, export and teardown plan. README with actual scope, architecture, evidence, AI tool disclosures and limitations. Record under-180s video, verify signed-out playback, submit by official deadline with team approval. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.


