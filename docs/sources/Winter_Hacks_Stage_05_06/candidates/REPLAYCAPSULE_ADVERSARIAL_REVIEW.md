# ReplayCapsule — verified export

**Code Blooded | Winter Hacks 2026 | Stage 05–06 | 8 Dec 2026 | v2 planning review**

**Prior candidate ID:** 06 · Previous score 83.5/100 (rank 7) · Unchanged v1 re-score 75.0 · Proposed v2 83.5 (rank 2 of 10) · Risk-adjusted 77.5

All scores provisional, not measured. Neither v1 nor v2 selected. Sources are public evidence inspected for capabilities; negative claims require trials or direct confirmation.

## 1. User and problem

Backend developers need to share a failing request without exposing original customer or secret data. Naive masking can change the failure; copying production traces is not acceptable. Original claim: replace IDs consistently, preserve relations, minimize and replay. Each of these elements has established prior art. We narrow to a controlled, independently validated export workflow with explicit failure equivalence and privacy checks; never test on real private data.

| Prior art | Established capability | Consequence |
|---|---|---|
| [Speedscale replay](https://docs.speedscale.com/concepts/replay/) / [parameterization](https://speedscale.com/features/kubernetes-traffic-replay/) | Recorded traffic, mocked dependencies, sanitization, dynamic ID substitution | Consistent replacement and replay not new |
| [Keploy security](https://keploy.io/docs/traffic-replay/security/) | Obfuscation during capture; sanitizing existing tests | Local redaction not new |
| [Zeller delta debugging](https://www.st.cs.uni-saarland.de/dd/) / [2025 retrospective](https://cispa.de/en/research/publications/84689-simplifying-and-isolating-failure-inducing-input-a-retrospective-on-delta-debugging) | Simplify failure-inducing inputs using test oracle | Minimization itself established |
| [US11709764](https://patents.google.com/patent/US11709764) | Anonymised log-derived software test cases | Direct patent prior-art warning; no freedom-to-operate conclusion |
| [EP2653984](https://patents.google.com/patent/EP2653984) | Export anonymisation to support bug analysis | Broad privacy-aware bug reporting has prior art |
| [US10339038B1](https://patents.google.com/patent/US10339038B1/en) | Pattern-driven test data obscuring personal information | Pattern-preserving synthesis is established |
| [AWS First Commit ReplayGuard report](https://builder.aws.com/content/3JaGth221CS1nTh1CbbjKd8gt4b/the-retry-fix-that-rejected-the-next-order-a-lambda-and-sqs-failure-lab) | Real AWS failure/repair evidence on SQS/Lambda | Generic AWS replay/failure lab is already in this competition ecosystem |

## 2. Research foundation and residual problem

[Anonymizing Test Data in Android: Does It Hurt? (AST 2024)](https://arxiv.org/abs/2402.07460) studies five privacy-preserving transformations on 19 bugs across 17 Android apps; anonymization can affect reproducibility. Transfer to serverless JSON requests is a hypothesis, not established from that study. [DDMIN-LOC, Jan 2026](https://arxiv.org/abs/2601.04689) combines minimization and spectrum-based localization, further evidence that shrink+diagnose is prior art. [Original ddmin](https://st.cispa.saarland/papers/tse2002/?lang=en) gives 1-minimality under its oracle assumptions; do not claim global minimum. Speedscale and Keploy feature descriptions not trialled. Patent search sampled relevant terms, not legal analysis.

## 3. Revised product: two-axis export gate

A controlled local adapter produces a new synthetic input only if both a declared failure predicate and an independent fixture-secret check pass. Export includes a manifest of environment/handler version, predicate ID, transformation classes, replay outcomes and validation scope; no raw values or reversible mapping leaves local environment. Strong claim: for a defined JSON schema and deterministic owned handler, a bounded relation-preserving search plus shrink yields a smaller export that reproduces the specific failure, with no known planted secrets. This is a workflow/research hypothesis, not anonymity guarantee, invention of masking or invention of delta debugging.

Example: fake request contains account alias U-9, invoice owner U-9, quantity 1001, dummy contact and note. Bug triggers only if IDs match and qty exceeds 1000; independently masking IDs breaks relation. Synthetic alias A and A, qty 1001 preserves predicate; unnecessary note/contact deleted. Second bug depends on literal value flagged sensitive; no allowable synthetic equivalent found, so refuse export, not leak the value. Independent oracle checks stable error code + relevant state effect, not any 500 error. The exported case is executed by same pinned handler version in isolated environment. Original synthetic case may be viewed locally only.

```mermaid
flowchart TD
 A[Local synthetic failing request] --> B[Schema and sensitivity labels]
 B --> C[Relation-preserving candidate generator]
 C --> D[Local replay oracle]
 D --> E[Bounded structured reducer]
 E --> F[Independent secret and schema checks]
 F -->|Fail/unknown| G[No export]
 F -->|Pass| H[Signed or hashed scoped manifest]
 H --> I[Private S3 synthetic capsule]
 I --> J[SAM/Lambda clean replay]
 J --> K[Independent verified evidence]
```

Method: group equality classes by declared field relations; generate fresh typed values preserving equality/inequality, length or range classes only where necessary. Validate schema and required fields; run deterministic oracle with tri-state MATCH/DIFFERENT/UNKNOWN and cap 100 attempts/time. Greedy or hierarchical deletion across optional fields; use ddmin-style tests where appropriate, record 1-minimal only if every permitted single deletion checked and oracle deterministic. Independent scanner checks planted secret tokens, encoded canaries within declared encoding subset, sensitive field policy and artifact serialization; never hash raw secrets as public evidence or store reverse mapping. This scanner does not prove privacy, non-linkability or resistance to inference. Block UNKNOWN, nondeterminism or timeouts. Build isolated owned SAM handler; no arbitrary user code, no live capture, no network calls in local runner, no real customer data. S3 only receives verified synthetic capsule; Lambda replays in separate sandbox; CloudWatch only aggregate status and fixture IDs. IAM restrict prefix writes and reads. Actual AWS clean replay demonstrates portability, not production debugging. AWS SAM local is meaningful qualifying tool fallback after rule check.

## 4. Evaluation plan

Create 48 owned deterministic failures across 6 families: equality, inequality, numeric threshold, required shape, two-field relation, deliberate unreproducible secret dependency; separate 12 held-out compositions and a benign set. Ground truth stable predicate recorded before transforms. Compare redaction, consistent substitution, consistent substitution+ordinary ddmin, and relation-aware guarded reduction. Use same oracle and budget; add strong Speedscale/Keploy-like feature baseline, label as such if cannot run actual product. Measure preserved predicate rate among all original cases, safe-export coverage, planted-secret match rate (per artifact and field), reduction in bytes/fields, replay count/latency, false equivalence on alternate errors, clean-host reproducibility. Include refusals in denominator; no gaming by exporting none. Targets: no planted secret in exported held-out artifacts, ≥90% preservation on declared synthesizable cases, all non-synthesizable cases withheld, median field reduction ≥25%, better preservation/coverage than consistent+ddmin at same budget or materially fewer oracle runs. Results only during build. If consistent+ddmin matches all outcomes, reject as innovation; if test harness is unstable, stop.

P0: two fixture handlers, local generator/reducer, secret gate, one export and actual SAM/Lambda replay, evidence page. P1: additional predicate family and manifest comparison. Deferred live traffic capture, Kubernetes, universal PII detection, real production integration. UX: local input versus synthetic output with relation links, typed reason for withheld export, replay status, field reduction and manifest view. Demo 0–20s failure with fake private fields, 20–75s naive mask loses bug; 75–115s verified minimal capsule and deliberate refusal; 115–150s AWS fresh replay/metrics; 150–170s scope. Main cost is engineering rather than cloud usage. No formal privacy proof.

**Verdict:** retain as technically strong challenger, higher risk than SeatShift. Specific falsifiable privacy–utility trade-off and official Bug Time Machine alignment help, but prior art is serious. No claim of patentability or unique mechanism. Needs strongest comparator rather than weak masking only.

## Revised score and execution envelope

| Criterion | v1 re-score | v2 score | v2 rationale |
|---|---:|---:|---|
| J1 idea/impact | 7 | 9 | Specific privacy–reproduction trade-off; direct official fit |
| J2 AWS | 8 | 9 | SAM clean replay and verified-only S3 upload core |
| J3 design/usability | 8 | 8 | Developer evidence workflow requires explanation |
| J4 execution | 7 | 7 | Oracle equivalence and search budget high risk |
| J5 demo | 8 | 9 | Naive mask fails versus verified capsule is tangible |

Core estimate **38–52 person-hours**, four-day allowance **$4–15** before credits; estimated primary residual risk 3×4=12/25. Separate engineering rubric (depth, architecture, independent evaluation, security, ownership) = [9, 9, 9, 9, 8]; 88/100. Not official Amazon criteria. All effort and cost numbers are planning assumptions.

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
