# BudgetWitness — candidate 13

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · AI infrastructure  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 13 · **Provisional score:** 82.0/100 (internal rubric)

> Hard request budget plus validator-triggered escalation and explicit failed-task state.

## 1. Problem and target user

**User:** Developers operating extraction workflows under a cost cap.

**Problem.** A cheap model may return invalid structured results; model routers optimize average quality rather than exact task acceptance.

**Current workflow.** Use fixed cheap/expensive model or prompt router.

**Before → after (illustrative, not measured).** Cheap model gives inconsistent invoice sum; validator escalates once if budget permits, otherwise marks unresolved.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** RouteLLM; LLMRouterBench; Bedrock routing.

[RouteLLM](https://github.com/lm-sys/RouteLLM) · [LLMRouterBench](https://github.com/ynulihao/LLMRouterBench) · [Bedrock](https://aws.amazon.com/bedrock/)

**Overlap:** Cascades established; compare strict budget and independent verification rather than routing novelty.

**Proposed improvement:** Hard request budget plus validator-triggered escalation and explicit failed-task state. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### RouteLLM: Learning to Route LLMs with Preference Data (2024)

- [Paper](https://arxiv.org/abs/2406.18665), [repository](https://github.com/lm-sys/RouteLLM).
- Method: learn which of two models should answer using preference signals; vary threshold to trade cost and quality. Authors report up to 85% cost reduction while retaining 95% of GPT-4 performance in selected benchmark settings. Not a universal guarantee or current Bedrock price comparison.
- Availability: code, pretrained router options, model-serving interface; verify licenses and dependencies, model availability and calibration set. Benchmark preference scores are not exact business-task validation.

### LLMRouterBench (2026)

- [Repository](https://github.com/ynulihao/LLMRouterBench), [preprint](https://arxiv.org/abs/2601.07206) (ID corroborated by repository ecosystem, full paper not reopened).
- Method: standardized multi-model router evaluation across diverse model pools, task datasets, performance and cost. Repository reports top methods with up to 4% performance gain and 31.7% cost savings in its stated setup. Verify the exact reference baseline and metric before quoting in submission.
- Gap: task outcome verification, escalation and measured per-task cost in a tiny model pool; full benchmark is too large for the competition. Check licensing and provider terms.

**Proposed usable data:** Self-authored 100 extraction tasks with independent validators; public routing data optional.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | task, budget, cost schedule, typed output, verifier |
| Core engine | cheap-first cascade, deterministic acceptance and budget accounting, no learned routing required |
| Output | valid answer or abstention, actual token and cost receipt |
| AWS-native responsibility | Bedrock two available models; Lambda budgets calls; DynamoDB ledger |
| User surface | cost/accuracy frontier, per-task trace, cap slider |
| First working integration | cheap invalid output => bounded real escalation |

```mermaid
flowchart LR
 U["Developers operating extraction workflows under a cost cap"] --> I["cost/accuracy frontier, per-task trace, cap slider"]
 I --> N["Validate typed input and scope"]
 N --> E["cheap-first cascade, deterministic acceptance and budget accounting, no learned routing required"]
 E --> V["Independent check / explicit unknown"]
 V --> R["valid answer or abstention, actual token and cost receipt"]
 R --> I
 E -.-> A["Bedrock two available models; Lambda budgets calls; DynamoDB ledger"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Model is only used for bounded proposal/extraction/explanation where specified. Verify structured outputs and regional access; local/manual fallback must be honestly labelled.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No guarantee for arbitrary free-text tasks.

## 5. User experience

Core workbench: cost/accuracy frontier, per-task trace, cap slider. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

100 held-out tasks; fixed cheap, fixed strong and threshold router; valid-task rate, cost per valid result, latency and cap breaches.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Reject if fixed model dominates cost/validity frontier.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | cheap invalid output => bounded real escalation; then complete valid answer or abstention, actual token and cost receipt; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **24–38 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 22 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Bounded text model envelope: 300 calls × 3,000 input and 800 output tokens = 0.9M in / 0.24M out. At an illustrative $1/M input and $3/M output, text inference is $1.62; not a quote for Nova or any specific selected model. Check current [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) and region/model access. Multimodal token accounting, retries and tools are separate.
- Proposed total four-day allowance: **$8–$25** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Two real models access; verifiers only narrow tasks.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual Bedrock two available models; Lambda budgets calls; DynamoDB ledger working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No guarantee for arbitrary free-text tasks. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 8 | Specific user: Developers operating extraction workflows under a cost cap. Impact is plausible, not measured; Cascades established; compare strict budget and independent verification rather than routing novelty. |
| J2 Built on AWS | 9 | Actual role: Bedrock two available models; Lambda budgets calls; DynamoDB ledger. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 8 | UX: cost/accuracy frontier, per-task trace, cap slider. This is a proposed design, not a tested interface. |
| J4 Execution | 8 | Core effort 24–38 person-hours; main risk: Two real models access; verifiers only narrow tasks. The vertical slice and fallback determine execution score. |
| J5 Demo | 8 | Demo: Run same task under two caps; show verifier and actual usage receipts. A controlled demo must not be represented as field evidence. |

Weighted total 82.0/100. Primary risk likelihood 3/5 × impact 4/5 = 12/25. Risk-adjusted illustrative total 76.0/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 8 |
| Architecture/integration | 8 |
| Independent evaluation | 8 |
| Security/reliability | 8 |
| Individual technical ownership | 8 |

Engineering composite 80/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested cheap-first cascade, deterministic acceptance and budget accounting, no learned routing required, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Run same task under two caps; show verifier and actual usage receipts. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Hard request budget plus validator-triggered escalation and explicit failed-task state. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Two real models access; verifiers only narrow tasks; Cascades established; compare strict budget and independent verification rather than routing novelty. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Reject if fixed model dominates cost/validity frontier.

