# SeatShift | 06 Product experience, design system and delivery

Version 0.9 · 8 December 2026 · General UX specification, pending approval and Stage 10 high-fidelity expansion. No actual UI, application, graphics assets or code have been created. Primary journey and scope from [product requirements](01_PRODUCT_REQUIREMENTS.md), [technical architecture](02_TECHNICAL_ARCHITECTURE.md), [evaluation](04_INTELLIGENCE_AND_EVALUATION.md). Design target premium and coherent, not decorative dashboard. Plan only until authorised start 17 Dec 08:00 IST.

## 1. Creative direction and brand

SeatShift — **When plans change, move fewer people.** Calm event operations workspace with editorial landing page, refined typography, spacious layout, warm ivory surfaces and deep ink text; teal accent for actions and verified results, amber for review, red only for actual errors/conflicts. Inspired by professional planning and optimisation tools, not copied proprietary designs. Compare three conceptual directions: luxury wedding aesthetic (risks unclear operational density), technical analytics dark theme (risks intimidating planners), calm precision editorial (selected, combines accessible workflow and professional evidence). Dark mode deferred unless P0 time allows; single coherent light theme, avoid disconnected visual styles. Landing hero illustrates before/after as labelled concept until actual results available; after implementation use real verified demo. No fabricated testimonials, awards, usage statistics or dashboards. Font plan: system stack first, optional licensed variable font (e.g. Inter) after licence verification, no external dependency required; numeric tabular figures for metrics. Icons Lucide or reviewed open-source equivalent, labels for meaning, no colour-only semantics.

### Semantic design tokens

Canonical machine-readable [design tokens](manifests/design_tokens.json). Proposed contrast pairs must be measured with browser accessibility checks, not asserted as certified. Use CSS custom properties mapped from tokens, Tailwind/shadcn primitives where appropriate.

| Token | Value / use |
|---|---|
| background / surface | #F7F7F2 / #FFFFFF |
| text / muted | #192D2B / #536461 |
| accent / on-accent | #176B5B / #FFFFFF |
| accent-hover | #12564A |
| border | #D8E0DA (decorative); use #647B74 for essential control boundary |
| focus | #155D9B, 2px ring + 2px offset |
| success / warning / danger | #176B5B / #805414 / #A33434, text + icon + state |
| surface states | #E7F3ED / #FFF2D8 / #FDE8E7 |
| typography | system / optional licensed Inter; 14/16 body, 12 metadata, 20/24/32 headings, 48–60 hero desktop |
| spacing | 4,8,12,16,20,24,32,40,48,64,96px |
| radius | 8 controls, 12 panels, 20 hero, full pills only status |
| elevation | subtle 0 2px 10px rgba(25,45,43,.06), overlay 0 12px 40px rgba(.14) |
| layout | max-width 1440 workspace, 1120 marketing, 12-col desktop; gutters 16 mobile/24 tablet/32 desktop |
| breakpoints | 0–639 mobile; 640–1023 tablet; ≥1024 desktop; ≥1280 three panels |
| motion | 120ms micro, 200ms panel, 300ms map transition; reduced-motion instant |

Chart palette uses teal, slate blue, purple, ochre, distinguish with labels/shape. Do not use gradient on text or controls that reduces contrast; subtle ivory-to-mint hero background permitted. No flashy continuous animation in operational screens. Button height ≥44px primary/touch targets; text contrast WCAG AA target, essential boundaries/focus 3:1 target; verify actual combinations. Heading hierarchy H1 once, H2 sections, no label-only icon buttons without aria-label. Use accessible dialogs and form error associations, focus management and screen reader announcements. Data visualisation has textual alternatives.

## 2. Information architecture and routes

```mermaid
flowchart TD
 L[Landing /] --> S[Sign in /login]
 S --> E[Events /events]
 E --> N[New / import]
 N --> D[Draft editor /events/id/edit]
 D --> W[Workspace /events/id]
 W --> C[Change preview]
 C --> R[Repair comparison]
 R --> H[Revision history /events/id/history]
 W --> H
 H --> X[Export]
 W --> F[Conflict / timeout / stale states]
 E --> Q[Delete confirmation]
```

Routes use React Router or simple router selected during dependency lock; auth guard for all app routes. Cognito callback handled through exact URL, no self-registration. Topbar shows SeatShift mark, event title, revision, status, help/limitations, sign-out. No fake profile, notification, billing or settings menu. Landing CTA `Open workspace` / `Sign in` routes appropriately; controlled demo accounts, no public signup. Navigation state: active item, focus, no overflow, mobile compact hamburger or inline route buttons. If data loading, skeleton with truthful status; route transitions cancel stale reads and preserve unsaved change warning when leaving. On logout clear all cache and data. Public landing no personal data, no fake live metric. A link to actual repository/demo evidence only after generated during event.

## 3. Complete screen contracts

| Screen / requirements | Layout and hierarchy | Actions / backend integration | Loading, error, empty and responsive |
|---|---|---|---|
| Landing R17/R21 | editorial hero, real problem story, comparison concept, three steps, AWS/evidence and limitations | CTA login/workspace, anchor to explanation | mobile stacked, reduced motion, no invented benchmark |
| Login R01 | centered simple brand, controlled access note, sign-in CTA | Cognito PKCE redirect, callback error, sign-out | pending spinner with text, retry, no fake signup |
| Event list R02/R03/R14 | title, new/import action, card/list status/date/revision, empty first-run | GET events, create draft, delete confirmation | skeleton; error retry; empty load synthetic sample; page cursor |
| Import/editor R03–R05 | stepper data→seats→rules→validate, table/map preview | typed file parse locally, POST events, PUT draft expected version, publish | row errors inline + summary, disabled publish invalid, unsaved warning; mobile tabs |
| Workspace R06/R13/R16 | top event/rev/status, left changes, center seat map, right baseline/repair panel | GET event, change preview, POST solve stable key, poll GET solve | quota/timeout/offline, show baseline untouched, no auto-commit; mobile list |
| Compare R07–R11 | option cards M/P, hard verified indicator, map diff, affected guest/rule list | select persisted candidate, review modal, POST commit expected revision | partial label, one option label, stale reload, no invented choices |
| Conflict R09/R20 | explicit status headline, facts/rule IDs and permissible human choices | edit changes, retry intentionally, discard | UNKNOWN not infeasible, no commit CTA; focus status, live announcement |
| History/export R12 | revision list and selected snapshot, diff, export menu | GET revisions/detail/export, signed link | empty only before publish; expired link request fresh; retry no plan mutation |
| Delete R14 | title confirmation, irreversible data warning | DELETE stable key, 202 retry same key | pending/tombstone access blocked, completed receipt, no fake instant erase |
| Evidence R18/R21 | actual dataset/commit/results, statuses, latency and AWS proof | static published measured artifact after build | if not measured say unavailable; no placeholder chart represented as result |

### Representative desktop wireframe (planning, not screenshot)

```text
┌───────────────────────────────────────────────────────────────────────────┐
│ SeatShift / Events      Reception · Revision 7     Verified   Sign out   │
├──────────────────┬─────────────────────────────────┬──────────────────────┤
│ Changes          │ Seating map                     │ Repair options       │
│ + Guest arrives  │ Original / repaired / diff      │ A  1 move   P=5     │
│ G6 accessible    │ [Table A]          [Table B]     │ B  2 moves  P=0     │
│ Confirm facts    │ seat IDs / locks / accessible   │ See why / rules      │
│ Preview changes  │ Zoom controls; keyboard list    │ Compare / review     │
│ [Generate]       │ Legend + actual affected seats  │ [Confirm revision]   │
├──────────────────┴─────────────────────────────────┴──────────────────────┤
│ Solver status · actual elapsed · checked constraints · view history       │
└───────────────────────────────────────────────────────────────────────────┘
```

Desktop >=1280: left 280–320px, central fluid min 420, right 320–360; 1024–1279 use collapsible changes drawer; tablet map+options stacked with sticky accessible controls; mobile list per table as primary, map secondary optional, comparison bottom sheet or full-page route, no horizontal page overflow. Preserve scroll position and selected option; use CSS grid not hard-coded overflow. Table map SVG layout deterministic grid, not CAD: accessible seats icon+text, locked seats lock icon, move arrows or old/new side by side, labels clear at zoom. Large events virtualised table list only if measured need; keyboard can use accessible list without SVG. Don't rely on drag/drop: select guest/seat via dropdown and confirm. Zoom and pan controls with keyboard buttons, reset. 200 upper target; if supported cap reduced show exact limit. SVG legend states baseline, moved, new, canceled, inaccessible/blocked, lock, conflict; do not encode multiple states solely in one color. Compare options via text list and chart with M/P; clearly discrete points, no interpolated feasible choices. Show solver OPTIMAL vs FEASIBLE labels, sampled frontier disclaimer, evidence link. `verified` means scoped check, not whole venue safety.

## 4. Component and interaction specifications

| Component | Variants / states | Accessibility and contract |
|---|---|---|
| Button | primary, secondary, tertiary, danger; disabled/loading/focus | native button, aria-busy, spinner with label; disabled reason text, no duplicate click |
| Text/number/select | normal/error/disabled/read-only | label, helper, field error via aria-describedby, strict values, no color-only error |
| Dialog/drawer | import, confirm commit/delete, mobile options | focus trap and restore, Escape unless irreversible call in flight; status announced |
| Status badge | draft/published/partial/unknown/infeasible/stale/verified | icon+text, semantic color; not proof of global optimality |
| Event card | draft/published/deleting | heading link, action menu with keyboard, clear revision; no nested clickable ambiguity |
| Seating canvas | baseline/option/diff; hover/focus/selected | SVG accessible title + equivalent list, keyboard selection, accessible status labels |
| Rule row | lock/hard pair/soft pair | explicit hard/soft text, weight 1–10 only soft, user confirmation for removal |
| Change form | arrival/cancel/block/unblock/accessibility/rules | validation, preview auto-removal consequences, no mutation until commit |
| Option card | verified/selected/partial source, M/P metrics | radio selection, reason summary, all hard checks; only real persisted IDs |
| Evidence panel | rules, move list, runs, bounds | readable tables, labels for combined bound, exact values, empty state |
| Conflict panel | proven/unknown/failed | focus on status, safe next action, no disabled-looking fake commit |
| Toast / live region | success/error/info | concise status with request ID, no token; critical error persists inline |
| Table/list | guests/seats/revs/rules | headers/caption, responsive stacked rows, pagination, accessible search if implemented |
| Skeleton | list/map/panel | no fake numbers, reduced motion, aria-busy |
| AI draft P1 | proposed/clarify/unsupported/disabled | clearly model suggestion, review each rule; no automatic apply, hidden when off |

Form state via React Hook Form/Zod, server data TanStack Query, local interaction state React, no global complex state store necessary. Generated API types; use one central client with auth, correlation, safe error mapping. State transitions: idle→submitting→running→terminal; stable solve ID/key retained; abort ≠ cancellation; poll known ID, stop at bounded time and offer status check. Commit modal shows base→new expected revision, selected M/P, movement list, clear confirm/cancel. Do not optimistically update published head. On stale, show latest revision and require explicit re-preview, keep user draft changes locally for manual reapply. On network timeout show “result uncertain” and retry exact key. On verifier failure show unavailable, no option. On no-op allow discard. Delete requires type title; do not leave dangling actions. Export uses real private URL and no promise download until server response. All visible CTA/filters/buttons must work; omit any deferred feature instead of fake placeholders. Browser screenshot checklist: actual app at 390x844, 768x1024,1440x900; navbar/buttons aligned, no overflow, consistent spacing, font hierarchy, focus/contrast, readable chart, empty/loading/error, keyboard and reduced motion. Test real frontend→API→AWS→solver→commit path via network, not only UI mock. Stage 10 will refine high-fidelity specifications, not generate implementation before event.

## 5. Four-day delivery plan (not phase-wise specs)

88 elapsed hours ≠ 88 productive hours per person. Provisional two-member team, 42 focused hours each (84 combined), realistic sleep, breaks and submission buffer. Member A solver/backend/AWS, B frontend/product/evaluation; both review contracts and integration. Actual composition unknown; adapt after confirmation. Core allocation 36h, integration/AWS 14h, evaluation/security 12h, UX/accessibility 8h, demo/submission 8h, contingency 6h. The following is high-level schedule and dependencies, not executable phase instructions.

| Date (IST) | A / B focus | Combined effort | Gate / fallback |
|---|---|---:|---|
| Dec 17 08:00–12:00/14:00 | A foundation, native solver+cloud tiny path; B frontend tiny workflow and types; integrate immediately | 8–12h | early actual end-to-end solve in 4–6 elapsed h; if cloud blocked use approved local path while resolve, never pretend cloud |
| Dec 17 remainder | A verifier, repository and auth; B event/import/editor/comparison; joint publish/solve/commit | total day 24h | actual working vertical slice; scope cap early |
| Dec 18 | A bounded frontier, transactions, quotas, exports; B workflows, conflict/history, responsive | 24h | P0 core end-to-end complete, real AWS verification; no P1 if incomplete |
| Dec 19 | A benchmark, property/race/security, cloud latency; B UX/accessibility, benchmark evidence, joint integration | 22h | measure supported cap, fix critical errors; freeze scope, P1 only surplus |
| Dec 20 | A independent audit, release/actual AWS checks; B video/README/writeup, both submission | 14h | target 20:00 internal submit, four-hour buffer to midnight; no new features |
| Total | 42h each provisional | 84h | accounting includes contingency; sleep/breaks outside focused hours |

Critical path: actual AWS account and native solver compatibility → typed contracts → first real frontend/API solver → independent verifier + atomic save → core complete → measured evaluation and UX → audit/freeze → video/upload/public repo/writeup. If not green at 6h, narrow to one tiny supported change and cloud proof, fix hardest dependency before feature expansion. If 200 scale fails, shrink cap and report. If P0 not complete end Dec18, remove P1/animations beyond essentials, focus correctness. If any invalid plan or owner leak, block release until fixed; do not conceal. By Dec19 evening freeze feature scope; by Dec20 early afternoon release candidate, audit and record. Internal target 20:00 IST is planning decision, official deadline end Dec20; verify submission portal and exact fields when opened. Do not plan overnight continuous work. Alternative teams: 3 members assign dedicated UI and backend/cloud and solver/eval, still shared early integration; 4 members dedicate evaluator/security/demo, no unnecessary feature expansion. Team actual availability confirmation required.

## 6. Demo and submission strategy

Recorded judging, under 180 seconds, no live pitch. Proposed 170s storyboard with buffer:

| Time | Story / actual evidence |
|---|---|
| 0–15 | problem: published reception plan and unexpected accessibility change; name/target planner |
| 15–35 | baseline and constraints; show exact G1/G2/G6 or larger actual synthetic case |
| 35–85 | real app change preview and AWS solver; show verified options and movement/preference trade-offs |
| 85–110 | choose option, review and commit, revision history/export; show real result |
| 110–135 | real AWS architecture, request ID/logs and persistence evidence redacted; explain why serverless |
| 135–155 | actual benchmark metrics and denominator, baseline comparison, supported cap, limitations |
| 155–170 | impact and differentiation, close with product name and truthful scope |

Record real working path; if slow, edit waiting time transparently, do not depict prerecorded results as live. Keep backup recording. Show actual AWS evidence without exposing credentials or signed URLs. No misleading claims of Pareto completeness or global novelty. If H1 not met, show actual result and explain trade-off; if optional AI absent, don't promise it. Captions and readable zoom, audio clear, no copyrighted assets without permission. Public/unlisted YouTube, test signed-out playback, duration under 180s, public repo with README and setup, short writeup adapted to actual portal limits; no PPT assumed required. Verify team membership/registration and student verification for interview consideration. No guarantee prize/interview. Submission only after explicit approval, verify link access. Official rules and originality disclosure maintained; no project implementation before start. Engineering excellence evidence: solver modelling, independent verification, conditional writes, real AWS integration, tests, security and each member's actual ownership.

## 7. Enterprise roadmap (separate from MVP)

| Horizon | Scope | Prerequisite / measurable validation |
|---|---|---|
| Post-event discovery | planner interviews and actual workflow trials, compare incumbents, data/privacy requirements | consent, real pain frequency and value, no fake customers |
| Product hardening | organisations and RBAC, invitation/SSO, audit, richer import/export, recovery | tenant isolation test, data policy, version migration |
| Optimisation scale | async jobs, cancellation/progress, local neighbourhood repairs, parallel workers, venue geometry/adjacency | load benchmark by size, cost and objective quality, correct verifier extension |
| Integrations | RSVP updates, external venue systems, explicit approval before notification | lawful access, idempotent connectors, audit and consent |
| Enterprise operations | multi-environment IaC, PITR/backup restore, monitoring/SLOs, WAF where appropriate, security audit | RPO/RTO and DR drill, measured uptime, regional compliance review |
| Research | larger diverse benchmark, planner study, independent comparison and statistical evaluation | ethics/permissions, reproducible public data where allowed, peer review |

No claim enterprise readiness, compliance certification or production-scale performance from hackathon MVP. Stage 10 design elaboration, Stage 11 cross-document review/freeze, Stage 12 phase-wise specifications only after all general docs approved. No actual implementation before authorised window.
