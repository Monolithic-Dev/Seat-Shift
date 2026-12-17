# SeatShift — candidate 02

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Official · optimisation  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 5 · **Provisional score:** 83.5/100 (internal rubric)

> Explainable seating repair with minimum-disruption re-optimisation and approved constraint relaxations.

## 1. Problem and target user

**User:** Wedding planners and event coordinators.

**Problem.** Last-minute guest changes and incompatible constraints invalidate manually planned seating.

**Current workflow.** Planner edits a spreadsheet or auto-seating tool then checks family preferences manually.

**Before → after (illustrative, not measured).** A wheelchair-accessible seat is needed and two families must be apart; identify incompatible rules and offer two lawful repairs, moving three rather than many guests if solver finds that.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** PerfectTablePlan; OR-Tools CP-SAT.

[PerfectTablePlan assignment and locking](https://www.perfecttableplan.com/help/latest/windows/html/seat_assignment.htm) · [scoring/locking workflow](https://www.perfecttableplan.com/help/latest/windows/html/quick_start_guide.htm) · [CP-SAT assumptions example](https://github.com/google/or-tools/blob/stable/ortools/sat/samples/assumptions_sample_sat.py)

**Overlap:** Generic seating already exists; counterfactual explanation is established; compare stability workflow.

**Proposed improvement:** Explainable seating repair with minimum-disruption re-optimisation and approved constraint relaxations. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### Counterfactual explanations for unsatisfiable producer/consumer problems (2025)

- [Institutional record](https://cora.ucc.ie/items/c2eaaadb-5827-4235-b6d9-99a8b3f9152e), [DOI](https://doi.org/10.4230/LIPIcs.ExCoS.2025.1), [CP-SAT docs](https://developers.google.com/optimization/cp/cp_solver/).
- Method: explore constraint conflict explanations and relaxations to help a user recover feasibility, especially cumulative producer/consumer scheduling. The record describes an interactive closest-feasible objective; exact numerical results not verified. Related research includes automatic core-guided reformulation (AAAI 2024, Kevin Leo et al.).
- Gap: practical user-facing workflow where relaxation is explicit, verified and approved. Synthetic constraints suffice for a reproducible test; do not claim an existing solver algorithm as new.

**Proposed usable data:** Team-generated seating constraints, 30–60 held-out cases, no real guest names.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | Guest IDs, capacities, adjacency, hard and weighted soft rules, original assignment |
| Core engine | CP-SAT assumptions, shrink conflict set, weighted Hamming-distance objective, optional Strands parser with confirmation |
| Output | feasible plan or conflict core, proposed soft-rule changes, moved-guest count |
| AWS-native responsibility | Lambda container runs bounded CP-SAT; S3 exports plans; Strands converts text to typed suggestions only |
| User surface | interactive seating canvas, rule inspector, before/after changes |
| First working integration | 20 guests and a conflict => solver witness + accepted plan |

```mermaid
flowchart LR
 U["Wedding planners and event coordinators"] --> I["interactive seating canvas, rule inspector, before/after changes"]
 I --> N["Validate typed input and scope"]
 N --> E["CP-SAT assumptions, shrink conflict set, weighted Hamming-distance objective, optional Strands parser with confirmation"]
 E --> V["Independent check / explicit unknown"]
 V --> R["feasible plan or conflict core, proposed soft-rule changes, moved-guest count"]
 R --> I
 E -.-> A["Lambda container runs bounded CP-SAT; S3 exports plans; Strands converts text to typed suggestions only"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Deterministic-first; an LLM is not required for the core result. Any optional LLM explanation must cite verified results and never change them.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No involuntary relaxation of accessibility or safety constraints.

## 5. User experience

Core workbench: interactive seating canvas, rule inspector, before/after changes. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

30 instances at 50–200 guests; compare greedy and CP-SAT without stability objective; zero hard violations; target fewer moves on feasible repairs, report timeouts.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Reject if stable CP-SAT baseline already offers same workflow or no measurable gain.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | 20 guests and a conflict => solver witness + accepted plan; then complete feasible plan or conflict core, proposed soft-rule changes, moved-guest count; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **28–42 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 18 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 5s × 2 GB = 20,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.33 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Proposed total four-day allowance: **$3–$12** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Solver runtime and mature competitors; narrow to stability and conflict evidence.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual Lambda container runs bounded CP-SAT; S3 exports plans; Strands converts text to typed suggestions only working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No involuntary relaxation of accessibility or safety constraints. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 8 | Specific user: Wedding planners and event coordinators. Impact is plausible, not measured; Generic seating already exists; counterfactual explanation is established; compare stability workflow. |
| J2 Built on AWS | 7 | Actual role: Lambda container runs bounded CP-SAT; S3 exports plans; Strands converts text to typed suggestions only. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 9 | UX: interactive seating canvas, rule inspector, before/after changes. This is a proposed design, not a tested interface. |
| J4 Execution | 9 | Core effort 28–42 person-hours; main risk: Solver runtime and mature competitors; narrow to stability and conflict evidence. The vertical slice and fallback determine execution score. |
| J5 Demo | 9 | Demo: Drag guest, add conflicting requirement, show core, approve relaxation, compare move count. A controlled demo must not be represented as field evidence. |

Weighted total 83.5/100. Primary risk likelihood 2/5 × impact 3/5 = 6/25. Risk-adjusted illustrative total 80.5/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 8 |
| Architecture/integration | 8 |
| Independent evaluation | 8 |
| Security/reliability | 8 |
| Individual technical ownership | 9 |

Engineering composite 82/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested CP-SAT assumptions, shrink conflict set, weighted Hamming-distance objective, optional Strands parser with confirmation, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Drag guest, add conflicting requirement, show core, approve relaxation, compare move count. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Explainable seating repair with minimum-disruption re-optimisation and approved constraint relaxations. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Solver runtime and mature competitors; narrow to stability and conflict evidence; Generic seating already exists; counterfactual explanation is established; compare stability workflow. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Reject if stable CP-SAT baseline already offers same workflow or no measurable gain.

## Deep technical specification — seating repair with conflict witnesses

**Prior art.** PerfectTablePlan supports preference scoring, automatic allocation and locked guests; locking is a serious baseline, not absent functionality. CP-SAT supports assumptions for explaining infeasibility. The 2025 counterfactual explanation paper studies producer/consumer problems and interactive relaxation; transfer to wedding-specific constraints is an application hypothesis, not a novel solver. The goal is a minimum-change repair and honest explanation of which constraints conflict, tested against weighted CP-SAT and lock-then-unlock heuristics.

Let binary x[g,t] indicate guest g assigned to table t. Require sum_t x[g,t]=1, sum_g x[g,t] <= capacity[t]. For incompatible pair a,b require x[a,t]+x[b,t] <=1. Accessible guest must be assigned only to an accessible seat/table. Fixed assignments and accessibility are protected hard constraints. Among feasible arrangements minimize `alpha * moved_guests + sum(soft_penalty[r] * violation[r])`; define alpha and penalties transparently. If conflicting user rules create infeasibility, use assumption literals to obtain a sufficient conflict set and greedily shrink by repeated solves within a strict timeout. A sufficient core is not necessarily minimum; say so. Only explicitly relaxable preference rules may be proposed for relaxation. Return `FEASIBLE`, `OPTIMAL`, `INFEASIBLE`, or `UNKNOWN` from solver status; timeout does not establish infeasibility.

Illustrative case: table A has six seats and only accessible slot; guest G needs it, but a manually locked assignment consumes all seats. Show two options: with owner approval unlock one non-protected preference and move guest H, or add an accessible table if capacity allows. The exact number of moved guests is measured on the actual plan. Never relax accessibility.

**Contracts.** `Guest(id, groups, accessibility_requirement, fixed_assignment)`, `Table(id, capacity, accessible_capacity)`, `Rule(id, kind, endpoints, hard, weight, relaxable)`, `Plan(version, assignment, score, status)`, `RepairResult(conflict_ids, alternatives, moved_guest_ids, proof_summary)`. `POST /plans/solve`, `/repair`, `/relaxation-preview`; `PATCH /plans/{id}` applies explicit user-approved change with expected revision. CP-SAT native worker container (verify packaging and timeout); Strands text parser optional and never directly modifies constraints. Manual rule editor remains fully functional.

```mermaid
flowchart TD
 A[Existing seating plan] --> S[CP-SAT repair]
 B[New guest or rule] --> S
 S -->|Feasible| V[Independent constraint validator]
 S -->|Infeasible| C[Sufficient conflict core]
 C --> R[Approved preference relaxation]
 R --> S
 V --> D[Before and after plan with move count]
 S -->|Unknown| U[Timeout with no false feasibility claim]
```

**Experiment.** 30–60 cases, 50–200 guests, include easy feasible, contradictory and near-capacity instances. Compare greedy, CP-SAT from scratch, locked-seat heuristic and stability-weighted CP-SAT; report hard violations, moved guests among jointly feasible scenarios, weighted soft penalty, runtime and timeout count. Proposed targets: zero accepted hard violations, median churn reduction >=25% vs from-scratch on repair subset at comparable soft penalty; solve 100-guest cases within a target 5–10 seconds on measured hardware. Do not promise optimality. **Delivery allocation:** 34 hours core (10 solver+validator, 8 conflict/repair, 10 canvas+forms, 4 tests, 2 deploy). No complex floor-plan geometry, guest invitations, vendor CRM, or physical wedding logistics in P0. **Why could lose:** seating is a familiar problem; AWS integration must be the real solver execution/export, and the demonstration must show measurable conflict repair rather than pretty drag-and-drop alone.
