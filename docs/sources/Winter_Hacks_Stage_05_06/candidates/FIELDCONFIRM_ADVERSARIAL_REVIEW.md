# FieldConfirm — targeted repair

**Code Blooded | Winter Hacks 2026 | Stage 05–06 | 8 Dec 2026 | v2 planning review**

**Prior candidate ID:** 20 · Previous score 83.0/100 (rank 8) · Unchanged v1 re-score 73.0 · Proposed v2 80.5 (rank 4 of 10) · Risk-adjusted 74.5

All scores provisional, not measured. Neither v1 nor v2 selected. Sources are public evidence inspected for capabilities; negative claims require trials or direct confirmation.

## 1. Reopened challenger

Tamil/English maintenance workers record voice notes; office staff enter job number, quantity and completion status. A wrong identifier can attach notes to another job. Prior product suggested timestamp-linked corrections and clarification. Voice forms and slot mapping are established; the contribution must be review efficiency for a specific noisy domain, not generic speech-to-form. [AI4Bharat IndicSUPERB](https://github.com/AI4Bharat/indicSUPERB) covers six speech tasks across twelve languages; its Kathbath corpus has 1,684 hours. [Vistaar](https://github.com/AI4Bharat/vistaar) compares ASR across datasets with WER; not a domain slot benchmark. [IndicVoices HF](https://huggingface.co/datasets/ai4bharat/IndicVoices) CC BY 4.0 but actual files gated by consent to access conditions. [IndicConformer publisher](https://ai4bharat.iitm.ac.in/areas/model/ASR/IndicConformer/) page returned limited detail, so exact model license/runtime remains gate. Commercial voice form assistants and ASR systems already provide transcription and correction; direct product trials not performed. [AWS Transcribe docs](https://docs.aws.amazon.com/transcribe/latest/dg/what-is.html) is a resource lead; do not assume code-switch accuracy or timestamps/confidence for every mode.

## 2. Revised targeted repair

A technician says in Tamil/English “pump twelve, filter two, pending”. ASR alternatives could be 12/20; the job registry has both. Ask one precise question, play the relevant audio segment when alignment supported, require explicit confirmation before saving typed record. If registry uniquely matches, still distinguish evidence from inference. No hallucinated audio alignment or confidence.

```mermaid
flowchart LR
 A[Consented push-to-talk] --> B[ASR and timestamps]
 B --> C[Typed slot candidates]
 C --> D[Registry and consistency verifier]
 D --> E[Targeted clarification]
 E --> F[Confirmed record]
 F --> G[DynamoDB revision]
```

Use local Indic ASR or Transcribe if Tamil/English mode verified; actual Bedrock typed extraction, S3 private audio, DynamoDB record. Candidate generation from observed alternatives or manual correction; if timestamps unavailable play entire clip with explicit warning. Prioritize missing/ambiguous critical fields, never auto-submit unknown. Local fallback text entry clearly labelled, not counted as ASR success. Delete audio after agreed retention. Own 50 consented/synthetic short recordings during event with speaker split and controlled noise; 15 held-out, field ground truth human checked. Baselines full manual correction, single ASR+slot extraction, ASR confidence threshold, registry-only and targeted clarification. Primary critical-slot exact match at matched questions; secondary WER, number of prompts and task completion. Target zero wrong committed critical IDs on held-out cases and fewer questions than all-field review; reject if actual ASR cannot handle target speakers or same accuracy/work as confidence threshold. No field deployment claim. P0 one form, two languages, one registry, clarification and export. P1 second dialect only if P0 works. UX big microphone, transcript with accessible editable fields, review/confirmation, status. Demo 0–20s noisy note; 20–90s actual transcription and correction; 90–135s AWS record; 135–170s held-out benchmark. Risk: data collection and accuracy, not inherently novel. Retain as alternate if target-language proof is available.

## Revised score and execution envelope

| Criterion | v1 re-score | v2 score | v2 rationale |
|---|---:|---:|---|
| J1 idea/impact | 7 | 8 | Concrete language/critical-field issue, user evidence pending |
| J2 AWS | 7 | 8 | ASR + Bedrock typed workflow if real access |
| J3 design/usability | 8 | 9 | Voice and targeted review easy to understand |
| J4 execution | 7 | 7 | Speaker/noise accuracy and recordings unresolved |
| J5 demo | 8 | 9 | Actual correction and export strong if recognition works |

Core estimate **30–44 person-hours**, four-day allowance **$4–18** before credits; estimated primary residual risk 3×4=12/25. Separate engineering rubric (depth, architecture, independent evaluation, security, ownership) = [8, 8, 8, 8, 8]; 80/100. Not official Amazon criteria. All effort and cost numbers are planning assumptions.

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
