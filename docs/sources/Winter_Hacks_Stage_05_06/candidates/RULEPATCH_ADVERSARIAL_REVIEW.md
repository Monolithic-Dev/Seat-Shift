# RulePatch — boundary witnesses

**Code Blooded | Winter Hacks 2026 | Stage 05–06 | 8 Dec 2026 | v2 planning review**

**Prior candidate ID:** 11 · Previous score 84.0/100 (rank 4) · Unchanged v1 re-score 77.5 · Proposed v2 80.0 (rank 5 of 10) · Risk-adjusted 75.5

All scores provisional, not measured. Neither v1 nor v2 selected. Sources are public evidence inspected for capabilities; negative claims require trials or direct confirmation.

## 1. Problem and direct challenge

Policy owners revise eligibility, reimbursement or service rules. They want impact before deployment. Original proposal: extract versioned rules, replay historical cases, show clause evidence. Existing platforms do this already.

| Comparator | Evidence and overlap |
|---|---|
| [LexQ impact simulation](https://lexq.io/en/patterns/test-rule-changes-with-impact-simulation) | Dry-run historical inputs and quantify changed outcomes |
| [Pega Decision Management Portal](https://docs.pega.com/bundle/platform/page/platform/decision-management/decision-management-portal.html) | Sandbox rule revisions, decision funnel simulation and effectiveness monitoring |
| [KLA replay](https://kla.digital/blog/deterministic-replay-ai-agent-decisions) | Replays draft policies on recorded decisions; accounts for missing input |
| [Cedar Analysis AWS blog](https://aws.amazon.com/blogs/opensource/introducing-cedar-analysis-open-source-tools-for-verifying-authorization-policies/) | Formal comparison of permissions and logical problems |
| [AWS IAM Access Analyzer](https://docs.aws.amazon.com/IAM/latest/UserGuide/access-analyzer-checks-validating-policies.html) | Logic-based access change checks |

Cedar applies to authorization, not arbitrary reimbursement arithmetic; do not claim equivalence. But counterexamples, symbolic policy comparison and rule simulation are established. Product capability docs do not establish that competitors lack our proposed approach.

## 2. Revised variant: boundary witnesses beyond historical records

Problem left by historical-only analysis: no past claim lies just above a new threshold, so replay shows no impact despite a change in decision logic. For small human-reviewed numeric/Boolean business rule DSL, generate concrete counterexamples around decision boundaries and show missing case coverage. Example: old policy reimbursement cap ₹1,000, new ₹800; historical claims all ≤₹700. Historical comparison shows zero changes. A generated, clearly labelled scenario of ₹801 exposes a ₹1 change; ₹1,000 exposes ₹200. Missing eligibility remains UNKNOWN, not ineligible. No real benefits decisions.

```mermaid
flowchart TD
 A[Old/new policy text] --> B[Bedrock candidate rules and clause offsets]
 B --> C[Human review and typed DSL]
 C --> D[Versioned rules]
 D --> E[Historical replay]
 D --> F[Bounded boundary witness generator]
 E --> G[Independent decision diff]
 F --> G
 G --> H[Evidence report and test export]
```

Use integer amounts, Boolean flags, enumerated category and explicit unknown. Supported grammar comparisons, conjunction/disjunction, min/cap, and priority; no eval, no untrusted code. Bind clause offset to source text/hash; human approves representation before use. Represent rule states ACCEPT, REJECT, UNKNOWN and output amount. Enumerate finite domain endpoints and threshold ±1 plus categories, or use SMT for a bounded expression set. For P0 use finite enumeration, state explicitly not proof over all unbounded domains; use an exhaustive small finite oracle for benchmark. Witness minimization can choose closest to known valid case by Manhattan distance; never generate fake historical data. Report rules whose input fields absent. If constraints conflict, stop. Snapshot rule versions and case dataset; changes invalidate reports. AWS Bedrock proposes structured rules, S3 stores sources, Lambda executes bounded comparisons, DynamoDB holds reviewed versions. If model unavailable, typed rule editor plus real AWS analysis; no claim of extraction success. Local Cedar optional only for authorization variant, not general arithmetic.

## 3. Research, data and evaluation

Prior art includes [Cedar analysis](https://aws.amazon.com/blogs/opensource/introducing-cedar-analysis-open-source-tools-for-verifying-authorization-policies/) and existing decision simulation. [WhyUnsat SAT 2026](https://drops.dagstuhl.de/storage/00lipics/lipics-vol377-sat2026/html/LIPIcs.SAT.2026.39/LIPIcs.SAT.2026.39.html) is adjacent evidence for human-readable constraint explanations, not a business policy benchmark. No direct published accuracy or dataset is claimed from vendor pages. Use 20 authored policy pairs with distinct templates, 10–40 historical cases per pair, and a finite ground-truth truth table. Include changed threshold, exception priority, missing field, unchanged semantics despite wording, overlapping clauses. Split by rule-pair family; compare historical-only, manual boundary test suite, exhaustive finite-domain diff, and proposed targeted witness generation. Measure changed-pair recall, false changes, number of solver cases, unknown handling, witness correctness; extraction separately scored against human-verified DSL. Target: ≥90% detection on held-out changed pairs with no false witness, fewer cases than exhaustive on a larger finite set. A manually generated boundary suite is a strong baseline; if it matches efficiency and usability reject. No claim of globally complete policy verification.

P0: one reimbursement-like domain, two versions, historical replay and finite witness generator, evidence-linked review UI. P1: priority conflicts. Deferred generic regulatory compliance, legal decisions, multi-language policy OCR. UX: two-source diff, separate historical versus synthetic tabs, clause evidence, export test fixtures. Demo 0–20s zero historical changes, 20–85s generated counterexample, 85–120s reviewed correction and AWS, 120–155s held-out results, 155–170s limitation. No real case auto-adjudication.

**Verdict:** retain as backup if boundary-case workflow is differentiated in target niche; original rejected. Main blocker: existing decision simulation and symbolic analysis may already cover proposed value; verify with product trial or docs before approval.

## Revised score and execution envelope

| Criterion | v1 re-score | v2 score | v2 rationale |
|---|---:|---:|---|
| J1 idea/impact | 7 | 8 | Business-rule change coverage, direct simulation overlap |
| J2 AWS | 8 | 8 | Bedrock extraction and reproducible Lambda analysis |
| J3 design/usability | 8 | 8 | Versioned source/witness report |
| J4 execution | 8 | 8 | Bounded DSL and owned cases, no external access |
| J5 demo | 8 | 8 | Historical zero versus synthetic changed case clear |

Core estimate **28–42 person-hours**, four-day allowance **$4–15** before credits; estimated primary residual risk 3×3=9/25. Separate engineering rubric (depth, architecture, independent evaluation, security, ownership) = [8, 8, 9, 8, 8]; 82/100. Not official Amazon criteria. All effort and cost numbers are planning assumptions.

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
