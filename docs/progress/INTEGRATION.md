# SeatShift Cross-Role Integration Tracker

**Integration Lead:** Role B  
**Baseline Commit:** `5631757` (`main`)

## Integration Gates

| Gate | Scope | Status | Notes |
|---|---|---|---|
| **Contract Freeze** | `openapi.yaml` + `six_seat_sample.json` + Pydantic DTOs | Complete (Role B) | `six_seat_sample.json` + `domain/changes.py` + `api/schemas.py` + `test_openapi_sync.py` passing; ready for Role C `openapi:types` |
| **`INT01`** | Live HTTP API JWT -> Lambda OR-Tools -> DynamoDB verified solve | Pending | Target after Task 16 (Checkpoint 6) |
| **`INT02`** | Full P0 E2E (`import -> publish -> solve -> commit -> history -> export -> delete`) | Pending | Target after Task 20 (Checkpoint 8) |
| **`INT03` / `INT04`** | Security audit, latency benchmark, rollback drill, `v0.1.0` handoff | Pending | Target after Task 24 (Checkpoint 10) |

## Role A Alignment Checklist (`A02`–`A07` Follow-Up PR)

Role B does **not** edit `solver/` or `verification/` directly. Please align the following against `docs/general/contracts/openapi.yaml` and `docs/SeatShift_TEAM_EXECUTION_MASTER.md` before `INT01`:

1. **Domain Fields:** Support `schemaVersion=1`, `title`, `Table.label`, `Guest.alias`, `Snapshot.assignments`, `LOCK`, `HARD_SAME`, `HARD_DIFFERENT`, `PREFER_SAME`, `PREFER_DIFFERENT`, and `Rule.weight` (`1..10`).
2. **Verifier (`verification/checker.py`):** Check `LOCK` rules and `table.capacity` explicitly, and sum `rule.weight` (not `1`) for soft penalty `P`.
3. **Solver (`solver/cp_sat.py`):** Enforce `LOCK` constraints, scale objective `P*(|G_old|+1)+M` with `rule.weight`, return `SolverRun` telemetry, emit structured assumption/conflict cores (`SOLVER_SUFFICIENT`/`UNCONFIRMED`), and fix strict `mypy` error at `solver/cp_sat.py:120` (`int` appended to `list[LinearExpr]`, temporarily suppressed in `pyproject.toml`).
4. **Frontier (`solver/frontier.py`):** Replace backtracking `enumerate_verified` with the bounded 4-call CP-SAT sweep (`m, m+1, m+3, m+7`) returning non-dominated pairs including `(M=1, P=5)` and `(M=2, P=0)` on the canonical 6-seat fixture when `G6` arrives needing `A1`.

## Role C Handoff Notes

- Root `pnpm-workspace.yaml` and `package.json` will delegate to `@seatshift/web` under `apps/web/`.
- Role B's fail-closed `adapters/solver_bridge.py` (`verify_candidate`) now guards all Stage 09 invariants (`LOCK`, `table.capacity`, weighted `P`, accessibility, usable seats, `M` excluding arrivals) and raises `VERIFY_FAILED (500)` on any unverified solver output.
- Share planned Amplify Hosting origin (`https://main.<appId>.amplifyapp.com`) so Cognito `/auth/callback` and HTTP API CORS match on initial SAM deploy (Task 10).
