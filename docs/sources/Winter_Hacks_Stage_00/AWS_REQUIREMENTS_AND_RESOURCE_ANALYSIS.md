# Winter Hacks 2026 | AWS Requirements and Resource Analysis

**Team:** Code Blooded · **Version:** 1.0 · **As of:** 2026-12-07 IST · **Stage:** 00 · **Status:** Preliminary options, not architecture approval

## Contents
1. Competition AWS compliance
2. Technology option map
3. Architecture patterns and evidence
4. AWS account and funding
5. Learning and readiness
6. Cost and security controls
7. Next-stage research gates

## 1. Competition AWS compliance

The [event overview](https://www.wemakedevs.org/aws/winter) and [rules](https://www.wemakedevs.org/aws/winter/rules) permit local qualifying tools, cloud services, or a hybrid. Actual running integration must be visible in the demo. Cloud deployment is not inherently scored higher than local execution. No mandatory Bedrock, LLM, multi-agent architecture, service count, or particular deployment pattern was found. The event is open-theme. Use service selection to solve an engineering requirement, not to accumulate logos.

| Compliance ID | Condition | Evidence required during build |
|---|---|---|
| AWS-01 | A qualifying AWS service or listed technology contributes to a real product path | Named feature, tool/service, version/config, actual output |
| AWS-02 | Working execution shown in recorded demo | Trace from input to visible result; service call or local tool proof |
| AWS-03 | Work developed inside authorised window | Chronological repository and disclosures |
| AWS-04 | Licensed third-party material | License register and credits |
| AWS-05 | Local or cloud approach justified | Cost, privacy, latency and workload tradeoffs |

The official list is illustrative, not a blanket ownership claim. PartyRock is an AWS-hosted playground, not a local open-source runtime; LocalStack is a third-party emulator. Their presence in the organiser's local list should not be read as proof that they are AWS-owned or fully offline. Obtain confirmation if the entire qualification rests on a borderline example. Prefer a clearly qualifying component with observable evidence. Do not claim that an emulated call is an actual AWS cloud call.

## 2. Technology option map

The following catalogue is a preliminary engineering interpretation of S1, not a selected stack. Links are primary documentation entry points for Stage 01 verification; exact current versions, limits, licenses, prices, model access, account-plan and region support must be checked before choosing. Not all links were independently opened in Stage 00.

### Organiser-listed local examples

| Tool | Potential engineering role | Caveat / proof |
|---|---|---|
| [Strands Agents](https://github.com/strands-agents/sdk-python) | Model/tool orchestration for genuinely agentic workflow | SDK can execute locally; model endpoint may still cost money; verify actual invocation and model provider |
| [PartyRock](https://partyrock.aws/) | Hosted generative AI prototyping | Not offline open source; confirm export and eligibility for planned product |
| [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/what-is-sam.html) | Local Lambda development and packaging | Local tests approximate AWS, do not prove deployed execution |
| [LocalStack](https://github.com/localstack/localstack) | Local cloud service emulation | Third-party; feature/access/license changes; verify available edition and qualification |
| [Finch](https://github.com/runfinch/finch) | Container build/run environments | Container packaging must support meaningful product execution; OS compatibility |
| [EKS Anywhere](https://anywhere.eks.amazonaws.com/) | On-prem Kubernetes | Operational overhead typically disproportionate for four days |
| [Firecracker](https://github.com/firecracker-microvm/firecracker) | MicroVM isolation | Linux/KVM, privilege and platform restrictions; unnecessary unless isolation is core |
| [Amazon Corretto](https://aws.amazon.com/corretto/) | Java runtime | Choose only for appropriate JVM product; avoid token integration |
| [OpenSearch](https://opensearch.org/) | Search, log analytics, retrieval | Memory requirements, index design; justify vs SQLite/DuckDB |
| [Cedar](https://github.com/cedar-policy/cedar) | Deterministic authorization decisions | Define deny defaults, schema and policy tests |

### Cloud services mentioned by organiser

| Service | Role | Primary risk / alternative |
|---|---|---|
| [Lambda](https://aws.amazon.com/lambda/) | Event/HTTP compute | Execution duration, packages, memory, cold starts; EC2 for long jobs |
| [API Gateway](https://aws.amazon.com/api-gateway/) | Managed HTTP/API edge | Payload, timeout, CORS, rate and billing; function URL if appropriate |
| [EC2](https://aws.amazon.com/ec2/) | Persistent process, custom container or compute | Idle cost, patching, networking, security group, GPU quota |
| [Lightsail](https://aws.amazon.com/lightsail/) | Simple VM deployment | Fixed bundles and eligibility; no need if serverless sufficient |
| [Amplify](https://aws.amazon.com/amplify/) | Web hosting and deployment | Build/framework compatibility, backend authorization independent |
| [ECS/Fargate](https://aws.amazon.com/fargate/) | Managed container tasks | Always-running cost, networking, start-up and IAM |
| [S3](https://aws.amazon.com/s3/) | Artifacts, file uploads, evidence | Private buckets, presigned URLs, size/retention limits |
| [DynamoDB](https://aws.amazon.com/dynamodb/) | Key-value state, events, jobs | Access-pattern-driven keys, pagination, hot partitions, conditional writes |
| [RDS](https://aws.amazon.com/rds/) | Relational persistence | Idle costs and networking; avoid when local SQLite suffices |
| [Cognito](https://aws.amazon.com/cognito/) | Identity and access tokens | Configuration, token validation, signup flow complexity |
| [SageMaker AI](https://aws.amazon.com/sagemaker-ai/) | ML training/serving | Endpoint/training spend and quotas; local or batch inference alternative |

### Other relevant services (not mandatory)

| Capability | Candidate | Stage 01 investigation |
|---|---|---|
| Foundation-model inference | [Bedrock](https://aws.amazon.com/bedrock/), Nova | Regional model IDs, invocation access, token pricing, structured outputs, quotas |
| Agent runtime | [AgentCore](https://aws.amazon.com/bedrock/agentcore/) | Free Tier page marks paid-plan exclusive; verify actual account and simpler local Strands option |
| AI safeguards | Bedrock Guardrails, Cedar, application validation | Do not replace authorization or deterministic safety checks with prompt filters |
| Speech | Transcribe, Polly | Language support, audio format and transcription/synthesis limits |
| Visual recognition | Rekognition, Textract | Verify target domain and required semantics; generic labels are not domain-specific events |
| Orchestration | Step Functions, EventBridge | State/timeouts, retries, scheduling, event duplication |
| Asynchronous work | SQS, SNS | Idempotency, dead-letter queues, notifications/subscription confirmation |
| Edge delivery | CloudFront | Cache invalidation, origins, privacy and egress |
| Observability | CloudWatch, OpenTelemetry | Log redaction, sampling, retention, correlation IDs |
| Infrastructure as code | SAM, CDK, CloudFormation | Select one primary path; avoid duplicate IaC |
| Access/security | IAM, STS, KMS, Secrets Manager, Parameter Store | Least privilege, temporary credentials, no frontend secrets |

Official documentation: [AWS docs](https://docs.aws.amazon.com/), [AWS architecture center](https://aws.amazon.com/architecture/), [AWS Well-Architected](https://aws.amazon.com/architecture/well-architected/). Defer exact model comparisons and newly released capabilities to Stage 01/08; do not lock model versions today.

## 3. Architecture patterns and proof

### A. Local-first qualifying technology

```mermaid
flowchart LR
 U[Browser or CLI] --> B[Local application]
 B --> Q[Qualifying AWS technology]
 Q --> S[Local state or result]
 S --> U
```

Best fit: private data, constrained budget, offline algorithm workflows. Avoid cloud dependence for a critical path unless needed. Verify install and runtime, pin dependencies, record an actual input/result and clearly name qualifying tool. If the model is remote, distinguish local orchestration from remote inference. A purely local project need not be presented as a deployed service.

### B. Cloud-native lightweight

```mermaid
flowchart LR
 U[Web user] --> H[Web hosting]
 H --> A[API Gateway or suitable endpoint]
 A --> L[Lambda]
 L --> D[(DynamoDB or S3)]
 L --> M[Optional intelligence service]
 L --> O[CloudWatch]
```

Best fit: event/HTTP requests and manageable async processing. For files, use controlled direct uploads where warranted; for longer jobs, introduce a queue and status endpoint only if justified. Measure requests and processing duration. Show application input, actual backend request ID, AWS result and visible output without exposing credentials. A static site alone is not a substitute for the core workflow.

### C. Hybrid

```mermaid
flowchart LR
 U[User] --> E[Local private processing]
 E --> P[Minimized artifact]
 P --> A[AWS API or storage]
 A --> R[Cloud workflow or intelligence]
 R --> U
```

Best fit: privacy, local inference or GPU-heavy processing plus shared cloud state, deployment or orchestration. Define which raw data stays local, what can cross boundary and why, retention, credentials and offline behavior. Do not send raw sensitive material just to qualify for AWS. If cloud becomes unavailable, fallback must preserve honest functionality and still meet rule AWS-01.

### Selection principles

| Question | Default decision heuristic |
|---|---|
| Does computation fit a short request? | Consider serverless; otherwise container/worker/local |
| Is relational consistency required? | Use relational DB only if domain needs it |
| Is there a real asynchronous dependency? | Add queue/workflow only when needed |
| Is inference essential? | Check model access and test a deterministic/smaller fallback |
| Is data confidential? | Minimize, isolate, avoid public exposure; consider local-first |
| Need public URL? | Simple verified hosting; local acceptable under current rules |

Apply six Well-Architected pillars proportionally: operational excellence (repeatable deploy/runbook), security (IAM and data protection), reliability (timeouts/retries/idempotency), performance (measured latency), cost optimization (usage envelopes and teardown), sustainability (right-size/avoid idle compute). Not a certification claim.

## 4. AWS account and funding

### Verified public offers

| Funding source | Amount | Condition / implication |
|---|---:|---|
| New customer sign-up | $100 | Eligible genuinely new customers |
| Explore AWS activities | Up to $100 more | Earn through specified activities; not immediate entitlement |
| Winter Hacks request | $100 per team | Separate form; one applicant, correct registration email/team code, subject to delivery and redemption conditions |
| Builder Center verified student | $579 rewards headline | $449 Skill Builder premium + $100 foundational cert voucher + up to $30 AWS credits; not $579 cloud spending |
| Winter Hacks winner | $3,000 or $1,000/team | Only after winning; not build budget |

Sources: [Free Tier](https://aws.amazon.com/free/), [Free Tier FAQ](https://aws.amazon.com/free/free-tier-faqs/), [Tour rewards](https://www.wemakedevs.org/aws), [event credit form](https://www.wemakedevs.org/forms/winter-hacks-credits-request). Inspected 7 Dec 2026. Pricing and account rules are time-sensitive and may vary by account history.

AWS's current public FAQ describes a Free plan lasting at most six months or until credits run out, restricted service access and ineligibility for other promotional credits. Existing or previous customers cannot assume new-customer benefits. Paid plan permits broader services but may bill for uncovered or over-credit consumption. Credit expiry depends on plan, upgrade and account vintage; check displayed expiry rather than relying on headline. AWS notes payment method is not required for most new signups, but organiser's promotional form specifies a card or UPI for redemption. Treat both statements as context-dependent. Do not change account plan or add a payment method without account owner's approval.

The event form asks for applicant name, member count, team name/code for teams, AWS experience, free-credit status and registered email verification. Correct team code is required for assignment. Submit once per team, not per member. No actual request or account access was performed in Stage 00. The form's phrasing about starting actual work conflicts with the formal clock rule; use it only for readiness and wait for official start to build. Confirm promotion expiry, supported account plan, allocation/availability, exact issue date, whether additional request after existing credits run out is necessary. Never paste team code publicly.

### Student verification

Builder Center profile and actual AWS cloud account are distinct. All team members need profile and event registration. Complete SheerID enrollment verification now using genuine current documentation; on rejection use clear alternative documents or contact [SheerID support](https://support.sheerid.com/). Open case permits submission/prize consideration; fast-track requires verification before event. Badge-based awards may have additional tasks. Do not send identity documents to a public repository or third parties beyond official channels. The overview verification short link could not be resolved through public retrieval; use the button in the authenticated [event page](https://www.wemakedevs.org/aws/winter) or [Builder Center](https://builder.aws.com/).

## 5. Learning and account readiness

### Official learning links and channels

| Resource | Use | Status |
|---|---|---|
| [Builder Center](https://builder.aws.com/) | Profile, student rewards, community | Linked official hub |
| [Workshops](https://builder.aws.com/build/workshops) | Unrelated hands-on practice | Public page accessed; event advertises eight-hour sandboxes |
| [Toolbox](https://builder.aws.com/build/tools) | AWS SDK and local technology | Public page accessed |
| [Skill Builder](https://skillbuilder.aws/) | Courses and labs | Reference link; access depends on profile |
| [AWS Free Tier FAQ](https://aws.amazon.com/free/free-tier-faqs/) | Account restrictions and cost | Accessed |
| [AWS Pricing Calculator](https://calculator.aws/) | Future estimate by service/region | Reference link; no estimate submitted |
| [Event overview](https://www.wemakedevs.org/aws/winter#learn) | Student link, free-tier guide, getting started, environment setup, sandboxes | Accessed; individual gated pages not all verified |
| [Tour](https://www.wemakedevs.org/aws) | Discord and official space links, mentor/workshop context | Accessed; private messages not inspected |

Sandbox practice may be time-limited; it is not durable hosting and cannot be assumed to support all services. Practise unrelated exercises only before start. No submission project code or training.

### Private team readiness checklist

| Check | Acceptance | Status |
|---|---|---|
| Account owner and backup | Named, authorized, access to console without sharing root credentials | Unknown |
| Account type | Free/Paid, plan vintage and eligible regions confirmed | Unknown |
| Credits | Actual balance, expiry, exclusions, promotional code compatibility | Unknown |
| Student profile | Every member verified or case status documented | Unknown |
| Identity and access | MFA, individual access, short-lived credentials, least privilege | Unknown |
| Toolchain | CLI/container runtime and dependencies independently practised | Unknown |
| Region/service access | Required service available in candidate region | Unknown |
| Model | Actual model entitlement and quota after selection | Unknown |
| Cost controls | Approved spend ceiling, alert owner, teardown plan | Unknown |
| Local fallback | Confirm hardware, memory, OS and qualifying tool | Unknown |
| Public links | Deployment lifetime and access for judges if needed | Unknown |

Generic readiness checks (account owner performs in own terminal, not in chat): `aws --version`, `aws sts get-caller-identity` (do not share output publicly), Billing Console credit balance/expiry, Service Quotas console, model catalog/access console. These are not project implementation. Any deployment test before the event must be an unrelated learning exercise.

## 6. Cost and security controls

No service-specific prices or account balances are confirmed yet. Do not treat the following as a bill forecast. Adopt provisional all-in planning caps of $10 target, $25 review threshold, $50 absolute team-approved ceiling if affordable; revise to actual balances and explicit approval, and use lower/no-cost scope when needed. Credit eligibility is not approval to spend.

### Cost model for Stage 08

| Driver | Formula (apply verified regional rates and allowances) |
|---|---|
| API | requests × price/request + data processing |
| Lambda | requests × rate + GB-seconds × rate |
| Container/VM | billed duration × CPU/memory/instance rate + disks/network |
| Storage | average GB-month prorated + PUT/GET + retrieval/egress |
| Database | reads/writes or instance time + storage/backups |
| Model | input tokens × input rate + output tokens × output rate + any tool/model fixed charges |
| Media | audio/video minutes or image count × relevant model/API rate |
| Logging | ingested GB + retained GB-month + queries |
| Other | workflows, queues, notifications, DNS, egress, idle resources |

Calculate development, demonstration, 88-hour total, seven-day judging retention and reasonable worst case. Use explicit workload assumptions; reserve a margin for retries/abuse; verify credits only apply to covered charges. Example workload budget (not price quote): 200 user actions, max 3 bounded model calls/action, 1,500 input and 400 output tokens/call implies at most 900,000 input and 240,000 output tokens; multiply by selected model's current rates. Reject any plan whose upper bound exceeds approved budget.

### Risk and mitigation

| Risk | Mitigation / stop condition |
|---|---|
| Paid overage | No paid resources without approval; service and app quotas, alerts, explicit teardown |
| Budget alerts delayed | Budgets not hard caps; check actual usage; use supported plan/project spend controls only after verifying scope |
| Public API abuse | Authentication/rate limits, request sizes, concurrency/token ceilings; disable unneeded endpoints |
| Idle database, endpoint, GPU, NAT | Avoid unless justified; schedule manual cleanup and check leftovers |
| Secret exposure | IAM roles, temporary creds, secret manager if necessary; scan Git history; never hardcode |
| Sensitive logs/uploads | Redact, private storage, retention, encryption, minimal data |
| Deployment failure | Approved local fallback, early deployment test during window; don't fake cloud logs |
| Account plan expiry | Export reproducible artifacts before expiry; confirm judging hosting duration |
| Throttling/model unavailable | Bounded retries, deterministic degraded path, clear UI status |

For each chosen service later record region, SKU, service quotas, price URL and date, IAM role/actions/resources, data handling, retry/error semantics, local dev parity, smoke tests, evidence and teardown. Never assume free access to Bedrock, SageMaker, media processing or GPUs.

## 7. Stage 01 and Stage 08 investigation gates

Stage 01 must verify shortlisted AWS tech capabilities, current licenses, official examples, releases, regional availability and account tiers; investigate local, cloud and hybrid patterns and winner integrations, without creating project code. Stage 08 after idea approval must complete exact pricing, model access, quota checks, ADRs, AWS traceability matrix, service-specific fallback and security. Before final design answer: (1) which feature cannot operate without selected AWS technology; (2) how it is shown in under 3 min; (3) realistic load and cost; (4) what happens if access is denied; (5) data protection; (6) deployment reproducibility; (7) teardown and judge access. No architecture is approved yet.

Related: [Competition rules and strategy](COMPETITION_AND_WINNING_STRATEGY.md), [official ideas and past winners](OFFICIAL_IDEAS_AND_PREVIOUS_WINNERS.md). Open blockers: live roster, student status, account plan/credit balance, exact service access, credit issuance, private announcements. No infrastructure created or costs incurred by this analysis.
