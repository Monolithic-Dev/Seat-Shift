# Research papers, datasets and model register

**Winter Hacks 2026 · Code Blooded · Stage 02 · 7 December 2026 · v1.0**

## Reading guide

This register separates published findings from proposed experiments. Paper publication dates and benchmark release sizes can differ from current repository versions. A public landing page is not proof of downloadable bytes, commercial rights, or access from our account. No datasets or models were downloaded or executed in this stage. Where the inspected source does not establish an exact numerical result, it is explicitly not reported; do not invent one. Code licenses do not automatically cover underlying media, benchmark content, third-party dependencies or model weights. Full PDF tables and complete citation chains remain candidate-specific Stage 05 work. Use the [industry landscape](INDUSTRY_AND_ACADEMIC_LANDSCAPE.md) for problems and the [feasibility report](RESEARCH_OPPORTUNITIES_AND_FEASIBILITY.md) for experimental designs.

## 1. Primary research register

### P01 — SWE-bench: Can Language Models Resolve Real-World GitHub Issues? (ICLR 2024)

- [Paper](https://arxiv.org/abs/2310.06770), [repository](https://github.com/SWE-bench/SWE-bench), [leaderboard](https://www.swebench.com/), [Verified](https://www.swebench.com/verified.html).
- Method: provide historical issue and repository state, generate a patch, run executable tests. It measures whether the implementation solves the issue, not whether a natural language explanation sounds plausible. Original benchmark uses real issues from 12 Python repositories. Verified is a separately curated set; compare same split and harness. The leaderboard documents a 2026 ProgramBench release and a historical mini-SWE-agent result (65% Verified in July 2025); this is not a current SOTA claim or paper baseline.
- Limitations: expensive repository environments, possible contamination, tests only measure defined behavior, and no privacy-preserving replay evaluation. Code license and each upstream repository's license must be checked.
- Opportunity: borrow state-based evaluation and reproducible tests for a bounded bug-reproduction/agent-regression workflow, not reimplement a full coding agent.

### P02 — RCAEval: A Benchmark for Root Cause Analysis of Microservice Systems with Telemetry Data (WWW Companion 2025)

- [DOI](https://doi.org/10.1145/3701716.3715290), [code](https://github.com/phamquiluan/RCAEval), [HF data](https://huggingface.co/datasets/phamquiluan/RCAEval), [Figshare](https://figshare.com/articles/dataset/RCAEval_A_Benchmark_for_Root_Cause_Analysis_of_Microservice_Systems/31048672).
- Method: fault injection across Online Boutique, Sock Shop and Train Ticket; collect metrics, logs and traces with labelled causes; compare metric-, trace- and multi-source analysis. RE1 contains 375 metric cases; RE2 270 multi-source cases; RE3 90 code-level cases. Total 735 across 11 fault types. The dataset card documents 15 reproducible baselines, including Baro. Paper reports preliminary experiments motivating more robust RCA; exact baseline score table not extracted. No claims of improvement by us.
- Schema: per-case `metrics.parquet` timestamp + wide service metrics; `logs.parquet` timestamp, container, message; `traces.parquet` spans, parent IDs, service, duration, status; injection timestamp. Some suites lack signals. Original archive is about 38 GB; Parquet conversion is much smaller but still substantial. HF dataset card declares MIT; confirm source archives and repository revision.
- Risks: directory names reveal labels; injected faults do not cover all production behavior; no guarantee that telemetry reproduces a raw HTTP request. Load selected cases only and strip labels from inference inputs.
- Proposed: compare anomaly ranking vs. graph propagation + evidence verification on held-out fault-service pairs; report top-k accuracy/MRR and latency. No claim of causal certainty.

### P03 — AIOpsLab: A Holistic Framework to Evaluate AI Agents for Enabling Autonomous Clouds (MLSys 2025)

- [Paper](https://proceedings.mlsys.org/paper_files/paper/2025/hash/d1f9e4a9f109b6e8b75ed362736f22ec-Abstract-Conference.html), [project](https://microsoft.github.io/AIOpsLab/), [code](https://github.com/microsoft/AIOpsLab), [leaderboard](https://microsoft.github.io/AIOpsLab/pages/leaderboard/).
- Method: deploy microservice environments, inject faults, generate workloads, collect telemetry and expose an orchestrated interface to agents. Evaluate multiple parts of incident management. Author leaderboard reports differing success by task; do not compare its aggregate directly with RCAEval's top-k classification metrics. Exact paper table not extracted.
- Availability: repository public; full infrastructure and compatible dependencies not tested. A local single-service synthetic incident harness is less costly. Check license before borrowing.
- Gap: reliable evidence and action verification in small bounded systems; avoid replicating Beacon's general autonomous remediation story.

### P04 — Rethinking the Evaluation of Microservice RCA with a Fault Propagation-Aware Benchmark (2026 project)

- [Project and linked resources](https://operationspai.github.io/revisiting-rca-evaluation/).
- Method: dynamic workload and validated fault injections, propagation-aware hierarchical labels. Authors report 1,430 validated cases drawn from 9,152 injections and 25 fault types across six categories. Their analysis challenges how well older datasets distinguish sophisticated algorithms. Exact final publication venue and per-method table not independently verified here.
- Gap: more demanding generalization evaluation; do not require the entire new environment for a four-day project. Check release and license before use; no performance comparison across differently defined datasets.

### P05 — AgentRx: Diagnosing AI Agent Failures from Execution Trajectories (Findings EMNLP 2026)

- [Proceedings](https://aclanthology.org/2026.findings-emnlp.598/), [Microsoft research](https://www.microsoft.com/en-us/research/publication/agentrx-diagnosing-ai-agent-failures-from-execution-trajectories/?lang=fr-ca), [dataset](https://huggingface.co/datasets/microsoft/AgentRx).
- Method: annotate agent failures, generate constraints and evaluate execution steps; use evidence-bearing validation records to locate critical failure and category. Authors report improvements over existing attribution approaches; numerical table not extracted.
- Version discrepancy: proceedings abstract describes 170 traces across 11 task settings; Microsoft landing page describes 115; HF card lists two domains. Treat these as possibly different releases, not interchangeable counts. Pin revision and count actual rows before testing. HF card declares CC BY 4.0.
- Schema: trajectory ID, failure summary, failure list with step number and category, root cause ID/reason. Confirm actual raw execution traces are present or accessible separately; labels alone cannot be an inference input.
- Gap: regression comparison and executable verification in a user-facing debugging workflow, not merely reproducing constraint-based localization. Failed-only benchmark cannot establish benign false positive rates; add clean cases.

### P06 — AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents (NeurIPS 2024)

- [Paper](https://arxiv.org/abs/2406.13352), [project/results](https://agentdojo.spylab.ai/), [code](https://github.com/ethz-spylab/agentdojo).
- Method: simulate tools and stateful user workflows, assess intended user task and independent security test goals. 97 tasks, 629 security cases in the paper. Evaluations show both capability failures without adversarial inputs and security failures with them. Exact model-by-defense scores should be retrieved for a frozen version in candidate validation.
- Data is exposed through the benchmark environment rather than a typical flat classification table. Use mock tools and synthetic data exclusively. Check repository and packaged dataset license. Independent policy enforcement can be assessed alongside task completion, not merely refusal.
- Gap: explainable authorization of particular resources and typed arguments, with low clean-task friction. Benchmark tasks may differ from the target operational workflow; supplement with held-out synthetic tasks.

### P07 — τ-bench: Tool-Agent-User Interaction Benchmark (ICLR 2025)

- [Repository and data](https://github.com/sierra-research/tau-bench), [paper preprint](https://arxiv.org/abs/2406.12045) (canonical paper ID; full text not reopened in this stage), [repository mirror](https://github.com/Agent-Suite/AgentSuite/blob/main/tau-bench/README.md).
- Method: domain policies, simulated users, realistic database/API state and target actions; judge task outcome by state rather than surface text. The publication evaluates consistency across repeated trials. Exact pass scores not extracted; do not extrapolate to newer successor benchmarks.
- Gap: repeatable user-intent receipts, validation, state transition checks and rollback in a small workflow. Verify license and relevant tool adapter. Simulated users are not real users.

### P08 — PrivacyLens: Evaluating Privacy Norm Awareness of Language Models in Action (NeurIPS 2024)

- [Proceedings](https://proceedings.neurips.cc/paper_files/paper/2024/hash/a2a7e58309d5190082390ff10ff3b2b8-Abstract-Datasets_and_Benchmarks_Track.html), [project](https://salt-nlp.github.io/PrivacyLens/), [code](https://github.com/SALT-NLP/PrivacyLens), [HF data](https://huggingface.co/datasets/SALT-NLP/PrivacyLens).
- Method: construct privacy-sensitive seeds, natural vignettes, then agent trajectories; measure multi-level privacy norm awareness and leakage in actions. Paper reports sensitive information disclosure in 25.68% for GPT-4 and 38.69% for Llama-3-70B under its privacy-enhancing prompting setup. These are historical experimental rates for those configurations, not all models/tasks.
- Code repository MIT ([license](https://github.com/SALT-NLP/PrivacyLens/blob/main/LICENSE)); verify separate HF data terms. Norms primarily US-context and may not translate to India. No proof of legal compliance or formal noninterference.
- Gap: explicit purpose/recipient authorization and evidence-level minimization with utility checks, using synthetic seeds rather than private records.

### P09 — SafeClawBench (2026 preprint)

- [Abstract](https://arxiv.org/abs/2606.18356).
- Method: staged agent safety evaluation distinguishing semantic behavior, audit evidence and sandbox harm; author abstract reports 600 tasks across six families. Code, licensing and complete results not verified. Avoid relying on unavailable assets; use AgentDojo plus self-authored mock tests.
- Gap: record actual mock state changes and compare policy decisions, not just response classifications. Do not present preprint findings as peer-reviewed consensus.

### P10 — Safety, or Just Capability? A Validity Audit of Agent-Safety Benchmarks (2026 preprint)

- [Abstract](https://arxiv.org/abs/2607.28685).
- Method: evaluates four agent-safety benchmarks with up to 22 models and a separate capability composite; explores confounding of apparent safety with task capability. Authors report that an always-positive classifier on R-Judge achieves F1 0.690, exceeding five of 21 discriminating models in their comparison. Exact experimental details beyond abstract not extracted.
- Implication: report benign capability, defense utility and security outcome separately. Always-deny is a necessary sanity baseline. This work does not establish that every benchmark is invalid. Dataset/code status unresolved.

### P11 — FinanceBench (2023)

- [Author research page](https://www.patronus.ai/research/financebench), [paper](https://arxiv.org/abs/2311.11944), [repository](https://github.com/patronus-ai/financebench), [HF](https://huggingface.co/datasets/PatronusAI/financebench).
- Method: financial questions requiring public filing evidence, compare 16 model configurations on 150 cases, manually review 2,400 answers. One GPT-4 Turbo retrieval setting answered incorrectly or refused on 81% of that sample. Do not present it as today's failure rate. Full corpus not necessarily openly downloadable: public sample 150.
- Data includes question, answer, source filing/evidence. License requires direct verification; third-party references indicate noncommercial terms, so prefer self-authored invoices for the submission unless terms explicitly permit use. Source filings may carry separate rights.
- Gap: structural citation checking, numeric units, fiscal period validation, explicit insufficiency and arithmetic recomputation. Not a financial-advice product.

### P12 — RAGTruth (ACL 2024)

- [Proceedings](https://aclanthology.org/2024.acl-long.585/), [data/code](https://github.com/particlemedia/ragtruth).
- Method: collect generated RAG outputs with detailed hallucination span annotations; fine-tune a smaller detector and compare to prompt-based detectors. Authors report competitive detection relative to larger prompted models; exact scores not verified here. Corpus approximately 18,000 responses according to paper abstract/full-text search. Check actual pinned files and license.
- Limitations: detection annotations on generated text, not automatic proof of source authority, access rights or table arithmetic. Domain and model distribution have shifted since collection.
- Gap: independent typed verification for a narrow workflow; use both unsupported-span and task-level correctness, avoid training/test leakage.

### P13 — OmniDocBench (CVPR 2025)

- [Publication](https://ieeexplore.ieee.org/document/11091844/), [benchmark](https://github.com/opendatalab/OmniDocBench).
- Method: diverse PDF page categories, detailed layout/text/formula/table annotations and evaluation; compare parsing models by structure and text recognition. Nine document sources described in paper. Repository has active 2026 leaderboard updates; exact version-specific score table not extracted. Benchmark is not equivalent to a business decision task.
- Data: page-level JSON with element categories, spatial boxes, table content and reading order. Check dataset vs evaluation-code rights and individual source rights. Use small page subsets and do not commit PDFs to public repository without permission.
- Gap: combine parsing with field evidence and review; evaluate on actual target script and layout, not a generic overall score.

### P14 — FinMRAGBench (Findings ACL 2026) and T²-RAGBench (EACL 2026)

- [FinMRAGBench paper](https://aclanthology.org/2026.findings-acl.187/), [code/data](https://github.com/sqyangit/FinMRAGBench); [T²-RAGBench](https://t2ragbench.demo.hcds.uni-hamburg.de/).
- Method: evaluate retrieval and reasoning over financial text with tables/visual structure. The second resource explicitly combines textual and tabular information. Exact sample counts, metrics and results not extracted; retrieve official tables if these become base papers.
- Gap: enforce evidence pointers and calculation verifiers; public data links do not resolve licensing, source document terms or cost. Use synthetic financial-like records as a fallback.

### P15 — RouteLLM: Learning to Route LLMs with Preference Data (2024)

- [Paper](https://arxiv.org/abs/2406.18665), [repository](https://github.com/lm-sys/RouteLLM).
- Method: learn which of two models should answer using preference signals; vary threshold to trade cost and quality. Authors report up to 85% cost reduction while retaining 95% of GPT-4 performance in selected benchmark settings. Not a universal guarantee or current Bedrock price comparison.
- Availability: code, pretrained router options, model-serving interface; verify licenses and dependencies, model availability and calibration set. Benchmark preference scores are not exact business-task validation.
- Gap: task-specific verifiers and risk-adjusted escalation budget rather than a new general-purpose router.

### P16 — LLMRouterBench (2026)

- [Repository](https://github.com/ynulihao/LLMRouterBench), [preprint](https://arxiv.org/abs/2601.07206) (ID corroborated by repository ecosystem, full paper not reopened).
- Method: standardized multi-model router evaluation across diverse model pools, task datasets, performance and cost. Repository reports top methods with up to 4% performance gain and 31.7% cost savings in its stated setup. Verify the exact reference baseline and metric before quoting in submission.
- Gap: task outcome verification, escalation and measured per-task cost in a tiny model pool; full benchmark is too large for the competition. Check licensing and provider terms.

### P17 — Counterfactual explanations for unsatisfiable producer/consumer problems (2025)

- [Institutional record](https://cora.ucc.ie/items/c2eaaadb-5827-4235-b6d9-99a8b3f9152e), [DOI](https://doi.org/10.4230/LIPIcs.ExCoS.2025.1), [CP-SAT docs](https://developers.google.com/optimization/cp/cp_solver/).
- Method: explore constraint conflict explanations and relaxations to help a user recover feasibility, especially cumulative producer/consumer scheduling. The record describes an interactive closest-feasible objective; exact numerical results not verified. Related research includes automatic core-guided reformulation (AAAI 2024, Kevin Leo et al.).
- Gap: practical user-facing workflow where relaxation is explicit, verified and approved. Synthetic constraints suffice for a reproducible test; do not claim an existing solver algorithm as new.

### P18 — Medium Scale Benchmark for Cricket Excited Actions Understanding (CVPR Workshops 2024)

- [Author publication](https://imlab3797.github.io/publications/2024-crkt-act/), [paper HTML](https://openaccess.thecvf.com/content/CVPR2024W/CVsports/html/Hussain_Medium_Scale_Benchmark_for_Cricket_Excited_Actions_Understanding_CVPRW_2024_paper.html), [data/code](https://github.com/Altaf-hucn/Cricket-Excited-Actions-Benchmark).
- Method: cricket-specific action understanding benchmark developed with cricket players; compare action recognition methods. Exact class counts and accuracy table not verified here; read paper for a frozen task specification. Broadcast or curated footage may differ substantially from amateur phone videos. Data/footage licensing is unresolved; do not redistribute until verified.
- Gap: event proposal and scorer review in unedited amateur clips; time interval accuracy is not the same as clip classification accuracy.

### P19 — SAM 2: Segment Anything in Images and Videos (2024)

- [Repository/model checkpoints](https://github.com/facebookresearch/sam2), [paper](https://arxiv.org/abs/2408.00714) (paper ID linked from repository ecosystem).
- Method: promptable visual segmentation with temporal memory for video. Repository includes per-checkpoint benchmark metrics and example inference. Exact table values depend on model/config; no numerical comparison asserted. Code and model checkpoints Apache 2.0; fonts and third-party assets separately licensed.
- Limitations: tracking/masks are not event semantics, object identity can drift, video inference costs memory. Test a tiny checkpoint on bounded clips; a small laptop GPU may need downsampling and frame caps. No GPU access assumed.

### P20 — HD-EPIC: A Highly-Detailed Egocentric Video Dataset (CVPR 2025)

- [Paper](https://arxiv.org/abs/2502.04144), [project/terms](https://hd-epic.github.io/site/), [Bristol data](https://data.bris.ac.uk/data/dataset/3cqb5b81wk2dc2379fx1mrxh47).
- Method: richly annotated unscripted cooking videos with digital twins and multiple modalities; evaluation includes action/sound recognition and long-term segmentation. Reports 41 hours, nine kitchens, 69 recipes, 59K fine-grained actions, 51K audio events and other object annotations. Exact recognition scores not extracted.
- License: project says CC BY-NC 4.0 for datasets/benchmarks. Prize competition use is not automatically noncommercial; seek clarification or avoid. Use consented self-recorded clips and weighed ingredients instead.
- Gap: evidence-backed recipe reconstruction and explicit measurement uncertainty in Indian informal cooking, not generic action recognition.

### P21 — IndicVoices (Findings ACL 2024)

- [Paper abstract](https://arxiv.org/abs/2403.01926), [code](https://github.com/AI4Bharat/IndicVoices), [current dataset card](https://huggingface.co/datasets/ai4bharat/IndicVoices/blob/main/README.md), [IndicConformer](https://ai4bharat.iitm.ac.in/areas/model/ASR/IndicConformer/).
- Method: collect spontaneous, read and conversational Indian-language speech across diverse speakers/districts. Original 7,348 hours, 16,237 speakers, 145 districts and 22 languages; card updated to 23.7K hours, 51K speakers, 400+ districts. Different releases, not contradiction. Exact ASR WER table not extracted; task-specific code-mix and critical slot performance unknown.
- Dataset card CC BY 4.0; access may require authentication/agreement. Model publisher describes MIT license. Verify pinned model weights and dependencies. Download only needed languages and samples, not whole corpus. Consent and attribution are required; do not infer speaker identity.
- Gap: operational field accuracy with evidence and repair UI, not merely replacing one recognizer with another.

### P22 — Patram-Bench (ICDAR 2026 project) and IndicOCR (2026)

- [Patram-Bench](https://patrambench.github.io/), [Bodhan/AI4Bharat IndicOCR](https://ai4bharat.iitm.ac.in/blog/bodhan-ocr/), [Sarvam vendor benchmark](https://www.sarvam.ai/blogs/sarvam-vision-2-1), [Sarvam HF benchmark](https://huggingface.co/datasets/sarvamai/indic-ocr-bench).
- Patram project describes 52,607 documents, 2.4M QA annotations, 23 languages, 52 tasks and 13 domains; combines OCR/layout/KIE and reasoning evaluation. Release status of particular subsets and license remain unverified. IndicOCR reports Indian printed and handwritten document parsing. Sarvam's 6,909-example comparison covers 22 Indic languages plus English; vendor-reported accuracy is not independent, and benchmark conditions need checking. Do not present OCR support as identical across AWS APIs.
- Gap: compare engines by critical field fidelity on a small self-authored task and retain visual evidence. Verify any commercial OCR credits, terms and actual regional AWS capabilities.

### P23 — Environmental and mobility resources (2024–2026)

- [ORDDC 2024 data](https://orddc2024.sekilab.global/data/) references [RDD2022](https://doi.org/10.6084/m9.figshare.21431547.v1), an image dataset including India; [India Flood Inventory](https://zenodo.org/records/16994648) covers events through 2023. These are datasets, not verified live civic APIs. Their sample and license details need direct review before use. RDD labels can support detection/classification, not live route safety or duplicate ticket identity; flood inventory is historical, not road passability.
- [ERA5 point time series](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels-timeseries) provides historical weather estimates; [Indian Railways operational update](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2239700&lang=1&reg=3) documents mitigation. No linked historical train delay outcomes confirmed. Exact prediction paper not selected; no fabricated accuracy.

## 2. Dataset access and license gate

| Data | Public resource | Rights evidence | Practical starting subset | Status |
|---|---|---|---|---|
| RCAEval | [HF](https://huggingface.co/datasets/phamquiluan/RCAEval) | HF card MIT; pin originals | 30–60 cases with metrics/available logs | Public card, bytes untested |
| AgentRx | [HF](https://huggingface.co/datasets/microsoft/AgentRx) | CC BY 4.0 card | 30–50 traces, if raw inputs available | Version discrepancy to resolve |
| AgentDojo | [GitHub](https://github.com/ethz-spylab/agentdojo) | Inspect license for selected revision | 20 clean and paired test scenarios | Public code; execution untested |
| PrivacyLens | [HF](https://huggingface.co/datasets/SALT-NLP/PrivacyLens) | Code MIT; data terms verify | 40 synthetic/approved scenarios | Data terms unresolved |
| FinanceBench | [HF](https://huggingface.co/datasets/PatronusAI/financebench) | Potential noncommercial restriction; confirm | 30 approved cases or synthetic invoices | Conditional |
| RAGTruth | [GitHub](https://github.com/particlemedia/ragtruth) | Check corpus terms | 50–100 responses | Conditional |
| OmniDocBench | [GitHub](https://github.com/opendatalab/OmniDocBench) | Separate code/source-page rights | 30 pages of permitted classes | Conditional |
| CEA | [GitHub](https://github.com/Altaf-hucn/Cricket-Excited-Actions-Benchmark) | Footage rights unresolved | Owned amateur clips preferred | Conditional |
| HD-EPIC | [Project](https://hd-epic.github.io/site/) | CC BY-NC 4.0 | Research reading only until permission | Restricted for reuse |
| IndicVoices | [HF](https://huggingface.co/datasets/ai4bharat/IndicVoices) | CC BY 4.0 card | 50 clips per target language, if allowed | Access/download untested |
| Patram | [Project](https://patrambench.github.io/) | Not verified | 30 approved target documents | Conditional |
| Sarvam Indic OCR | [HF](https://huggingface.co/datasets/sarvamai/indic-ocr-bench) | Not verified | 50 samples per chosen script | Conditional |
| ERA5 | [CDS](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels-timeseries) | Accept dataset terms and attribution | Few points, winter time range | No rail labels |
| RDD2022 | [Figshare DOI](https://doi.org/10.6084/m9.figshare.21431547.v1) | Verify dataset terms | 100 approved images | Conditional |
| India Flood Inventory | [Zenodo](https://zenodo.org/records/16994648) | Verify version/license | Historical regional subset | Not real-time |
| Synthetic constraints/faults/forms | Create during build | Team-owned; no copied private data | 30–100 held-out scenarios | Feasible fallback |

Proposed sample sizes are effort budgets, not statistical sufficiency claims. Reserve a held-out split before any tuning. Public code must include attribution; do not place large or nonredistributable datasets in the submission repo.

## 3. Model and engineering resource register

| Resource | Capability | License/access evidence | Fit and gate |
|---|---|---|---|
| [Nova 2 Lite](https://docs.aws.amazon.com/en_en/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html) | Text/image/video inference | Managed service terms; regional access | Bounded multimedia or structured extraction; verify real invocation/model ID |
| [Bedrock model regions](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html) | Available model/geography mappings | Account and inference profile specific | No assumption that Mumbai supports a model directly |
| [Qwen2.5-VL-3B-Instruct](https://huggingface.co/Qwen/Qwen2.5-VL-3B-Instruct) | Local VLM | Public model card; exact terms must be checked | Estimate memory including visual tokens; quantization and compatible runtime test |
| [SAM 2](https://github.com/facebookresearch/sam2) | Video/image segmentation | Apache 2.0 code/checkpoints | Tiny model, bounded frames; not event classifier |
| [IndicConformer](https://ai4bharat.iitm.ac.in/areas/model/ASR/IndicConformer/) | Indian ASR | MIT per publisher | Test actual selected checkpoint and code-mix |
| [Strands](https://github.com/strands-agents/harness-sdk) | Agent harness/tools | Apache 2.0 | Restrict tool set, loops, credentials; no unrestricted shell |
| [Cedar](https://github.com/cedar-policy/cedar) | Policy evaluation | Apache 2.0 | Independent deterministic authorization; not a complete privacy system |
| [CP-SAT](https://developers.google.com/optimization/cp/cp_solver/) | Integer constraint solver | OR-Tools repository terms to verify | Native CPU worker; timeout and feasible vs optimal status |
| [Presidio](https://github.com/microsoft/presidio) | PII detection/redaction | Repository redirects; inspect canonical version license | Baseline, not complete anonymization |
| [Transcribe language matrix](https://docs.aws.amazon.com/transcribe/latest/dg/supported-languages.html) | ASR | Service-specific language features and billing | Verify batch/stream and needed language; local fallback |
| [Textract languages](https://docs.aws.amazon.com/id_id/textract/latest/dg/supported-languages.html) | Document extraction | Service-specific API support | Do not assume all Indian scripts or features |

## 4. Reproducibility and research integrity checklist

1. Record exact paper version/DOI, dataset revision, retrieval date, license text and attribution.
2. Read the full relevant paper including results tables, limitations and baselines during candidate-specific validation; avoid treating abstract as replication.
3. Obtain allowed small sample; verify shape, labels, missing fields and checksum; record manifest without sensitive values.
4. Partition by user/document/session/service or time as appropriate; duplicates and label-bearing filenames must not enter model input.
5. Establish simple and strong baselines; compare on identical examples, hardware and budget. For stochastic systems use repeated trials with pinned configs.
6. Keep evaluator independent of candidate model where possible. Report numerator/denominator, mean or median, variation, uncertainty and failure cases; do not claim significance from a tiny pilot.
7. Save raw predictions and decision traces only when permitted; log token counts/latency and separate local vs real AWS runs. Synthetic labels must be conspicuous.
8. For media, secure recording consent and use owned content; no redistribution of benchmark assets without rights. No real personal credentials or customer information.
9. Freeze evaluation before demo tuning. A successful demo is not a generalization result. Include limitations in submission.
10. All actual project-specific experiments start during authorized window, unless organizers explicitly permit otherwise. The register is research/planning only.
