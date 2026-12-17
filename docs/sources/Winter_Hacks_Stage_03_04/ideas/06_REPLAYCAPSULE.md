# ReplayCapsule — candidate 06

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Official · developer privacy  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 7 · **Provisional score:** 83.5/100 (internal rubric)

> Minimize a synthetic reproduction while independently replaying a declared failure predicate; preserve typed relations, not original values.

## 1. Problem and target user

**User:** Backend developers and security reviewers.

**Problem.** Production failure evidence can contain personal or secret values, and masking may destroy conditions required for reproduction.

**Current workflow.** Copy request/logs into ticket or traffic-replay platform, then manually sanitize.

**Before → after (illustrative, not measured).** Matching customer and invoice-owner IDs plus quantity 1001 trigger a controlled bug; independent masks remove it, relation-preserving synthetic IDs retain it; shrink unused fields.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** Speedscale; Keploy; replay patents US20250225460A1 and EP4156009B1.

[Speedscale replay](https://docs.speedscale.com/concepts/replay/) · [parameterization and sanitization](https://speedscale.com/features/kubernetes-traffic-replay/) · [Keploy](https://github.com/keploy/keploy) · [patent publication](https://patents.google.com/patent/US20250225460A1/en) · [patent](https://patents.google.com/patent/EP4156009B1/en)

**Overlap:** Direct prior art on parameterization; narrow failure-checked minimization hypothesis.

**Proposed improvement:** Minimize a synthetic reproduction while independently replaying a declared failure predicate; preserve typed relations, not original values. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### SWE-bench: Can Language Models Resolve Real-World GitHub Issues? (ICLR 2024)

- [Paper](https://arxiv.org/abs/2310.06770), [repository](https://github.com/SWE-bench/SWE-bench), [leaderboard](https://www.swebench.com/), [Verified](https://www.swebench.com/verified.html).
- Method: provide historical issue and repository state, generate a patch, run executable tests. It measures whether the implementation solves the issue, not whether a natural language explanation sounds plausible. Original benchmark uses real issues from 12 Python repositories. Verified is a separately curated set; compare same split and harness. The leaderboard documents a 2026 ProgramBench release and a historical mini-SWE-agent result (65% Verified in July 2025); this is not a current SOTA claim or paper baseline.
- Limitations: expensive repository environments, possible contamination, tests only measure defined behavior, and no privacy-preserving replay evaluation. Code license and each upstream repository's license must be checked.

### RCAEval: A Benchmark for Root Cause Analysis of Microservice Systems with Telemetry Data (WWW Companion 2025)

- [DOI](https://doi.org/10.1145/3701716.3715290), [code](https://github.com/phamquiluan/RCAEval), [HF data](https://huggingface.co/datasets/phamquiluan/RCAEval), [Figshare](https://figshare.com/articles/dataset/RCAEval_A_Benchmark_for_Root_Cause_Analysis_of_Microservice_Systems/31048672).
- Method: fault injection across Online Boutique, Sock Shop and Train Ticket; collect metrics, logs and traces with labelled causes; compare metric-, trace- and multi-source analysis. RE1 contains 375 metric cases; RE2 270 multi-source cases; RE3 90 code-level cases. Total 735 across 11 fault types. The dataset card documents 15 reproducible baselines, including Baro. Paper reports preliminary experiments motivating more robust RCA; exact baseline score table not extracted. No claims of improvement by us.
- Schema: per-case `metrics.parquet` timestamp + wide service metrics; `logs.parquet` timestamp, container, message; `traces.parquet` spans, parent IDs, service, duration, status; injection timestamp. Some suites lack signals. Original archive is about 38 GB; Parquet conversion is much smaller but still substantial. HF dataset card declares MIT; confirm source archives and repository revision.

**Proposed usable data:** Team-owned Lambda fixture with synthetic request/response pairs and seeded canaries; no production data.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | JSON request, mock dependencies, safe field schema, failure predicate |
| Core engine | consistent substitution, typed equivalence classes, bounded delta debugging, repeat replay; optional Bedrock summarizes verified evidence |
| Output | sanitized capsule, predicate witness, size and canary scan report |
| AWS-native responsibility | SAM CLI runs synthetic Lambda locally; S3 stores sanitized artifact only; CloudWatch logs counts |
| User surface | side-by-side masked and retained fields, replay verdict, downloadable fixture |
| First working integration | one synthetic Lambda bug => sanitized reproducible capsule |

```mermaid
flowchart LR
 U["Backend developers and security reviewers"] --> I["side-by-side masked and retained fields, replay verdict, downloadable fixture"]
 I --> N["Validate typed input and scope"]
 N --> E["consistent substitution, typed equivalence classes, bounded delta debugging, repeat replay; optional Bedrock summarizes verified evidence"]
 E --> V["Independent check / explicit unknown"]
 V --> R["sanitized capsule, predicate witness, size and canary scan report"]
 R --> I
 E -.-> A["SAM CLI runs synthetic Lambda locally; S3 stores sanitized artifact only; CloudWatch logs counts"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Deterministic-first; an LLM is not required for the core result. Any optional LLM explanation must cite verified results and never change them.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No arbitrary untrusted code, production replay, raw data upload or privacy guarantee.

## 5. User experience

Core workbench: side-by-side masked and retained fields, replay verdict, downloadable fixture. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

40 synthetic faults, disjoint predicate families; naive mask and consistent pseudonym baseline; fidelity, seeded leakage, capsule size and runtime.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Stop if consistent substitution alone matches size and fidelity or raw data escapes.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | one synthetic Lambda bug => sanitized reproducible capsule; then complete sanitized capsule, predicate witness, size and canary scan report; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **34–50 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 10 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Proposed total four-day allowance: **$3–$12** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Strong replay prior art; reduction may remove behavior and is not privacy proof.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual SAM CLI runs synthetic Lambda locally; S3 stores sanitized artifact only; CloudWatch logs counts working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No arbitrary untrusted code, production replay, raw data upload or privacy guarantee. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 9 | Specific user: Backend developers and security reviewers. Impact is plausible, not measured; Direct prior art on parameterization; narrow failure-checked minimization hypothesis. |
| J2 Built on AWS | 9 | Actual role: SAM CLI runs synthetic Lambda locally; S3 stores sanitized artifact only; CloudWatch logs counts. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 8 | UX: side-by-side masked and retained fields, replay verdict, downloadable fixture. This is a proposed design, not a tested interface. |
| J4 Execution | 7 | Core effort 34–50 person-hours; main risk: Strong replay prior art; reduction may remove behavior and is not privacy proof. The vertical slice and fallback determine execution score. |
| J5 Demo | 9 | Demo: Fail original, show naive mask loses failure, run minimized capsule via SAM, show real predicate and canary checks. A controlled demo must not be represented as field evidence. |

Weighted total 83.5/100. Primary risk likelihood 4/5 × impact 4/5 = 16/25. Risk-adjusted illustrative total 75.5/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 9 |
| Architecture/integration | 8 |
| Independent evaluation | 9 |
| Security/reliability | 9 |
| Individual technical ownership | 8 |

Engineering composite 86/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested consistent substitution, typed equivalence classes, bounded delta debugging, repeat replay; optional Bedrock summarizes verified evidence, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Fail original, show naive mask loses failure, run minimized capsule via SAM, show real predicate and canary checks. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Minimize a synthetic reproduction while independently replaying a declared failure predicate; preserve typed relations, not original values. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Strong replay prior art; reduction may remove behavior and is not privacy proof; Direct prior art on parameterization; narrow failure-checked minimization hypothesis. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Stop if consistent substitution alone matches size and fidelity or raw data escapes.

## Additional near-tie deep dive — privacy-preserving replay

Speedscale documents parameterized IDs, sanitization, outbound mocks and replay. Keploy offers recording and test generation. Patent publications cover related privacy-preserving replay; no freedom-to-operate claim. The testable narrow hypothesis is *smaller fixture with the same declared failure predicate*, compared with consistent substitution. Design the predicate as a deterministic boolean over mock status, error code and state relation, not “same HTTP 500”. `Capsule(schema_version, fixture_hash, request, dependency_fixtures, predicate_id, replay_result, canary_scan, removed_paths)`. Raw fixture exists only in local isolated workspace; cloud upload receives only verified sanitized artifact. Synthetic IDs preserve equality classes and types, not original strings. Redact reserved unknown fields, reject raw secret canaries, rerun predicate after every bounded removal. Cap attempts and mark partial if exhausted. Compare naive masking, consistent pseudonymization, and predicate-guided minimization on same held-out families. Target zero seeded canary leakage, no false “verified” results, and >=25% median size reduction vs consistent substitution among retained failures; actual performance unknown. Privacy scan is not a privacy guarantee. SAM local replay is actual qualifying technology, not a mock cloud claim; deploy only safe synthetic test app if approved. No production capture, arbitrary user code execution or outside-network replay. Stage 05 should investigate prior-art claim scope and product APIs before promotion.
