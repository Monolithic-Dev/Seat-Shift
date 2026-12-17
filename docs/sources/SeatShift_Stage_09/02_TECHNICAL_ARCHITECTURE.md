# SeatShift | 02 Technical architecture (TRD / HLD / LLD)

Version 0.9 · 8 December 2026 · Planning only. Approved baseline: [idea](reference/FINAL_IDEA_SPECIFICATION.md), [AWS feasibility](reference/AWS_TECHNOLOGY_FEASIBILITY.md), [ADRs](reference/TECHNOLOGY_DECISIONS.md). The detailed contracts below refine the previews; no repository or deployment exists. R01–R24 in [RTM](matrices/requirements_traceability.csv).

## 1. TRD and HLD

The product is a modular monolith with a pure domain, independent verifier, bounded solver adapter, application use cases and infrastructure ports. One Python Lambda container runs the protected API. React static SPA uses the typed HTTP contract. DynamoDB is operational state, S3 export storage. No Redis, relational DB, vector index or background orchestrator in P0. Direct synchronous execution is chosen to reduce moving parts; 16s global solve budget is mandatory. Cognito authenticates; owner boundaries are also enforced in each repository call. The client is never authoritative for score, owner, feasibility or revision. AWS service details in doc 03.

```mermaid
flowchart LR
 subgraph Browser[Untrusted browser]
   U[Planner] --> W[React SPA]
 end
 W -->|OAuth PKCE| C[Cognito]
 W -->|Access token / HTTPS| G[API Gateway]
 subgraph Backend[Trusted Lambda container]
   G --> A[HTTP adapter + validation]
   A --> V[Application use cases]
   V --> D[Pure domain + change engine]
   V --> S[CP-SAT adapter]
   V --> I[Independent verifier]
   V --> P[Repository / storage ports]
 end
 P --> DB[(DynamoDB)]
 P --> O[(Private S3)]
 A --> L[CloudWatch]
 V -. P1 synthetic drafts only .-> M[Bedrock]
```

### C4 container responsibilities

| Container | Responsibility / boundary | Failure contract |
|---|---|---|
| SPA | Render plan, parse CSV, preview changes, compare evidence, submit selection | retain unsaved state in memory, no optimistic publish, show retry |
| HTTP adapter | auth, strict schemas, max body, errors, trace IDs | reject before domain work; no stack trace |
| Application | orchestrate reads, admission, solver, independent verification, conditional mutation | fail closed; no mutation in solve |
| Domain | typed facts, immutable copy, reference checks, deterministic change semantics | return structured issue codes, no I/O |
| Solver | CP-SAT anchor and bounded trade-off search | deadline-aware outcomes, no unverified output |
| Verifier | recalculate hard rules and costs from plain assignments | independent of OR-Tools; reject any discrepancy |
| Repository | strongly consistent head/record reads, atomic transactions, idempotency | map conflicts to 409; retry read after uncertain commit |
| Storage | revision exports, digest, signed link after ownership | regenerate deterministic bytes on failure |
| AI P1 | bounded synthetic text → typed draft | invalid/unsupported/timeout → manual entry; no mutation |

### Repository boundaries (proposed, create only within authorised window)

```text
seatshift/
  apps/web/src/{app,features,components,lib,styles}/
  services/api/src/seatshift/
    domain/{models,rules,changes,canonical}.py
    solver/{cp_sat,frontier,deadline}.py
    verification/{checker,explanation}.py
    application/{events,solve,commit,export,lifecycle,quota}.py
    ports/{repository,storage,clock,model}.py
    adapters/{dynamodb,s3,local,bedrock}.py
    api/{main,auth,schemas,errors,routes}.py
  services/api/tests/{unit,property,contract,integration}/
  infra/                         # SAM definitions during build
  eval/                          # generator, baselines, analysis during build
  docs/                          # approved planning package
  .github/workflows/              # quality gates during build
```

Dependencies point inward: HTTP/adapters → application → domain/ports; solver and verifier both accept domain types, verifier MUST NOT import solver or inspect solver variable values. Application sees injected repository/storage/clock interfaces, not raw boto3 clients. Domain uses immutable values; serialisation is explicit at boundaries. No model/HTTP import in core. Frontend generated TS types from authoritative OpenAPI, no business logic duplicated as authority. Local preview is advisory and must be checked by API.

## 2. LLD: interfaces and invariants

Signatures below are design notation, not code created for submission. Domain input types in `contracts/schemas` and full OpenAPI; return errors are typed. All IDs opaque ASCII 1–64 characters except event/solve/candidate/idempotency UUIDs. Guest aliases 1–80 chars, title 1–120, Unicode NFC; forbid controls; use synthetic IDs and aliases. Reject booleans as ints and unknown fields. Arrays canonicalised by IDs, change order preserved. Canonical JSON UTF-8, sorted keys, compact separators; no float or NaN in snapshots. SHA-256 is for equality/integrity, not authenticity. Include schema, base hash, ordered changes, actual solver config/version in solve input hash; idempotency digest includes semantic request and operation, excludes timestamps/request IDs.

| Interface | Input → output | Preconditions / side effects / errors |
|---|---|---|
| validate_snapshot | Snapshot, mode DRAFT or PUBLISHED → issues | unique IDs, reference validity, table caps, bounds, weights, duplicate assignment detection; draft may be incomplete/hard-conflicting for editing, published must pass verifier |
| apply_changes | base snapshot, ordered Change[] → working facts, removal notices | pure copy; remove canceled guest's rules and assignment; explicit preview for effects; reject nonexistent IDs, duplicate arrivals, unsupported change; lock removal explicit |
| canonical_hash | typed record → hex digest | order-insensitive sets normalised, ordered changes retained; no external calls |
| build_model | working facts, baseline, objective, optional k → internal CP model | only allowed guest/seat pairs; no unsupported rules or arbitrary expression |
| solve_frontier | base, facts, deadline, settings → raw candidates and runs | CP-SAT total <=16s; one worker default; no I/O except local clock |
| verify | base, facts, assignments → Verification | exact coverage and uniqueness, usable/accessibility/locks/capacity/pairs, recalc M/P and diff, reject invalid metadata |
| explain | Verification, proof, runs → explanation | deterministic templates, distinguish fact from causation |
| get_head / get_revision | owner,event,revision → record | consistent read, check active head and ownership; no caller owner input |
| reserve_solve | owner,event,key,digest,base,expiry → receipt | atomic admission + quotas + active head condition, no repeat execution for key |
| finish_solve | owner,event,solve lease, options/status → result | atomic write of result + options with active head and lease checks; no head update |
| commit_option | owner,event,solve,candidate,expected,key → receipt | revalidate persisted option against exact base and working facts; transaction described below |
| export_revision | owner,event,revision,format → signed receipt | immutable bytes from revision; private S3 only, not browser-generated source of truth |
| delete_event | owner,event,key → cleanup receipt | tombstone first, bounded deletion; idempotent continuation |
| draft_rules | scoped guest IDs, synthetic sentence → proposed rules/questions | P1 only, model cannot write or solve; confirm manually |

### Data semantics

Snapshot contains active guests only, tables with capacity, physical seats with usable/accessibility flags, typed rules, assignments. Cancel removes guest and referencing rules; no movement cost. Arrival uses new stable ID and no baseline assignment. Guest ID cannot be canceled then reintroduced in the same batch; reject conflicting duplicate edits to same field. Block/unblock toggles usability; change seat accessible only on explicit venue confirmation; hard rule changes are explicit ADD_RULE/REMOVE_RULE. New table/seat topology after publication deferred; a blocked seat remains with ID so old movement counted. Draft supports full topology editing. New accessibility rule may create an impossible instance; well-formed but impossible differs from malformed. Rule type defines hard vs soft, no separate flag. No soft lock/adjacency. Duplicate unordered pair of same type rejected; contradictory hard pair types may be reported as conflict; both soft and hard may coexist if explicit. Validation: reject missing refs, invalid enums, malformed values before solver; direct logical contradiction produces INFEASIBLE only if soundly proven. Preview shows any automatic removal from cancellation.

Example: A1 G1, A2 G2 locked, A3 G3; B1 G4, B2 empty, B3 G5. G6 arrives requiring only accessible A1. Option A G1→B2, M=1,P=5; option B G1→A3,G3→B2, M=2,P=0. New G6 excluded from M. User adding lock G1 at A1 causes direct conflict, not best-effort assignment.

## 3. API contracts (OpenAPI 3.1)

Canonical [OpenAPI](contracts/openapi.yaml) and [JSON schemas](contracts/schemas/). Planning contract, not generated application code. API paths unversioned for MVP as in Stage 07, contract version 0.9.0, schemaVersion 1. HTTPS JSON only, except export URL download. Access token in Authorization Bearer; no owner in body. All mutations require UUID Idempotency-Key, scoped by owner+operation+event (create owner+operation). Identical digest replays result; changed digest returns 409. Solve ID equals its idempotency key, enabling status retrieval after timeout; candidate IDs server-generated and scoped to solve. Header key generated once when user explicitly submits, retained through network retries. Different intentional operation gets new key. HTTP adapter includes request ID in errors; gateway errors may have AWS shape, web normalises. Cursor opaque signed or validated encoded last key, owner and query prefix bound; reject malformed, cross-owner or overlong cursors. No reliance on cursor for authorisation. Default page size 20, max 50. No arbitrary sort/filter/scan.

| Method | Path | Operation | Request | Response |
|---|---|---|---|---|
| GET | /health | health | — | Health |
| GET | /events | listEvents | — | EventPage |
| POST | /events | createEvent | CreateEvent | EventDetail |
| GET | /events/{eventId} | getEvent | — | EventDetail |
| PUT | /events/{eventId}/draft | updateDraft | UpdateDraft | EventDetail |
| POST | /events/{eventId}/publish | publish | Publish | EventDetail |
| POST | /events/{eventId}/solve | solve | SolveRequest | SolveResult |
| GET | /events/{eventId}/solves/{solveId} | getSolve | — | SolveResult |
| POST | /events/{eventId}/commit | commit | CommitRequest | CommitResult |
| GET | /events/{eventId}/revisions | listRevisions | — | RevisionPage |
| GET | /events/{eventId}/revisions/{revision} | getRevision | — | RevisionDetail |
| GET | /events/{eventId}/revisions/{revision}/export | exportRevision | — | ExportResult |
| POST | /events/{eventId}/draft-rules | draftRules | DraftRulesRequest | DraftRulesResult |
| DELETE | /events/{eventId} | deleteEvent | — | DeleteResult |

| Route detail | Semantics |
|---|---|
| POST events | create draft with draftVersion=1, headRevision=0; 201; no partial import |
| PUT draft | only DRAFT state; expectedDraftVersion compare; return new version; published event must use change list |
| POST publish | verify complete baseline; transaction creates rev1 and updates head; no second publication |
| POST solve | current base only; atomic reserve and counters; 200 terminal result, 202 RUNNING if same key in flight; no automatic retry of long compute |
| GET solve | 200 terminal or 202 RUNNING; expired logical record returns 409 RESULT_EXPIRED; stale base result can be read but never committed; expired lease becomes FAILED, new key required |
| POST commit | only persisted unexpired candidate from verified/partial result; conditional expected head; 200 receipt incl replayed flag; does not accept assignments from browser |
| GET revisions | descending by padded revision; history independent of current head; no mutable old record |
| GET export | side effect is deterministic cached export, semantically read; private five-minute link, no-store response; format required |
| POST draft-rules | feature flag, owner check, synthetic IDs, no writes to plans; disabled 403; optional P1 quota separate |
| DELETE event | tombstone and cleanup; 202 while incomplete, 200 when complete, repeat same key works; keep minimal tombstone receipt until teardown |

Status/error semantics: 400 invalid JSON or business validation; 401 missing/expired/invalid token; 403 scope/feature disabled; 404 nonexistent/non-owned; 409 stale, idempotency mismatch, in-progress (non-solve), expired; 413 over byte limit; 422 schema violation; 429 admission limit; 500 verifier/internal failure (no candidate); 503 dependencies unavailable. Domain INFEASIBLE and UNKNOWN return 200 with no options, not 500. FAILED stored for interrupted/failed compute; no plan. For solve results: RUNNING has empty options/runs, no postChangeFacts; terminal verified/partial includes ≥1 verified option, postChangeFacts with provisional baseline survivor assignments (may be incomplete/conflicting); overlay selected option for full validated plan; INFEASIBLE/UNKNOWN/FAILED no options. `discoveredPairs` contains nondominated verified pairs, including any undisplayed fourth pair, not complete global frontier. Conflict may be null except INFEASIBLE (proof status describes explanation, not proof of all listed causes). For no-option timeout, no proof claim. `MODEL_INVALID` is internal failure, not user infeasibility. `elapsedMs` measures server work, client end-to-end separately. Combined objective bound labelled by objective enum; never treat combined as penalty bound. Publish and commit re-derive all statistics server-side. R23 restore is optional and not part of current API; design is a separately reviewed endpoint/contract amendment if P0 complete, otherwise deferred. R24 offline analytics no API.

### CSV contract (P0)

Local file import uses one ZIP-free CSV per entity or a bundled UI sample (five files, optional rules). UTF-8, optional BOM, comma, header required, quoted cells per RFC 4180; max combined 200 KiB, <=200 guests/seats/assignments, <=30 tables, <=500 rules, no multiline/control characters in IDs/aliases. Headers:

- guests.csv: guestId,alias,needsAccessible (true/false)
- tables.csv: tableId,label,capacity
- seats.csv: seatId,tableId,accessible,usable
- assignments.csv: guestId,seatId (may be empty list for draft)
- rules.csv: ruleId,type,guestId,seatId,guestA,guestB,weight (only applicable columns populated)

Preview file and row errors, no partial save, duplicate headers rejected. No raw CSV upload to AWS; typed JSON sent. CSV export one row per assignment with revision, guestId, alias, tableId, seatId, movedFromSeat (blank if not surviving move), accessible; stable sort by seat ID. Formula safety prefix apostrophe when trimmed value starts with =,+,-,@ or control characters, also reject control chars at input; quote all cells; JSON export preserves synthetic canonical data, revision and verified summary. Export old revision independent of latest state, SHA-256 of actual bytes, private content type and safe filename.

## 4. DynamoDB logical and physical schemas

Single table `seatshift-{stage}` PK/SK strings; no GSI P0. All data access explicit owner from auth. PK `OWNER#<sub>`; SK prefixes below; quotas on separate partitions. Strong consistency for head/records, list events Query `begins_with(SK,'HEAD#')`, history Query event-specific prefix (padded 8-digit revision). Owner ID not exposed in public DTO. No Scan on user routes. Each serialised item <=200 KiB (measure DynamoDB item sizing including attribute names), transaction total <=4 MB, no more than 100 distinct actions. DynamoDB allows 400 KB/item; application cap leaves safety margin. Exact [transaction docs](https://docs.aws.amazon.com/amazondynamodb/latest/APIReference/API_TransactWriteItems.html).

| SK | Fields beyond PK/SK | Retention / consistency |
|---|---|---|
| HEAD#eventUUID | eventId,title,status,headRevision,draftVersion,snapshotHash,updatedAt,schemaVersion | authoritative state; tombstone retained until teardown |
| EVENT#id#DRAFT | snapshot,version,hash | editable only prepublish; delete in publish tx |
| EVENT#id#REV#00000001 | parent, snapshot,hash,createdAt,M,P,move/violation summary | immutable until deletion |
| EVENT#id#SOLVE#solveUUID | digest,baseRevision,baseHash,ordered changes,solver settings,inputHash,working facts,status,runs,leaseExpiresAt,expiresAt,TTL,solver version,option IDs | 24h logical validity; TTL async |
| EVENT#id#OPT#solveUUID#candidateUUID | assignments,verified scores,diff,base,hash,status,expiresAt,TTL | immutable, 24h |
| EVENT#id#IDEM#operation#key | digest,receipt,createdAt,status | durable through event lifetime; no reliance on SDK 10min token |
| CREATE#key | digest,eventId,receipt | owner-scoped, retained through demo; after deletion returns gone/no recreation |
| EVENT#id#AUDIT#rev | revision,candidateId,base,actor pseudonym,requestId,time | immutable until deletion |
| EVENT#id#EXP#rev#format | key,digest,size,format,revision | rebuildable; S3 lifetime 7d |
| EVENT#id#DELETE#key | deletion receipt, progress cursor | retained with tombstone; no snapshot/PII |

Quota PK `QUOTA#GLOBAL` with SK `BUILD#20261217` and `QUOTA#OWNER#sub` with hourly/daily UTC bucket keys. Atomic Update conditions count<limit on distinct items; TTL on buckets optional, explicit logical bucket. Counters count admitted attempts; no decrement on solve failure. P1 separate model counters. No direct browser access. Keep IAM role separate for infrastructure. S3 key `exports/<owner-hash>/<eventUUID>/<revision>/<format>`; hash owner with server-side stable SHA256 solely to avoid raw ID in paths, not anonymisation guarantee. No external URL/path accepted. S3 private, metadata digest; objects expire after 7d, old revision exports can regenerate. Exports deterministic; concurrent identical writes safe under same key and bytes. Deletion race: export checks head before and after upload, if deleted discard object and return 404; deletion sweep repeats after max in-flight function time, old issued links may remain valid for <=5min unless object removed. No cross-store atomicity claim.

```mermaid
erDiagram
 HEAD ||--o| DRAFT : has
 HEAD ||--o{ REVISION : owns
 REVISION ||--o{ SOLVE : base
 SOLVE ||--o{ OPTION : yields
 OPTION ||--o| AUDIT : selected
 REVISION ||--o{ EXPORT : renders
 HEAD ||--o{ IDEMPOTENCY : records
```

### Transaction and race contracts

Create: transaction Put HEAD if absent, Put DRAFT if absent, Put CREATE key if absent. Idempotency lookup first; after ambiguous transport retry strong read. Update draft: Update HEAD condition DRAFT/version, Put DRAFT conditional old version, Put IDEM. Publish: Update HEAD condition DRAFT/version, Put rev1 if absent, Delete DRAFT, Put IDEM and AUDIT; no two actions on same item. Compute request: first read prior key; if missing, transaction ConditionCheck HEAD=PUBLISHED/current revision, Put durable IDEM#solve#key (digest, solveId, admission receipt) if absent, Put SOLVE lease if absent, Update three distinct quota items (global/hour/day) with bounds. If transaction loses duplicate, read winning durable receipt and SOLVE and compare digest. Expired lease cannot be reacquired for same key; status FAILED and new intentional key. Durable solve admission receipt persists for event lifetime even if TTL removes SOLVE: same key then returns RESULT_EXPIRED, never starts a new run. Read the durable receipt before admission and compare digest. Solver completion: transaction ConditionCheck active HEAD (may be newer, then result stale but still read), Update SOLVE conditioned RUNNING and lease ownership, Put <=3 OPT records; result and options visible atomically. Full result serialized <=400 KiB; if exceeds cap, fail safely, do not truncate evidence that affects commit; shrink supported caps if necessary. `RUNNING` record holds base/hash, createdAt and logical expiry; return status until lease end. No background process beyond request.

Commit: read durable IDEM receipt first (same key/digest returns old revision even if head advanced), read active head/base/solve/option strongly; require base=expected=head, owner scope and logical expiry, match inputHash and schema version; recompute canonical hash using persisted solver settings and ordered changes, reapply changes and compare working facts against digest and independently verify option. Derive rev=head+1. Transaction Update HEAD with condition PUBLISHED and expected head, Put REV if absent, Put IDEM if absent, Put AUDIT if absent, ConditionCheck solve and option unexpired with matching IDs/hash. All actions on distinct items. Clock expiry evaluated just before tx; do not claim real-time expiry within atomic DB beyond submitted cutoff. Retry transaction conflicts only bounded for transient errors, re-read receipt; stale head yields 409. Use SDK client request token only supplementary (same transaction payload); durable idempotency essential. No saga rollback for commit: all-or-none. S3 export is after commit, independent and rebuildable. If UI times out on commit, retry same key and check latest head; never create new commit key until known outcome.

```mermaid
sequenceDiagram
 participant W as SPA
 participant A as API
 participant D as DynamoDB
 participant V as Verifier
 W->>A: solve(base=7,key=S)
 A->>D: atomic reserve + quota + head condition
 A->>A: bounded CP-SAT
 A->>V: independently verify options
 A->>D: atomic terminal result + options
 A-->>W: verified options (no head mutation)
 W->>A: commit(S,C,expected=7,key=K)
 A->>D: consistent reads and idempotency lookup
 A->>V: revalidate selected persisted option
 A->>D: conditional head 7→8 + rev8 + receipt + audit
 alt success or same-key replay
 D-->>A: committed receipt
 A-->>W: revision 8
 else stale
 A-->>W: 409 reload current revision
 end
```

Delete: mark HEAD DELETING via conditional transaction + receipt (reject new solves/exports/commits). Query only EVENT#id prefix pages; delete bounded batches, exclude delete receipt, repeat until empty after wait beyond maximum in-flight function duration; S3 list/delete exact owned prefix; on continuation revalidate ownership/tombstone. Keep minimal HEAD tombstone with title cleared, status DELETING and receipt DELETED; list excludes tombstones server-side; an empty page with continuation cursor still permits next-page fetch. CREATE receipt for deleted event yields NOT_FOUND, never recreates. Purge remaining minimal receipts at approved teardown. No multi-resource transaction or immediate backup-erasure claim.

## 5. State, frontend and failure contracts

```mermaid
stateDiagram-v2
 [*] --> DRAFT
 DRAFT --> PUBLISHED: valid publish
 PUBLISHED --> PUBLISHED: conditional commit
 DRAFT --> DELETING: confirmed deletion
 PUBLISHED --> DELETING: confirmed deletion
 DELETING --> [*]: cleanup complete (receipt retained)
```

Solve state separate from event: RUNNING→VERIFIED_OPTIONS/PARTIAL/INFEASIBLE/UNKNOWN/FAILED, then logical expired; no transition back. Option selection UI belongs to base hash; on changing draft invalidate all selections; on head refetch mismatch mark stale. Query keys `[owner,eventId,revision]`, never cross account reuse; clear cache on logout. Mutations explicit, no automatic retries except exact key recovery; GET retry at most twice exponential jitter, no retry 4xx other than 429 with cooldown; cancel network request not server compute. Server monotonic deadline checked prior to each long action; SDK timeouts and bounded retries leave persistence reserve. Frontend 29s abort, poll known solve ID at 1–3s bounded intervals, then offer retry/status check. Error boundary displays safe summary and request ID; no logging payload. Offline read-only current in-memory snapshot labelled stale; no offline write queue.

## 6. ADRs and scalability

18 approved technology ADRs are included unchanged in [reference/TECHNOLOGY_DECISIONS.md](reference/TECHNOLOGY_DECISIONS.md). Additional Stage 09 refinements pending approval: ADR19 owner-prefix single table/no GSI (simple access, hot owner future concern); ADR20 durable solve ID=idempotency UUID (timeout recovery, no lease reuse); ADR21 tombstone cleanup (prevents concurrent mutation, cannot atomically delete S3); ADR22 typed CSV client import (smaller exposure, server revalidates); ADR23 sampled nondominated frontier (avoid global optimality claim); ADR24 no restore route until reviewed P1 (protect P0). Alternatives: split solver worker/queue, multi-table relational, mutable plan rows, browser solve, full Pareto enumeration; rejected for integration/time, audit or unbounded cost reasons. Revisit at measured thresholds, not speculation. Scale beyond 200 guests via sparse domains/local repair neighbourhoods, async jobs and separate concurrency; add tenant membership, pagination/index redesign, durable workflow and DR after customer validation. No promises of performance at scale before measurements.
