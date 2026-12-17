# SeatShift — Verified Seating Repair Frontier

**Winter Hacks 2026 · Code Blooded · Stage 07**  
**Version:** 1.0 · 8 December 2026  
**Decision:** Recommended for approval; not yet approved.  
**Status:** Planning only. No implementation, project-specific dataset generation, training, deployment or AWS provisioning is authorised by this document.

> **Pitch:** When plans change, move fewer people. SeatShift turns last-minute event seating disruptions into a small set of independently checked repair choices, showing exactly who moves, which preferences are affected and why a plan is feasible.

## Contents

1. [Decision and evidence](#1-decision-and-evidence)
2. [Problem and users](#2-problem-and-users)
3. [Existing workflow and alternatives](#3-existing-workflow-and-alternatives)
4. [Research and novelty hypothesis](#4-research-and-novelty-hypothesis)
5. [Product and examples](#5-product-and-examples)
6. [Mathematical and AI methodology](#6-mathematical-and-ai-methodology)
7. [Architecture and AWS](#7-architecture-and-aws)
8. [Data and contracts](#8-data-and-contracts)
9. [Product experience and features](#9-product-experience-and-features)
10. [Evaluation](#10-evaluation)
11. [Security, privacy and reliability](#11-security-privacy-and-reliability)
12. [Cost and account readiness](#12-cost-and-account-readiness)
13. [Business, scaling and research](#13-business-scaling-and-research)
14. [Four-day plan](#14-four-day-plan)
15. [Judging and demonstration](#15-judging-and-demonstration)
16. [Risks and approval gates](#16-risks-and-approval-gates)
17. [References and evidence register](#17-references-and-evidence-register)

## 1. Decision and evidence

### 1.1 Executive decision

Recommend **SeatShift V2**, the refined organiser-inspired Shaadi Seating Solver, not the earlier generic automatic seating concept. The narrow MVP serves a planner who already has a published seating plan and needs to recover it under disruption. It accepts typed guest, seat, constraint and change-event data; computes a bounded set of repair options; independently verifies each returned plan; explains trade-offs; accepts explicit human selection; persists a versioned revision; and exports an updated seating list and evidence summary.

The most important choice is to prioritise the complete, working optimisation workflow over mandatory generative AI. A genuine constraint solver is the core intelligence. Optional Bedrock/Strands assistance translates natural language into draft rules, never changes seating or relaxes constraints on its own. No model training, vector database, external wedding dataset, hardware, live railway feed or large GPU is needed.

### 1.2 Basis of the decision

Reopened local Stage 00–02 reports, Stage 03–04 catalogue and archive (30 candidate specifications), scorecard and ranking, and Stage 05–06 cross-candidate matrix, revised scorecard and top-candidate reviews. The last stage independently re-examined ten candidates, not all thirty to equal depth; the remaining twenty retain reserve/hold status. Current source checks on 8 Dec included the official event/rules, December 7 announcement, PerfectTablePlan, Timefold, WhyUnsat, CP-SAT, AWS architecture docs and foundational seating research. No competitor software trials, user interviews, AWS account access checks or experiments were performed.

Evidence vocabulary used throughout:

- **Verified public evidence:** a capability or rule supported by cited public documentation, not independently executed by our team.
- **Prior analysis:** conclusions or internal scores in earlier planning artifacts; not external proof.
- **Proposed:** design decision, forecast, estimate, benchmark target or falsifiable hypothesis.
- **Open:** needs actual access, user evidence, trial or authorised-window test.

### 1.3 Competition constraints (verified public evidence)

Winter Hacks is online, open-theme, 17–20 Dec 2026; eligible Indian university students aged 18+, team 1–4. Start **17 Dec 08:00 IST**; deadline midnight at the end of **20 Dec IST**. Fresh work must start after the clock opens. Planning and independent learning are permitted; open-source libraries, boilerplate and APIs are permitted with licence/credit; disclose actual AI coding tools. Show meaningful AWS use in the video. Submit public repo, short writeup and public/unlisted YouTube video under three minutes. Verify playback signed out. Team registrations and student verification must be checked; pre-event verification is necessary for eligible fast-track candidates (2027/2028 graduation cohorts). The interview selection and project prizes are separate, discretionary processes. See [R1–R3]. No guarantee of prizes or interviews.

Adopt a stricter operational rule: do not create project code, project-specific fixtures, project repository or infrastructure until authorised start. This specification is not a submission-ready implementation. Clarify any ambiguous preparation boundary with the organisers. Do not publish real guest data in the repository/video.

### 1.4 Comparative decision

Internal weights J1 idea/impact 25%, J2 AWS 20%, J3 design/usability 15%, J4 execution 25%, J5 demo 15%. Official numeric weights are not published in reviewed materials. Scores are planning judgement out of 10 per criterion. Weighted score = sum(weight × score)/10; risk-adjusted = weighted score − 0.5 × primary residual risk likelihood × impact (each 1–5). This penalty partly overlaps J4; use it as decision sensitivity, not a statistical risk model. Separate engineering score is 2 × sum of five 0–10 dimensions (algorithm, architecture, evaluation, security, ownership). No claim that these are Amazon's recruitment criteria.

| Refined candidate | J1/J2/J3/J4/J5 | Weighted | Risk | Adjusted | Engineering |
|---|---|---:|---:|---:|---:|
| SeatShift | 8/7/9/9/9 | 83.5 | 6 | **80.5** | 84 |
| ReplayCapsule | 9/9/8/7/9 | 83.5 | 12 | 77.5 | 88 |
| InvoiceProof | 8/8/9/8/9 | 83.0 | 12 | 77.0 | 82 |
| RulePatch | 8/8/8/8/8 | 80.0 | 9 | 75.5 | 82 |
| FieldConfirm | 8/8/9/7/9 | 80.5 | 12 | 74.5 | 80 |
| ScriptCheck | 8/7/9/8/8 | 79.5 | 12 | 73.5 | 80 |
| ShiftRepair | 8/7/8/8/8 | 78.0 | 9 | 73.5 | 82 |
| FlowWitness | 8/9/8/7/8 | 79.5 | 16 | 71.5 | 86 |
| IntentLedger | 8/9/8/7/8 | 79.5 | 16 | 71.5 | 86 |
| DisclosureDiff | 7/8/8/7/8 | 75.0 | 16 | 67.0 | 82 |

Source: Stage 05–06 revised scorecard, unchanged. The raw tie between SeatShift and ReplayCapsule is broken by J4 and risk. Under AWS-heavy or impact-heavy weighting ReplayCapsule leads; SeatShift leads default, equal (tie-break), design, execution, demo and risk-adjusted scenarios. Top three appear in top five of all eight scenarios. A one-point reduction in SeatShift J4 costs 2.5 points; a one-point reduction in J2 costs 2 points. Thus the lead is fragile, not evidence of statistical superiority.

| Alternative | Why not choose it now? | Reopen trigger |
|---|---|---|
| ReplayCapsule | Stronger developer/security research and naturally AWS-related replay, but must beat consistent substitution + ddmin with a trustworthy failure oracle; 38–52 core hours vs 28–40 | Team prioritises research depth and has a credible scoped oracle |
| InvoiceProof | Clear business value, but DocMatch, SAP and Rossum overlap; decision-sensitive ambiguity needs actual extraction and evidence coverage | Confirm extraction access and credible benchmark of consequential review |
| RulePatch | Boundary witness generation is plausible but formal policy analysis and simulations already exist; weaker visual hook | Strong domain-specific rule corpus/decision users |
| FieldConfirm/ScriptCheck | Indian-language value but extraction/ASR/OCR access, calibration and review quality are higher risk | Verified language and dataset coverage |
| FlowWitness/IntentLedger | Chronicle, CAR, restoration fidelity research and action-bound approval protocols undermine original novelty | Narrow validated capability missing from strong baselines |
| ShiftRepair | Timefold already handles disruption; roster fairness and labour rules increase domain complexity | Consented workforce workflow and constraints |
| DisclosureDiff | Strong contextual privacy prior art; difficult to establish safe export proof | Distinct bounded release property |

Other reserves reviewed at portfolio level: ContractWitness (oasdiff/contract counterexample overlap), RootLens (RCAEval and incident tools), BudgetWitness (routing baselines), PolicyDelta (Cedar/IAM), SchemaRipple, TraceBudget, ReachNote, ProcedureCheck, InspectAssist, QueueFair, ProofRoute, WaterWindow, CivicMerge, SchemeProof, LabelGuard, Andaaz Ledger, GullyCut, FixEvidence. Their earlier scores are historical, not newly validated. FogBridge remains held on lawful railway history; EvidenceRev remains held on prior-work originality. Do not imply exhaustive fresh re-scoring of the entire portfolio.

**Decision logic:** prioritise probability of shipping a credible product under the four-day constraints. SeatShift has no mandatory inference or external data dependency, is visually legible, uses real optimisation and offers measurable correctness. AWS is relatively weaker than ReplayCapsule, so demonstrate actual remote solving and revision integrity, not decorative service count. If the strong optimisation/workflow baseline eliminates added value, reconsider before claiming novelty. Do not build a generic seating application just because the competition suggests it.

## 2. Problem and users

### 2.1 Precise problem

Given a published seating assignment, an event planner must handle arrivals, cancellations, an unavailable seat, or a newly declared accessibility requirement. Existing commitments, usable capacity, explicit must/never relationships and weighted preferences must be respected. Rebuilding the plan may disturb guests unnecessarily; manually editing may overlook a constraint or cascade a move. The decision is not merely finding any seating assignment: it is choosing a satisfactory recovery that limits disruption and understands the trade-offs.

The 2016 seating-plan paper [R4] establishes a real combinatorial optimisation application involving guests and proximity preferences. PerfectTablePlan and Timefold [R5–R7] provide evidence that planning and disruption management are recognised software problems. Neither establishes a measured Indian wedding market gap or a specific percentage of planners experiencing this issue. User demand and willingness to pay are hypotheses.

### 2.2 Users and jobs

| Persona | Job to be done | P0 responsibility |
|---|---|---|
| Wedding/event planner | Repair a published plan quickly and confidently | Import, review, simulate, select, export |
| Venue coordinator | Check physical capacity and accessible seat inventory | Supply confirmed seat facts; planner enters them |
| Guest liaison | Communicate only the changed assignments | Read affected guest list/export |
| Guest | Receive a practical assignment reflecting declared needs | No account, no personal profiling in MVP |

Primary buyer hypothesis: event planner/venue operator. Secondary future domains: conferences, banquet dinners, workshops with fixed seating. Indian context is an entry point, not an assumption that every wedding uses formal seating. Scope specifically seated receptions and events with assigned places. No claim to automate cultural, religious, caste or gender-based segregation. Never infer sensitive identity attributes from names, descriptions or model outputs.

### 2.3 Goals and non-goals

Goals: hard constraints correct; moves and soft penalties auditable; alternatives meaningfully distinct when they exist; no silent relaxation; preserve earlier published revision; measurable recovery latency and usability; AWS-hosted solver demonstrably working. Non-goals: wedding booking, catering, RSVP messaging, payment, seating-layout CAD, generative floor maps, physical accessibility certification, all event types, real-time guest tracking, automated guest communication, full multi-tenant commercial SaaS. Do not promise that a seat marked accessible is physically accessible unless the venue has confirmed it.

## 3. Existing workflow and alternatives

### 3.1 Current workflow (representative, not a field study)

1. Planner prepares list of attendees, table capacities and known preferences.
2. Planner sends or prints assignments.
3. A last-minute change arrives via phone/message.
4. Planner identifies affected seats and manually moves guests or reruns an optimiser.
5. Planner checks for conflicts, tells staff and distributes a revised list.
6. Staff may accidentally use an outdated revision. Any conflict not captured in the list can survive manual review.

```mermaid
flowchart LR
    A[Published seating list] --> B[Unexpected change]
    B --> C[Manual edit or re-optimise]
    C --> D[Inspect constraints manually]
    D -->|Conflict| C
    D --> E[Send revised list]
```

### 3.2 Competitor matrix

| Alternative | Verified strengths / evidence | Implication for SeatShift | Unverified question |
|---|---|---|---|
| PerfectTablePlan [R5, R6] | Genetic-algorithm scoring, proximity preferences, locked guests, manual adjustment and score differences | Strong direct competitor; automatic assignment and lock-preserving replan are established | Does its current product provide an equivalent bounded multi-option repair workflow? Hands-on trial not done |
| WeddingSeatPlanner research [R4] | Published practical seating model and heuristic used by commercial site | Seating as graph/optimisation problem already solved in literature | Current commercial availability/feature parity not established |
| Timefold Solver [R7] | Penalises changes to published plan; configurable replanning weights | Minimum disruption and pinned entities already established | Compare same change budget and scoring rather than strawman |
| Google OR-Tools [R8–R10] | CP-SAT integer optimisation, statuses, assumption-based infeasibility | Underlying solver and conflict extraction are not novel | Need our own independent checker and bounded decision UI |
| WhyUnsat [R11] | High-level explanations for unsatisfiable planning/SAT constraints | Human-readable conflict sets already studied | Whether event-specific actionable change options improve workflow |
| Spreadsheet/manual planner | Familiar, flexible, no special solver; useful baseline | Compare repair time and errors with consented convenience tests | No assumed quantified time saving |

The exact proposed package may already exist in a product or private workflow. Public docs not mentioning a feature are not evidence of absence. No freedom-to-operate conclusion. No proprietary competitor data, software or UI assets used in submission.

## 4. Research and novelty hypothesis

### 4.1 Literature

| Work | Method and evidence | Relevance and limitation |
|---|---|---|
| Lewis & Carroll, *Creating seating plans: a practical application*, JORS 2016, DOI 10.1057/jors.2016.34 [R4] | Models seating constraints and preferences, uses a heuristic implemented in a commercial seating planner | Closest domain foundation. Original numerical tables not extracted for this decision; no comparison with our unbuilt recovery system. No reusable wedding benchmark licence established |
| Mavrotas, *Effective implementation of the ε-constraint method in multi-objective mathematical programming problems*, 2009 [R12] | Established technique for optimising one objective while bounding others; augmented method seeks strong Pareto solutions and interactive choice | Our change-budget sweep is an application, not new multi-objective mathematics |
| AUGMECON-R, 2020 [R13] | Refines epsilon-constraint method for exact multi-objective linear optimisation | Demonstrates prior art for efficient frontier methods; no claim that our bounded CP-SAT sweep enumerates an exact frontier |
| WhyUnsat, SAT 2026 [R11] | Tool paper derives explanations from high-level constraint groups instead of exposing many low-level clauses. One documented example obtains explanation in 6.2 s and establishes minimality after another 2.3 s | Useful recent foundation for grouped conflict explanations; times are case-specific, not wedding results, and no direct benchmark transfer is assumed |
| Timefold non-disruptive replanning [R7] | Published baseline assignment and soft penalties for deviating | Strong engineering prior art, documentation rather than experimental paper |
| OR-Tools CP-SAT [R8–R10] | Integer constraints, optimization and sufficient infeasible assumptions | Strong implementation baseline; a sufficient subset need not be minimal |

Research priority 2023–26 was applied in previous broad investigation. Closest seating and multiobjective foundations are older and remain directly relevant. No newly found paper is asserted to validate SeatShift's performance. No systematic patent or forward citation review proving novelty was completed.

### 4.2 Defensible novelty hypothesis

**H1 (product/workflow):** A bounded set of verified repairs at explicit change budgets, with per-person change explanations and a review-and-commit flow, improves a planner's ability to choose a suitable recovery compared with a single weighted solution or a raw frontier table.

**H2 (technical):** For fixed supported rules and equal compute budget, a warm-started, bounded change-budget sweep can generate useful distinct repair choices while preserving correctness and meeting interactive latency targets. Compare with equally tuned epsilon-constraint CP-SAT; this is not an assumption that our approach is algorithmically superior.

**H3 (reliability):** Independent recomputation and revision-conditional commit reject invalid and stale plans even when solver output or a concurrent client is faulty.

**H4 (optional AI):** Schema-bound natural-language rule drafts reduce input effort relative to the typed form, at matched final constraint accuracy, when reviewed by a human. Test separately; drop if unnecessary or unreliable.

Validated means prior-art narrowing, not confirmed experimental novelty. Known components are standard; the integration and decision experience are hypotheses. Do not claim first-ever planner, invented CP-SAT, invented Pareto optimisation or guaranteed optimum. Falsifiers: equivalent competitor workflow found; strong frontier baseline offers same user value; few meaningful alternatives; users cannot choose faster or better; infeasible/unknown confusion; hard violations; latency beyond budget. Reject or revise the claim rather than cherry-pick cases.

## 5. Product and examples

### 5.1 Complete user workflow

```mermaid
flowchart TD
    A[Sign in or controlled demo access] --> B[Open event or import sample / CSV]
    B --> C[Confirm seats, locks and preferences]
    C --> D[Validate and publish baseline revision]
    D --> E[Enter arrival, cancellation or seat change]
    E --> F[Preview exact change and constraints]
    F --> G[Run AWS repair engine]
    G --> H{Result}
    H -->|Verified options| I[Compare moves, penalties, reasons]
    H -->|Proven infeasible| J[Inspect conflicting requirements]
    H -->|Unknown or timeout| K[Keep original plan and retry / narrow]
    J --> E
    K --> E
    I --> L[Select one and review diff]
    L --> M[Conditional revision commit]
    M -->|Stale| N[Reload latest revision]
    N --> E
    M -->|Success| O[Download revised plan and change list]
```

A cancellation removes a guest, not a movement. A new arrival has no original seat and does not count as an existing move. An unavailable seat cannot remain assigned. A lock is an explicit commitment to the exact seat, not simply its table. Every plan is checked against the post-event active guest set. The old revision remains intact until save. No automatic send to guests.

### 5.2 Fully specified tiny before-and-after example (illustrative; not solver output)

Two tables A and B, three numbered seats each. A1 is the only accessible seat. Five guests currently occupy five of six places. G2 locked at A2. G1 prefers same table as G2 with soft penalty 5 if separated. Other guests have no soft preferences. G6 arrives needing accessible seating. All seats otherwise allowed, G1 not locked. Table geometry is illustrative.

| Seat | Published | Repair A | Repair B |
|---|---|---|---|
| A1 (accessible) | G1 | G6 | G6 |
| A2 (locked) | G2 | G2 | G2 |
| A3 | G3 | G3 | G1 |
| B1 | G4 | G4 | G4 |
| B2 | Empty | G1 | G3 |
| B3 | G5 | G5 | G5 |
| Existing guests moved | — | 1 (G1) | 2 (G1, G3) |
| Soft penalty | 0 | 5 | 0 |
| Hard violations | 0 | 0 | 0 |

Repair A: least disruption, but G1 separated from G2. Repair B: preserve preference, move one additional guest. Neither dominates the other. G6 must occupy A1; both keep locked G2 at A2. Because A1 must change occupant, at least one existing guest moves. To retain G1 at table A, A3 must be freed (A2 locked), requiring a second existing move; thus these two objective pairs are exact for the tiny example by inspection. A real solver must calculate values and independently verify, not hard-code these plans.

```mermaid
flowchart LR
    subgraph Before
      A[A: G1 / G2 / G3]
      B[B: G4 / empty / G5]
    end
    A --> C[G6 arrives, requires A1]
    B --> C
    C --> D[Option A: A G6/G2/G3; B G4/G1/G5]
    C --> E[Option B: A G6/G2/G1; B G4/G3/G5]
    D --> F[1 move, penalty 5]
    E --> G[2 moves, penalty 0]
```

### 5.3 Hard conflict variant

Now mark G1 at A1 as locked. G6 still requires A1 and there is no other accessible seat. The requirements conflict: one person per seat, lock G1, accessibility for G6, only A1 allowed. Return no plan if proven infeasible. Explain those facts, and propose adding venue-confirmed accessible capacity or escalating the lock to the planner for explicit revision. Never quietly move G1 or assign G6 to an unsuitable seat. If the planner changes a lock, that is a new explicit input revision and must be revalidated, not an override embedded in solver. If the solver only times out, report UNKNOWN instead.

### 5.4 Larger realistic scenario

A 120-guest assigned-seat reception has 15 eight-seat tables with two remaining spare seats and a venue-confirmed accessible location. (For arithmetic, the published guest count is 118 of 120 seats.) A late arrival and a blocked seat eliminate spare capacity. Planner enters both events as one draft. The engine may find one or several verified options, or a genuine conflict. The plan comparison shows every relocated existing guest, affected tables, each changed soft rule and remaining capacity. Actual counts must be generated during the event, not invented for the demo. A planner can cancel and keep the prior revision.

## 6. Mathematical and AI methodology

### 6.1 Formal inputs and constraints

Let G be post-change active guests, S usable physical seats, T tables, t(s) seat-to-table mapping, and S_g ⊆ S allowed seats for guest g. Define x[g,s] ∈ {0,1} only for allowed pairs. Each guest exactly one seat: sum_s x[g,s] = 1. Each seat at most one guest: sum_g x[g,s] ≤ 1. Table capacity is derived from usable seats, plus any stricter explicitly confirmed occupancy limit. For locked guest g with baseline seat b(g), require x[g,b(g)] = 1; if seat removed, the input is an explicit hard conflict. An accessible guest's S_g is restricted to venue-marked accessible seats. Hard pair separation: for each table t, y[g,t] + y[h,t] ≤ 1, where y[g,t] = sum_{s:t(s)=t} x[g,s]. Explicit hard together: y[g,t] = y[h,t] for all t. Self-pairs, unknown IDs and contradictory duplicates rejected or reported clearly. Constraint types limited to exact seat locks, accessibility, capacity, hard same/different table and soft same/different table. Adjacency/distance/floor routing deferred; do not imply it is implemented.

For surviving previously assigned guests G_old, M(x) = sum_{g in G_old} (1 − x[g,b(g)]), treating missing old seats as 0 assignment. For each soft rule r, binary v_r = 1 iff relationship violated, enforced in both directions (avoid one-way reification); P(x) = sum w_r v_r, weights integers 1–10. No demographic weights. Report separate M and P, not a mysterious composite score. Changes within same table count as seat moves and appear in diff; table changes additionally reported.

### 6.2 Algorithm design (proposed, not implemented)

1. Parse typed inputs, cap size; canonicalise rule and seat ordering; hash snapshot + event + solver settings. Apply change to an immutable working copy. Check obvious hard contradictions with direct explanations.
2. Build CP-SAT model; assign baseline as hint where still valid. Solve minimum M to establish an anchor, under global time budget. If no solution found, return verified infeasibility only on proof, otherwise UNKNOWN. A FEASIBLE incumbent is not proof of minimum moves.
3. Set budgets from anchor move count m (e.g. m, m+1, m+3, m+7, capped by surviving guest count) and deduplicate. At each budget k minimise P subject to M ≤ k; break ties with smaller M using lexicographic optimization or integer objective `P*(|G_old|+1)+M` (safe bounded integers). Use previous solution as hint. If anchor M not proven optimal, report it as incumbent; no claim budgets below it infeasible.
4. Deduplicate assignments and objective pairs; retain one stable representative per pair. Filter any dominated pairs within returned verified set: A dominates B iff both costs no worse and one strictly better. Select up to three interpretable options; show all feasible discovered trade-off pairs in evidence if not selected. No claim of complete Pareto frontier. If one option, say so. Do not fabricate choices.
5. Validate every candidate using separate code that does not reuse solver internals. Recompute assignments, hard checks, costs and changed guests. Reject any mismatch; fail closed on verifier error. Label each solver status, elapsed time, objective and bound; show P bound only if actually derived for that objective (combined-objective bound must be labelled combined). Never translate UNKNOWN to infeasible.
6. For proven infeasible cases, group user-facing hard constraints with assumptions, return sufficient conflicting subset if available, verify by solving subset again within time or label as unconfirmed. Use direct contradiction messages first. Optional deletion shrink with remaining time; do not claim minimal conflict without proof. Capacity/accessibility remain hard; only human may revise input based on confirmed venue facts.
7. Persist immutable candidate records tied to input hash, revision, owner and solver version. On commit re-run independent validation, compare current revision and ensure candidate came from server-side record. Atomically update plan and append audit event; reject stale inputs.

Complexity: assignment variables at most |G|×|S| (200×200=40,000 at P0 cap); table indicators |G|×|T|; pair constraints O(R×T). CP-SAT worst-case exponential; not promise 200-seat optimum in seconds. Bound rule count (P0 500 total, max 200 seats/guests, 30 tables); solve timeout and candidate count. Independent validation can use maps/sets O(G+S+R) for supported relations, no search required. Track actual model sizes and memory. The same objective weights and rules must be used in baselines. Future larger events may benefit from localised repair neighbourhoods and incremental hints; defer until measured.

### 6.3 Safety of explanations

Explanation strings originate in verified rule IDs and deterministic templates: “G1 moved A1→B2 because A1 is assigned to G6; rule pref-1 now violated (+5).” A move diff is a fact; causation must not be overstated: if why a particular move was required is not proven, use “this option moves…” rather than “must move”. Report enough evidence for reviewer to trace each claim. For no repair, show concrete conflict and explicit choices to change input; never offer an unverified plan.

### 6.4 Optional AI: constrained natural-language assistance (P1 only)

Strands Agents and a Bedrock text model can turn a sentence such as “Keep G1 and G2 at the same table if possible, but G2's seat must stay fixed” into a typed proposal `PREFER_SAME_TABLE(G1,G2,weight=5)` and lock confirmation request. Default weights are suggested, not inferred as truth. Resolve only provided aliases against allowed guest IDs, ask on ambiguity, distinguish hard/soft explicitly, display parsed rules and require review. Model receives only pseudonymous IDs and limited rule sentence, not entire guest data or credentials. Tool permissions read-only (`list_aliases`, `validate_draft`); no plan mutation, no network tool, no access to S3 secrets. One bounded call plus one repair attempt, deadline and token cap, no autonomous multi-agent system. If available choose a Bedrock Nova text-capable model after checking region, access, cost, tool support; structured output supported only where documented [R22–R24]. Even syntactically valid output requires schema/semantic validation and user confirmation. Optional language assistance must not affect solver correctness. Typed forms are always available. No training or fine-tuning. If AI absent, accurately describe product as AI/operations-research optimisation rather than claiming an agent feature.

## 7. Architecture and AWS

### 7.1 Chosen MVP architecture

Serverless modular monolith: React/TypeScript static SPA (Vite and pnpm proposed), one Python API/optimisation Lambda container (uv, Pydantic, OR-Tools, boto3 proposed), API Gateway HTTP API, DynamoDB and S3. AWS SAM/CloudFormation for reproducible infrastructure; ECR for the same-region image; Amplify Hosting static build (not a mandatory paid full-stack plan). Cognito JWT for a controlled planner login if account permits. One region chosen at authorised access check; Mumbai preferred if all required services and cost fit; otherwise one supported region with synthetic-only data. No preview required. No Kubernetes, RDS, Redis, OpenSearch, AgentCore, VPC/NAT, permanent GPU or Step Functions P0. Versions and licenses pinned during actual build; not invented here.

```mermaid
flowchart LR
    U[Planner browser] --> F[Amplify Hosting static SPA]
    U --> C[Cognito user pool]
    F --> G[API Gateway HTTP API / JWT]
    G --> L
    subgraph AWS[Single-region application backend]
      L[Lambda container: API and CP-SAT]
      L --> V[Independent rule verifier]
      L --> D[(DynamoDB revisions and candidates)]
      L --> S[(Private S3 exports)]
      L --> W[CloudWatch metrics and logs]
      E[ECR image] -. deploy .-> L
      L -. P1 draft rules only .-> B[Bedrock / Strands]
    end
    V --> L
    S -. short-lived authorised export .-> U
```

AWS is essential to this proposed hosted workflow: reproducible server-side on-demand solving, persistable revision history, race-safe commits, export integrity and observable compute. CP-SAT itself is cloud-agnostic; do not claim unique AWS algorithm capability. Show the actual Lambda invocation/request ID, selected revision write, and export fetch in the video. A local fallback is not evidence of cloud execution. SAM local and local OR-Tools support development; confirm qualifying AWS use under rules if cloud access fails. Prefer deployable cloud slice, not a purely local mock.

### 7.2 AWS traceability and alternatives

| Service | Why selected / configuration proposal | Limit or fallback | Evidence |
|---|---|---|---|
| Lambda event function | x86_64 container, 2 GB initial memory, 25s timeout, low reserved concurrency (e.g. 2 subject to quota), no VPC | Native solver wheel/image compatibility; benchmark cold and warm. Local container fallback, not cloud proof | API request ID + duration + solver version |
| ECR | Immutable digest reference, same region as Lambda [R14] | Image storage cost; keep few tags, no runtime build | Image digest in manifest |
| API Gateway HTTP API | JWT routes, CORS exact origins, throttling, typed JSON | 30s maximum integration [R15]; total solver wall budget ≤16s, response within 25s target. Do not run four independent 10s solves synchronously | Actual network request and status |
| DynamoDB | On-demand table, owner/event keys, revision condition and transaction; compact records, item limit 400 KB; cap input/output serialized size below 200 KB each | No last-write-wins; stale save 409; item size errors surfaced | Revision changes, competing save test |
| S3 | Private bucket for generated CSV and JSON receipt; 5-minute presigned GET after owner check, lifecycle expiry | URLs are bearer credentials; no public ACL or logs of URLs; direct authenticated download fallback | Export hash and actual download |
| Amplify Hosting | Static React build, branch deploy, no SSR | Host choice can switch to another AWS static hosting option if access fails | Signed-in deployed browser session |
| Cognito / JWT | Pre-created demo user, no unrestricted public registration | If unavailable, controlled private local access + IAM-authorised cloud demo; no unauthenticated public writable API | Unauthorized request rejection |
| CloudWatch | Structured events, 3–7 day retention, aggregates only | Logging cost; no guest names or raw preferences | Request duration, timeout and reject metrics |
| SAM | Single declarative stack, versioned config; separate dev and demo namespaces | Validate/build/deploy only during event; IAM deployment role distinct from runtime | Reproducible deploy steps |
| Bedrock / Strands (P1) | Rule-draft assist only, token limits | Region/model permissions and cost not verified. Drop without harming P0 | Actual model call and confirmed draft if built |

Prefer synchronous bounded solve for first slice. HTTP integration 30s maximum, Lambda 25s, monotonic deadline across all solves 16s, reserve validation/persistence time. If cold start and request overhead miss API deadline, return no new committed plan and allow fresh request using idempotency key; monitor. If solver can produce valid partials, return them labelled PARTIAL. If performance at 200 seats fails, cap to measured reliable size (e.g. 100), publish honest limitation. An asynchronous job pattern (queue/worker/status polling with owner checks, retry/DLQ) is P2 unless synchronous solution fundamentally fails; do not introduce for vanity. Use [R15–R21] for current service docs.

### 7.3 Sequence and concurrency

```mermaid
sequenceDiagram
    actor P as Planner
    participant U as Web UI
    participant A as API / Lambda
    participant D as DynamoDB
    participant S as Solver and verifier
    participant X as S3
    P->>U: Preview event change
    U->>A: Solve(event, base revision, change, request ID)
    A->>D: Read owned baseline
    A->>S: Bounded solve and independent checks
    S-->>A: Verified options / conflict / unknown
    A->>D: Store immutable result linked to input hash
    A-->>U: Option IDs, costs, diffs and statuses
    P->>U: Select and confirm
    U->>A: Commit(candidate ID, expected revision, idempotency key)
    A->>D: Read candidate and current revision
    A->>S: Revalidate candidate against snapshot
    A->>D: Conditional transaction: update head + append revision
    alt Revision matches
        D-->>A: committed
        A-->>U: new revision
        U->>A: Export revision
        A->>X: Write deterministic export
        A-->>U: authorised download link
    else stale or invalid
        D-->>A: rejected
        A-->>U: 409 / validation error, original plan unchanged
    end
```

An export failure does not undo a successfully saved plan; export retry from immutable revision. If save response lost, retry same idempotency key returns existing commit, not a second revision. Transaction checks owner, expected head version and unique idempotency record; server never trusts browser candidate metrics. No live collaboration UI in MVP, but conditional revisions prevent lost updates.

## 8. Data and contracts

### 8.1 Dataset and model readiness

No authorised public event-specific repair benchmark established; this is an advantage for feasibility but a limitation for external validity. Plan to create **50 team-authored synthetic scenarios during the event**, 35 development and 15 held-out by predeclared seed/family, plus tiny exhaustive oracle cases. Do not generate actual fixtures before authorised start. Use known feasible initial plans then explicit changes; include deliberately infeasible and feasible but difficult cases, 10/30/50/100/200 guests where measured. Include arrivals, cancellations, blocked seats, accessibility requests, lock conflicts, competing preferences and no-op. Keep groups of seeds/templates separated to avoid leakage. Generate labels from independent rules and exhaustive enumeration for tiny cases, not from candidate outputs. Synthetic data license can be chosen for team-authored assets; don't claim rights to external assets. OR-Tools Apache 2.0 project licence [R9], review bundled native dependencies and notices. AWS service terms apply. No mandatory Hugging Face models. Bedrock P1 model access and current provider terms remain open. No real names, phone numbers, health narratives, caste/religion attributes or guest contact data. Use consented planner feedback without real seating data if available.

### 8.2 Conceptual data model

| Record | Essential fields | Invariant |
|---|---|---|
| Event | owner_id, event_id, title, head_revision | owned and versioned |
| Guest | guest_id, display_alias, active, needs_accessible | stable IDs; aliases synthetic |
| Seat | seat_id, table_id, usable, accessible | venue-provided facts; unique ID |
| Rule | rule_id, type, guest_ids, seat_id if lock, hard flag, weight if soft | supported typed enum, bounded weight, valid references |
| PlanRevision | revision, parent, assignment map, snapshot hash, rules version, created_at | immutable; one seat per guest |
| Change | change_id, type, target ID, supplied fields | supported event only |
| SolveResult | solve_id, base_rev, input_hash, options, status, solver version, metrics, created_at, expiry | belongs to owner/event; no raw model output required |
| RepairOption | candidate_id, assignments, M, P, moved_ids, violation_ids, verifier status, solver status | checked server-side |
| Commit | idempotency_key, candidate_id, base/new revision, audit timestamp | no duplicate mutation |
| Export | revision, object key, sha256, format | immutable version reference; authorised retrieval |

```mermaid
erDiagram
    EVENT ||--o{ PLAN_REVISION : owns
    PLAN_REVISION ||--o{ GUEST_SNAPSHOT : contains
    PLAN_REVISION ||--o{ SEAT_SNAPSHOT : contains
    PLAN_REVISION ||--o{ RULE_SNAPSHOT : contains
    PLAN_REVISION ||--o{ SOLVE_RESULT : baseline
    SOLVE_RESULT ||--o{ REPAIR_OPTION : offers
    REPAIR_OPTION ||--o| COMMIT : selected_by
    PLAN_REVISION ||--o{ EXPORT : produces
```

Conceptual entities, not a mandate for separate tables. DynamoDB single-table keys can use OWNER#sub / EVENT#id and item types for revisions, solves, commits; exact keys and transactions in next TRD. Store guest/seat/rule snapshots compactly and cap byte size; never place secrets in keys. No schema migrations with Alembic needed for this NoSQL MVP; version JSON schema explicitly. DuckDB useful only as optional offline benchmark aggregation, not needed runtime.

### 8.3 API behaviour preview (planning contracts, full OpenAPI after approval)

| Endpoint | Behaviour |
|---|---|
| GET /health | Minimal status; no secrets or AWS credentials |
| POST /events | Create owned draft from typed plan; reject malformed/oversize imports |
| GET /events/{id} | Latest owned revision and current draft metadata |
| POST /events/{id}/publish | Validate baseline and commit initial immutable revision |
| POST /events/{id}/solve | baseRevision + change list + request key; returns VERIFIED_OPTIONS/PARTIAL/INFEASIBLE/UNKNOWN with option IDs; no state mutation to head |
| POST /events/{id}/commit | candidateId + expectedRevision + idempotency key; recompute checks and conditional write |
| GET /events/{id}/revisions/{rev}/export | Build/retrieve private CSV + summary after ownership verification |
| POST /events/{id}/draft-rules | Optional model proposal; no mutation |
| DELETE /events/{id} | Owner-initiated removal of stored data and exports or controlled teardown; no claim immediate backup purge |

Use structured errors `INVALID_INPUT`, `UNAUTHENTICATED`, `FORBIDDEN/NOT_FOUND`, `STALE_REVISION`, `RATE_LIMITED`, `SOLVER_UNKNOWN`, `VERIFY_FAILED`, `EXPORT_UNAVAILABLE`. HTTP 400/422 validation, 401/403 access, 404 non-owned resource, 409 stale, 429 quota, 503 backend outage. Domain infeasible and unknown are structured results, not generic HTTP 500. Bound payload, rows, JSON depth, alias lengths, weights, number of rules and compute budget. CSV export sanitises formula injection (cells beginning with =,+,-,@ or control characters); parse without arbitrary code execution.

## 9. Product experience and features

### 9.1 P0, P1 and deferred scope

| Priority | Feature | Acceptance evidence |
|---|---|---|
| P0 | Sample/import baseline + validate | Import actual CSV or load owned sample; show missing/duplicate IDs; publish only feasible plan |
| P0 | Table/seat and rule editor | Typed supported constraints, explicit accessibility and lock labels |
| P0 | Change intake | Arrival/cancellation/seat blocked/accessibility change; preview before solve |
| P0 | Solver and independent verifier | Real CP-SAT, ≥1 valid option when found; no silent relaxation; correct status |
| P0 | Bounded repair frontier | Display actual distinct M/P choices, all moves, hard validation, affected rule IDs |
| P0 | Conflict explanation | Show direct proof or sufficient conflict with honest status; allow explicit input revision |
| P0 | Versioned save and export | Conditional commit, stale conflict handling, downloadable revision-tagged CSV and evidence |
| P0 | Real AWS execution | Deployed solver, data persistence and evidence, protected access |
| P0 | Benchmark and audit | Frozen fixtures, baselines, raw results and tests during event |
| P1 | Natural-language constraint drafts | Genuine model call + human confirmation, no unsafe mutation |
| P1 | Undo via new revision / richer export | Never rewrite history; validate restored plan against current facts |
| P1 | Enhanced motion and marketing story | No fake buttons; only after core is reliable |
| Deferred | Multi-role SaaS, full signup/profile, external RSVPs, seat geometry CAD, adjacency, notifications, analytics, enterprise SSO, async scaling | Post-hackathon, not promised |

### 9.2 Screen inventory and premium direction

Landing: compact hero with problem and genuine before/after concept, CTA to workspace, architecture evidence and limitations. Sign-in: simple controlled demo access, no fake registration/profile. Workspace: left event summary and changes, centre scalable table map, right comparison panel. Persistent top bar shows event/revision, solved or draft state, solver latency, save/export disabled until valid. Import dialog has template and row errors. Rule editor shows explicit hard/soft distinction and allowed weights. Repair panel: option cards ordered by M and P with textual badges, selected overlay and diff list. Conflict panel: facts, rule IDs, planner actions and no commit. History/export: revisions and last change list. Small screens switch to table list, option drawer; no reliance on drag gestures. Keyboard tab order, visible focus, ARIA live status, reduced motion, contrast and icons+text (not colour only). Use licensed font or system stack. Motion is purposeful transition between baseline and repaired plan; avoid spectacle obscuring seats. Target screenshots and Playwright at 390px, 768px and 1440px. All states: empty, loading, invalid, no alternative, infeasible, timeout, stale, retry, offline/read-only. No invented product screenshots in submission.

Illustrative layout (not final UI):

```text
SeatShift | Reception A | Revision 7 | Verified / Draft
+------------------+----------------------------+-------------------+
| Change request   | Seat map: original/repair  | Repair options    |
| + late arrival   | A1 -> G6   A2 locked G2     | A  1 move   P=5  |
| needs access     | A3 -> G1   B2 -> G3         | B  2 moves  P=0  |
| rules / preview  | legend + keyboard list     | diff / confirm    |
+------------------+----------------------------+-------------------+
| Solver status · checked rules · timing · export current revision |
+-------------------------------------------------------------------+
```

## 10. Evaluation

### 10.1 Research protocol

No measured results yet. Freeze fixtures and protocol before held-out evaluation during authorised window. Record solver and verifier versions, model settings if used, container digest, seed, hardware, region, elapsed/warm/cold times, objective values/statuses, raw output and Git commit. Separate synthetic feasibility results from planner-user feedback. Baselines must share post-event input, hard constraints, solver library and total wall-clock budget (16s per case); same number of CPU workers/hints where appropriate and report differences. No favourable cherry-picked seeds. Small test set supports demonstration, not sweeping statistical claims.

| Baseline | Method | Question |
|---|---|---|
| B0 | Greedy local seat repair with locks; declare failure if no valid candidate | Simple practical comparator |
| B1 | Full CP-SAT reoptimisation of P, same hard constraints, tie-break stable without movement objective | Does explicit disruption management reduce moves? |
| B2 | CP-SAT weighted M/P with several fixed weights under same total time | Does budgeted sweep expose meaningful options? |
| B3 | Strong epsilon-constraint CP-SAT frontier without SeatShift explanatory/commit UI | Same mathematical family; compare workflow value, not falsely claim algorithmic novelty |
| B4 | Exhaustive search on tiny cases | Verify feasibility, minimum move and frontier objective pairs |
| B5 optional | Typed form vs reviewed model-generated rule draft | Input effort at matched rule accuracy |

Run B0–B3 across 15 held-out scenarios and development set, compare paired per scenario. Each method reports failures and unknowns; no averaging only successes without coverage. Use identical initial plan. For B3 use same budget sequence and objective definition for a fair algorithmic comparison, then an explanation/UX ablation with same output. Report outcomes in stratified size groups. For tiny cases enumerate independently; use dedicated tests for cancellation, duplicate seat, lock conflict, missing reference, stale revision, incorrect cost, verifier rejection, timeout, duplicate commit and no-op. Inject deliberately corrupted candidate and race two saves; assert only one succeeds and old state remains consistent. Test cloud access and actual export separately from mocks.

### 10.2 Proposed metrics and decision thresholds

| Metric | Definition / threshold (proposed, not measured) |
|---|---|
| Hard violations | Count independently detected violations per returned plan; target 0 across all returned and committed plans; any violation blocks release |
| Coverage | Number of feasible scenarios with ≥1 verified option / eligible feasible scenarios; target ≥90% at measured supported cap; separate unknown ground-truth cases |
| Disruption | M surviving guests with changed exact seats; target ≥20% fewer moves vs full reopt median paired reduction on cases with baseline M>0 and both feasible; report absolute M and P and coverage to avoid trading away utility silently |
| Preference cost | P sum weighted soft violations; compare at matched M or report trade-off, no arbitrary preference sacrifice |
| Frontier quality | No dominance among returned pairs, verified by independent check; compare exact tiny frontiers and useful distinct options vs B2/B3 |
| Status validity | No false INFEASIBLE on tiny known feasible; no UNKNOWN marketed as proof |
| Latency | Median/p95 end-to-end cloud solve; target p95 ≤25s on supported fixture cap, report cold vs warm and timeout count; shrink cap if not met |
| Save integrity | 100% stale/duplicate test cases rejected or idempotently returned; no revision corruption |
| UX benefit | Optional 3–5 consented evaluators perform same paired tasks with order counterbalanced; record completion, time, errors and choice justification; report raw medians/limitations; aim ≥20% lower decision time vs raw frontier at matched accuracy, not guaranteed |
| AI extraction | Optional supported-rule exact match, hard/soft misclassification, review edits, latency and cost; no auto application; drop if fails |

A valid plan is not an optimal plan. B3 may produce identical frontier values; this is expected for equivalent mathematics. If so, report no algorithmic gain and test workflow improvement only. A user trial without planners is a convenience usability study, not proof of market demand. If user study unavailable, mark UX hypothesis unverified, retain deterministic outcome evaluation. Use confidence intervals only where meaningful (paired bootstrap exploratory with small N; report sample size). No fabricated results table. Final demo must display actual measured metrics with denominator, commit and dataset version.

## 11. Security, privacy and reliability

### 11.1 Trust boundaries

```mermaid
flowchart TD
    U[Untrusted browser / uploaded CSV] -->|JWT and validated input| A[Trusted API]
    A -->|Typed bounded data| S[Solver]
    S -->|Untrusted candidate output| V[Independent verifier]
    V -->|Verified candidate + owner and revision| D[(Private state)]
    D -->|Authorised revision only| E[Private export]
    A -. P1 pseudonymous rule text .-> M[External managed model boundary]
    M -. untrusted proposed rule .-> A
```

| Threat | Control and test |
|---|---|
| Cross-event access | Owner check for every resource; server derives owner from verified JWT sub; test two accounts and forged IDs |
| Solver DoS | Caps, bounded deadline, concurrency/throttle, per-owner quota; reject huge input before solver |
| Invalid plan/metric tampering | Immutable server candidate, independent revalidation at save; test forged candidate and corrupt cost |
| Lost update / replay | Conditional transaction, idempotency key scoped to owner/event; concurrent save test |
| Malicious CSV or rule | Strict enum/schema, no eval, size bounds, export formula escaping, HTML escaping; test malicious cells |
| Guest information exposure | Synthetic aliases only, no health details; private storage, TLS, encryption at rest, no raw guest data in logs |
| Prompt injection (P1) | Read-only typed tools, no external actions, human-confirmed rules, model output untrusted; test instructions to bypass locks |
| Cost abuse / leaked credentials | Least privilege roles, no frontend AWS keys, deployment role separate, budget alerts and concurrency limits, no public unauthenticated write |
| Stale export | Export tied to immutable revision and hash; label revision; presigned expiry and no URL logs |
| Dependency risks | Lockfiles, licence manifest, dependency scan, pinned image digest; record actual AI coding assistant usage |

Retention proposal: demo synthetic data 7 days, logs 3–7 days, exports 7 days; teardown after judging access window confirmed. DynamoDB TTL is asynchronous, so owner deletion should explicitly remove data and objects; TTL only housekeeping. No production-grade data compliance or accessibility guarantee. Minimal telemetry: event/solve IDs (random), status, duration, candidate count, verifier reject count, revision conflict count; redact payloads and tokens. CloudWatch alarms on repeated errors and cost anomalies if available. Backups: immutable plan revisions + explicit export, no formal disaster recovery SLO; restore requires validation. S3 default encryption and public access block, IAM roles scoped to table/bucket resources; no secret storage if no secrets besides account-managed credentials. If model enabled, review provider data handling and cross-region inference, never send personal information.

### 11.2 Failure handling

Invalid baseline → fix form before publish. Solver UNKNOWN → unchanged plan, show measured partials only if verified. Proof of no feasible solution → conflict view. AWS unavailable → clear offline status, no cloud-save fiction; local solve may be labelled as such, commit disabled until backend reachable. Lost response after commit → idempotency lookup. Export fails → retry exact revision without new commit. Auth expired → sign in, preserve only non-sensitive draft locally if appropriate. Cold start → progress feedback and bounded request; no indefinite spinner. Deployment regression → revert to previous tagged image/stack version; do not destructively rollback persisted revisions. All high-risk paths tested before recording.

## 12. Cost and account readiness

### 12.1 Estimate before credits (USD)

Planning allowance **$4–12** including contingency. Not guaranteed billed total or AWS quote. No paid provisioning authorised. Confirm account plan, credits eligibility/expiry and region pricing; AWS Free Tier and event credit request are conditional, not guaranteed cumulative balances. Example computation uses AWS published illustrative x86 tier rate $0.0000166667/GB-s [R25], not a Mumbai quote.

| Item | Four-day assumed workload | Planning estimate |
|---|---|---:|
| Solver Lambda | 500 runs × 12s × 2 GB = 12,000 GB-s; example rate + 500 request charges | ~$0.20 compute + tiny requests |
| Other Lambda | 2,000 × 0.5s × 2 GB = 2,000 GB-s | ~$0.033 compute |
| API Gateway | 2,500–5,000 HTTP API calls | ~$0.01–0.05 allowance; verify regional tier |
| DynamoDB | ≤20,000 read/write units, small records and transaction multiplier; <0.1 GB | $0.10–0.50 allowance |
| S3 + ECR | <0.1 GB exports, ~1 GB image and limited requests | $0.10–0.75 allowance |
| Static hosting | Limited build minutes, <1 GB served | $0.25–2 allowance |
| CloudWatch | ≤0.1 GB logs, few metrics; avoid high-cardinality custom metrics | $0.10–0.75 allowance |
| Cognito | Small controlled demo users | verify account-specific pricing; allowance $0–1 |
| Optional Bedrock | 100 calls × 1,000 input/300 output = 0.1M/0.03M tokens; at illustrative $1/$3 per M = $0.19 | reserve $0.25–2; selected model quote pending |

Subtotal based on assumptions roughly $1–8; choose $4–12 envelope for retries and contingency, not a guarantee. Charges may include taxes, egress, additional storage, failed invocations, hosting plan, model reasoning tokens. Example stress case 2,000 solves × 20s × 2 GB = 80,000 GB-s ≈ $1.33 compute at illustrative rate; abuse can exceed assumptions. Hosting and optional services may dominate. Price each chosen region on AWS calculators before provisioning. Post-submission idle hosting/storage may continue billing; explicitly delete resources or keep controlled access only with team approval. Do not claim any service is automatically free. See [R25–R31].

### 12.2 Readiness and controls

Before start, confirm team members and AWS Builder Center verification, account owner, credits/plan, region/quotas, permission to create Lambda/ECR/API/DynamoDB/S3/hosting/Cognito and SAM deployment; no project deployment before start. Independent practice allowed under rules. During authorised window, test actual account and model permissions; configure budget notification (e.g. $5/$10), request quota, reserved concurrency, max 500 development solves unless approved, cap tokens and retries, retention, tags and teardown. AWS Budgets alerts delayed and not hard caps. No long-lived GPUs, NAT or provisioned concurrency. If credit/paid access not approved, use qualifying AWS open-source local workflow with real SAM demonstration after organiser rule confirmation; don't claim cloud deployment. If only local OR-Tools (not qualifying AWS tech) and no actual AWS usage, not eligible: stop/review.

## 13. Business, scaling and research

### 13.1 Value hypothesis

Current alternative is planner time, not a proven monetary loss. Proposed benefit: fewer last-minute notifications, faster recovery, explicit conflict explanations, more reliable versioned exports and better planner control. Example projected calculation: 4 change incidents per event × 10 minutes manual repair = 40 minutes; at 4 minutes each using SeatShift = 16 minutes, hypothetical 24 minutes saved. Neither incidence count nor time has been observed; validate through paired tasks and planner interviews. Do not advertise this as measured saving. Useful commercial wedge: per-event or planner subscription, CSV integration with existing event tools, optional venue constraints library. No pricing commitment, TAM, customers or revenue claimed. Adoption barrier: existing spreadsheets/products and need to encode rules; simple import, readable result and no new guest app address it. Start with planners who use assigned seating; not every Indian event needs this.

### 13.2 Scaling plan

MVP one planner per event, ≤200 guests/seats and ≤500 rules, bounded solver and measured reliable cap. Serverless scales independent events subject to concurrency; throttle per owner and global capacity. Post-event architecture could split API/solver worker, SQS jobs, durable status, idempotent workers and DLQ for longer solving; cache keyed by canonical input+solver config, use neighbourhood repair or decomposition only after testing cross-table constraints; benchmark larger 500+ events, don't assume linear scaling. Multi-tenant RBAC, team invitations, SSO, audited deletion, backups and accessible venue maps are future hardening. Current prototype is not production-certified. Use AWS Well-Architected principles [R32] as review guide (least privilege, metrics, controlled costs, no idle waste), not certification.

### 13.3 Research opportunity

Potential study: bounded preference–disruption trade-off under dynamic constraints, human selection quality, independently verified solutions and actionable conflict explanations. Candidate contribution is workflow and evaluation, not guaranteed publishable algorithm. Could extend to dynamic scheduling, allocation and human-in-the-loop multiobjective optimisation. A paper would require larger diverse real/consented datasets, strong solver comparators, user study ethics, reproducibility, statistical analysis and explicit limits. Hackathon evidence is initial feasibility only. Novelty confidence moderate for specific UX hypothesis, low for algorithmic novelty. Do not claim global uniqueness or guaranteed publication.

## 14. Four-day plan

Assume two members, 84 combined focused person-hours (not 88 hours per person), 28–40 core estimated, remainder for integration, evaluation, UX, security, recording and contingency. Confirm actual team capacity; no assumption of 3rd/4th member. Suggested 11+11+11+9 focused hours per member, sleep and breaks outside. Member A: algorithm, verifier, fixtures/baselines; member B: interface, AWS/API/persistence; both test and review. If 3rd member confirmed, allocate evaluation/UX; if 4th, security/demo, not more scope. Times IST. Internal deadline 20 Dec 20:00 with four-hour buffer.

| Date / effort combined | A | B | Exit evidence |
|---|---|---|---|
| Dec 17 08:00–14:00 (first 4–6 elapsed h; ~10 person-h) | Minimal typed example, CP-SAT one budget, independent check | Fresh repo, shared contracts, small SPA, SAM/API deploy, real request | Browser → real AWS solver → checked repair; one conflict or invalid request; CloudWatch request ID |
| Dec 17 remaining (~12h) | Hard/soft rules, anchor and options | Revision store, sample/import, map | End-to-end single event and save; stale rejection basic |
| Dec 18 (~22h) | Frontier, statuses, conflict explanation, fixture generator | Comparison, export, access and error states | P0 integrated and tests; no unverified placeholder interactions |
| Dec 19 (~22h) | Freeze benchmark, run baselines, inspect failures | Browser/accessibility/security, AWS measurements, polish | Actual metrics, audit, final cap measured; only P1 if gates passed |
| Dec 20 (~18h) | Verify results, review docs, fix critical issues | Release, record, upload, signed-out checks | Freeze before noon if possible, submit by 20:00 IST after approval |

Total 84 planned focused person-hours. Proposed allocation: 36 core, 14 integration/AWS, 12 verification/benchmark, 8 product polish/accessibility, 8 recording/docs/submission, 6 contingency. Overlap with day assignments, not additive. If core exceeds 40, spend contingency and drop P1 before compromising verification. No project repository, code or fixture generation before authorised start. During event use truthful Git history, small feature branches, Conventional Commits, PR review and CI; actual phase contracts follow approval. No need to manufacture commits or claim all features complete merely because build succeeds.

**Critical path:** access + typed input → real minimal solver/verifier → browser integration → versioned commit → frontier → frozen tests → recorded evidence. P0 quality gates: first slice by 14:00 Dec17; if missed, freeze scope to sample CSV and two options, drop model and animations. By evening Dec18 if solver/validator cannot produce reliable options, simplify supported rules and measured cap. By Dec19 morning if no working AWS/qualifying AWS path, reconsider eligibility; if baseline shows no useful trade-off, report honestly and reconsider direction with user. No major features after Dec19 evening. Fix P0 defects before recording; don't fake metrics or logs. Do not submit without approval.

## 15. Judging and demonstration

| Criterion | Score estimate | What judges should see |
|---|---:|---|
| J1 idea and impact | 8 | Specific last-minute change, meaningful trade-offs and measurable recovery; no unsupported market claims |
| J2 built on AWS | 7 | Actual Lambda solve, AWS revision transaction, export and CloudWatch trace; justified services |
| J3 design/usability | 9 | Seat map + list, accessible option comparison, no decorative dead buttons |
| J4 execution | 9 | Real solver, independent verification, conflict and stale handling, benchmark evidence |
| J5 demo video | 9 | Immediate before/after, actual interaction, measured outcomes and AWS proof |

Engineering score 84/100 (8 algorithm, 8 architecture, 9 evaluation, 8 security, 9 ownership). Demonstrate each member's genuine work in repo and be able to defend objective, proof limits, AWS service boundaries and trade-offs. Not an official recruitment rubric.

### 15.1 170-second video storyboard

| Time | Visual and narrative | Evidence |
|---|---|---|
| 0–15s | Published reception plan, late guest needs accessible seat. “Don't redo the entire arrangement.” | Clearly synthetic scenario, problem hook |
| 15–35s | Show baseline and rule commitments, original state | Actual published revision and constraint UI |
| 35–80s | Enter change, invoke real solver, compare two verified options | Actual request + computed moves/penalties; no prefilled fake output |
| 80–105s | Inspect diff, select and save, download revision | Actual conditional commit and export |
| 105–122s | Demonstrate lock conflict / no valid repair | Real proof or direct conflict, no unsafe override |
| 122–145s | Architecture with Lambda, DynamoDB, S3 and request log | Redacted real AWS invocation / revision evidence |
| 145–165s | Held-out baseline chart, counts, latency and limitations | Real measured data, no fabricated claims |
| 165–170s | Closing pitch and repository link | What built during event |

Leave 10 seconds below 180s. If actual solve takes longer, edit waiting footage honestly with visible elapsed time; don't pretend prerecorded output is live. No mandatory live judging assumed. README: problem, actual features, architecture, AWS evidence, setup, dependencies, tests, benchmark data, known limits, credits/licences, AI coding tools, team ownership, demo. YouTube public/unlisted, signed-out verification. No real names/credentials in screen recording. Prior winner lessons (Beacon safety gate, WristHeat deterministic core, JunkSnap end-to-end workflow) motivate visible verification, not copying those projects.

## 16. Risks and approval gates

| Risk | Impact | Mitigation / stop condition |
|---|---|---|
| Equivalent commercial repair frontier | High novelty risk | Trial/document further if accessible; compare with strong B3; don't claim missing feature merely from docs |
| No meaningful preference/disruption alternatives | High | Predeclare varied scenarios, report single-option rate; abandon broad novelty claim if no useful choices |
| CP-SAT slow at scale or cold start | High | Global deadline, smaller cap, hints, partials; no false infeasible claims |
| AWS access/account cost unresolved | High | Verify account and permissions, budget approval, actual SAM fallback rule confirmation; no unauthorised paid use |
| AWS feels incidental | Medium | Show actual server-side solve and revision concurrency, evidence exports and deployment; don't add services just for count |
| Model unavailable or incorrect | Low for P0 | Manual typed form; optional P1 dropped |
| Invalid candidate or stale commit | High | Separate validator + atomic revision; release blocker |
| Sensitive guest information or biased rules | High | Synthetic-only, no identity inference, bounded allowlist, reject unsupported segregation, private storage |
| UI incomplete | Medium | P0 user journey before marketing/animation; actual browser verification |
| Time/team capacity | High | Two-member conservative assumptions, daily gates, no P1 without P0 |
| Benchmark overfit / weak comparator | High | Frozen seeds/families, equal budgets, strong B3, honest negative results |

### 16.1 Gate register

- **Competition:** conditional — fresh build, team eligibility and AWS demo must be confirmed.
- **Relevance:** evidence of established planning domain; direct local user validation open.
- **Novelty:** broad novelty refuted; bounded workflow hypothesis narrowed but unproven.
- **Data:** owned synthetic design requires no external licence; actual generation and labels pending authorised window.
- **Technology:** documented solver and AWS capabilities verified; actual dependency compatibility, account permissions and regional price not tested.
- **Feasibility:** proposed 28–40 core hours, 84 total; team composition and cap unconfirmed.
- **Security:** controls designed; no test evidence yet.
- **Demo/evaluation:** concrete storyboard and thresholds; no results yet.

### 16.2 Approval decision

Approve SeatShift V2 as the selected planning direction, or reject/reopen the top-three comparison. Approval is not authorisation to implement early or spend money. The subsequent stages are AWS technology/cost feasibility (account-specific), general PRD/TRD/HLD/LLD, product UX design, architecture freeze and detailed phase specifications. This document deliberately stops before creating those artifacts. Confirm team size, access, allowed budget and supported event scope before architecture freeze. Do not proceed automatically.

## 17. References and evidence register

Public links below support the specific factual claims; selected key sources rechecked 8 Dec 2026, not all original portfolio sources revalidated today. Existing products not independently executed. Source versions may change. Local planning archives used as internal decision history, not external citations.

| ID | Source | Evidence / limit |
|---|---|---|
| R1 | [Winter Hacks overview](https://www.wemakedevs.org/aws/winter) | Official open theme, AWS, judging and event timeline |
| R2 | [Winter Hacks rules](https://www.wemakedevs.org/aws/winter/rules) | Updated Nov 30; eligibility, new build, disclosure and submission |
| R3 | [Announcing Winter Hacks](https://www.wemakedevs.org/blogs/announcing-winter-hacks) | Dec 7 announcement confirms timing, interview distinction, submission |
| R4 | [Lewis & Carroll 2016 — Cardiff repository](https://orca.cardiff.ac.uk/id/eprint/90131/), [DOI](https://doi.org/10.1057/jors.2016.34) | Practical seating research; numerical tables not extracted |
| R5 | [PerfectTablePlan automatic layout](https://www.perfecttableplan.com/html/WebHelp/Automatic_layout.htm) | Genetic scoring and auto assignment |
| R6 | [PerfectTablePlan improve automatic assignment](https://www.perfecttableplan.com/help/72/mac/html/improve_auto_seat_assignment.htm) | Locks, proximity scores and manual selection |
| R7 | [Timefold non-disruptive replanning](https://docs.timefold.ai/timefold-solver/latest/responding-to-change/non-disruptive-replanning) | Explicit penalty on changed published assignments |
| R8 | [Google CP-SAT solver](https://developers.google.com/optimization/cp/cp_solver/) | Integer model and status semantics |
| R9 | [OR-Tools repository](https://github.com/google/or-tools), [licence](https://github.com/google/or-tools/blob/stable/LICENSE) | Apache 2.0 software, verify bundled dependencies |
| R10 | [CP-SAT proto](https://github.com/google/or-tools/blob/stable/ortools/sat/cp_model.proto), [assumptions example](https://github.com/google/or-tools/blob/stable/ortools/sat/samples/assumptions_sample_sat.py) | Sufficient infeasible assumptions, not necessarily minimal |
| R11 | [WhyUnsat SAT 2026](https://drops.dagstuhl.de/entities/document/10.4230/LIPIcs.SAT.2026.39), [full HTML](https://drops.dagstuhl.de/storage/00lipics/lipics-vol377-sat2026/html/LIPIcs.SAT.2026.39/LIPIcs.SAT.2026.39.html) | High-level conflict explanations, example-specific result |
| R12 | [Mavrotas 2009](https://doi.org/10.1016/j.amc.2009.03.037) | Established epsilon-constraint methodology |
| R13 | [AUGMECON-R](https://link.springer.com/article/10.1007/s12351-020-00574-6) | Exact multiobjective linear programming prior art |
| R14 | [Lambda container images](https://docs.aws.amazon.com/lambda/latest/dg/images-create.html) | ECR same region and container constraints |
| R15 | [HTTP API quotas](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-quotas.html) | Maximum integration timeout 30s |
| R16 | [DynamoDB optimistic locking](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/BestPractices_OptimisticLocking.html) | Conditional version writes |
| R17 | [DynamoDB concurrency patterns](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/BestPractices_ImplementingVersionControl.html) | Transactions/optimistic locking alternatives |
| R18 | [HTTP API JWT authorizers](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html) | JWT/Cognito integration |
| R19 | [S3 presigned URLs](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html) | Time-limited access, bearer URL caution |
| R20 | [AWS SAM docs](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/what-is-sam.html) | Infrastructure and local development reference |
| R21 | [AWS asynchronous API pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/patterns/process-events-asynchronously-with-amazon-api-gateway-and-aws-lambda.html) | Future jobs alternative, not P0 |
| R22 | [Bedrock structured output](https://docs.aws.amazon.com/bedrock/latest/userguide/structured-output.html) | Optional schema-constrained inference; verify supported model |
| R23 | [Strands Agents repository](https://github.com/strands-agents/sdk-python) | Optional agent SDK; source/licence verification required at pin |
| R24 | [Bedrock model support](https://docs.aws.amazon.com/bedrock/latest/userguide/models-supported.html) | Model/region readiness reference, no account check |
| R25 | [Lambda pricing](https://aws.amazon.com/lambda/pricing/) | Example x86 compute rate, regional pricing varies |
| R26 | [API Gateway pricing](https://aws.amazon.com/api-gateway/pricing/) | Usage pricing source |
| R27 | [DynamoDB pricing](https://aws.amazon.com/dynamodb/pricing/) | On-demand read/write and storage pricing |
| R28 | [Amplify Hosting pricing](https://aws.amazon.com/amplify/amplifyhosting/) | Hosting pricing; don't assume full-stack plan |
| R29 | [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) | Model-specific charges, optional |
| R30 | [AWS Free Tier](https://aws.amazon.com/free/) and [event credits request](https://www.wemakedevs.org/forms/winter-hacks-credits-request) | Conditional benefits; not verified account balance |
| R31 | [S3 pricing](https://aws.amazon.com/s3/pricing/), [ECR pricing](https://aws.amazon.com/ecr/pricing/), [CloudWatch pricing](https://aws.amazon.com/cloudwatch/pricing/), [Cognito pricing](https://aws.amazon.com/cognito/pricing/) | Account/region-specific billing checks |
| R32 | [AWS Well-Architected](https://aws.amazon.com/architecture/well-architected/) | Review principles, not certification |
| R33 | [First Commit results](https://www.wemakedevs.org/aws/first-commit/projects), [Environmental Hacks results](https://www.wemakedevs.org/aws/env/projects) | Historical competition examples |
| R34 | [Anonymizing Test Data in Android](https://arxiv.org/abs/2402.07460), [Speedscale](https://docs.speedscale.com/concepts/replay/), [Keploy security](https://keploy.io/docs/traffic-replay/security/) | ReplayCapsule's strong adjacent evidence; earlier Stage 05 review |
| R35 | [DocMatch](https://github.com/franklinmdev/docmatch), [Conformal KIE 2026](https://link.springer.com/article/10.1007/s10032-026-00572-y) | InvoiceProof prior art; earlier review |
| R36 | [Chronicle](https://aclanthology.org/2026.realm-1.71/), [Causal Agent Replay](https://arxiv.org/abs/2606.08275) | FlowWitness overlap; earlier review |

Internal history: `COMPETITION_AND_WINNING_STRATEGY.md`, `AWS_REQUIREMENTS_AND_RESOURCE_ANALYSIS.md`, `OFFICIAL_IDEAS_AND_PREVIOUS_WINNERS.md`, Stage 01 AWS/previous winners/feasibility reports, Stage 02 industry/papers/competitors/feasibility reports, Stage 03–04 `IDEA_CATALOGUE.md`, `SCORECARD.csv`, archive of 30 ideas, Stage 05–06 `EXECUTIVE_DECISION_AND_PRIOR_ART_MATRIX.md`, `REVISED_RANKING_AND_SENSITIVITY.md`, `REVISED_SCORECARD.csv`, `SEATSHIFT_ADVERSARIAL_REVIEW.md`, `REPLAYCAPSULE_ADVERSARIAL_REVIEW.md`, `INVOICEPROOF_ADVERSARIAL_REVIEW.md` and other candidate reviews. Stage 07 supersedes the preliminary recommendation for decision purposes only; earlier materials retained as history.

**End of Stage 07. Awaiting explicit idea approval.**
