# ShiftRepair — burden-aware options

**Code Blooded | Winter Hacks 2026 | Stage 05–06 | 8 Dec 2026 | v2 planning review**

**Prior candidate ID:** 23 · Previous score 83.5/100 (rank 6) · Unchanged v1 re-score 75.5 · Proposed v2 78.0 (rank 9 of 10) · Risk-adjusted 73.5

All scores provisional, not measured. Neither v1 nor v2 selected. Sources are public evidence inspected for capabilities; negative claims require trials or direct confirmation.

## 1. Problem and prior art

Campus facility or retail shift coordinator must replace one absent employee without disrupting others. Prior version promised non-disruptive schedule repair and fairness. [Timefold employee scheduling](https://app-us1.timefold.ai/models/employee-scheduling/v1) explicitly offers disruption minimization, skills, coverage and workload balance; [replanning docs](https://docs.timefold.ai/employee-shift-scheduling/latest/faq/planning-and-replanning) offer replacement suggestions and standby resources. [Timefold non-disruptive replanning](https://docs.timefold.ai/timefold-solver/latest/responding-to-change/non-disruptive-replanning) penalizes changes from published plans. [OR-Tools CP-SAT](https://developers.google.com/optimization/cp/cp_solver/) is established. [WhyUnsat SAT 2026](https://drops.dagstuhl.de/storage/00lipics/lipics-vol377-sat2026/html/LIPIcs.SAT.2026.39/LIPIcs.SAT.2026.39.html) addresses explanations. No assertion these products lack fair trade-off options. Avoid hospital deployment or real labor-law decisions; use simulated campus operations.

## 2. Improved variant: burden-aware alternatives

Show feasible repairs with explicit distribution of changes across workers relative to their published commitments, not just total changes. Example: worker A absent on Friday. Option 1 one replacement but worker B receives third late shift; option 2 two changes with more even burden. A coordinator chooses, staff not automatically assigned. If no qualified available replacement, return infeasible; no relaxation of hard rest/coverage rules.

```mermaid
flowchart LR
 A[Published roster and absence] --> B[Typed rules and worker constraints]
 B --> C[Bounded CP-SAT repair]
 C --> D[Independent validity and burden computation]
 D --> E[Options or conflict report]
 E --> F[Approved revision and export]
```

Binary x[worker,shift], coverage and one assignment per interval, availability, skills, fixed assignments, illustrative rest requirements and max hours all hard. Soft objective vector changed assignments, weighted preference loss, maximum added undesirable shifts per worker. Generate bounded options via epsilon sweep; report solver bound/status, never call feasible optimal. Fairness is defined explicitly as a workload-distribution proxy, not general fairness across protected groups. No demographic attributes. Independently recompute total hours and coverage. AWS Lambda container solver, S3 exported roster, DynamoDB compare-and-swap revision; optional model only proposes typed constraints and must be reviewed. Same local fallback and real AWS gate as SeatShift.

## 3. Data, methodology, evaluation

[INRC-II official specification](https://mobiz.vives.be/inrc2/?page_id=135) and [nurse rostering benchmark](https://www.schedulingbenchmarks.org/nrp/index.html) provide adjacent scheduling cases, but data license and mapping to campus shifts are unresolved. Do not claim healthcare suitability. Use 48 owned campus scenarios with 12 held-out seeds; fixture groups cover single absence, multiple absence, scarce skills, unavailable worker, impossible coverage and benign edit. Compare greedy replacement, full optimization, Timefold-style non-disruptive replanning, same CP-SAT with weighted burden and epsilon options. Equal solver time and constraints. Metrics valid coverage, moves, worst additional burden, soft penalty, latency, count of non-dominated returned options. Target zero invalid plans, measurable burden tradeoff without sacrificing hard constraints; reject if strong baseline already offers equivalent options and review effort. No observed numeric results from product pages. P0 one location/one week, absence input, two options, approval/export; P1 change notifications; deferred real hospital scheduling/payroll. UX weekly calendar with before/after assignments, reasoned changes and conflict status; demo 0–20s absence, 20–100s competing valid options, 100–135s actual cloud solve, 135–170s evaluation and scope.

**Verdict:** not independent top challenger unless a target user validates a gap not already served by Timefold; strong prior art, overlapping technical engine with SeatShift. No reason to build both. Lower score due domain complexity and weaker narrative. Retain only reserve.

## Revised score and execution envelope

| Criterion | v1 re-score | v2 score | v2 rationale |
|---|---:|---:|---|
| J1 idea/impact | 7 | 8 | Real scheduling need, mature direct prior art |
| J2 AWS | 7 | 7 | Lambda optimisation and revision, lower AWS differentiation |
| J3 design/usability | 8 | 8 | Roster changes understandable but complex constraints |
| J4 execution | 8 | 8 | Bounded campus domain, hard coverage rules |
| J5 demo | 8 | 8 | Visible options and coverage tradeoff |

Core estimate **30–44 person-hours**, four-day allowance **$4–12** before credits; estimated primary residual risk 3×3=9/25. Separate engineering rubric (depth, architecture, independent evaluation, security, ownership) = [8, 8, 9, 8, 8]; 82/100. Not official Amazon criteria. All effort and cost numbers are planning assumptions.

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
