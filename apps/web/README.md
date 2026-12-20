# SeatShift web

Next.js (App Router), TypeScript and Tailwind CSS. Run everything from the repository root:

```bash
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev
```

The app runs on <http://localhost:3000>. Keep that port: it is the only origin the API allows by default (`cors_origins` in `services/api/src/seatshift/api/settings.py`) and the one the Cognito callback URLs in `infra/sam/template.yaml` use.

Other scripts: `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`.

## Sign-in

[Clerk](https://clerk.com/docs/nextjs) handles sign-in. Copy the development keys into `.env.local` from `apps/web`:

```bash
pnpm dlx clerk@latest auth login
pnpm dlx clerk@latest link      # choose the "Seat Shift" application
pnpm dlx clerk@latest env pull
```

`/` is public; `/dashboard` and `/events` need sign-in. Call `await auth.protect()` in every page, route handler and server function that needs it, inside `<Suspense>`: `src/proxy.ts` only makes the session available, it does not protect anything.

For local/dev integration, set the API to `AUTH_MODE=clerk`, provide the matching
`CLERK_ISSUER` and `CLERK_JWT_AUDIENCE`, and keep Clerk's token bridge enabled.
Production AWS deployments remain `AUTH_MODE=cognito`; do not use
`AUTH_MODE=local_bypass` outside local development.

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

## Server state

[TanStack Query](https://tanstack.com/query) owns everything that comes from the API. Do not copy it into React state, context or a store: read it with the hooks again instead, since they share one cache. Local state is for unsaved edits and selections.

| Module | Reads | Writes |
|---|---|---|
| `src/features/events` | `useEventList`, `useEvent` | `useCreateEvent`, `useSaveDraft`, `usePublishEvent`, `useDeleteEvent` |
| `src/features/revisions` | `useRevisionList`, `useRevision` | `useExportRevision` |
| `src/features/repair` | `useSolve` | `useSubmitSolve`, `useCommitOption` |

Each `*-queries.ts` file holds its keys, query functions and options together. Every key starts with the owner, and everything about one event sits under that event:

```text
[owner, "events", "list"]
[owner, "events", "event", eventId, "detail"]
[owner, "events", "event", eventId, "revisions", "list"]
[owner, "events", "event", eventId, "revisions", "detail", revision]
[owner, "events", "event", eventId, "solves", solveId]
```

What each write does to the cache:

| Write | Optimistic | Written from the response | Refetched |
|---|---|---|---|
| Create | No | Event | Event list |
| Save draft | Yes, rolls back on failure | Event | Event list; the event too after a failure |
| Publish | No | Event | Event list, revision list; only the event and event list after a failure |
| Delete | Shows `DELETING`, rolls back on failure | Removes the event's subtree | Event list |
| Solve | No | Solve | Nothing |
| Commit | No | Latest revision number | Event, event list, revision list |
| Export | No | Nothing, because the link is private | Nothing |

Publish and commit are never optimistic: a revision exists only once the server confirms it.

Create, publish, solve and commit need an idempotency key. Add it when the user acts, and repeat the same variables to retry that action:

```ts
commit.mutate(withIdempotencyKey({ solveId, candidateId, expectedRevision }));
commit.mutate(commit.variables); // after a timeout: same body, same key
```

Render queries with `QueryView` (`src/shared/ui/query-view.tsx`), which covers loading, error, empty, background refetch, failed refetch, stale and offline. `src/features/events/event-list.tsx` is the example to copy. Keep components that use queries inside `<Suspense>`, as `src/app/events/page.tsx` does.

The Clerk and TanStack Query providers are in `src/app/providers/providers.tsx`, which the root layout uses. The cache is emptied when the user signs out or changes. Wrap new sections that use queries in `OwnerProvider`, as `src/app/events/layout.tsx` does: it supplies the user's ID for the query keys.

The query provider supplies Clerk's in-memory `getToken()` result to
`setAccessTokenSource`; tokens are never persisted in browser storage.

## Browser smoke tests

The Playwright suite covers the public guest-planning journey in desktop and
390px mobile Chromium. It needs a real Clerk publishable key because the app
intentionally fails closed when authentication is not configured:

```bash
pnpm exec playwright install chromium
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_... pnpm e2e
```

Keep the key in an untracked `.env.local` file; never commit Clerk credentials.

## Linting

ESLint uses the Next.js Core Web Vitals and TypeScript rules (`eslint.config.mjs`). `pnpm install` also sets up a Husky pre-commit hook that runs `eslint --fix` on the staged files in `apps/web` (`.lintstagedrc.mjs`). Errors and warnings that cannot be fixed automatically stop the commit.
