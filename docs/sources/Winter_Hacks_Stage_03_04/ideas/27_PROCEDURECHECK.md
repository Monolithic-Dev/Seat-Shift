# ProcedureCheck — candidate 27

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · multimodal industrial  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 15 · **Provisional score:** 80.5/100 (internal rubric)

> Evidence-aligned procedural conformance with unknown steps and targeted review.

## 1. Problem and target user

**User:** Training supervisors reviewing low-risk assembly practice.

**Problem.** A video can look complete while a required step is missing or reordered.

**Current workflow.** Review full video against a checklist manually.

**Before → after (illustrative, not measured).** A person assembles a cardboard kit but skips label check; system points to observed step order and marks missing evidence, not guaranteed violation.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** HD-EPIC; video-language models; checklist platforms.

[HD-EPIC](https://hd-epic.github.io/site/) · [SAM 2](https://github.com/facebookresearch/sam2)

**Overlap:** No general process recognition claim; compare constrained alignment.

**Proposed improvement:** Evidence-aligned procedural conformance with unknown steps and targeted review. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### HD-EPIC: A Highly-Detailed Egocentric Video Dataset (CVPR 2025)

- [Paper](https://arxiv.org/abs/2502.04144), [project/terms](https://hd-epic.github.io/site/), [Bristol data](https://data.bris.ac.uk/data/dataset/3cqb5b81wk2dc2379fx1mrxh47).
- Method: richly annotated unscripted cooking videos with digital twins and multiple modalities; evaluation includes action/sound recognition and long-term segmentation. Reports 41 hours, nine kitchens, 69 recipes, 59K fine-grained actions, 51K audio events and other object annotations. Exact recognition scores not extracted.
- License: project says CC BY-NC 4.0 for datasets/benchmarks. Prize competition use is not automatically noncommercial; seek clarification or avoid. Use consented self-recorded clips and weighed ingredients instead.

### SAM 2: Segment Anything in Images and Videos (2024)

- [Repository/model checkpoints](https://github.com/facebookresearch/sam2), [paper](https://arxiv.org/abs/2408.00714) (paper ID linked from repository ecosystem).
- Method: promptable visual segmentation with temporal memory for video. Repository includes per-checkpoint benchmark metrics and example inference. Exact table values depend on model/config; no numerical comparison asserted. Code and model checkpoints Apache 2.0; fonts and third-party assets separately licensed.
- Limitations: tracking/masks are not event semantics, object identity can drift, video inference costs memory. Test a tiny checkpoint on bounded clips; a small laptop GPU may need downsampling and frame caps. No GPU access assumed.

**Proposed usable data:** Self-recorded low-risk desk assembly clips, timestamps and step labels; no restricted HD-EPIC footage.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | short video, approved step DAG, timestamp annotations |
| Core engine | frame/audio event candidates, constrained sequence alignment and unknown state |
| Output | step evidence, ordering discrepancy and review task |
| AWS-native responsibility | S3 clips; Nova sparse segment inference; Lambda alignment |
| User surface | video timeline, step graph, evidence review |
| First working integration | one short clip => missing-evidence step |

```mermaid
flowchart LR
 U["Training supervisors reviewing low-risk assembly practice"] --> I["video timeline, step graph, evidence review"]
 I --> N["Validate typed input and scope"]
 N --> E["frame/audio event candidates, constrained sequence alignment and unknown state"]
 E --> V["Independent check / explicit unknown"]
 V --> R["step evidence, ordering discrepancy and review task"]
 R --> I
 E -.-> A["S3 clips; Nova sparse segment inference; Lambda alignment"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Model is only used for bounded proposal/extraction/explanation where specified. Verify structured outputs and regional access; local/manual fallback must be honestly labelled.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No hazardous task or employment surveillance.

## 5. User experience

Core workbench: video timeline, step graph, evidence review. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

20 clips held out by recording session; compare VLM checklist and uniform frames; step F1, missed-step precision, review time.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** If localization unreliable, keep explicit unknown and human review.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | one short clip => missing-evidence step; then complete step evidence, ordering discrepancy and review task; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **34–50 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 10 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Bounded text model envelope: 300 calls × 3,000 input and 800 output tokens = 0.9M in / 0.24M out. At an illustrative $1/M input and $3/M output, text inference is $1.62; not a quote for Nova or any specific selected model. Check current [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) and region/model access. Multimodal token accounting, retries and tools are separate.
- Limit initial media to 30 short files (≤60 s or ≤3 pages each), private storage, no transcoding farm. Calculate actual vision/ASR/media charges using selected model, measured units and [S3 pricing](https://aws.amazon.com/s3/pricing/); these charges are not included in the text-only example. Reject cloud media path if account access or cap is unavailable.
- Proposed total four-day allowance: **$10–$25** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Temporal recognition and model video limits.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual S3 clips; Nova sparse segment inference; Lambda alignment working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No hazardous task or employment surveillance. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 8 | Specific user: Training supervisors reviewing low-risk assembly practice. Impact is plausible, not measured; No general process recognition claim; compare constrained alignment. |
| J2 Built on AWS | 8 | Actual role: S3 clips; Nova sparse segment inference; Lambda alignment. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 9 | UX: video timeline, step graph, evidence review. This is a proposed design, not a tested interface. |
| J4 Execution | 7 | Core effort 34–50 person-hours; main risk: Temporal recognition and model video limits. The vertical slice and fallback determine execution score. |
| J5 Demo | 9 | Demo: Show skipped step, evidence intervals, reviewer correction. A controlled demo must not be represented as field evidence. |

Weighted total 80.5/100. Primary risk likelihood 4/5 × impact 4/5 = 16/25. Risk-adjusted illustrative total 72.5/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 8 |
| Architecture/integration | 8 |
| Independent evaluation | 8 |
| Security/reliability | 8 |
| Individual technical ownership | 8 |

Engineering composite 80/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested frame/audio event candidates, constrained sequence alignment and unknown state, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Show skipped step, evidence intervals, reviewer correction. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Evidence-aligned procedural conformance with unknown steps and targeted review. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Temporal recognition and model video limits; No general process recognition claim; compare constrained alignment. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** If localization unreliable, keep explicit unknown and human review.

