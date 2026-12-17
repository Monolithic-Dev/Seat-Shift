# DisclosureDiff — candidate 09

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · privacy  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 10 · **Provisional score:** 82.5/100 (internal rubric)

> Recipient-purpose-specific projection with utility check and explicit blocked facts, rather than prompt-based privacy.

## 1. Problem and target user

**User:** Enterprise staff sharing case summaries outside team.

**Problem.** Removing all sensitive fields harms utility, while generic redaction ignores recipient and purpose.

**Current workflow.** Use regex/PII masking or ask an LLM to omit sensitive details.

**Before → after (illustrative, not measured).** A vendor needs device serial alias and error code, not address; produce minimal allowed handoff and explain withheld fields without exposing values.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** Microsoft Presidio; PrivacyLens; Cedar.

[Presidio](https://github.com/microsoft/presidio) · [PrivacyLens](https://salt-nlp.github.io/PrivacyLens/) · [Cedar](https://github.com/cedar-policy/cedar)

**Overlap:** PII redaction and access-aware DLP mature; scope to typed fields and measurable utility.

**Proposed improvement:** Recipient-purpose-specific projection with utility check and explicit blocked facts, rather than prompt-based privacy. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### PrivacyLens: Evaluating Privacy Norm Awareness of Language Models in Action (NeurIPS 2024)

- [Proceedings](https://proceedings.neurips.cc/paper_files/paper/2024/hash/a2a7e58309d5190082390ff10ff3b2b8-Abstract-Datasets_and_Benchmarks_Track.html), [project](https://salt-nlp.github.io/PrivacyLens/), [code](https://github.com/SALT-NLP/PrivacyLens), [HF data](https://huggingface.co/datasets/SALT-NLP/PrivacyLens).
- Method: construct privacy-sensitive seeds, natural vignettes, then agent trajectories; measure multi-level privacy norm awareness and leakage in actions. Paper reports sensitive information disclosure in 25.68% for GPT-4 and 38.69% for Llama-3-70B under its privacy-enhancing prompting setup. These are historical experimental rates for those configurations, not all models/tasks.
- Code repository MIT ([license](https://github.com/SALT-NLP/PrivacyLens/blob/main/LICENSE)); verify separate HF data terms. Norms primarily US-context and may not translate to India. No proof of legal compliance or formal noninterference.

### AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents (NeurIPS 2024)

- [Paper](https://arxiv.org/abs/2406.13352), [project/results](https://agentdojo.spylab.ai/), [code](https://github.com/ethz-spylab/agentdojo).
- Method: simulate tools and stateful user workflows, assess intended user task and independent security test goals. 97 tasks, 629 security cases in the paper. Evaluations show both capability failures without adversarial inputs and security failures with them. Exact model-by-defense scores should be retrieved for a frozen version in candidate validation.
- Data is exposed through the benchmark environment rather than a typical flat classification table. Use mock tools and synthetic data exclusively. Check repository and packaged dataset license. Independent policy enforcement can be assessed alongside task completion, not merely refusal.

**Proposed usable data:** Self-authored support case records with field-level allowlists and required facts; PrivacyLens optional if data rights cleared.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | typed case record, recipient role, stated purpose, required field IDs |
| Core engine | field projection with Cedar decisions, deterministic allowlisted template, Presidio baseline, optional local classifier |
| Output | recipient-scoped export and completeness/leakage evidence |
| AWS-native responsibility | Cedar policy core; Lambda projects fields; private S3 only projected records; optional Strands |
| User surface | side-by-side purpose views, missing required field alert, export receipt |
| First working integration | one case two recipients => distinct authorized field projections |

```mermaid
flowchart LR
 U["Enterprise staff sharing case summaries outside team"] --> I["side-by-side purpose views, missing required field alert, export receipt"]
 I --> N["Validate typed input and scope"]
 N --> E["field projection with Cedar decisions, deterministic allowlisted template, Presidio baseline, optional local classifier"]
 E --> V["Independent check / explicit unknown"]
 V --> R["recipient-scoped export and completeness/leakage evidence"]
 R --> I
 E -.-> A["Cedar policy core; Lambda projects fields; private S3 only projected records; optional Strands"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Deterministic-first; an LLM is not required for the core result. Any optional LLM explanation must cite verified results and never change them.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No real records; no unrestricted free-text export or legal compliance claim.

## 5. User experience

Core workbench: side-by-side purpose views, missing required field alert, export receipt. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

50 paired scenarios; compare redact-all, regex and prompt-only; seeded forbidden value rate and required-field recall; report false denials.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Reject if basic field ACL yields identical workflow without added utility.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | one case two recipients => distinct authorized field projections; then complete recipient-scoped export and completeness/leakage evidence; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **24–38 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 22 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Proposed total four-day allowance: **$2–$10** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Purpose norms require explicit policy; free text risks leakage.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual Cedar policy core; Lambda projects fields; private S3 only projected records; optional Strands working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No real records; no unrestricted free-text export or legal compliance claim. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 8 | Specific user: Enterprise staff sharing case summaries outside team. Impact is plausible, not measured; PII redaction and access-aware DLP mature; scope to typed fields and measurable utility. |
| J2 Built on AWS | 8 | Actual role: Cedar policy core; Lambda projects fields; private S3 only projected records; optional Strands. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 8 | UX: side-by-side purpose views, missing required field alert, export receipt. This is a proposed design, not a tested interface. |
| J4 Execution | 9 | Core effort 24–38 person-hours; main risk: Purpose norms require explicit policy; free text risks leakage. The vertical slice and fallback determine execution score. |
| J5 Demo | 8 | Demo: Switch recipient, reveal allowed field changes and utility test, show denied case. A controlled demo must not be represented as field evidence. |

Weighted total 82.5/100. Primary risk likelihood 2/5 × impact 3/5 = 6/25. Risk-adjusted illustrative total 79.5/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 8 |
| Architecture/integration | 8 |
| Independent evaluation | 9 |
| Security/reliability | 8 |
| Individual technical ownership | 8 |

Engineering composite 82/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested field projection with Cedar decisions, deterministic allowlisted template, Presidio baseline, optional local classifier, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Switch recipient, reveal allowed field changes and utility test, show denied case. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Recipient-purpose-specific projection with utility check and explicit blocked facts, rather than prompt-based privacy. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Purpose norms require explicit policy; free text risks leakage; PII redaction and access-aware DLP mature; scope to typed fields and measurable utility. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Reject if basic field ACL yields identical workflow without added utility.

