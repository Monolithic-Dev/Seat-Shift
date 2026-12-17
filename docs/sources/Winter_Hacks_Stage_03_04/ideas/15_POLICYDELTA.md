# PolicyDelta — candidate 15

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · cloud security  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 14 · **Provisional score:** 82.0/100 (internal rubric)

> Intent-to-permission test matrix with expected allow/deny witnesses before and after change, using actual AWS validation where available.

## 1. Problem and target user

**User:** Cloud developers reviewing IAM changes before release.

**Problem.** A syntactically valid policy change can grant access beyond the intended change request.

**Current workflow.** Review JSON diffs, run Access Analyzer and manual approvals.

**Before → after (illustrative, not measured).** Developer intends read access to one project bucket; policy revision allows another bucket; show violating scenario and block proposed release.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** IAM Access Analyzer custom checks; cfn-policy-validator; Cedar.

[IAM Access Analyzer](https://docs.aws.amazon.com/IAM/latest/UserGuide/what-is-access-analyzer.html) · [custom checks](https://docs.aws.amazon.com/IAM/latest/UserGuide/access-analyzer-custom-policy-checks.html) · [CloudFormation validation](https://aws.amazon.com/blogs/security/validate-iam-policies-in-cloudformation-templates-using-iam-access-analyzer/)

**Overlap:** Do not reimplement IAM; compare intent matrix atop existing analyzer.

**Proposed improvement:** Intent-to-permission test matrix with expected allow/deny witnesses before and after change, using actual AWS validation where available. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents (NeurIPS 2024)

- [Paper](https://arxiv.org/abs/2406.13352), [project/results](https://agentdojo.spylab.ai/), [code](https://github.com/ethz-spylab/agentdojo).
- Method: simulate tools and stateful user workflows, assess intended user task and independent security test goals. 97 tasks, 629 security cases in the paper. Evaluations show both capability failures without adversarial inputs and security failures with them. Exact model-by-defense scores should be retrieved for a frozen version in candidate validation.
- Data is exposed through the benchmark environment rather than a typical flat classification table. Use mock tools and synthetic data exclusively. Check repository and packaged dataset license. Independent policy enforcement can be assessed alongside task completion, not merely refusal.

### τ-bench: Tool-Agent-User Interaction Benchmark (ICLR 2025)

- [Repository and data](https://github.com/sierra-research/tau-bench), [paper preprint](https://arxiv.org/abs/2406.12045) (canonical paper ID; full text not reopened in this stage), [repository mirror](https://github.com/Agent-Suite/AgentSuite/blob/main/tau-bench/README.md).
- Method: domain policies, simulated users, realistic database/API state and target actions; judge task outcome by state rather than surface text. The publication evaluates consistency across repeated trials. Exact pass scores not extracted; do not extrapolate to newer successor benchmarks.
- Gap: repeatable user-intent receipts, validation, state transition checks and rollback in a small workflow. Verify license and relevant tool adapter. Simulated users are not real users.

**Proposed usable data:** Synthetic resource/principal scenarios; no real account policy secrets.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | policy versions, intended matrix, synthetic principal/action/resource context |
| Core engine | Access Analyzer validation and supported custom checks, bounded explicit scenario evaluation; Cedar for app policy not equivalent to IAM |
| Output | permission change evidence and approval report |
| AWS-native responsibility | IAM Access Analyzer APIs on supplied policies; optional CloudFormation Guard; S3 sanitized reports |
| User surface | policy diff, intent matrix, red/green witness |
| First working integration | one synthetic policy diff => unintended grant flagged |

```mermaid
flowchart LR
 U["Cloud developers reviewing IAM changes before release"] --> I["policy diff, intent matrix, red/green witness"]
 I --> N["Validate typed input and scope"]
 N --> E["Access Analyzer validation and supported custom checks, bounded explicit scenario evaluation; Cedar for app policy not equivalent to IAM"]
 E --> V["Independent check / explicit unknown"]
 V --> R["permission change evidence and approval report"]
 R --> I
 E -.-> A["IAM Access Analyzer APIs on supplied policies; optional CloudFormation Guard; S3 sanitized reports"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Deterministic-first; an LLM is not required for the core result. Any optional LLM explanation must cite verified results and never change them.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No deployment of overbroad policies; no account scan or privilege escalation.

## 5. User experience

Core workbench: policy diff, intent matrix, red/green witness. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

40 policy edits; compare syntax check and Access Analyzer alone; unintended permission detection, false blocks, coverage.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Reject if custom check workflow provides same witness with no added value.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | one synthetic policy diff => unintended grant flagged; then complete permission change evidence and approval report; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **26–40 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 20 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Proposed total four-day allowance: **$3–$12** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** IAM semantics complex; existing custom checks already strong.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual IAM Access Analyzer APIs on supplied policies; optional CloudFormation Guard; S3 sanitized reports working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No deployment of overbroad policies; no account scan or privilege escalation. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 8 | Specific user: Cloud developers reviewing IAM changes before release. Impact is plausible, not measured; Do not reimplement IAM; compare intent matrix atop existing analyzer. |
| J2 Built on AWS | 9 | Actual role: IAM Access Analyzer APIs on supplied policies; optional CloudFormation Guard; S3 sanitized reports. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 8 | UX: policy diff, intent matrix, red/green witness. This is a proposed design, not a tested interface. |
| J4 Execution | 8 | Core effort 26–40 person-hours; main risk: IAM semantics complex; existing custom checks already strong. The vertical slice and fallback determine execution score. |
| J5 Demo | 8 | Demo: Show valid syntax, intended matrix, actual analyzer evidence and reviewed correction. A controlled demo must not be represented as field evidence. |

Weighted total 82.0/100. Primary risk likelihood 3/5 × impact 4/5 = 12/25. Risk-adjusted illustrative total 76.0/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 9 |
| Architecture/integration | 8 |
| Independent evaluation | 9 |
| Security/reliability | 8 |
| Individual technical ownership | 8 |

Engineering composite 84/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested Access Analyzer validation and supported custom checks, bounded explicit scenario evaluation; Cedar for app policy not equivalent to IAM, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Show valid syntax, intended matrix, actual analyzer evidence and reviewed correction. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Intent-to-permission test matrix with expected allow/deny witnesses before and after change, using actual AWS validation where available. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** IAM semantics complex; existing custom checks already strong; Do not reimplement IAM; compare intent matrix atop existing analyzer. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Reject if custom check workflow provides same witness with no added value.

