# ContractWitness — candidate 14

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · API developer tools  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 11 · **Provisional score:** 82.5/100 (internal rubric)

> Bind schema and behavior diffs to minimal consumer-side counterexamples with replayable verification.

## 1. Problem and target user

**User:** API maintainers and client developers.

**Problem.** An OpenAPI change can pass a schema diff while breaking a consumer's actual assumptions.

**Current workflow.** Use oasdiff, Pact and integration tests separately.

**Before → after (illustrative, not measured).** Response still accepts integer but default semantics change; schema check green, consumer assertion fails on known fixture.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** oasdiff; Pact; Schemathesis.

[oasdiff](https://github.com/oasdiff/oasdiff) · [breaking-change rules](https://www.oasdiff.com/docs/breaking-changes) · [Pact](https://docs.pact.io/) · [Schemathesis](https://github.com/schemathesis/schemathesis)

**Overlap:** Combine existing capabilities with verified minimal witness; must test against strong Pact+oasdiff baseline.

**Proposed improvement:** Bind schema and behavior diffs to minimal consumer-side counterexamples with replayable verification. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### SWE-bench: Can Language Models Resolve Real-World GitHub Issues? (ICLR 2024)

- [Paper](https://arxiv.org/abs/2310.06770), [repository](https://github.com/SWE-bench/SWE-bench), [leaderboard](https://www.swebench.com/), [Verified](https://www.swebench.com/verified.html).
- Method: provide historical issue and repository state, generate a patch, run executable tests. It measures whether the implementation solves the issue, not whether a natural language explanation sounds plausible. Original benchmark uses real issues from 12 Python repositories. Verified is a separately curated set; compare same split and harness. The leaderboard documents a 2026 ProgramBench release and a historical mini-SWE-agent result (65% Verified in July 2025); this is not a current SOTA claim or paper baseline.
- Limitations: expensive repository environments, possible contamination, tests only measure defined behavior, and no privacy-preserving replay evaluation. Code license and each upstream repository's license must be checked.

**Proposed usable data:** Self-authored two-version Lambda APIs, consumer fixtures and known expected behaviors.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | OpenAPI versions, whitelisted request fixtures, expected contract and response |
| Core engine | oasdiff baseline, bounded fixture mutations, response validator and delta reduction |
| Output | schema diff plus concrete breaking witness and regression fixture |
| AWS-native responsibility | SAM CLI invokes owned versions; S3 witness artifact; CloudWatch run metrics |
| User surface | endpoint diff, request/response comparison, regression export |
| First working integration | two fixture versions => behavior regression despite schema pass |

```mermaid
flowchart LR
 U["API maintainers and client developers"] --> I["endpoint diff, request/response comparison, regression export"]
 I --> N["Validate typed input and scope"]
 N --> E["oasdiff baseline, bounded fixture mutations, response validator and delta reduction"]
 E --> V["Independent check / explicit unknown"]
 V --> R["schema diff plus concrete breaking witness and regression fixture"]
 R --> I
 E -.-> A["SAM CLI invokes owned versions; S3 witness artifact; CloudWatch run metrics"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Deterministic-first; an LLM is not required for the core result. Any optional LLM explanation must cite verified results and never change them.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No probing external APIs or untrusted schemas.

## 5. User experience

Core workbench: endpoint diff, request/response comparison, regression export. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

40 changes including harmless ones; compare schema-only and existing consumer tests; break recall, false alarms, witness size.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Reject if standard tests detect all selected cases equally well.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | two fixture versions => behavior regression despite schema pass; then complete schema diff plus concrete breaking witness and regression fixture; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **28–42 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 18 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Proposed total four-day allowance: **$2–$10** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Mature tools cover many changes; independent research specifically API contracts still pending.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual SAM CLI invokes owned versions; S3 witness artifact; CloudWatch run metrics working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No probing external APIs or untrusted schemas. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 8 | Specific user: API maintainers and client developers. Impact is plausible, not measured; Combine existing capabilities with verified minimal witness; must test against strong Pact+oasdiff baseline. |
| J2 Built on AWS | 8 | Actual role: SAM CLI invokes owned versions; S3 witness artifact; CloudWatch run metrics. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 8 | UX: endpoint diff, request/response comparison, regression export. This is a proposed design, not a tested interface. |
| J4 Execution | 9 | Core effort 28–42 person-hours; main risk: Mature tools cover many changes; independent research specifically API contracts still pending. The vertical slice and fallback determine execution score. |
| J5 Demo | 8 | Demo: Show green static diff, failing consumer fixture, minimal witness and fixed version. A controlled demo must not be represented as field evidence. |

Weighted total 82.5/100. Primary risk likelihood 2/5 × impact 3/5 = 6/25. Risk-adjusted illustrative total 79.5/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 9 |
| Architecture/integration | 9 |
| Independent evaluation | 8 |
| Security/reliability | 8 |
| Individual technical ownership | 8 |

Engineering composite 84/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested oasdiff baseline, bounded fixture mutations, response validator and delta reduction, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Show green static diff, failing consumer fixture, minimal witness and fixed version. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Bind schema and behavior diffs to minimal consumer-side counterexamples with replayable verification. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Mature tools cover many changes; independent research specifically API contracts still pending; Combine existing capabilities with verified minimal witness; must test against strong Pact+oasdiff baseline. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Reject if standard tests detect all selected cases equally well.

