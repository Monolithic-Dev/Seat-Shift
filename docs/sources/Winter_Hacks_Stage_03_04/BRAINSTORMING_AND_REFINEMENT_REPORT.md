# Brainstorming and adversarial refinement report

## Scope and inputs
Reviewed approved Stage 00–02 Markdown reports locally, including research-register and competitor-gap documents. Used official Winter Hacks rules, original six ideas, prior winners, AWS technology evidence and fresh targeted source checks. Candidate names are working names, not trademark clearance. Brainstorming is conceptual only; no codebase, training or deployment before authorized start. Direct source links in individual specs; some commercial homepages are discovery leads rather than verified feature comparisons. Study is broad but not an exhaustive systematic review or patent clearance.

## Independent brainstorming lenses and refinements
| Lens | Candidates produced/refined | Deliberate rejection or improvement |
|---|---|---|
| Problem-first | InvoiceProof, FieldConfirm, ScriptCheck, SchemeProof | Focus on review/action, not Q&A |
| Research-first | FlowWitness, RootLens, BudgetWitness, InspectAssist | Benchmark-based comparisons and independent checks |
| Competitor-first | ReplayCapsule, ContractWitness, SchemaRipple, ReachNote | Direct overlap is explicit, not claimed absent |
| AWS-native | IntentLedger, PolicyDelta, TraceBudget, ReplayCapsule | Actual Cedar/SAM/Access Analyzer/CloudWatch responsibilities |
| Developer infrastructure | FlowWitness, ContractWitness, RootLens, TraceBudget, ReachNote | Avoid general coding agent or observability dashboard |
| Security/privacy | IntentLedger, DisclosureDiff, EvidenceRev, PolicyDelta | Synthetic state, scoped permissions, no real secrets |
| Enterprise/multimodal | RulePatch, InvoiceProof, ProcedureCheck, Andaaz Ledger | Source-linked evidence and uncertainty |
| Optimisation | SeatShift, ShiftRepair, QueueFair, ProofRoute, WaterWindow | Verify constraints; compare strong solver baselines |
| India-specific | FogBridge, SeatShift, FieldConfirm, ScriptCheck, SchemeProof, CivicMerge | Avoid undocumented API, high-risk use and restricted data |
| Official-idea improvement | FogBridge, SeatShift, GullyCut, Andaaz Ledger, FixEvidence, ReplayCapsule | All six included with narrower testable contributions |
| Demo-first | InvoiceProof, SeatShift, GullyCut, FlowWitness | Actual visible input→verified result; no mocked metric |
| Adversarial pass | All 30; hold 01 and 19 | Native AgentCore, existing replay, mature invoice and seating products invalidate broad novelty claims |

## Candidate rejection and scope reduction register
| Rejected broad concept | Reason | Retained hypothesis, if any |
|---|---|---|
| Generic agent with tools | Common among earlier submissions, weak differentiation | IntentLedger/FlowWitness |
| General PDF Q&A | Thin wrapper; no independent outcome | InvoiceProof/RulePatch |
| Live railway delay predictor | No authorised historical label source | FogBridge held; simulation only as separate variant |
| All-sports automatic highlight model | Rights/domain shift, training infeasible | GullyCut owned short clips |
| Appliance repair assistant using scraped manuals | Licensing/safety risk and direct prior art | FixEvidence safe symptom intake |
| Universal production replay | Too complex and privacy risk | ReplayCapsule synthetic Lambda fixture |
| General permission-aware document rebuild | Overlap with existing project and products | EvidenceRev held for originality |
| Open-ended medical scheduling or water response | Safety/real operational authority | Nonclinical campus synthetic scenarios |
| Generic Kubernetes AI operations platform | Four-day infeasible and previous winner overlap | RootLens read-only evidence ranking |
| New model training at scale | Compute, time and validation risks | Use bounded pretrained models or deterministic algorithms |

## Evidence and source register (fresh checks)
- [AgentRx EMNLP 2026](https://aclanthology.org/2026.findings-emnlp.598/), [Microsoft blog](https://www.microsoft.com/en-us/research/blog/systematic-debugging-for-ai-agents-introducing-the-agentrx-framework/), [LangSmith trajectories](https://www.langchain.com/blog/langsmith-trajectories-tracing), [Braintrust agent evals](https://www.braintrust.dev/articles/agent-evaluation): diagnosis, trace inspection, state-based evaluation prior art. Versions differ (115 vs 170 trajectories).
- [AgentCore Policy](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy.html?sc_channel=ps), [AWS authorization guidance](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentsec02-bp01.html): argument-aware Cedar gateway authorization exists.
- [Speedscale replay](https://docs.speedscale.com/concepts/replay/), [parameterization](https://speedscale.com/features/kubernetes-traffic-replay/): capture, parameterization, replay and sanitization are existing capabilities.
- [SAP Concur](https://help.sap.com/docs/concur-invoice/concur-invoice-standard-edition-administration-guides/configure-three-way-matching), [PerfectTablePlan](https://www.perfecttableplan.com/help/latest/windows/html/seat_assignment.htm): direct competition for invoice and seating; no broad novelty claims.
- [CP-SAT assumptions](https://github.com/google/or-tools/blob/stable/ortools/sat/samples/assumptions_sample_sat.py), [OR-Tools](https://developers.google.com/optimization/cp/cp_solver/): conflict explanation and optimization tooling already available.
- [oasdiff rules](https://www.oasdiff.com/docs/breaking-changes), [IAM custom checks](https://docs.aws.amazon.com/IAM/latest/UserGuide/access-analyzer-custom-policy-checks.html), [Datafold](https://www.datafold.com/blog/catching-unintended-changes-to-immutable-data/), [OTEL sampling](https://opentelemetry.io/docs/concepts/sampling/): infrastructure and developer tool prior art.
- [SBOM 2024 study](https://doi.org/10.1145/3689944.3696164), [2025 preprint](https://arxiv.org/abs/2511.20313), [dep-scan reachability](https://depscan.readthedocs.io/reachability-analysis/): reachability established; uncertainty workflow hypothesis only.
- [MVTec AD 2](https://www.mvtec.com/research-teaching/datasets/mvtec-ad-2), [2026 paper](https://link.springer.com/article/10.1007/s11263-026-02743-0), [OmniDocBench](https://github.com/opendatalab/OmniDocBench): vision evaluation and data constraints.
- [RouteLLM](https://github.com/lm-sys/RouteLLM), [LLMRouterBench](https://github.com/ynulihao/LLMRouterBench): routing established; independent verification as experiment.
- [myScheme](https://www.digitalindia.gov.in/initiative/myscheme/), [eligibility engine](https://rules.myscheme.gov.in/): discovery and eligibility already exist.
- [HD-EPIC](https://hd-epic.github.io/site/), [CEA](https://imlab3797.github.io/publications/2024-crkt-act/): media research, rights and transfer limitations.
- [AWS Lambda pricing](https://aws.amazon.com/lambda/pricing/), [SAM invoke](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-invoke.html): reference cost/integration. Not account-specific quotes.

## Limitations and decisions
Two-member assumption, 84 focused hours, 24 reserve, scores and risk inputs are internal estimates. All data sizes and success metrics are targets; no benchmark runs, product trials, user interviews, model downloads or actual deployment. Some candidate papers are adjacent rather than direct and exact result tables not extracted; further direct literature is necessary for API/data engineering in particular. No exhaustive patents/trademarks check or novelty assurance. Confirm AWS account, credit, region, model, service quota, data and licence conditions. Build window from approved Stage 00; strict compliance with no actual prebuild. The 28 conditional candidates are not cleared to build. Rank ties are not meaningful. No final idea approved.
