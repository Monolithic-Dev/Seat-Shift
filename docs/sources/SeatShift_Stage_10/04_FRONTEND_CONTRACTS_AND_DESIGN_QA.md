# SeatShift — Frontend architecture and design quality gates

Stage 10 | v1.0 proposal | 8 December 2026 | Planning only. This is a design integration specification, not phase-wise implementation instructions. No project source code, dependency install, data generation, service provisioning or browser tests are performed. Stage 09 architecture remains authoritative. Machine-readable contracts in `reference/` are copies, not changes.

## 1. Frontend responsibility boundaries

React + TypeScript + Vite + pnpm, TanStack Query for server state, RHF/Zod for local form usability, Tailwind/shadcn for accessible UI, native SVG for visualisation. Keep the route shell and query cache separate from solver domain. Proposed folder boundaries align with approved `apps/web` repo (confirm naming during freeze): app/router/auth; shared/ui/tokens; features/events/import/editor/repair/revisions; lib/api/contracts; no direct DynamoDB access in browser. Generate/derive TS types from OpenAPI after start; runtime response shape checking for critical solve/commit data, no handwritten conflicting field names. Backend remains authority for ID uniqueness, owner scope, rule validity, score, solver status, commit. Local preview is deterministic usability support, never proof. No AWS credential in frontend; use Cognito access token, exact CORS, no raw S3 upload. Design-specific icons and assets local, no external trackers, no external scripts. Strict TS, semantic HTML, keyboard-first, avoid UI kit boilerplate that adds unneeded buttons.

```mermaid
flowchart LR
  A[Router / auth guard] --> B[Event list / workspace]
  B --> C[Query client: owner scoped reads]
  B --> D[Local form / change buffer]
  D --> E[Confirmed typed mutation + key]
  C --> F[API Gateway JWT]
  E --> F
  F --> G[Lambda application / independent verifier]
  G --> H[(DynamoDB revisions)]
  G --> I[Private S3 export]
  G --> J[Validated response DTO]
  J --> K[Map/list/option/evidence components]
```

Query cache keys include owner, eventId, revision, solveId as applicable. Owner change or logout clears all private caches and in-memory changes. Reads retry at most twice with jitter, no 4xx retries except appropriate 429 cooldown. Mutations explicit and same idempotency key recovery only. Freeze request bytes/body and key once submit begins; new user intent uses new key only after resolving prior uncertain result. No persistent localStorage snapshots, no automatic queue while offline. Prevent overlapping conflicting actions on same view, server still handles multi-tab races. On change edit, invalidate comparison and selection; use generation token to ignore older responses and compare baseRevision/input intent; do not overwrite current view with out-of-order fetch. Avoid keeping tokens in URL or logs, in-memory per approved AWS auth design; PKCE callback exact and safe return path. Do not expose signed S3 URLs in telemetry.

### Solve lifecycle

```mermaid
stateDiagram-v2
  [*] --> Editing
  Editing --> Previewed: validate local facts
  Previewed --> Pending: submit stable key
  Pending --> Pending: RUNNING or bounded poll
  Pending --> Uncertain: network timeout
  Uncertain --> Pending: check known solveId or same key
  Pending --> Compare: VERIFIED_OPTIONS or PARTIAL with options
  Pending --> Conflict: INFEASIBLE or UNKNOWN or FAILED
  Compare --> Editing: explicit edit invalidates candidate
  Compare --> Review: matching base and unexpired
  Review --> Committing: explicit commit
  Committing --> Saved: confirmed CommitResult
  Committing --> UncertainCommit: network timeout
  UncertainCommit --> Committing: retry exact key
  Committing --> Stale: 409 stale / expired
  Stale --> Editing: reload and review
  Conflict --> Editing: change declared facts
```

API client timeout 29s, poll known solve ID 1–3s bounded intervals; proposed 3 attempts or 10s cap after response timeout, then show manual status check, not new solve. Server may continue after browser abort. No promise of cancellation endpoint. SolveResult options max3, runs max4, discoveredPairs max4; verified=true mandatory; reject unexpected null postChangeFacts when rendering a candidate, status mismatch or unsupported schema; report safe error. Use actual base revision, not current head, for original map. Expiry client clock advisory only, server authority. Partial with no options renders no review (flag inconsistent response). Commit requires actual solveId/candidateId/expectedRevision, no client-submitted arbitrary assignments. If GET head stale relative to candidate, mark stale and disable commit. Do not silently apply unconfirmed AI rule or edit published snapshot. On success use returned revision and reload head; history is immutable except event deletion. No fake success based on network dispatch.

## 2. Data-to-UI mapping and integration constraints

| UI data | Authoritative field / derivation | Do not infer |
|---|---|---|
| Event title/status/revision | EventDetail.event.title/status/headRevision/draftVersion | no aggregate stats from summary |
| Seating topology | Snapshot.tables/seats and assignments; table labels/capacity | no physical dimensions or CAD floor plan |
| Guest requirement | Guest.needsAccessible; seat.accessible/usable | no medical diagnosis or physical safety certification |
| Lock | Rule type LOCK, guestId, seatId | no automatic lock from a preferred pair |
| New/canceled | baseline vs postChangeFacts guestId set | don't include in movedCount |
| Candidate moves | Option.moves, fromSeat/toSeat | no table-only count; same-table changes count |
| Option penalty | Option.penalty and violations weights | not guest satisfaction percentage |
| Solver proof | SolveResult.status, conflict.proof, issues | not minimal unsat core unless proven |
| Verified | Option.verified and backend status | not global optimality |
| Expiry | SolveResult.expiresAt | no guaranteed client-time precision |
| Benchmark | actual generated artifact R18 | no synthetic performance numbers in production landing |
| Revision detail | getRevision snapshot and summary | no mutable revision or restore action |
| Export | signed downloadUrl, expiresAt, sha256 | no public link or email/share function |
| AI suggestions | DraftRulesResult typed rules/status/questions | no model autonomy, no hidden reasoning trace |

### API gaps and scope decisions for freeze

1. Stage 09 R23 historical restore is P1 but OpenAPI lacks a restore route; do not implement or display. Reconcile Stage 11 explicitly (defer or approve route, auth, verification and semantics).
2. Stage 09 controlled accounts have no profile editing/settings API. P0 account menu sign-out only. Public signup, profile, organisation roles and saved preferences are post-hackathon proposals.
3. No `/preview`, `/search`, `/quota`, `/cancel`, `/notifications`, `/benchmark` or `/settings` endpoint. Preview, loaded-page filtering, SVG zoom and selection are local. Do not show exact remaining quota or cancellation guarantee. Evidence is static actual artifact, not a new API.
4. Local draft changes before save, no autosave expectation. No new topology after publish; conflict actions only supported facts/rules or create new event. No seat geometry API. S3 export only CSV/JSON.
5. No exact server elapsed percent or per-step live stream. UI shows pending state and actual runs when returned. Avoid adding WebSocket/SSE, queues or new AWS services solely for visual effect.
6. Route `/auth/callback` and exact allowed URLs are proposed design conventions; confirm with Stage 11 and IaC. Font choice, richer tokens, Motion optional and UX acceptance additions are design decisions pending approval, not approved architecture changes.

## 3. Quality assurance and visual acceptance gates

| Gate | Test design | Evidence expected during build |
|---|---|---|
| Q01 Navigation | every visible link/button through keyboard, no placeholder target | action inventory and browser trace |
| Q02 Responsive | 390,768,1440 plus 320px reflow, 200% zoom, portrait/landscape where practical | actual screenshots and overflow check |
| Q03 Typography/alignment | no truncated CTA, equal baselines, correct line heights, stable nav, consistent spacing | manual visual review at all widths |
| Q04 Accessibility | labelled controls, focus visible/not obscured, dialog trap/restore, screen reader status, axe if available | manual notes and axe report (not certification) |
| Q05 Reduced motion | emulate preference, no auto scroll/transform/shimmer, same workflow | browser test + screenshots |
| Q06 Import | malformed rows, duplicates, size limits, valid files | no partial persistence, server checks |
| Q07 Solver UI | verified/partial/proven/unknown/failed fixtures + actual AWS calls separately | exact status, data and no commit on invalid result |
| Q08 Compare | (1,5)/(2,0) example, same table move, new/canceled separate | exact displayed and exported counts |
| Q09 Race | two sessions commit same base; stale, expiry, duplicate retry, uncertain result | actual DynamoDB evidence, no fabricated revision |
| Q10 Auth/privacy | two owners, expired session, logout, private export, no token/log leakage | real cloud tests, cache inspection |
| Q11 P1 | invalid model schema, unsupported rule, clarification, disabled toggle | manual editor still usable |
| Q12 Performance | initial payload, map up to measured cap, input latency, p95 API | report measured cap; no fake 200-guest claim |
| Q13 Deletion/export | correct selected revision, stale URL refresh, cleanup pending/complete | actual API/S3 results |
| Q14 Demo readiness | core journey real AWS, no mock results or dead links; captions/video | signed-out playback, commit and logs |

P0 visual acceptance: one coherent product; landing and sign-in consistent; event/editor/workspace navigable; options visually distinct with truthful status; no overflow or inaccessible controls; core 3 viewports and keyboard path pass; loading/error/empty/stale states real. P1 motion and polish only after this. Proposed budgets: marketing initial compressed JS target <=180 KiB (excluding fonts); authenticated initial <=300 KiB, lazy-load evidence/optional Motion, avoid full chart library for 4 points; fonts <=150 KiB combined target. Performance targets not measured. No external trackers; avoid loading solver or admin SDKs in browser. If bundle exceeds target, remove optional effects/fonts and measure again. Test actual API latency separately from UI rendering and mocked CI fixtures.

## 4. Delivery and scope discipline

Stage 09 allocates eight combined person-hours specifically for UI/UX and accessibility polish; functional UI work is also embedded in core implementation and integration allocations. Prioritise base tokens/shared shell, typed forms and list/map in early vertical slice; final visual polish only after real AWS flow and verification. Proposed 8h polish distribution (not phase specs): 2h marketing/auth composition, 2h workspace visual clarity and responsive adaptation, 1.5h component consistency/state copy, 1.5h keyboard/contrast/overflow checks, 1h screenshots and remediation. If budget tight, keep one static hero, system fonts, CSS only, list-first mobile; defer decorative animations, evidence dashboard, optional AI, restore and profile. No removal of R17 accessibility or functional correctness. Future high-fidelity direction includes venue floorplan CAD, group roles, live RSVP, public onboarding and profile editing only after requirements/API/security review.

Handoff to Stage 11: reconcile tokens version and component contracts into general docs; review scope decisions and verify every screen trace maps to operation or local interaction; ensure all P0 requirements remain; freeze approved API, route/auth conventions, supported solver scale and time budgets. These documents are planning, not instructions to create the app now. Stage 12 only after general documents and architecture freeze approval. No product repository, app code or AWS resources created. Static plates and token manifests are design artifacts only; use them as references, not deployable source. Confirm organiser boundaries if design work is ambiguous; disclose actual use of AI/design references during authorised implementation.
