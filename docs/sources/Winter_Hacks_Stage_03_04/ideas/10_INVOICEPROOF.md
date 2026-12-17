# InvoiceProof — candidate 10

**Winter Hacks 2026 · Code Blooded · Stages 03–04 · 7 Dec 2026 · v1.0**  
**Domain:** Original · document intelligence  
**Gate:** CONDITIONAL — planning eligible, not cleared for build  
**Default rank:** 2 · **Provisional score:** 88.0/100 (internal rubric)

> Evidence-linked three-way reconciliation with typed amounts, explicit abstention and independently recalculated mismatch witness.

## 1. Problem and target user

**User:** Small-business accounts payable teams.

**Problem.** Matching invoices, purchase orders and goods receipts manually is slow; AI extraction can silently misread figures or link wrong lines.

**Current workflow.** Spreadsheet matching, OCR export and manual exception review.

**Before → after (illustrative, not measured).** Invoice claims 12 units at 100; PO has 10 and receipt 8; highlight source cells, compute variance and block approval until reviewed.

The user needs an actionable, reviewable outcome, not a chatbot response. Candidate value is the reduction of failure, review effort or uncertainty relative to the current workflow. Buyer/adoption hypothesis: start with a single team/workspace and export a verifiable artifact into existing processes; interview intended users during validation before claiming adoption. No revenue, time savings or customers have been measured.

## 2. Existing landscape and defensible contribution

**Direct/adjacent comparators:** Rossum; ABBYY Vantage; invoice automation platforms; FinanceBench.

[OmniDocBench](https://github.com/opendatalab/OmniDocBench) · [FinanceBench](https://github.com/patronus-ai/financebench) · [Rossum](https://rossum.ai/) · [ABBYY](https://www.abbyy.com/). Vendor homepages are discovery leads; specific SKU features need Stage 05 confirmation. · [SAP Concur three-way matching exceptions](https://help.sap.com/docs/concur-invoice/concur-invoice-professional-edition-tools-guides/exceptions-and-three-way-matching-rules?locale=en-US&state=PRODUCTION&version=2026_05)

**Overlap:** Need measurable performance on ambiguous cases vs strong commercial-style rules baseline.

**Proposed improvement:** Evidence-linked three-way reconciliation with typed amounts, explicit abstention and independently recalculated mismatch witness. The hypothesis concerns the specific workflow and measurable outcome; it does not assert world-first novelty or absence of equivalent competitor features. Existing products were not independently trialled. Candidate-specific feature/API and patent investigation, where appropriate, is required in Stage 05.

## 3. Research foundation and datasets

### FinanceBench (2023)

- [Author research page](https://www.patronus.ai/research/financebench), [paper](https://arxiv.org/abs/2311.11944), [repository](https://github.com/patronus-ai/financebench), [HF](https://huggingface.co/datasets/PatronusAI/financebench).
- Method: financial questions requiring public filing evidence, compare 16 model configurations on 150 cases, manually review 2,400 answers. One GPT-4 Turbo retrieval setting answered incorrectly or refused on 81% of that sample. Do not present it as today's failure rate. Full corpus not necessarily openly downloadable: public sample 150.
- Data includes question, answer, source filing/evidence. License requires direct verification; third-party references indicate noncommercial terms, so prefer self-authored invoices for the submission unless terms explicitly permit use. Source filings may carry separate rights.

### OmniDocBench (CVPR 2025)

- [Publication](https://ieeexplore.ieee.org/document/11091844/), [benchmark](https://github.com/opendatalab/OmniDocBench).
- Method: diverse PDF page categories, detailed layout/text/formula/table annotations and evaluation; compare parsing models by structure and text recognition. Nine document sources described in paper. Repository has active 2026 leaderboard updates; exact version-specific score table not extracted. Benchmark is not equivalent to a business decision task.
- Data: page-level JSON with element categories, spatial boxes, table content and reading order. Check dataset vs evaluation-code rights and individual source rights. Use small page subsets and do not commit PDFs to public repository without permission.

### FinMRAGBench (Findings ACL 2026) and T²-RAGBench (EACL 2026)

- [FinMRAGBench paper](https://aclanthology.org/2026.findings-acl.187/), [code/data](https://github.com/sqyangit/FinMRAGBench); [T²-RAGBench](https://t2ragbench.demo.hcds.uni-hamburg.de/).
- Method: evaluate retrieval and reasoning over financial text with tables/visual structure. The second resource explicitly combines textual and tabular information. Exact sample counts, metrics and results not extracted; retrieve official tables if these become base papers.
- Gap: enforce evidence pointers and calculation verifiers; public data links do not resolve licensing, source document terms or cost. Use synthetic financial-like records as a fallback.

**Proposed usable data:** Own synthetic PDFs with known totals, GST-like tax fields and receipt quantities; no real bank or customer data.

For self-authored data, generate during authorized build window; retain schema, fixture seeds, ground truth, train/dev/test separation as applicable, attribution and consent. Public benchmark links are access leads, not evidence of downloaded assets or legal clearance. Do not use restricted media or third-party records in the public submission. Source and model versions must be pinned; if permission cannot be confirmed use only owned synthetic/consented inputs and label limitations. No model training is mandatory for P0. Published results above describe the cited study, not candidate performance. Where domain-specific paper evidence is adjacent (e.g. API tests or data engineering), do not represent it as a direct benchmark for this product.

## 4. Product flow and technical architecture

| Contract | Proposed P0 behavior |
|---|---|
| Input | invoice/PO/receipt fields, page bounding boxes, currency, quantity, tax and IDs |
| Core engine | Nova or local OCR candidate extraction, Decimal arithmetic, normalized line matching, typed verifier |
| Output | match result, variance equation, source evidence, review decision |
| AWS-native responsibility | S3 private upload; Bedrock extraction for supported documents; Lambda verifier; DynamoDB review state |
| User surface | three document panes, row diff, evidence zoom, approve/reject queue |
| First working integration | three synthetic PDFs => linked mismatch with exact arithmetic |

```mermaid
flowchart LR
 U["Small-business accounts payable teams"] --> I["three document panes, row diff, evidence zoom, approve/reject queue"]
 I --> N["Validate typed input and scope"]
 N --> E["Nova or local OCR candidate extraction, Decimal arithmetic, normalized line matching, typed verifier"]
 E --> V["Independent check / explicit unknown"]
 V --> R["match result, variance equation, source evidence, review decision"]
 R --> I
 E -.-> A["S3 private upload; Bedrock extraction for supported documents; Lambda verifier; DynamoDB review state"]
 V --> W["Versioned evidence and test report"]
```

*Diagram: conceptual logical boundaries, not a deployed architecture. AWS node describes selected candidate service responsibilities; it is not an extra mandatory hop.*

Use a small modular application (TypeScript UI or CLI where appropriate, Python typed core, uv and pnpm if used). Prefer a single SAM stack or local-first qualifying AWS tool; avoid separate databases/agents unless needed. `CaseInput` has fixture/schema version and typed domain fields; `RunResult` includes `run_id`, status (`verified`, `review_required`, `failed`), evidence references, algorithm/model version, elapsed time, and error reason. `POST /runs` validates size/schema, `GET /runs/:id` returns only owned results; expensive workflows may return a bounded async job. `POST /runs/:id/review` takes expected revision; never trust browser-supplied verification. In CLI mode use equivalent JSON I/O. Real AWS resource access must be through narrowly scoped roles. Service availability: [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html), [Bedrock regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [Strands](https://github.com/strands-agents/sdk-python), [Cedar](https://github.com/cedar-policy/cedar). Strands/Cedar code licenses are Apache-2.0 per prior review; confirm exact pinned release. Managed services subject to AWS terms; no assumption of free access.

Model is only used for bounded proposal/extraction/explanation where specified. Verify structured outputs and regional access; local/manual fallback must be honestly labelled.

**Failure handling:** invalid input returns typed validation error; timeout produces `review_required` or failed with reason, never invented success; repeated requests use an idempotency key where mutations occur; unavailable service uses explicitly labelled local mode only if genuine qualifying AWS functionality remains. Retain only permitted evidence, no raw secrets in logs. **Scope boundary:** No actual payments, GST filing or autonomous financial decisions.

## 5. User experience

Core workbench: three document panes, row diff, evidence zoom, approve/reject queue. Start with a concise landing/demo entry, one clear primary action, and a realistic test fixture. Show input validation and running status; present evidence beside result, unknowns and actionable next steps; allow review/export where meaningful. Include keyboard navigation, responsive layout, empty/error/retry states, reduced motion, and a visible label for synthetic versus external data. No decorative controls; every control must be wired or omitted. Target one polished end-to-end workflow, not multiple disconnected dashboards.

## 6. Evaluation and falsification

50 document triplets with 150+ lines; compare direct LLM and extraction-only; exact line match, discrepancy recall/precision, unsafe auto-pass rate, review time.

Pre-register the fixture split before tuning. Separate clean, adverse and ambiguous cases. Report denominator, paired comparisons, per-class failure modes, median/P95 latency when applicable, and actual resource usage; use confidence intervals only where meaningful for small samples. Compare identical input with baseline and proposed method; include the strongest feasible existing approach, not only a deliberately weak baseline. Independently assert domain invariants outside the model. Target outcome: measurable improvement on primary metric without degrading hard constraints. No results exist yet. **Stop/falsifier:** Reject if standard OCR + three-way rules equals proposed verification on hard cases.

## 7. Four-day MVP, team and dependencies

| Priority | Scope |
|---|---|
| P0 | three synthetic PDFs => linked mismatch with exact arithmetic; then complete match result, variance equation, source evidence, review decision; actual qualifying AWS path, independent validation, evidence and failure UI, baseline test |
| P1 | Better handling of difficult inputs; compare a second baseline or add a narrowly scoped UX improvement only after P0 tests pass |
| Deferred | General-domain integration, production-scale multi-tenancy, custom model training, elaborate infrastructure and unrestricted automation |

Estimated core effort **28–42 combined person-hours**. Two members planning assumption: 84 focused hours combined, reserve 24 for integration, tests, evaluation, demo and submission; 18 hours contingency at upper core estimate. No individual assignments until team composition confirmed. Contributor A owns core algorithm, data and independent verifier; contributor B owns real UI/API, AWS path and deployment; cross-review each other's tests and commit truthful contributions. First 4–6 elapsed hours: one actual end-to-end slice. Day 17 finish P0 integration; day 18 core edge cases; day 19 held-out evaluation and UX; day 20 freeze, audit and record, target submission 20:00 IST. Stop optional work if early slice fails; if core cannot finish by Dec 19 morning, narrow scope or reject. Authorised project code only Dec 17 08:00 IST onward. No prebuilt implementation or project-specific training.

## 8. Cost and resource envelope

- Common planning workload: 2,000 Lambda invocations × 2s × 1 GB = 4,000 GB-s. Illustrative first-tier x86 price $0.0000166667/GB-s + $0.20/million requests = approximately $0.07 before free tier; region/architecture rates vary. Local-only execution incurs no Lambda charge. [Lambda pricing](https://aws.amazon.com/lambda/pricing/).
- Bounded text model envelope: 300 calls × 3,000 input and 800 output tokens = 0.9M in / 0.24M out. At an illustrative $1/M input and $3/M output, text inference is $1.62; not a quote for Nova or any specific selected model. Check current [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) and region/model access. Multimodal token accounting, retries and tools are separate.
- Limit initial media to 30 short files (≤60 s or ≤3 pages each), private storage, no transcoding farm. Calculate actual vision/ASR/media charges using selected model, measured units and [S3 pricing](https://aws.amazon.com/s3/pricing/); these charges are not included in the text-only example. Reject cloud media path if account access or cap is unavailable.
- Proposed total four-day allowance: **$8–$20** before credits, not a forecast or hard spending cap. Includes rough reserve for storage, API, logs, retries and selected inference. Use request caps, limited concurrency, log retention, no NAT/idle GPU, alerts and teardown. No paid provisioning authorised.

**Main dependency:** Three-way match is established enterprise functionality; evidence workflow not new globally.

## 9. Mandatory feasibility gates

| Gate | Status / evidence required |
|---|---|
| G1 competition eligibility | Conditional: individual verification, registration, team membership and exact deadline recheck |
| G2 originality | Conditional: fresh build, disclosure, Stage 05 competitor review; no reuse |
| G3 meaningful AWS | Conditional: actual S3 private upload; Bedrock extraction for supported documents; Lambda verifier; DynamoDB review state working path |
| G4 problem relevance | Plausible target user; independent user evidence pending |
| G5 lawful data | Conditional: owned fixture fallback; external licence/access gate |
| G6 model access | Conditional for any selected hosted/local model; deterministic fallback where applicable |
| G7 hardware | Conditional: bounded CPU/local inference or managed access; measure on actual device |
| G8 cost | Conditional: no unapproved paid use, caps/credits/prices verified |
| G9 four-day feasibility | Planning estimate fits 60 core hours; execution untested |
| G10 demonstration | Defined real user path; record only actual outputs |
| G11 evaluation | Proposed labelled fixture and baselines; no measured results yet |
| G12 safety/security | Conditional: No actual payments, GST filing or autonomous financial decisions. |

**Decision:** CONDITIONAL — planning eligible, not cleared for build. Team-owned fixtures remove the main external data dependency; actual service/model access and evidence gates remain open. Hard gate failure is not compensable by scores. Candidate cannot be treated as ready to implement until gates are cleared.

## 10. Judging and engineering assessment

| Official criterion | Internal score /10 | Rationale |
|---|---:|---|
| J1 Idea/impact | 9 | Specific user: Small-business accounts payable teams. Impact is plausible, not measured; Need measurable performance on ambiguous cases vs strong commercial-style rules baseline. |
| J2 Built on AWS | 8 | Actual role: S3 private upload; Bedrock extraction for supported documents; Lambda verifier; DynamoDB review state. Account/region compatibility must be demonstrated, not merely configured. |
| J3 Design/usability | 9 | UX: three document panes, row diff, evidence zoom, approve/reject queue. This is a proposed design, not a tested interface. |
| J4 Execution | 9 | Core effort 28–42 person-hours; main risk: Three-way match is established enterprise functionality; evidence workflow not new globally. The vertical slice and fallback determine execution score. |
| J5 Demo | 9 | Demo: Show plausible but wrong model extraction, source crop, corrected amount and deterministic mismatch, real Bedrock trace. A controlled demo must not be represented as field evidence. |

Weighted total 88.0/100. Primary risk likelihood 3/5 × impact 3/5 = 9/25. Risk-adjusted illustrative total 83.5/100; excluded if held. Confidence low to moderate; all scores are human-style analyst estimates, not official or calibrated outcomes. A one-point criterion change can reorder close candidates.

| Engineering dimension (separate) | /10 |
|---|---:|
| Algorithmic/system depth | 8 |
| Architecture/integration | 9 |
| Independent evaluation | 9 |
| Security/reliability | 8 |
| Individual technical ownership | 9 |

Engineering composite 86/100 (equal weights); no effect on official score. Evidence to demonstrate: independently tested Nova or local OCR candidate extraction, Decimal arithmetic, normalized line matching, typed verifier, repeatable fixtures, typed interfaces, role-specific contribution, AWS logs or actual local tool run, security boundaries and documented tradeoffs. Not an Amazon recruitment rubric.

## 11. Three-minute demo and competitive risks

| Time | Actual planned evidence |
|---|---|
| 0–20s | Specific user problem and original workflow |
| 20–90s | Show plausible but wrong model extraction, source crop, corrected amount and deterministic mismatch, real Bedrock trace. |
| 90–125s | Actual service/tool invocation and why AWS is essential |
| 125–155s | Measured held-out baseline comparison and limitations |
| 155–170s | Result export/decision and concise closing |

**Win hypothesis:** Evidence-linked three-way reconciliation with typed amounts, explicit abstention and independently recalculated mismatch witness. delivers a specific visible outcome with a credible comparator and working integration. **Loss hypothesis:** Three-way match is established enterprise functionality; evidence workflow not new globally; Need measurable performance on ambiguous cases vs strong commercial-style rules baseline. Any claim that the technology is globally unique, universally accurate, or production-ready would be unsupported. **Fallback:** Reject if standard OCR + three-way rules equals proposed verification on hard cases.

## Deep technical specification — source-linked reconciliation

**Existing solution boundary.** [SAP Concur](https://help.sap.com/docs/concur-invoice/concur-invoice-standard-edition-administration-guides/configure-three-way-matching) already configures three-way matches and exceptions; [SAP Ariba reconciliation](https://learning.sap.com/courses/invoice-reconciliation/explaining-the-invoice-reconciliation-process) supports reference-document matching. Rossum and ABBYY are direct discovery leads, not fully feature-audited. The proposed contribution is not invention of reconciliation. It is an experiment on uncertain multimodal extraction and independent field-level evidence checks, scoped to small-team reviewers who lack reliable structured inputs. FinanceBench and OmniDocBench are adjacent research; they do not evaluate this exact workflow.

| Source | Item | Qty | Unit amount | Evidence |
|---|---|---:|---:|---|
| PO-17 | PUMP-FILTER | 10 | ₹100 | page 1, row 2 |
| GRN-17 | PUMP-FILTER | 8 | — | page 1, row 1 |
| INV-17 | PUMP-FILTER | 12 | ₹100 | page 1, row 2 |

For a simplified untaxed case with no authorized tolerance: invoice subtotal ₹1,200, receipt-backed amount ₹800, discrepancy ₹400; ordered vs invoiced difference 2 units and received vs invoiced difference 4. These are illustrative input arithmetic, not experimental results. No payment is executed. Unknown/missing receipt means `REVIEW_REQUIRED`, not zero receipt by default. Duplicate SKU lines require explicit matching IDs; don't silently aggregate across currency or tax basis.

**Contracts.** `DocumentRef(id, sha256, type, version, pages)`, `ExtractedField(name, value, unit, page, bbox, source_text, extractor, status)`, `LineRef(doc_id, line_id, sku, qty, amount_minor, currency)`, `MatchResult(status, differences[], evidence[], reviewer_version)`. `POST /cases` creates isolated case; `POST /cases/{id}/extract` processes three documents; `POST /cases/{id}/verify` invokes independent arithmetic; `PATCH /cases/{id}/fields` requires expected revision and human confirmation. Store decimal amounts as minor units or Decimal strings; normalize units and currency before comparison. Validate crop coordinates and source text by OCR/embedded PDF text where available. A valid bounding box alone does not establish factual correctness. Never trust source IDs from model unchecked. Evidence association can be wrong even if numbers add up.

```mermaid
flowchart LR
 I[Invoice] --> E[Bounded extraction]
 P[Purchase order] --> E
 G[Goods receipt] --> E
 E --> F[Typed fields and source crops]
 F --> M[Line matching]
 M --> V[Decimal verifier]
 V -->|Mismatch or unknown| R[Reviewer]
 V -->|All checks pass| A[Verified preview]
 R --> F
 A --> H[Audit artifact only]
```

**Experiment.** Generate 50 triplets across layout families, split by layout and defect type. Include 10 exact matches, partial receipt, swapped item IDs, OCR digit substitution, currency mismatch, missing receipt, and duplicate document cases. Compare direct model, OCR+standard reconciliation rules, and evidence-aware workflow using identical files. Measure false auto-pass rate separately, exact field evidence agreement, discrepancy recall/precision, latency and review time on a small volunteer pilot (if consent obtained). Proposed P0: zero false passes on deliberately seeded hard mismatches, >=90% discrepancy recall with manual review status reported separately, no currency mixing. Zero observed errors does not imply universal accuracy. If plain OCR+rules equals performance, drop the novelty claim. A reviewer may correct a field only from visible source or explicit confirmed record. Bedrock output may not authorize payment.

**Delivery allocation.** Core target 36 person-hours: 8 parsing/extraction, 8 matching and verifier, 10 tri-document UI, 6 fixture/eval, 4 deployment. First slice is three simple PDFs to one real mismatch; use PDF text extraction fallback plus Bedrock where access exists. No ERP connector, real tax compliance, payment, multi-currency conversion or arbitrary invoice layout in P0. Value: reduced review time on low-quality inputs (hypothesis, not measured). **Why could lose:** established enterprise product; only defensible if specific difficult extraction/evidence behavior is measurably better than a strong baseline.
