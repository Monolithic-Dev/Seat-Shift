# Contributing to SeatShift

SeatShift uses a 3-role ownership model defined in [docs/SeatShift_TEAM_EXECUTION_MASTER.md](docs/SeatShift_TEAM_EXECUTION_MASTER.md) and enforced via `.github/CODEOWNERS`:

- **Role A (Optimization & Verification):** `services/api/src/seatshift/{solver,verification,intelligence}/`, `eval/`
- **Role B (Platform & Integration Lead):** `services/api/src/seatshift/{domain,application,ports,adapters,api}/`, `infra/`, `.github/`, `docs/adr/`
- **Role C (Product Experience):** `apps/web/`

## Local Toolchain

- **Python (`3.12`):** managed with `uv` in `services/api/` (`.python-version` pins `3.12`).
  ```bash
  uv python install 3.12
  uv sync --locked --project services/api --group dev
  uv run --project services/api ruff format --check services/api/src services/api/tests eval
  uv run --project services/api ruff check services/api/src services/api/tests eval
  uv run --project services/api mypy services/api/src
  uv run --project services/api pytest eval/tests services/api/tests
  ```
- **Web (`@seatshift/web`):** managed from the repo root with `pnpm` (`packageManager: pnpm@12.4.1`, Node `>=22`). Scripts delegate to `@seatshift/web` once `apps/web/package.json` lands.
- **AWS / SAM:** explicitly target `--region ap-south-1`. Keep placeholder values only in `.env.example`; never commit credentials or signed URLs.

## Branch & PR Workflow

1. Branch from latest `main` (`feat/...`, `fix/...`, `docs/...`, `chore/...`).
2. Keep commits focused using Conventional Commits.
3. Rebase onto `origin/main` before opening a PR and attach verification output in the PR template.
