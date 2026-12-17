# Executive decision and cross-candidate prior-art matrix

**Winter Hacks 2026 · Code Blooded · Stages 05–06 · 8 December 2026**

**Status:** competitive review and refinement delivered; final idea remains unapproved. Do not implement project-specific code, data or training before 17 December 08:00 IST. This stage is a targeted adversarial evidence review, not a systematic global literature or patent review. The original and refined candidates are distinct planning versions. All numerical candidate scores, targets, cost allowances and effort estimates are proposed, not results.

## 1. Decision summary

Stage 03–04 produced 30 candidates. We reopened the seven candidates named in the prior Stage 05 plan plus the remaining three in the prior top ten (FieldConfirm, ScriptCheck, DisclosureDiff), inspected the existing specifications and scorecard, and sought direct falsification evidence from public research and product documentation. We re-scored both unchanged proposals and narrowly refined variants. The other 20 original candidates are explicitly listed as reserves or holds in the ranking report, not falsely scored as freshly researched.

| Candidate | Claim that fails | Best remaining hypothesis | Disposition |
|---|---|---|---|
| FlowWitness | Counterfactual replay and CI test export are new | A measured restoration-fidelity audit catches false-assurance cases in a bounded Strands harness | Reserve |
| InvoiceProof | OCR + three-way match + review + evidence is new | Decision-sensitive ambiguity triage reduces review effort at matched recommendation safety | Top 3 |
| IntentLedger | Binding approvals to exact actions and consuming once is new | Adapter-level stale-state witness improves diagnosability over strong authorization baseline | Reserve |
| RulePatch | Historical decision replay after policy revision is new | Boundary-generated witnesses expose changes absent in historical cases | Backup |
| SeatShift | Minimizing moves, preserving locked seats and unsat explanations are new | Bounded, verified repair options improve planner decision quality/effort under competing preferences | Top 3 |
| ReplayCapsule | Sanitized replay, synthetic IDs and shrinking are new | Jointly verified failure-specific export under explicit synthetic-secret constraints outperforms consistent masking + ddmin | Top 3 |
| ShiftRepair | Non-disruptive schedule repair and fairness are new | Worker-specific burden trade-offs in a small, nonclinical roster | Reserve |
| FieldConfirm | Voice-to-form and clarification are new | Critical field repair at matched questions under Tamil-English noise | Backup |
| ScriptCheck | Multilingual OCR and discrepancy highlighting are new | Critical-field review at matched error and effort | Reserve |
| DisclosureDiff | Purpose-aware privacy and provenance are new | Narrow typed release proof beyond a deterministic allow-list | Deprioritized |

## 2. Cross-candidate prior-art map

A check indicates documented capability or a direct conceptual predecessor, not tested commercial parity. A question mark means not established by the reviewed evidence, not absent. No claim of global uniqueness is made.

| Proposed differentiator | Direct or adjacent predecessor | Why the predecessor matters | Remaining proof obligation |
|---|---|---|---|
| Agent critical step | AgentRx | Independent constraints + attribution | Show an incremental value beyond trace diagnosis |
| Agent selective replay and regression witness | Chronicle | Direct CI-oriented implementation | Demonstrate measured restoration failure that the strong baseline misses |
| Counterfactual causal branch | CAR | Executed interventions and outcome distribution | Narrow claims to deterministic harness; no general causal inference |
| Replay checkpoint certificate | Nov 2026 reporting-standard preprint | Concept already proposed, warns about seed and hidden state | Implement and test a scoped operational certificate |
| Approval digest, expiry, exact arguments, atomic consumption | Microsoft Governance Toolkit ADR | Direct protocol overlap | Test a distinct adapter-level property, or reject |
| Agent temporal authorization | AWS AgentCore Policy | Request rules and session history | Use as baseline; no claim AWS cannot handle sequences |
| Invoice matching/exception/approval review | SAP Concur, Rossum, DocMatch | Direct overlap, including confidence and CI benchmark | Review-budget gain at same safety, including ambiguous line allocations |
| Document confidence sets | Split conformal KIE 2026 | Selective review established | Decision-level rather than per-field metric, no unearned guarantee |
| Historical impact simulation | LexQ, Pega, KLA | Existing decision replay | Generate valid boundary scenarios missed by historical coverage |
| Policy change counterexample | Cedar Analysis | Formal analysis already established for authorization | Limit to small business DSL and compare exhaustive finite oracle |
| Seat locking and preference optimization | PerfectTablePlan | Existing direct event product | Demonstrate practical choice among verified bounded options |
| Minimal schedule disruption | Timefold | Established planning pattern | Compare same solver/objective, not just greedy |
| Conflict explanation | WhyUnsat, CP-SAT | Constraint subsets and explanation established | Human-readable reasons and proof-limited labeling |
| Masked replay and parameterization | Speedscale, Keploy | Direct commodity capability | Compare relation-preserving baseline with same failure oracle |
| Test case minimization | ddmin, DDMIN-LOC | Established method | Measurable joint privacy/utility/efficiency gain, no global-minimum claim |
| Anonymised test cases | US11709764 and adjacent patents | Patent overlap, broad claim unsafe | No patentability/FTO conclusion; only bounded experiment |
| AWS duplicate-event failure lab | First Commit ReplayGuard, AWS samples | Direct competition ecosystem precedent | Do not make another generic replay lab |
| Indic OCR | Patram-Bench, Sarvam | Growing language-specific ecosystem | Focus on consequential field errors and review burden |
| Purpose-aware privacy | PrivacyFlow, ToolPrivacyBench, AgentCIScope | Direct multi-step provenance/CI approaches | Narrow typed release proof beyond existing allow-list |

## 3. Leading three — comparative decision dossier

| Dimension | SeatShift repair frontier | ReplayCapsule verified export | InvoiceProof decision ambiguity |
|---|---|---|---|
| User | Event planner | Developer/security reviewer | Small-business AP reviewer |
| Primary decision | Which repair to accept | Is a synthetic bug reproduction safe to share within declared scope? | Which ambiguous field requires human review? |
| Core algorithm | Constraint optimization with bounded change budgets | Relation-preserving synthesis + guarded reduction + replay oracle | Bounded evidence hypotheses + allocation/reconciliation + review priority |
| Strong comparator | Weighted and epsilon-constraint CP-SAT / locked plans | Consistent substitution + ddmin + same oracle | DocMatch-style validator and confidence review |
| Primary falsifier | Strong baseline already provides equivalent useful choices | Strong baseline matches all coverage and size at same budget | No improvement in reviewed fields at matched safety |
| Data | Owned synthetic seating cases | Owned deterministic synthetic handlers | Owned rendered invoices + paired structured PO/GRN |
| Main AWS contribution | On-demand Lambda solver, revision state, optionally Strands constraint input | SAM replay, S3 verified export, isolated Lambda clean replay | Textract geometry, Bedrock optional second reading, Lambda validation |
| Cloud dependence | Low; model optional | Low; no model needed for P0 | Medium; genuine OCR required |
| Core effort (combined) | 28–40h | 38–52h | 34–48h |
| Allowance, USD before credits | 4–12 | 4–15 | 8–22 |
| Weighted / adjusted | 83.5 / 80.5 | 83.5 / 77.5 | 83.0 / 77.0 |
| Engineering (separate) | 84 | 88 | 82 |
| Key risk | Mature solver and weaker AWS centrality | Failure oracle validity, prior art and export assurance | Direct DocMatch overlap and uncertainty explosion |
| Demo hook | Surprise guest and two repair choices | Masking loses failure; verified export reproduces it | One uncertain quantity changes recommendation |

### Independent board assessment

- **Product judge:** SeatShift and InvoiceProof are easier for general judges to understand without technical background; ReplayCapsule must explain why masking changes a bug in a few seconds.
- **AWS architect:** ReplayCapsule has strongest naturally tied AWS tool workflow; InvoiceProof uses actual document services; SeatShift must show why serverless solving and revision control matter rather than count services.
- **Research reviewer:** ReplayCapsule has the most direct falsifiable technical hypothesis among the three; InvoiceProof has a credible decision-risk evaluation; SeatShift primarily offers workflow/UX novelty rather than new optimization theory.
- **Security reviewer:** all three should be synthetic-only, scoped and fail closed. A secret scan is not a formal privacy proof. A recommendation is not a payment approval. A solver's feasible plan is not proof of optimality.
- **Delivery lead:** SeatShift has the safest P0 and lowest model dependency, ReplayCapsule highest risk of correctness/debugging cost, InvoiceProof requires real extraction access. All estimates depend on unconfirmed two-member availability.

**Recommendation for the next decision:** keep these three; use the strongest baseline and one falsifier for each. Choose based on confirmed account access, team capability and user need. Do not treat the 0–0.5 point raw differences as meaningful evidence. If selection is based on lowest execution risk, SeatShift is the leading candidate; if developer research depth is prioritized, ReplayCapsule is leading; if product/business clarity and meaningful managed AI matter most, InvoiceProof. No final selection is made here.

## 4. Gate register before selection and during build

| Gate | Owner to confirm | Evidence / stop condition |
|---|---|---|
| Eligibility, team and time | Team | Individual registration/verification, team size, actual availability and rules recheck |
| Originality | Both | No previous project reuse; independent repo after official start; document AI assistance and third-party licenses |
| Direct competitor differentiation | Research owner | Public evidence plus product trial if lawful/available; if equivalent, narrow or reject |
| Dataset rights | Data owner | Owned fallback; verify any external data terms and actual access, no private data |
| Model/hardware | AI owner | Actual language/format capability and region access; no dependency on unverified previews |
| AWS qualifying path | Cloud owner | Actual tool/service workflow, no paid deployment until approved |
| Cost | Cloud owner | Explicit budget approval and billing visibility; cap workload, no assumed credits |
| Four-day capacity | Both | Core estimate <=60 combined hours under provisional plan; revise once team confirmed |
| User relevance | Product owner | Target-user workflow evidence; no invented customers or savings |
| Evaluation | Research owner | Frozen fixtures, strong comparator, held-out cases, independent verifier; reject if no gain |
| Demo | Product owner | Actual integrated workflow by 4–6 elapsed hours; no mock-as-real results |
| Security | Both | Threat boundaries and test evidence; no real production access or irreversible actions |

Before the event, only read/plan/learn and seek written organizer clarification for uncertain preparation. Project-specific benchmarks and fixtures should be built and run during the authorized window. In actual evaluation, include failure and abstention in denominators, record seeds and versions, report sample uncertainty and don't tune on held-out test. Reject rather than use a weak comparator to manufacture success.

## 5. Evidence quality and blockers

Public paper abstracts/full HTML available for selected studies, public GitHub descriptions, official service docs, vendor documentation and patent descriptions were used; not all full texts, source trees, versions or patent claims were reviewed. No product trial, patent legal opinion, paid cloud test, actual model download or execution, data download, user study, or candidate experiment occurred. Forward citation discovery was targeted, not systematic citation tracing. Current account balance, permissions and quotas, final team size and skill/time availability, and exact licensing of every optional artifact remain open. Code license does not imply dataset or checkpoint rights. Published metrics are source-specific and not comparable across studies. Re-score if any gate changes. No external service's undocumented capability was treated as absent. All new numerical scores are single-analyst judgments, not independent judge panels or winning probabilities.
