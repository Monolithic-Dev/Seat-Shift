# Existing products, competitive gaps and preliminary prior art

**Winter Hacks 2026 · Code Blooded · Stage 02 · v1.0 · 7 December 2026**

## 1. How to read this report

This is a functional comparison of publicly described products, open-source systems, AWS offerings, prior winning projects and a focused patent sample. It is not a hands-on product audit, patent freedom-to-operate opinion, market sizing exercise or proof of global novelty. A feature not mentioned in a public page is **unknown**, not absent. Product claims are vendor-reported. Candidate-specific exhaustive competitor and patent research is reserved for Stage 05 after idea generation and feasibility screening. No final idea is selected here.

All six organiser suggestions are investigated. In addition, this report compares adjacent developer, infrastructure, enterprise, security, privacy and Indian-language directions. Links point to public primary resources inspected in this research pass or the approved earlier-stage sources; actual availability to team accounts is untested. The companion [research register](RESEARCH_PAPERS_AND_DATASET_REGISTER.md) contains academic sources and licenses; [industry report](INDUSTRY_AND_ACADEMIC_LANDSCAPE.md) gives workflows; [feasibility report](RESEARCH_OPPORTUNITIES_AND_FEASIBILITY.md) gives testable acceptance gates.

## 2. Organiser-suggested ideas: detailed competitor investigation

### C01 — Fog Mode: connection risk and disruption

| Existing solution/source | Publicly supported capability | Implication |
|---|---|---|
| [Indian Railways NTES / RailOne official description](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2298355&lang=1&reg=48) | Passenger-facing near-real-time train running information | Basic train-status reporting is established; not evidence of developer API access |
| [Indian Railways fog mitigation update](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2239700&lang=1&reg=3) | Operational measures for fog and punctuality | Demonstrates a real operational problem, but not individual historical delay labels |
| [ERA5 point weather history](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels-timeseries) | Historical atmospheric variables at requested points | Weather covariates can support research; not a train schedule, visibility sensor or live forecast |

**Current workflow:** Passenger checks status and weather, guesses connection margin and decides whether to reschedule. Illustrative situation: train A arrives at 10:10, train B departs 10:30, transfer requires 15 minutes. Only 5 minutes of slack. Forecast error of 15 minutes matters much more than absolute delay.

**Potential improvement:** Explicit probability/interval of missed connection, uncertainty-aware alternatives and source timestamps, with a simulated fallback. Do not imply NTES cannot provide other advanced capabilities; these were not audited. Candidate must verify authorized timetable and delay data, aligned time zones and station IDs; a static timetable and weather record alone cannot train a credible delay model. If no lawful data access, the live prediction claim is blocked. A simulation tool can still demonstrate correct risk propagation but should not present itself as operational Indian rail forecasting.

**AWS rationale:** EventBridge for permitted polling, Lambda for bounded transformation, DynamoDB for update state, SNS for notifications. No alerts to real travelers without explicit opt-in. Real data ingestion and notification behavior should be demonstrated during the build, not fabricated.

**Stage 05 queries:** rail timetable APIs, historic punctuality datasets, probabilistic rail connection reliability, transport delay prediction in low visibility, licensed rail data vendors, transfer graph optimisation. Commercial rail app feature/API details are not established in this pass; do not use unsupported scraping endpoints.

### C02 — Shaadi Seating Solver: explainable allocation

| Existing solution/source | Publicly supported capability | Implication |
|---|---|---|
| [PerfectTablePlan](https://www.perfecttableplan.com/) | Guest preferences, automatic seating, drag-and-drop, last-minute changes, offline use, large events | Direct competitor; ordinary auto-seating is not new |
| [OR-Tools CP-SAT](https://developers.google.com/optimization/cp/cp_solver/) | Exact/heuristic integer constraint solving with explicit statuses | Off-the-shelf engine, not original contribution |
| [Counterfactual constraint explanations (2025)](https://cora.ucc.ie/items/c2eaaadb-5827-4235-b6d9-99a8b3f9152e) | Explaining infeasible problems through relaxations | Conflict explanation itself is established research |

**Current workflow:** An organiser imports guest information, manually enters preferences and allocates people. A family wants to sit together, accessibility needs restrict seating, and two incompatible requirements make all assignments impossible. Existing software already handles preferences and editing; we have not verified whether it provides mathematically sufficient conflict sets or minimum-disruption explanations.

**Potential improvement:** Natural-language rules with explicit user confirmation, distinction between hard and soft constraints, conflict explanations that cite the original rule, and stable re-optimisation after late RSVPs. Demonstrate two conflicting rules and a verified alternative with only necessary seats changed. Do not infer family disputes, disability or religious affiliation; users enter only required accommodation constraints. Use pseudonymous guest IDs.

**Differentiation gate:** compare not only manual allocation but plain CP-SAT and a heuristic local improvement baseline. A solver returning a feasible chart is expected; demonstrate zero hard violations, lower disruption or better explanation accuracy. Record `FEASIBLE`, `OPTIMAL`, `INFEASIBLE` or `UNKNOWN` honestly. A sufficient unsat core is not necessarily minimal. Large guest counts require a bounded timeout and graceful status display.

**AWS rationale:** Strands/Bedrock for converting ambiguous user text to proposed structured constraints, independent solver for actual assignment; Lambda for bounded jobs, Step Functions only if meaningful durable job state, Amplify for UI. One-click AWS deployment alone is weak differentiation; show the actual policy/solver/agent workflow.

### C03 — Gully Cricket Highlights: amateur temporal events

| Existing solution/source | Publicly supported capability | Implication |
|---|---|---|
| [CricHeroes mobile live streaming](https://cricheroes.com/live-stream-page) | Phone streaming with scoring integration | Consumer cricket digitisation is established; highlight automation feature details need separate verification |
| [CEA CVPRW 2024 benchmark](https://github.com/Altaf-hucn/Cricket-Excited-Actions-Benchmark) | Cricket action-recognition research assets | Strong domain-specific prior art; media use rights unresolved |
| [SAM 2](https://github.com/facebookresearch/sam2) | Video segmentation/tracking | Tool for spatial localization, not semantic scoring |
| [Nova 2 Lite model card](https://docs.aws.amazon.com/en_en/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html) | Multimodal video/image/text inference | Candidate for short evidence clips; not proof of wicket detection |

**Current workflow:** A player records a full game, watches it to find memorable moments and edits clips. A shaky camera or absent scoreboard makes precise event identification unreliable.

**Potential improvement:** candidate intervals from motion and audio, cross-check against a human score timeline, multimodal model only on uncertain candidates, scorer correction and export. Restrict initial events to visually/audibly defensible categories; do not infer every boundary or wicket. A real demonstration can use 2–3 owned short clips, show a detected interval, then correction and clip export. Obtain consent for footage and exclude minors/private identifiers without permission.

**Differentiation gate:** event F1 within declared tolerance, false highlights per minute, clip overlap, processing wall time and review time compared with uniform/motion-only selection. Avoid training from scratch. Model accuracy on professional/broadcast data does not prove amateur-domain accuracy. The public CricHeroes landing page was accessible via its direct live-stream route, but the initially requested www homepage was inaccessible; highlight product landscape requires more searches at Stage 05.

**AWS rationale:** S3 presigned uploads and output storage; Lambda orchestration; local FFmpeg or suitable compute for lengthy video; Nova short-clip reasoning; Polly optional for approved narration only. Do not make the entire pipeline depend on paid GPU/long-running Lambda or assume Rekognition has cricket-specific event labels.

### C04 — Andaaz Se: cooking knowledge with evidence

| Existing solution/source | Publicly supported capability | Implication |
|---|---|---|
| [YouCook2](https://youcook2.eecs.umich.edu/) | Instructional video segments and procedure understanding benchmark | Video-to-steps research established |
| [HD-EPIC](https://hd-epic.github.io/site/) | Richly annotated kitchen videos, actions, ingredients, sound | Useful method reference; noncommercial dataset terms |
| [IndicConformer](https://ai4bharat.iitm.ac.in/areas/model/ASR/IndicConformer/) | Indian-language ASR | Transcription is an available component |
| [Amazon Transcribe](https://docs.aws.amazon.com/transcribe/latest/dg/supported-languages.html) | Language/feature-specific transcription | Need exact target-language and feature check |

**Current workflow:** Family cooks explain quantities intuitively and omit steps understood by experience. A learner copies notes from a recording but cannot reproduce the process. An LLM-generated exact recipe may silently add details absent from the evidence.

**Potential improvement:** recipe graph with timestamps, ingredient aliases, ordered steps, quantities as observed/estimated/unknown, clarification prompts and user-verified corrections. Example: if the cook says a handful of rice, store 'one handful' and ask for a scale measurement or calibrated reference; do not invent 75 g. Compare to transcript-only extraction on deliberately weighed owned examples.

**Differentiation gate:** ingredient and step recall, sequence consistency, unit conversion accuracy when source quantities exist, count of unsupported exact measurements and correction time. General recipe applications and multimodal assistants are adjacent competitors; their exact feature coverage has not been audited in this stage. A candidate-level comparison must cover dedicated recipe import/video-to-recipe apps and Indian language workflows. HD-EPIC terms are noncommercial; use the paper for insight, not bundled prize submission media without permission.

**AWS rationale:** S3 for audio/video, Transcribe if supported, local ASR as fallback, Strands for targeted clarification, Bedrock for extraction. Keep a deterministic quantity parser; show evidence and avoid food safety claims.

### C05 — Jugaad Fixer: grounded repair triage

| Existing solution/source | Publicly supported capability | Implication |
|---|---|---|
| [iFixit FixBot/API announcement](https://www.ifixit.com/News/120847/announcing-api-upgrades-what-can-you-build-with-ifixit) | AI-based diagnostics grounded in repair content | Directly overlaps generic photo-to-repair assistance |
| [iFixit developer resources](https://www.ifixit.com/Developers) | Repair guide/device/troubleshooting API | API key requirement announced for Jan 1, 2027; verify terms for December use |
| [iFixit terms](https://www.ifixit.com/Info/Terms_of_Use) | Restrictions on storage, dataset creation, training and commercial use | Public website access is not permission to build an offline repair corpus |
| [Qwen2.5-VL 3B model card](https://huggingface.co/Qwen/Qwen2.5-VL-3B-Instruct) | Multimodal input | Image interpretation only, not reliable internal fault diagnosis |

**Current workflow:** User photographs an appliance error, searches online, tries to decide whether a technician is necessary. A diagnosis based on a photo may be insufficient, and unsafe instructions can cause harm.

**Potential improvement:** a deliberately narrow visual triage workflow with source-bound evidence, uncertainty, safe inspection boundaries and professional escalation. Only approved manuals and owned examples. No downloading iFixit guides into a training/RAG corpus unless explicitly licensed; API terms require separate examination even for transient use. No dangerous electrical, gas or mechanical instructions. For unsupported models, return no diagnosis and suggest professional assistance.

**Differentiation gate:** compare against a rule-based decision tree and plain VLM; measure error-code accuracy, citation support, correct abstention and unsafe advice count (target zero on test scenarios). A reliable demo should show uncertainty and escalation, not only a successful example. Actual deployment liability and qualified expert validation remain beyond a four-day hackathon.

**AWS rationale:** S3 and Nova for safe approved images, Strands for retrieval/clarification, independent safety policy; Location Service only if authorized and genuinely necessary. Avoid assuming access to technician databases or current availability.

### C06 — Bug Time Machine: privacy-preserving replay

| Existing solution/source | Publicly supported capability | Implication |
|---|---|---|
| [Speedscale](https://docs.speedscale.com/) | Traffic capture, dependency mocks, replay, test/readiness report | Core record-replay workflow already exists |
| [Speedscale release notes Dec 2026](https://docs.speedscale.com/reference/release-notes/) | DLP rules, sanitized exports, session handling, debugger features | Strong prior art for redaction/replay, not merely generic observability |
| [Keploy](https://keploy.io/record-replay-testing) | Network-level recording and mocked dependency replay | Strong engineering baseline; full eBPF integration is unnecessary for our MVP |
| [RCAEval](https://github.com/phamquiluan/RCAEval) | Operational failure telemetry | Useful complementary evaluation, not guaranteed replay inputs |
| [Presidio](https://github.com/microsoft/presidio) | Sensitive-data detection and masking | Existing privacy component; may miss semantic constraints |

**Concrete example:** API failure depends on two matching synthetic account IDs and a numeric threshold. Naive redaction may replace values independently and remove failure. A smaller capsule can retain relational constraints while replacing the originals. The product should provide a verification certificate scoped to a declared failure predicate, not imply mathematical proof of whole-system equivalence.

**Differentiation gate:** compare naive mask, consistent pseudonymisation and verified minimisation; measure retained seeded secrets, failure fidelity, capsule size, runtime. Falsifier: a competitor already offers equivalent failure-predicate-preserving reduction with comparable evidence, or a simple consistent substitution achieves the same results. In either case revise or reject. Use self-owned synthetic application and no real production capture. Never replay to live external services.

**AWS rationale:** SAM CLI provides local execution for a bounded Lambda app, CloudWatch records non-sensitive metrics, S3 stores sanitized capsules, optional Bedrock explains a deterministic replay verdict. Build-window constraint excludes pre-building the fault suite. A general-purpose replay platform across databases, queues and languages is unrealistic.

## 3. Cross-domain competitor matrix

| Domain | Product / existing work | Verified public strength | What remains a hypothesis to validate |
|---|---|---|---|
| Agent diagnostics | [AgentRx](https://aclanthology.org/2026.findings-emnlp.598/) | Step-level constraints and failure attribution | Regression-specific replay with actionable assertions |
| Observability | [Grafana o11y-bench](https://grafana.com/blog/o11y-bench-open-benchmark-for-observability-agents/) | Real-stack agent evaluation | Evidence-limited small-service diagnosis across signal types |
| Cloud operations | [AIOpsLab](https://github.com/microsoft/AIOpsLab), [RCAEval](https://github.com/phamquiluan/RCAEval) | Fault/workload test environments and labelled telemetry | Low-overhead verifiable diagnosis workflow |
| Coding | [SWE-bench](https://www.swebench.com/), [AWS sample Strands code agent](https://github.com/aws-samples/sample-strands-code-agent) | Executable issue evaluation and code-agent starter | Specific regression/privacy contribution rather than general coding assistant |
| Agent security | [AgentDojo](https://agentdojo.spylab.ai/), [Cedar](https://github.com/cedar-policy/cedar), [AWS tool-layer guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/govern-architect-agentic-ai/tools-layer.html) | Security benchmarking and deterministic authorization | Intent-bound approvals and state-change evidence for a specific workflow |
| Privacy | [PrivacyLens](https://salt-nlp.github.io/PrivacyLens/), [Presidio](https://github.com/microsoft/presidio) | Contextual leakage evaluation and redaction | Purpose-aware allowed-field retention with utility evaluation |
| Enterprise documents | [Patronus FinanceBench](https://www.patronus.ai/research/financebench), [OmniDocBench](https://github.com/opendatalab/OmniDocBench), [Bedrock grounded workflow](https://docs.aws.amazon.com/prescriptive-guidance/latest/agentic-ai-serverless/pattern-grounded-agent-ai.html) | Grounding and structural parsing baselines | Numerical and permission/version verification together in a narrow workflow |
| Routing | [RouteLLM](https://github.com/lm-sys/RouteLLM), [AWS prompt routing](https://alb.prod.www.docs.aws.a2z.com/bedrock/latest/userguide/prompt-routing.html) | Dynamic routing and cost/performance trade-off | Outcome-validator-aware escalation under hard budget |
| Indian OCR | [AI4Bharat/Bodhan](https://ai4bharat.iitm.ac.in/blog/bodhan-ocr/), [Sarvam Vision](https://www.sarvam.ai/blogs/sarvam-vision-2-1) | Indic document parsing and multilingual benchmarks | Critical field evidence and interactive verification |
| Indian public services | [myScheme](https://www.digitalindia.gov.in/initiative/myscheme/) | Government scheme discovery and eligibility | Versioned source-based missing-evidence explanation for a narrow workflow |
| Resource allocation | [CP-SAT](https://developers.google.com/optimization/cp/cp_solver/), [counterfactual explanation work](https://cora.ucc.ie/items/c2eaaadb-5827-4235-b6d9-99a8b3f9152e) | Mature solver and explanation research | Human-reviewed constraint changes with explicit stability cost |

No row establishes that named competitors lack the proposed functionality. These are questions to test against their documentation, demo and APIs. Vendor pricing/enterprise plan access is not assumed. Further specific competitor searches should include enterprise observability products, agent tracing/evaluation platforms, access-aware enterprise search, document workflow products, sports auto-editors and recipe-video import tools. This is a scoped pass, not an exhaustive feature audit of those markets.

## 4. Prior Bharat Builds Tour projects: avoid copying a winning pattern

Sources: [First Commit official awards](https://www.wemakedevs.org/aws/first-commit/projects), [Environmental Hacks official awards](https://www.wemakedevs.org/aws/env/projects); prior Stage 01 repository review.

| Previous project | Known public implementation focus | Avoid repeating | Useful transferable lesson |
|---|---|---|---|
| [Suraksha](https://github.com/harshendram/firstcommit-hack) | Elderly support, consent and escalation | Generic caregiver agent | Consent and practical user workflow |
| [Beacon](https://github.com/Prashant-thakur77/Beacon) | Voice-driven incident response and safety checks | Generic AI on-call agent | Verify actions independently and restrict authority |
| CampusEvac | Collaborative evacuation simulation (repository inaccessible in prior stage) | Another generic evacuation dashboard | Demonstrate a specific interactive problem |
| Magpie | Financial modeling/reconciliation (prior-stage public description) | Generic financial chatbot | Deterministic business arithmetic |
| FreshTrace | Food spoilage/shelf-life sensing (prior-stage description) | Generic sensor dashboard | Domain-grounded prediction |
| [JunkSnap](https://github.com/Girish-Garg/JunkSnap) | Image/geospatial waste workflow | Waste classifier plus map | Connect perception to verifiable action |
| [The Vayu Project](https://github.com/hrsh-kr/the-vayu-project) | Air-quality and sensor intelligence | Air-quality dashboard | Evidence-grounded workflow |
| [WristHeat](https://github.com/varad-oss/wristheat) | Physiological risk and escalation | Generic heat alert bot | Scientific model drives decisions; AI explains |

Stage 01 investigated all fourteen awardees; here only the directly relevant overlap is summarized. Public award status is verified by leaderboards; no public individual score cards or judges' reasoning were found in the reviewed sources. The previous code was not executed; use observations as competitive context, not proof of performance. Do not reuse winner implementations as an original submission. Review all accessible winning and non-winning projects in the chosen niche during Stage 05.

## 5. Focused patent landscape: replay and privacy

This is a terminology-based preliminary search, not legal advice or a freedom-to-operate opinion. Patent publications do not necessarily establish granted/enforceable claims in a particular jurisdiction. Claim scope, family, status and jurisdiction require a specialist review. Public Google Patents records identified:

| Publication | Publicly described subject | Relevance |
|---|---|---|
| [US20250225460A1](https://patents.google.com/patent/US20250225460A1/en) | Browser workflow compliance, selective capture and structurally preserved anonymized reconstruction | Direct adjacent overlap with privacy-preserving workflow replay |
| [EP4156009B1](https://patents.google.com/patent/EP4156009B1/en) | Identification/masking of private data in replayed user sessions | Redaction within session replay is established prior art |
| [WO2022246360A1](https://patents.google.com/patent/WO2022246360A1/en) | Sensitive payload removal in execution traces | Related privacy-preserving execution logging; older foundational reference |
| [US20230367700A1](https://patents.google.com/patent/US20230367700A1/en) | Layered data replay to reproduce client issues | Related issue reproduction and test script generation |

Implication: do not claim invention of redaction plus replay, or general structure-preserving anonymization. Any candidate must delimit its technical contribution and compare relevant claims with existing systems. Other domains have not undergone patent search in this pass; investigate patents only where candidate-specific technical contribution warrants it.

## 6. Differentiation checklist for Stage 03/04

For each candidate answer independently:

1. Who is the specific user and what action fails today? Provide a before/after scenario.
2. What can the closest competitor already do? Verify direct documentation and date, not marketing inference.
3. What new measurable property would our implementation offer? Name a realistic comparator.
4. What data, model rights and access are required? Do not equate public visibility with licensed reuse.
5. What is the simplest architecture that can demonstrate the property? Which AWS technology is essential to the workflow?
6. How does the project remain useful when the AI is wrong? Show abstention/validation/approval where appropriate.
7. What result would falsify our novelty or value hypothesis? Specify a reject or revise rule.
8. Can the user see the property in under three minutes? A graph of measured evidence is more useful than a long service list.
9. Can two contributors build the P0 workflow in 84 combined focused hours? Identify the first four-to-six-hour integration gate.
10. Do we have a clean, independently created build-window implementation plan and license/AI disclosure?

This report does not assign scores, rank, or approve any candidate. Candidate generation and full comparison must precede final selection.
