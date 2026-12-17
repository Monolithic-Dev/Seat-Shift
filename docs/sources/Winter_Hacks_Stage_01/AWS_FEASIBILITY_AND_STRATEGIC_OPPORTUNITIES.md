# AWS Feasibility and Strategic Opportunities

**Winter Hacks 2026 | Code Blooded | Stage 01 | v1.0 | 7 December 2026**

**Status:** decision-support research only. No product selected or ranked, no project code, no infrastructure provisioned. [Technology landscape](AWS_TECHNOLOGY_AND_INNOVATION_LANDSCAPE.md) · [Competitive analysis](PREVIOUS_WINNERS_DEEP_COMPETITIVE_ANALYSIS.md).

## Contents
1. Constraints and assumptions
2. Technology fit matrix and selection gates
3. Architecture archetypes and workload costs
4. Budget management and readiness
5. AWS-native opportunity territories
6. Engineering and delivery strategy
7. Judging evidence and technical defence
8. Risk register, open decisions and Stage 02 handoff

## 1. Constraints and assumptions

The official [Winter Hacks rules](https://www.wemakedevs.org/aws/winter/rules) and [overview](https://www.wemakedevs.org/aws/winter) take precedence over this planning report. Build begins Thursday Dec 17 at 08:00 IST, ends Sunday Dec 20 at midnight IST: 88 elapsed hours. Recorded demo must fit official limit; target 170 seconds. Eight prize teams, interview opportunity separate. Open theme. Qualifying AWS services or OSS must be meaningfully used. No pre-built submission code, project-specific model training or disguised reuse. Prepare only research and plans; clarify any ambiguity with organiser.

Assume two active members for conservative sizing until actual composition confirmed. This does not assign individual responsibilities. Proposed budget for exploration is zero without approval; cost estimates below are hypothetical gross USD, before credits/tax. Project-specific region, datasets, model, architecture and feature scope are unselected. Candidate must be buildable without proprietary data or uncertain preview access.

A two-member team could plan 40–44 focused hours per person over four days (80–88 person-hours total), not 176. This accounts for sleep, meals, context switching, external dependency failures, integration and recording. Four-day product quality is a constrained MVP, not enterprise certification.

## 2. Technology fit and gates

Fit measures time and implementation risk, not official judging weight or idea score. H=high fit for an appropriate workload; C=conditional; L=low default. An advanced technology can be central to a candidate and worth the risk if the team proves its feasibility early.

| Capability | Fit | Estimated focused integration effort* | Gate / fallback |
|---|---|---:|---|
| Direct Bedrock inference | H | 1–3h | Real invocation with approved model profile; typed local/provider fallback |
| Strands single agent | H | 2–5h | Real tool round-trip, tool budget and deny test; direct fixed pipeline |
| Cedar policy | H/C | 2–5h | Allow/deny matrix, validated entity schema; explicit typed policy function |
| Lambda + HTTP API | H | 2–5h | Real endpoint and error response; local SAM or familiar container |
| DynamoDB on-demand | H | 2–4h | Conditional writes, ownership check, access patterns; SQLite locally |
| S3 presigned upload | H | 1–3h | Private bucket, scoped expiry; local object adapter |
| SQS worker + DLQ | H | 2–5h | Duplicate and poison event; synchronous small workload if unnecessary |
| EventBridge Scheduler | H | 1–3h | Scheduled event and bounded retries; manual trigger demo |
| Step Functions Standard | H/C | 3–6h | Actual state transition + timeout/approval; explicit persisted state machine |
| Cognito + JWT | H/C | 3–6h | Signup/login and cross-user denial; restrict demo to single authorised test user |
| Amplify / static CloudFront hosting | H | 2–5h | Public HTTPS build and API routing; local qualifying path if deployment blocked |
| AgentCore Runtime / harness | C | 4–8h | Account/region and runtime call; Lambda/container with Strands |
| AgentCore Gateway/Identity | C | 3–7h | Real scoped tool and identity test; direct functions / application auth |
| AgentCore Memory | C | 2–5h | Prove retention, isolation, deletion; app-owned state |
| OpenSearch / vector search | C | 3–8h | Recall lift vs BM25/simple retrieval; local text/vector index |
| Nova Sonic / realtime speech | C | 5–10h | Actual mic+accent test, streaming credentials; typed UI or batch ASR |
| Rekognition/Textract/Transcribe/Polly | C | 2–6h each | Domain sample and pricing; local or smaller deterministic path |
| ECS/Fargate | C | 4–8h | Real container job, networking and logs; Lambda for bounded workloads |
| EC2 | C | 3–7h | Secure HTTPS, process health, teardown; local container |
| IoT Core + hardware | C | 6–12h+ | Device available and certs; clearly labelled simulator if allowed by problem |
| SageMaker training/endpoints | L/C | 6–12h+ | Data, training duration, quota and budget; pretrained local model |
| EKS | L | 8–16h+ | Only if central to problem and existing proficiency; ECS/Lambda |
| Firecracker | L/C | 8–16h+ | Linux/KVM availability, security; not needed for generic agent |
| Preview services (Greenlight/Gateway) | L | unknown | Confirm access and reliability; stable equivalent must run without preview |

*Planning estimates for one experienced person including minimal integration/smoke test, not full features, evaluation, polishing or measured team velocity. Estimates are not additive because several are mutually exclusive. Choose a narrow subset. Validate with independent practice before event; no application code until start.

### 2.1 Go/no-go checks before recommending a candidate

| ID | Mandatory gate | Evidence required | If missing |
|---|---|---|---|
| G1 | Rules and originality | Actual intended qualifying AWS dependency, legal use and build window | Reject or clarify |
| G2 | Data | Accessible sources, licences, small representative samples and fallback | Reject/revise inaccessible dataset |
| G3 | Compute/model | Region and profile, account plan, practical hardware, expected cost | Switch model or architecture |
| G4 | Engineering | Typed contracts and one vertical slice possible within 4–6h | Narrow scope |
| G5 | Evaluation | Baseline, ground truth or reproducible scenario, metrics | Redesign claim |
| G6 | Demo | Complete user action with observable result and AWS evidence under 170s | Remove optional work |
| G7 | Safety/privacy | Scoped action, least privilege, data rights, bounded claims | Reject unsafe workflow |
| G8 | Cost | Explicit spend owner, limits, teardown and downside estimate | No cloud deployment until approved |
| G9 | Differentiation | Prior-art comparison and falsifiable gap | Refine or reject |

Status: no candidate assessed yet. Gate failure cannot be compensated by high subjective scores.

## 3. Architecture archetypes and cost model

### A. Lightweight real-time / asynchronous serverless

Use when API calls and background processing are bounded. Frontend static SPA on private S3/CloudFront or Amplify → HTTP API/Lambda → DynamoDB + private S3; SQS if jobs are slow, Bedrock only where beneficial. One IaC stack. Logs with short retention. Job records use status, version, tenant, error and result pointer; S3 holds large content. Design idempotent work, retry transient errors only, route permanent failures to DLQ or review.

```mermaid
flowchart LR
 U[Browser] --> H[HTTPS frontend]
 H --> A[API + auth]
 A --> D[(Job table)]
 A --> Q[SQS]
 Q --> W[Lambda]
 W --> S[(Private S3)]
 W --> M[Model / algorithm]
 W --> D
 W --> T[Logs and metrics]
```

### B. Local-first secure/analytic product

Use when source data should stay local, cloud model access is uncertain, or AWS OSS itself provides central capability. Local UI → typed backend → local model or deterministic algorithm → Cedar/Strands or substantive AWS OSS path → local DB; optional AWS sync for consented derived metadata. Show actual policy decisions or tool execution and local/offline behaviour in demo. No AWS bill for purely offline execution, but hardware and model licences/cost still matter. If using non-AWS tools exclusively would remove qualifying AWS use, this is not a valid fallback; ensure functional AWS OSS integration.

### C. Managed agent workflow

Use for tasks requiring real tool choice, session or external integration. AgentCore Runtime/harness, Bedrock, tool gateway or scoped app functions; durable actions outside model control; explicit policy and approval. Optional Memory only when context across sessions required. Do not combine managed harness with a redundant custom orchestration loop unless architecture needs it.

```mermaid
flowchart LR
 U[Authenticated request] --> R[Agent runtime]
 R --> M[Model]
 R --> E[Evidence tools]
 R --> P{Independent policy gate}
 P -->|approve| F[Durable workflow]
 P -->|deny| X[Explain / abstain]
 F --> C[Scoped action + verify]
 C --> A[Audit]
```

### D. Heavy media / ML container

Use for longer video or CV processing, custom native dependencies or model workloads unsuitable for standard Lambda. API creates job and presigned S3 upload → SQS → container task (ECS/Fargate or approved local GPU) → result object/status → UI. Do not assume Fargate provides GPU. Use local GPU or specifically approved GPU compute for GPU inference. Enforce upload size, allowed formats, CPU/memory/time caps, concurrency and cleanup. For a single short media workflow choose a smaller service rather than a general rendering platform.

### 3.1 Worked pricing example: serverless + Ergo (illustration, not a selected stack)

Documented public example rates: Lambda compute $0.0000166667/GB-s and common request rate $0.20/M, HTTP API example $1/M, DynamoDB on-demand example $0.625/M write units and $0.125/M read units, Step Functions Standard US Virginia $0.025/1,000 transitions. These are reference US/example rates, not confirmed Mumbai rates or plan-specific free allowances. Check chosen region and request-size units in calculator. Ergo global on-demand $1/M input, $3/M output. Gross illustrative workload assumes 2,000 user tasks, one inference per task, 3,000 input and 800 output tokens; 12,000 HTTP/Lambda invocations at 0.5GB and 1s; 40k reads, 20k writes (units, not arbitrary item counts); 20k state transitions.

| Component | Arithmetic | Gross USD |
|---|---|---:|
| Model input | 6M × $1/M | 6.00 |
| Model output | 1.6M × $3/M | 4.80 |
| Lambda compute | 12k × 0.5 GB × 1s × $0.0000166667 | 0.10 |
| Lambda requests | 12k × $0.20/M | 0.0024 |
| HTTP API | 12k × $1/M | 0.012 |
| DynamoDB reads | 40k × $0.125/M | 0.005 |
| DynamoDB writes | 20k × $0.625/M | 0.0125 |
| Step Functions | 20k × $0.025/1k | 0.50 |
| **Subtotal** | no free allowances | **11.43** |

Not a complete bill: add storage/requests, transfer, logs, notification, hosting, auth and model features if used. Set an illustrative $5–10 planning reserve for ancillary usage, making $16.43–21.43 before tax; reserve is not a measured rate or guarantee. At three equivalent model calls per task, model portion rises to $32.40 and subtotal to roughly $33.03 with other usage unchanged (likely optimistic). Restrict output and context, avoid repeated full-document prompts. 2,000 tasks with one 3k/800 call cost $10.80 in model inference alone; 20,000 cost $108.00. No paid action authorised by these calculations.

Sources: [Ergo model pricing](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html), [Lambda](https://aws.amazon.com/lambda/pricing/), [API Gateway](https://aws.amazon.com/api-gateway/pricing/), [DynamoDB](https://aws.amazon.com/dynamodb/pricing/), [Step Functions](https://aws.amazon.com/step-functions/pricing/). Recalculate region and model after selection. Do not assume credits cover every line.

### 3.2 AgentCore cost example

[AgentCore pricing](https://aws.amazon.com/bedrock/agentcore/pricing/) lists v2 arm consumption CPU $0.1276/vCPU-hour and memory $0.0169/GB-hour, x86 $0.1505 and $0.0199, Gateway API calls $0.005/1,000. For illustration only, 1,000 sessions at 20s active CPU (1 vCPU) and 60s memory residency (1 GB), assuming these are the billable quantities: CPU 5.56h × $0.1276 = $0.71; memory 16.67h × $0.0169 = $0.28; 5,000 gateway calls = $0.025; subtotal ~$1.01 before model, logs, other tools, memory storage/retrieval, minimum/rounding and idle/runtime behaviour. Actual metering may differ. Browser and Code Interpreter have separate CPU/memory rates; web-answer, memory and evaluations have independent usage. Avoid assuming tool calls free because an SDK is free. For long sessions memory/idle lifecycle and model reasoning dominate.

### 3.3 Architecture budget comparison (planning allowances)

| Archetype | Four-day target envelope before credits | Main uncertainty | Cost containment |
|---|---:|---|---|
| Local OSS, offline | $0 AWS usage possible | Local compute and licensed model availability | No external service calls by default |
| Small serverless, no LLM | $2–10 proposed allowance | Media transfer/logs | Limits, expiry, no idle cluster |
| Serverless + bounded LLM | $15–30 proposed allowance | Multi-step tokens | Per-user quotas, low token ceiling, model fallback |
| Managed agent | $20–50 proposed allowance | Runtime sessions, tool and model spend | Session TTL, step limit, no unnecessary browser |
| Heavy containers/media | $30–80+ proposed allowance | Task duration, storage, networking, GPU | Scale to zero where possible, stop tasks and delete artifacts |

These ranges are internal planning guardrails, not quotes or guaranteed budgets. No account-specific calculation is possible until usage, region and available credit are known. For post-submission hosting, recompute at monthly workload plus idle hours and retention; leave only a safe, rate-limited demo if rules and owner permit. Record all recurring charges and teardown time. If a live link is retained, protect it from public abuse. Avoid NAT gateways, idle RDS/OpenSearch/EKS clusters and unattended EC2 GPU unless justified.

## 4. Account, credits and operational readiness

### 4.1 Separate benefits

- [AWS Free Tier](https://aws.amazon.com/free/) eligible new customer $100 initial + up to $100 earned activities. Free account plan excludes other promotional credits and some services; Paid plan can bill beyond credits and for ineligible services. [FAQ](https://aws.amazon.com/free/free-tier-faqs/) and [plan comparison](https://docs.aws.amazon.com/us_en/awsaccountbilling/latest/aboutv2/free-tier-plans.html).
- [Event credit request](https://www.wemakedevs.org/forms/winter-hacks-credits-request): Stage 00 identified advertised $100/team, subject to organiser process; historical Environmental $25 offer is not Winter credit entitlement.
- [Student Rewards](https://builder.aws.com/content/3I1qkUtKhwU6K1VaGkfYRwtbz3o): training, voucher and up to $30 actual credits at milestones; not interchangeable with cloud credit.
- Workshop sandboxes: temporary learning, service/time restrictions; not guaranteed hosting or unrestricted credentials.

No balances, approval, redemption or plan change verified. Check whether promo redemption requires Paid plan and what services are covered, with explicit account owner consent before accepting financial exposure. Official rulebook takes priority over credit form wording about development timing.

### 4.2 Readiness checklist (before event, unrelated practice only)

| Check | Owner to confirm | Pass evidence |
|---|---|---|
| Team composition and graduation | Team | Actual member count, registration and student verification |
| AWS account plan and owner | Team | Billing screenshot with sensitive details redacted |
| Credits available/expiry/service exclusions | Account owner | Console record, approved budget |
| Region selection shortlist | Infrastructure role | Region service matrix; model inference profile alternatives |
| IAM access | Account owner | STS identity and least-privilege generic practice, MFA |
| Model permissions | AI role | Generic real invocation after cost consent; no project-specific test |
| CLI/runtime/toolchain | Each member | Versions, unrelated hello-world tests |
| Local inference | AI role | Unrelated model memory/latency test, no training for submission |
| Monitoring and cost alert | Account owner | Budget threshold notifications, application-level limit plan |
| Deployment and teardown | Infra role | Unrelated sample deployment and cleanup, if authorised |

Useful read-only generic commands to learn (`aws sts get-caller-identity`, `aws configure list`, `aws bedrock list-foundation-models --region ap-south-1`, `aws bedrock list-inference-profiles --region ap-south-1`, `aws service-quotas list-service-quotas --service-code bedrock --region ap-south-1`). Availability and permissions vary. Never paste identity output, credentials, account ID or private tokens into public demo. These commands were not run against the team's account. Actual deployment, model calls and infrastructure changes require consent and allowed timing. Use [AWS CLI docs](https://docs.aws.amazon.com/cli/), [Service Quotas](https://docs.aws.amazon.com/servicequotas/) and [Bedrock regional model table](https://docs.aws.amazon.com/bedrock/latest/userguide/models-region-compatibility.html).

### 4.3 Proposed runtime cost guards

Per job: default max three model calls, 4–8k input tokens/call and 0.5–1k output unless validated otherwise; hard wall clock timeout and tool step cap; bounded retries only for transient errors; concurrency two to five initially. Token counts and actual spend recorded by model and workflow. Per-user and global daily task quotas. No public unauthenticated access to expensive paths. Pause on abnormal error/spend rate; manually re-enable only after review. Use AWS Budgets and billing alerts as supplementary delayed signals, not guarantees of hard caps. Tag resources `Project`, `Environment`, `Owner`, `ExpiresAt`. Prepare teardown for stacks, S3 versions, ECR images, logs, storage, scheduled jobs, endpoints and retained resources. Never delete unrelated resources or shared account stacks.

## 5. AWS-native opportunity territories (not candidate ideas or ranking)

The next stage should investigate academic and industrial evidence. The following are research questions with architectural leverage, not an idea shortlist. No novelty claimed. A territory is useful only if real problem/data and measurable value are established.

| Territory | Research question | AWS-native leverage | Baseline/evaluation | Risk to investigate |
|---|---|---|---|---|
| Governed AI tool execution | Can independently validated decisions reduce unsafe actions without lowering task success? | Strands + Cedar + scoped tool gateway; trace | Prompt-only policy vs gate; unsafe-call rate, task success, overhead | Prior art and security benchmark validity |
| Evidence-grounded operational workflows | Can users inspect and verify every recommendation against time-stamped data? | S3 provenance + Bedrock + event-driven pipeline | Generic RAG; citation precision, task time | Grounding and access rights |
| Developer reliability and reproducibility | Can minimal safe traces preserve failure semantics for diagnosis? | SAM local, CloudWatch/OTEL, optional replay pipeline | Raw/sanitised logs; reproducibility, leakage, effort | Overlap with Beacon and record/replay tools |
| Cost-aware adaptive inference | Can measurable task difficulty route work to smaller or cheaper models without reducing reliability? | Bedrock profiles, token telemetry, Strands routing | Single model; cost/success and quality | Compare existing router services; avoid thin wrapper |
| Privacy-first local intelligence | Can sensitive data remain local while legitimate workflows still work? | Cedar/Strands local, optional consented S3 sync | Cloud-only or naive redaction; leakage and utility | Actual privacy threat model and small model performance |
| Event-driven anomaly response | Can domain signals drive actionable, reliable decisions under uncertain data? | EventBridge, Lambda, Step Functions | Threshold-only or manual; precision, alert fatigue, latency | External data availability and real labels |
| Multimodal field evidence | Can perception + deterministic checks make reports more useful than image labels? | S3, Nova vision, CV worker, policy | General classifier; evidence correctness, abstention | Dataset access, privacy, hardware burden |
| Multilingual operational accessibility | Can speech/text interaction reliably complete a concrete workflow for underserved users? | Transcribe, Polly, Nova Sonic/Strands, event workflow | Text-only; completion, WER, latency | Accent support, accessibility, microphone reliability |
| Geospatial and temporal optimisation | Can public data improve local planning under constraints? | EventBridge + S3 + Location + deterministic solver | Greedy or static map; regret, constraints, freshness | Data legality, forecast calibration |
| Scientific/analytical reproducibility | Can evidence-rich analysis be replayed and audited cheaply? | S3 artefacts, local DuckDB, Athena, manifest and telemetry | Notebook/manual workflow; reproducibility and time | Existing workflow tools; no unnecessary platform |
| Data/agent governance | Can resource-level access rules propagate to derived outputs? | Cedar, IAM, S3, typed evidence lineage | Static ACL; exposure and utility | Need rigorous threat model, prior art and revocation semantics |
| Resource allocation under constraints | Can operational assignments be improved with explainable optimisation? | Lambda/Step Functions durable dispatch, deterministic solver | Manual/greedy; feasibility, wait time, fairness | Data collection, solver runtime |

Do not automatically prioritise infrastructure because earlier winners include Beacon or because new models excel at coding. Equally investigate Indian consumer and societal problems, accessibility, environmental and enterprise domains. Meaningful AWS use can be orchestration or independent policy enforcement instead of LLM inference. Later candidate documents must establish what is new relative to commercial products, papers, open-source and previous submissions.

### 5.1 What to reject early

- A chat interface around one model with no distinct domain workflow, testable contribution or evidence.
- A nominal AWS integration such as incidental storage or container tooling without substantive role; eligibility may still differ from competitive quality.
- Multi-agent architecture where all agents do the same job and multiply latency/token spend.
- A workload dependent on inaccessible proprietary API, real medical data, unapproved messaging access, costly GPUs or gated preview.
- A high-risk autonomous system performing consequential actions without verification and human control.
- A project whose novelty is identical to an existing winner except for branding, or whose core work cannot be built after the start.

## 6. Delivery strategy

### 6.1 Four-day time plan (IST, proposed)

| Window | Goal | Hard stop / fallback |
|---|---|---|
| Thu 17 08:00–10:00 | Actual repo, contracts, dependency/access checks | If access unavailable, use stable qualifying fallback; no time lost to preview approval |
| Thu 10:00–14:00 | Real UI → API → core logic/model → AWS effect → output | If no vertical slice by 14:00, cut scope and simplify architecture |
| Thu afternoon/evening | Harden primary contract, persistence and integration | Freeze P0 and primary scenario before rest |
| Fri 18 | Central algorithm/agent, data pipeline, primary user journey | By evening baseline and useful integrated result; remove optional roles/features |
| Sat 19 morning | Evaluation cases, security and failure tests | Stop feature addition if baseline cannot be run |
| Sat afternoon/evening | Product polish, accessibility, browser/device verification, AWS evidence | Freeze P0 by evening; unresolved serious defects documented and fixed |
| Sun 20 morning | Independent audit, release freeze, verify portal fields | No architectural rewrite unless essential to safe functioning |
| Sun 20 afternoon | Record and edit demo, upload, public repo/README and writeup | Target 20:00 IST submission, four-hour buffer |

Use 7–8h sleep per night, meals/breaks, realistic focused work. Allocate integration continuously. Proposed per-person focused budget: 12h Thu, 12h Fri, 11h Sat, 7h Sun (42h). Parallel responsibilities use contracts to minimise blocking. No assignment to specific individuals until team confirmed.

### 6.2 Team allocation variants

| Team size | Suggested ownership |
|---|---|
| 2 | A: intelligence/data/backend domain; B: frontend/AWS/deployment. Pair on contract, security, integration and recording; A owns evaluation design, B owns UI checks; cross-review. |
| 3 | A: intelligence and evaluation; B: API/storage/AWS; C: frontend and usability; cross-cutting security and integration shared. |
| 4 | A: intelligence/data; B: backend/AWS; C: frontend; D: integration/evaluation/security and demo; every person owns actual code or verifiable engineering contribution. |

Two-person planning limit: 84 person-hours. Illustrative allocation: 6 foundation/contracts, 12 vertical slice, 18 central innovation/data, 14 user workflow and UI, 8 AWS hardening, 10 evaluation/security, 6 integration/audit, 6 demo/submission, 4 contingency. Tasks overlap in calendar but total person-hours remain bounded. Drop P1 first; no mandatory login/landing page extras unless product needs them. A premium core interaction beats a long list of broken pages.

### 6.3 Quality gates

Each stage must show real execution, not just generated code. First slice: submit a real supported input; backend validates; actual model/algorithm runs; AWS operation visible; output returned and persisted if required; invalid input produces safe error. At least one negative security test and one recovery test. Before demo: 30–100 fixed representative cases when feasible; label synthetic data; report actual measured metrics with sample size and baseline; don't exaggerate statistical significance. UI should show provenance, loading/error/empty/retry states, accessible keyboard and focus, mobile layouts where relevant. Separate tests using fixtures from actual deployment smoke checks.

## 7. Judging and defence

Use internal weights J1 25%, J2 20%, J3 15%, J4 25%, J5 15%; not official. Sensitivity analysis later. Maintain evidence ledger:

| Evidence | Proposed artifact |
|---|---|
| Problem evidence and competitor gap | Research sources and specific before-after user example |
| AWS meaningful integration | Architecture + service traceability + request trace + cost assumptions |
| Domain intelligence | Algorithm description, baseline, labelled tests and limitations |
| Usability | Real browser/screenshots, role-based workflow, accessible state transitions |
| Reliability/security | Allow/deny tests, idempotency, timeout, cross-tenant tests, recovery |
| Individual ownership | Truthful Git history, PRs, actual contribution map, trade-offs |
| Demo | Real workflow and AWS execution, 170s target, public/unlisted YouTube link verified |

Demo storyboard for any selected product: 0–15s problem and user, 15–35s current workflow failure, 35–100s actual working interaction, 100–130s architecture and AWS execution evidence, 130–155s measured outcome and baseline, 155–170s differentiation and conclusion. No mock results presented as live. No credentials or private user information in video. No private Amazon rubric assumed. Winning or interview selection cannot be guaranteed.

## 8. Risks and next steps

| Risk | Likelihood / impact (planning) | Mitigation and trigger |
|---|---|---|
| Model unavailable in chosen region | M/H | Verify account and profile before freeze; switch by Thu 10:00 |
| Promo credit unusable | M/H | Confirm account plan and terms; no spend until approved |
| Preview access denied | H/M | Never put preview on critical path |
| Data API restricted | M/H | Licence and access gate before final idea; lawful offline dataset |
| Agent unpredictable | M/H | Bounded tools, deterministic validator, eval and fixed-pipeline fallback |
| Integration delayed | H/H | Early vertical slice, narrow feature scope |
| Public demo abuse | M/H | Auth/limits/concurrency, synthetic data, disable expensive routes |
| UI looks polished but broken | M/H | Real end-to-end tests, interaction inventory and browser evidence |
| Weak novelty | H/H | Deep research stage, competitor matrix, adversarial gap validation |
| Hardware unreliable | M/H if required | Confirm equipment, labelled simulation, choose software when sufficient |
| Deadline and recording | M/H | Freeze Sat, Sun recording, submit by internal target |
| Post-event AWS costs | M/H | Teardown checklist, retained demo budget and owner approval |
| Originality ambiguity | M/H | Written clarification, no actual project implementation before start |

### Decisions established for Stage 01

- Adopt evidence-first engineering as a proposed decision filter; no service count objective.
- Treat direct inference, Strands, conventional serverless and local OSS as feasible building blocks, not selected stack.
- Treat gated previews as optional only.
- Use conservative two-member scope until team size and availability confirmed.
- Use official award listings over repo self-reported awards; distinguish repo assertions from tests.
- Cost examples are planning models; team actual AWS account state unverified.

### Outstanding work

Account credits, student verification, team composition, chosen region, real quotas, hardware, exact model/dataset licences and all external APIs remain open. Previous winner videos were discovered but not watched; live deployments not executed; two repos inaccessible; no complete non-winner audit. No candidate-level novelty or ranking has yet been performed. Do not make a final idea decision from this stage.

### Stage 02 — Industry and academic landscape (requires approval)

Research 2020–2026, prioritise 2023–2026, across developer infrastructure, agent safety, enterprise operations, multimodal systems, optimisation, India-specific problems, environmental and accessibility workflows. Investigate peer-reviewed research, commercial products, OSS, benchmarks and licences. For each problem territory identify actual target user, problem evidence, prior art, base papers/method/results/limits, datasets, feasible improvements and AWS contribution. Maintain a contradiction/claim register. Deliver comprehensive standalone Markdown research documents with verified original links; do not select an idea or start implementation. Stage 03 will then produce research-backed candidates, including improvements to official suggested ideas, followed by gated scoring and novelty validation.

**Stage 01 complete as public-document research, with limitations above; no deployment, benchmark or implementation claims.**
