# FogBridge — candidate 01

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Official · mobility  
**Gate:** HOLD — not ranked  
**Default rank:** Excluded · **Provisional score:** 70.0/100 (illustrative only; excluded)

> A scenario-based connection-risk planner with explicit uncertainty and alternate departure windows.

## 1. Problem and target user

**User:** Rail passengers and travel support desks.

**Problem.** A delayed train may leave too little time for a separately booked connection; running status alone doesn't quantify the connection risk.

**Current workflow.** Traveler checks NTES and manually calculates interchange time.

**Before → after (illustrative, not measured).** A feeder is 40 minutes late and transfer takes 15 minutes; show which onward departures survive 20/40/60-minute delay scenarios instead of a false probability.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** NTES; RailOne; ERA5.

[Indian Railways update](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2239700&lang=1&reg=3) · [ERA5](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels-timeseries)

**Overlap:** Live data and official access unproven; simulator weaker impact.

**Proposed improvement:** A scenario-based connection-risk planner with explicit uncertainty and alternate departure windows. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### Environmental and mobility resources (2024–2026)

- [ORDDC 2024 data](https://orddc2024.sekilab.global/data/) references [RDD2022](https://doi.org/10.6084/m9.figshare.21431547.v1), an image dataset including India; [India Flood Inventory](https://zenodo.org/records/16994648) covers events through 2023. These are datasets, not verified live civic APIs. Their sample and license details need direct review before use. RDD labels can support detection/classification, not live route safety or duplicate ticket identity; flood inventory is historical, not road passability.
- [ERA5 point time series](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels-timeseries) provides historical weather estimates; [Indian Railways operational update](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2239700&lang=1&reg=3) documents mitigation. No linked historical train delay outcomes confirmed. Exact prediction paper not selected; no fabricated accuracy.

**Proposed usable data:** Authorised train event history not established; synthetic timestamped routes and weather scenarios only.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | Route legs, transfer buffers, delay intervals |
| Core engine | interval propagation and time-dependent graph search; no learned forecast without labels |
| Output | ranked feasible alternatives with reason and freshness |
| AWS-native responsibility | EventBridge triggers scenario updates; Lambda recomputes routes; DynamoDB stores scenarios |
| User surface | route timeline, uncertainty band, alternatives drawer |
| First working integration | train leg graph + one disruption => recomputed alternatives |

```mermaid
flowchart LR
 U["Rail passengers and travel support desks"] --> I["route timeline, uncertainty band, alternatives drawer"]
 I --> N["Validate typed input and scope"]
 N --> E["interval propagation and time-dependent graph search; no learned forecast without labels"]
 E --> V["Independent check / explicit unknown"]
 V --> R["ranked feasible alternatives with reason and freshness"]
 R --> I
 E -.-> A["EventBridge triggers scenario updates; Lambda recomputes routes; DynamoDB stores scenarios"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Deterministic-first; an LLM is not required for the core result. Any optional LLM explanation must cite verified results and never change them.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No real booking or live predictions; no scrape.

## 5. User experience

Core workbench: route timeline, uncertainty band, alternatives drawer. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

30 synthetic disruptions; baseline fixed buffer; report missed-connection classification, feasible alternatives, latency; zero impossible suggestions.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** If no legal rail event history, remain simulator and do not rank as live product.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | train leg graph + one disruption => recomputed alternatives; then complete ranked feasible alternatives with reason and freshness; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **30–44 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 16 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Proposed total four-day allowance: **$5–$12** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** No verified delay labels; live forecasting blocked; simulator only.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual EventBridge triggers scenario updates; Lambda recomputes routes; DynamoDB stores scenarios working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | HOLD for real rail history |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No real booking or live predictions; no scrape. |

**Decision:** HOLD — not ranked. Legal live data not established; synthetic simulation is a possible separately rescored variant. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 7 | Specific user: Rail passengers and travel support desks. Impact is plausible, not measured; Live data and official access unproven; simulator weaker impact. |
| J2 Built on AWS | 8 | Actual role: EventBridge triggers scenario updates; Lambda recomputes routes; DynamoDB stores scenarios. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 8 | UX: route timeline, uncertainty band, alternatives drawer. This is a proposed design, not a tested interface. |
| J4 Execution | 5 | Core effort 30–44 person-hours; main risk: No verified delay labels; live forecasting blocked; simulator only. The vertical slice and fallback determine execution score. |
| J5 Demo | 8 | Demo: Show delay input, baseline misses transfer, scenario alternatives with uncertainty, actual Lambda invocation. A controlled demo must not be represented as field evidence. |

Weighted total 70.0/100. Primary risk likelihood 5/5 × impact 5/5 = 25/25. Risk-adjusted illustrative total 57.5/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 6 |
| Architecture/integration | 7 |
| Independent evaluation | 7 |
| Security/reliability | 7 |
| Individual technical ownership | 6 |

Engineering composite 66/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested interval propagation and time-dependent graph search; no learned forecast without labels, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Show delay input, baseline misses transfer, scenario alternatives with uncertainty, actual Lambda invocation. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** A scenario-based connection-risk planner with explicit uncertainty and alternate departure windows. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** No verified delay labels; live forecasting blocked; simulator only; Live data and official access unproven; simulator weaker impact. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** If no legal rail event history, remain simulator and do not rank as live product.

