# ReachNote — candidate 18

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · supply chain  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 27 · **Provisional score:** 75.5/100 (internal rubric)

> Conservative call-site evidence and explicit unknown states for bounded Python static paths, not vulnerability exploitation.

## 1. Problem and target user

**User:** Maintainers triaging package vulnerability alerts.

**Problem.** Presence of a vulnerable package does not show whether affected function is used; dynamic dispatch complicates certainty.

**Current workflow.** Review scanner alerts, manually inspect call sites.

**Before → after (illustrative, not measured).** Fixture imports package but only unrelated function; show reachable call in another service and mark dynamic call unresolved.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** OWASP dep-scan; Trivy; Grype; VEX tooling.

[OWASP dep-scan reachability](https://depscan.readthedocs.io/reachability-analysis/) · [Grype](https://github.com/anchore/grype) · [Trivy](https://github.com/aquasecurity/trivy)

**Overlap:** Existing dep-scan semantic reachability; focus on conservative uncertainty UX and evidence.

**Proposed improvement:** Conservative call-site evidence and explicit unknown states for bounded Python static paths, not vulnerability exploitation. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### SWE-bench: Can Language Models Resolve Real-World GitHub Issues? (ICLR 2024)

- [Paper](https://arxiv.org/abs/2310.06770), [repository](https://github.com/SWE-bench/SWE-bench), [leaderboard](https://www.swebench.com/), [Verified](https://www.swebench.com/verified.html).
- Method: provide historical issue and repository state, generate a patch, run executable tests. It measures whether the implementation solves the issue, not whether a natural language explanation sounds plausible. Original benchmark uses real issues from 12 Python repositories. Verified is a separately curated set; compare same split and harness. The leaderboard documents a 2026 ProgramBench release and a historical mini-SWE-agent result (65% Verified in July 2025); this is not a current SOTA claim or paper baseline.
- Limitations: expensive repository environments, possible contamination, tests only measure defined behavior, and no privacy-preserving replay evaluation. Code license and each upstream repository's license must be checked.

### SBOM generation and vulnerability detection (2024–2026)

- [2024 SCORED study](https://doi.org/10.1145/3689944.3696164) compares vulnerability results while varying SBOM generators and formats. [2025 preprint](https://arxiv.org/abs/2511.20313) proposes lockfile-based inventory followed by function-call analysis. [2026 runtime SBOM paper](https://www.sciencedirect.com/science/article/pii/S0167404826003019) explores runtime evidence. Exact numerical tables not extracted. Existing reachability research makes a general novelty claim untenable.

**Proposed usable data:** Self-authored Python fixtures with simulated advisories; OSV public data only after terms review.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | lockfile, AST call graph, advisory function identifier |
| Core engine | static AST graph, conservative unknown edges, evidence path; no exploit generation |
| Output | reachable/unknown/not observed report with source links |
| AWS-native responsibility | S3 scan reports; Lambda bounded metadata evaluation; CloudWatch audit |
| User surface | dependency graph, call-site evidence, filter unknown |
| First working integration | one safe fixture => reachable witness and unknown path |

```mermaid
flowchart LR
 U["Maintainers triaging package vulnerability alerts"] --> I["dependency graph, call-site evidence, filter unknown"]
 I --> N["Validate typed input and scope"]
 N --> E["static AST graph, conservative unknown edges, evidence path; no exploit generation"]
 E --> V["Independent check / explicit unknown"]
 V --> R["reachable/unknown/not observed report with source links"]
 R --> I
 E -.-> A["S3 scan reports; Lambda bounded metadata evaluation; CloudWatch audit"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Deterministic-first; an LLM is not required for the core result. Any optional LLM explanation must cite verified results and never change them.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No exploit execution, no real vulnerable deployments, no claim of absence.

## 5. User experience

Core workbench: dependency graph, call-site evidence, filter unknown. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

40 fixture paths; compare dependency-only scanner; precision/recall, false-safe rate, unknown coverage.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Reject if dep-scan covers chosen cases equivalently.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | one safe fixture => reachable witness and unknown path; then complete reachable/unknown/not observed report with source links; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **28–44 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 16 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Proposed total four-day allowance: **$2–$10** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Existing reachability products; Python dynamic features.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual S3 scan reports; Lambda bounded metadata evaluation; CloudWatch audit working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No exploit execution, no real vulnerable deployments, no claim of absence. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 7 | Specific user: Maintainers triaging package vulnerability alerts. Impact is plausible, not measured; Existing dep-scan semantic reachability; focus on conservative uncertainty UX and evidence. |
| J2 Built on AWS | 7 | Actual role: S3 scan reports; Lambda bounded metadata evaluation; CloudWatch audit. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 8 | UX: dependency graph, call-site evidence, filter unknown. This is a proposed design, not a tested interface. |
| J4 Execution | 8 | Core effort 28–44 person-hours; main risk: Existing reachability products; Python dynamic features. The vertical slice and fallback determine execution score. |
| J5 Demo | 8 | Demo: Show dependency alert vs source path, dynamic unknown stays review. A controlled demo must not be represented as field evidence. |

Weighted total 75.5/100. Primary risk likelihood 3/5 × impact 4/5 = 12/25. Risk-adjusted illustrative total 69.5/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 9 |
| Architecture/integration | 8 |
| Independent evaluation | 9 |
| Security/reliability | 8 |
| Individual technical ownership | 8 |

Engineering composite 84/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested static AST graph, conservative unknown edges, evidence path; no exploit generation, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Show dependency alert vs source path, dynamic unknown stays review. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Conservative call-site evidence and explicit unknown states for bounded Python static paths, not vulnerability exploitation. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Existing reachability products; Python dynamic features; Existing dep-scan semantic reachability; focus on conservative uncertainty UX and evidence. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Reject if dep-scan covers chosen cases equivalently.

