# DisclosureDiff — typed release proof

**Code Blooded | Winter Hacks 2026 | Stage 05–06 | 8 Dec 2026 | v2 planning review**

**Prior candidate ID:** 09 · Previous score 82.5/100 (rank 10) · Unchanged v1 re-score 72.5 · Proposed v2 75.0 (rank 10 of 10) · Risk-adjusted 67.0

All scores provisional, not measured. Neither v1 nor v2 selected. Sources are public evidence inspected for capabilities; negative claims require trials or direct confirmation.

## 1. Reopened challenger and direct prior art

Enterprise user wants to send only information necessary for a specific recipient and purpose. Previous product proposed recipient-purpose-specific projection and utility check. [PrivacyLens](https://salt-nlp.github.io/PrivacyLens/) models context-specific privacy norms; [Privacy in Action, EMNLP 2025](https://www.microsoft.com/en-us/research/publication/privacy-in-action-towards-realistic-privacy-mitigation-and-evaluation-for-llm-powered-agents/) describes PrivacyChecker and dynamic PrivacyLens-Live, reporting leakage reductions from 36.08% to 7.30% on DeepSeek-R1 and 33.06% to 8.32% on GPT-4o in its experimental settings. [AgentCIScope, Oct 2026](https://arxiv.org/abs/2610.19158) evaluates executed multi-step contextual integrity; [ToolPrivacyBench, June 2026](https://arxiv.org/abs/2606.28061) describes 2,150 purpose-bound cases; [PrivacyFlow, Oct 2026](https://arxiv.org/abs/2610.40714) traces provenance, purpose and inference consequences with a 5,873-task benchmark. These are direct challenges to context-aware disclosure novelty. Preprint claims not independently reproduced. [Cedar](https://github.com/cedar-policy/cedar) provides deterministic authorization; ordinary field-level access rules and data minimization are baseline.

## 2. Revised typed release proof

A mock IT vendor needs device alias and error code, not address or user note. A policy allows those two fields and a maintenance summary derived from an allowed enum only. An agent proposes release; projection code removes all other fields before model sees release payload, then independent typed checker verifies field allow-set and utility schema. Show blocked field names only if authorized; never values. No real email sending or enterprise data.

```mermaid
flowchart LR
 A[Synthetic case and purpose] --> B[Deterministic recipient allow-set]
 B --> C[Typed projection]
 C --> D[Optional LLM explanation over allowed fields]
 D --> E[Independent release checker]
 E --> F[Reviewable mock export]
```

Use Cedar for recipient/action/attribute rules; deterministic allow-list projection is authoritative, no arbitrary free-text derived from private input. Strands optional for proposal; S3 only synthetic approved outputs, Bedrock only sanitized fields. Use synthetic benchmark with 40 cases and 12 held-out, including purpose change and derived attribute. Compare PII redaction, PrivacyChecker-style prompt, strong deterministic allow-list, and typed release proof; metrics unauthorized fields/derived facts, utility schema pass, unknown rate and review effort. If allow-list achieves identical result, drop; do not claim general contextual integrity, indirect inference resistance or anonymization. Public datasets benchmark semantics and licenses must be verified; no actual download. P0 one purpose registry, two mock recipients, controlled export, audit; P1 allowed derived enums. UX side-by-side field map with withheld category and human review. Demo 0–20s proposed oversharing, 20–95s mock export/deny, 95–135s AWS policy check, 135–170s metrics. **Verdict:** deprioritize; advanced privacy methods already close to proposed scope; only narrow typed implementation value remains, high overlap with IntentLedger. Prior research/project originality check also required if selected.

## Revised score and execution envelope

| Criterion | v1 re-score | v2 score | v2 rationale |
|---|---:|---:|---|
| J1 idea/impact | 6 | 7 | Contextual integrity directly researched; typed niche narrow |
| J2 AWS | 8 | 8 | Cedar and isolated permitted model input |
| J3 design/usability | 8 | 8 | Field projection UI straightforward |
| J4 execution | 7 | 7 | Strong allow-list may match; derived leaks difficult |
| J5 demo | 8 | 8 | Visible blocked field evidence |

Core estimate **32–46 person-hours**, four-day allowance **$3–14** before credits; estimated primary residual risk 4×4=16/25. Separate engineering rubric (depth, architecture, independent evaluation, security, ownership) = [8, 8, 9, 8, 8]; 82/100. Not official Amazon criteria. All effort and cost numbers are planning assumptions.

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
