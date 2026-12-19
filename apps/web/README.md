# SeatShift web

Next.js (App Router), TypeScript and Tailwind CSS. Run everything from the repository root:

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev
```

The app runs on <http://localhost:5173>. Keep that port: it is the only origin the API allows by default (`cors_origins` in `services/api/src/seatshift/api/settings.py`) and the one the Cognito callback URLs use.

Other scripts: `pnpm build`, `pnpm lint`, `pnpm typecheck`.

## API types

[Orval](https://orval.dev) generates the TypeScript types in `src/lib/api/generated` from the FastAPI OpenAPI document. After an API change, start the API in one terminal and generate in another:

```bash
pnpm dev:api          # http://localhost:8000, Swagger UI at /docs, JSON at /openapi.json
pnpm generate-types
```

Commit the generated files, so the web app builds without the API running, but do not edit them by hand. To read the document from somewhere else, set `OPENAPI_URL` to a URL or file path. The API serves `/docs` and `/openapi.json` only when `STAGE=local`, the default.

```ts
import type { SnapshotDTO, SolveResultDTO } from "@/lib/api/generated";
```

## Linting

ESLint uses the Next.js Core Web Vitals and TypeScript rules (`eslint.config.mjs`). `pnpm install` also sets up a Husky pre-commit hook that runs `eslint --fix` on the staged files in `apps/web` (`.lintstagedrc.mjs`). Errors and warnings that cannot be fixed automatically stop the commit.
