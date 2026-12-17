# GullyCut — candidate 03

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Official · computer vision  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 26 · **Provisional score:** 76.0/100 (internal rubric)

> Audio-motion-visual fusion to shortlist reviewable highlight intervals with evidence rather than automatic invented wickets.

## 1. Problem and target user

**User:** Amateur cricket teams and coaches.

**Problem.** Long phone videos require manual scanning and cuts; broadcast-trained models may fail on shaky footage.

**Current workflow.** Player scrubs clips, cuts exciting moments manually.

**Before → after (illustrative, not measured).** A crowd cheer happens without a boundary; suppress or flag clip when motion and video evidence disagree.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** CEA benchmark; general sports highlight editors; SAM 2.

[CEA paper project](https://imlab3797.github.io/publications/2024-crkt-act/) · [SAM 2](https://github.com/facebookresearch/sam2)

**Overlap:** Existing auto-editors; robustness to amateur recordings unproven.

**Proposed improvement:** Audio-motion-visual fusion to shortlist reviewable highlight intervals with evidence rather than automatic invented wickets. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### Medium Scale Benchmark for Cricket Excited Actions Understanding (CVPR Workshops 2024)

- [Author publication](https://imlab3797.github.io/publications/2024-crkt-act/), [paper HTML](https://openaccess.thecvf.com/content/CVPR2024W/CVsports/html/Hussain_Medium_Scale_Benchmark_for_Cricket_Excited_Actions_Understanding_CVPRW_2024_paper.html), [data/code](https://github.com/Altaf-hucn/Cricket-Excited-Actions-Benchmark).
- Method: cricket-specific action understanding benchmark developed with cricket players; compare action recognition methods. Exact class counts and accuracy table not verified here; read paper for a frozen task specification. Broadcast or curated footage may differ substantially from amateur phone videos. Data/footage licensing is unresolved; do not redistribute until verified.
- Gap: event proposal and scorer review in unedited amateur clips; time interval accuracy is not the same as clip classification accuracy.

### SAM 2: Segment Anything in Images and Videos (2024)

- [Repository/model checkpoints](https://github.com/facebookresearch/sam2), [paper](https://arxiv.org/abs/2408.00714) (paper ID linked from repository ecosystem).
- Method: promptable visual segmentation with temporal memory for video. Repository includes per-checkpoint benchmark metrics and example inference. Exact table values depend on model/config; no numerical comparison asserted. Code and model checkpoints Apache 2.0; fonts and third-party assets separately licensed.
- Limitations: tracking/masks are not event semantics, object identity can drift, video inference costs memory. Test a tiny checkpoint on bounded clips; a small laptop GPU may need downsampling and frame caps. No GPU access assumed.

**Proposed usable data:** Own consented clips; CEA footage reuse rights unresolved; 20–40 labelled events across distinct sessions.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | short MP4, frame timestamps, audio envelope, event labels |
| Core engine | FFmpeg features, motion cues, optional Nova visual review of sparse clips, confidence fusion |
| Output | timestamped candidate intervals and editable export |
| AWS-native responsibility | S3 presigned upload; Lambda queues bounded segment jobs; local FFmpeg worker and optional Nova inference |
| User surface | video scrubber, evidence timeline, approve/reject clips |
| First working integration | one owned 30s clip => two reviewable candidate intervals |

```mermaid
flowchart LR
 U["Amateur cricket teams and coaches"] --> I["video scrubber, evidence timeline, approve/reject clips"]
 I --> N["Validate typed input and scope"]
 N --> E["FFmpeg features, motion cues, optional Nova visual review of sparse clips, confidence fusion"]
 E --> V["Independent check / explicit unknown"]
 V --> R["timestamped candidate intervals and editable export"]
 R --> I
 E -.-> A["S3 presigned upload; Lambda queues bounded segment jobs; local FFmpeg worker and optional Nova inference"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Model is only used for bounded proposal/extraction/explanation where specified. Verify structured outputs and regional access; local/manual fallback must be honestly labelled.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No automatic scorekeeping or arbitrary long videos.

## 5. User experience

Core workbench: video scrubber, evidence timeline, approve/reject clips. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

held-out sessions; audio-only and uniform cuts baseline; event precision/recall at temporal IoU threshold; latency and review minutes.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Drop semantic event labels if held-out precision poor; keep candidate-only editor.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | one owned 30s clip => two reviewable candidate intervals; then complete timestamped candidate intervals and editable export; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **38–56 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 4 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Bounded text model envelope: 300 calls × 3,000 input and 800 output tokens = 0.9M in / 0.24M out. At an illustrative $1/M input and $3/M output, text inference is $1.62; not a quote for Nova or any specific selected model. Check current [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) and region/model access. Multimodal token accounting, retries and tools are separate.
- Limit initial media to 30 short files (≤60 s or ≤3 pages each), private storage, no transcoding farm. Calculate actual vision/ASR/media charges using selected model, measured units and [S3 pricing](https://aws.amazon.com/s3/pricing/); these charges are not included in the text-only example. Reject cloud media path if account access or cap is unavailable.
- Proposed total four-day allowance: **$10–$30** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Camera domain shift and media processing budget.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual S3 presigned upload; Lambda queues bounded segment jobs; local FFmpeg worker and optional Nova inference working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No automatic scorekeeping or arbitrary long videos. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 8 | Specific user: Amateur cricket teams and coaches. Impact is plausible, not measured; Existing auto-editors; robustness to amateur recordings unproven. |
| J2 Built on AWS | 7 | Actual role: S3 presigned upload; Lambda queues bounded segment jobs; local FFmpeg worker and optional Nova inference. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 9 | UX: video scrubber, evidence timeline, approve/reject clips. This is a proposed design, not a tested interface. |
| J4 Execution | 6 | Core effort 38–56 person-hours; main risk: Camera domain shift and media processing budget. The vertical slice and fallback determine execution score. |
| J5 Demo | 9 | Demo: Upload clip, reveal audio-only false positive, show corrected evidence timeline, export approved clip. A controlled demo must not be represented as field evidence. |

Weighted total 76.0/100. Primary risk likelihood 4/5 × impact 4/5 = 16/25. Risk-adjusted illustrative total 68.0/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 7 |
| Architecture/integration | 7 |
| Independent evaluation | 7 |
| Security/reliability | 7 |
| Individual technical ownership | 8 |

Engineering composite 72/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested FFmpeg features, motion cues, optional Nova visual review of sparse clips, confidence fusion, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Upload clip, reveal audio-only false positive, show corrected evidence timeline, export approved clip. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Audio-motion-visual fusion to shortlist reviewable highlight intervals with evidence rather than automatic invented wickets. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Camera domain shift and media processing budget; Existing auto-editors; robustness to amateur recordings unproven. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Drop semantic event labels if held-out precision poor; keep candidate-only editor.

