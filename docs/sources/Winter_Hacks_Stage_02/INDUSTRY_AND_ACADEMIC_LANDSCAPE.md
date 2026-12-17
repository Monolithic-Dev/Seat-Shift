# Winter Hacks 2026 | Industry and academic landscape

**Code Blooded · Stage 02 · v1.0 · 7 December 2026**  
**Status:** research planning; not a candidate selection or implementation authorisation.  
**Scope:** primary-source-led exploratory review, not a systematic literature review or patent clearance. No experiments have been executed.

## Contents

1. Research method and competition constraints
2. Developer tools and cloud reliability
3. Enterprise intelligence and document reasoning
4. Agent security and privacy
5. Cost-aware AI, optimisation and decision support
6. Computer vision and video
7. Speech, multilingual and Indian document intelligence
8. Indian mobility, civic and industrial workflows
9. Six official ideas: research assessment
10. Cross-domain synthesis and next-stage questions

## 1. Method and competition constraints

The review uses the official competition [overview](https://www.wemakedevs.org/aws/winter), [rules](https://www.wemakedevs.org/aws/winter/rules), approved Stage 00 and 01 findings, public research abstracts, author project sites, repository documentation, dataset cards, vendor documentation and public patent records. Searches used terminology such as failure reproduction, semantic redaction, tool authority, privacy norms, multimodal document reasoning, infeasible constraint explanation, code-switching, cricket action recognition and Indian rail fog. Recent work from 2023–2026 is prioritised; established baselines remain important. No systematic citation count, comprehensive forward/backward citation graph or patent family search has been completed. Findings are hypotheses unless directly attributed to a source.

The five official judging dimensions remain idea/impact, AWS, design/usability, execution and demo. The proposed internal weights are 25/20/15/25/15, respectively, not official. Planning assumes two contributors until team composition is confirmed, around 84 combined focused hours in the 88-hour elapsed window, with a working vertical slice by hours 4–6. No actual submission-specific code, training, capture or deployment before December 17 at 08:00 IST. End-of-day December 20 is the official deadline; target a several-hour buffer. Research artifacts are not an implementation repository. AWS must be a meaningful qualifying dependency rather than decorative hosting. Use licensed tools and disclose AI-assisted coding and reused components.

Evidence levels: **E1** = author/official source gives method or result; **E2** = public product or repository self-description; **H** = hypothesis to test; **U** = unresolved. Links show publicly discoverable resources, not confirmed account access or downloaded files. Full literature details: [research register](RESEARCH_PAPERS_AND_DATASET_REGISTER.md). Commercial comparison: [competitive gaps](EXISTING_PRODUCTS_AND_COMPETITIVE_GAPS.md). Build feasibility: [opportunity report](RESEARCH_OPPORTUNITIES_AND_FEASIBILITY.md).

## 2. Developer tools and cloud reliability

### D01 — Privacy-preserving failure reproduction

**Problem.** An API returns an incorrect price or a 500 error for a customer, but engineers cannot copy real requests and downstream responses into a development environment. Recreating inputs by hand often removes the condition causing the defect. Traces identify timing and service relationships, not necessarily sufficient inputs to recreate execution.

**Landscape.** [Speedscale](https://docs.speedscale.com/) documents capture, mocking and replay of real traffic, while [Keploy](https://keploy.io/record-replay-testing) documents network-level recording and mock-based regression tests. Speedscale's [December 5, 2026 release notes](https://docs.speedscale.com/reference/release-notes/) already describe DLP, redacted exports and replay functionality. Consequently, recording + replay + redaction is not a novelty claim. The [RCAEval benchmark](https://github.com/phamquiluan/RCAEval) provides labelled operational failures, not necessarily original executable HTTP requests. [SWE-bench](https://www.swebench.com/) tests code issue resolution, which is a different task from privacy-preserving replay. Public patents on selective capture and masking also overlap (see competitive gaps report).

**Opportunity H.** Evaluate whether a minimal, explicitly synthetic failure capsule can preserve a particular failure predicate and equality/ordering constraints while reducing retained secrets. For example, an invoice API fails when two IDs match and a quantity exceeds a threshold. Independent replacements for the same ID can remove the failure; structure-preserving substitutions can retain it. Compare raw synthetic replay, naive masking, consistent substitution and bounded minimisation. Use a controlled service with deliberately seeded fake PII, no real customer traffic. Measure predicate preservation, seeded-secret leakage, capsule size and time. A dependency mock should deny unknown calls; no replay against production systems. Scope to one HTTP framework and a few deterministic fault classes. AWS SAM can provide a local Lambda runtime; S3 can store sanitized artifacts and CloudWatch can record non-sensitive verification metrics. Replaying from traces alone is not guaranteed; report unsupported cases.

### D02 — Evidence-grounded cloud incident analysis

**Problem.** On-call engineers see errors propagate from a payment service to checkout, making the loudest anomaly an unreliable root cause. Manual query selection across metrics, logs and traces consumes time.

**Research.** [RCAEval (WWW 2025)](https://github.com/phamquiluan/RCAEval) offers 735 cases, 11 fault types and 3 systems. [AIOpsLab (MLSys 2025)](https://microsoft.github.io/AIOpsLab/) creates interactive environments with workload generation, faults and telemetry. [Fault propagation-aware benchmark](https://operationspai.github.io/revisiting-rca-evaluation/) reports 1,430 validated cases and hierarchical labels, illustrating the limits of small static benchmarks. [Grafana o11y-bench (2026)](https://grafana.com/blog/o11y-bench-open-benchmark-for-observability-agents/) evaluates tool-using agents in a Grafana environment. These make generic incident summarisation a crowded area.

**Opportunity H.** Build an evidence graph from timestamps, span edges, anomaly scores and error signatures; require each diagnosis to show observable support and conflicting signals. The LLM may explain a ranked hypothesis but cannot invent a missing trace. A small offline RCAEval subset can assess top-1/top-3 root service hit rates and MRR. Remove label-bearing directory names from model inputs, split by scenario/service, and avoid post-fault evidence when evaluating early detection. Demonstrate the difference between symptom and cause on a controlled injected fault. AWS CloudWatch and OpenTelemetry can collect actual telemetry from a small application; Bedrock/Strands may support a constrained query assistant. Full Kubernetes fault labs are too expensive in time for default MVP. Restrict remediation to simulation or separately authorised reversible actions.

### D03 — Debugging AI agents and workflow regressions

**Problem.** A refund agent returns success but updated the wrong order, or used stale information early in a long chain. Logs reveal actions but do not necessarily identify the first unrecoverable decision.

**Research.** [AgentRx (Findings EMNLP 2026)](https://aclanthology.org/2026.findings-emnlp.598/) uses step-level constraints and failure attribution; the [public dataset](https://huggingface.co/datasets/microsoft/AgentRx) describes annotated failed traces. [τ-bench (ICLR 2025)](https://github.com/sierra-research/tau-bench) models customer/tool interactions and state-based task correctness. SWE-bench gives complementary executable test principles. A generic agent timeline is already common in evaluation products.

**Opportunity H.** Diagnose regressions between versions of a bounded agent workflow using structured tool contracts and evidence about state transitions. Show an expected versus observed graph, the earliest policy or invariant break, and a replayable regression assertion. Baselines: final-answer-only judge, first explicit error heuristic, constraint-based localization. Evaluate exact/within-one step accuracy, false positives and human triage time. Use AgentRx annotation subset only after checking the data card and separate local synthetic successful traces; failed-only data cannot measure false-positive rate. Strands provides tool events; S3 stores scrubbed traces; Bedrock may synthesize explanations; deterministic invariants are independent of the model. Do not claim full causal inference from a temporal trace.

## 3. Enterprise intelligence and document reasoning

### D04 — Evidence-linked numeric and policy decisions

**Problem.** A procurement analyst must compare supplier terms or invoices, and a general document chatbot can answer with the wrong unit, reporting period or table row. An answer can sound correct while pointing to unrelated evidence.

**Research.** [FinanceBench (2023)](https://www.patronus.ai/research/financebench) uses public financial documents and an evaluated 150-case sample; in one original retrieval configuration GPT-4 Turbo answered incorrectly or abstained on 81% of questions. This is a historical result, not today's expected performance. [RAGTruth (ACL 2024)](https://aclanthology.org/2024.acl-long.585/) annotates unsupported text spans. [OmniDocBench (CVPR 2025)](https://github.com/opendatalab/OmniDocBench) assesses parsing of diverse document structures. [FinMRAGBench (Findings ACL 2026)](https://aclanthology.org/2026.findings-acl.187/) addresses multimodal financial retrieval. [T²-RAGBench (EACL 2026)](https://t2ragbench.demo.hcds.uni-hamburg.de/) combines textual and tabular financial reasoning.

**Opportunity H.** Treat document AI as an evidence-producing pipeline: preserve page/row coordinates, identify units and dates, execute arithmetic independently, compare conflicting policies and abstain on missing information. Example: two quotations differ in GST and delivery terms; show the normalized total, each source cell and reasons one quote fails policy. Use synthetic invoices or permissively licensed benchmark excerpts; do not process private real invoices. Baseline vanilla RAG versus retrieval + structural extraction + typed calculation. Metrics numeric accuracy, evidence alignment, missing-evidence abstention, latency and cost. AWS S3 for versioned artifacts, Bedrock for extraction and explanation, Lambda for deterministic checks. Textract can help supported scripts/features; check current support rather than treating it as universal OCR. A vector database is optional for a corpus of 30 documents.

### D05 — Permission and revision-aware enterprise AI

**Problem.** A worker accesses a generated summary even after losing access to a source, or an assistant quotes an obsolete policy revision. Retrieval accuracy alone cannot ensure permission correctness or freshness.

**Opportunity H.** Research lineage for individual claims and authorization checks at read time, with selective invalidation or recomputation after source changes. Example: a generated project summary combines a public timeline and a restricted salary paragraph; access revocation should prevent disclosure of the latter while preserving lawful content. Test a synthetic workspace with two roles, permission epochs and document versions. Compare naive retrieval, retrieval-time filtering, and output-time lineage rechecks. Measure unauthorized claims, authorized utility, invalidation delay and audit completeness. Cedar can implement policy; S3 and DynamoDB can represent versioned artifacts; Bedrock only sees authorized evidence. Existing access-controlled search, IAM and governance products are serious prior art. This direction must be independently differentiated from earlier projects and not reuse submission code; broad novelty is unproven. Avoid claiming retroactive deletion of information already copied by a user.

## 4. Agent security and privacy

### D06 — Authority-aware tool execution

**Problem.** An assistant reads a document containing instructions that conflict with the user's actual intent. If the model can directly call tools, untrusted data could cause an unauthorized side effect.

**Research.** [AgentDojo (NeurIPS 2024)](https://agentdojo.spylab.ai/) uses realistic tasks with simulated tools and security tests. [τ-bench](https://github.com/sierra-research/tau-bench) evaluates consistent policy following. [SafeClawBench (2026 preprint)](https://arxiv.org/abs/2606.18356) separates different classes of agent side effects. A [2026 benchmark validity audit](https://arxiv.org/abs/2607.28685) warns that capability and safety can be entangled. Public defense work and AWS AgentCore policy tools already cover aspects of the concept.

**Opportunity H.** Investigate typed intent, resource-level permissions, approval receipts and policy rechecks at commit time for one benign workflow (e.g. a synthetic calendar or ticket system). A useful visual demo shows the authorized action proceeding and an unauthorized synthetic action blocked with the exact violated rule. Test only mock resources and fake secrets. Metrics: unauthorized effect rate, clean task success, approval friction, latency, fail-closed behavior. Baselines: prompt-only instructions, action allowlist, resource-aware policy with argument validation. Cedar/Strands provide qualifying open-source core technologies; Step Functions or Lambda can coordinate approval. Model guardrails complement but do not replace action authorization. Do not grant shell, production credentials, real email or unrestricted network access.

### D07 — Context-aware privacy and minimisation

**Problem.** An agent may be authorized to read private data but not to forward it to a different audience. Regex masking alone does not capture contextual confidentiality.

**Research.** [PrivacyLens (NeurIPS 2024)](https://salt-nlp.github.io/PrivacyLens/) constructs privacy-sensitive scenarios and evaluates disclosures in actions. The paper's model-specific leakage rates show prompting alone is insufficient; its norms primarily reflect US contexts, not universal or Indian legal requirements. [Presidio](https://github.com/microsoft/presidio) provides PII detection and anonymization capabilities. Redaction can miss novel identifiers and may retain quasi-identifiers.

**Opportunity H.** Compare audience/purpose-aware policies and field-level provenance with blanket suppression. Example: an agent prepares a maintenance ticket and should retain appliance details but remove personal contact information unless authorized. Keep synthetic seed values and expected disclosure labels. Metrics: sensitive field recall, authorized field retention, false-positive suppression and task utility. AWS local policy tooling and a minimal audit store can add reproducibility; a cloud LLM must not receive restricted content. A detected sensitive field is not synonymous with a prohibited disclosure. No claim of compliance with privacy legislation based on a hackathon experiment.

## 5. Cost-aware AI and optimisation

### D08 — Model routing with outcome verification

**Problem.** Always using an expensive model wastes money; always choosing a small model can create costly failures and retries. Routing based only on input length is inadequate for tasks requiring exact outcomes.

**Research.** [RouteLLM (2024)](https://arxiv.org/abs/2406.18665) learns routers using preference data and reports substantial cost savings on selected benchmarks. [LLMRouterBench (2026)](https://github.com/ynulihao/LLMRouterBench) compares model-routing methods with more diverse model pools. [Bedrock intelligent prompt routing](https://alb.prod.www.docs.aws.a2z.com/bedrock/latest/userguide/prompt-routing.html) is a direct native alternative. Routing by itself is not a novel project.

**Opportunity H.** Route according to independently verifiable task outputs and a hard per-task token budget. For a small set of schema extraction or arithmetic questions, try a low-cost model and escalate only when a deterministic validator finds missing evidence or invalid output. Baselines: always cheap, always expensive, static length threshold, verifier-triggered cascade. Evaluate success per dollar, coverage at target accuracy, p95 latency, escalation rate and failure cost. Pin model versions and compare on held-out examples. Bedrock provides managed inference; local open-weight models can provide a fallback, but verify provider and device compatibility. No training of a large router or use of benchmark answers in the routing input.

### D09 — Explainable constrained allocation

**Problem.** Users cannot express all constraints in a simple spreadsheet, and a solver returning 'infeasible' does not help them negotiate what to change.

**Research.** [OR-Tools CP-SAT](https://developers.google.com/optimization/cp/cp_solver/) supports integer constraint models; [counterfactual explanations for unsatisfiable producer/consumer problems (2025)](https://cora.ucc.ie/items/c2eaaadb-5827-4235-b6d9-99a8b3f9152e) explores explanations via relaxations and conflicts. [PerfectTablePlan](https://www.perfecttableplan.com/) already supports automatic assignment, preferences and manual editing. Meaningful opportunity is interactive explanation and stability under changes, not seating automation alone.

**Opportunity H.** Use binary allocation variables with capacities, accessibility and must-link/cannot-link constraints. Minimize weighted soft violations and changes from the previous solution. Introduce assumption groups for user constraints and compute a sufficient conflict set, not claiming minimality unless verified by deletion checks. Show two or three validated relaxations and explicitly require approval before changing hard constraints. Benchmark on synthetic 30/100/400 person scenarios or shift/resource allocation. Metrics: hard violation count (zero for feasible solutions), soft objective, runtime and disruption count. Bedrock/Strands may translate natural language into reviewed structured constraints, while CP-SAT solves independently. Amplify or a serverless API hosts the interactive workflow; solver timeout and best-known solution must be labeled.

## 6. Computer vision and video

### D10 — Event localization in amateur sports

**Problem.** A match is recorded with a shaky phone. Full video is lengthy, scoring overlays may be missing, and relevant events are brief.

**Research.** [Cricket Excited Actions benchmark (CVPRW 2024)](https://imlab3797.github.io/publications/2024-crkt-act/) provides cricket action data; its [repo](https://github.com/Altaf-hucn/Cricket-Excited-Actions-Benchmark) is public but footage rights need separate checks. [SAM 2 (2024)](https://github.com/facebookresearch/sam2) supports promptable video segmentation, not wicket/boundary classification by itself. [CricHeroes](https://cricheroes.com/live-stream-page) already supports mobile streaming with scoring, so sports tooling is established.

**Opportunity H.** Fuse audio peaks, motion and sparse human scoreboard hints to propose highlight intervals; use a VLM only to refine uncertain segments. Let a scorer approve, edit or reject candidates. Test owned recordings with consent and clearly labeled synthetic samples. Baselines uniform clip sampling and motion-only proposals; evaluate event F1 at a declared temporal tolerance, interval overlap and review time. S3 for media and approved clip manifests; Lambda for orchestration; local FFmpeg or an appropriate worker for long processing; Bedrock Nova for short sampled clips. Rekognition's generic labels do not establish cricket event accuracy. No promise of ball tracking from arbitrary shaky footage.

### D11 — Grounded visual inspection and repair

**Problem.** A photo may show an error code but not the internal condition of an appliance. A wrong repair suggestion creates a safety problem.

**Landscape.** [iFixit developer resources](https://www.ifixit.com/Developers), [terms](https://www.ifixit.com/Info/Terms_of_Use) and [December 2026 announcement](https://www.ifixit.com/News/120847/announcing-api-upgrades-what-can-you-build-with-ifixit) establish existing repair diagnostics and content-use restrictions. SAM 2 can isolate regions; [Qwen2.5-VL-3B](https://huggingface.co/Qwen/Qwen2.5-VL-3B-Instruct) offers an inspectable multimodal model candidate, subject to exact license and hardware checks.

**Opportunity H.** A narrow visual triage assistant for one safe, non-energized appliance category that identifies visible evidence, asks for missing information, cites approved manuals and escalates when unsafe. Evaluate against known error codes and expert-authored scenarios using no dangerous procedures. Measure correct identification, evidence precision, unsafe-recommendation count and abstention. Use owned photos and explicitly permitted documents. AWS S3 and Nova/Strands can process approved inputs, with deterministic safety rules. No high-voltage, gas or hazardous mechanical guidance; no claim of actual diagnosis from a photograph.

### D12 — Procedure extraction and measurement uncertainty

**Problem.** A cook says 'a little water' or 'one handful' in a code-mixed video. Turning this into an exact gram measurement without a scale is unjustified.

**Research.** [HD-EPIC (CVPR 2025)](https://hd-epic.github.io/site/) annotates detailed kitchen actions and ingredients; it is not a guarantee of inference of mass from arbitrary imagery. [YouCook2](https://youcook2.eecs.umich.edu/) supports procedural video understanding with instructional segments. [IndicVoices](https://huggingface.co/datasets/ai4bharat/IndicVoices) supports ASR research.

**Opportunity H.** Produce a timestamped recipe graph with observed quantities, estimated intervals when justified by a known reference, and unknowns that the cook can resolve. Compare plain transcript-to-recipe versus multimodal extraction with provenance and uncertainty. Evaluate step ordering, ingredient recall, quantity error on actually weighed examples, and unsupported exact claims. Use 10–20 consented short cooking clips during the authorised window. S3, Transcribe where language features permit, local IndicConformer and Bedrock/Strands. HD-EPIC is noncommercial; do not redistribute media or assume eligibility for prize-related use. Avoid food safety guarantees.

## 7. Speech, multilingual and Indian documents

### D13 — Code-mixed speech to verified operational records

**Problem.** A mechanic or shopkeeper dictates a work order in Tamil-English or Hindi-English. Generic transcription may misrecognize identifiers, amounts and names; unverified extraction can cause erroneous records.

**Research.** [IndicVoices (2024)](https://arxiv.org/abs/2403.01926) describes a 7,348-hour corpus over 22 languages; the evolving [dataset card](https://huggingface.co/datasets/ai4bharat/IndicVoices/blob/main/README.md) describes 23.7K hours in the current release, CC BY 4.0. [IndicConformer](https://ai4bharat.iitm.ac.in/areas/model/ASR/IndicConformer/) is released under MIT according to its publisher. [IndicCMix and other AI4Bharat datasets](https://huggingface.co/ai4bharat/datasets) are promising follow-up resources, not automatically usable without checking individual terms.

**Opportunity H.** Ground each extracted business slot in a time span and require review of critical values. Compare transcript-only extraction with grammar/number normalization and evidence-linked review. Metrics WER/CER by language, exact slot accuracy, numeric errors and correction time. Use consented audio or approved speech snippets; do not assume general ASR data contains task-specific slots or enough code-mixed examples. Transcribe supports features unevenly by language; verify the [official language matrix](https://docs.aws.amazon.com/transcribe/latest/dg/supported-languages.html). Local ASR + Strands + S3 is a viable hybrid if service support is insufficient.

### D14 — Indian-script document accessibility and validation

**Problem.** Scanned multilingual notices or forms mix scripts, tables and stamps; users need accurate values and an accessible explanation, not just raw text.

**Research.** [Patram-Bench (ICDAR 2026 project)](https://patrambench.github.io/) describes 52,607 documents, 23 languages and 52 tasks. [Bodhan/AI4Bharat IndicOCR (Sep 2026)](https://ai4bharat.iitm.ac.in/blog/bodhan-ocr/) reports printed/handwritten and structural recognition. [Sarvam Indic OCR Bench (2026)](https://www.sarvam.ai/blogs/sarvam-vision-2-1) provides multilingual character and word evaluation; its vendor-authored model comparison is not an independent result. Generic OCR is a mature, competitive market.

**Opportunity H.** Build a field-verification workflow for one class of documents, using OCR alternatives, layout evidence, language-aware normalization and an abstention path. Example: an invoice date and rupee total extracted from Tamil and English regions are compared against visible source boxes. Evaluate CER, exact field match, source box accuracy and correction time. Use public licensed examples or self-authored forms, no real identity cards or medical records. AWS S3 + Bedrock and local Indic OCR can be appropriate; check Textract supported script/operation matrix first. Ensure keyboard access, screen-reader labels and no sensitive upload by default.

## 8. Indian mobility, civic and industrial workflows

### D15 — Fog and disruption-aware travel planning

[Indian Railways public statement (2026)](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2239700&lang=1&reg=3) documents fog mitigation and punctuality; [NTES statement](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2298355&lang=1&reg=48) describes passenger information channels. Neither establishes a free, authorized bulk API or historical joinable delay dataset. [ERA5](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels-timeseries) supplies historical weather variables, not railway delay outcomes. Fog proxies are not calibrated station visibility observations. An honest research path is a historical/simulated journey risk planner, comparing scheduled connection margin versus probabilistic or scenario-based delay propagation. Train/test by time and route, use Brier score and missed-connection recall only with real labelled outcomes, otherwise evaluate simulator consistency. EventBridge, Lambda, DynamoDB and SNS are relevant. Real-time rail prediction is blocked until lawful data access is verified; no unofficial scraping assumption.

### D16 — Civic infrastructure evidence and prioritisation

Road maintenance teams receive duplicated reports with inconsistent photos and locations. [Road Damage Detection Challenge 2024 data](https://orddc2024.sekilab.global/data/) points to RDD2022; [India Flood Inventory](https://zenodo.org/records/16994648) offers historical flood events (1967–2023). Neither is a real-time municipal repair status feed. Earlier [Environmental Hacks winners](https://www.wemakedevs.org/aws/env/projects) include JunkSnap and Vayu, so generic detection + map + chatbot is unlikely to distinguish us. Opportunity: prioritize reports using explicit evidence freshness, duplicate clusters, repair capacity and uncertainty; use synthetic tickets and a licensed image subset. Measure duplicate precision/recall, allocation objective and reviewer agreement; do not use AI alone for emergency routing. S3 for visual evidence, DynamoDB for tickets, Lambda for clustering, optional location services. Avoid exposing identifiable faces/plates or precise home locations.

### D17 — Public-service eligibility evidence

[myScheme](https://www.digitalindia.gov.in/initiative/myscheme/) already provides Indian government scheme discovery by eligibility. A new generic discovery chatbot has direct competition. An unresolved opportunity hypothesis is checking a narrow set of eligibility conditions against a versioned, attributable official source, explaining what evidence is missing without collecting real Aadhaar numbers. Use explicitly permitted official documents or synthetic rules, not private data; evaluate rule correctness, source freshness, unsupported eligibility and refusal rate. Provide links to authorities and distinguish information from official determinations. AWS Cedar or an independent rules engine with Bedrock explanations can help. Government API access is not assumed.

### D18 — Resource allocation under operational uncertainty

Small institutions often have limited maintenance staff or transport capacity. An optimization tool could incorporate capacity, priority, uncertainty and late changes rather than generate a static list. This is adjacent to D09 and D16, not an independent novelty claim. Use a synthetic schedule with skills, shifts and travel-cost matrix; measure feasibility, disruption, total completion cost and runtime. CP-SAT plus S3/DynamoDB and a bounded workflow is practical. Real dispatch or safety decisions require human review; do not claim live adoption. Prior product landscape and recent operations research need further targeted searches after candidate narrowing.

## 9. Organiser-suggested ideas: decision-relevant gaps

| Official idea | Research directions | Hard dependency | Differentiation hypothesis | Stage 02 disposition |
|---|---|---|---|---|
| Fog Mode | D15 | lawful historical/live delay data | connection uncertainty and scenario robustness | Conditional; real prediction blocked |
| Shaadi Seating Solver | D09 | solver feasibility and reviewed inputs | explainable relaxation + minimal changes | Feasible to investigate with synthetic data |
| Gully Cricket Highlights | D10 | rights and amateur video labels | multimodal proposals with confidence/review | Conditional; narrow events only |
| Andaaz Se | D12/D13 | speech and cooking clips; quantities | timestamped evidence and uncertainty | Conditional; avoid exact invented quantities |
| Jugaad Fixer | D11 | manual rights and safety scope | evidence-limited triage and abstention | Conditional; high safety/licensing scrutiny |
| Bug Time Machine | D01/D02 | replayable synthetic faults | verified failure-equivalent minimal capsules | Conditional; strong prior art |

The official ideas are not requirements and have not been ranked. For each, competitor evidence, datasets and the four-day gate are expanded in the companion reports.

## 10. Synthesis and research handoff

Across domains, the most reusable engineering patterns are (a) a deterministic verifier surrounding probabilistic AI, (b) versioned evidence, (c) a replayable evaluation protocol, (d) human approval for consequential actions, and (e) a measurable trade-off such as privacy vs. fidelity, cost vs. success or stability vs. objective value. These are design patterns, not a ranking or proof of novelty.

Stage 03 may generate 25–40 serious candidates spanning these directions and other discovered gaps, but each must pass legal data/model access and four-day feasibility gates. Stage 04 ranks only candidates that pass. Stage 05 investigates candidate-specific competitors, patents and forward/backward citations. No final selection, project-specific implementation, cloud provisioning or model training is authorized by this report.
