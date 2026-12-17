# SeatShift — repair frontier

**Code Blooded | Winter Hacks 2026 | Stage 05–06 | 8 Dec 2026 | v2 planning review**

**Prior candidate ID:** 02 · Previous score 83.5/100 (rank 5) · Unchanged v1 re-score 78.5 · Proposed v2 83.5 (rank 1 of 10) · Risk-adjusted 80.5

All scores provisional, not measured. Neither v1 nor v2 selected. Sources are public evidence inspected for capabilities; negative claims require trials or direct confirmation.

## 1. User and problem

A wedding/event planner has a published seating plan. A guest needs an accessible seat, another guest cancels, and two groups have separation preferences. Reoptimizing all 200 seats can unnecessarily disturb already communicated assignments. Original product promised minimum changes and explanations; these are established optimization techniques. The refined product should expose a small, independently validated set of trade-offs between disruption and preferences rather than one opaque optimum.

| Comparator | Established capability | Novelty consequence |
|---|---|---|
| [PerfectTablePlan automatic assignment](https://www.perfecttableplan.com/help/72/windows/html/improve_auto_seat_assignment.htm) | Proximity preferences, seating score and suggestions | Auto-seat planning not novel |
| [PerfectTablePlan locked seats](https://www.perfecttableplan.com/help/72/windows/html/seat_assignment.htm) | Lock individual guests/groups; automatic/manual edits | Keeping fixed guests is baseline |
| [Timefold non-disruptive replanning](https://docs.timefold.ai/timefold-solver/latest/responding-to-change/non-disruptive-replanning) | Penalty for deviation from published plan | Minimum moves is established |
| [OR-Tools CP-SAT](https://developers.google.com/optimization/cp/cp_solver/) and [proto](https://github.com/google/or-tools/blob/stable/ortools/sat/cp_model.proto) | Feasibility, optimization, assumption subsets, bound/status | Solver and UNSAT explanation not novel |
| [WhyUnsat, SAT 2026](https://drops.dagstuhl.de/storage/00lipics/lipics-vol377-sat2026/html/LIPIcs.SAT.2026.39/LIPIcs.SAT.2026.39.html) | High-level constraint explanations | Raw unsat-core display not enough |

No product trial or patent freedom-to-operate check. Existing auto-seat and planning tools are strong; absence of a specific Pareto UX has not been established.

## 2. Refined product: bounded repair frontier

Offer two or three distinct certified-feasible repair plans at declared change budgets, each with move count, soft-preference loss and reason. Provide explicit conflict explanation when no permitted change is feasible. Only a human may choose among permitted soft-rule relaxations; hard accessibility, capacity and locked seat commitments remain hard. A wedding planner may value three small repair options over one solver score. Novelty hypothesis is decision-support UX and measurable review efficiency, not CP-SAT or Pareto optimization.

Example (synthetic): eight seats, accessible seat A1 taken by movable guest G1; newly arriving guest G9 needs A1. Guest G1 may move to an unused seat B4, but family preference G1 near G2 suffers. Option A: one moved existing guest, one soft penalty. Option B: two existing moves to keep family near. If A1 is genuinely locked and no other accessible seat exists, report infeasible and ask planner to add accessible capacity; never silently violate accessibility. Guest arrival is not counted as moving an existing guest. Actual move/penalty counts are produced by solver, not hard-coded in demo.

```mermaid
flowchart TD
 A[Published plan and change event] --> B[Typed constraint editor]
 B --> C[CP-SAT model]
 C --> D[Feasibility and bounded objective sweep]
 D --> E[Independent plan validator]
 E --> F[Non-dominated option comparison]
 E --> G[Conflict explanation if infeasible]
 F --> H[Human chooses and saves revision]
 H --> I[DynamoDB plan state and S3 export]
```

Let x[g,s] binary seat assignment. Each active guest gets exactly one allowed seat, each seat ≤1, accessible guest only approved seats, lock immutable, separation/adjacency explicitly represented. Hard rules never relaxed. Soft cost P=sum weighted violations; M=sum over previously assigned surviving guests of changed seat indicator. Solve min P subject to M≤k for k in {1,2,4,8} within remaining time; include min-M solution as anchor. Deduplicate and remove dominated pairs (M,P). If solver says OPTIMAL, report optimum for that bounded problem, not global frontier for omitted budgets. FEASIBLE reports incumbent and bound; UNKNOWN is unknown, not infeasible. Assumption core may be sufficient but not minimal; if needed bounded deletion shrink, validate every remaining subset. Don't call it minimum conflict unless proof. Independently recompute capacity, accessibility, all hard and soft constraints. Use max guest count 200, 10–30 tables, bounded solve 5–10 seconds per option; benchmark actual Lambda memory. Cancel or show partial verified results on timeout. Use synthetic non-sensitive preferences, no inferred caste/religion, no discriminatory segregation.

AWS: Lambda container for CP-SAT ([OR-Tools repo](https://github.com/google/or-tools)); API Gateway, DynamoDB conditional plan revision and S3 export. Optional Strands/Bedrock converts natural language to typed candidate preferences, human confirmation mandatory; compare against manual editor. Cloud meaningful for reproducible on-demand compute and revision-controlled collaboration, not claim algorithm uniquely AWS-enabled. If Bedrock unavailable use typed form, no forced agent. Use one region and fixed wheel/container arch, small job queue only if timings require. Local CP-SAT is fallback; actual qualifying AWS demo still mandatory. Source licenses check OR-Tools package and all native deps; owned fixture generator no external rights dependency.

## 3. Research and evaluation

WhyUnsat (SAT 2026) addresses explanations for unsatisfiable high-level constraints; OR-Tools documentation states sufficient assumptions need not be minimal. Timefold shows a published-plan penalty; do not claim novel objective. No wedding-specific benchmark established; generate 50 scenarios during event, 10/30/50/100/200 guests, randomized feasible initial plans then cancellations/arrivals/accessibility changes, including unsatisfiable cases. Reserve 15 unseen scenario seeds and types; manually verify tiny cases via exhaustive enumeration. Baselines: full reoptimization with same hard constraints, locked-seat greedy repair, CP-SAT weighted moves/preferences, CP-SAT epsilon-constraint frontier without explanation/UX. Compare same time budgets; metrics hard-constraint violations, M, P, solve latency, feasibility status accuracy, dominated option rate and planner time to select a repair. Targets: zero invalid plans, frontier no dominated options among returned set, at least 20% fewer moves than full reopt on eligible cases, and demonstrable preference trade-off beyond weighted baseline. Compare with strong epsilon frontier for workflow benefit, not falsely claim numerical superiority. If no realistic scenarios produce meaningful different options, or commercial tool already offers equivalent decision UX, reject. Small convenience user test optional (consented; no exaggerated user benefit).

P0: one planner, CSV/import or sample plan, accessible seat map, two changes, frontier and conflict view, verified save/export. P1: plain-language rule suggestions; don't prioritise animation over working map. Deferred full event SaaS, real-time multi-user collaboration, seating chart design editor. UX: accessible floor plan/table list synchronized, changes highlighted with symbols and text, option cards with trade-offs, explicit undo and save revision. Demo 0–20s sudden change, 20–80s repair choices, 80–115s hard conflict explanation and select plan, 115–150s actual AWS solver and benchmark, 150–170s close. Excellent three-minute clarity; potential AWS score lower than developer-native solutions.

**Verdict:** retain as low-risk candidate. No claim of global novelty. Primary weakness is mature tools plus modest AWS differentiation; it wins on delivery and demonstrability only if user workflow is exceptional and strong comparator validates benefit.

## Revised score and execution envelope

| Criterion | v1 re-score | v2 score | v2 rationale |
|---|---:|---:|---|
| J1 idea/impact | 7 | 8 | Concrete planner change; existing solvers reduce novelty |
| J2 AWS | 7 | 7 | Lambda solver + revision/export, but not uniquely AWS |
| J3 design/usability | 9 | 9 | Visual repair frontier and accessible conflict UI |
| J4 execution | 8 | 9 | Owned fixtures and bounded solver, no model dependency |
| J5 demo | 9 | 9 | Instant before/after and conflict outcome |

Core estimate **28–40 person-hours**, four-day allowance **$4–12** before credits; estimated primary residual risk 2×3=6/25. Separate engineering rubric (depth, architecture, independent evaluation, security, ownership) = [8, 8, 9, 8, 9]; 84/100. Not official Amazon criteria. All effort and cost numbers are planning assumptions.

## Competition, data and implementation boundaries

This is a planning artifact dated 8 December 2026, not an implementation. [Official rulebook](https://www.wemakedevs.org/aws/winter/rules) and [overview](https://www.wemakedevs.org/aws/winter) take precedence. No project-specific repository, code, data generation, training or paid infrastructure before 17 December, 08:00 IST; no reuse of team projects. Confirm all members, verification, final deadline, AWS credit/plan and prior-work disclosures. Use only team-authored synthetic or consented inputs created during the window; no third-party assets until rights, download and version are checked. A code repository license does not automatically license its datasets, model weights or screenshots. No real customer records, financial transfers, clinical staffing or production access. Use independent practice only before the start. No results in this report are candidate measurements.

**Shared delivery:** two-member provisional plan, 84 combined focused hours, 24 reserved for integration/testing/evaluation/security/demo/submission, leaving 60 core hours. A owns algorithm, fixtures and tests; B owns UI, AWS and deployment; both review each other's work. First 4–6 elapsed hours must include one real browser-to-backend-to-AWS/local qualifying AWS tool path, one failing case and one successful case. Day 17 finish slice; day 18 finish core; day 19 run frozen evaluation and accessibility checks; day 20 freeze, audit, record real results and submit by proposed 20:00 IST. Drop P1 if slice misses 6h. If core fails by Dec 19 morning, reduce scope or reject rather than fake results. Use scoped Git branches, truthful commits, secret scans, CI, typed API, local fixtures separately labelled from cloud evidence. No claim of production readiness.

**Common cloud budget:** [Lambda pricing](https://aws.amazon.com/lambda/pricing/), [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/), [Textract pricing](https://aws.amazon.com/textract/pricing/), [DynamoDB pricing](https://aws.amazon.com/dynamodb/pricing/). Planning envelope, before credits: 2,000 calls × 2 s × 1 GB ≈ 4,000 GB-s; at illustrative first-tier x86 rate $0.0000166667/GB-s plus $0.20/million requests, about $0.0671 (excluding other services). Text model example 300 × (3,000 input + 800 output) = 0.9M/0.24M tokens; illustrative $1/$3 per M yields $1.62, not a quotation for the chosen model. Region, model, output/reasoning tokens, multimodal input and repeated runs change the bill. Set explicit request/token/job limits, 3–7 day log retention, private buckets, least privilege, resource tags, alerts, manual teardown. Alerts are not hard spending caps. No paid provisioning approved. Access, quota, licensing and costs are gates, not assumed.

## Hard-gate disposition

| Gate | Status |
|---|---|
| Eligibility and originality | Conditional; team status, fresh build and disclosure pending |
| Meaningful AWS | Proposed architecture, real execution required |
| Real relevance | Plausible target problem, user validation pending |
| Lawful data | Owned fixture fallback; external rights/download unverified |
| Model and hardware | Verify selected actual device/region; no mandatory new training |
| Cost and time | Within provisional cap; account and person-hours unconfirmed |
| Demo and evaluation | Defined before/after and strong baseline; no measured results |
| Security and safety | Synthetic bounded scope only; independent controls and tests required |
| Novelty/value | Conditional, falsifier above mandatory |

**Approval gate:** A candidate remains conditional until actual eligibility/account/data constraints and viable differentiation are verified. During the authorized window collect actual evidence before describing success.
