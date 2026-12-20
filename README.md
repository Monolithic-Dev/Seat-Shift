<div align="center">
  <img src="docs/assets/seatshift-logo.svg" alt="SeatShift" width="280">
  <p><strong>When plans change, move fewer people.</strong></p>
  <p>An evidence-first seating workspace for event planners and venue teams.<br>Design the room, simulate disruption, and publish a verified repair without losing history.</p>
  <p>
    <a href="https://github.com/Monolithic-Dev/Seat-Shift/actions/workflows/ci.yml"><img src="https://github.com/Monolithic-Dev/Seat-Shift/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-F5B36C?style=flat-square" alt="MIT License"></a>
    <a href="https://www.python.org/"><img src="https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.12"></a>
    <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 22"></a>
  </p>
</div>

<p align="center">
  <img src="docs/assets/seatshift-readme-banner.png" alt="Dark event hall with seating tables and highlighted seating-repair paths" width="100%">
</p>

## What SeatShift does

SeatShift turns seating disruption into a controlled workflow:

1. Build a physical hall with tables, seats, services, doors, exits, and accessibility facts.
2. Add guests, rules, preferences, and a published baseline.
3. Simulate a cancellation, arrival, blocked seat, accessibility change, or table closure.
4. Ask a bounded CP-SAT repair solver for verified seating options.
5. Compare movement and preference impact in the 3D hall.
6. Commit the selected plan as a new immutable revision and export it for the floor team.

The browser is an interaction surface. The API, domain model, solver, verifier, and revision store remain authoritative.

> [!IMPORTANT]
> The repository is at **P0 local integration closeout**. The core API, solver, verifier, adapters, event workspace, simulation, revision flow, and CI are implemented and locally tested. AWS deployment, protected cloud smoke tests, production credentials, and scale/cost certification are still external release gates. A local pass is not presented as proof of live-cloud readiness.

## Product highlights

<table>
  <tr>
    <td width="33%"><strong>01 / Design the room</strong><br><sub>Work in a dark-mode 3D venue workspace. Edit hall dimensions, tables, seats, services, exits, and accessibility facts with bounded geometry checks.</sub></td>
    <td width="33%"><strong>02 / Model the people</strong><br><sub>Import synthetic guest aliases, seat guests, set accessibility requirements, and express hard or soft pair preferences.</sub></td>
    <td width="33%"><strong>03 / Simulate change</strong><br><sub>Try realistic disruptions before the event: guests cancel, arrive, need access, or a table becomes unavailable.</sub></td>
  </tr>
  <tr>
    <td><strong>04 / Repair with evidence</strong><br><sub>Use CP-SAT to search a bounded repair frontier, then independently verify every candidate before it reaches the UI.</sub></td>
    <td><strong>05 / Review before commit</strong><br><sub>Compare before and after, see who moves, inspect preference impact, and keep the operator in control.</sub></td>
    <td><strong>06 / Preserve history</strong><br><sub>Publish immutable revisions, reject stale commits, and export a deterministic plan for downstream operations.</sub></td>
  </tr>
</table>

## Product tour

These screenshots are taken from the real browser workflow in dark mode. The sample data uses synthetic event and guest aliases.

<table>
  <tr>
    <td width="50%"><img src="docs/assets/screenshots/landing-dark.png" alt="SeatShift dark landing page with animated 3D seating demonstration"><br><sub><strong>Landing / explain the value.</strong> Animated room, seating-together interaction, templates, simulation, and optimization entry points.</sub></td>
    <td width="50%"><img src="docs/assets/screenshots/dashboard-dark.png" alt="SeatShift dark dashboard showing event cards"><br><sub><strong>Dashboard / see the operating surface.</strong> Owned events, lifecycle status, guest expectation, and the create-event entry point.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/assets/screenshots/workspace-dark.png" alt="SeatShift dark 3D event workspace"><br><sub><strong>Workspace / understand the room.</strong> 3D hall view, tables, seats, services, stage, exits, conditions, and occupancy facts.</sub></td>
    <td><img src="docs/assets/screenshots/simulate-dark.png" alt="SeatShift dark simulation panel with cancellation scenario"><br><sub><strong>Simulation / describe what changed.</strong> Ready-made disruption scenarios remain explicit and reversible before a solve is requested.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/assets/screenshots/repair-result-dark.png" alt="SeatShift dark repair result showing one verified plan found"><br><sub><strong>Repair result / compare the consequence.</strong> Verified plan, movement summary, before-and-after toggle, and explicit commit or discard decision.</sub></td>
    <td><img src="docs/assets/screenshots/revision-dark.png" alt="SeatShift dark workspace after committing a new revision"><br><sub><strong>Revision / make the decision durable.</strong> The selected repair becomes a new published revision; the baseline is not overwritten.</sub></td>
  </tr>
</table>

## Competition demo

- [Download the three-minute dark-mode product walkthrough](artifacts/seatshift-youtube-demo.mp4)
- [Read the narration-only voice-over script](docs/SEATSHIFT_YOUTUBE_AUDIO_VOICEOVER.md)

## Operating model

| Concern | SeatShift behavior |
|---|---|
| Published truth | A published snapshot is the baseline. A repair is a new revision, never an in-place mutation. |
| Hard constraints | Locks, usable-seat uniqueness, accessibility, table capacity, and hard same/different rules are never silently relaxed. |
| Soft preferences | Preference wishes are scored and exposed as a trade-off, not hidden in a black-box answer. |
| Solver uncertainty | <code>OPTIMAL</code>, <code>FEASIBLE</code>, <code>INFEASIBLE</code>, <code>UNKNOWN</code>, and <code>MODEL_INVALID</code> are distinct outcomes. |
| Verification | A separate verifier recalculates validity, movement, preference penalty, and candidate identity. |
| Concurrency | Commit re-reads the expected revision and fails closed on stale state. |
| Data safety | Synthetic aliases are used in fixtures and evaluation. Secrets and real guest data stay outside the repository. |

## Solver and verification contract

The production repair path is the bounded bridge in <code>services/api/src/seatshift/solver/repair.py</code>. The legacy solver modules remain evaluation-only.

- Every active guest receives exactly one usable seat.
- A seat is assigned to at most one guest.
- Table capacity and configured physical seat limits are enforced.
- Accessibility requirements restrict the allowed seat set.
- Locks and hard same-table or different-table rules are enforced.
- Unknown or malformed solver output fails closed.
- The verifier independently recalculates validity, movement, preference penalty, and canonical candidate identity.

| Status | Meaning |
|---|---|
| <code>OPTIMAL</code> | CP-SAT proved the objective for that bounded model. |
| <code>FEASIBLE</code> | A verified assignment exists; optimality was not proved. |
| <code>INFEASIBLE</code> | The model was proven to have no valid assignment. |
| <code>UNKNOWN</code> | The bounded solve ended without a terminal proof. |
| <code>MODEL_INVALID</code> | Model construction or post-solve verification failed closed. |

## Architecture

### System design

Solid paths represent the implemented local product path. The AWS edge is versioned infrastructure and adapter design, but it is not called live until a protected deployment and smoke evidence exist.

~~~mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Inter, ui-sans-serif, system-ui", "primaryColor": "#10211B", "primaryTextColor": "#EBF4F0", "primaryBorderColor": "#6D897E", "lineColor": "#F5B36C", "secondaryColor": "#0F5B4A", "tertiaryColor": "#1D4637", "clusterBkg": "#0B1A15", "clusterBorder": "#2F5548"}}}%%
flowchart TB
    Planner([Planner / venue operator])
    subgraph Experience["Experience layer | implemented"]
        Web["Next.js App Router<br/>TypeScript + Tailwind"]
        Scene["Three.js / React Three Fiber<br/>3D hall and seating views"]
        Query["TanStack Query<br/>typed server state"]
        Web --> Scene
        Web --> Query
    end
    subgraph Boundary["Application boundary | implemented"]
        Auth["Auth context<br/>Clerk development / Cognito target"]
        API["FastAPI HTTP API<br/>Pydantic schemas + owner scope"]
        Auth --> API
    end
    subgraph Core["Decision core | implemented"]
        UseCases["Event, solve, commit,<br/>revision, export services"]
        Model["Typed domain model<br/>limits, rules, canonical hashes"]
        Solver["CP-SAT repair bridge<br/>bounded frontier"]
        Verify["Independent verifier<br/>fail-closed evidence"]
        UseCases --> Model
        UseCases --> Solver
        Solver --> Verify
    end
    subgraph Data["State and evidence | implemented adapters"]
        Events[("Events and drafts")]
        Revisions[("Immutable revisions")]
        Quota[("Solve quotas")]
        Exports[("Private exports")]
    end
    subgraph Cloud["AWS edge | target deployment"]
        Gateway["API Gateway HTTP API"]
        Lambda["Lambda container"]
        DDB[("DynamoDB single table")]
        S3[("Private S3 bucket")]
        Logs["CloudWatch logs"]
        Gateway --> Lambda
        Lambda --> DDB
        Lambda --> S3
        Lambda --> Logs
    end
    Planner --> Web
    Web -->|"typed HTTPS + bearer token"| Auth
    API --> UseCases
    UseCases --> Events
    UseCases --> Revisions
    UseCases --> Quota
    UseCases --> Exports
    API -. "same application contract" .-> Gateway
    classDef actor fill:#F5B36C,stroke:#F5B36C,color:#2A1705,stroke-width:2px
    classDef experience fill:#10211B,stroke:#6D897E,color:#EBF4F0
    classDef boundary fill:#0F5B4A,stroke:#72C3A5,color:#F2F7F4
    classDef core fill:#1D4637,stroke:#8FCDB5,color:#F2F7F4
    classDef data fill:#132821,stroke:#F5B36C,color:#F2F7F4
    classDef cloud fill:#201B2A,stroke:#B8A2FF,color:#F2F7F4
    class Planner actor
    class Web,Scene,Query experience
    class Auth,API boundary
    class UseCases,Model,Solver,Verify core
    class Events,Revisions,Quota,Exports data
    class Gateway,Lambda,DDB,S3,Logs cloud
~~~

### Trust boundaries

~~~mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Inter, ui-sans-serif, system-ui", "primaryColor": "#10211B", "primaryTextColor": "#EBF4F0", "primaryBorderColor": "#6D897E", "lineColor": "#F4623F", "clusterBkg": "#0B1A15", "clusterBorder": "#2F5548"}}}%%
flowchart LR
    subgraph Untrusted["Untrusted boundary"]
        Browser["Browser UI"]
        Input["User input / CSV"]
    end
    subgraph Trusted["Trusted application boundary"]
        Transport["HTTP validation + auth context"]
        Domain["Domain and application services"]
        Independent["Independent verifier"]
    end
    subgraph Managed["Managed data boundary"]
        State[("DynamoDB")]
        Bucket[("Private S3")]
        IAM["Runtime IAM role"]
    end
    Browser -->|"TLS + access token"| Transport
    Input -->|"bounded typed payload"| Transport
    Transport --> Domain
    Domain --> Independent
    Domain -->|"owner-scoped conditional writes"| State
    Domain -->|"role-mediated export"| Bucket
    IAM -. temporary credentials .-> Domain
    Browser -. "never receives AWS credentials" .-> State
    Browser -. "never writes directly" .-> Bucket
    classDef boundary fill:#10211B,stroke:#6D897E,color:#EBF4F0
    classDef trusted fill:#0F5B4A,stroke:#72C3A5,color:#F2F7F4
    classDef data fill:#201B2A,stroke:#B8A2FF,color:#F2F7F4
    class Browser,Input boundary
    class Transport,Domain,Independent trusted
    class State,Bucket,IAM data
~~~

## User flow

~~~mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Inter, ui-sans-serif, system-ui", "primaryColor": "#10211B", "primaryTextColor": "#EBF4F0", "primaryBorderColor": "#6D897E", "lineColor": "#F5B36C", "secondaryColor": "#0F5B4A", "tertiaryColor": "#1D4637"}}}%%
flowchart LR
    A["Sign in"] --> B["Create or open event"]
    B --> C["Choose template<br/>or define room"]
    C --> D["Place tables, seats,<br/>services and exits"]
    D --> E["Import guests<br/>and wishes"]
    E --> F["Publish baseline"]
    F --> G["Simulate disruption"]
    G --> H["Find seats"]
    H --> I["Review verified<br/>before / after"]
    I --> J{"Operator accepts?"}
    J -->|"No"| G
    J -->|"Yes"| K["Commit new revision"]
    K --> L["Export current plan"]
    classDef action fill:#10211B,stroke:#6D897E,color:#EBF4F0
    classDef decision fill:#F5B36C,stroke:#F5B36C,color:#2A1705
    class A,B,C,D,E,F,G,H,I,K,L action
    class J decision
~~~

## Repair process flow

~~~mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Inter, ui-sans-serif, system-ui", "primaryColor": "#10211B", "primaryTextColor": "#EBF4F0", "primaryBorderColor": "#6D897E", "lineColor": "#F4623F", "secondaryColor": "#0F5B4A", "tertiaryColor": "#1D4637"}}}%%
flowchart TD
    Start["Published baseline + ordered changes"] --> Validate["Validate schema, ownership,<br/>references, limits and bounds"]
    Validate --> Valid{"Sound input?"}
    Valid -->|"No"| Reject["Structured issue response<br/>No solve, no mutation"]
    Valid -->|"Yes"| Snapshot["Build immutable working snapshot"]
    Snapshot --> Admission["Reserve bounded solve budget<br/>and idempotency context"]
    Admission --> Search["CP-SAT anchor + bounded<br/>movement / preference probes"]
    Search --> Verify["Independent verifier recalculates<br/>assignment, M and P"]
    Verify --> Safe{"Candidate verified?"}
    Safe -->|"No"| Fail["Fail closed<br/>Expose no unsafe option"]
    Safe -->|"Yes"| Options["Deduplicate and remove<br/>dominated options"]
    Options --> Review["Show status, movement,<br/>preference cost and evidence"]
    Review --> Commit{"Operator commits?"}
    Commit -->|"No"| Keep["Keep published baseline"]
    Commit -->|"Yes"| Head["Re-read expected head revision"]
    Head --> Fresh{"Head still current?"}
    Fresh -->|"No"| Conflict["409 stale revision<br/>Re-preview required"]
    Fresh -->|"Yes"| Write["Conditional new revision"]
    Write --> Export["Deterministic private export"]
    classDef action fill:#10211B,stroke:#6D897E,color:#EBF4F0
    classDef gate fill:#F5B36C,stroke:#F5B36C,color:#2A1705
    classDef safe fill:#0F5B4A,stroke:#72C3A5,color:#F2F7F4
    classDef danger fill:#3A1F24,stroke:#F4623F,color:#FFE5DE
    class Start,Validate,Snapshot,Admission,Search,Review,Head,Write,Export,Keep action
    class Valid,Safe,Commit,Fresh gate
    class Options,Write safe
    class Reject,Fail,Conflict danger
~~~

## Revision lifecycle

~~~mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Inter, ui-sans-serif, system-ui", "primaryColor": "#10211B", "primaryTextColor": "#EBF4F0", "primaryBorderColor": "#6D897E", "lineColor": "#F5B36C"}}}%%
stateDiagram-v2
    [*] --> Draft
    Draft --> Published: validate + publish
    Published --> Simulating: describe disruption
    Simulating --> OptionsReady: verified option set
    Simulating --> Unknown: deadline / unavailable proof
    OptionsReady --> Published: discard or keep baseline
    OptionsReady --> Committing: select option
    Committing --> Published: atomic new revision
    Committing --> Conflict: stale head
    Conflict --> OptionsReady: explicit re-preview
    Published --> Deleting: delete requested
    Deleting --> Deleted: bounded cleanup
~~~

## Technology stack

The icons below link to their corresponding [TechIcons.dev](https://techicons.dev/) pages.

<table>
  <tr>
    <td align="center"><a href="https://techicons.dev/icons/nextjs"><img src="https://icon.icepanel.io/Technology/svg/Next.js.svg" width="42" height="42" alt="Next.js"></a><br><sub>Next.js</sub></td>
    <td align="center"><a href="https://techicons.dev/icons/react"><img src="https://icon.icepanel.io/Technology/svg/React.svg" width="42" height="42" alt="React"></a><br><sub>React</sub></td>
    <td align="center"><a href="https://techicons.dev/icons/typescript"><img src="https://icon.icepanel.io/Technology/svg/TypeScript.svg" width="42" height="42" alt="TypeScript"></a><br><sub>TypeScript</sub></td>
    <td align="center"><a href="https://techicons.dev/icons/python"><img src="https://icon.icepanel.io/Technology/svg/Python.svg" width="42" height="42" alt="Python"></a><br><sub>Python</sub></td>
    <td align="center"><a href="https://techicons.dev/icons/fastapi"><img src="https://icon.icepanel.io/Technology/svg/FastAPI.svg" width="42" height="42" alt="FastAPI"></a><br><sub>FastAPI</sub></td>
  </tr>
  <tr>
    <td align="center"><a href="https://techicons.dev/icons/aws"><img src="https://icon.icepanel.io/Technology/svg/AWS.svg" width="42" height="42" alt="AWS"></a><br><sub>AWS</sub></td>
    <td align="center"><a href="https://techicons.dev/icons/docker"><img src="https://icon.icepanel.io/Technology/svg/Docker.svg" width="42" height="42" alt="Docker"></a><br><sub>Docker</sub></td>
    <td align="center"><a href="https://techicons.dev/icons/openapi"><img src="https://icon.icepanel.io/Technology/svg/OpenAPI.svg" width="42" height="42" alt="OpenAPI"></a><br><sub>OpenAPI</sub></td>
  </tr>
</table>

| Layer | Technology | Role |
|---|---|---|
| Web | Next.js App Router, React, TypeScript, Tailwind CSS | Landing, workspace, dashboard, 3D hall, simulation, and revision UX |
| Visualization | Three.js and React Three Fiber | Isometric venue and seating views |
| API | Python 3.12, FastAPI, Pydantic, Mangum | Typed HTTP contract and application services |
| Optimization | OR-Tools CP-SAT | Bounded repair search |
| Integrity | Independent verifier, Hypothesis and pytest | Candidate validation and evidence |
| State | DynamoDB adapters and DynamoDB Local | Events, drafts, revisions, solves and quotas |
| Delivery | pnpm, uv, Docker Compose, AWS SAM and GitHub Actions | Reproducible builds and quality gates |

## Repository map

~~~text
.
|-- apps/web/                         # Next.js product workspace
|   |-- src/app/                      # App Router, auth pages and protected routes
|   |-- src/features/events/          # Event creation, drafts, publishing and list
|   |-- src/features/venue/           # 3D hall, catalog, geometry and editor
|   |-- src/features/simulate/        # Disruption scenarios and result panels
|   |-- src/features/repair/          # Solve and commit boundary
|   |-- src/features/revisions/       # Revision history and export
|   +-- e2e/                          # Browser smoke matrix
|-- services/api/
|   |-- src/seatshift/domain/         # Immutable domain types, rules and limits
|   |-- src/seatshift/solver/         # Production repair bridge and evaluation code
|   |-- src/seatshift/verification/   # Independent candidate verification
|   |-- src/seatshift/application/    # Event, solve, commit, revision and export use cases
|   |-- src/seatshift/adapters/       # DynamoDB, S3 and local adapters
|   +-- tests/                        # Unit, property, contract and integration tests
|-- eval/                             # Synthetic fixtures, baselines and results
|-- infra/sam/                        # Target AWS serverless stack
|-- docs/                             # Product, architecture, contracts and README media
|-- .github/workflows/ci.yml          # API, web and browser quality gates
|-- .env.example                      # Non-secret configuration placeholders
+-- compose.yaml                      # DynamoDB Local
~~~

## Run locally

### Prerequisites

- Node.js 22+
- pnpm 12.4.1
- Python 3.12
- uv
- Docker Desktop for DynamoDB Local

### Install locked dependencies

~~~powershell
corepack enable
pnpm install --frozen-lockfile
uv sync --locked --project services/api --group dev
~~~

### Start the API with local storage

The fastest local path uses DynamoDB Local and the explicit local-only bypass. Never use the bypass for a deployed environment.

~~~powershell
docker compose up -d --wait dynamodb

$env:AUTH_MODE = 'local_bypass'
$env:DYNAMODB_ENDPOINT_URL = 'http://localhost:8001'
$env:DYNAMODB_TABLE_NAME = 'seatshift-local'

services/api/.venv/Scripts/uvicorn.exe --reload --reload-dir services/api/src --port 8000
~~~

Or use <code>pnpm dev:api</code> from a shell that supports inline environment variables.

### Start the web workspace

In a second terminal:

~~~powershell
pnpm dev
~~~

Open <http://localhost:3000>. The local-only bypass is intended for synthetic development data. For a real authenticated development path, configure Clerk.

### Clerk development setup

Copy <code>apps/web/.env.example</code> to <code>apps/web/.env.local</code> and set:

- <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code>
- <code>CLERK_SECRET_KEY</code>
- <code>NEXT_PUBLIC_API_BASE_URL=http://localhost:8000</code>
- <code>AUTH_MODE=clerk</code>
- <code>CLERK_ISSUER</code>
- <code>CLERK_JWT_AUDIENCE=seatshift-api</code>

Use Clerk's development environment only. Never commit <code>.env.local</code>, secret keys, tokens, or populated cloud configuration.

## Quality gates

~~~powershell
# API formatting, lint, strict typing and tests
uv run --project services/api ruff format --check services/api/src services/api/tests eval
uv run --project services/api ruff check services/api/src services/api/tests eval
uv run --project services/api mypy --config-file services/api/pyproject.toml services/api/src
uv run --project services/api pytest eval/tests services/api/tests

# Web lint, typecheck, unit tests and production build
pnpm lint
pnpm typecheck
pnpm test
pnpm build

# Browser smoke matrix
pnpm --filter @seatshift/web e2e
~~~

GitHub Actions runs:

1. **API quality and tests**: locked uv install, Ruff, strict mypy, evaluation tests, and API tests.
2. **Web quality and build**: locked pnpm install, ESLint, typecheck, Vitest, and production build.
3. **Browser smoke matrix**: Chromium at 1440px, 768px, and 390px viewports.

## API surface

See [docs/API_ENDPOINTS.md](docs/API_ENDPOINTS.md) and [docs/general/contracts/openapi.yaml](docs/general/contracts/openapi.yaml).

| Method | Route | Purpose |
|---|---|---|
| GET | <code>/health</code> | Health check |
| POST | <code>/events</code> | Create an event draft |
| GET | <code>/events</code> | List owner-scoped events |
| GET | <code>/events/{eventId}</code> | Open an event and draft |
| PUT | <code>/events/{eventId}/draft</code> | Replace a draft |
| POST | <code>/events/{eventId}/publish</code> | Publish the baseline revision |
| POST | <code>/events/{eventId}/solve</code> | Find verified repair options |
| GET | <code>/events/{eventId}/solves/{solveId}</code> | Read a solve result |
| POST | <code>/events/{eventId}/commit</code> | Commit a selected option |
| GET | <code>/events/{eventId}/revisions</code> | List revision history |
| GET | <code>/events/{eventId}/revisions/{revision}</code> | Read one revision |
| POST | <code>/events/{eventId}/revisions/{revision}/export</code> | Create a private export link when S3 is configured |
| DELETE | <code>/events/{eventId}</code> | Delete an event through the lifecycle service |

Every protected request is owner-scoped. Retryable writes use idempotency context, stale commits return a conflict, and malformed or unverified solver results are not exposed as options.

## Evaluation evidence and honest limits

The committed synthetic evaluation uses a frozen seed, development and held-out splits, and baselines for greedy, CP-SAT, weighted, and frontier behavior. See [eval/results/README.md](eval/results/README.md) for reproduction details.

The current evidence does **not** establish:

- A live AWS deployment or real IAM permission boundary.
- Production latency, cost, cold-start behavior, or reliability.
- A globally complete Pareto frontier.
- Support for 200 guests under a measured production SLA.
- A usability study or competition-readiness certification.
- Automatic topology expansion after publish.

These limits are intentional documentation gates. The product can be ambitious without presenting unmeasured targets as facts.

## AWS deployment target

The versioned target stack in [infra/sam/template.yaml](infra/sam/template.yaml) is designed for:

- API Gateway HTTP API with a Cognito JWT authorizer.
- A Python Lambda container compatible with Mangum.
- A single DynamoDB table with on-demand capacity, TTL, PITR, and server-side encryption.
- A private S3 export bucket with public access blocked and short-lived downloads.
- CloudWatch logs with bounded retention.
- Static web hosting with HTTPS and configured auth callback URLs.

Deployment and teardown instructions are in [infra/sam/README.md](infra/sam/README.md). A deployment is not complete until the stack is deployed with approved credentials, protected <code>/events</code> access returns <code>401</code> without a token, the authenticated smoke path succeeds, and evidence is recorded.

## Security posture

- Never commit <code>.env</code>, tokens, private keys, guest contact details, or cloud credentials.
- Browser code never receives AWS credentials and never writes directly to DynamoDB or S3.
- Owner identity comes from verified auth context, not from a browser-provided owner ID.
- Request sizes, collection sizes, solver changes, and quotas are bounded.
- Unknown JSON fields and malformed candidates are rejected.
- Published state is immutable; commits are conditional and stale revisions fail closed.
- Exports are private and must be treated as short-lived secrets.
- AI rule drafting is disabled by default and is not on the P0 request path.

Read [SECURITY.md](SECURITY.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

## Documentation map

| Document | Use it for |
|---|---|
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Current delivery status and external blockers |
| [docs/general/01_PRODUCT_REQUIREMENTS.md](docs/general/01_PRODUCT_REQUIREMENTS.md) | Product requirements and acceptance boundary |
| [docs/general/02_TECHNICAL_ARCHITECTURE.md](docs/general/02_TECHNICAL_ARCHITECTURE.md) | TRD, HLD, LLD, interfaces and invariants |
| [docs/general/03_AWS_CLOUD_ARCHITECTURE.md](docs/general/03_AWS_CLOUD_ARCHITECTURE.md) | Target cloud topology, IAM and operations |
| [docs/general/04_INTELLIGENCE_AND_EVALUATION.md](docs/general/04_INTELLIGENCE_AND_EVALUATION.md) | Solver model, verifier, evaluation protocol and limits |
| [docs/general/05_ENGINEERING_SECURITY_OPERATIONS.md](docs/general/05_ENGINEERING_SECURITY_OPERATIONS.md) | Git, CI, threat model and runbooks |
| [docs/general/06_PRODUCT_EXPERIENCE_AND_DELIVERY.md](docs/general/06_PRODUCT_EXPERIENCE_AND_DELIVERY.md) | UX contracts and delivery strategy |
| [docs/API_ENDPOINTS.md](docs/API_ENDPOINTS.md) | Implemented API behavior and request examples |
| [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) | DynamoDB logical model and record semantics |
| [docs/SeatShift_TEAM_EXECUTION_MASTER.md](docs/SeatShift_TEAM_EXECUTION_MASTER.md) | Team ownership and execution plan |
| [docs/SEATSHIFT_YOUTUBE_AUDIO_VOICEOVER.md](docs/SEATSHIFT_YOUTUBE_AUDIO_VOICEOVER.md) | Competition video narration |

## Git workflow

Use short-lived branches, focused Conventional Commits, and pull requests against <code>main</code>.

~~~text
feat(solver): add bounded repair search
fix(verifier): reject mismatched preference penalties
test(evaluation): record held-out results
docs(readme): document dark product tour
~~~

Keep commits reviewable, require CI before merge, and preserve evidence for measured claims.

## License

SeatShift is released under the [MIT License](LICENSE).

<div align="center">
  <sub>SeatShift - design the room, seat every guest.</sub>
</div>
