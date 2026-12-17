# SeatShift | 01 Product requirements (BRD / PRD / SRS)

Version 0.9 · 8 December 2026 · General documentation, pending package approval. No implementation or measured outcomes. Governing source: [approved final idea](reference/FINAL_IDEA_SPECIFICATION.md), [technology decisions](reference/TECHNOLOGY_DECISIONS.md). Build only from 17 December 2026, 08:00 IST until end of 20 December IST; follow the [official rules](https://www.wemakedevs.org/aws/winter/rules).

## 1. Business requirements (BRD)

**Problem.** Assigned-seat events are fragile after seating has been communicated: guest arrivals, cancellations, blocked seats, accessibility changes and locked assignments create interdependent constraints. Full replanning can move many unaffected guests; manual edits are fast for simple changes but difficult to verify for complex ones. SeatShift supports the planner, not the guest, with independently checked options for repairing the existing plan.

**Business objective:** reduce unnecessary disruption while preserving explicitly confirmed capacity, accessibility and locks, and give planners understandable control over unavoidable preference trade-offs. There is no claim of automatic venue safety assessment, universal guest satisfaction, or mathematical novelty in CP-SAT. Existing PerfectTablePlan, Timefold and OR-Tools already solve parts of this problem; our hypothesis is a useful bounded repair comparison plus revision-safe publication. See approved specification sections 3–4 for research and competitor evidence. No commercial field study or sales validation has occurred.

| Stakeholder | Job and pain | Product benefit | Success evidence |
|---|---|---|---|
| Wedding/event planner (primary) | Keep existing assignments stable when a change arrives | Compare real repair options and choose trade-off | Paired moved counts; task completion and time |
| Venue seating coordinator | Respect actual seat accessibility and capacity | Explicit venue-confirmed seat facts, no silent relaxations | Zero returned hard violations on evaluated cases |
| Planner assistant | Prepare updates, locate affected guests | Clear change list and export | Correct export and screen-to-export trace |
| Team / cloud operator | Demonstrate working AWS product affordably | Deployment trace, usage limits, reproducibility | Cloud smoke tests and actual usage evidence |
| Guest (indirect beneficiary) | Find assigned seat without unnecessary reassignment | Fewer avoidable changes | Count of affected guests; not satisfaction claim |

P0 is an owner-only controlled demo; planner and assistant are personas, not separate permissions. No guest accounts, SMS or external RSVP ingestion. Shared access, organisation RBAC, identity federation, consent workflows and multi-venue integration are future work. Use synthetic aliases only throughout this event. No personal health or caste/religion attributes. An accessibility flag records a seating requirement, not a diagnosis.

### Value model and commercial hypothesis

For an event with 118 existing guests, a full replan that moves 30 people versus a repair that moves 6 implies 24 fewer change communications; if each update takes two minutes, 48 minutes could be saved. These are illustrative assumptions, not observed outcomes. Measure planner effort and rework separately; a plan with fewer moves can carry worse soft preferences, so show both costs. Potential customers: independent planners, venues and event operations vendors. A future integration could consume RSVP changes and publish revised seat maps after approval. A four-day prototype cannot establish willingness to pay. Do not fabricate customers. Post-event discovery: interview 5–10 planners, measure frequency, compare with their tools, estimate actual time and cost, assess accessibility obligations in deployment jurisdictions and confirm data handling terms.

### Business rules

B01 one active guest per usable physical seat, exactly one seat per active guest on published plans; B02 capacity derived from available seats and configured table cap; B03 accessibility is hard and venue-supplied; B04 locks are exact-seat commitments; B05 hard same/different table pairs cannot be silently changed; B06 soft pair weights 1–10 and both objective dimensions visible; B07 arrival/cancellation not counted as moved old guests; B08 surviving guest changing seat within same table counts as move; B09 explicit removal of a lock is a new confirmed input, not solver relaxation; B10 published history immutable except explicit event deletion; B11 all commits are conditional and independently checked; B12 no live guest notification. On cancellation remove assignments and rules referencing canceled guest with an explicit preview list; no lingering hard locks or phantom guests. Seat blocked retains seat identity but becomes unusable; locked blocked seat is a conflict unless planner explicitly changes rule/venue facts. No unsupported proximity/adjacency inferred.

## 2. PRD: personas and stories

**Priya, event planner:** time pressure before reception; wants fewer movements, can compare charts but is not an optimisation expert. **Arun, venue coordinator:** knows accessible seats, table limits and blocked sections; wants clear validation. **Maya, assistant:** imports CSV and exports a change sheet, needs exact row errors. Personas are hypothetical. All operate as the single event owner in P0, with separate demo owner accounts for isolation tests.

| Story | Actor | Given / when / then | Requirement |
|---|---|---|---|
| US01 sign in | Planner | Given provisioned account, when sign-in succeeds, then owned events appear; expired token returns to sign-in | R01,R02 |
| US02 import | Assistant | Given malformed CSV, when imported, then show row/field errors and no partial draft; valid import opens editor | R03 |
| US03 publish | Planner | Given draft with duplicated seat, when publish, then reject; valid draft becomes immutable revision 1 | R04,R05 |
| US04 change | Coordinator | Given G6 needs accessible seat, when added, then preview changed guest/seat facts without mutating baseline | R06 |
| US05 compare | Planner | Given feasible change, when solver completes, then show verified candidates, counts and actual affected rules | R07,R08,R10 |
| US06 conflict | Coordinator | Given sole accessible seat locked, when solve, then report proven conflict, no commit; timeout distinct | R09 |
| US07 save | Planner | Given option on rev 7, when another session saves rev 8 first, then stale option cannot overwrite rev 8 | R11,R20 |
| US08 history | Assistant | Given revision 2, when exporting revision 1, then exact old assignments and digest download | R12 |
| US09 budget | Operator | Given exhausted allowance, when new solve requested, then 429 without solver invocation | R13,R16 |
| US10 deletion | Planner | Given confirmed event deletion, then access denied while cleanup proceeds, with no claim of immediate TTL deletion | R14,R19 |
| US11 optional draft | Planner | Given synthetic rule sentence, when assistant suggests rules, then require confirmation; no mutation by model | R22 |

## 3. Scope / release tiers

P0: controlled login, event list/create, synthetic sample and bounded CSV import, table/seat/rule editor, publish, supported change preview, solver, comparison, conflict, commit, revision history/export, deletion, responsive accessible UI, quotas, actual AWS deployment and evidence. P1: natural-language draft, historical restoration as new validated revision, richer motion and offline analytics. No P1 functionality displayed if absent; P1 is conditional on P0 acceptance. No general-purpose agent, arbitrary user-authored logic, drag-only editor, calendar, invitations, payment, multiplayer collaboration, custom venue geometry, distance rules or global marketplace. Full public signup and profile editing deferred; no inert signup or profile links. A private demo is acceptable under current plan; no fabricated live deployment.

### Use cases (normal and exception paths)

UC01 create/import: signed-in owner chooses sample or local CSV. Parse all rows locally, preview tables, seats, aliases, assignments and rules. Validate cross-references locally for usability and server-side for authority; send typed snapshot, not raw file. Invalid import stays local. Persist draft with idempotency key and show version. Sample is synthetic and generated only during build window.

UC02 publish: open owned draft, edit using typed form; update with expected draft version. Publish after server rechecks all hard constraints. Revision 1 is created atomically with head; original draft is no longer editable. Partial assignments permitted in draft, never published. Incomplete draft is shown clearly.

UC03 repair: load current published revision, assemble ordered changes, inspect preview incl. removed rules and invalid references. Confirm input. Generate solve key and submit. Server loads immutable base, applies changes, computes options within budget. UI shows pending, partial, verified, unknown or proven infeasible. Original plan unchanged until commit.

UC04 commit: select option, inspect exact seat and preference deltas, confirm. Server reads immutable solve and base, verifies again, conditionally creates revision. Repeat same request returns same receipt. If stale, reload and reapply changes consciously; never merge assignments silently. On uncertain network result poll/retry same commit key.

UC05 export: view selected historical revision, choose CSV/JSON, backend renders authoritative data and returns private short-lived link. Refresh URL on expiry after auth. CSV is formula-safe and revision tagged; JSON includes original pseudonymous IDs. No public S3 URL.

UC06 delete: owner confirms event title, UI describes loss of history; API tombstones, blocks reads/mutations and runs bounded cleanup, returns 202 if pending; same key resumes. Existing signed URLs may remain valid until expiration or object deletion. TTL and backups are asynchronous; no personal data assumed.

```mermaid
flowchart TD
 A[Controlled login] --> B[Owned events]
 B --> C[Import / edit draft]
 C --> D{Baseline valid?}
 D -->|No| C
 D -->|Yes| E[Publish revision 1]
 E --> F[Preview changes]
 F --> G[Bounded solve]
 G -->|Unknown / infeasible| H[Explain / retry or revise facts]
 H --> F
 G -->|Verified / partial with options| I[Compare options]
 I --> J[Confirm selected option]
 J -->|Stale| E
 J -->|Success| K[New immutable revision]
 K --> L[History / export]
 K --> F
```

## 4. SRS — requirements and acceptance criteria

The canonical machine-readable [RTM](matrices/requirements_traceability.csv) identifies each requirement, component, screen, test and judge criterion. J1 impact, J2 AWS, J3 design, J4 execution, J5 demo; no official numerical weights published in reviewed materials. All P0 entries are release gates; targets for performance/research are separately classified in doc 04. The following table is generated from the same requirements register; status remains planned.

| ID | Priority | Requirement | Acceptance | Judging |
|---|---|---|---|---|
| R01 | P0 | Sign in with controlled Cognito account; reject invalid session | Given invalid issuer, expiry, scope or token_use, protected calls fail; valid owner opens own events | J3,J4 |
| R02 | P0 | Isolate owner data | Owner B gets 404 for all owner A event/revision/solve/export IDs; no mutation | J4 |
| R03 | P0 | Create/list owned events from typed snapshot or CSV | Valid CSV/sample creates one draft; bad rows show row numbers and no partial write; repeat key creates one event | J3,J4 |
| R04 | P0 | Edit draft and publish validated baseline | Stale draft version returns 409; incomplete/invalid assignment cannot publish; valid baseline is revision 1 | J3,J4 |
| R05 | P0 | Edit supported seats, locks and rules | Duplicate IDs, self pairs, unknown IDs, unsupported constraints rejected; explicit lock retained | J1,J3,J4 |
| R06 | P0 | Preview typed changes before solve | Arrival/cancel/blocked seat/accessibility and explicit rule edits change working copy only; baseline hash unchanged | J1,J3 |
| R07 | P0 | Generate bounded repair alternatives | Tiny example returns verified options (1,5) and (2,0) if both solved; no invented option on deadline | J1,J4,J5 |
| R08 | P0 | Independently verify every returned and committed option | Injected wrong score, duplicate seat, broken lock or inaccessible seat fails closed; zero invalid returned | J1,J4 |
| R09 | P0 | Distinguish solver statuses and conflicts | Locked A1 conflict proven; forced timeout UNKNOWN; model invalid is failure; no commit on any non-option | J1,J3,J4 |
| R10 | P0 | Show actual differences and preference penalties | Every move maps from original seat to new seat; new/canceled guests separate; costs match independent verifier | J1,J3,J5 |
| R11 | P0 | Commit chosen option atomically | Two concurrent commits on same head: one advances revision; loser 409; retry original key returns same revision | J2,J4 |
| R12 | P0 | Read immutable history and export | History preserves prior revision; CSV/JSON reflect requested revision; owner-only five-minute URL, safe cell encoding | J2,J3,J4 |
| R13 | P0 | Control compute spend and retries | Duplicate solve key does not run again; cap 30/hour,100/day,500 event-wide; exhausted returns 429 | J2,J4 |
| R14 | P0 | Handle lifecycle and deletion | Tombstoned event cannot solve/commit/export; resume bounded cleanup; no claim immediate backup erasure | J4 |
| R15 | P0 | Deploy real protected AWS path | Browser solves on actual Lambda, reads DynamoDB persisted revision and downloads private S3 export | J2,J4,J5 |
| R16 | P0 | Bound inputs and solver latency | 200 guest/seat,30 tables,500 rules,50 changes,200KiB request,400KiB response; target p95≤25s at measured cap | J4 |
| R17 | P0 | Provide accessible responsive experience | Keyboard-only core journey at 390/768/1440 widths; focus, live status, reduced motion; no horizontal page overflow | J3,J5 |
| R18 | P0 | Record reproducible evaluation | 50 synthetic scenarios (35 dev/15 held-out), B0–B3 equal 16s budgets; tiny exact oracle; raw results tied to commit | J1,J4,J5 |
| R19 | P0 | Keep sensitive data and secrets out of system | Synthetic aliases only, no tokens/PII in logs, no public bucket, no browser AWS secret, dependency scan | J2,J4 |
| R20 | P0 | Recover safely from cloud/API failures | Timeout shows uncertain state; poll/retry same key; failed save preserves baseline; no fabricated result | J3,J4 |
| R21 | P0 | Produce evidence and compliant submission | Public repo + under-180s video + writeup; actual traces/tests/metrics; chronological work and disclosures | J1,J2,J3,J4,J5 |
| R22 | P1 | Draft constraints from natural language | Synthetic sentence only; model output schema validated; ambiguous aliases ask; no automatic mutation; feature disabled fallback | J1,J3 |
| R23 | P1 | Restore selected historical plan as a new revision | Revalidate against current venue and active guest facts; never overwrite old revision; explicit review | J3,J4 |
| R24 | P1 | Benchmark analytics and richer experience | DuckDB optional offline summary agrees with raw metrics; motion respects reduced motion; no inactive controls | J3,J5 |

## 5. Nonfunctional requirements and service objectives

| Dimension | MVP contract | Future enterprise target (not an SLA) |
|---|---|---|
| Correctness | Independent check on every option and commit; zero known invalid returned; fail closed | Formal property suite, richer verification and audit |
| Latency | 16s aggregate solver deadline, Lambda 25s, API 30s; p95 <=25s measured at supported cap | Asynchronous jobs, cancel, progress, SLO by scale |
| Capacity | Max 200 guests and seats, 30 tables, 500 rules, 50 changes; lower measured cap if necessary | Partitioned workloads, thousands of seats after performance validation |
| Availability | No SLA; recovery by retry with same key; preserve head on failed write | 99.9% monthly service objective after load and DR investment |
| Durability | DynamoDB transaction and immutable revisions; export rebuildable | PITR, cross-region strategy only after RPO/RTO analysis |
| Accessibility | keyboard, focus, text labels, contrast, reduced motion; WCAG 2.2 AA design target not certification | independent accessibility audit |
| Privacy | synthetic aliases, data minimisation, short retention; owner-only | DPA, tenant isolation, erasure policy and regional compliance |
| Maintainability | typed boundary, reproducible locks, independently tested solver and verifier | contract versions, migration jobs and staged rollouts |
| Security | short-lived tokens, least privilege, no unsafe fallbacks | SSO, security review, incident playbooks, tenant audit |

Acceptance hierarchy: hard correctness/security/ownership violations block release; scope reduction is allowed only with documentation and cap enforcement. Failure to prove research targets requires truthful reporting, not lowering the metric after results. Any fallback changing approved architectural guarantees needs approval and recorded ADR. No assumption of actual measured latency/coverage.

## 6. Release sign-off

Product owner approves scope; engineering owner verifies R01–R21 against real evidence, with R18 reporting all outcomes not cherry-picked; security review signs owner isolation and secrets; account owner verifies charges and access; both members approve final video. Do not mark optional R22–R24 complete merely because UI exists. Full acceptance and delivery detail in documents 04–06. Stop before phase-wise implementation until this package is approved.
