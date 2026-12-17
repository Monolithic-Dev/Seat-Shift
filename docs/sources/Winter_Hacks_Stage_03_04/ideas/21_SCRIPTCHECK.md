# ScriptCheck — candidate 21

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · Indian document AI  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 9 · **Provisional score:** 83.0/100 (internal rubric)

> Critical-field reconciliation across two extraction strategies with bounding-box review and explicit disagreement.

## 1. Problem and target user

**User:** Campus administrators processing multilingual forms.

**Problem.** OCR may misread dates, numbers and names in Indian scripts; staff must cross-check originals.

**Current workflow.** OCR entire form, retype mismatched fields manually.

**Before → after (illustrative, not measured).** Tamil form date appears as 12/08 instead of 12/03; two extractors disagree; flag the exact crop and require review.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** AI4Bharat IndicOCR; Sarvam Vision; OmniDocBench.

[Bodhan OCR](https://ai4bharat.iitm.ac.in/blog/bodhan-ocr/) · [Sarvam benchmark](https://huggingface.co/datasets/sarvamai/indic-ocr-bench) · [OmniDocBench](https://github.com/opendatalab/OmniDocBench)

**Overlap:** OCR itself mature; prove review improvement and avoid claiming language coverage beyond tested.

**Proposed improvement:** Critical-field reconciliation across two extraction strategies with bounding-box review and explicit disagreement. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### OmniDocBench (CVPR 2025)

- [Publication](https://ieeexplore.ieee.org/document/11091844/), [benchmark](https://github.com/opendatalab/OmniDocBench).
- Method: diverse PDF page categories, detailed layout/text/formula/table annotations and evaluation; compare parsing models by structure and text recognition. Nine document sources described in paper. Repository has active 2026 leaderboard updates; exact version-specific score table not extracted. Benchmark is not equivalent to a business decision task.
- Data: page-level JSON with element categories, spatial boxes, table content and reading order. Check dataset vs evaluation-code rights and individual source rights. Use small page subsets and do not commit PDFs to public repository without permission.

### Patram-Bench (ICDAR 2026 project) and IndicOCR (2026)

- [Patram-Bench](https://patrambench.github.io/), [Bodhan/AI4Bharat IndicOCR](https://ai4bharat.iitm.ac.in/blog/bodhan-ocr/), [Sarvam vendor benchmark](https://www.sarvam.ai/blogs/sarvam-vision-2-1), [Sarvam HF benchmark](https://huggingface.co/datasets/sarvamai/indic-ocr-bench).
- Patram project describes 52,607 documents, 2.4M QA annotations, 23 languages, 52 tasks and 13 domains; combines OCR/layout/KIE and reasoning evaluation. Release status of particular subsets and license remain unverified. IndicOCR reports Indian printed and handwritten document parsing. Sarvam's 6,909-example comparison covers 22 Indic languages plus English; vendor-reported accuracy is not independent, and benchmark conditions need checking. Do not present OCR support as identical across AWS APIs.
- Gap: compare engines by critical field fidelity on a small self-authored task and retain visual evidence. Verify any commercial OCR credits, terms and actual regional AWS capabilities.

**Proposed usable data:** Own synthetic Tamil/English or Hindi/English forms with known values; no actual identity docs.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | image, field schema, OCR candidates, location and validators |
| Core engine | local OCR + optional Nova extraction, normalization, date/ID checks, disagreement |
| Output | verified fields with evidence and reviewer corrections |
| AWS-native responsibility | S3 private files; Bedrock bounded extraction; Lambda validates; DynamoDB audit |
| User surface | zoomable document with disagreement markers and keyboard review |
| First working integration | one synthetic form => flagged date disagreement |

```mermaid
flowchart LR
 U["Campus administrators processing multilingual forms"] --> I["zoomable document with disagreement markers and keyboard review"]
 I --> N["Validate typed input and scope"]
 N --> E["local OCR + optional Nova extraction, normalization, date/ID checks, disagreement"]
 E --> V["Independent check / explicit unknown"]
 V --> R["verified fields with evidence and reviewer corrections"]
 R --> I
 E -.-> A["S3 private files; Bedrock bounded extraction; Lambda validates; DynamoDB audit"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Model is only used for bounded proposal/extraction/explanation where specified. Verify structured outputs and regional access; local/manual fallback must be honestly labelled.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No Aadhaar, real identity files or forgery detection.

## 5. User experience

Core workbench: zoomable document with disagreement markers and keyboard review. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

50 forms held out by layout; compare one OCR and one VLM; critical field accuracy, false accepted errors, review time.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** If alternate engine not reliable, use validators+manual review and rescore.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | one synthetic form => flagged date disagreement; then complete verified fields with evidence and reviewer corrections; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **30–44 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 16 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Bounded text model envelope: 300 calls × 3,000 input and 800 output tokens = 0.9M in / 0.24M out. At an illustrative $1/M input and $3/M output, text inference is $1.62; not a quote for Nova or any specific selected model. Check current [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) and region/model access. Multimodal token accounting, retries and tools are separate.
- Limit initial media to 30 short files (≤60 s or ≤3 pages each), private storage, no transcoding farm. Calculate actual vision/ASR/media charges using selected model, measured units and [S3 pricing](https://aws.amazon.com/s3/pricing/); these charges are not included in the text-only example. Reject cloud media path if account access or cap is unavailable.
- Proposed total four-day allowance: **$7–$20** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Tamil OCR engine availability and layout variability.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual S3 private files; Bedrock bounded extraction; Lambda validates; DynamoDB audit working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No Aadhaar, real identity files or forgery detection. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 8 | Specific user: Campus administrators processing multilingual forms. Impact is plausible, not measured; OCR itself mature; prove review improvement and avoid claiming language coverage beyond tested. |
| J2 Built on AWS | 8 | Actual role: S3 private files; Bedrock bounded extraction; Lambda validates; DynamoDB audit. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 9 | UX: zoomable document with disagreement markers and keyboard review. This is a proposed design, not a tested interface. |
| J4 Execution | 8 | Core effort 30–44 person-hours; main risk: Tamil OCR engine availability and layout variability. The vertical slice and fallback determine execution score. |
| J5 Demo | 9 | Demo: Show two differing reads, zoom field, correct and export audited record. A controlled demo must not be represented as field evidence. |

Weighted total 83.0/100. Primary risk likelihood 3/5 × impact 4/5 = 12/25. Risk-adjusted illustrative total 77.0/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 8 |
| Architecture/integration | 8 |
| Independent evaluation | 8 |
| Security/reliability | 8 |
| Individual technical ownership | 8 |

Engineering composite 80/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested local OCR + optional Nova extraction, normalization, date/ID checks, disagreement, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Show two differing reads, zoom field, correct and export audited record. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Critical-field reconciliation across two extraction strategies with bounding-box review and explicit disagreement. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Tamil OCR engine availability and layout variability; OCR itself mature; prove review improvement and avoid claiming language coverage beyond tested. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** If alternate engine not reliable, use validators+manual review and rescore.

