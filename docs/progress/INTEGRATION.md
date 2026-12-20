# SeatShift Cross-Role Integration Tracker

**Integration Lead:** Role B  
**Baseline Commit:** `5631757` (`main`)

## Integration Gates

| Gate | Scope | Status | Notes |
|---|---|---|---|
| **Contract Freeze** | `openapi.yaml` + `six_seat_sample.json` + Pydantic DTOs | Complete (Role B) | `six_seat_sample.json` + `domain/changes.py` + `api/schemas.py` + `test_openapi_sync.py` passing; ready for Role C `openapi:types` |
| **`INT01`** | Live HTTP API JWT -> Lambda OR-Tools -> DynamoDB verified solve | Pending AWS verification | Local API, solver, and DynamoDB contract coverage is complete |
| **`INT02`** | Full P0 E2E (`import -> publish -> solve -> commit -> history -> export -> delete`) | Pending cloud verification | Local workflow and browser checks are complete; real cloud credentials are required |
| **`INT03` / `INT04`** | Security audit, latency benchmark, rollback drill, `v0.1.0` handoff | Pending AWS verification | Code/docs are complete; live latency, cost, rollback, and release artifacts remain |

## Role A Alignment Checklist (`A02`–`A07` Follow-Up PR)

The production `SolverBridge` uses `solver/repair.py` against the canonical Stage 09 models. The alignment below is implemented and covered by the solver, frontier, and contract tests. The older `solver/cp_sat.py` and `solver/frontier.py` modules are retained only for legacy evaluation tests and are not on the API execution path.

1. **Domain Fields:** Supported by `domain/canonical.py` and `domain/rules.py` (`schemaVersion=1`, `title`, labels/aliases/assignments, all five rule types, and weights `1..10`).
2. **Verifier (`adapters/solver_bridge.py`):** Checks `LOCK` and `table.capacity` explicitly and sums `rule.weight` for soft penalty `P`; `verify_candidate` is fail-closed.
3. **Solver (`solver/repair.py`):** Enforces locks/capacity, uses weighted penalties, and returns `RepairRun` telemetry. Solver proof metadata remains truthful (`OPTIMAL`/`FEASIBLE`/`UNKNOWN`); no unsupported conflict-core claim is emitted.
4. **Frontier (`solver/repair.py`):** Uses the bounded four-call CP-SAT sweep (`m, m+1, m+3, m+7`) and returns non-dominated verified pairs, including `(M=1, P=5)` and `(M=2, P=0)` on the canonical six-seat fixture when `G6` arrives needing accessible seating.

## Role C Handoff Notes

- Root `pnpm-workspace.yaml` and `package.json` will delegate to `@seatshift/web` under `apps/web/`.
- Role B's fail-closed `adapters/solver_bridge.py` (`verify_candidate`) now guards all Stage 09 invariants (`LOCK`, `table.capacity`, weighted `P`, accessibility, usable seats, `M` excluding arrivals) and raises `VERIFY_FAILED (500)` on any unverified solver output.
- Share planned Amplify Hosting origin (`https://main.<appId>.amplifyapp.com`) so Cognito `/auth/callback` and HTTP API CORS match on initial SAM deploy (Task 10).
