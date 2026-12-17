# RulePatch — candidate 11

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · enterprise AI  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 4 · **Provisional score:** 84.0/100 (internal rubric)

> Versioned typed rule diff and impacted-case replay with evidence, not document chat.

## 1. Problem and target user

**User:** Compliance operations and policy owners.

**Problem.** A policy revision changes which existing cases qualify but ordinary Q&A does not show affected decisions.

**Current workflow.** Compare PDFs manually and rerun eligibility spreadsheet.

**Before → after (illustrative, not measured).** Policy changes reimbursement cap from 1000 to 800; replay 40 cases and show exactly which decisions change and why.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** Document comparison tools; rules engines; RAGTruth.

[RAGTruth](https://github.com/particlemedia/ragtruth) · [OmniDocBench](https://github.com/opendatalab/OmniDocBench) · [Cedar](https://github.com/cedar-policy/cedar) · [DecisionRules policy-change comparison](https://test.decisionrules.io/en/articles/one-threshold-two-portfolios-reading-a-policy-change-in-statistics/)

**Overlap:** Impact replay must add value over manually authored rules; do not claim universal policy parsing.

**Proposed improvement:** Versioned typed rule diff and impacted-case replay with evidence, not document chat. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### RAGTruth (ACL 2024)

- [Proceedings](https://aclanthology.org/2024.acl-long.585/), [data/code](https://github.com/particlemedia/ragtruth).
- Method: collect generated RAG outputs with detailed hallucination span annotations; fine-tune a smaller detector and compare to prompt-based detectors. Authors report competitive detection relative to larger prompted models; exact scores not verified here. Corpus approximately 18,000 responses according to paper abstract/full-text search. Check actual pinned files and license.
- Limitations: detection annotations on generated text, not automatic proof of source authority, access rights or table arithmetic. Domain and model distribution have shifted since collection.

### OmniDocBench (CVPR 2025)

- [Publication](https://ieeexplore.ieee.org/document/11091844/), [benchmark](https://github.com/opendatalab/OmniDocBench).
- Method: diverse PDF page categories, detailed layout/text/formula/table annotations and evaluation; compare parsing models by structure and text recognition. Nine document sources described in paper. Repository has active 2026 leaderboard updates; exact version-specific score table not extracted. Benchmark is not equivalent to a business decision task.
- Data: page-level JSON with element categories, spatial boxes, table content and reading order. Check dataset vs evaluation-code rights and individual source rights. Use small page subsets and do not commit PDFs to public repository without permission.

**Proposed usable data:** Self-authored policy versions and synthetic case records; public benchmark secondary.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | versioned source spans, approved rule AST, case facts |
| Core engine | LLM suggests rule changes; human confirms typed rule, deterministic evaluator and replay |
| Output | changed clauses, affected case IDs, old/new decision witnesses |
| AWS-native responsibility | Bedrock extracts candidates; S3 versioned policy; Lambda evaluates; DynamoDB versions |
| User surface | policy side-by-side, impact matrix, rule approval |
| First working integration | one changed threshold => replay ten cases |

```mermaid
flowchart LR
 U["Compliance operations and policy owners"] --> I["policy side-by-side, impact matrix, rule approval"]
 I --> N["Validate typed input and scope"]
 N --> E["LLM suggests rule changes; human confirms typed rule, deterministic evaluator and replay"]
 E --> V["Independent check / explicit unknown"]
 V --> R["changed clauses, affected case IDs, old/new decision witnesses"]
 R --> I
 E -.-> A["Bedrock extracts candidates; S3 versioned policy; Lambda evaluates; DynamoDB versions"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Model is only used for bounded proposal/extraction/explanation where specified. Verify structured outputs and regional access; local/manual fallback must be honestly labelled.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No legal advice or automatic real eligibility decisions.

## 5. User experience

Core workbench: policy side-by-side, impact matrix, rule approval. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

40 cases and 10 changes; text diff and direct RAG baseline; affected-case precision/recall and evidence correctness.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** If no trustworthy rule extraction, retain explicit authoring; compare manual baseline.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | one changed threshold => replay ten cases; then complete changed clauses, affected case IDs, old/new decision witnesses; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **26–40 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 20 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Bounded text model envelope: 300 calls × 3,000 input and 800 output tokens = 0.9M in / 0.24M out. At an illustrative $1/M input and $3/M output, text inference is $1.62; not a quote for Nova or any specific selected model. Check current [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) and region/model access. Multimodal token accounting, retries and tools are separate.
- Proposed total four-day allowance: **$5–$15** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Rule extraction ambiguity; existing policy engines and comparison tools.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual Bedrock extracts candidates; S3 versioned policy; Lambda evaluates; DynamoDB versions working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No legal advice or automatic real eligibility decisions. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 8 | Specific user: Compliance operations and policy owners. Impact is plausible, not measured; Impact replay must add value over manually authored rules; do not claim universal policy parsing. |
| J2 Built on AWS | 8 | Actual role: Bedrock extracts candidates; S3 versioned policy; Lambda evaluates; DynamoDB versions. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 9 | UX: policy side-by-side, impact matrix, rule approval. This is a proposed design, not a tested interface. |
| J4 Execution | 9 | Core effort 26–40 person-hours; main risk: Rule extraction ambiguity; existing policy engines and comparison tools. The vertical slice and fallback determine execution score. |
| J5 Demo | 8 | Demo: Change one clause, show review, affected cases, old/new witnesses. A controlled demo must not be represented as field evidence. |

Weighted total 84.0/100. Primary risk likelihood 3/5 × impact 3/5 = 9/25. Risk-adjusted illustrative total 79.5/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 8 |
| Architecture/integration | 8 |
| Independent evaluation | 8 |
| Security/reliability | 8 |
| Individual technical ownership | 8 |

Engineering composite 80/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested LLM suggests rule changes; human confirms typed rule, deterministic evaluator and replay, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Change one clause, show review, affected cases, old/new witnesses. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Versioned typed rule diff and impacted-case replay with evidence, not document chat. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Rule extraction ambiguity; existing policy engines and comparison tools; Impact replay must add value over manually authored rules; do not claim universal policy parsing. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** If no trustworthy rule extraction, retain explicit authoring; compare manual baseline.

## Deep technical specification — versioned rule impact

**Prior art.** Document comparison and decision engines already support versioning and simulation. [DecisionRules policy-change example](https://test.decisionrules.io/en/articles/one-threshold-two-portfolios-reading-a-policy-change-in-statistics/) is a direct overlapping workflow. RAGTruth and OmniDocBench support evaluating source extraction, not the business-rule impact layer. Novelty is conditional on whether source-linked, reviewer-confirmed extraction plus impact explanations demonstrably reduce manual verification compared with hand-authored rules and ordinary rule simulation.

Use one non-sensitive synthetic travel reimbursement policy, not actual law. Version 1: eligible staff reimbursement cap ₹1,000. Version 2: cap ₹800 effective 1 January. For an eligible ₹900 claim after effective date, approval amount changes from ₹900 to ₹800; for ₹700, unchanged; for missing staff eligibility, unknown. Preserve historical decisions as records; do not retroactively alter them.

| Clause evidence | Rule AST | Impact |
|---|---|---|
| v1 p1 §2 | cap=1000 | Old result |
| v2 p1 §2 | cap=800 | New result |
| eligibility missing | unknown | Requires review |

**Contracts.** `PolicyVersion(id, effective_at, digest, source_refs)`, `Rule(id, predicate_ast, source_span, reviewer_id, approved_version)`, `CaseFacts(id, effective_date, fields)`, `Impact(case_id, old_result, new_result, changed_rule_ids, evidence)`. `POST /versions`, `/draft-rules`, `/approve`, `/compare` with explicit version pair and case snapshot. Only whitelist numeric comparisons, equality, conjunction and three-valued logic; no model-generated executable Python. The user must approve clause parsing before simulation. Preserve source hashes and record case revision. For conflicting clauses, mark unknown until reviewed. Re-evaluate changed rules and dependent cases; don't rely on LLM to enumerate affected case IDs.

```mermaid
flowchart LR
 A[Old policy] --> P[Typed draft rules]
 B[New policy] --> P
 P --> H[Human approval and source check]
 H --> E[Deterministic evaluator]
 C[Fixed case snapshot] --> E
 E --> D[Old versus new decisions]
 D --> W[Clause-linked impact witness]
```

**Experiment.** 10 rule changes and 40 cases, including unchanged and missing facts. Compare raw text diff, direct RAG impact summary, manual rule simulator (strong baseline) and proposed workflow. Metrics: affected-case precision/recall, rule extraction accuracy, missing-source claims, review time, and historical-record preservation. Target exact replay for approved AST on all synthetic fixtures; measure extraction separately rather than crediting human correction as model accuracy. If manual rule simulator equals proposed workflow and no review-time benefit, lower score. **Delivery allocation:** 32 hours core (6 parsing, 8 evaluator/versioning, 8 UI, 6 tests, 4 AWS). P0 one policy family, no legal advice, no enterprise system changes. **Why could lose:** generic rule change simulation is mature, and extracting rules from prose is difficult; scope and evidence must be very clear.
