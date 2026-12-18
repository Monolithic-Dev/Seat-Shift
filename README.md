# SeatShift

> When plans change, move fewer people.

SeatShift is an event seating-repair system for planners and venue operators. Given an immutable seating snapshot and typed constraints, it searches for bounded repair options, independently verifies every assignment, and explains movement, preference cost, and evidence.

The repository is being built as a modular monolith: a typed Python optimization core, a protected API, and a React/Vite workspace. The current `main` branch contains the Role A solver and evaluation core. The API, frontend, persistence, and AWS deployment layers are planned but not yet implemented in this checkout.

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
| HTTP API, authentication, DynamoDB, S3, AWS deployment | Not implemented yet |
| React/Vite frontend and browser journey | Not implemented yet |

Passing solver tests is not presented as proof of an end-to-end product, cloud deployment, scale target, or competition readiness.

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

The planned cloud boundary uses API Gateway, a protected Lambda container, Cognito PKCE, DynamoDB, private S3, ECR, SAM/CloudFormation, CloudWatch, and static hosting. Browser code must never receive AWS credentials or write directly to DynamoDB/S3.

## Repository layout

```text
.
├── apps/web/                         # Planned React/Vite client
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
├── .github/workflows/ci.yml          # Locked install, Ruff, pytest
├── .env.example                      # Non-secret configuration placeholders
└── LICENSE
```

See [`docs/general`](docs/general/README.md) for canonical planning material and [`docs/SeatShift_TEAM_EXECUTION_MASTER.md`](docs/SeatShift_TEAM_EXECUTION_MASTER.md) for the execution ownership map.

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
