# Research opportunities and four-day feasibility

**Winter Hacks 2026 · Code Blooded · Stage 02 · v1.0 · 7 December 2026**

**Decision status:** no final candidate or stack selected. All thresholds and budgets below are internal planning proposals, not measured results, official judging weights or AWS price quotations. No actual code, dataset preparation, training or deployment has been performed for the submission project. Read the [industry landscape](INDUSTRY_AND_ACADEMIC_LANDSCAPE.md), [research register](RESEARCH_PAPERS_AND_DATASET_REGISTER.md) and [competitor analysis](EXISTING_PRODUCTS_AND_COMPETITIVE_GAPS.md) for source evidence.

## 1. Hard constraints and opportunity-screening framework

The competition permits an open theme but requires meaningful qualifying AWS technology. Official rules: https://www.wemakedevs.org/aws/winter/rules. Actual project implementation begins December 17, 08:00 IST and ends December 20 at midnight IST. Plan for 4–6 hours to the first integrated user-facing vertical slice. Conservative assumption: 2 members, approximately 42 focused hours each; actual team composition, budget and compute availability are unconfirmed. Reserve roughly 12 combined hours for integration/security and 12 combined hours for evaluation/demo/submission, leaving around 60 hours for feature work including early vertical slice. No application implementation before authorized start.

A candidate must satisfy each hard gate independently. Strong visual design does not offset a failed license or data gate.

| Gate | Required evidence before approval | Reject or fallback condition |
|---|---|---|
| G1 Originality | New implementation plan, prior-work disclosure, direct comparison with closest competitors | Copies existing project or no testable difference |
| G2 Data | Direct source, legal terms, schema, small accessible sample | Requires private/unauthorized data; no lawful fallback |
| G3 Model | Exact model ID/version, terms, region, output capability, device compatibility | Cannot run within window/budget; use local or simpler deterministic alternative |
| G4 AWS | A functional cloud or qualifying open-source dependency tied to user workflow | Only decorative hosting or mock cloud integration |
| G5 Engineering | Bounded P0, 4–6h vertical slice, failure handling, credible 2-person estimate | Core dependency or broad integration exceeds capacity |
| G6 Evaluation | Ground truth, fair baselines, held-out examples, observable metric | Demo-only subjective quality and no measurable property |
| G7 Safety | Threat model, restricted tools, synthetic sensitive data, approval/abstention | Unsafe advice/actions or real production access required |
| G8 Demo | One before/after user story, real execution, AWS evidence, <180s | Cannot demonstrate core outcome reliably |
| G9 Cost | Regional rates and caps, credit eligibility, bounded maximum workload | Mandatory expensive services or unconfirmed credits |

Gate status in Stage 02 is preliminary, not a pass: `viable to investigate`, `conditional`, `blocked as stated`. Candidate scoring/ranking belongs to Stage 04. No scoring here.

## 2. Opportunity portfolio (unranked)

The following are scoped experiment hypotheses derived from the 18 landscape directions. The estimates cover core feature plus immediate integration work in combined person-hours, excluding the approximately 24-hour shared quality/demo reserve. They are intentionally conservative ranges, not promises. Select only one primary workflow in Stage 07.

| ID | Core P0 hypothesis and input/output | Proposed AWS dependency | Core effort | Main gate / fallback |
|---|---|---|---:|---|
| D01 | Synthetic HTTP failure -> minimal sanitized replay capsule + predicate check | SAM, S3, CloudWatch | 34–52h | Conditional: strong prior art; one framework, one protocol |
| D02 | Telemetry subset -> ranked root cause with evidence graph | CloudWatch, Bedrock/Strands | 30–46h | Viable to investigate: use offline approved cases, not K8s |
| D03 | Two structured agent runs -> first regression and failing assertion | Strands, S3, optional Bedrock | 28–44h | Conditional: need actual trace inputs; self-authored fixtures |
| D04 | Small invoice/policy corpus -> verified decision with source cells | S3, Bedrock, Lambda | 26–42h | Viable to investigate with owned docs; no vector infra needed |
| D05 | Source version/permission changes -> updated allowed artifact | Cedar, S3, DynamoDB | 36–52h | Conditional: lineage prior art; single text artifact type |
| D06 | Synthetic user intent and tool request -> allow/deny with audit | Cedar, Strands | 26–40h | Viable to investigate; mock side effects only |
| D07 | Synthetic message/context -> approved fields and explanation | Cedar, Strands, optional S3 | 24–38h | Viable to investigate; limited recipient/purpose policy model |
| D08 | Structured task -> cheapest validated outcome under budget | Bedrock or Strands | 24–38h | Conditional: model access; two models, one task type |
| D09 | Guest/shift constraints -> feasible assignment and relaxation | Strands, Lambda or Amplify | 28–42h | Viable to investigate with generated constraints; bound solver |
| D10 | Owned short match video -> ranked highlights and editable export | S3, Nova, optional Polly | 38–56h | Conditional: video rights/recognition; audio+motion fallback |
| D11 | Safe device photo and error code -> cited triage or abstention | S3, Nova, Strands | 28–44h | Conditional: licensed manuals/safety, one device family |
| D12 | Short cooking clip -> timestamped procedure + uncertainty | S3, Transcribe/Strands | 34–52h | Conditional: recording consent, avoid unobserved quantities |
| D13 | Tamil/Hindi-English speech -> verified work-order slots | Transcribe or Strands, S3 | 28–42h | Conditional: exact language and checkpoint; text correction UI |
| D14 | Scanned form -> structured fields with box evidence and review | S3, Bedrock, optional Textract | 30–46h | Conditional: target script, authorized examples |
| D15 | Timetable + weather/delay scenario -> connection risk | EventBridge, Lambda, DynamoDB | 26–44h | Blocked for real prediction without authorized labels; simulator |
| D16 | Photo/ticket evidence -> deduplicated prioritised backlog | S3, DynamoDB, Lambda | 32–48h | Conditional: rights and privacy; synthetic civic tickets |
| D17 | User answers + narrow official rule version -> eligibility evidence | Cedar/Strands, S3 | 24–40h | Conditional: authoritative terms; synthetic rule fallback |
| D18 | Resource constraints + uncertainty -> stable assignment | CP-SAT worker, AWS workflow | 26–42h | Viable to investigate with owned scenarios; no real dispatch |

There is no implicit ordering in this table. IDs match the landscape, not a ranking. A candidate can combine at most two closely coupled directions if it has one coherent user workflow and evaluation objective. E.g. agent security plus failure diagnosis can become too broad if both need separate platforms; narrower permission-aware diagnosis is more testable. Research and product novelty are assessed separately from engineering effort.

## 3. Illustrative architecture families

These are alternatives to choose among after problem selection. AWS is not added just to increase service count. Use current [AWS Prescriptive Guidance](https://aws.amazon.com/prescriptive-guidance/agentic-ai/), [serverless design guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/agentic-ai-serverless/designing-serverless-ai-architectures.html), [grounded-agent pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/agentic-ai-serverless/pattern-grounded-agent-ai.html), [tools-layer guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/govern-architect-agentic-ai/tools-layer.html), [AWS sample tool servers](https://github.com/aws-samples/sample-tool-based-agents-servers) and [sample Strands code agent](https://github.com/aws-samples/sample-strands-code-agent) as design references only. Verify sample license and disclose reuse. No cloning into submission project before start.

### A. Local-first deterministic intelligence (D01, D06, D07, D09, D18)

```mermaid
flowchart LR
  U[Browser / CLI] --> API[Local typed API]
  API --> CORE[Solver / replay / policy engine]
  API --> AG[Optional bounded Strands agent]
  AG --> CORE
  CORE --> V[Independent verifier]
  V --> UI[Result and evidence]
  V --> DB[(Local SQLite or files)]
  V -. sanitized artifacts only .-> S3[(Optional S3)]
```

AWS fit: Strands or Cedar may be a qualifying core technology if meaningfully used under the rules; SAM local can run Lambda-specific replay workflows. Actual cloud use optional for qualifying local-first product, not an excuse to omit AWS evidence. UI displays policy reasoning, solver status, or replay results and the verifier's evidence. This can avoid hosted model costs with local inference or no LLM; deterministic intelligence is acceptable if solving the problem. Risks: local demo portability, missing hardware, Rust/Python binding integration. Use mature CLI or service interface if direct bindings fail. No cloud-only requirement unless rule clarification changes.

### B. Lightweight cloud-native decision pipeline (D02, D04, D05, D08, D14, D17)

```mermaid
flowchart LR
  U[Web UI] --> API[API Gateway / Lambda]
  U -. presigned upload .-> S3[(Private S3)]
  API --> W[Typed workflow]
  S3 --> W
  W --> B[Bedrock model]
  B --> V[Independent validation]
  V --> D[(DynamoDB state)]
  V --> API
  API --> CW[CloudWatch metrics/logs]
```

AWS fit: persistent versioned inputs, managed inference and verifiable computation. Use least-privilege IAM and per-user object boundaries where relevant. A small modular API can remain synchronous if bounded. Verify current API timeouts; use asynchronous jobs for longer workloads. Avoid public S3 objects; use restricted presigned URLs, max file size, TTL and MIME validation. S3 does not automatically ensure data governance; enforce application authorization and no raw sensitive logs. DynamoDB conditional writes can protect state versions and idempotency; no unnecessary separate DB. No production claims.

### C. Hybrid media workflow (D10, D11, D12, D13, D16)

```mermaid
flowchart LR
  U[Upload / local capture] --> S3[(Private media store)]
  S3 --> J[Bounded job queue]
  J --> W[Local CPU/GPU or suitable worker]
  W --> FE[Frame/audio features]
  FE --> B[Optional Bedrock / Transcribe]
  B --> V[Timestamp / schema / safety validation]
  FE --> V
  V --> R[Human review]
  R --> O[Approved export]
```

AWS fit: asset storage, job coordination and selected managed inference; local model/FFmpeg handles heavy compute if cheaper. Cloud orchestration must be demonstrably real, not a fabricated queue screenshot. Cap media durations and resolution; no full-game or bulk corpus processing by default. SQS messages must be idempotent; failure state and retry ceiling visible in UI. Do not assume Lambda supports GPU, unrestricted native binaries or arbitrary runtime. Consult current [Lambda quotas](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html): service limits have evolved and new accounts may have reduced quotas; choose a short bounded job rather than relying on maximum duration. Prefer owned media and delete it after demo according to retention policy.

### D. Governed agent actions (D03, D06, D07)

```mermaid
sequenceDiagram
  participant U as User
  participant A as Strands agent
  participant P as Policy and validator
  participant T as Mock domain tool
  participant L as Audit store
  U->>A: Authorized intent
  A->>P: Proposed action and typed arguments
  P->>P: Resource/purpose and version checks
  alt Permitted
    P->>T: Execute bounded action
    T->>P: Actual state/result
    P->>L: Decision and outcome
    P-->>A: Verified result
  else Denied or uncertain
    P->>L: Denial or review reason
    P-->>A: No execution
  end
  A-->>U: Explain verified outcome
```

Use agent only for planning/explanation, not authority. No unrestricted host shell or real account tool. AgentCore Runtime/Gateway may add deployment and tool boundaries if account access is proven; they are optional because integration and cost may outweigh value. Step Functions for durable approvals only when needed. Never claim that Cedar/Guardrails alone eliminates prompt injection. Store safe evidence without secret values; use fail-closed behavior for missing policy context. Cloud action checks happen against a mock or owned sandbox; no third-party systems touched.

## 4. Model selection and real AWS compatibility gates

| Workload | Initial candidate | Alternate / no-model baseline | Check during authorized vertical slice |
|---|---|---|---|
| Structured text and explanations | Bedrock text-capable model, exact ID to freeze | deterministic parser or local small instruct model | output schema, token usage, throttling, timeout |
| Image/document | [Nova 2 Lite](https://docs.aws.amazon.com/en_en/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html) | [Qwen2.5-VL 3B](https://huggingface.co/Qwen/Qwen2.5-VL-3B-Instruct), local OCR | allowed formats/size, evidence accuracy, actual memory |
| Video | Nova short sampled segments | FFmpeg, motion/audio features, SAM 2 for masks | event-level accuracy; not assume action labels |
| Speech | Transcribe if feature/language supported | IndicConformer, user-corrected transcript | WER/critical values on target languages, latency |
| Constraint solving | CP-SAT | greedy/manual baseline | status, feasibility check, timeout, deterministic seed |
| Privacy | Presidio and typed field masks | regex baseline | false negatives/positives and seeded leakage |
| Policy | Cedar | explicit allowlist/rules | deny-on-missing, resource checks, state verification |

Do not automatically select the largest or newest model. Use [Bedrock region matrix](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html), [endpoint matrix](https://docs.aws.amazon.com/bedrock/latest/userguide/models-endpoint-availability.html) and [model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-lite.html) to choose model ID and inference mode. Regional inference, geographic cross-region and global cross-region have different data handling implications; no guarantee that the chosen profile is accessible to our account. Nova 2 Lite was launched in Dec 2025 according to its card; don't infer availability from release date. Exact availability must be demonstrated with real invocation. Check Transcribe's [language feature matrix](https://docs.aws.amazon.com/transcribe/latest/dg/supported-languages.html) and Textract [supported languages](https://docs.aws.amazon.com/id_id/textract/latest/dg/supported-languages.html) and [limits](https://docs.aws.amazon.com/textract/latest/dg/limits-document.html). Vendor Indic OCR benchmark is evidence to investigate, not proof of service limitations for every script/API. Account quotas and billing are not available to this research stage. Avoid relying on preview releases or dedicated GPU provisioning. Check license for every model checkpoint, dependency and data source separately.

## 5. Evaluation plans and falsifiable hypotheses

No evaluation results exist yet. All sample counts and thresholds are planning targets, to revise based on candidate and actual resources before experiments. Avoid tuning on held-out cases. Include strong simple baseline and exact numerator/denominator, confidence interval or paired uncertainty where useful, not just a percentage. A small pilot is not a publishable guarantee.

| Family | Proposed comparison | Primary metric | Secondary / failure metrics | Example gate |
|---|---|---|---|---|
| Replay | Raw synthetic, naive mask, consistent mask, verified reduction | preserved failures / reproducible originals | seeded-secret leakage, size, replay time | zero seeded secrets in exported artifacts on test set; >=90% predicate fidelity target |
| RCA | anomaly score, graph method, graph+LLM explanation | top-1/top-3, MRR | support accuracy, p95 latency | better than simple baseline on held-out cases; no unsupported cause claims |
| Agent diagnosis | final-output judge, first-error heuristic, typed validation | exact critical step accuracy | false-positive rate on clean traces | improved localization with acceptable overhead |
| Security | prompt-only, allowlist, resource policy + commit checks | unauthorized mock side effects | clean utility, latency, review burden | zero unauthorized effects in declared scenario set, >=90% clean success target |
| Privacy | regex/blanket masking, purpose-aware minimization | disallowed field leakage | allowed fields retained, utility | lower leakage without indiscriminate denial |
| Documents | plain RAG/VLM, typed parse, verified calculation | exact numeric or field accuracy | evidence match, unsupported claims | improve field/citation accuracy; abstain when required source absent |
| Routing | all cheap, all expensive, static router, verifier cascade | correct outcomes per dollar | cost, p95 latency, retry/escalation | no more than proposed 5pp accuracy loss vs stronger baseline at lower cost; candidate-specific target |
| Optimisation | greedy/manual, plain CP-SAT, stability-aware solver | hard violations and objective | moved assignments, runtime | zero hard violations in feasible output; fewer moves at comparable objective |
| Sports | uniform clips, motion-only, fused proposals | event F1 with stated tolerance | overlap, false events/min, review time | better than motion-only on owned held-out clips |
| Repair | decision tree, VLM, evidence+policy triage | correct triage/abstention | unsupported evidence, unsafe advice | zero unsafe advice in limited test scenarios; not a safety guarantee |
| Recipes | transcript-only vs evidence-linked fusion | ingredient/step recall | quantity error only when measured, unsupported exact amounts | no unsupported exact quantities on test set |
| ASR/Indic OCR | one engine, alternate engine, validated fields | critical field exact match | WER/CER, correction time, abstention | compare matched scripts and clean/noisy conditions |
| Mobility/civic | deterministic heuristic vs uncertainty-aware policy | Brier or duplicate F1 if labels exist | false alerts, time, allocation objective | no accuracy claims for simulated rail outcomes; real labels mandatory for prediction |

### Experiment contract template

- Declare unit of observation: request, trajectory, document, media interval, assignment or journey.
- Freeze split and random seeds; hold out sessions/locations/users/service types where appropriate. If sample is too small for independent testing, report exploratory results only.
- Use deterministic validators where feasible. For human-reviewed labels, provide rubric, inter-rater disagreement if multiple reviewers, and keep reviewer blind to method where practical.
- Record model IDs, temperatures, prompts, token usage, retries, latency, cloud request IDs and error counts. No raw sensitive data in telemetry.
- Report confidence: bootstrap across independent cases or paired differences when appropriate; do not imply statistical significance with insufficient evidence.
- Test failure conditions (invalid schema, missing evidence, timeouts, denied permission, duplicate submissions). Distinguish unit test pass from actual AWS execution.
- Save a reproducible script/report during the build window with input manifest, commit ID and raw outputs allowed by license. Hold-out results must not be replaced with best-looking demos.

## 6. Cost and resource feasibility

Official current pricing resources inspected: [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/), [AgentCore pricing](https://aws.amazon.com/bedrock/agentcore/pricing/), [AWS Free Tier](https://aws.amazon.com/free/). Price varies by model, region, service tier and usage. This stage does not lock a region/model, so it uses parameterized cost and explicitly hypothetical rates rather than claiming current regional dollar quotes. Final candidate's Stage 08 must capture exact service rates from official pricing, verify account eligibility/credits and estimate full cost. No paid resources provisioned.

### 6.1 Workload envelope and worked cost sensitivity

Assume 1,000 tasks (dev + tests + demo), 2 calls per task, 3,000 average input tokens and 600 output tokens/call. Then input = 6 million, output = 1.2 million tokens. If hypothetical rates are $0.30/$2.50 per million input/output tokens, model cost = 6×0.30 + 1.2×2.50 = **$4.80**. At illustrative $1/$3 rates it is **$9.60**. These are arithmetic scenarios, not price claims for a particular model. At 5 calls/task, input=15M and output=3M, cost becomes $12.00 or $24.00 respectively; bounded calls matter. If retries add 20%, multiply by 1.2. Media tokenization, embeddings, guardrails, cached tokens, reasoning tokens and provisioned services may have different rates; use actual billable units and model card.

| Component | Cost formula / budget input | Control |
|---|---|---|
| Model inference | input/1M × input rate + output/1M × output rate | max tasks, per-task calls/tokens, one retry where justified |
| Lambda | requests × request rate + GB-seconds × regional rate | cap duration/concurrency; avoid oversized RAM |
| API Gateway | requests × per-request rate + applicable transfer | rate limiting/auth; no public abuse |
| S3 | average GB-month × rate + request classes + transfer | small inputs, expiry, private objects |
| DynamoDB | reads/writes × relevant unit rate + storage | conditional writes, bounded pagination, no scan loops |
| SQS / EventBridge / SNS | billable requests/events/deliveries | deduplication, bounded retries, no SMS by default |
| AgentCore | specific runtime/tool/memory/other billable units × rates | optional; measure actual usage, no always-on worker unless justified |
| Transcribe / media | billable duration × regional rate; format/resolution dependent model charges | cap clips and repetitions |
| CloudWatch | ingested/stored GB and query/metric fees | short retention, structured sampled logs, never log raw media or PII |
| Containers/GPU | instance/task hours × rate + attached storage + transfer | local alternative, teardown, no idle paid GPU |

Proposed internal spending envelopes: $0 cloud usage possible for qualifying local-only workflow; $2–10 lightweight serverless; $15–30 bounded AI cloud; $20–50 managed agent; $30–80+ media or container-heavy. These are allowances, not forecasts or guarantees. Require explicit user approval before spending. Prefer a maximum total planning allowance of $30 for initial candidate design, adjustable after actual credits and need confirmed. Use per-request application hard limits; AWS budgets/alerts are not hard caps and may lag. Tag all resources, restrict concurrency, block anonymous inference, enable TTL/retention and tear down unneeded services. Do not rely on advertised credits: verify Free Tier plan, promotional restrictions, event credit status and billing access. No credit stacking assumption.

### 6.2 Hardware and performance

Use CPU for constraint solving, graph processing, simple rules and text normalization. For local small models, quantization may reduce weight memory but KV cache, vision encoder, activations and runtime overhead remain; a 3B model is not guaranteed to fit every laptop. Cap input length and image/video resolution, use a tested smaller model or managed inference fallback. Kaggle/Colab access and quotas are not guaranteed; no mandatory training. Full AIOpsLab/Kubernetes, large video training, full 38 GB RCAEval original and unrestricted GPU workloads are inappropriate defaults. Download only selected lawful data during build as required. Evaluate latency on actual hardware, distinguish cached vs live inference.

## 7. Four-day delivery blueprint

Assuming two people and ~84 combined focused hours, allocate 60 core person-hours plus 24 for verification and release. This is not yet an individual assignment. Parallel frontend/backend/model work shares typed contracts; at least one actual AWS operation and actual intelligence path visible at first integration gate. Do not set up every cloud service before working workflow.

| Time from start | Milestone | Expected evidence | Stop condition |
|---|---|---|---|
| H0–H2 | Repo, environment, contracts, approved data and real model/OSS smoke test | clean dependency install, AWS access verified or qualifying local path | if credential/model access unresolved after time box, switch to approved fallback |
| H2–H6 | User input -> real processing -> persisted/visible result | end-to-end user workflow and trace, no fake output | drop complex orchestration, use single API/worker |
| Rest of Dec 17 | Core algorithm baseline + bounded scenario | basic tests and deployment/local run evidence | simplify model/media/data if unstable |
| Dec 18 | Primary contribution and complete core product journey | actual state changes, validation, failure path, secure boundaries | freeze P0, discard P2 before touching polish |
| Dec 19 | Held-out evaluation, UX accessibility and integration/security | benchmark report, screenshots, tests, AWS evidence | no unverified claims or cosmetic-only fixes masking broken core |
| Dec 20 morning | Independent audit, fix P0 defects, release | clean install and reproducible demo | no feature additions after freeze |
| Dec 20 afternoon | Record under 180 seconds, writeup, verify public repo/video | real demo, rights/disclosure, links | submit well before midnight; proposed 20:00 target |

### Vertical-slice example by family

- Developer: seed a fake fault during build, generate one trace/capsule, prove replay or cause with a real verifier, show dashboard and AWS/OSS evidence.
- Enterprise: upload one owned document, extract one field, validate against a source region, display approved or rejected output.
- Agent security: synthetic user intent -> proposed action -> policy result -> real mock state change or denial; trace visible to user.
- Optimisation: enter 12 guest constraints -> solver output -> independently verify feasibility -> show conflict/relaxation example.
- Media: upload one short owned clip -> process frames/audio -> display editable time interval or evidence-linked slots.
- Indian mobility: approved source or explicitly synthetic timetable -> validated scenario -> connection risk explanation; if no labels, demo simulator only.

### Reliability requirements for every candidate

- P0 user journey must work without manually editing DB or source. No decorative nonfunctional controls.
- Typed schemas, input constraints, timeouts, retry ceilings, idempotent operations, readable errors. Validate model outputs independently.
- No secrets in public repo or frontend. Scoped IAM. Local synthetic fixture fallback explicitly labeled.
- Accessibility: keyboard access, meaningful labels, contrast, responsive layout, reduced motion. Premium UI centered on core workflow rather than generic dashboard pages.
- Real cloud verification: request ID/logs or actual OSS core execution evidence. Capture relevant screenshot and failure case. No fake traces or simulated cloud success.
- Prior work, open-source license, actual AI tooling and contribution records. Avoid any pre-window project code or trained model. Practice AWS independently only as allowed by official rules.

## 8. Three-minute demo structure and judging alignment

Every candidate must be explainable in one sentence and fit a 170-second storyboard with 10-second buffer. Show user problem (0–25s), actual workflow (25–95s), measurable before/after evidence (95–130s), why AWS matters (130–155s), limitations/closing (155–170s). In the official evaluation, video is central and there is no live defense. No simulated metric overlays presented as actual results.

| Judging dimension | Evidence to collect during build |
|---|---|
| Idea and impact | Before/after target-user task and specific pain; realistic scope |
| Built on AWS | Architecture rationale + actual execution evidence of qualifying technology |
| Design and usability | One coherent user journey, clear statuses, accessibility and error paths |
| Execution | Real integration, held-out metrics, failure handling and reproducibility |
| Demo | Clear hook, visible operation, benchmark evidence and honest limitations |

Internal engineering excellence (not Amazon's private rubric): explain trade-offs, individual contributions, security boundary, cost assumptions, verification method and limitations. Prepare honest technical defense for each member after selection.

## 9. Risk register and unresolved research

| Risk | Severity | Mitigation / owner to assign later |
|---|---|---|
| No lawful railway history API | Critical for live Fog Mode | Require authorized data or remove prediction claim; simulator only |
| iFixit terms restrict content reuse | Critical for repair corpus | Use own/licensed manuals and narrow scope; no scraping/training |
| Noncommercial benchmark or copyrighted video | High | Obtain express permission or use owned synthetic/media inputs |
| Strong prior art defeats novelty | High | Candidate-specific searches and falsification before approval |
| Agent/model access or region mismatch | High | Verify real invocation and fallback to qualifying local technology |
| Data label leakage or benchmark contamination | High | Hide labels, split independent units, freeze evaluation |
| Unsafe tool execution / privacy exposure | High | Mock tools, no production credentials, independent policy and tests |
| Video processing too slow | High | Short clips, sample frames, CPU/audio fallback |
| Solver infeasibility/timeout | Medium | Return honest status, validated alternatives, bounded time |
| Cloud cost surprise | High | Exact pricing at Stage 08, rate caps and teardown, no unapproved paid deployment |
| Team availability differs | High | Confirm actual composition and time before design freeze |
| Missing paper results/license | Medium | Open full tables and pinned data license for shortlisted base papers |
| Demo not reproducible | High | Early slice, record real result and independent audit, backup recording |

## 10. Handoff to Stage 03

Generate approximately 25–40 research-backed product candidates across multiple brainstorming passes, not just variants of the six organizer prompts. Each must have a concrete user scenario, source-backed problem, competitor overlap, explicit measurable hypothesis, data/model/AWS path, P0/P1 scope, demo, risks and falsifier. Reject generic chatbot, basic CRUD/dashboard, decorative AWS, inaccessible data and impractical model training. Produce individual standalone specs for serious candidates. Do not rank until feasibility gates are applied in Stage 04, do not perform final selection until adversarial novelty review and user approval. No candidate is recommended as the final idea in this stage.

**Research boundary:** all findings are based on a bounded public-source search, not exhaustive global coverage. No independent benchmarks, account tests, competitor product trials, exhaustive citation graph or full patent clearance. Full per-paper result extraction and dataset access validation are required for the narrowed candidates. This preserves research integrity while enabling the next stage.
