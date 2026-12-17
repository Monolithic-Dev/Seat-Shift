# SeatShift | 05 Engineering, security and operations

Version 0.9 · 8 December 2026 · Planning only. No source repository, code, test fixtures, or cloud resources before 17 Dec 08:00 IST. This document governs the authorised build, not a phase-wise implementation spec. Scope from [product](01_PRODUCT_REQUIREMENTS.md), [technical architecture](02_TECHNICAL_ARCHITECTURE.md), [AWS](03_AWS_CLOUD_ARCHITECTURE.md), [intelligence](04_INTELLIGENCE_AND_EVALUATION.md). Sources: [official rules](https://www.wemakedevs.org/aws/winter/rules), [IAM best practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html), [OWASP API Top 10](https://owasp.org/API-Security/), [OWASP GenAI](https://genai.owasp.org/), [WCAG](https://www.w3.org/TR/WCAG22/). Controls proposed, not implemented or certified.

## 1. Engineering standards

Python 3.12, uv with pyproject/uv.lock, Ruff lint/format, Pyright or mypy strict for domain/application boundaries, pytest/Hypothesis. FastAPI/Pydantic v2 strict models and Mangum for Lambda v2. Pin OR-Tools stable release after runtime import and solver test, document native dependencies and wheel architecture. TypeScript strict/no implicit any, Node 22 compatible Vite, pnpm with exact packageManager and lock, ESLint/Prettier or Biome selected once; Vitest/Testing Library, Playwright. Keep one JS package and one Python distribution unless actual need. No Alembic in DynamoDB; schemaVersion and backward-read/migration policy instead. DuckDB optional evaluation only. Review resolved licences and transitive dependencies. No prebuilt submission-project code, lockfiles or generated app before authorised start.

Design rules: pure domain functions; immutable snapshots; explicit dependency injection; no mutable singleton event state; no catch-all swallowing errors; central request error mapping; no synchronous sleep/retry that exhausts deadline; cancellation safe; prefer small cohesive modules over unnecessary services. Strict DTOs at every ingress including stored record re-read. Document complex mathematical invariants in code. Naming: snake_case Python, camelCase JSON/TS, explicit enums; IDs not array indexes. Test edge cases before integration. UI never simulates server results. Accessibility and error states part of Definition of Done. All actions have real handlers or absent; no fake buttons or completion. Use licensed fonts/icons, no copying proprietary designs. Avoid unreviewed external scripts or third-party analytics.

### Git governance

Repository created during authorised window only. Maintain README, CLAUDE.md, PROJECT_STATUS.md, CONTRIBUTING, SECURITY, LICENSE, CHANGELOG, PRIOR_WORK_AND_AI_DISCLOSURE, .env.example with nonsecret placeholders. Use protected main where feasible, short focused branches (feat/domain-contracts, feat/solver-verifier, feat/workspace, feat/aws-deploy, test/evaluation, fix/integration, docs/release), no branch-per-file or fabricated history. Two members review critical changes, merge small PRs early. Conventional commits e.g. `feat(solver): add bounded repair search`, `test(commit): cover competing head writes`, `fix(ui): preserve retry key on timeout`. Each commit corresponds to actual work; correct history transparently; never manipulate timestamp or authorship. Avoid rebasing shared branches or force-push; revert bad merged commit with review. Public repo secret scan before publishing and again before submission; rotate leaked secrets immediately, history removal not sufficient. Use GitHub branch rules if available, record review limitations for emergency fixes.

PR template fields: requirement IDs, objective, changes, architecture/API/schema impact, screenshots for UI, actual test command/results, cloud evidence if applicable, security/privacy, limitations, rollback, reviewer. Merge policy: lint/types/unit tests green, relevant integration/contract tests, reviewer checks critical invariants, no unresolved high severity security issue. Do not claim cloud tests via mocks. Update PROJECT_STATUS with actual completed requirements, blocked, evidence, cost, known defects and next action. Keep PR review efficient; no lengthy process that endangers integration. Release tag after freeze and reproducible build; retain previous tested image and web build.

## 2. CI/CD and quality gates

```mermaid
flowchart LR
 A[Focused branch / PR] --> B[Frozen installs]
 B --> C[Format / lint / types]
 C --> D[Unit + property + contract]
 D --> E[Web build + browser smoke]
 E --> F[Dependency / secret checks]
 F --> G[Review and merge]
 G --> H[Manual reviewed SAM deployment]
 H --> I[Actual cloud E2E + evidence]
 I --> J{Release gate}
 J -->|Pass| K[Tag / submit]
 J -->|Fail| L[Revert / fix / reverify]
```

Fast CI on every PR: `uv sync --locked`, `uv run ruff check`, `uv run ruff format --check`, `uv run pytest` plus selected type checker; `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. These are intended commands after scripts are created, not executed now. Contract check: compare OpenAPI generated by implementation to planning spec semantically; route/schema differences reviewed, regenerate TS types, validate examples and reject unknown fields. Planning contract uses OpenAPI 3.1/JSON Schema 2020-12. Use a pinned validator during build. Integration pipeline: local DB emulator, API v2 event via SAM, Playwright controlled fixture environment; mark mock vs cloud clearly. Cloud smoke only on approved release and manual environment, no deployment on forks or untrusted PR. OIDC only if configured with exact repo/ref/environment trust; otherwise approved local short-lived CLI session for deployment. No static cloud secrets in CI. Dependency scanning via appropriate tools (pip-audit, pnpm audit, image scan if supported), secret scanning via gitleaks or available equivalent; triage severity and exploitability, no false “zero vulnerabilities”. Lock images by digest and actions by commit where feasible. Keep CI under minutes, do not run whole benchmark on every PR.

### Test strategy and release evidence

[Canonical test matrix](matrices/test_matrix.csv) maps all 24 requirements, layer, expected behaviour and evidence path. All P0 mandatory behaviours verified before submission; numerical research targets reported as targets, not forced pass. Test pyramid: many pure tests, property tests, repository contract tests, browser core workflows, real AWS smoke and concurrency. Explicitly test actual backend network response, persisted state and AWS logs rather than just UI rendering. Fixtures synthetic only after start.

| Layer | Cases | Evidence |
|---|---|---|
| Domain | IDs, invalid enum/weights, duplicate seats, blocked seat, cancellation removes rules, arrivals, no-op, empty guests, unsupported rules | pytest output, failing seed on property failure |
| Solver | tiny exact oracle, 1/5 and 2/0 example, locked conflict, hard pair, bounded deadline, partial, MODEL_INVALID, same budget fairness | raw CP statuses, test output |
| Verifier | corrupted metadata, missing/extra guest, duplicate seat, inaccessible, invalid lock, capacity, soft cost recomputation | mutation/property tests, no invalid exposed |
| API | strict input, byte limits, error envelope, cursor, owner auth, idempotency key, expiry, 202 polling | contract tests, HTTP traces redacted |
| Persistence | real DynamoDB two racing commits, repeat key, changed payload, admission race, stale draft publish, logical TTL | consumed capacity and transaction evidence |
| Export/lifecycle | exact revision, digest, safe CSV, private URL expiry, cross-owner denial, deletion/export race, resumable cleanup | S3 object metadata, negative tests |
| Browser | login→sample→edit→publish→solve→compare→commit→history→export; stale and conflict branch; resize/keyboard | Playwright traces and screenshots |
| Cloud | actual Lambda with native wheel, API auth, DynamoDB writes, S3, logs, cost quota, cold/warm | region, stack ID, image digest, request IDs |
| Security | token expiry/issuer/scope/type, forged owner, XSS/CSV injection, payload abuse, log review, dependency audit | redacted reports |
| P1 optional | model schema, prompt injection, ambiguous IDs, quota, disabled fallback | actual model metadata and tests, no fake call |

Fault injection: simulate network lost after successful commit and verify same key replays; lost solve response poll known UUID; expire lease and ensure no duplicate recompute; transaction conflict on quota; S3 denial leaves published revision intact; malformed stored option must fail closed. Use direct test-only hooks isolated from release, not public endpoints. Cloud test accounts A/B, synthetic data; after tests cleanup only owned resources. Accessibility manual keyboard and automated axe if available; check 390/768/1440, focus and no page overflow. No claim compliance solely from automated scan. Performance measurement in doc 04; actual p95 and known feasible coverage determine supported cap. Test reports include command, start/end, environment, commit, status and raw output; never fabricate. Evidence directory planned `evidence/tests/Txx/`, `evidence/cloud/`, `evidence/eval/`, `evidence/screens/`; avoid publishing secrets/account identifiers as appropriate.

## 3. Threat model and security controls

Assets: immutable snapshots, synthetic guest/seat facts, candidate evidence, authentication tokens, deployment permissions, budget, source repository, evaluation integrity. Actors: malicious browser, compromised demo account, accidental operator, dependency compromise, P1 adversarial input. Trust boundaries browser/API, JWT issuer, Lambda/runtime role, DynamoDB/S3, optional Bedrock profile, CI/deploy. No external user-provided URL, remote tool, executable code, shell command or raw uploaded binary needed.

```mermaid
flowchart TD
 subgraph Untrusted
 B[Browser / CSV / optional text]
 end
 B -->|TLS + bounded typed input| G[Gateway JWT and throttle]
 subgraph Trusted
 G --> A[Owner checks + strict schemas]
 A --> C[Atomic quota / application]
 C --> S[Solver untrusted candidate]
 S --> V[Independent verifier]
 V --> T[Conditional DB commit]
 T --> E[Private export]
 end
 A -. synthetic P1 .-> M[Bedrock model output untrusted]
 M -. typed proposal only .-> A
 O[Operator / CI] -->|Short-lived deploy role| Trusted
```

| Threat | Severity | Control | Residual / verification |
|---|---|---|---|
| BOLA cross-owner access | Critical | owner from validated access token; key scope every route, no caller-supplied owner | test two accounts all event/solve/rev/export paths |
| Forged JWT / ID token | High | issuer/audience/scope/access token checks, expiry, controlled accounts | issued token can remain valid until expiry; disable account/API incident |
| Solver denial of service | High | request/rule/seat limits, atomic quotas, deadline, gateway throttle, private users | cloud bill not hard cap; monitor and emergency disable |
| Concurrent/stale commit | Critical | durable idempotency, expected revision transaction, reverify stored candidate | race tests real DynamoDB |
| Incorrect mathematical output | Critical | independent verifier, no silent relaxation, proof status | scope limited to declared rules, venue facts user responsibility |
| CSV formula injection / XSS | High | safe export prefix, quote cells, React text rendering, no dangerouslySetInnerHTML, CSP | spreadsheet clients differ; negative tests |
| Sensitive data in logs | High | synthetic-only, no payload/token/URL logging, redact operator output | inspect logs before public evidence |
| Public storage / leaked URL | High | S3 block public, TLS, short expiry, auth before sign, no caching | bearer URL can leak until expiry; avoid sharing |
| Supply chain | High | pinned locks, scans, minimal deps, review native wheel/license | transitive vulnerabilities possible; triage |
| Prompt injection P1 | Medium-high | no mutation tools, typed schema, allowlist IDs, confirmation, input/output caps | model not trusted, disable if unreliable |
| Unexpected cloud spend | High | admission cap, credits/pricing review, alerts, controlled auth | delayed billing; owner approval and teardown |
| Deletion race | High | tombstone before cleanup, conditional head checks, repeated sweep | already issued URL may survive until deletion/expiry |
| Evidence manipulation | High | actual logs/metrics, dataset hash, chronological commits, independent review | no selective reporting; audit |

Privacy and retention: P0 explicitly synthetic, no real guest/contact/health data. Use aliases, no demographic constraints, no collection beyond required seating facts. Avoid logging event title/aliases, sign URLs, raw token or rule text; correlation hashes not anonymity promise. Data stored in approved region, Amplify CDN and optional APAC profile not India-only guarantee. Exports 7d lifecycle, candidate validity 24h explicit, logs 7d, revisions until event delete/teardown. TTL not instantaneous; event deletion blocks access immediately after tombstone, cleanup bounded and repeated, no backup-erasure claim. No backups of real data. Future production requires data classification, consent/lawful basis review, jurisdiction-specific assessment, access audit, export/deletion policy, tenant isolation, DPA; not current legal compliance claim.

## 4. Reliability and runbooks

Failure taxonomy: validation/nonretryable 400/422; auth 401/403; nonowned 404; stale/idempotency/expiry 409; quota 429; backend transient 503; verifier failure 500 and stop release; domain INFEASIBLE/UNKNOWN are 200 results. Client never auto-retries mutations with new key; same key recovery, GET bounded retries. No indefinite retry, no assumption all AWS services always available. Fail closed when verifier, auth or counters fail. No fallback to fabricated results. Prior published revision remains until atomic commit. Backward compatibility: schemaVersion=1, reject unsupported future versions, no destructive migration during competition; change contract with ADR + tests; rollback only compatible app release.

| Incident | Immediate action | Recovery and evidence |
|---|---|---|
| Invalid returned plan | disable solver/commit, preserve evidence, notify team | reproduce with synthetic fixture, fix verifier, all hard tests + cloud rerun before enable |
| Quota/billing spike | stop P1 and nonessential workloads, restrict accounts, owner review | inspect counters/logs/bill, lower caps or kill switch; don't delete data without approval |
| AWS outage or auth denied | show honest unavailable state, preserve published plan | retry bounded, use approved fallback, document actual failure |
| Leaked credentials | revoke/rotate, restrict deployment, inspect CloudTrail where available | remove public exposure, audit usage, no reuse of secret; Git history cleanup secondary |
| Corrupted/unsupported schema | disable writes, preserve immutable records | redeploy compatible image or reviewed migration; no arbitrary overwrite |
| Timeout on save | retry same key, inspect receipt and head | if committed return same revision, else report uncertain; do not create new write |
| Frontend regression | rollback last tested static artifact, retain API compatibility | smoke core path at all viewports, capture actual screenshots |
| Export failed | keep revision, retry exact revision export | private S3 verification, compare SHA-256 |

Operations: owner monitors native Lambda duration/invocations/errors/throttles, API latency and statuses, DynamoDB consumed capacity, export errors, solve status counts, verifier rejection and commit conflict. Use redacted JSON logs; requestId trace across API/use cases, no external observability vendor required. Collect real cost data twice daily. Set log retention 7d, no high-cardinality paid metrics by default. Use short-lived roles and no root daily. Release rollback: stop deployment, identify previous tested image/web build, review CloudFormation change set and stateful resources, redeploy compatible version, rerun auth/solve/commit/export smoke. Do not restore old database over current head for app rollback. Teardown per doc 03. No stated uptime/RTO guarantee; enterprise backups/PITR, restore drill and regional failover later. Explicitly note operational risks at submission.

## 5. Definition of Done / integrity

A requirement is done only with implementation, test, evidence and review; statuses planned, implemented-unverified, verified, partial, blocked, deferred, failed. All R01–R21 need actual evidence; reduced supported cap clearly communicated; optional R22–R24 only if tested. Record prior-work and AI disclosure component/source/version/licence/date/modifications/actual contributor and commit. AI tools allowed under rules but disclose actual use. No pre-window code or fixtures; no fabricated commits, test reports, screenshots, metrics or AWS usage. Public README documents setup, architecture, tests, results and limitations, credits, team contributions, video link; verify from clean checkout in build window. Final independent audit later, not presumed done here. General doc approval before phase specifications.
