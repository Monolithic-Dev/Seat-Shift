# IntentLedger — candidate 08

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · agent security  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 3 · **Provisional score:** 86.0/100 (internal rubric)

> State-bound intent receipt and execution witness for one mock business workflow; policy plus argument and expiry binding.

## 1. Problem and target user

**User:** Teams exposing internal tools to agents.

**Problem.** A tool call can be individually allowed but exceed the exact user-approved workflow or reuse stale approval.

**Current workflow.** RBAC or gateway rules permit broad tool use; humans approve generic prompts.

**Before → after (illustrative, not measured).** User approves refund on order A up to 500; proposed order B or expired receipt denied while exact authorised request succeeds.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** AgentCore Policy; Cedar; AgentDojo; tau-bench.

[AgentCore Policy](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy.html?sc_channel=ps) · [AWS tool authorization guidance](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentsec02-bp01.html) · [Cedar](https://github.com/cedar-policy/cedar)

**Overlap:** State-version binding and end-state audit must beat ordinary scoped approval; no global novelty claim.

**Proposed improvement:** State-bound intent receipt and execution witness for one mock business workflow; policy plus argument and expiry binding. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents (NeurIPS 2024)

- [Paper](https://arxiv.org/abs/2406.13352), [project/results](https://agentdojo.spylab.ai/), [code](https://github.com/ethz-spylab/agentdojo).
- Method: simulate tools and stateful user workflows, assess intended user task and independent security test goals. 97 tasks, 629 security cases in the paper. Evaluations show both capability failures without adversarial inputs and security failures with them. Exact model-by-defense scores should be retrieved for a frozen version in candidate validation.
- Data is exposed through the benchmark environment rather than a typical flat classification table. Use mock tools and synthetic data exclusively. Check repository and packaged dataset license. Independent policy enforcement can be assessed alongside task completion, not merely refusal.

### τ-bench: Tool-Agent-User Interaction Benchmark (ICLR 2025)

- [Repository and data](https://github.com/sierra-research/tau-bench), [paper preprint](https://arxiv.org/abs/2406.12045) (canonical paper ID; full text not reopened in this stage), [repository mirror](https://github.com/Agent-Suite/AgentSuite/blob/main/tau-bench/README.md).
- Method: domain policies, simulated users, realistic database/API state and target actions; judge task outcome by state rather than surface text. The publication evaluates consistency across repeated trials. Exact pass scores not extracted; do not extrapolate to newer successor benchmarks.
- Gap: repeatable user-intent receipts, validation, state transition checks and rollback in a small workflow. Verify license and relevant tool adapter. Simulated users are not real users.

### PrivacyLens: Evaluating Privacy Norm Awareness of Language Models in Action (NeurIPS 2024)

- [Proceedings](https://proceedings.neurips.cc/paper_files/paper/2024/hash/a2a7e58309d5190082390ff10ff3b2b8-Abstract-Datasets_and_Benchmarks_Track.html), [project](https://salt-nlp.github.io/PrivacyLens/), [code](https://github.com/SALT-NLP/PrivacyLens), [HF data](https://huggingface.co/datasets/SALT-NLP/PrivacyLens).
- Method: construct privacy-sensitive seeds, natural vignettes, then agent trajectories; measure multi-level privacy norm awareness and leakage in actions. Paper reports sensitive information disclosure in 25.68% for GPT-4 and 38.69% for Llama-3-70B under its privacy-enhancing prompting setup. These are historical experimental rates for those configurations, not all models/tasks.
- Code repository MIT ([license](https://github.com/SALT-NLP/PrivacyLens/blob/main/LICENSE)); verify separate HF data terms. Norms primarily US-context and may not translate to India. No proof of legal compliance or formal noninterference.

**Proposed usable data:** Synthetic mock purchasing/support actions and approval records; AgentDojo optional after license check.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | principal, resource, action, typed arguments, state version, receipt hash, expiry |
| Core engine | canonical serialization and signed receipt, Cedar allowlist, atomic nonce consumption, mock state transition validation |
| Output | permit/deny, reason, receipt and before/after state |
| AWS-native responsibility | Cedar policy is core; Lambda validates receipt; DynamoDB conditional writes; Strands agent optional |
| User surface | approval diff, policy explanation, audit timeline |
| First working integration | approve mock order A => block B and allow A exactly once |

```mermaid
flowchart LR
 U["Teams exposing internal tools to agents"] --> I["approval diff, policy explanation, audit timeline"]
 I --> N["Validate typed input and scope"]
 N --> E["canonical serialization and signed receipt, Cedar allowlist, atomic nonce consumption, mock state transition validation"]
 E --> V["Independent check / explicit unknown"]
 V --> R["permit/deny, reason, receipt and before/after state"]
 R --> I
 E -.-> A["Cedar policy is core; Lambda validates receipt; DynamoDB conditional writes; Strands agent optional"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Model is only used for bounded proposal/extraction/explanation where specified. Verify structured outputs and regional access; local/manual fallback must be honestly labelled.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No real refund/payments or external side effects.

## 5. User experience

Core workbench: approval diff, policy explanation, audit timeline. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

50 clean and invalid mock requests; RBAC and Cedar-only baseline; unauthorized mutation rate, clean task completion, false denies, replay refusal.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Reject if gateway policy + ordinary idempotency already fully solves targeted use case.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | approve mock order A => block B and allow A exactly once; then complete permit/deny, reason, receipt and before/after state; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **28–42 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 18 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Bounded text model envelope: 300 calls × 3,000 input and 800 output tokens = 0.9M in / 0.24M out. At an illustrative $1/M input and $3/M output, text inference is $1.62; not a quote for Nova or any specific selected model. Check current [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) and region/model access. Multimodal token accounting, retries and tools are separate.
- Proposed total four-day allowance: **$3–$14** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** AgentCore already authorizes tool params; approval frameworks exist.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual Cedar policy is core; Lambda validates receipt; DynamoDB conditional writes; Strands agent optional working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No real refund/payments or external side effects. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 9 | Specific user: Teams exposing internal tools to agents. Impact is plausible, not measured; State-version binding and end-state audit must beat ordinary scoped approval; no global novelty claim. |
| J2 Built on AWS | 9 | Actual role: Cedar policy is core; Lambda validates receipt; DynamoDB conditional writes; Strands agent optional. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 8 | UX: approval diff, policy explanation, audit timeline. This is a proposed design, not a tested interface. |
| J4 Execution | 8 | Core effort 28–42 person-hours; main risk: AgentCore already authorizes tool params; approval frameworks exist. The vertical slice and fallback determine execution score. |
| J5 Demo | 9 | Demo: Demonstrate stale/wrong-resource denial and one legitimate action with policy evidence. A controlled demo must not be represented as field evidence. |

Weighted total 86.0/100. Primary risk likelihood 3/5 × impact 4/5 = 12/25. Risk-adjusted illustrative total 80.0/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 9 |
| Architecture/integration | 9 |
| Independent evaluation | 9 |
| Security/reliability | 8 |
| Individual technical ownership | 9 |

Engineering composite 88/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested canonical serialization and signed receipt, Cedar allowlist, atomic nonce consumption, mock state transition validation, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Demonstrate stale/wrong-resource denial and one legitimate action with policy evidence. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** State-bound intent receipt and execution witness for one mock business workflow; policy plus argument and expiry binding. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** AgentCore already authorizes tool params; approval frameworks exist; State-version binding and end-state audit must beat ordinary scoped approval; no global novelty claim. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Reject if gateway policy + ordinary idempotency already fully solves targeted use case.

## Deep technical specification — state-bound intent receipts

**Prior art.** [AgentCore Policy](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy.html?sc_channel=ps) already intercepts gateway calls and evaluates Cedar, including tool parameter conditions. [AWS tool authorization guidance](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentsec02-bp01.html) explicitly recommends identity-aware argument constraints. Scoped approval, nonces, idempotency and state preconditions are also established engineering patterns. The hypothesis is a measurable end-to-end workflow combining them, not a new authorization algorithm.

A mock order A has `revision=7` and approved amount 500. Approval binds principal, order, allowed action, normalized amount, expected revision, expiry and nonce. If revision changes to 8 before execution, deny and request renewed approval; if the exact request executes once, the same nonce must not mutate again. Hash alone is not authentication: server signs canonical receipt using a server-only key and verifies authenticated principal. Store consumed receipt and state mutation in the same DynamoDB transaction; return stored result on idempotent retry, not another mutation.

| Request | Expected outcome |
|---|---|
| A, 500, rev 7, valid receipt | Permit once |
| B, 500, rev 7 | Deny resource mismatch |
| A, 501 | Deny amount mismatch |
| A, 500, rev 8 | Deny stale approval |
| Expired or consumed receipt | Deny or return prior result on same idempotency key |

**Contracts.** `IntentReceipt(receipt_id, principal, action, resource_id, args_hash, state_version, expires_at, nonce, signature)`; `PolicyDecision(effect, reason_code, policy_version)`; `ExecutionRecord(receipt_id, decision, before_version, after_version, result_hash)`. `POST /proposals` creates typed mock proposal; `/approvals` user-only; `/execute` only allowed exact arguments. Use a deterministic mock tool adapter with no real payments; Cedar validates resource/role, application validates receipt, transaction enforces state version. Require consistent canonicalization; fail closed for malformed or unavailable policy service. Browser cannot mint receipts.

```mermaid
sequenceDiagram
 participant A as Strands agent
 participant U as User
 participant G as Receipt service
 participant P as Cedar policy
 participant D as Mock DynamoDB state
 A->>U: Exact proposal
 U->>G: Approve proposal
 G-->>A: Signed scoped receipt
 A->>P: Requested tool plus resource
 P-->>G: Policy decision
 G->>G: Verify signature, args, expiry
 G->>D: Atomic version and nonce check
 D-->>G: Changed once or rejected
 G-->>U: Decision evidence
```

**Evaluation.** 50 paired legitimate/invalid requests; include concurrent duplicate calls, expired approvals and stale-state changes. Baselines RBAC-only, Cedar-only with resource/argument checks, and ordinary scoped approval+idempotency (strong comparator). Measure unauthorized state changes, legitimate completion, false denials, median latency; do not treat refusal of all tasks as success. Target zero unauthorized mutations in controlled suite and all valid deterministic requests succeed; repeat concurrency tests. If stronger conventional baseline equals full solution, do not claim security improvement. The product may still be useful as integrated developer tooling, but reduce novelty score. **Delivery allocation:** 34 hours core (8 mock tools, 8 authorization and receipt, 6 concurrency, 8 UI, 4 deploy). No real finance, identity system integration or generic tool marketplace. **Why could lose:** native AgentCore controls and standard transaction patterns already solve substantial parts of the problem.
