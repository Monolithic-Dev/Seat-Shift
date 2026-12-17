# Stack and repository implementation standard

See 00_ARCHITECTURE_FREEZE and 02_TECHNICAL_ARCHITECTURE for governing contracts.

```text
seatshift/
  apps/web/src/app/{router,auth,providers}/
  apps/web/src/features/{events,import,editor,repair,revisions}/
  apps/web/src/shared/{ui,tokens}/
  apps/web/src/lib/api/{client,generated}/
  services/api/src/seatshift/{domain,solver,verification,application,ports,adapters,api}/
  services/api/tests/{unit,property,contract,integration}/
  apps/web/tests/e2e/
  infra/
  eval/{fixtures,baselines,results}/
  docs/{general,phases,adr,evidence}/
  .github/workflows/
  pnpm-workspace.yaml
  package.json
  README.md
```
Python distribution uses pyproject.toml and uv.lock in services/api; JS workspace root holds pnpm-lock.yaml. Pin packageManager and Python version. Use uv sync --locked and pnpm install --frozen-lockfile in CI after initial lock generation. Ruff check/format, strict type checker, pytest/Hypothesis; TS strict, ESLint/Prettier, Vitest, Playwright. Define scripts lint, typecheck, test, build in web package. Use generated OpenAPI types; no manual DTO divergence. Environment examples contain placeholders only; runtime IAM role, no browser AWS keys. Keep local adapter explicit and labelled. Build Lambda image with matching architecture; test native solver import in container. SAM template and deployment config versioned; no credentials committed.

