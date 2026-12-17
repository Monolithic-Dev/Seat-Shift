# Winter Hacks 2026 | Official Ideas and Previous Winners

**Team:** Code Blooded · **Version:** 1.0 · **As of:** 2026-12-07 IST · **Stage:** 00 · **Status:** Preliminary evidence, not a ranked shortlist

## 1. Scope and evidence

The official [Winter Hacks idea section](https://www.wemakedevs.org/aws/winter#ideas) and supplied PDF page 2 give six optional prompts and suggested service stacks. They are not tracks or mandatory ideas. The [First Commit winners](https://www.wemakedevs.org/aws/first-commit/projects) and [Environmental Hacks winners](https://www.wemakedevs.org/aws/env/projects) establish previous award outcomes. Four highlighted repositories were accessed and their architecture/README descriptions inspected. These claims are authors' descriptions, not independent execution results. No code from them was reused. Stage 01 will deepen winner/AWS research; Stage 02 will cover literature, datasets and industry; Stage 03 onward will generate, gate and rank ideas. This document deliberately does not select or introduce new candidates.

## 2. Six official suggested ideas

### 01 — Fog Mode

**Problem and official target:** Winter fog can disrupt north Indian rail trips; warn a traveler of a missed connection before departure and suggest an alternative. The hard part is forecasting future delay from present running information. Suggested stack: EventBridge, Lambda, DynamoDB, SNS.

Illustrative workflow: a passenger enters two train legs with a transfer; fresh operational and weather evidence feeds a prediction with uncertainty, then a risk-aware itinerary calculation and notification. This is an explanation of the prompt, not a measured forecast or confirmed API.

| Dimension | Preliminary assessment |
|---|---|
| Required data | Lawful train running status, historic timestamps, route/timetable and station transfer time, visibility/weather |
| Technical core | Temporal prediction, delay propagation, missed-transfer probability and route search |
| AWS fit | Scheduled ingestion (EventBridge), prediction/API (Lambda), state (DynamoDB), alerts (SNS) |
| Hard feasibility gate | Verified accessible railway data and legal usage; weather alone cannot validate railway delay |
| Evaluation | Compare against last-observed delay and historical route median; MAE/calibration, missed-connection recall; split by time, avoid future leakage |
| Demo opportunity | Show connection risk changing after a delay and alternatives with confidence/time evidence |
| Risks | Stale feeds, proprietary endpoints, uncertain train alternatives, misleading guarantees |

Research queue: official rail data access, licensing, timetable availability, historical coverage, baseline models, weather resolution, offline sample limitations. No live railway endpoint or dataset verified in Stage 00. A synthetic replay can test workflow but cannot prove real-world forecast performance. Do not promise booking or connection guarantees.

### 02 — Shaadi Seating Solver

**Problem and official target:** Assign hundreds of wedding guests to tables while respecting interpersonal conflicts, proximity and accessibility requirements. The hard part is fast optimization for a large constraint set. Suggested stack: Amplify, Step Functions, Lambda.

Illustrative workflow: planner uploads a guest list, specifies capacity, family groups, separation and accessibility; solver returns an assignment with conflict/constraint explanations and reoptimizes after edits.

| Dimension | Preliminary assessment |
|---|---|
| Required data | Consented or generated guest identifiers, seating capacity, hard/soft constraints, table geometry |
| Technical core | CP-SAT/ILP or graph-based optimization, objective tradeoffs, infeasibility explanation, incremental changes |
| AWS fit | Amplify UI, Lambda solve/job control, Step Functions only if multi-step work requires it |
| Hard feasibility gate | Solver returns useful feasible assignments or explicit infeasibility within bounded time |
| Evaluation | Random/greedy baseline, hard violations, weighted soft penalties, runtime, assignment stability |
| Demo opportunity | Add an incompatible guest pair or accessibility need, show explanation and revised floor plan |
| Risks | Inconsistent constraints, combinatorial growth, sensitive relationship information, overly broad planning suite |

Research queue: OR-Tools CP-SAT, seating tools, graph partitioning, problem formulation, controlled generated instances, explanations, timeout behavior. Synthetic constraint tests are legitimate when labeled; actual user value requires planner feedback or defensible workflow evidence. An LLM may parse preferences but a deterministic solver should enforce them.

### 03 — Gully Cricket Highlights

**Problem and official target:** Convert casual cricket phone recordings into highlights with sixes and wickets and Hinglish commentary. The hard part is detecting boundaries under poor camera and lighting conditions. Suggested stack: S3, Rekognition, Polly, Lambda.

Illustrative workflow: player uploads match footage, temporal event detector proposes clips, user corrects uncertain segments, service assembles highlights and optional narration. No assumption that generic recognition identifies cricket scoring events.

| Dimension | Preliminary assessment |
|---|---|
| Required data | Lawfully usable amateur cricket footage with temporal labels, event taxonomy, audio consent |
| Technical core | Temporal detection, tracking/action or audio fusion, clip ranking, uncertain event review |
| AWS fit | S3 media, optional Rekognition features, Lambda job dispatch, Polly narration |
| Hard feasibility gate | Data/license and inference cost; test actual model semantics, not generic label claims |
| Evaluation | Event precision/recall/F1, temporal localization error, clip coverage, processing time, comparison to simple motion/audio heuristic |
| Demo opportunity | Upload short footage and view actual clips on a timeline, with uncertain candidates flagged |
| Risks | Long videos, small fast ball, shaky camera, false boundaries, copyright, minors' privacy, narration hallucination |

Research queue: cricket datasets and general sports spotting, action recognition and annotation costs, official Rekognition feature limits, FFmpeg/media processing, short-video runtime. Do not promise match-grade scoring accuracy without evidence; allow manual correction.

### 04 — Andaaz Se

**Problem and official target:** Convert spoken informal cooking instructions into recipes with reproducible amounts. The hard part is resolving vague units such as a handful into grams. Suggested stack: Transcribe, Strands Agents, S3.

Illustrative workflow: cook records steps, system segments speech/actions, extracts ingredients and unit evidence, marks quantities as known/estimated/unknown, requests confirmation, exports structured recipe.

| Dimension | Preliminary assessment |
|---|---|
| Required data | Consented recordings, language/code-switch coverage, ingredient/unit references, actual weight labels if evaluating quantity |
| Technical core | ASR, temporal segmentation, structured extraction, unit normalization, uncertainty and correction |
| AWS fit | Transcribe audio, Strands tool orchestration, S3 artifacts |
| Hard feasibility gate | Accurate unit conversion only where measurement/calibration or reliable source exists |
| Evaluation | WER by language, ingredient/step F1, exact-unit conversion, abstention/correction quality, amount error on weighed examples |
| Demo opportunity | Show a short cooking clip turning into a structured recipe with uncertain quantity explicitly resolved by user |
| Risks | Regional speech, ambiguous measures, privacy, allergies, invented exact weights |

Research queue: multilingual/code-switched ASR, Indian-language resources, recipe parsing, visual scale estimation, transcription pricing/language support. Distinguish transcript-derived quantities from inference; no fabricated precision.

### 05 — Jugaad Fixer

**Problem and official target:** Help users identify an appliance problem and determine whether home troubleshooting is safe or a professional is needed. The hard part is safe decision-making. Suggested stack: Strands Agents, Rekognition, Location Service.

Illustrative workflow: user submits a photo and symptoms; application identifies possible appliance model, retrieves authoritative manual, classifies risk, and provides safe non-invasive guidance or professional escalation.

| Dimension | Preliminary assessment |
|---|---|
| Required data | Manufacturer manuals with usage rights, safe fault taxonomy, consented imagery, verified service-location data if used |
| Technical core | Visual identification, grounded diagnostic retrieval, risk classification, deterministic escalation rules |
| AWS fit | Rekognition where supported, Strands tool retrieval, Location Service for provider discovery |
| Hard feasibility gate | Reliable safety boundary; abstain when fault/model uncertain, no hazardous instructions |
| Evaluation | Identification/grounded answer accuracy, escalation recall, unsafe-guidance rate, citation correctness, review by knowledgeable person |
| Demo opportunity | Contrast benign troubleshooting with a case that escalates rather than guessing |
| Risks | Electrical/gas/mechanical danger, inaccurate diagnosis, service listings, liability, sensitive home imagery |

Research queue: repair manuals, licensing, diagnostic benchmark, safety evaluation and location service limits. Keep scope to low-risk guidance and escalation; no automated hazardous actions. Generic image classification is not verified diagnosis.

### 06 — Bug Time Machine

**Problem and official target:** Reproduce a production crash locally using minimal captured request information while protecting personal data. The hard part is retaining failure-relevant semantics without retaining sensitive content. Suggested stack: SAM CLI, Finch, CloudWatch.

Illustrative workflow: instrument a test application, capture an authorized sanitized incident trace, reconstruct a replay against an isolated environment, show reproduction result and minimal failure-triggering inputs.

| Dimension | Preliminary assessment |
|---|---|
| Required data | Controlled test services, reproducible seeded faults, sanitized request schemas, dependency mocks and environment metadata |
| Technical core | Deterministic/controlled replay, redaction and semantic preservation, dependency/time handling, minimization and failure equivalence |
| AWS fit | CloudWatch telemetry, SAM CLI Lambda replay, Finch containers |
| Hard feasibility gate | Reproduce representative faults and verify absence of seeded sensitive identifiers; never ingest third-party production data without authorization |
| Evaluation | Failure reproduction rate, leakage detection, minimization size/time, false reproduction, baseline naive redaction/replay |
| Demo opportunity | Trigger controlled bug, show original vs sanitized trace, reproduce locally and compare outcome |
| Risks | Hidden nondeterminism, auth token leakage, side effects from replay, existing observability competition |

Research queue: OpenTelemetry, record/replay research, failure minimization, existing session/traffic replay and debugging products, local emulator fidelity, privacy metrics. Replay only in isolated authorized environment; block external writes. Do not claim anonymization guarantee from string masking.

### Cross-idea feasibility questions (not ranking)

| Prompt | Primary unresolved dependency | Evidence to obtain later |
|---|---|---|
| Fog Mode | Railway data rights and history | Accessible licensed source and timestamped sample |
| Shaadi | Constraint solver behavior | Bounded runtime, feasible/infeasible cases |
| Gully Cricket | Domain-labeled video | Usable footage and event baseline |
| Andaaz | Quantity evidence | Weighed reference and speech data |
| Jugaad | Safety and documentation | Authoritative evidence and escalation tests |
| Bug Time Machine | Privacy vs reproduction | Controlled fault and leakage benchmark |

All six remain open. No numeric scores, novelty judgments or gate passes assigned. The table identifies dependency classes only.

## 3. Prior Bharat Builds Tour events

First Commit: 17–20 September 2026, online with optional Bangalore build day. Environmental Hacks: 8–11 October 2026, online with optional Delhi build day. Their prizes/categories and submission rules are historical; do not assume they apply to Winter Hacks.

### First Commit — complete public award roster

Source: [official winner listing](https://www.wemakedevs.org/aws/first-commit/projects). Links for repository/live deployment are on that listing. Only highlighted repositories and JunkSnap were opened; other projects below are roster-level evidence.

| Recognition | Project | Official award | Public evidence |
|---|---|---|---|
| First, Ship It | Suraksha | ₹2 lakh + $3,000 AWS credits | [Repository](https://github.com/harshendram/firstcommit-hack) |
| Second, Build It | Beacon Night Shift | ₹1.5 lakh + $2,000 credits | [Repository](https://github.com/Prashant-thakur77/Beacon) |
| Third, Best UI | CampusEvac | ₹1 lakh + $1,000 credits | [Repository](https://github.com/AfreenInnovates/campus), inaccessible in current retrieval |
| Runner-up | Magpie | $1,000 credits | Official listing, code/live links |
| Runner-up | FreshTrace | $1,000 credits | Official listing, code/live links |
| Runner-up | Expressive captions | $1,000 credits | Official listing, code/live links |
| Runner-up | Factcade | $1,000 credits | Official listing, code/live links |

### Environmental Hacks — complete public award roster

Source: [official winner listing](https://www.wemakedevs.org/aws/env/projects).

| Recognition | Project | Official award | Public evidence |
|---|---|---|---|
| Waste/Energy winner | JunkSnap | ₹2 lakh + $2,000 credits | [Repository](https://github.com/Girish-Garg/JunkSnap) accessed |
| Air winner | The Vayu Project | ₹2 lakh + $2,000 credits | [Repository](https://github.com/hrsh-kr/the-vayu-project) |
| Heat/Water winner | WristHeat | ₹2 lakh + $2,000 credits | [Repository](https://github.com/varad-oss/wristheat) |
| Runner-up | Dhuaan | $1,000 credits | Official listing, code/live links |
| Runner-up | Teesri Shikayat | $1,000 credits | Official listing, code/live links |
| Runner-up | Quench | $1,000 credits | Official listing, code/live links |
| Runner-up | ClearSky | $1,000 credits | Official listing, code/live links |

## 4. Four prominently featured winners — preliminary technical analysis

### Suraksha — First Commit winner

[Repository](https://github.com/harshendram/firstcommit-hack) · [Listed deployment](https://suraksha.d2dqtm6sqego9a.amplifyapp.com)

Problem: elderly parent support and appropriate escalation to family without turning private conversations into a surveillance feed. README describes watch/tablet/family web surfaces, consent policy and event-driven escalation. AWS architecture includes Amplify, Cognito, API Gateway, Lambda, Bedrock Nova, Transcribe/Polly, DynamoDB, Cedar, EventBridge and Step Functions. CDK infrastructure, test commands, deployment steps and labeled simulated history appear in repository documentation. This is documented evidence, not a fresh live functional verification.

Preliminary lesson: integrate product workflow with domain-specific consent controls; separate model-generated reasoning from permissioned actions. Do not copy the care companion concept or source. Unknown: actual judge feedback, live usability, independent metrics, full code and commit-window audit.

### Beacon Night Shift — First Commit second place

[Repository](https://github.com/Prashant-thakur77/Beacon) · [Listed deployment](https://6die6lduac6ipxkeg73nxsuvpu0yzkim.lambda-url.us-east-1.on.aws/)

Problem: on-call incidents requiring diagnosis and authorized remediation. Repository describes a voice interface, restricted cloud actions, consent enforcement, verification after changes and source-fix workflow. It documents bounded fault classes, dry runs, explicit escalation, IAM and testing/CI. This is a useful adjacent benchmark for infrastructure and debugging directions. The author's README describes a longer demo film (4:48); Winter Hacks explicitly requires less than three minutes, so do not reuse historical timing. Independent live tests were not run.

Preliminary lesson: small action space with enforceable safety can be more compelling than broad autonomy. Show exact failure and verifiable recovery; do not reproduce the same product or allow agent arbitrary cloud mutations.

### The Vayu Project — Environmental Hacks air winner

[Repository](https://github.com/hrsh-kr/the-vayu-project) · [Listed deployment](https://d3lmq1mze2gup3.cloudfront.net)

Problem: understandable air-quality guidance for places users care about, supplemented by measurement hardware. Repository documents React/MapLibre frontend, Lambda, CloudFront, DynamoDB, Bedrock and Polly, external air/weather sources, shared typed contracts, deterministic core rules, Bluetooth sensor and cleaner prototype. Documentation includes claims, cost, safety, agent boundaries, as-built status, smoke checks, design and contribution records. Bedrock is described as wording grounded facts rather than taking actions. No independent hardware, data quality or live deployment verification.

Preliminary lesson: data provenance, testable rules, grounded explanations and documented limitations can strengthen trust. Hardware complexity should be optional unless essential.

### WristHeat — Environmental Hacks heat/water winner

[Repository](https://github.com/varad-oss/wristheat) · [Listed deployment](https://vvs0o13cs4.execute-api.ap-south-1.amazonaws.com)

Problem: detect possible heat strain in wearers and escalate to supervisors. Repo describes wearable ingestion, a deterministic Python physiological risk engine, DynamoDB, Lambda/API Gateway, Step Functions escalation, SNS/Polly and optional Bedrock incident reporting. It documents simulator labeling, golden-value testing, CDK assertions, smoke commands, user groups and limits of wearable estimation. Not a medical-device validation; repository explicitly notes estimation limitations. No independent accuracy measurement performed.

Preliminary lesson: strong domain algorithm plus bounded AI assistance, genuine workflow state transitions, simulation labeling and test evidence. Do not make unsupported health claims.

### Other awarded projects: investigation status

CampusEvac official page establishes award and links; repo could not be opened. JunkSnap repository was reachable but not independently audited in this stage. Magpie, FreshTrace, Expressive captions, Factcade, Dhuaan, Teesri Shikayat, Quench and ClearSky are verified award names only. Their exact workflows, architecture, third-party tools, UX, demo and evaluation remain research items; names alone are not evidence of feature implementation. No public judge rationale was established. All-project galleries, non-winners and top blogs should be sampled in Stage 01 via the two official listings. No live websites were interacted with or demos played, and no tests executed. Current repo descriptions may include post-event changes: inspect actual commit history in later analysis, not assume current HEAD matches submission.

## 5. Strategic observations and next questions

Observed facts: both previous events list concrete award winners with public repository and deployment links; the four featured README descriptions show bounded domain workflows, explicit service roles, architecture docs, security/verification mechanisms and test commands. They span consumer support, developer infrastructure and environmental/health-related workflows. Previous prizes and rules differ. These observations support hypotheses, not causal claims about why judges chose them.

| Inferred success factor | Evidence to seek in our eventual product | Counter-risk |
|---|---|---|
| Clear target user and problem | Specific pain, realistic input/output | Overly broad platform |
| One meaningful hard problem | Algorithm/architecture with comparator | Generic wrapper |
| Actual AWS contribution | Visible run and service rationale | Service-logo stuffing |
| Bounded intelligence | Deterministic constraints, abstention, approval | Unsafe or unreliable autonomy |
| Coherent experience | Browser workflow, understandable states | Decorative disconnected pages |
| Strong engineering evidence | Reproducible run, tests, cost, limitations | README claims without execution |
| Recorded narrative | Actual result in 170-second target | Complex explanation without proof |

Stage 01 work: compare these four repo architectures at commit-level where accessible, sample additional awards and non-winners, find actual demo links and public feedback, inspect published as-built evidence, categorize AWS integration depth and practical lessons. Stage 02: current papers, competitors, legal datasets and strong baselines for all serious directions. Stage 03: generate 25–40 substantial candidates including ideas beyond the official prompts. Stage 04: apply feasibility gates and internal scoring. No final product recommendation until competitive intelligence and team approval.

## 6. Sources and limitations

- [Winter Hacks overview and ideas](https://www.wemakedevs.org/aws/winter#ideas), [rules](https://www.wemakedevs.org/aws/winter/rules), [tour](https://www.wemakedevs.org/aws).
- Supplied `About(20261207-164017).pdf`, page 2; all pages visually reviewed in Stage 00.
- [First Commit projects](https://www.wemakedevs.org/aws/first-commit/projects), [Environmental Hacks projects](https://www.wemakedevs.org/aws/env/projects).
- Four highlighted GitHub sources and JunkSnap linked above, accessed 7 Dec 2026. The linked live endpoints are historical references only, not checked for availability.
- No academic novelty search, dataset license validation, full repository audit, live demo verification or quantitative candidate comparison has been performed in Stage 00. This is intentional scope control. No assumptions about private judging or Amazon recruitment criteria.

See [Competition and Winning Strategy](COMPETITION_AND_WINNING_STRATEGY.md) and [AWS Requirements and Resource Analysis](AWS_REQUIREMENTS_AND_RESOURCE_ANALYSIS.md). Stop for Stage 00 approval.
