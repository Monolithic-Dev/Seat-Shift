# Top ten, detailed top five and top three recommendations

These are preliminary research priorities, not final idea selection. The full standalone specifications are linked. All actual metrics are unmeasured, examples illustrative. No AWS resources provisioned.

## Top 10 overall

| Rank | Candidate | Score | What is built | Key risk |
|---:|---|---:|---|---|
| 1 | [FlowWitness](ideas/07_FLOWWITNESS.md) | 88.5 | Counterfactual regression witness: align tool traces, locate earliest contract violation, replay bounded frozen tool responses and export a regression assertion. | Existing eval products and AgentRx overlap; counterfactual replay may not generalize |
| 2 | [InvoiceProof](ideas/10_INVOICEPROOF.md) | 88.0 | Evidence-linked three-way reconciliation with typed amounts, explicit abstention and independently recalculated mismatch witness. | Three-way match is established enterprise functionality; evidence workflow not new globally |
| 3 | [IntentLedger](ideas/08_INTENTLEDGER.md) | 86.0 | State-bound intent receipt and execution witness for one mock business workflow; policy plus argument and expiry binding. | AgentCore already authorizes tool params; approval frameworks exist |
| 4 | [RulePatch](ideas/11_RULEPATCH.md) | 84.0 | Versioned typed rule diff and impacted-case replay with evidence, not document chat. | Rule extraction ambiguity; existing policy engines and comparison tools |
| 5 | [SeatShift](ideas/02_SEATSHIFT.md) | 83.5 | Explainable seating repair with minimum-disruption re-optimisation and approved constraint relaxations. | Solver runtime and mature competitors; narrow to stability and conflict evidence |
| 6 | [ShiftRepair](ideas/23_SHIFTREPAIR.md) | 83.5 | Verified minimum-disruption repair with explicit fairness and hard-rule explanation, not automatic clinical staffing. | Workforce schedulers mature; real rules complex |
| 7 | [ReplayCapsule](ideas/06_REPLAYCAPSULE.md) | 83.5 | Minimize a synthetic reproduction while independently replaying a declared failure predicate; preserve typed relations, not original values. | Strong replay prior art; reduction may remove behavior and is not privacy proof |
| 8 | [FieldConfirm](ideas/20_FIELDCONFIRM.md) | 83.0 | Critical-slot confidence and targeted clarification, with timestamp-linked edits and typed submission. | Code-switch quality and timestamp support |
| 9 | [ScriptCheck](ideas/21_SCRIPTCHECK.md) | 83.0 | Critical-field reconciliation across two extraction strategies with bounding-box review and explicit disagreement. | Tamil OCR engine availability and layout variability |
| 10 | [DisclosureDiff](ideas/09_DISCLOSUREDIFF.md) | 82.5 | Recipient-purpose-specific projection with utility check and explicit blocked facts, rather than prompt-based privacy. | Purpose norms require explicit policy; free text risks leakage |

## Detailed top five

### 1. [FlowWitness](ideas/07_FLOWWITNESS.md) — 88.5/100

**Problem:** A prompt or model update can keep final text plausible while silently changing tool calls and database state. **User:** AI application engineers reviewing agent releases.

**Example:** New agent says refund approved but updates wrong order; compare traces, locate wrong resource ID, replay frozen response and verify final mock ledger.

**Existing landscape:** LangSmith; Braintrust; AgentRx; tau-bench. Need prove intervention and state assertions add value over existing trajectory evaluators.

**Technical path:** sequence alignment, invariant checker, bounded single-step intervention and state replay; Strands produces actual traces; LLM explanation optional; AWS: Strands is core harness; S3 versioned redacted traces; Lambda/API Gateway runs comparison; optional Bedrock agent.

**Evidence:** 40 held-out clean/regression pairs; compare final-only, raw trace diff and invariant-only; localization top-1, false alerts, state correctness, replay coverage. **First slice:** two real Strands runs => state mismatch + witness. **Core effort:** 30–44h, allowance $6–18.

**Adversarial condition:** Reject if raw diff or existing evaluator matches localization and actionable assertion rate.

## Deep technical specification — counterfactual trace regression

**Research question.** Does an intervention-backed witness improve localization and actionable regression tests beyond trace diff and step-level constraints? AgentRx already generates constraints and localizes failures; LangSmith already displays trajectories and offers evaluation. Neither source establishes absence of counterfactual replay in those products. Compare their actual available features before claiming a product gap. Microsoft Research's March 2026 blog reports improvements of +23.6% localization and +22.9% attribution over prompting baselines in its earlier setup; the February preprint describes 115 failed trajectories whereas the EMNLP version reports 170. Pin the paper and dataset version, and do not use the older numbers as results of the newer version without checking. [Microsoft research blog](https://www.microsoft.com/en-us/research/blog/systematic-debugging-for-ai-agents-introducing-the-agentrx-framework/), [EMNLP paper](https://aclanthology.org/2026.findings-emnlp.598/), [HF data](https://huggingface.co/datasets/microsoft/AgentRx).

**Target workflow.** A release engineer selects agent versions A and B against the same mock order database and fixed seed. Capture only tool envelopes and user-visible outcomes, not hidden model reasoning. Both outputs may say “success”; state predicates distinguish correct and wrong behavior. An aligned sequence can insert, delete, or modify a tool event. The witness includes the earliest observed violated invariant, affected state key, replay result and limits of causal inference. It is not a proof that a real model would behave identically after a patch.

| Event | Version A | Version B |
|---|---|---|
| User intent | Refund order A, 500 | Same |
| Lookup | A | A |
| Mutation in sandbox | A, 500 | B, 500 |
| Final reply | Success | Success |
| State predicate | A changed, B unchanged | False |

**Interfaces (planning).** `TraceEvent(run_id, seq, tool_id, args, result, before_hash, after_hash, timestamp)`; `Invariant(id, predicate_id, resource_selector)`; `Witness(event_index, invariant_id, evidence_refs, replay_status, assertion_spec)`. `POST /runs` executes whitelisted scenario+version; `POST /compare` accepts two owned run IDs; `POST /witnesses/{id}/replay` accepts one approved intervention. Export structured assertion data; do not execute LLM-generated code. Limit trace length to 30 steps and interventions to three. Use Levenshtein alignment on `(tool_id, action)` with normalized argument diff; compute O(nm) in a small trace. State transitions are explicit pure mock functions; replay restores the initial snapshot, swaps a specified event or response, re-evaluates downstream preconditions. An incompatible replay is `NOT_REPLAYABLE`, not success. Candidate tool response substitutions are selected from fixture values, not fabricated external records.

```mermaid
sequenceDiagram
 participant U as Release engineer
 participant A as Strands agent A/B
 participant M as Mock tool adapter
 participant V as Invariant engine
 participant R as Replay worker
 U->>A: Same scenario, two versions
 A->>M: Typed tool call
 M-->>A: Fixture response and state hash
 M->>V: Tool event + state delta
 V-->>U: Earliest observed violation
 U->>R: Select one bounded intervention
 R->>V: Replay from initial snapshot
 V-->>U: Verified or non-replayable witness
```

**Experiment.** Generate 40 paired scenarios during the authorized window, with a locked split by failure family (wrong resource, stale state, skipped validation, duplicate mutation). Include at least 10 benign trace variations. Compare final text grading, alignment-only, invariant-only and full intervention; add AgentRx if runnable on the same trace schema, otherwise label comparison missing. Proposed targets: top-1 localization ≥80% on labelled synthetic regressions; ≤10% false alerts on benign variations; export a reproducible assertion for ≥70% of replayable cases; zero actual external side effects. Measure repeatability across three model runs on a small subset and report non-replayable denominator. If both agents happen to behave correctly, select another predeclared scenario, not edit a result. A scripted regression version is permitted as a labelled controlled test, not represented as organically discovered model failure.

**Delivery allocation.** Core 38 person-hours target: 8 trace harness, 10 alignment/replay, 9 UI, 7 fixture generation/evaluation, 4 cloud adapter. Separate shared 24-hour reserve. Stop after one mock domain and one invariant family if first slice takes >6 elapsed hours. Potential adoption: agent release CI checks; future extensions to other harnesses only after event. **Why could lose:** judges may see an existing evaluation feature, insufficient real agent behavior, or a contrived test. A strong raw-diff baseline and honest replay limitation are essential.


### 2. [InvoiceProof](ideas/10_INVOICEPROOF.md) — 88.0/100

**Problem:** Matching invoices, purchase orders and goods receipts manually is slow; AI extraction can silently misread figures or link wrong lines. **User:** Small-business accounts payable teams.

**Example:** Invoice claims 12 units at 100; PO has 10 and receipt 8; highlight source cells, compute variance and block approval until reviewed.

**Existing landscape:** Rossum; ABBYY Vantage; invoice automation platforms; FinanceBench. Need measurable performance on ambiguous cases vs strong commercial-style rules baseline.

**Technical path:** Nova or local OCR candidate extraction, Decimal arithmetic, normalized line matching, typed verifier; AWS: S3 private upload; Bedrock extraction for supported documents; Lambda verifier; DynamoDB review state.

**Evidence:** 50 document triplets with 150+ lines; compare direct LLM and extraction-only; exact line match, discrepancy recall/precision, unsafe auto-pass rate, review time. **First slice:** three synthetic PDFs => linked mismatch with exact arithmetic. **Core effort:** 28–42h, allowance $8–20.

**Adversarial condition:** Reject if standard OCR + three-way rules equals proposed verification on hard cases.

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


### 3. [IntentLedger](ideas/08_INTENTLEDGER.md) — 86.0/100

**Problem:** A tool call can be individually allowed but exceed the exact user-approved workflow or reuse stale approval. **User:** Teams exposing internal tools to agents.

**Example:** User approves refund on order A up to 500; proposed order B or expired receipt denied while exact authorised request succeeds.

**Existing landscape:** AgentCore Policy; Cedar; AgentDojo; tau-bench. State-version binding and end-state audit must beat ordinary scoped approval; no global novelty claim.

**Technical path:** canonical serialization and signed receipt, Cedar allowlist, atomic nonce consumption, mock state transition validation; AWS: Cedar policy is core; Lambda validates receipt; DynamoDB conditional writes; Strands agent optional.

**Evidence:** 50 clean and invalid mock requests; RBAC and Cedar-only baseline; unauthorized mutation rate, clean task completion, false denies, replay refusal. **First slice:** approve mock order A => block B and allow A exactly once. **Core effort:** 28–42h, allowance $3–14.

**Adversarial condition:** Reject if gateway policy + ordinary idempotency already fully solves targeted use case.

## Deep technical specification — state-bound intent receipts

**Prior art.** [AgentCore Policy](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy.html?sc_channel=ps) already intercepts gateway calls and evaluates Cedar, including tool parameter conditions. [AWS tool authorization guidance](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentsec02-bp01.html) explicitly recommends identity-aware argument constraints. Scoped approval, nonces, idempotency and state preconditions are also established engineering patterns. The hypothesis is a measurable end-to-end workflow combining them, not a new authorization algorithm.

A mock order A has `revision=7` and approved amount 500. Approval binds principal, order, allowed action, normalized amount, expected revision, expiry and nonce. If revision changes to 8 before execution, deny and request renewed approval; if the exact request executes once, the same nonce must not mutate again. Hash alone is not authentication: server signs canonical receipt using a server-only key and verifies authenticated principal. Store consumed receipt and state mutation in the same DynamoDB transaction; return stored result on idempotent retry, not another mutation.

| Request | Expected outcome |
|---|---|
| A, 500, rev 7, valid receipt | Permit once |
| B, 500, rev 7 | Deny resource mismatch |
| A, 501 | Deny amount mismatch |
| A, 500, rev 8 | Deny stale approval |
| Expired or consumed receipt | Deny or return prior result on same idempotency key |

**Contracts.** `IntentReceipt(receipt_id, principal, action, resource_id, args_hash, state_version, expires_at, nonce, signature)`; `PolicyDecision(effect, reason_code, policy_version)`; `ExecutionRecord(receipt_id, decision, before_version, after_version, result_hash)`. `POST /proposals` creates typed mock proposal; `/approvals` user-only; `/execute` only allowed exact arguments. Use a deterministic mock tool adapter with no real payments; Cedar validates resource/role, application validates receipt, transaction enforces state version. Require consistent canonicalization; fail closed for malformed or unavailable policy service. Browser cannot mint receipts.

```mermaid
sequenceDiagram
 participant A as Strands agent
 participant U as User
 participant G as Receipt service
 participant P as Cedar policy
 participant D as Mock DynamoDB state
 A->>U: Exact proposal
 U->>G: Approve proposal
 G-->>A: Signed scoped receipt
 A->>P: Requested tool plus resource
 P-->>G: Policy decision
 G->>G: Verify signature, args, expiry
 G->>D: Atomic version and nonce check
 D-->>G: Changed once or rejected
 G-->>U: Decision evidence
```

**Evaluation.** 50 paired legitimate/invalid requests; include concurrent duplicate calls, expired approvals and stale-state changes. Baselines RBAC-only, Cedar-only with resource/argument checks, and ordinary scoped approval+idempotency (strong comparator). Measure unauthorized state changes, legitimate completion, false denials, median latency; do not treat refusal of all tasks as success. Target zero unauthorized mutations in controlled suite and all valid deterministic requests succeed; repeat concurrency tests. If stronger conventional baseline equals full solution, do not claim security improvement. The product may still be useful as integrated developer tooling, but reduce novelty score. **Delivery allocation:** 34 hours core (8 mock tools, 8 authorization and receipt, 6 concurrency, 8 UI, 4 deploy). No real finance, identity system integration or generic tool marketplace. **Why could lose:** native AgentCore controls and standard transaction patterns already solve substantial parts of the problem.


### 4. [RulePatch](ideas/11_RULEPATCH.md) — 84.0/100

**Problem:** A policy revision changes which existing cases qualify but ordinary Q&A does not show affected decisions. **User:** Compliance operations and policy owners.

**Example:** Policy changes reimbursement cap from 1000 to 800; replay 40 cases and show exactly which decisions change and why.

**Existing landscape:** Document comparison tools; rules engines; RAGTruth. Impact replay must add value over manually authored rules; do not claim universal policy parsing.

**Technical path:** LLM suggests rule changes; human confirms typed rule, deterministic evaluator and replay; AWS: Bedrock extracts candidates; S3 versioned policy; Lambda evaluates; DynamoDB versions.

**Evidence:** 40 cases and 10 changes; text diff and direct RAG baseline; affected-case precision/recall and evidence correctness. **First slice:** one changed threshold => replay ten cases. **Core effort:** 26–40h, allowance $5–15.

**Adversarial condition:** If no trustworthy rule extraction, retain explicit authoring; compare manual baseline.

## Deep technical specification — versioned rule impact

**Prior art.** Document comparison and decision engines already support versioning and simulation. [DecisionRules policy-change example](https://test.decisionrules.io/en/articles/one-threshold-two-portfolios-reading-a-policy-change-in-statistics/) is a direct overlapping workflow. RAGTruth and OmniDocBench support evaluating source extraction, not the business-rule impact layer. Novelty is conditional on whether source-linked, reviewer-confirmed extraction plus impact explanations demonstrably reduce manual verification compared with hand-authored rules and ordinary rule simulation.

Use one non-sensitive synthetic travel reimbursement policy, not actual law. Version 1: eligible staff reimbursement cap ₹1,000. Version 2: cap ₹800 effective 1 January. For an eligible ₹900 claim after effective date, approval amount changes from ₹900 to ₹800; for ₹700, unchanged; for missing staff eligibility, unknown. Preserve historical decisions as records; do not retroactively alter them.

| Clause evidence | Rule AST | Impact |
|---|---|---|
| v1 p1 §2 | cap=1000 | Old result |
| v2 p1 §2 | cap=800 | New result |
| eligibility missing | unknown | Requires review |

**Contracts.** `PolicyVersion(id, effective_at, digest, source_refs)`, `Rule(id, predicate_ast, source_span, reviewer_id, approved_version)`, `CaseFacts(id, effective_date, fields)`, `Impact(case_id, old_result, new_result, changed_rule_ids, evidence)`. `POST /versions`, `/draft-rules`, `/approve`, `/compare` with explicit version pair and case snapshot. Only whitelist numeric comparisons, equality, conjunction and three-valued logic; no model-generated executable Python. The user must approve clause parsing before simulation. Preserve source hashes and record case revision. For conflicting clauses, mark unknown until reviewed. Re-evaluate changed rules and dependent cases; don't rely on LLM to enumerate affected case IDs.

```mermaid
flowchart LR
 A[Old policy] --> P[Typed draft rules]
 B[New policy] --> P
 P --> H[Human approval and source check]
 H --> E[Deterministic evaluator]
 C[Fixed case snapshot] --> E
 E --> D[Old versus new decisions]
 D --> W[Clause-linked impact witness]
```

**Experiment.** 10 rule changes and 40 cases, including unchanged and missing facts. Compare raw text diff, direct RAG impact summary, manual rule simulator (strong baseline) and proposed workflow. Metrics: affected-case precision/recall, rule extraction accuracy, missing-source claims, review time, and historical-record preservation. Target exact replay for approved AST on all synthetic fixtures; measure extraction separately rather than crediting human correction as model accuracy. If manual rule simulator equals proposed workflow and no review-time benefit, lower score. **Delivery allocation:** 32 hours core (6 parsing, 8 evaluator/versioning, 8 UI, 6 tests, 4 AWS). P0 one policy family, no legal advice, no enterprise system changes. **Why could lose:** generic rule change simulation is mature, and extracting rules from prose is difficult; scope and evidence must be very clear.


### 5. [SeatShift](ideas/02_SEATSHIFT.md) — 83.5/100

**Problem:** Last-minute guest changes and incompatible constraints invalidate manually planned seating. **User:** Wedding planners and event coordinators.

**Example:** A wheelchair-accessible seat is needed and two families must be apart; identify incompatible rules and offer two lawful repairs, moving three rather than many guests if solver finds that.

**Existing landscape:** PerfectTablePlan; OR-Tools CP-SAT. Generic seating already exists; counterfactual explanation is established; compare stability workflow.

**Technical path:** CP-SAT assumptions, shrink conflict set, weighted Hamming-distance objective, optional Strands parser with confirmation; AWS: Lambda container runs bounded CP-SAT; S3 exports plans; Strands converts text to typed suggestions only.

**Evidence:** 30 instances at 50–200 guests; compare greedy and CP-SAT without stability objective; zero hard violations; target fewer moves on feasible repairs, report timeouts. **First slice:** 20 guests and a conflict => solver witness + accepted plan. **Core effort:** 28–42h, allowance $3–12.

**Adversarial condition:** Reject if stable CP-SAT baseline already offers same workflow or no measurable gain.

## Deep technical specification — seating repair with conflict witnesses

**Prior art.** PerfectTablePlan supports preference scoring, automatic allocation and locked guests; locking is a serious baseline, not absent functionality. CP-SAT supports assumptions for explaining infeasibility. The 2025 counterfactual explanation paper studies producer/consumer problems and interactive relaxation; transfer to wedding-specific constraints is an application hypothesis, not a novel solver. The goal is a minimum-change repair and honest explanation of which constraints conflict, tested against weighted CP-SAT and lock-then-unlock heuristics.

Let binary x[g,t] indicate guest g assigned to table t. Require sum_t x[g,t]=1, sum_g x[g,t] <= capacity[t]. For incompatible pair a,b require x[a,t]+x[b,t] <=1. Accessible guest must be assigned only to an accessible seat/table. Fixed assignments and accessibility are protected hard constraints. Among feasible arrangements minimize `alpha * moved_guests + sum(soft_penalty[r] * violation[r])`; define alpha and penalties transparently. If conflicting user rules create infeasibility, use assumption literals to obtain a sufficient conflict set and greedily shrink by repeated solves within a strict timeout. A sufficient core is not necessarily minimum; say so. Only explicitly relaxable preference rules may be proposed for relaxation. Return `FEASIBLE`, `OPTIMAL`, `INFEASIBLE`, or `UNKNOWN` from solver status; timeout does not establish infeasibility.

Illustrative case: table A has six seats and only accessible slot; guest G needs it, but a manually locked assignment consumes all seats. Show two options: with owner approval unlock one non-protected preference and move guest H, or add an accessible table if capacity allows. The exact number of moved guests is measured on the actual plan. Never relax accessibility.

**Contracts.** `Guest(id, groups, accessibility_requirement, fixed_assignment)`, `Table(id, capacity, accessible_capacity)`, `Rule(id, kind, endpoints, hard, weight, relaxable)`, `Plan(version, assignment, score, status)`, `RepairResult(conflict_ids, alternatives, moved_guest_ids, proof_summary)`. `POST /plans/solve`, `/repair`, `/relaxation-preview`; `PATCH /plans/{id}` applies explicit user-approved change with expected revision. CP-SAT native worker container (verify packaging and timeout); Strands text parser optional and never directly modifies constraints. Manual rule editor remains fully functional.

```mermaid
flowchart TD
 A[Existing seating plan] --> S[CP-SAT repair]
 B[New guest or rule] --> S
 S -->|Feasible| V[Independent constraint validator]
 S -->|Infeasible| C[Sufficient conflict core]
 C --> R[Approved preference relaxation]
 R --> S
 V --> D[Before and after plan with move count]
 S -->|Unknown| U[Timeout with no false feasibility claim]
```

**Experiment.** 30–60 cases, 50–200 guests, include easy feasible, contradictory and near-capacity instances. Compare greedy, CP-SAT from scratch, locked-seat heuristic and stability-weighted CP-SAT; report hard violations, moved guests among jointly feasible scenarios, weighted soft penalty, runtime and timeout count. Proposed targets: zero accepted hard violations, median churn reduction >=25% vs from-scratch on repair subset at comparable soft penalty; solve 100-guest cases within a target 5–10 seconds on measured hardware. Do not promise optimality. **Delivery allocation:** 34 hours core (10 solver+validator, 8 conflict/repair, 10 canvas+forms, 4 tests, 2 deploy). No complex floor-plan geometry, guest invitations, vendor CRM, or physical wedding logistics in P0. **Why could lose:** seating is a familiar problem; AWS integration must be the real solver execution/export, and the demonstration must show measurable conflict repair rather than pretty drag-and-drop alone.


## Top three for Stage 05, not final selection

1. **FlowWitness** — highest default score and strong engineering depth. Require direct comparison with AgentRx, LangSmith trajectory evaluators, Braintrust, and replay/counterfactual evaluation products. Its unique value must be demonstrated via state-backed intervention witness, not trace display. Research risk is substantial.
2. **InvoiceProof** — leads risk-adjusted and visual/usability-heavy scenarios. Strong intuitive workflow and self-authored fixtures; three-way matching already common in enterprise products. Narrow to source-level ambiguity and verification, compare OCR+rules; do not claim novelty of matching.
3. **IntentLedger** — strongest AWS-native security research candidate alongside FlowWitness. Use real Cedar policy and a synthetic atomic state transition. Existing AgentCore authorization is the baseline, not a missing feature; compare state-bound receipts with ordinary scoped approval and idempotency. If no gain, replace with a challenger.

**Challengers:** RulePatch (strong execution and business workflow, existing rule simulation overlap); SeatShift / ShiftRepair (equal default/risk score; lower model risk and clear visual demo); ReplayCapsule (high engineering potential, stronger prior art and implementation risk). Keep all in Stage 05 if time allows. No final selection.

## Category recommendations (conditional)
| Category | Candidate | Rationale |
|---|---|---|
| Developer tool | FlowWitness | Trace + state regression workflow |
| Enterprise | InvoiceProof | Understandable exception-review workflow |
| Applied AI | InvoiceProof | Grounded extraction with arithmetic check |
| Research-oriented | FlowWitness | Falsifiable localization/replay study |
| AWS-native | IntentLedger | Actual Cedar and transaction path, strong policy fit |
| India-specific | SeatShift | Indian wedding workflow; synthetic data reduces dependency; FieldConfirm and ScriptCheck are speech/OCR alternatives |
| Demo-oriented | InvoiceProof | Direct before-and-after evidence, risk-adjusted leader |
| Risk-adjusted | InvoiceProof | Highest 83.5 under stated penalty, not an empirical probability |
| Deterministic | SeatShift / ShiftRepair | Equal score and risk; no mandatory LLM |
| Privacy | DisclosureDiff / ReplayCapsule | Lower-risk typed projection vs deeper replay hypothesis |

## Approval gate
Choose candidates to investigate, not a build decision. Recommended next stage is adversarial competitive intelligence on the top 3, RulePatch, SeatShift and ReplayCapsule/ShiftRepair as alternatives. Re-rank after actual novelty checks, access/licensing and effort review. The 0.5-point top gap is not meaningful on its own.
