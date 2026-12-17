# WaterWindow — candidate 30

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · sustainability optimisation  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 23 · **Provisional score:** 77.5/100 (internal rubric)

> Scenario-based allocation with explicit worst-case shortage and explainable repair.

## 1. Problem and target user

**User:** Campus facilities staff planning tanker or storage allocation.

**Problem.** Demand uncertainty and capacity changes create shortages or wasted trips.

**Current workflow.** Use spreadsheet estimates and manual allocation.

**Before → after (illustrative, not measured).** One tank delivery delayed; compare allocating reserves under low/medium/high demand and show shortage bounds.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** OR-Tools; resource planning systems; prior Quench.

[OR-Tools](https://developers.google.com/optimization/cp/) · [Environmental Hacks official winners](https://www.wemakedevs.org/aws/env/projects)

**Overlap:** Keep planning rather than sensor dispatch; test scenario tradeoff.

**Proposed improvement:** Scenario-based allocation with explicit worst-case shortage and explainable repair. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### Counterfactual explanations for unsatisfiable producer/consumer problems (2025)

- [Institutional record](https://cora.ucc.ie/items/c2eaaadb-5827-4235-b6d9-99a8b3f9152e), [DOI](https://doi.org/10.4230/LIPIcs.ExCoS.2025.1), [CP-SAT docs](https://developers.google.com/optimization/cp/cp_solver/).
- Method: explore constraint conflict explanations and relaxations to help a user recover feasibility, especially cumulative producer/consumer scheduling. The record describes an interactive closest-feasible objective; exact numerical results not verified. Related research includes automatic core-guided reformulation (AAAI 2024, Kevin Leo et al.).
- Gap: practical user-facing workflow where relaxation is explicit, verified and approved. Synthetic constraints suffice for a reproducible test; do not claim an existing solver algorithm as new.

### Environmental and mobility resources (2024–2026)

- [ORDDC 2024 data](https://orddc2024.sekilab.global/data/) references [RDD2022](https://doi.org/10.6084/m9.figshare.21431547.v1), an image dataset including India; [India Flood Inventory](https://zenodo.org/records/16994648) covers events through 2023. These are datasets, not verified live civic APIs. Their sample and license details need direct review before use. RDD labels can support detection/classification, not live route safety or duplicate ticket identity; flood inventory is historical, not road passability.
- [ERA5 point time series](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels-timeseries) provides historical weather estimates; [Indian Railways operational update](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2239700&lang=1&reg=3) documents mitigation. No linked historical train delay outcomes confirmed. Exact prediction paper not selected; no fabricated accuracy.

**Proposed usable data:** Synthetic tank capacities, demand scenarios and delivery slots; no real water sensors.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | capacities, demand intervals, delivery times and priority rules |
| Core engine | min-cost flow/CP-SAT with scenario feasibility and shortage objective |
| Output | allocation plan, shortage bounds and infeasibility explanation |
| AWS-native responsibility | Lambda solver; EventBridge synthetic schedule; DynamoDB state |
| User surface | tank timeline, scenario controls and allocation diff |
| First working integration | two tanks and delay => allocation under scenarios |

```mermaid
flowchart LR
 U["Campus facilities staff planning tanker or storage allocation"] --> I["tank timeline, scenario controls and allocation diff"]
 I --> N["Validate typed input and scope"]
 N --> E["min-cost flow/CP-SAT with scenario feasibility and shortage objective"]
 E --> V["Independent check / explicit unknown"]
 V --> R["allocation plan, shortage bounds and infeasibility explanation"]
 R --> I
 E -.-> A["Lambda solver; EventBridge synthetic schedule; DynamoDB state"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Deterministic-first; an LLM is not required for the core result. Any optional LLM explanation must cite verified results and never change them.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No actual water allocation or emergency recommendation.

## 5. User experience

Core workbench: tank timeline, scenario controls and allocation diff. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

40 scenarios; greedy and expected-demand baselines; unmet demand, waste, violations.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Reject if deterministic reserve heuristic equals scenario plan.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | two tanks and delay => allocation under scenarios; then complete allocation plan, shortage bounds and infeasibility explanation; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **26–40 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 20 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 5s × 2 GB = 20,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.33 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Proposed total four-day allowance: **$3–$12** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Real-world calibration absent, prior Quench overlap.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual Lambda solver; EventBridge synthetic schedule; DynamoDB state working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No actual water allocation or emergency recommendation. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 7 | Specific user: Campus facilities staff planning tanker or storage allocation. Impact is plausible, not measured; Keep planning rather than sensor dispatch; test scenario tradeoff. |
| J2 Built on AWS | 8 | Actual role: Lambda solver; EventBridge synthetic schedule; DynamoDB state. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 8 | UX: tank timeline, scenario controls and allocation diff. This is a proposed design, not a tested interface. |
| J4 Execution | 8 | Core effort 26–40 person-hours; main risk: Real-world calibration absent, prior Quench overlap. The vertical slice and fallback determine execution score. |
| J5 Demo | 8 | Demo: Change demand and compare worst-case shortage across strategies. A controlled demo must not be represented as field evidence. |

Weighted total 77.5/100. Primary risk likelihood 3/5 × impact 3/5 = 9/25. Risk-adjusted illustrative total 73.0/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 8 |
| Architecture/integration | 8 |
| Independent evaluation | 8 |
| Security/reliability | 8 |
| Individual technical ownership | 7 |

Engineering composite 78/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested min-cost flow/CP-SAT with scenario feasibility and shortage objective, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Change demand and compare worst-case shortage across strategies. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Scenario-based allocation with explicit worst-case shortage and explainable repair. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Real-world calibration absent, prior Quench overlap; Keep planning rather than sensor dispatch; test scenario tradeoff. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Reject if deterministic reserve heuristic equals scenario plan.

