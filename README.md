# SeatShift

> When plans change, move fewer people.

SeatShift is an event seating-repair system for planners and venue operators. Given an immutable seating snapshot and typed constraints, it searches for bounded repair options, independently verifies every assignment, and explains movement, preference cost, and evidence.

The repository is a modular monolith: a typed Python optimization core, a FastAPI/Mangum service, DynamoDB/S3 adapters, and a Next.js workspace. The current branch includes the core API and frontend implementation. Live AWS deployment, end-to-end cloud evidence, and final release certification remain pending.

## Current status

| Area | Status |
|---|---|
| Domain models and snapshot validation | Implemented |
| OR-Tools CP-SAT solver | Implemented and tested |
| Independent candidate verifier | Implemented and tested |
| Bounded repair frontier | Implemented for bounded synthetic instances |
| Conflict and repair evidence helpers | Initial implementation |
| Synthetic oracle and B0–B3 evaluation harness | Implemented; evidence committed |
| Optional natural-language drafting | Explicitly disabled by default |
| HTTP API, authentication, DynamoDB, S3 adapters | Implemented and locally tested |
| React/Next.js frontend and event workspace | Implemented; full browser/cloud validation pending |
| Live AWS deployment and protected cloud smoke | Pending credentials, SAM CLI, and budget approval |

Passing local tests is not presented as proof of a live cloud deployment, scale target, or competition readiness.

## Product principles

- Published snapshots are immutable; repairs become new revisions.
- The backend, not the browser, is authoritative for validity, feasibility, scores, and revisions.
- Every candidate is independently verified before exposure.
- Timeouts are `UNKNOWN` or partial results, never infeasible.
- Hard constraints are never silently relaxed.
- Development and evaluation use synthetic data only.
- Optional AI can propose typed rules only after explicit confirmation and security review.

## Architecture

```text
React/Vite web app
        │ typed HTTP contract
        ▼
Protected API adapter ── authentication / request validation
        │
        ▼
Application use cases ── solve / verify / commit / export
        │
        ├── Domain models and ports
        ├── OR-Tools CP-SAT solver
        └── Independent verifier and evidence
                │
                ├── DynamoDB authoritative revisions
                └── Private S3 deterministic exports
```

The target cloud boundary uses API Gateway, a protected Lambda container, Cognito, DynamoDB, private S3, ECR, SAM/CloudFormation, CloudWatch, and static hosting. Browser code must never receive AWS credentials or write directly to DynamoDB/S3.

### System context

```mermaid
flowchart LR
    Planner([Planner / venue operator])
    Browser[SeatShift web workspace]
    Identity[Cognito identity]
    API[Protected SeatShift API]
    Solver[CP-SAT solver + verifier]
    State[(Authoritative revisions)]
    Export[(Private exports)]
    Evidence[Evaluation and audit evidence]
    Planner --> Browser
    Browser -->|PKCE sign-in| Identity
    Browser -->|typed HTTPS + access token| API
    API --> Solver
    API --> State
    API --> Export
    Solver --> Evidence
    State --> Evidence
    Export -->|short-lived download| Browser
```

### Personas and user outcomes

| Persona | Need | Trust boundary | Successful outcome |
|---|---|---|---|
| Planner | Repair a disruption without manually reshuffling the room | Browser is untrusted; API owns truth | Reviews verified options and selects one |
| Venue operator | Preserve published history and explain changes | Revision writes are conditional and auditable | Publishes a new revision with evidence |
| Reviewer / teammate | Reproduce the result and inspect limitations | Evidence is tied to commit, seed, and configuration | Re-runs tests and understands what is not proven |
| Platform operator | Operate a protected, bounded service | IAM and deployment are separate from browser access | Deploys, observes, and rolls back a known artifact |

### Primary user journey

```mermaid
journey
    title Repair a seating plan after a disruption
    section Prepare
      Sign in with a controlled account: 5: Planner
      Open an owned event: 5: Planner
      Import or edit a draft snapshot: 4: Planner
      Publish a valid baseline: 4: Planner
    section Repair
      Describe arrivals, cancellations, locks, or preferences: 4: Planner
      Preview local changes without mutating history: 4: Planner
      Request bounded repair options: 4: Planner
      Review status, movement, preferences, and evidence: 5: Planner, Reviewer
    section Commit
      Select a verified option: 5: Planner
      Confirm expected revision and changes: 5: Planner
      Commit a new immutable revision: 5: Planner
      Export the requested revision: 4: Planner
```

The journey describes the target product flow. Only the solver/evidence core
is currently implemented; the sign-in, event, revision, and export screens are
planned API/frontend work.

### Repair process flow

```mermaid
flowchart TD
    A[Published baseline] --> B[Typed disruption / constraint changes]
    B --> C{Validate references and bounds}
    C -->|invalid| D[Return structured issues; do not solve]
    C -->|valid| E[Build immutable working snapshot]
    E --> F[Reserve bounded solve budget and idempotency key]
    F --> G[CP-SAT anchor and preference probes]
    G --> H[Independent verifier recalculates validity and M/P]
    H -->|any mismatch| I[Fail closed; expose no option]
    H -->|verified| J[Return OPTIMAL / FEASIBLE / UNKNOWN / PARTIAL]
    J --> K{Planner confirms option}
    K -->|no| L[Keep baseline; discard working draft]
    K -->|yes| M[Re-read head and verify expected revision]
    M -->|stale/conflict| N[409; preserve draft and require re-preview]
    M -->|current| O[Atomic new revision]
    O --> P[Deterministic private export]
```

### Data and revision lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Published: validate and publish
    Published --> Solving: bounded solve admission
    Solving --> OptionsReady: verified options
    Solving --> Unknown: deadline / unavailable proof
    OptionsReady --> Published: no commit
    OptionsReady --> Committing: explicit selection
    Committing --> Published: atomic revision succeeds
    Committing --> Conflict: head changed / stale base
    Conflict --> OptionsReady: explicit re-preview
    Published --> Tombstoned: delete requested
    Tombstoned --> Deleted: bounded cleanup complete
```

The authoritative state model is designed around immutable published
revisions, conditional writes, durable idempotency receipts, and bounded
cleanup. The current repository does not yet contain those persistence
adapters.

### Trust boundaries and security controls

```mermaid
flowchart LR
    subgraph Untrusted[Untrusted boundary]
      B[Browser]
      U[User input / CSV]
    end
    subgraph Trusted[Trusted application boundary]
      H[HTTP validation + auth context]
      D[Domain and application]
      V[Independent verifier]
    end
    subgraph AWS[AWS managed boundary]
      C[Cognito]
      DB[DynamoDB]
      S3[Private S3]
      IAM[Runtime IAM role]
    end
    B -->|TLS + access token| H
    U -->|bounded typed payload| H
    H -->|validated DTO| D
    D --> V
    H -. issuer/scope checks .-> C
    D -->|owner-scoped conditional writes| DB
    D -->|role-mediated export| S3
    IAM -. temporary credentials .-> D
    B -. never receives AWS credentials .- DB
    B -. never writes directly .- S3
```

### Target deployment topology

```mermaid
flowchart TD
    Commit[Reviewed Git commit] --> CI[CI: locked install, lint, tests]
    CI --> Image[Immutable Lambda image]
    CI --> Web[Versioned static web build]
    Image --> ECR[ECR immutable digest]
    ECR --> Lambda[Lambda x86_64 / Python 3.12]
    Web --> Hosting[Static HTTPS hosting]
    Hosting --> Browser[Planner browser]
    Browser --> Cognito[Cognito PKCE]
    Browser --> Gateway[API Gateway HTTP API]
    Gateway --> Lambda
    Lambda --> DDB[(DynamoDB)]
    Lambda --> S3[(Private S3)]
    Lambda --> Logs[CloudWatch redacted logs]
    IaC[SAM / CloudFormation change set] -. reviewed deploy .-> ECR
    IaC -. reviewed deploy .-> Hosting
    IaC -. reviewed deploy .-> Cognito
```

### Operational process

```mermaid
flowchart LR
    Plan[Plan and ADR] --> Build[Implement on branch]
    Build --> Verify[Unit, property, contract, browser tests]
    Verify --> Review[PR review and CI]
    Review --> Release[Tagged, reviewed artifact]
    Release --> Smoke[Protected cloud smoke]
    Smoke --> Observe[Metrics, logs, cost, evidence]
    Observe --> Rollback{Release healthy?}
    Rollback -->|yes| Record[Record evidence and continue]
    Rollback -->|no| Revert[Stop and redeploy last tested artifact]
```

### Quality and evidence gates

| Gate | Required evidence | Current state |
|---|---|---|
| Domain correctness | Unit and boundary tests | Passed locally and in CI |
| Solver correctness | CP-SAT status plus independent verifier | Present for current core |
| Evaluation integrity | Frozen seed, dev/held-out split, raw output | Present in `eval/results` |
| API contract | Generated client and contract tests | Passed locally and in CI |
| Persistence integrity | Conditional race, idempotency, stale revision tests | Local adapters and DynamoDB contract tests passed |
| Security | Auth, owner isolation, secret scan, dependency review | Local checks and CI passed; live cloud IAM remains pending |
| UX accessibility | Keyboard journey at 390/768/1440 and browser evidence | Browser matrix and axe checks passed in CI |
| Cloud readiness | Image digest, protected smoke, logs, cost and rollback evidence | Pending AWS implementation |

### Non-functional targets

The target design uses a 16-second aggregate solver budget, a 25-second Lambda
timeout, bounded request/response sizes, deterministic seeds, one solver worker
by default, owner isolation, and short-lived export URLs. These are design
constraints and acceptance targets, not measured production guarantees. The
supported event cap must be reduced if benchmark evidence cannot support the
advertised limit.

## Repository layout

```text
.
├── apps/web/                         # Next.js product workspace
├── services/api/
│   ├── src/seatshift/domain/         # Immutable domain types and limits
│   ├── src/seatshift/solver/         # CP-SAT and bounded frontier
│   ├── src/seatshift/verification/   # Independent verification/evidence
│   ├── src/seatshift/intelligence/   # Optional, disabled drafting boundary
│   ├── tests/unit/                   # Solver and verifier tests
│   ├── pyproject.toml
│   └── uv.lock
├── eval/                             # Fixtures, oracle, baselines, evidence
├── docs/                             # Product, architecture, contracts, UX
├── .github/workflows/ci.yml          # Backend and frontend quality gates
├── .env.example                      # Non-secret configuration placeholders
└── LICENSE
```

See [`PROJECT_STATUS.md`](PROJECT_STATUS.md) for the current delivery stage, [`docs/general`](docs/general/README.md) for canonical planning material, and [`docs/SeatShift_TEAM_EXECUTION_MASTER.md`](docs/SeatShift_TEAM_EXECUTION_MASTER.md) for the execution ownership map.

## Local development

Prerequisites: Python 3.12, [uv](https://docs.astral.sh/uv/), and a platform supported by the pinned OR-Tools wheel.

From the repository root:

```powershell
$env:UV_CACHE_DIR='.uv-cache'
uv sync --locked --project services/api --group dev
uv run --project services/api ruff format --check services/api/src services/api/tests eval
uv run --project services/api ruff check services/api/src services/api/tests eval
uv run --project services/api pytest eval/tests services/api/tests
```

Regenerate the committed synthetic evaluation artifact with:

```powershell
uv run --project services/api python eval/run_evaluation.py
```

Copy `.env.example` to `.env` only when local configuration is needed. The example contains placeholders; never commit populated credentials.

## Solver contract

The solver accepts typed tables, physical seats, guests, baseline assignments, and pairwise same/different-table rules. It enforces usable-seat uniqueness, accessibility, table capacity, hard constraints, soft preference scoring, and bounded movement optimization.

Results use explicit statuses:

| Status | Meaning |
|---|---|
| `OPTIMAL` | CP-SAT proved the best objective within the model |
| `FEASIBLE` | A verified assignment exists, but optimality was not proved |
| `INFEASIBLE` | The model was proven to have no valid assignment |
| `UNKNOWN` | The bounded solve ended without a terminal proof |
| `MODEL_INVALID` | The model or post-solve verification failed closed |

The verifier independently recalculates assignment validity, movement, preference penalty, and the canonical candidate digest. The exhaustive oracle is for tiny instances only and is not the production solver path.

## Evaluation evidence

The committed run uses seed `20261218`, 35 development cases, and 15 held-out synthetic cases. It records four rows per case for B0 greedy, B1 CP-SAT, B2 weighted, and B3 frontier. Raw output and reproduction instructions are in [`eval/results`](eval/results/README.md).

These cases demonstrate reproducibility and verification behavior; they do not establish the eventual 200-guest cap, latency target, AWS reliability, or global optimality of the frontier.

## Security and data handling

- Never commit `.env`, tokens, private keys, cloud credentials, or real guest information.
- Use synthetic aliases and IDs in fixtures and evaluation.
- Keep AWS credentials in an approved local profile or runtime IAM role, never in browser configuration or `VITE_*` variables.
- Do not add anonymous writable routes, browser-supplied owner IDs, or public export buckets.
- Treat signed export URLs as short-lived secrets and do not log them.
- Validate stored records again before use and fail closed on malformed candidates.
- Review dependency and license changes before release.

See [`docs/general/05_ENGINEERING_SECURITY_OPERATIONS.md`](docs/general/05_ENGINEERING_SECURITY_OPERATIONS.md).

## Development workflow

Use short-lived branches, focused Conventional Commits, and pull requests against `main`:

```text
feat(solver): add bounded repair search
fix(verifier): reject mismatched preference penalties
test(evaluation): record held-out results
docs(readme): document local quality gates
```

CI must pass before merge. Keep commits reviewable, preserve evidence for measured claims, and never mark a product requirement complete based only on generated files or a mocked UI.

## Roadmap

1. Add the protected API and generated OpenAPI client around the current core.
2. Add DynamoDB/S3 adapters with idempotent revision and export workflows.
3. Build the React/Vite event, import, editor, repair, comparison, and history journeys.
4. Run container, property, contract, browser, and real AWS smoke tests.
5. Benchmark supported caps and publish measured latency and cost evidence.
6. Consider optional natural-language drafting only after P0 workflows and model/security review are complete.

## Documentation map

- [Product requirements](docs/general/01_PRODUCT_REQUIREMENTS.md)
- [Technical architecture](docs/general/02_TECHNICAL_ARCHITECTURE.md)
- [AWS architecture](docs/general/03_AWS_CLOUD_ARCHITECTURE.md)
- [Evaluation plan](docs/general/04_INTELLIGENCE_AND_EVALUATION.md)
- [Engineering and security](docs/general/05_ENGINEERING_SECURITY_OPERATIONS.md)
- [Product experience](docs/general/06_PRODUCT_EXPERIENCE_AND_DELIVERY.md)
- [Stack and repository standard](docs/general/07_STACK_AND_REPOSITORY.md)
- [OpenAPI contract](docs/general/contracts/openapi.yaml)
- [Execution master](docs/SeatShift_TEAM_EXECUTION_MASTER.md)

## License

See [`LICENSE`](LICENSE).
