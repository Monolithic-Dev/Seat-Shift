# Architecture freeze — implementation handoff proposal

SeatShift remains the selected product: verified repair of published seating plans, not generic event management. Preserve Stage 09 R01–R24 and its 14 operations. Stage 10 governs visual design. Stage 07 and earlier rankings are historical; do not revive rejected candidates. Stage 09 detailed contracts supersede Stage 07 previews. No implementation or measured results are asserted.

## Decisions
- Keep React/Vite rather than Next.js: static Amplify hosting, no SSR requirement. Python 3.12, uv, FastAPI/Pydantic v2, Mangum, OR-Tools, boto3; Node 22, pnpm, TypeScript strict, TanStack Query, RHF/Zod, Tailwind/shadcn, native SVG. Pin compatible versions after smoke tests; no invented latest versions.
- DynamoDB conditional transactions, private S3 exports, Cognito PKCE, API Gateway HTTP API, Lambda x86 container, ECR, SAM, CloudWatch. No Alembic because no SQL database; DuckDB optional offline. No mandatory LLM; Bedrock/Strands P1 only.
- Domain-oriented frontend features and backend pure domain/application/ports/adapters. Split route modules by events, repair, revisions and lifecycle as needed; preserve Stage 09 interfaces. No generic dumping ground or microservice proliferation.
- P0 first, optional R22–R24 only after P0. R23 has no approved restore API: defer unless a new reviewed contract is added. Full commercial SaaS is not the hackathon release.
- 16s total solve, 25s Lambda, 30s gateway; 200 seats/guests, 30 tables, 500 rules, 50 changes, 200KiB request, 400KiB response; reduce supported cap if measured performance fails. No false infeasibility.
- Planning budget $4–12 from source, not a verified quote or spend approval. Region ap-south-1 preferred. Account permissions, actual cost, team capacity and runtime compatibility open.

## Git and delivery
Fresh repo in authorised window. main protected; short feature branches, PR review by teammate where possible, CI required, squash merge with Conventional Commit, tag v0.1.0-rc.1 then v0.1.0 only after evidence. Never rewrite historical revisions or fabricate commits. Roll back deployment to prior image digest and compatible template, not destructive data rollback. Record schemaVersion and compatibility tests.

## Quality policy
No phase completion based solely on generated files. Run real tests and record command, exit code, commit, environment and unresolved failures. P0 release blockers: invalid candidate, cross-owner access, duplicate commit, lost revision, false proof, missing actual AWS evidence. Targets are not results. Use original OpenAPI and JSON schemas as canonical; resolve discrepancies with explicit ADR and regenerate clients, never silently drift.

