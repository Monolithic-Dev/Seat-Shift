# ScriptCheck — critical-field review

**Code Blooded | Winter Hacks 2026 | Stage 05–06 | 8 Dec 2026 | v2 planning review**

**Prior candidate ID:** 21 · Previous score 83.0/100 (rank 9) · Unchanged v1 re-score 73.0 · Proposed v2 79.5 (rank 6 of 10) · Risk-adjusted 73.5

All scores provisional, not measured. Neither v1 nor v2 selected. Sources are public evidence inspected for capabilities; negative claims require trials or direct confirmation.

## 1. Reopened challenger and competition

Campus admin reviews bilingual forms with names, dates and identifiers. Prior proposal uses two extraction methods and highlights disagreement. [Patram-Bench (ICDAR 2026)](https://patrambench.github.io/) describes 52,607 documents across 23 languages, 52 tasks; OCR, layout, KIE and document QA already evaluated extensively. [Sarvam Indic OCR Bench](https://huggingface.co/datasets/sarvamai/indic-ocr-bench) describes 6,909 curated text blocks; [Sarvam Vision 2.1](https://www.sarvam.ai/blogs/sarvam-vision-2-1) reports vendor benchmark comparisons, not our measurements. [Conformal KIE 2026](https://link.springer.com/article/10.1007/s10032-026-00572-y) establishes uncertainty-aware selective review. Thus comparing two OCR models and highlighting errors is not algorithmic novelty. Exact model weight terms/endpoint and dataset reuse not verified; do not use real IDs or student forms.

## 2. Revised risk-aware critical-field review

Example: a fake Tamil/English registration form has date 12/03, readers return 12/08 and 12/03; registry has two plausible cases. Highlight crop if reader returns coordinates; ask reviewer confirm one field. Do not infer identity from registry alone. If readers agree on wrong value, format constraints may catch some errors but not all; include agreement-error cases in evaluation.

```mermaid
flowchart LR
 A[Owned bilingual form] --> B[Two OCR readers or OCR plus VLM]
 B --> C[Aligned field candidates]
 C --> D[Independent format and cross-field checks]
 D --> E[Decision-critical review]
 E --> F[Confirmed export]
```

Use local Indic OCR only after actual model license and runtime verified, Bedrock multimodal model if suitable language confirmed, S3 private files and Lambda typed validation. Textract language support must be checked; no assume Tamil. Ground coordinates in reader geometry, never fabricate. P0 one Tamil/English template with date and identifier; two readers optional only if real independent path. Fallback manual review and one actual model, no false comparison. Own 60 forms rendered during event, 20 held-out across distinct templates/noise, synthetic records and Unicode normalized strings, human gold. Compare single reader, two-reader disagreement, confidence threshold and critical-field rules at matched review budget. Metrics exact critical-field accuracy, unsupported export rate, review count, CER separately; target zero unsupported exports and ≥20% reduced review vs all uncertain fields, reject if no advantage. Benchmark page sources not downloaded, licenses unconfirmed. UX crop zoom, keyboard focus, text alternative, no automatic approval. Demo 0–20s mismatch, 20–90s actual extraction/review, 90–135s AWS evidence, 135–170s results. **Verdict:** reserve; valuable niche but overlaps InvoiceProof methodology and direct Indic OCR progress. No claim of outperforming commercial OCR.

## Revised score and execution envelope

| Criterion | v1 re-score | v2 score | v2 rationale |
|---|---:|---:|---|
| J1 idea/impact | 7 | 8 | Critical-field problem, strong OCR prior art |
| J2 AWS | 7 | 7 | One actual model plus Lambda evidence processing |
| J3 design/usability | 8 | 9 | Crop review and accessible form UI |
| J4 execution | 7 | 8 | Model language and data rights uncertain but bounded |
| J5 demo | 8 | 8 | Before/after crop and export clear |

Core estimate **30–44 person-hours**, four-day allowance **$5–20** before credits; estimated primary residual risk 3×4=12/25. Separate engineering rubric (depth, architecture, independent evaluation, security, ownership) = [8, 8, 8, 8, 8]; 80/100. Not official Amazon criteria. All effort and cost numbers are planning assumptions.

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
