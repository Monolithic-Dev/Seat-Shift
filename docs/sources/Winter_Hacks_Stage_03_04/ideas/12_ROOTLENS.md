# RootLens — candidate 12

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · cloud reliability  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 12 · **Provisional score:** 82.0/100 (internal rubric)

> Dependency-aware root-cause hypothesis with counterevidence and explicit uncertainty.

## 1. Problem and target user

**User:** Small platform teams and SREs.

**Problem.** Multiple services show correlated errors; ranking the loudest anomaly can blame a symptom.

**Current workflow.** Manually inspect traces, metrics and logs in observability dashboard.

**Before → after (illustrative, not measured).** Checkout reports errors when inventory latency rises; graph separates downstream symptoms from plausible origin and shows timestamps.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** RCAEval; AIOpsLab; Grafana; prior Beacon.

[RCAEval](https://github.com/phamquiluan/RCAEval) · [AIOpsLab](https://github.com/microsoft/AIOpsLab) · [Beacon](https://github.com/Prashant-thakur77/Beacon)

**Overlap:** AIOps existing; narrow verified evidence quality rather than remediation.

**Proposed improvement:** Dependency-aware root-cause hypothesis with counterevidence and explicit uncertainty. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### RCAEval: A Benchmark for Root Cause Analysis of Microservice Systems with Telemetry Data (WWW Companion 2025)

- [DOI](https://doi.org/10.1145/3701716.3715290), [code](https://github.com/phamquiluan/RCAEval), [HF data](https://huggingface.co/datasets/phamquiluan/RCAEval), [Figshare](https://figshare.com/articles/dataset/RCAEval_A_Benchmark_for_Root_Cause_Analysis_of_Microservice_Systems/31048672).
- Method: fault injection across Online Boutique, Sock Shop and Train Ticket; collect metrics, logs and traces with labelled causes; compare metric-, trace- and multi-source analysis. RE1 contains 375 metric cases; RE2 270 multi-source cases; RE3 90 code-level cases. Total 735 across 11 fault types. The dataset card documents 15 reproducible baselines, including Baro. Paper reports preliminary experiments motivating more robust RCA; exact baseline score table not extracted. No claims of improvement by us.
- Schema: per-case `metrics.parquet` timestamp + wide service metrics; `logs.parquet` timestamp, container, message; `traces.parquet` spans, parent IDs, service, duration, status; injection timestamp. Some suites lack signals. Original archive is about 38 GB; Parquet conversion is much smaller but still substantial. HF dataset card declares MIT; confirm source archives and repository revision.

### AIOpsLab: A Holistic Framework to Evaluate AI Agents for Enabling Autonomous Clouds (MLSys 2025)

- [Paper](https://proceedings.mlsys.org/paper_files/paper/2025/hash/d1f9e4a9f109b6e8b75ed362736f22ec-Abstract-Conference.html), [project](https://microsoft.github.io/AIOpsLab/), [code](https://github.com/microsoft/AIOpsLab), [leaderboard](https://microsoft.github.io/AIOpsLab/pages/leaderboard/).
- Method: deploy microservice environments, inject faults, generate workloads, collect telemetry and expose an orchestrated interface to agents. Evaluate multiple parts of incident management. Author leaderboard reports differing success by task; do not compare its aggregate directly with RCAEval's top-k classification metrics. Exact paper table not extracted.
- Availability: repository public; full infrastructure and compatible dependencies not tested. A local single-service synthetic incident harness is less costly. Check license before borrowing.

### Rethinking the Evaluation of Microservice RCA with a Fault Propagation-Aware Benchmark (2026 project)

- [Project and linked resources](https://operationspai.github.io/revisiting-rca-evaluation/).
- Method: dynamic workload and validated fault injections, propagation-aware hierarchical labels. Authors report 1,430 validated cases drawn from 9,152 injections and 25 fault types across six categories. Their analysis challenges how well older datasets distinguish sophisticated algorithms. Exact final publication venue and per-method table not independently verified here.
- Gap: more demanding generalization evaluation; do not require the entire new environment for a four-day project. Check release and license before use; no performance comparison across differently defined datasets.

**Proposed usable data:** RCAEval MIT card, selected cases if accessible; otherwise labeled synthetic traces.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | service graph, spans, metrics, injection labels held out |
| Core engine | robust anomaly scores, temporal propagation, ranked evidence; LLM optional explanation |
| Output | top-k suspects, evidence and counterevidence, no automatic remediation |
| AWS-native responsibility | CloudWatch metrics on owned sample; S3 trace store; Lambda scorer |
| User surface | dependency graph, incident timeline and evidence drawer |
| First working integration | three-service trace => ranked origin |

```mermaid
flowchart LR
 U["Small platform teams and SREs"] --> I["dependency graph, incident timeline and evidence drawer"]
 I --> N["Validate typed input and scope"]
 N --> E["robust anomaly scores, temporal propagation, ranked evidence; LLM optional explanation"]
 E --> V["Independent check / explicit unknown"]
 V --> R["top-k suspects, evidence and counterevidence, no automatic remediation"]
 R --> I
 E -.-> A["CloudWatch metrics on owned sample; S3 trace store; Lambda scorer"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Deterministic-first; an LLM is not required for the core result. Any optional LLM explanation must cite verified results and never change them.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No autonomous remediation or production access.

## 5. User experience

Core workbench: dependency graph, incident timeline and evidence drawer. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

30–60 held-out faults; compare anomaly rank and graph-only; top-1/top-3, MRR, latency.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Reject if graph ranking doesn't outperform anomaly baseline on held-out cases.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | three-service trace => ranked origin; then complete top-k suspects, evidence and counterevidence, no automatic remediation; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **30–46 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 14 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Proposed total four-day allowance: **$5–$16** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Prior Beacon overlap and benchmark leakage.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual CloudWatch metrics on owned sample; S3 trace store; Lambda scorer working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No autonomous remediation or production access. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 8 | Specific user: Small platform teams and SREs. Impact is plausible, not measured; AIOps existing; narrow verified evidence quality rather than remediation. |
| J2 Built on AWS | 9 | Actual role: CloudWatch metrics on owned sample; S3 trace store; Lambda scorer. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 8 | UX: dependency graph, incident timeline and evidence drawer. This is a proposed design, not a tested interface. |
| J4 Execution | 8 | Core effort 30–46 person-hours; main risk: Prior Beacon overlap and benchmark leakage. The vertical slice and fallback determine execution score. |
| J5 Demo | 8 | Demo: Replay incident, compare loudest metric vs dependency rank, inspect evidence. A controlled demo must not be represented as field evidence. |

Weighted total 82.0/100. Primary risk likelihood 3/5 × impact 4/5 = 12/25. Risk-adjusted illustrative total 76.0/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 9 |
| Architecture/integration | 8 |
| Independent evaluation | 8 |
| Security/reliability | 8 |
| Individual technical ownership | 8 |

Engineering composite 82/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested robust anomaly scores, temporal propagation, ranked evidence; LLM optional explanation, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Replay incident, compare loudest metric vs dependency rank, inspect evidence. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Dependency-aware root-cause hypothesis with counterevidence and explicit uncertainty. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Prior Beacon overlap and benchmark leakage; AIOps existing; narrow verified evidence quality rather than remediation. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Reject if graph ranking doesn't outperform anomaly baseline on held-out cases.

