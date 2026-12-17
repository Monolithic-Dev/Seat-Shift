# InvoiceProof — decision ambiguity

**Code Blooded | Winter Hacks 2026 | Stage 05–06 | 8 Dec 2026 | v2 planning review**

**Prior candidate ID:** 10 · Previous score 88.0/100 (rank 2) · Unchanged v1 re-score 79.0 · Proposed v2 83.0 (rank 3 of 10) · Risk-adjusted 77.0

All scores provisional, not measured. Neither v1 nor v2 selected. Sources are public evidence inspected for capabilities; negative claims require trials or direct confirmation.

## 1. Problem, user and prior claim

Small accounts-payable teams review invoices, purchase orders (PO) and goods receipts (GRN). A low-confidence quantity or ambiguous line match can change how much payment is supported. The previous design was document extraction, source highlights, reconciliation and abstention. This is important but ordinary AP automation already addresses these tasks. Focus now on reducing review work while preserving decision safety; no real payment or accounting advice.

## 2. Direct prior art

| Source | What it already does | Consequence |
|---|---|---|
| [SAP Concur three-way rules](https://help.sap.com/docs/concur-invoice/concur-invoice-professional-edition-tools-guides/exceptions-and-three-way-matching-rules?locale=en-US&state=PRODUCTION&version=2026_05) | Receipt-based validation and quantity exceptions | Basic mismatch example is commodity |
| [SAP life-to-date matching](https://help.sap.com/docs/concur-invoice/concur-invoice-professional-edition-tools-guides/match-rules-and-match-status) | Accumulates invoices sharing PO; configurable checks | Multiple deliveries alone not new |
| [Rossum automation](https://rossum.app/api/docs/openapi/internal/guides/automation/) and [line matching](https://knowledge-base.rossum.ai/docs/po-matching-with-line-items-extension) | Field confidence, validation review, matching to PO | Confidence review and source correction are established |
| [DocMatch repo](https://github.com/franklinmdev/docmatch) | Public description includes VLM extraction, deterministic checks, three-way match, review and CI benchmark | Closest direct open implementation; original proposal insufficient |
| [Textract AnalyzeExpense](https://docs.aws.amazon.com/textract/latest/dg/expensedocuments.html) | Line items, normalized fields, page geometry and confidence | Evidence boxes not novel |
| [Dual-augmentation RAG reconciliation, 2026](https://ideas.repec.org/a/gam/jjrfmx/v19y2026i6p402-d1956251.html) | Invoice product entity matching despite OCR noise and abbreviations | Fuzzy/semantic match alone not novel |

These products offer mature workflow and integrations; we have not trialled them. DocMatch repository claims are not independently verified. No assertion that competitors cannot perform decision-aware review.

## 3. Research evidence and lawful data

[DocILE (ICDAR 2023)](https://docile.rossum.ai/) / [paper](https://arxiv.org/abs/2302.05658) / [repo](https://github.com/rossumai/docile): key information localization/extraction and line-item recognition, including real and synthetic business documents. Code MIT; dataset needs its own token/conditions, not automatically reusable in a prize competition. It measures extraction, not complete invoice/PO/receipt truth. [OmniDocBench (CVPR 2025)](https://github.com/opendatalab/OmniDocBench): complex page structure, element regions and text/tables. Current repo describes an expanded 1,651-page version; pin release. [2026 split conformal KIE](https://link.springer.com/article/10.1007/s10032-026-00572-y): on WildReceipt, 98.3% marginal coverage at alpha .02 and 70% singleton sets; receipt domain and exchangeability assumptions limit transfer to complete reconciliation. [BPI 2019](https://icpmconference.org/2019/icpm-2019/contests-challenges/bpi-challenge-2019/) / [data](https://data.4tu.nl/articles/dataset/BPI_Challenge_2019/12715853) offers real purchase process events, not document images; license and event semantics require separate verification. Synthetic document bundles are mandatory fallback. Do not imply these benchmarks include paired invoice/receipt truth when they do not.

## 4. Revised product: decision-sensitive ambiguity review

Rather than ask a human to review every low-confidence field, reason over a small set of admissible extraction and matching hypotheses. Ask only questions whose resolution can change the independently computed decision. Produce a conservative interval for supported payable amount and a review queue sorted by possible decision impact. Use no invented confidence probabilities: alternative candidates come from actual OCR readings/visible crops or reviewer-entered possibilities. Missing/unbounded evidence leads to review. This is an engineering/workflow hypothesis, not new conformal theory or a globally novel reconciliation algorithm.

Illustrative example: PO SKU-X 10 × ₹100, two receipts 3 and 5, invoice quantity looks like 8 or 9; an irrelevant description field is unreadable. Paid-to-date = 0. If invoice qty 8, all supported; if 9, ₹100 unsupported. Possible supported amount is ₹800 in both; claim is ₹800 or ₹900. Review quantity before recommending status; ignore the description only when product ID is independently established. If two plausible SKU matches yield different receipt capacity, ask identity question first. No automatic approval when any feasible interpretation changes status; no automatic payment even when all agree. Taxes, discounts and currencies excluded P0.

```mermaid
flowchart TD
 A[Owned invoice and PO/GRN bundle] --> B[Private S3]
 B --> C[Textract OCR plus optional Bedrock]
 C --> D[Typed alternative field sets and crops]
 D --> E[Bounded allocation and amount verifier]
 E --> F{Same status for every admissible hypothesis?}
 F -->|No or unknown| G[Decision-sensitive review queue]
 G --> D
 F -->|Yes| H[Evidence-backed recommendation]
 H --> I[DynamoDB review revision]
```

Use integer paise and quantities; one currency, explicit SKU links, unique receipt IDs, cumulative allocation capacity. Each hypothesis is a graph with edges from invoice line to admissible receipt lines; for fixed quantities solve constrained flow or small enumeration. Verify totals and conservation independently. Bound combinations to e.g. 128; if incomplete search cannot bound status, mark UNKNOWN. Review priority: expected value not claimed without calibrated probabilities; choose largest worst-case change in status/amount or reduction in hypothesis set per review action. Source evidence includes page hash, region, extracted text, reader version and confirmed revision. Reject unsupported crop reference, duplicate document IDs, ambiguous decimal separator, excessive pages. Correction invalidates computed report; audit before/after. Model only proposes extraction, not authorises payment.

AWS: Textract for actual line evidence (AnalyzeExpense for invoices; structured synthetic PO/GRN or appropriate AnalyzeDocument for others); Nova Lite on Bedrock optional second reader if supported; S3 private upload, Lambda validator, DynamoDB versioned review. [AWS Builder Center sample](https://builder.aws.com/content/3Lo0yhaee4IQ1lbOzeUXIVkAB4X/extracting-data-from-documents-with-amazon-textract-and-amazon-bedrock) already demonstrates extraction combination; our contribution is review selection. Example pricing [AnalyzeExpense](https://aws.amazon.com/textract/pricing/?nc1=h_ls) $0.01/page in example; 150 invoice pages ≈ $1.50 before other APIs, model calls, retries and region variation. Avoid thousands of pages. If Textract access fails, use local OCR plus actual Bedrock or AWS-native processing; clearly state evidence coordinate limitations.

## 5. Evaluation, experience and delivery

Generate 60 owned bundles with clean, near-duplicate SKUs, partial deliveries, duplicate receipts, numeric ambiguity, missing evidence and benign cosmetic noise; separate template families for calibration/development/test. Plan 40 dev and 20 held-out, report small sample uncertainty. Include real rendered image crops from owned templates; hand-verified ground truth not produced by model under test. Baselines: exact match + rules, OCR threshold + review, DocMatch-style typed deterministic matching/review, all-field review oracle, decision-sensitive review without second reader. Same OCR outputs for prioritization ablation; report separate end-to-end extraction. Main metric unsupported recommendation rate at matched review budget; secondary questions per bundle, supported amount interval coverage, exact field/line recognition and latency. Targets: zero unsupported recommendations on held-out set and ≥20% fewer reviewed fields versus threshold at comparable error; reject if threshold/all-uncertain review matches safety and effort. No conformal guarantee unless sufficient exchangeable calibration and measured coverage; never assume model confidence is a calibrated probability.

P0: one-page invoice, structured PO/receipts, bounded hypothesis verifier, one prioritized review interaction, evidence export. P1: additional template, alternative extraction comparison. Deferred ERP integrations, taxes, multi-currency, payments, enterprise training. UX: left doc viewer/crops, middle matching matrix, right decision range and one actionable question; textual labels and keyboard review. Demo: 0–20s business mismatch, 20–85s actual upload and competing readings, 85–120s confirm one decisive field and recompute, 120–155s AWS evidence and frozen benchmark, 155–170s limitations.

**Verdict:** original rejected as broad innovation; retain refined ambiguity triage as high-priority challenger. Strongest risk is DocMatch/Rossum and selective-review methods already doing equivalent prioritization. If matched-budget comparison shows no improvement, drop. Do not claim invoice automation novelty or savings without data.

## Revised score and execution envelope

| Criterion | v1 re-score | v2 score | v2 rationale |
|---|---:|---:|---|
| J1 idea/impact | 7 | 8 | Mature market, narrowed review effort problem |
| J2 AWS | 8 | 8 | Textract source evidence and actual cloud processing |
| J3 design/usability | 8 | 9 | Side-by-side crops and decision-sensitive prompt |
| J4 execution | 8 | 8 | Ambiguity combinations and OCR grounding risk |
| J5 demo | 9 | 9 | Business audience sees amount change immediately |

Core estimate **34–48 person-hours**, four-day allowance **$8–22** before credits; estimated primary residual risk 3×4=12/25. Separate engineering rubric (depth, architecture, independent evaluation, security, ownership) = [8, 8, 9, 8, 8]; 82/100. Not official Amazon criteria. All effort and cost numbers are planning assumptions.

## Competition, data and implementation boundaries

This is a planning artifact dated 8 December 2026, not an implementation. [Official rulebook](https://www.wemakedevs.org/aws/winter/rules) and [overview](https://www.wemakedevs.org/aws/winter) take precedence. No project-specific repository, code, data generation, training or paid infrastructure before 17 December, 08:00 IST; no reuse of team projects. Confirm all members, verification, final deadline, AWS credit/plan and prior-work disclosures. Use only team-authored synthetic or consented inputs created during the window; no third-party assets until rights, download and version are checked. A code repository license does not automatically license its datasets, model weights or screenshots. No real customer records, financial transfers, clinical staffing or production access. Use independent practice only before the start. No results in this report are candidate measurements.

**Shared delivery:** two-member provisional plan, 84 combined focused hours, 24 reserved for integration/testing/evaluation/security/demo/submission, leaving 60 core hours. A owns algorithm, fixtures and tests; B owns UI, AWS and deployment; both review each other's work. First 4–6 elapsed hours must include one real browser-to-backend-to-AWS/local qualifying AWS tool path, one failing case and one successful case. Day 17 finish slice; day 18 finish core; day 19 run frozen evaluation and accessibility checks; day 20 freeze, audit, record real results and submit by proposed 20:00 IST. Drop P1 if slice misses 6h. If core fails by Dec 19 morning, reduce scope or reject rather than fake results. Use scoped Git branches, truthful commits, secret scans, CI, typed API, local fixtures separately labelled from cloud evidence. No claim of production readiness.

**Common cloud budget:** [Lambda pricing](https://aws.amazon.com/lambda/pricing/), [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/), [Textract pricing](https://aws.amazon.com/textract/pricing/), [DynamoDB pricing](https://aws.amazon.com/dynamodb/pricing/). Planning envelope, before credits: 2,000 calls × 2 s × 1 GB ≈ 4,000 GB-s; at illustrative first-tier x86 rate $0.0000166667/GB-s plus $0.20/million requests, about $0.0671 (excluding other services). Text model example 300 × (3,000 input + 800 output) = 0.9M/0.24M tokens; illustrative $1/$3 per M yields $1.62, not a quotation for the chosen model. Region, model, output/reasoning tokens, multimodal input and repeated runs change the bill. Set explicit request/token/job limits, 3–7 day log retention, private buckets, least privilege, resource tags, alerts, manual teardown. Alerts are not hard spending caps. No paid provisioning approved. Access, quota, licensing and costs are gates, not assumed.

## Hard-gate disposition

| Gate | Status |
|---|---|
| Eligibility and originality | Conditional; team status, fresh build and disclosure pending |
| Meaningful AWS | Proposed architecture, real execution required |
| Real relevance | Plausible target problem, user validation pending |
| Lawful data | Owned fixture fallback; external rights/download unverified |
| Model and hardware | Verify selected actual device/region; no mandatory new training |
| Cost and time | Within provisional cap; account and person-hours unconfirmed |
| Demo and evaluation | Defined before/after and strong baseline; no measured results |
| Security and safety | Synthetic bounded scope only; independent controls and tests required |
| Novelty/value | Conditional, falsifier above mandatory |

**Approval gate:** A candidate remains conditional until actual eligibility/account/data constraints and viable differentiation are verified. During the authorized window collect actual evidence before describing success.
