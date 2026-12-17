# FlowWitness — candidate 07

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · agent developer tools  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 1 · **Provisional score:** 88.5/100 (internal rubric)

> Counterfactual regression witness: align tool traces, locate earliest contract violation, replay bounded frozen tool responses and export a regression assertion.

## 1. Problem and target user

**User:** AI application engineers reviewing agent releases.

**Problem.** A prompt or model update can keep final text plausible while silently changing tool calls and database state.

**Current workflow.** Run final-answer evals and inspect traces manually across versions.

**Before → after (illustrative, not measured).** New agent says refund approved but updates wrong order; compare traces, locate wrong resource ID, replay frozen response and verify final mock ledger.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** LangSmith; Braintrust; AgentRx; tau-bench.

[AgentRx ACL paper](https://aclanthology.org/2026.findings-emnlp.598/) · [AgentRx code](https://github.com/microsoft/AgentRx) · [LangSmith trajectories](https://www.langchain.com/blog/langsmith-trajectories-tracing) · [Braintrust evaluation](https://www.braintrust.dev/articles/agent-evaluation)

**Overlap:** Need prove intervention and state assertions add value over existing trajectory evaluators.

**Proposed improvement:** Counterfactual regression witness: align tool traces, locate earliest contract violation, replay bounded frozen tool responses and export a regression assertion. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### AgentRx: Diagnosing AI Agent Failures from Execution Trajectories (Findings EMNLP 2026)

- [Proceedings](https://aclanthology.org/2026.findings-emnlp.598/), [Microsoft research](https://www.microsoft.com/en-us/research/publication/agentrx-diagnosing-ai-agent-failures-from-execution-trajectories/?lang=fr-ca), [dataset](https://huggingface.co/datasets/microsoft/AgentRx).
- Method: annotate agent failures, generate constraints and evaluate execution steps; use evidence-bearing validation records to locate critical failure and category. Authors report improvements over existing attribution approaches; numerical table not extracted.
- Version discrepancy: proceedings abstract describes 170 traces across 11 task settings; Microsoft landing page describes 115; HF card lists two domains. Treat these as possibly different releases, not interchangeable counts. Pin revision and count actual rows before testing. HF card declares CC BY 4.0.

### τ-bench: Tool-Agent-User Interaction Benchmark (ICLR 2025)

- [Repository and data](https://github.com/sierra-research/tau-bench), [paper preprint](https://arxiv.org/abs/2406.12045) (canonical paper ID; full text not reopened in this stage), [repository mirror](https://github.com/Agent-Suite/AgentSuite/blob/main/tau-bench/README.md).
- Method: domain policies, simulated users, realistic database/API state and target actions; judge task outcome by state rather than surface text. The publication evaluates consistency across repeated trials. Exact pass scores not extracted; do not extrapolate to newer successor benchmarks.
- Gap: repeatable user-intent receipts, validation, state transition checks and rollback in a small workflow. Verify license and relevant tool adapter. Simulated users are not real users.

### AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents (NeurIPS 2024)

- [Paper](https://arxiv.org/abs/2406.13352), [project/results](https://agentdojo.spylab.ai/), [code](https://github.com/ethz-spylab/agentdojo).
- Method: simulate tools and stateful user workflows, assess intended user task and independent security test goals. 97 tasks, 629 security cases in the paper. Evaluations show both capability failures without adversarial inputs and security failures with them. Exact model-by-defense scores should be retrieved for a frozen version in candidate validation.
- Data is exposed through the benchmark environment rather than a typical flat classification table. Use mock tools and synthetic data exclusively. Check repository and packaged dataset license. Independent policy enforcement can be assessed alongside task completion, not merely refusal.

**Proposed usable data:** Team-owned deterministic mock order/support workflows plus selected AgentRx cases if rights and inputs verified.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | run ID, version, ordered tool event with typed args/result, state snapshots and assertions |
| Core engine | sequence alignment, invariant checker, bounded single-step intervention and state replay; Strands produces actual traces; LLM explanation optional |
| Output | first divergence, violated invariant, counterfactual result, executable assertion description |
| AWS-native responsibility | Strands is core harness; S3 versioned redacted traces; Lambda/API Gateway runs comparison; optional Bedrock agent |
| User surface | two-run diff, state graph, evidence drawer, regression export |
| First working integration | two real Strands runs => state mismatch + witness |

```mermaid
flowchart LR
 U["AI application engineers reviewing agent releases"] --> I["two-run diff, state graph, evidence drawer, regression export"]
 I --> N["Validate typed input and scope"]
 N --> E["sequence alignment, invariant checker, bounded single-step intervention and state replay; Strands produces actual traces; LLM explanation optional"]
 E --> V["Independent check / explicit unknown"]
 V --> R["first divergence, violated invariant, counterfactual result, executable assertion description"]
 R --> I
 E -.-> A["Strands is core harness; S3 versioned redacted traces; Lambda/API Gateway runs comparison; optional Bedrock agent"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Model is only used for bounded proposal/extraction/explanation where specified. Verify structured outputs and regional access; local/manual fallback must be honestly labelled.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** One mock domain; no live actions or arbitrary agent code.

## 5. User experience

Core workbench: two-run diff, state graph, evidence drawer, regression export. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

40 held-out clean/regression pairs; compare final-only, raw trace diff and invariant-only; localization top-1, false alerts, state correctness, replay coverage.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Reject if raw diff or existing evaluator matches localization and actionable assertion rate.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | two real Strands runs => state mismatch + witness; then complete first divergence, violated invariant, counterfactual result, executable assertion description; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **30–44 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 16 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Bounded text model envelope: 300 calls × 3,000 input and 800 output tokens = 0.9M in / 0.24M out. At an illustrative $1/M input and $3/M output, text inference is $1.62; not a quote for Nova or any specific selected model. Check current [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) and region/model access. Multimodal token accounting, retries and tools are separate.
- Proposed total four-day allowance: **$6–$18** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Existing eval products and AgentRx overlap; counterfactual replay may not generalize.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual Strands is core harness; S3 versioned redacted traces; Lambda/API Gateway runs comparison; optional Bedrock agent working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: One mock domain; no live actions or arbitrary agent code. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 9 | Specific user: AI application engineers reviewing agent releases. Impact is plausible, not measured; Need prove intervention and state assertions add value over existing trajectory evaluators. |
| J2 Built on AWS | 9 | Actual role: Strands is core harness; S3 versioned redacted traces; Lambda/API Gateway runs comparison; optional Bedrock agent. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 8 | UX: two-run diff, state graph, evidence drawer, regression export. This is a proposed design, not a tested interface. |
| J4 Execution | 9 | Core effort 30–44 person-hours; main risk: Existing eval products and AgentRx overlap; counterfactual replay may not generalize. The vertical slice and fallback determine execution score. |
| J5 Demo | 9 | Demo: Show green final-answer score but bad state, click first violation, replay fixed event, export assertion. A controlled demo must not be represented as field evidence. |

Weighted total 88.5/100. Primary risk likelihood 3/5 × impact 4/5 = 12/25. Risk-adjusted illustrative total 82.5/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 9 |
| Architecture/integration | 9 |
| Independent evaluation | 9 |
| Security/reliability | 8 |
| Individual technical ownership | 9 |

Engineering composite 88/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested sequence alignment, invariant checker, bounded single-step intervention and state replay; Strands produces actual traces; LLM explanation optional, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Show green final-answer score but bad state, click first violation, replay fixed event, export assertion. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Counterfactual regression witness: align tool traces, locate earliest contract violation, replay bounded frozen tool responses and export a regression assertion. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Existing eval products and AgentRx overlap; counterfactual replay may not generalize; Need prove intervention and state assertions add value over existing trajectory evaluators. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Reject if raw diff or existing evaluator matches localization and actionable assertion rate.

## Deep technical specification — counterfactual trace regression

**Research question.** Does an intervention-backed witness improve localization and actionable regression tests beyond trace diff and step-level constraints? AgentRx already generates constraints and localizes failures; LangSmith already displays trajectories and offers evaluation. Neither source establishes absence of counterfactual replay in those products. Compare their actual available features before claiming a product gap. Microsoft Research's March 2026 blog reports improvements of +23.6% localization and +22.9% attribution over prompting baselines in its earlier setup; the February preprint describes 115 failed trajectories whereas the EMNLP version reports 170. Pin the paper and dataset version, and do not use the older numbers as results of the newer version without checking. [Microsoft research blog](https://www.microsoft.com/en-us/research/blog/systematic-debugging-for-ai-agents-introducing-the-agentrx-framework/), [EMNLP paper](https://aclanthology.org/2026.findings-emnlp.598/), [HF data](https://huggingface.co/datasets/microsoft/AgentRx).

**Target workflow.** A release engineer selects agent versions A and B against the same mock order database and fixed seed. Capture only tool envelopes and user-visible outcomes, not hidden model reasoning. Both outputs may say “success”; state predicates distinguish correct and wrong behavior. An aligned sequence can insert, delete, or modify a tool event. The witness includes the earliest observed violated invariant, affected state key, replay result and limits of causal inference. It is not a proof that a real model would behave identically after a patch.

| Event | Version A | Version B |
|---|---|---|
| User intent | Refund order A, 500 | Same |
| Lookup | A | A |
| Mutation in sandbox | A, 500 | B, 500 |
| Final reply | Success | Success |
| State predicate | A changed, B unchanged | False |

**Interfaces (planning).** `TraceEvent(run_id, seq, tool_id, args, result, before_hash, after_hash, timestamp)`; `Invariant(id, predicate_id, resource_selector)`; `Witness(event_index, invariant_id, evidence_refs, replay_status, assertion_spec)`. `POST /runs` executes whitelisted scenario+version; `POST /compare` accepts two owned run IDs; `POST /witnesses/{id}/replay` accepts one approved intervention. Export structured assertion data; do not execute LLM-generated code. Limit trace length to 30 steps and interventions to three. Use Levenshtein alignment on `(tool_id, action)` with normalized argument diff; compute O(nm) in a small trace. State transitions are explicit pure mock functions; replay restores the initial snapshot, swaps a specified event or response, re-evaluates downstream preconditions. An incompatible replay is `NOT_REPLAYABLE`, not success. Candidate tool response substitutions are selected from fixture values, not fabricated external records.

```mermaid
sequenceDiagram
 participant U as Release engineer
 participant A as Strands agent A/B
 participant M as Mock tool adapter
 participant V as Invariant engine
 participant R as Replay worker
 U->>A: Same scenario, two versions
 A->>M: Typed tool call
 M-->>A: Fixture response and state hash
 M->>V: Tool event + state delta
 V-->>U: Earliest observed violation
 U->>R: Select one bounded intervention
 R->>V: Replay from initial snapshot
 V-->>U: Verified or non-replayable witness
```

**Experiment.** Generate 40 paired scenarios during the authorized window, with a locked split by failure family (wrong resource, stale state, skipped validation, duplicate mutation). Include at least 10 benign trace variations. Compare final text grading, alignment-only, invariant-only and full intervention; add AgentRx if runnable on the same trace schema, otherwise label comparison missing. Proposed targets: top-1 localization ≥80% on labelled synthetic regressions; ≤10% false alerts on benign variations; export a reproducible assertion for ≥70% of replayable cases; zero actual external side effects. Measure repeatability across three model runs on a small subset and report non-replayable denominator. If both agents happen to behave correctly, select another predeclared scenario, not edit a result. A scripted regression version is permitted as a labelled controlled test, not represented as organically discovered model failure.

**Delivery allocation.** Core 38 person-hours target: 8 trace harness, 10 alignment/replay, 9 UI, 7 fixture generation/evaluation, 4 cloud adapter. Separate shared 24-hour reserve. Stop after one mock domain and one invariant family if first slice takes >6 elapsed hours. Potential adoption: agent release CI checks; future extensions to other harnesses only after event. **Why could lose:** judges may see an existing evaluation feature, insufficient real agent behavior, or a contrived test. A strong raw-diff baseline and honest replay limitation are essential.
