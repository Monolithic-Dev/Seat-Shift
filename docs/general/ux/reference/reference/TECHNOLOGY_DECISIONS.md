# SeatShift — Technology decisions and engineering standards
**Stage 08 | Code Blooded | 8 December 2026 | v1.0 | Proposed architecture baseline**

This is a planning-level architecture decision record (ADR) package for approved SeatShift V2, not code or a general PRD/TRD. It retains the Stage 07 problem, verified repair frontier, independent validator, revision/commit and evaluation requirements. [AWS feasibility](AWS_TECHNOLOGY_FEASIBILITY.md) specifies service limits; [cost plan](AWS_COST_AND_RESOURCE_PLAN.md) specifies budget gates. No project-specific implementation until 17 Dec 08:00 IST; no paid provisioning without approval.

## 1. Decision summary

| ID | Decision | Selected | Priority | Reopen if |
|---|---|---|---|---|
| ADR-01 | System structure | modular monolith, one image | P0 | solver starvation or persistent timeout |
| ADR-02 | Runtime/build | Python 3.12, uv, AL2023 x86 | P0 | native ABI/import fails |
| ADR-03 | API | FastAPI/Pydantic 2/Mangum | P0 | event adapter incompatible |
| ADR-04 | Optimisation | OR-Tools CP-SAT 9.15.6755 candidate pin | P0 | verified wheel or correctness failure |
| ADR-05 | Frontend | React + TS strict + Vite | P0 | framework build failure, simplify |
| ADR-06 | Workspace | pnpm, lockfile, Node 22 LTS >=22.13 | P0 | dependency engines require newer supported LTS |
| ADR-07 | Design and seat map | Tailwind, selected shadcn/ui primitives, SVG | P0 | accessibility/performance failure |
| ADR-08 | State/contracts | TanStack Query, React Hook Form, Zod, OpenAPI-generated TS | P0 | excessive glue; use fetch + typed contracts |
| ADR-09 | Storage | DynamoDB, S3 | P0 | owner access or transaction gate fails |
| ADR-10 | Identity | Cognito + PKCE JWT | P0 | cannot create or sign in |
| ADR-11 | Local environment | Uvicorn + ExtendDB gated, DynamoDB Local fallback, SAM | P0 | emulator contract mismatch |
| ADR-12 | AI | deterministic primary; optional Bedrock Nova Lite | P1 | P0 done and model passes readiness |
| ADR-13 | Orchestration | synchronous bounded solve | P0 | reliable measured cap inadequate |
| ADR-14 | Deploy/IaC | SAM/CloudFormation, ECR, Amplify Hosting | P0 | account service constraints |
| ADR-15 | Telemetry | standard logs/metrics, optional Powertools | P0 | missing diagnostics, add narrowly |
| ADR-16 | Testing | pytest, Hypothesis, Vitest, Playwright | P0 | test tooling incompatibility, preserve checks |
| ADR-17 | Data analysis | Python csv/json, optional DuckDB | P0/P1 | benchmark output volume warrants SQL |
| ADR-18 | Security and operations | least privilege, scanning, budget controls | P0 | mandatory blocker cannot be remediated |

Selection criteria: correctness and feasible end-to-end delivery first, developer experience, deployment fit, cost, licensing, evidence and maintainability. Team familiarity is a useful tiebreaker, not evidence of superiority. Alternatives evaluated by the specific job; no false precision of framework speed rankings. Versions other than documented compatibility anchors are to be resolved and pinned during authorised build. Stable releases only. This does not claim an installation or dependency compatibility test has passed.

## 2. Architecture and backend decisions

### ADR-01 — Modular monolith

Context: small team, tightly coupled solve/verification/commit workflow. Separate pure optimisation from infrastructure at module boundaries, not network boundaries. Serverless application is one deployable container plus a static frontend and managed services. Alternative microservices increase shared contract coordination, network failure, auth and CI overhead. EC2 or Docker Compose on VM allows longer processing but requires uptime, patching, HTTPS and idle compute; Fargate supports long native workloads but unnecessary task scheduling/egress. Lambda's short synchronous route is appropriate if measurable. A future dedicated worker can reuse same container/core. No Redis, message broker, Kubernetes or service mesh P0. Trade-off: one slow solve may compete with other endpoints; measure and split configuration only if needed.

### ADR-02 — Python and uv

Use Python 3.12 (not necessarily newest) with `requires-python = ">=3.12,<3.13"` for MVP compatibility and `.python-version`, `pyproject.toml`, `uv.lock`. PyPI shows OR-Tools stable 9.15.6755 has CPython 3.12 manylinux x86_64 wheels; AL2023 glibc 2.34 is newer than wheel's 2.27/2.28 target. This is compatibility evidence, not execution. Avoid 10.0 RC and do not use latest Python just for novelty. CPU solver needs no CUDA. x86 selected for consistent laptop/CI/container baseline; arm64 also has published wheels, benchmark later with actual price-performance. Python packaging alternatives pip + requirements, Poetry, Conda: pip works but manually managing resolution/lock is slower; Poetry has overlapping functionality; Conda adds image complexity. uv handles locking, environment and sync; export locked production requirements into Lambda task root in image, no copying .venv across platforms. Source [T1–T3].

Use `uv sync --locked` in CI and `uv run` for tests, install dependency groups `dev` and optional `ai` separately. Generate SBOM from lock/export where supported. Avoid running `uv lock --upgrade` in every build. Pin uv version, Python image digest and hash of package manifest. Do not automatically permit source builds of native solver when wheel missing; use `--only-binary` for relevant packages, fail explicitly and resolve stable compatible pin. Verify licenses and all bundled native dependencies.

### ADR-03 — FastAPI/Pydantic/Mangum

FastAPI supports Pydantic schemas and OpenAPI; useful for strict typed boundary and local Uvicorn iteration. Mangum adapts ASGI to API Gateway HTTP API v2. Alternative AWS Lambda Powertools Event Handler offers direct event routing, fewer ASGI layers and AWS utilities; reasonable fallback if adapter fails. Flask lightweight but requires more schema/contract work; Django full ORM/admin not needed; Go or Node backend creates Python solver IPC or alternative solver integration; not justified. Python synchronous CPU-bound solver should not block an async event loop on a general server: use a sync route or controlled thread offload; Lambda one request at a time per environment. Do not start Uvicorn in Event Function image. Handler is Mangum adapter, explicitly set lifespan handling only if verified, reuse SDK clients at module level; never keep mutable per-user state across invocations. Use Pydantic v2 strict field validation, forbidden unknown fields for rules and explicit error schema; ensure strict integer bounds, canonical IDs, unique relationships, negative weights rejected. Runtime `boto3` version pinned with dependencies to avoid SDK drift. [T4–T6].

Adapter acceptance: event v2 path, query, claims, base64 encoding, response headers and CORS; health, solve, commit routes on local Uvicorn, SAM and live gateway; error mapping 400/401/403/404/409/413/422/429/503, consistent envelope with safe message and request ID. No backend exception stack in response. FastAPI's docs optional local-only; no schema with secret examples public. Use server-side verified JWT claims, never trust test header in cloud.

### ADR-04 — Optimisation and algorithm architecture

CP-SAT suited to binary assignment and integer constraints with logical relations. `x[g,s]` one-hot for allowed guest/seat pair; at most one guest per seat; lock and accessibility filters; hard group pair compatibility; weighted soft penalties nonnegative integers. At 200x200 worst-case ~40k assignment booleans before rule encoding; pairwise expansion can be much larger. Filter unusable seats and disallowed assignments, derive table membership indicators to avoid seat-pair explosion. Avoid giant penalty coefficients for hard constraints. Movement counts relative to published seat ID, new guests excluded. Anchor minimum movement solve; epsilon-constraint preference optimisation under explicit budgets; nondominated filter and tie-break on movement when feasible. Independently recalculate both objectives; no proof of global optimality unless solver certifies, no inference from timeout. For tiny cases brute force oracle. Bounds and statuses persisted. Hints based on unchanged assignments optional, no assumption of improvement. [T7].

| Alternative | Strength | Why not primary |
|---|---|---|
| Greedy local repair | fast, interpretable | can miss feasible repairs; baseline |
| Hungarian/min-cost flow | efficient for independent costs | coupling between guests and rules breaks simple matching; baseline where applicable |
| MILP (HiGHS/SCIP) | exact linear constraints and bounds | comparable option, more modelling work; benchmark post-MVP |
| Timefold | established planning and non-disruptive replanning | strong baseline concept, JVM integration/heuristics not needed for selected approach |
| Z3/SMT | satisfiability and symbolic reasoning | less direct choice for weighted seating optimisation, useful tiny oracle |
| LLM-generated seating | natural-language interaction | no guaranteed constraints or optimality, never authoritative |

Google OR-Tools Apache-2.0 core; native bundled libraries may differ, verify license files at pin. Epsilon-constraint approach and existing Timefold replanning not novel; our hypothesis is workflow and decision quality. Full Stage 07 benchmark preserved: greedy, full replan, weighted CP-SAT, strong epsilon-constraint baseline, independent exhaustive tiny oracle. Use equal time/CPU and fixed seeds, split by scenario family, report failures and partial statuses. [T7,T8].

## 3. Frontend and user experience decisions

### ADR-05/06 — React, TypeScript, Vite, pnpm

Vite static SPA is a natural fit for planner interactions, no SSR requirement. Next.js static export also viable but server-only features unavailable in static mode; using SSR adds deployment complexity. SvelteKit/Vue/Nuxt are credible UI frameworks but no specific evidence of advantage for this small workflow. React documented component model, TypeScript strict mode to prevent shape/nullable errors. Vite docs require Node >=20.19 or >=22.12 (as reviewed); Node 22 LTS patched >=22.13 aligns with pnpm installer guidance. pnpm docs list 12 current line; select a stable exact compatible release on build day (may use validated pnpm 11 if native CLI/CI issue), record `packageManager` and lockfile. npm and Yarn are valid but choose one; no mixing npm lockfiles. `pnpm install --frozen-lockfile` in CI. No Turborepo/Nx needed for one web application and one Python workspace. [T9–T12].

### ADR-07 — UI primitives and SVG

Use Tailwind semantic tokens + selected shadcn/ui primitives; copy/import only needed licensed components, audit dependency versions and accessibility. Alternative Material UI/Ant Design offers rich components but heavy default visual identity; raw CSS is lean but slows coherent design; use CSS for layout/animation regardless. No need to create separate design system framework. Motion CSS and optional small animation lib if core works; respect `prefers-reduced-motion`. Premium means clear typography, careful spacing, functional states and a compelling core workbench, not gratuitous hero animation. Full UX stage follows; no UI assets created now. [T13].

SVG for seat map: stable logical viewBox, table groups, semantic accessible names and keyboard interaction, pan/zoom CSS or bounded transform; text/list view for screen reader and narrow viewport. Canvas/Konva/PixiJS appropriate for thousands of objects but accessibility and hit testing overhead for <=200 seats. D3 not needed for simple frontier scatter; use SVG chart with labelled points and accompanying table. No interactive decorative seat button without actual action. Never rely solely on color for accessibility/locked/moved state. Explicit loading, partial, infeasible, unknown, validation error, stale save, export failure. Do not infer accommodation needs from guest names. P0 is workspace and core actions; landing/profile/account editing only if tied to approved requirements and time. Accessibility checks: keyboard-only solve/compare/commit, focus recovery, contrast, mobile width, semantic table of moves, reduced motion.

### ADR-08 — State management and shared contracts

TanStack Query for fetching owned event snapshots, mutation lifecycle, invalidation after commit; stale response guard keyed by base revision and change digest. No optimistic publication: show pending, only update head on server acknowledgement. React local state for current draft/map selection. Zustand optional if deeply shared editor state becomes painful; Redux Toolkit unnecessary here. React Hook Form + Zod for instant feedback; backend schema authoritative. Generate TS types from FastAPI OpenAPI (`openapi-typescript` or equivalent) using locked tool; validate contract diff in CI. Zod handles local editing constraints not encoded in OpenAPI, do not independently redefine solver semantics. No browser trust of candidate ID hashes, metrics or hard validity. `fetch` wrapper handles token, timeout and normalized error; don't auto-retry mutating operations with new key. [T14].

## 4. Data, storage and auth decisions

### ADR-09 — DynamoDB and S3; why not Alembic?

DynamoDB On-Demand fits owner/event key-based reads, immutable revisions, conditional updates and transactions. Access patterns limited, no relational joins or cross-event analytics in operational product. S3 stores generated CSV/JSON evidence, not canonical mutable plans. Store each candidate/revision independently; item cap 200 KiB app budget (400 KB AWS limit). Explicit JSON `schema_version` and migration functions for compatible read paths, use SAM for resource changes. TTL expiry not immediate; logical expiry check required. Hash normalized content, typed snapshot not arbitrary blob. Avoid table scan for list view and PII in object keys. Details in feasibility report.

| Alternative | When appropriate | Decision |
|---|---|---|
| PostgreSQL + SQLAlchemy + Alembic | relational reporting, complex joins, richer tenant workflows | future if justified; not needed for DynamoDB MVP |
| Aurora Serverless / RDS | managed relational engine | connection management, compute/storage minimums and IAM/network setup risk |
| SQLite | offline single-device app | local testing only; Lambda filesystem not durable/shared |
| DuckDB | analytical benchmark aggregation | not multi-user transactional application DB |
| Redis/Valkey | caching or rate limiting at scale | no required P0 hot-path benefit; extra service |

Alembic is specifically a SQLAlchemy relational migration tool [T15]; introducing SQLAlchemy/Alembic for DynamoDB would be inappropriate. If production later needs SQL, evaluate a separate ADR and explicit migration, not dual-write during hackathon. 

### ADR-10 — Cognito

Use OAuth code + PKCE, public client, controlled admin users, custom access scope, JWT API authorizer and owner checks. Cognito Lite/classic hosted UI proposal, no public self signup or phone SMS, no account recovery custom implementation. `oidc-client-ts` or Amplify Auth client module only if compatible with custom scopes and exact PKCE flow; do not install full Amplify backend framework just for login. External Auth0/Supabase/Firebase can be credible but add provider dependency, account/terms and cross-service configuration; own JWT auth would require password handling, rotation and risk. Gateway authorizer cannot replace object authorization. In-memory tokens preferred, short-lived; refresh according to SDK and logout state; callback exact and allowlist. OIDC CSRF state/nonce and PKCE validation handled by maintained client. Use scopes and token_use checks. API no secret in client. Source [T16].

### ADR-11 — Local development

AWS now recommends ExtendDB for new local DynamoDB tests. ExtendDB 1.0 announced Nov 2026, Apache-2.0 AWS-maintained, dev image SQLite-backed, signed HTTP, no external DB. Treat as a new technology gate rather than blind substitution. Test same repository contracts (conditional updates, transaction failures, duplicate commit, pagination, schema item sizes) in ExtendDB; DynamoDB Local fallback is established downloadable emulator. Both local only and not proof of real IAM, quotas, cost or concurrency. `DynamoDB Local` has Java dependencies but Docker image hides them. In-memory fakes for unit tests, no fake evidence in demo. Local S3 adapter files in temp dir, real AWS integration separate. SAM local emulates runtime and event API; auth test fixtures only; actual Cognito JWT path live. Docker Compose useful for local endpoint and app only, not production orchestration. No paid LocalStack licence requirement. [T17].

## 5. AI, orchestration and AWS integration

### ADR-12 — Optional model assistance, no model dependency

Use direct Bedrock Converse for one extraction proposal. Nova Lite model card supports client tools but not native structured outputs. Its Mumbai APAC inference profile can route to other countries; only synthetic labels, never personal data. Model access on first invocation conditional; no API key in source, execution role scoped to approved profile and destination model resources. Nova 2 Lite Mumbai global only, no default selection. Claude, Ergo, local LLMs are possible but no demonstrated advantage for bounded typed extraction and cost. Do not download model weights or use GPU. Pydantic schema and deterministic supported-rule validation, user confirmation, reject unknown references. No automatic conversion of hard accessibility to soft preference. Template deterministic explanations primary. Model never sees entire guest list or executes solver/commit. [T18].

| Option | Appropriate when | Decision |
|---|---|---|
| Direct Converse | single extraction/classification | first P1 option |
| Strands Agents SDK | clarification with bounded read-only tool loop | optional if demonstrated value, 2 turns maximum |
| LangGraph | complex stateful graph and branching | too much orchestration for one rule draft |
| PydanticAI | typed model output, validation/retries | credible but additional adapter, no required advantage |
| AgentCore Runtime/Gateway/Memory | managed scalable long-lived agent platform | not required for short stateless call |
| Bedrock KB / OpenSearch / pgvector | evidence corpus retrieval | no corpus, no vector search problem |

No agentic claim for a single deterministic function or direct LLM call. Optional P1 must pass held-out extraction tests (supported enum, ID correctness, hard/soft distinction, abstention), cost and latency cap, and actual UI confirmation. Disable on AccessDenied/throttle or malformed outputs, manual editor remains complete. No autonomous seating or external tool execution. [T19].

### ADR-13 — Workflow orchestration

Synchronous bounded solver until measured failure; one request, multiple bounded solver calls, verifier and persisted candidates. Shared wall budget; do not configure each solve for entire timeout. If event complexity exceeds reliable cap reduce scale first, drop P1. SQS + Lambda jobs only if core requirement cannot meet 30s gateway; implement idempotency, stranded job reconciliation, DLQ and polling; avoid Step Functions unless actual multi-stage durability needed. Step Functions Standard suitable for human wait/complex retries, Express cheaper for some high-volume workflows but different semantics, neither needed for P0. EventBridge routing not a replacement for a queue; SNS notification not required because guest communications outside scope. No WebSocket infrastructure. [T20].

### ADR-14 — Hosting and IaC

SAM CloudFormation, image package with ECR, same region. Alternative CDK high-level constructs in TS/Python but bootstrap and synthesis toolchain; Terraform/OpenTofu useful cross-cloud but state management and providers, no need. Use one declarative template for backend, parameterize origins, IDs, environment, resource prefixes and limits. Amplify static hosting (manual deployment first) can be managed separately with documented app ID, branch and exact teardown; no Amplify Gen 3 bundle, no SSR. Alternative S3 private origin + CloudFront OAC (more setup, invalidations); never public writable buckets. Host app via static assets, no extra backend server. No production domain required. Build assets once per release, record hash, browser reload SPA route; use exact callback origin from hosting. ECR tag/digest and rollback. CI PR required tests; deploy manual approved change set, optional restricted GitHub OIDC later. [T21].

## 6. Observability, quality and security decisions

### ADR-15 — CloudWatch and structured logging

Use Python logging JSON, request ID correlation, bounded fields, logs retention 7 days and standard Lambda/API/DynamoDB metrics. AWS Powertools logger/metrics helper optional; avoid adopting full suite if code simple. CloudWatch native sufficient; OpenTelemetry useful when services distributed, optional instrumentation later. No Grafana/Prometheus server, Datadog/New Relic subscription, paid tracing or dashboards by default. Capture solver elapsed, cold/warm, billed memory duration, status and verified options count, commit conflict, throttle; no raw data. Low-cardinality metrics only, cost review. CloudWatch alarms only where needed, email budget alert. [T22].

### ADR-16 — Test stack and verification matrix

| Level | Tools | Key checks |
|---|---|---|
| Static | Ruff, Pyright or mypy (select Pyright initially), TypeScript tsc, ESLint or Biome (select one) | format/lint/types, no unused dependencies |
| Unit | pytest, Hypothesis | solver verifier independently, objective, status, boundary, tiny oracle |
| Contract | Pydantic/OpenAPI snapshot + generated TS | schema drift, unknown fields, errors, auth claims |
| Repository | pytest against local adapter and real DynamoDB separate marker | conditional writes, atomicity, stale and concurrent race, TTL logical expiry |
| UI unit | Vitest, Testing Library | loading, error, selection, accessible controls |
| Browser | Playwright + axe-core where practical | real workflow, keyboard, mobile, failure states, signed-in/unauthorized |
| Cloud | AWS CLI + boto3 integration + browser | actual Lambda solve, Cognito auth, commit, export, CloudWatch metrics |
| Security | pip-audit, pnpm audit, secret scanning (Gitleaks), Trivy or ECR scan | dependencies, image, config; document unresolved vulnerabilities |
| Benchmark | fixed seed scripts, csv/json, optional DuckDB | paired equal-budget comparison, raw outcomes, p95 and failure rate |

Hypothesis property tests use small generated instances after start; independent validator must catch deliberately tampered candidate. Don't derive validator by calling solver. Benchmark 50 scenarios plus tiny exact enumeration, fixed split from Stage 07. Browser e2e tests local deterministic fixture as quick CI, separate real cloud smoke required; do not count mocks as deployment proof. CI no cloud creds by default; explicit integration marker/manual run. Avoid parallel cloud tests causing cost/throttles. Report actual evidence, not coverage number alone. [T23].

### ADR-17 — DuckDB for evaluation only

Use ordinary Python CSV/JSON for raw results; optional DuckDB read_csv/read_parquet and SQL aggregation to compare solver status, movement, penalty, latency, cost and scenario families. DuckDB useful for analytic queries and reproducible summary, not application database or concurrent transaction server. For 50 scenarios Python stdlib may suffice. Do not add pandas/Polars/DuckDB all together; choose one optional analytic dependency in dev/benchmark group; no shipping in Lambda. If DuckDB adds installation friction, produce same metrics using CSV statistics; record quantile method and paired comparison. [T24].

### ADR-18 — Security and privacy

Threat model: malicious browser, cross-owner access, malformed CSV/JSON, oversized combinatorial inputs, stale commit, duplicate retry, compromised dependency, leaked tokens/URL, prompt injection, AWS resource abuse. Controls: owner from validated JWT, schema limits, no unauthorised API writes, least privilege runtime IAM, synthetic data only, private S3/SSE-S3, TLS, log redaction, short-lived credentials, no secrets in Vite env, idempotent commit, explicit budgets and rate limits, dependency lock/scan. CSV injection mitigation, reject arbitrary filesystem paths or user-provided URL fetch, no SSRF need, no `eval`, no execution of model output. Security review OWASP ASVS/API and GenAI guidelines proportionate to product; no security certification. Fail closed on verifier or auth uncertainty. Use AWS-managed encryption default; avoid KMS customer key/secrets manager unless actual secret exists; runtime uses role not keys. IAM deployment separate. Optional model input only synthetic. No real data in screenshots/recording. [T25].

## 7. Proposed repository and dependency boundaries (planning)

```
seatshift/                         # create only after authorised start
  apps/web/                        # Vite SPA; package.json; src/
  services/api/                    # Python package; pyproject.toml; uv.lock
    src/seatshift/
      domain/                      # typed facts, rules, change, plans
      solver/                      # CP-SAT adapter, deadline, frontier
      verification/                # independent checker, no solver calls
      application/                 # solve/commit/export use cases
      ports/                       # repository, clock, storage, optional model
      adapters/                    # DynamoDB, S3, local, Bedrock optional
      api/                         # FastAPI routes, schema, error mapping
    tests/                         # unit, contract, repo
  infra/                           # SAM template, local configuration template
  eval/                            # scenario gen, baselines, manifests, raw results
  docs/                            # approved docs, status, ADR, disclosures
  .github/workflows/               # quality gates, optional deploy
```

No generated code/files from this layout yet. Canonical schema at backend; generated TS types committed or reproducibly generated during event. `pnpm` workspace if multiple JS packages become justified; otherwise single package. Python uv workspace only if multiple Python distributions, avoid unnecessary packaging overhead. Shared domain free of boto3/FastAPI; verifier independent of solver; infrastructure adapters injected in application layer; cloud and local same use cases. No service-specific business logic in UI. This is a proposed directory structure, exact filenames/endpoint contracts in Stage 09/12.

## 8. Compatibility and dependency approval checklist

| Item | Public compatibility evidence | Required verification during event |
|---|---|---|
| Python 3.12 / OR-Tools 9.15.6755 / AL2023 | wheel and runtime docs [T1,T7] | lock resolution; image import + tiny solve |
| FastAPI + Pydantic v2 + Mangum | official API adapter docs [T4–T6] | actual HTTP v2 event, local/remote errors |
| Node 22 >=22.13 / Vite / pnpm | runtime requirements [T9,T12] | pinned engine/package manager, frozen install and build |
| React/TS/Tailwind/shadcn | documented APIs [T10,T13] | peer dependencies, focus and CSS production build |
| boto3/Bedrock optional | model card and Converse [T18] | live call, token count, schema fallback |
| DynamoDB + ExtendDB/DynamoDB Local | AWS docs [T17] | transaction/condition tests live; local mismatch recorded |
| SAM CLI + Docker | AWS docs [T21] | platform, template validate, build/deploy after start |

Pin exact versions after green baseline: `uv.lock`, `pnpm-lock.yaml`, `packageManager`, Python runtime, image digest, SAM/AWS CLI versions, CI actions commit SHAs where feasible. Record licence manifest (component, version, licence, source, modifications, notice obligation), third-party assets and AI coding tools. Common project licence expectations (verify actual resolved versions): OR-Tools Apache-2.0; React/Vite/FastAPI generally MIT; TypeScript Apache-2.0; Pydantic/Mangum generally MIT; uv Apache-2.0/MIT; pnpm MIT; ExtendDB Apache-2.0; DuckDB MIT. Do not treat this list as audited transitive licence report. Ensure fonts/icons/assets are licensed, use local font with allowed redistribution or system fonts. No downloaded proprietary UI assets. Open source library reuse allowed with disclosures; do not copy competing hackathon project.

## 9. Official documentation and follow-up references

Core decision anchors were accessed in this stage; ancillary project docs linked for version/feature checks during build. No blanket verification of every package release or benchmark is claimed.

- T1 [AWS Python Lambda images](https://docs.aws.amazon.com/lambda/latest/dg/python-image.html), [cross-platform glibc](https://docs.aws.amazon.com/powertools/python/latest/build_recipes/cross-platform/).
- T2 [uv lock/sync](https://docs.astral.sh/uv/concepts/projects/sync/), [Docker integration](https://docs.astral.sh/uv/guides/integration/docker/).
- T3 [Python release lifecycle](https://devguide.python.org/versions/), [PyPI OR-Tools](https://pypi.org/project/ortools/).
- T4 [FastAPI](https://fastapi.tiangolo.com/), [Pydantic](https://docs.pydantic.dev/latest/).
- T5 [Mangum](https://mangum.fastapiexpert.com/).
- T6 [Powertools](https://docs.aws.amazon.com/powertools/python/latest/), [Uvicorn](https://www.uvicorn.org/).
- T7 [CP-SAT](https://developers.google.com/optimization/cp/cp_solver), [OR-Tools license](https://github.com/google/or-tools/blob/stable/LICENSE), [assumptions example](https://github.com/google/or-tools/blob/stable/ortools/sat/samples/assumptions_sample_sat.py).
- T8 [Timefold non-disruptive replanning](https://docs.timefold.ai/timefold-solver/latest/responding-to-change/non-disruptive-replanning), [WhyUnsat](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.SAT.2026.39), [Mavrotas epsilon constraints](https://doi.org/10.1016/j.amc.2009.03.037).
- T9 [Vite requirements](https://vite.dev/guide/), [Node releases](https://nodejs.org/en/about/previous-releases).
- T10 [React](https://react.dev/), [TypeScript](https://www.typescriptlang.org/docs/).
- T11 [Next.js static export](https://nextjs.org/docs/app/guides/static-exports), [Vue](https://vuejs.org/guide/introduction.html), [SvelteKit](https://svelte.dev/docs/kit/introduction).
- T12 [pnpm installation](https://pnpm.io/installation), [install lockfile](https://pnpm.io/cli/install).
- T13 [shadcn/ui](https://ui.shadcn.com/docs), [Tailwind](https://tailwindcss.com/docs), [SVG](https://developer.mozilla.org/en-US/docs/Web/SVG), [WCAG](https://www.w3.org/WAI/standards-guidelines/wcag/).
- T14 [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/overview), [React Hook Form](https://react-hook-form.com/), [Zod](https://zod.dev/), [openapi-typescript](https://openapi-ts.dev/).
- T15 [Alembic](https://alembic.sqlalchemy.org/en/latest/), [SQLAlchemy](https://docs.sqlalchemy.org/en/20/), [DynamoDB transactions](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html).
- T16 [Cognito security](https://docs.aws.amazon.com/cognito/latest/developerguide/user-pool-security-best-practices.html), [JWT auth](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html).
- T17 [ExtendDB](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ExtendDB.html), [AWS 1.0 announcement](https://aws.amazon.com/about-aws/whats-new/2026/11/aws-extenddb-1-0/), [DynamoDB Local](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html).
- T18 [Nova Lite](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-lite.html), [Nova 2 Lite](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html), [structured outputs](https://docs.aws.amazon.com/bedrock/latest/userguide/structured-output.html).
- T19 [Strands docs](https://strandsagents.com/latest/documentation/docs/), [AgentCore](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/what-is-bedrock-agentcore.html), [PydanticAI](https://ai.pydantic.dev/), [LangGraph](https://docs.langchain.com/oss/python/langgraph/overview).
- T20 [HTTP API quota](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-quotas.html), [asynchronous AWS pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/patterns/process-events-asynchronously-with-amazon-api-gateway-and-aws-lambda.html), [Step Functions](https://docs.aws.amazon.com/step-functions/latest/dg/welcome.html).
- T21 [SAM](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/what-is-sam.html), [SAM deploy](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference-sam-deploy.html), [Amplify manual](https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html), [CDK](https://docs.aws.amazon.com/cdk/v2/guide/home.html), [OpenTofu](https://opentofu.org/docs/).
- T22 [CloudWatch](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/WhatIsCloudWatch.html), [Powertools](https://docs.aws.amazon.com/powertools/python/latest/), [OpenTelemetry](https://opentelemetry.io/docs/).
- T23 [pytest](https://docs.pytest.org/), [Hypothesis](https://hypothesis.readthedocs.io/en/latest/), [Playwright](https://playwright.dev/docs/intro), [Vitest](https://vitest.dev/guide/), [Ruff](https://docs.astral.sh/ruff/), [pip-audit](https://github.com/pypa/pip-audit), [Trivy](https://trivy.dev/).
- T24 [DuckDB](https://duckdb.org/docs/stable/), [Python csv](https://docs.python.org/3/library/csv.html).
- T25 [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/), [OWASP API Security](https://owasp.org/www-project-api-security/), [IAM best practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html).

**Approval gate:** accept/revise ADR choices before Stage 09. Actual pins, exact interfaces and account readiness remain open. No stack provisioning or implementation completed.
