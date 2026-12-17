# IntentLedger — stale-state audit

**Code Blooded | Winter Hacks 2026 | Stage 05–06 | 8 Dec 2026 | v2 planning review**

**Prior candidate ID:** 08 · Previous score 86.0/100 (rank 3) · Unchanged v1 re-score 75.0 · Proposed v2 79.5 (rank 8 of 10) · Risk-adjusted 71.5

All scores provisional, not measured. Neither v1 nor v2 selected. Sources are public evidence inspected for capabilities; negative claims require trials or direct confirmation.

## 1. Problem and falsified claim

Agent platform engineers need proof that approval is valid when a business mutation executes. The original idea bound exact tool arguments, principal, state revision, expiry and nonce. This is valuable security engineering but not novel merely because applied to agents. The boundary must prevent double execution and stale approvals even during races.

| Source | Existing capability | Implication |
|---|---|---|
| [Microsoft Agent Governance Toolkit ADR 0030](https://microsoft.github.io/agent-governance-toolkit/adr/0030-action-bound-approval-protocol/) | Durable action digest, policy/approval versions, expiry, authenticated identity, replay prevention, atomic consumption requirement | Directly specifies most original contribution; ADR is design evidence, not proof of deployed completeness |
| [AgentCore policy core concepts](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy-core-concepts.html) and [authorization flow](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy-authorization-flow.html) | Cedar request-level rules and session/temporal rules | Do not claim AWS policy cannot consider action history |
| [AWS Policy + Lambda interceptors](https://aws.amazon.com/blogs/machine-learning/secure-ai-agents-with-policy-and-lambda-interceptors-in-amazon-bedrock-agentcore-gateway/) | Runtime data checks at gateway boundary | State lookup already documented |
| [DynamoDB transactions](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html) | Atomic conditional writes, client-token idempotency | Ordinary transaction boundary is baseline |
| [AgentDojo](https://github.com/ethz-spylab/agentdojo), [tau-bench](https://github.com/sierra-research/tau-bench) | Tool safety and state-based evaluation | Need concurrent state-specific tests, not only prompt injection |

## 2. Revised variant: stale-state regression audit, not a new gateway

Propose a test harness for comparing approved operation adapters under changes in business state, policy state and concurrent duplicate execution. It creates a synthetic witness explaining precisely why approval no longer applies. Narrower value: audit adapters and test the transaction boundary, not reimplement a governance suite. This is not established novel; an existing governance toolkit plus race tests can solve much of it.

Example: mock order A revision 7, approved ₹500; after approval another synthetic worker marks order as closed (revision 8). Gateway permission still allows refund by role, but exact precondition fails. A second scenario sends two identical approved requests concurrently. At most one mock mutation; duplicate may return stored outcome only when operation identity and arguments match. On ambiguous commit, read authoritative ledger before retry; do not issue another mutation. No real order data or financial service.

```mermaid
flowchart TD
 A[Strands typed proposal] --> B[Authenticated mock approval]
 B --> C[Cedar policy check]
 C --> D[State and receipt preconditions]
 D --> E[DynamoDB conditional transaction]
 E --> F[Mock ledger and audit record]
 G[Controlled concurrent test harness] --> D
 F --> H[Independent invariant and evidence]
```

P0 request digest binds schema version, operation, principal, resource, exact integer amount, state revision, policy revision, expiry and receipt ID; canonical JSON with explicit normalization and fixed encoding. Approval created by authenticated reviewer (not model); store opaque single-use ID server-side; signature optional, not novelty. DynamoDB transaction Update order with condition rev=7 and allowed state, Update distinct receipt condition unused/not expired/revision, Put distinct audit item uniqueness. Do not ConditionCheck and Update the same item: [AWS constraints](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Constraints.html). DynamoDB transaction token window is 10 minutes, not lifetime dedupe; store durable receipt and enforce expiry at application boundary. Same-region scope only; no exactly-once claims for external APIs. Cedar local CLI or managed gateway if verified; actual DynamoDB sandbox required if cloud path selected. Do not rely on TTL deletion as immediate authorization check. No cross-region transactions or arbitrary tool execution. Safe fixture-only tests.

## 3. Research and evaluation

AgentDojo (NeurIPS 2024) uses 97 tasks and 629 adversarial test cases; outcome correctness and security both evaluated. It is not a race-condition benchmark. [PrivacyLens](https://salt-nlp.github.io/PrivacyLens/) offers contextual disclosure cases, adjacent rather than direct. Microsoft ADR provides test requirements, not published performance metrics. No hosted real tools. Own 48 scenarios over stale state, expired receipt, argument change, changed policy, two racing requests, network timeout after commit and benign retry; 12 held-out interleavings. Compare role-only gate, scoped receipt, strong Cedar+transaction+durable idempotency baseline, and adapter audit. Strong baseline may achieve identical security; then only additional diagnosability is testable. Metrics zero invalid mock mutations, legitimate success, duplicate effects, stale approvals rejected, witness correctness and review time. No guarantee beyond finite scenario suite. For concurrency use controlled barriers and repeat interleavings; don't rely on sleeps. If strong baseline already provides same evidence, do not retain product. Do not mistake adding deterministic checks to a weak LLM for novelty.

P0: single mock refund flow, receipt revision and atomic transaction, 2 workers in sandbox, evidence dashboard. P1: additional adapter type. Deferred general MCP gateway, key management infrastructure, cross-service compensation. UX: approval card displays exact operation, state and expiry; receipt invalidation and audit timeline accessible; explain denial without secrets. Demo 0–25s approved operation, 25–90s state change/duplicate tests, 90–125s actual AWS transaction evidence, 125–155s strong baseline comparison, 155–170s limitations. AWS use is meaningful because state conditions and durable receipt consumed together, but no service-count advantage.

**Verdict:** original rejected as novelty. Revised audit held in reserve pending strong-baseline differentiation; high overlap, low research confidence. Could become a useful integration product but not strongest competition bet.

## Revised score and execution envelope

| Criterion | v1 re-score | v2 score | v2 rationale |
|---|---:|---:|---|
| J1 idea/impact | 6 | 8 | Original approval protocol established; adapter audit narrower |
| J2 AWS | 8 | 9 | Cedar + actual DynamoDB conditional transaction |
| J3 design/usability | 8 | 8 | Approval and race evidence workflow clear |
| J4 execution | 8 | 7 | Strong baseline may already match; concurrency risk |
| J5 demo | 8 | 8 | Synthetic duplicate/stale case compelling but technical |

Core estimate **34–48 person-hours**, four-day allowance **$3–14** before credits; estimated primary residual risk 4×4=16/25. Separate engineering rubric (depth, architecture, independent evaluation, security, ownership) = [8, 9, 9, 9, 8]; 86/100. Not official Amazon criteria. All effort and cost numbers are planning assumptions.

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
