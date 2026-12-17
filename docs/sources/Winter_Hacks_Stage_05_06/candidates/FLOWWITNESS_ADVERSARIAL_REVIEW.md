# FlowWitness — restoration audit

**Code Blooded | Winter Hacks 2026 | Stage 05–06 | 8 Dec 2026 | v2 planning review**

**Prior candidate ID:** 07 · Previous score 88.5/100 (rank 1) · Unchanged v1 re-score 72.5 · Proposed v2 79.5 (rank 7 of 10) · Risk-adjusted 71.5

All scores provisional, not measured. Neither v1 nor v2 selected. Sources are public evidence inspected for capabilities; negative claims require trials or direct confirmation.

## 1. Problem, user and prior claim

AI release engineers need to decide whether a patch genuinely fixes an agent incident or merely changes its text. The Stage 03 claim was cross-version trace alignment, state assertions, counterfactual replay and exportable regression assertions. A support agent in an isolated simulator may issue a refund against the wrong order but report success. A reviewer must distinguish a replayed historical response from an actual new execution. This is a specific engineering problem, not a general claim that tracing is inadequate.

## 2. Adversarial competitor matrix

| Source | Established capability | Effect on original hypothesis |
|---|---|---|
| [AgentRx, Findings EMNLP 2026](https://aclanthology.org/2026.findings-emnlp.598/) / [HF](https://huggingface.co/datasets/microsoft/AgentRx) | Constraint generation, step validation, critical failure attribution | Localising failure with evidence is already researched |
| [Chronicle, REALM 2026](https://aclanthology.org/2026.realm-1.71/) / [repo](https://github.com/theagentplane/chronicle) | Record nondeterministic boundaries; selective live/replayed execution; CI regression tests | Directly defeats claim that cut-point replay and regression export are novel |
| [Causal Agent Replay, June 2026](https://arxiv.org/abs/2606.08275) / [repo](https://github.com/jaineet17/causal-agent-replay) | Structural causal modelling, step interventions and uncertainty estimates | Directly defeats claim that counterfactual execution itself is novel |
| [AgentDebugX, July 2026](https://arxiv.org/abs/2607.18754) / [docs](https://agentdebugx.com/docs) | Observability, attribution and recovery with executor capability checks | A UI plus repair loop is insufficient |
| [LangSmith](https://www.langchain.com/blog/langsmith-trajectories-tracing) | Trajectory inspection and evaluation | Trace comparison is baseline functionality |
| [tau-bench](https://github.com/sierra-research/tau-bench) | State-based outcomes in simulated domains | Correct-state scoring is not a contribution by itself |

**Strongest challenge:** Chronicle plus CAR plus state-based tests can plausibly reproduce most of our original workflow. Do not build them again with an AWS logo. Repository/docs inspected, not executed; we cannot assert absence of other features.

## 3. Paper evidence and residual gap

Chronicle reports six incidents with simulated model boundaries, 20 identical full-replay repetitions and no model calls on full replay. Cut-point tests detect faulty implementations and accept guarded/benign modifications on those cases. This is not evidence for arbitrary live stochastic tools. CAR uses interventions and estimates outcome shifts on synthetic structural causal models; interacting errors can defeat single-step localisation. AgentRx dataset/version counts differ between early and proceedings releases; pin exact revision rather than merging metrics. [Microsoft blog](https://www.microsoft.com/en-us/research/blog/systematic-debugging-for-ai-agents-introducing-the-agentrx-framework/) reports gains over prompting in its earlier evaluation. AgentDebugX reports a 28.8% strict attribution score for Qwen3.5-9B versus 21.7% for its strongest single-pass comparison, on its chosen benchmark; not comparable to our planned cases.

A more precise opening comes from [November 2026 reporting-standard preprint](https://arxiv.org/abs/2611.05650): equivalent-looking restored snapshots can fail to reproduce the original continuation. It calls for measuring restoration fidelity; therefore even the idea of a replay certificate is already proposed. Our only plausible contribution is an operational implementation/evaluation of a bounded restoration audit on Strands-compatible mock workflows. Do not claim algorithmic novelty or general causal identification.

## 4. Revised product: restoration audit

Before: agent A says refund succeeded; agent B changes target, and replaying from a stored transcript appears to fix it. A hidden random cursor or external state revision makes restored continuation different from live execution. After: the system shows a red `RESTORE_MISMATCH` certificate, prevents a causal claim, and displays exactly which deterministic state projection failed. With a valid checkpoint, run one bounded intervention and export an executable invariant test against the mock ledger. A matching hash alone does not establish full fidelity.

```mermaid
flowchart LR
 A[Strands mock workflow] --> B[Trace and checkpoint envelope]
 B --> C[Redacted private S3 evidence]
 B --> D[Restore and run unchanged suffix]
 A --> E[Observed continuation]
 D --> F{Projection agrees?}
 E --> F
 F -->|No| G[Abstain and report mismatch]
 F -->|Yes| H[Bounded intervention]
 H --> I[Independent state assertion]
 I --> J[CI artifact and workbench]
```

Define checkpoint = versioned tool state, mock database, clock, PRNG state, message history and boundary schema. Hash canonical representation; verify allowed schema, tenant and immutable fixture ID. Compare observed deterministic tool suffix and post-state projection, not just hashes. Separate `frozen`, `live` and `unsupported` boundaries. Never use frozen response after tool argument mismatch. If stochastic model cannot be restored, show repeated distributional comparison or unknown, not exact reproduction. For P0, freeze the model outputs for the deterministic harness and separately show actual Strands/Bedrock run; this is harness regression, not proof of live model causality. One intervention, bounded 20 steps, no arbitrary user code, no real refund.

AWS fit: Strands as real trace producer ([upstream repo redirected to harness SDK](https://github.com/strands-agents/harness-sdk), pin package/version rather than assume compatibility); private S3 for versioned synthetic records; SAM/Lambda for mock handler and comparison jobs; optional Bedrock ([Nova Lite card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-lite.html)) for original agent call. Check role permissions, model region, token caps. A local-only deterministic mode is labelled; AWS integration must still execute. No mandatory AgentCore or GPU.

## 5. Experimental design and feasibility

Create 36 owned cases across wrong-target, stale-state, nondeterministic-order, hidden-clock, missing snapshot and benign change families; reserve 12 cases with unseen combinations. Compare trace diff, AgentRx-style invariants, all-stub replay, Chronicle-style cut-point replay and cut-point plus restoration gate. If upstream comparator license/API cannot be verified, implement and explicitly label feature-level baseline, not a faithful reproduction. Keep interventions identical across variants. Primary metrics: false acceptance of corrupted restoration, valid restoration acceptance, regression mutant kill rate, coverage, runtime and live calls; report separate denominators and confidence intervals. Targets (not measured): no false accept in controlled corrupted held-out cases, preserve ≥90% valid checkpoints, and identify at least one missed mutant at matched budget versus cut-point baseline. If all-stub or Chronicle-style replay already detects every relevant failure, reject. If restoration requires hidden hosted model state, abstain. No claim of statistically robust generalization on 12 cases.

P0: fixed Strands mock workflow, checkpoint, two run modes, restore comparison, one invariant, export and AWS evidence. P1: second failure family visualization or multiple checkpoints. Deferred: all-agent compatibility, real causal claims, recovery in production. UX: side-by-side timeline, immutable checkpoint manifest, red/green/unknown status with textual reason, export and rerun. Demo 0–20s incident, 20–80s replay false assurance, 80–115s restoration audit and corrected branch, 115–150s AWS execution and held-out results, 150–170s limitations.

**Verdict:** original claim rejected; revised variant conditional research reserve. Main risk is difficult stochastic restoration and direct prior art. Reject if proposed reporting-standard implementation already exists with equivalent support or cannot demonstrate a materially different false-assurance case. Engineering depth remains strong but no longer the default winner.

## Revised score and execution envelope

| Criterion | v1 re-score | v2 score | v2 rationale |
|---|---:|---:|---|
| J1 idea/impact | 7 | 8 | Newer research removes broad novelty; restoration audit gap plausible |
| J2 AWS | 8 | 9 | Strands, SAM and S3 meaningful execution |
| J3 design/usability | 8 | 8 | Technical checkpoint status not intuitive to all judges |
| J4 execution | 6 | 7 | Stochastic restoration and competitors high risk |
| J5 demo | 8 | 8 | False assurance story good but technical |

Core estimate **40–54 person-hours**, four-day allowance **$6–20** before credits; estimated primary residual risk 4×4=16/25. Separate engineering rubric (depth, architecture, independent evaluation, security, ownership) = [9, 9, 9, 8, 8]; 86/100. Not official Amazon criteria. All effort and cost numbers are planning assumptions.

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
