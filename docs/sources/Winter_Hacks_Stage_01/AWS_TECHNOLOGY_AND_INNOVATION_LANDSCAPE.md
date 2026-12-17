# AWS Technology and Innovation Landscape

**Winter Hacks 2026 | Code Blooded | Stage 01 | v1.0 | 7 December 2026**  
**Status:** research and planning only; no selected idea, provisioned resources or implementation.  
**Companion documents:** [Winner analysis](PREVIOUS_WINNERS_DEEP_COMPETITIVE_ANALYSIS.md) · [Feasibility and opportunities](AWS_FEASIBILITY_AND_STRATEGIC_OPPORTUNITIES.md)

## Contents
1. Decision context and evidence
2. AI models and inference
3. Agentic architectures and controls
4. December 2026 announcements
5. Compute, orchestration and storage
6. Data, media and specialised intelligence
7. AWS open-source ecosystem
8. Security, operations and deployment
9. Learning resources and readiness
10. Architecture patterns and comparison
11. Source register

## 1. Decision context and evidence

Winter Hacks has an open theme, mandatory meaningful AWS usage, five judging dimensions and a recorded demo. Qualifying local AWS tools are permitted; cloud deployment is not required solely to qualify. See [official rules](https://www.wemakedevs.org/aws/winter/rules) and [overview](https://www.wemakedevs.org/aws/winter). The approved Stage 00 analysis remains authoritative for event constraints. The authorised start is December 17 at 08:00 IST. Do not build the actual project, train its model or create its submission repository before that time. Practice independently on unrelated examples. If in doubt, get written organiser clarification.

This report distinguishes documented capabilities (D), candidate architecture recommendations (P), and account-specific unverified conditions (U). Product pages establish service capabilities, not our access or demonstrated performance. Pricing varies by region and tier. A general-availability announcement is not proof that a particular account can invoke a service. No benchmark claims in this document are our measurements.

**Engineering decision:** use the minimum number of services required to make the central capability reliable. Prefer one coherent deployment pattern, portable pure-Python domain logic, typed inputs/outputs and a reproducible local test suite. Do not use AWS products as decorative checkboxes.

## 2. AI models and inference

### 2.1 Bedrock is the model service, not the entire agent

Amazon Bedrock provides access to foundation models through managed inference, with model-dependent APIs and capabilities. An application calls a model with messages and optionally tool schemas. When the model requests a tool, the application or an orchestration layer validates and executes it, then returns the result. A model call alone does not provide business authorisation, durable workflow state, retrieval quality, or successful external actions.

| Interface | Appropriate use | Limitation / gate |
|---|---|---|
| Converse | Common messages/tool interface across supported models | Model-specific feature and modality support; inspect capability card |
| ConverseStream | Incremental output in interactive UI | Interrupted stream must not become a committed result |
| InvokeModel | Native provider payloads or specialised modalities | More provider-specific adapter code |
| Responses / Chat Completions / Messages | Compatible client libraries on supported endpoints | Verify endpoint, model and tool compatibility individually |
| Structured outputs | JSON schema-constrained responses / supported strict tools | Schema validity is not factual validity or permission |
| Inference profiles | Route invocation to eligible regions; attribute usage | Cross-region processing can violate data-boundary assumptions |
| Guardrails | Filter or check supported content categories and sensitive information | Not a substitute for independent authorisation, factual evaluation or isolation |
| Knowledge Bases | Managed retrieval and document ingestion | Index provisioning, connector, embedding and storage costs; test citation correctness |
| Agents for Bedrock | Managed orchestration with supported action groups | Less control over custom loop; compare with AgentCore and direct SDK |

Sources: [model compatibility](https://docs.aws.amazon.com/bedrock/latest/userguide/models.html), [endpoints](https://docs.aws.amazon.com/bedrock/latest/userguide/endpoints.html), [structured output](https://docs.aws.amazon.com/bedrock/latest/userguide/structured-output.html), [inference profiles](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-support.html), [model access](https://docs.aws.amazon.com/bedrock/latest/userguide/model-access.html).

### 2.2 Model shortlist by workload (not a final model selection)

| Family | Candidate application | Why consider | Risk / test |
|---|---|---|---|
| Nova 2 Lite | Document, image/video understanding and text automation | Lower-cost multimodal candidate; reasoning configurable | Confirm actual schema/tool support for selected operation and region; compare with non-LLM OCR |
| Nova 2 Pro | More complex multimodal reasoning | Potential quality escalation | Verify availability and exact current lifecycle; cost/latency against Lite |
| Nova 2 Sonic | Interactive speech | Native speech conversation | Streaming availability, microphone latency, local-language/accent accuracy; typed fallback |
| Nova multimodal embeddings | Cross-modal search | Common retrieval representation | Evaluate retrieval against text-only baseline; cannot assume exact semantic alignment |
| Amazon Ergo 1.0 | Coding, long-horizon text reasoning, tool workflows | Newly available Dec 1 2026; managed inference or open weights | Text-only; global/US cross-region only; huge total parameter count; expensive long reasoning |
| Claude family | Reasoning, analysis and tool calls | Candidate where complex reasoning dominates | Exact model card, lifecycle, Marketplace access, applicable first-use conditions |
| Open-weight families (e.g. Qwen, Llama, Mistral) | Local/offline small-model fallback or hosted inference | Model portability and bounded cost | Specific weights and licence, VRAM, quantisation impact, supported tool calls |
| Embedding/reranker models | Semantic retrieval | Improve evidence selection where empirically useful | Test recall and latency; avoid vector infrastructure for tiny corpus |
| Classical ML / CV / optimisation | Forecasts, detectors, constrained decisions | Often more measurable and predictable | Requires labelled data or domain assumptions; test uncertainty |

Nova 2 Lite documentation lists text, image, video and document understanding; model card shows a 1M-token context and max output 64K. These are ceilings, not targets. Its listed earliest EOL date has passed, but the inspected card still marks it active and lists no actual EOL. Recheck lifecycle at build time. Limit prompts and output tokens even if context capacity is large. Nova 2 Sonic is a different speech model; the Lite model should not be assumed to have native speech output. See [Nova guide](https://docs.aws.amazon.com/nova/latest/nova2-userguide/what-is-nova-2.html) and [Lite card](https://docs.aws.amazon.com/en_en/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html).

### 2.3 Important December discovery: Amazon Ergo

The [official model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html) describes a mixture-of-experts model with 1.1 trillion total and 55 billion active parameters, a 1M context, and maximum 128K output. It supports text inputs/outputs and client tool use. On-demand global cross-region standard pricing is $1 input and $3 output per million tokens; US geographic cross-region is $1.10/$3.30. In-region inference is unavailable. The card documents structured outputs, streaming, caching and guardrails, but not direct Knowledge Bases integration. Application-managed retrieval remains possible.

Do not mistake active parameters for required model storage. Even an idealised 4-bit representation of 1.1T parameters is roughly 550 GB before overhead. It is not a realistic laptop or single consumer GPU model. A small open-weight model or deterministic workflow is the sensible local fallback. The weights are offered under the [Amazon Ergo Open-Weights License](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0-license.html), which must be reviewed rather than called Apache open source. AWS-reported speed and benchmark claims are not our measured results.

### 2.4 Model access and evaluation gates

Before architecture freeze: choose a source region, check regional model card and supported inference profile, account plan, Marketplace permissions and any first-use forms, service quotas and data residency. A successful catalogue list does not prove invocation. With explicit cost approval, run a generic unrelated inference test before the event, then project-specific tests only in the authorised window. Never share root credentials or borrow credentials to bypass account restrictions. Use an environment-configured model ID and provider interface.

Suggested post-start evaluation: 30–100 representative cases, a held-out subset fixed before tuning, a deterministic baseline where feasible, task success, schema-valid rate, evidence correctness, p50/p95 latency, cost per successful task, timeout and abstention rates. Compare two models with equal input/evaluation budget. Record failures and provider/model version. Do not claim production accuracy from a tiny synthetic test set.

## 3. Agentic architecture and control

### 3.1 Strands Agents SDK

[Strands documentation](https://strandsagents.com/latest/documentation/docs/) and [project organisation](https://github.com/strands-agents) describe a model-and-tool agent harness, model providers, MCP, and agents-as-tools support. It can run in a process independently of AgentCore. Model calls may still incur charges, even when the framework is open source. The current documentation exposes several SDK/harness options; pin and inspect the specific package, not an assumed historical API.

| Approach | When to choose | Trade-off |
|---|---|---|
| Direct Bedrock SDK + typed functions | Short fixed pipeline, single model step | Most predictable and easy to test; custom state needed |
| Strands single agent | Dynamic tool choice and limited iterative investigation | Tool loop may be variable in duration; impose limits |
| Strands agents-as-tools / graph | Truly separate responsibilities, evidence collection in parallel | More failures, duplicated context and evaluation work |
| AgentCore managed harness | Model/tools/context orchestration is commodity rather than core contribution | Managed configuration and region/account dependencies |
| LangGraph | Explicit state graph, branching and checkpoint requirements | Learning and persistence overhead |
| PydanticAI | Typed outputs, dependency injection and tools | Provider integration and runtime choices need verification |
| Step Functions + ordinary model calls | Durable business approvals and retries | Less suited to unconstrained conversational planning |

Framework comparison is architectural judgement; current alternative framework versions are not pinned here. MCP is a protocol for discovering/calling tools and other resources, not a reason to give the model arbitrary capabilities. Prefer in-process functions for one service; use MCP when the same tools genuinely need to be reusable by multiple clients or when existing servers are essential. Authenticate the server, restrict exposed tools, validate arguments, distinguish read and write scopes, log tool results, and prohibit unbounded network/shell access.

### 3.2 AgentCore primitives

AgentCore is infrastructure for agents. The [managed harness became generally available June 17, 2026](https://aws.amazon.com/about-aws/whats-new/2026/06/amazon-bedrock-agentcore-harness-generally-available/). It handles orchestration and context management for configured agents; Runtime can host a custom implementation.

| Primitive | Role | Four-day recommendation |
|---|---|---|
| Runtime | Managed hosting with session isolation | Conditional if agent execution is central; otherwise Lambda/container |
| Harness | Managed loop, tools and persisted state | Conditional; compare with Strands control and debugging |
| Gateway | Tools behind unified endpoint, API integration | Use for multiple heterogeneous integrations, not a single local function |
| Identity | Workload/user credential management | Valuable if agent acts against external services; never expose tokens to prompts |
| Memory | Short-/long-term context storage | Only if persistence benefits task; retention and tenant isolation required |
| Browser / Code Interpreter | Managed browser or code execution | Conditional sandbox, restricted inputs and resource budgets; no arbitrary production mutation |
| Web Search / Web Answer | External information grounding | Confirm regional availability and source trust; cache and label dates |
| Policy | Explicit rules on supported agent tool requests | Use with independent application controls; test denied calls |
| Observability | Trace spans and model/tool activity | High value; scrub content and correlate user-visible result |
| Evaluations | Evaluate agent outputs and behaviours | Optional complement to labelled, independent test cases |

Sources: [AgentCore guidance](https://docs.aws.amazon.com/prescriptive-guidance/latest/agentic-ai-frameworks/amazon-bedrock-agent-core.html), [CLI getting started](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agentcore-get-started-cli.html), [regions](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agentcore-regions.html), [quotas](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/bedrock-agentcore-limits.html), [pricing](https://aws.amazon.com/bedrock/agentcore/pricing/). Each primitive has its own regional availability, quota and billing dimension; do not infer Runtime access from Gateway availability.

### 3.3 A defensible hybrid agent pattern

```mermaid
flowchart LR
 U[User / authenticated request] --> API[Typed API]
 API --> A[Bounded agent or fixed pipeline]
 A --> M[Bedrock model adapter]
 A --> R[Read-only evidence tools]
 A --> V[Schema and business validator]
 V --> P{Policy and approval}
 P -->|denied| N[Explain denial]
 P -->|allowed| E[Scoped executor]
 E --> C[Postcondition checker]
 C --> L[Audit log and result]
 N --> L
```

Proposed design: model output is a proposal only. Verify principal, resource ownership, exact action/arguments, evidence, cost budget and approval state outside the model. Bind approval to the argument hash and expiry; invalidate it if anything changes. Mutations use idempotency key and postcondition verification. Timeout after a bounded number of tool calls, refuse unknown actions, and return a useful partial result with evidence. For read-only use, authorisation remains necessary because private information can be leaked by retrieval. No autonomous money movement or safety-critical action in a hackathon prototype.

## 4. re:Invent 2026: new does not mean ready

| Announcement | Date/status established | Potential use | Adoption gate |
|---|---|---|---|
| Amazon Ergo | Dec 1; available on Bedrock | Agentic coding/reasoning | Region profile, cost and actual task benchmark |
| AWS Greenlight | Dec 1; preview | Translate policies into enforceable reasoning checks | Do not put preview on critical path; local policy tests fallback |
| Bedrock Gateway and smart routing | Dec 1; gated preview | Model access, routing and spend management | Access uncertain; direct Bedrock adapter fallback |
| AWS Context | Dec 1; GA | Shared business context for agents | Evaluate connector complexity, data governance and cost; tiny corpus can use simple retrieval |
| AgentCore fleet cost visibility | Dec 1; observability estimate feature in preview | Attribute cost to trace/session | Local token and tool counters plus billing reports fallback |
| AgentCore simplified connections | Nov 29; preview | Configure external tools | Direct scoped integration fallback |
| Athena powered by DuckDB | December AWS blog announcement | Analytical SQL near data | Confirm precise availability and billing before proposing; local DuckDB is independent |

Sources: [re:Invent news briefing, updated Dec 4](https://www.aboutamazon.com/news/aws/aws-re-invent-2026-ai-news-updates), [Greenlight](https://aws.amazon.com/about-aws/whats-new/2026/12/aws-greenlight-preview/), [Bedrock Gateway preview](https://aws.amazon.com/about-aws/whats-new/2026/12/amazon-bedrock-gateway-smart-routing-gated-preview/), [AWS Context GA](https://aws.amazon.com/about-aws/whats-new/2026/12/aws-context-is-now-generally-available/), [AgentCore cost visibility](https://aws.amazon.com/about-aws/whats-new/2026/12/agentcore-agent-fleet-cost-visibility/), [connections preview](https://aws.amazon.com/about-aws/whats-new/2026/11/agentcore-connections-preview/). The Bedrock Gateway announcement is not the same product surface as AgentCore Gateway. Novelty must come from problem and method, not announcement recency.

## 5. Compute, orchestration and data landscape

The following is a decision-oriented catalogue, not a proposal to deploy everything. The links lead to service documentation; exact quotas and rates must be rechecked for the selected design.

| Technology | Main capability | Four-day fit / constraint |
|---|---|---|
| [Lambda](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html) | Event-driven functions | High for lightweight APIs/workers. Conventional event functions max 900s; sync payload 6 MB each; async 1 MB; newer variants differ. Use S3 for media. |
| [API Gateway](https://aws.amazon.com/api-gateway/) | HTTP/REST/WebSocket access | High. Choose HTTP API + JWT for ordinary JSON APIs; streaming/timeouts differ by API type. |
| [Lambda Function URLs](https://docs.aws.amazon.com/lambda/latest/dg/lambda-urls.html) | Simple HTTP function endpoint | High for single service; IAM or carefully guarded public endpoint; less gateway functionality. |
| [SQS](https://aws.amazon.com/sqs/) | Durable work queue | High for asynchronous workloads; standard queues at-least-once delivery, dedupe effects and use DLQ. |
| [EventBridge](https://aws.amazon.com/eventbridge/) | Event routing / Scheduler | High for scheduled ingestion or domain events. Delivery/retry semantics need design. |
| [Step Functions](https://aws.amazon.com/step-functions/) | Durable orchestration | High for approval or multi-step jobs; Standard vs Express semantics and costs differ. Store big objects in S3. |
| [SNS](https://aws.amazon.com/sns/) | Notification fanout | High for alerting; email confirmations and SMS sandbox/charges. |
| [ECS/Fargate](https://aws.amazon.com/fargate/) | Managed container tasks | Medium if long jobs or complex runtime; idle tasks, networking and logs cost money. |
| [EC2](https://aws.amazon.com/ec2/) / [Lightsail](https://aws.amazon.com/lightsail/) | VM hosting | Medium; familiar FastAPI/Docker stack, patching, TLS and ingress burden. Never leave GPU idle. |
| [EKS](https://aws.amazon.com/eks/) | Kubernetes | Low for two-person MVP unless central to problem and team proficient. Cluster and compute charges. |
| [SageMaker AI](https://aws.amazon.com/sagemaker-ai/) | ML training and serving | Conditional; prefer pretrained or small local models unless training is the contribution. Endpoint costs and capacity. |
| [S3](https://aws.amazon.com/s3/) | Object storage | High; private buckets, short presigned URLs, object lifecycle, checksums. |
| [DynamoDB](https://aws.amazon.com/dynamodb/) | Managed key-value/document access | High for jobs, status, events and simple tenant queries. Design keys from access patterns; conditional updates, no scans by default. |
| [RDS/Aurora](https://aws.amazon.com/rds/) | Managed relational database | Conditional for SQL constraints and relationships; networking, migrations and idle cost. Use Postgres locally if appropriate. |
| [OpenSearch](https://aws.amazon.com/opensearch-service/) | Search and vector retrieval | Conditional; good when search is the contribution; managed cluster or serverless capacity may be disproportionate for tiny demos. |
| [ElastiCache](https://aws.amazon.com/elasticache/) | In-memory cache | Low unless measured need. Avoid mandatory cache on day one. |
| [Athena](https://aws.amazon.com/athena/) | Query data in object storage | Conditional for analytical datasets; partition and limit scans, avoid repetitive full-table queries. |
| [Amplify Hosting](https://aws.amazon.com/amplify/hosting/) | Managed frontend build and hosting | High for supported frontends; build minutes, transfer, SSR limitations. |
| [CloudFront](https://aws.amazon.com/cloudfront/) | CDN and HTTPS | High for static SPA/private S3 origin; deployment propagation, cache headers and invalidation. |
| [Cognito](https://aws.amazon.com/cognito/) | User identity | High when auth needed; setup callback URLs, token verification, groups and tenant checks. |
| [IoT Core](https://aws.amazon.com/iot-core/) | Device ingestion and rules | Conditional for genuine device project; certificate provisioning, simulator and reconnect behaviour. |

### 5.1 Data pattern decisions

For a task-oriented MVP, a `job_id` and `tenant_id` identify records; object payloads live in S3; status updates use conditional writes with a version number. Large media uploads bypass API Gateway/Lambda through short-lived presigned upload URLs. Worker verifies ownership, size/type and checksum before processing. Queue retry does not create duplicate effects. Store event IDs or idempotency receipts. S3 versioning or explicit immutable output keys preserve provenance when needed. Use TTL/lifecycle with care; deletion is not instantaneous and related data must be cleaned up explicitly.

SQL is appropriate when constraints, transactions and joins are essential. Avoid shoehorning relational data into DynamoDB only to use an AWS service. Local SQLite or DuckDB is reasonable for single-user analytic products; networked concurrent writes require a suitable database. Do not deploy PostgreSQL and DynamoDB together unless there is a clear reason.

## 6. Specialised AI and data services

| Service | Useful capability | Do not assume | Evaluation |
|---|---|---|---|
| [Transcribe](https://aws.amazon.com/transcribe/) | Speech-to-text batch or streaming | All dialects/code-switches have good accuracy | WER/CER, timestamps, latency, accents |
| [Polly](https://aws.amazon.com/polly/) | Text-to-speech | Every voice supports every language/engine/region | Intelligibility and pronunciation |
| [Rekognition](https://aws.amazon.com/rekognition/) | Managed image/video analysis | General labels recognise cricket events or domain anomalies | Label precision/recall; compare detector |
| [Textract](https://aws.amazon.com/textract/) | OCR, forms, tables | Perfect extraction from handwriting, scans or complex tables | Field-level exact match, abstention |
| [Comprehend](https://aws.amazon.com/comprehend/) | Supported text NLP and entity/PII tasks | All Indian-language PII types are covered | Leakage rate and false redaction |
| [Translate](https://aws.amazon.com/translate/) | Machine translation | Domain meaning preserved under all code-switches | Human sample checks; terminology |
| [Location Service](https://aws.amazon.com/location/) | Maps, place/geospatial functions | Unlimited free geocoding or reliable local address precision | Coverage and coordinate error |
| [Registry of Open Data](https://registry.opendata.aws/) | Public datasets on AWS | All datasets are free to query, licensed for every use, current or representative | Licence, schema, timestamp, geography, access costs |

Where model training is necessary, distinguish public/pretrained weights, project-specific training and external data. Inspect dataset licence, consent, distribution and held-out test set. No project-specific pre-build training. Use synthetic fixtures to debug but label them and do not turn them into evidence of real-world safety.

## 7. Open-source and local-first technologies

| Tool | Core purpose | Licence / ownership caveat | Adoption decision |
|---|---|---|---|
| [Strands](https://github.com/strands-agents) | Agent SDK/harness | Inspect selected repository; organisation includes Apache-2.0 projects | High if justified dynamic tools |
| [Cedar](https://github.com/cedar-policy/cedar) | Expressive authorisation policy and evaluator | Apache-2.0 | High for permission/policy contribution, otherwise simpler explicit rules |
| [Finch](https://github.com/runfinch/finch) | Container development | Apache-2.0; platform/runtime compatibility check | Optional; substantive use stronger than incidental installation |
| [Firecracker](https://github.com/firecracker-microvm/firecracker) | Lightweight KVM microVMs | Apache-2.0; Linux/KVM and privileges needed | Low for ordinary apps; only if isolation is the core problem |
| [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli.html) | Local testing/deploy of serverless functions | AWS project; inspect exact repository licence | High for serverless |
| [CDK](https://github.com/aws/aws-cdk) | Infrastructure as code | Inspect pinned release licence | High for familiar TypeScript/Python infrastructure |
| [OpenSearch](https://github.com/opensearch-project/OpenSearch) | Search engine, vector and text workloads | OpenSearch project, originated at AWS, inspect licence and plugins | Conditional; run locally if central |
| [Corretto](https://aws.amazon.com/corretto/) | OpenJDK distribution | Java runtime licensing includes GPL with Classpath exception; inspect distribution | Only for Java product |
| [EKS Anywhere](https://anywhere.eks.amazonaws.com/) | Local/on-prem Kubernetes | Check packages and current support/licence | Low for weekend unless required |
| [LocalStack](https://www.localstack.cloud/) | AWS emulation | Third-party, not an AWS-owned OSS project; licensing/features differ | Optional if existing access; organiser examples list it, confirm if sole qualifying technology |
| PartyRock | Hosted generative AI playground | Not an open-source SDK merely because organiser groups it with local examples | Learning only unless organiser explicitly accepts intended usage |

SAM local invokes function containers, not a full faithful simulation of IAM and managed services. [SAM local invoke](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference-sam-local-invoke.html) and [CDK/SAM integration](https://docs.aws.amazon.com/cdk/v2/guide/testing-locally-with-sam-cli.html) are good starting points. For a local-only qualification path, document actual functional dependence on a listed qualifying tool (e.g., Cedar evaluates every protected action), not merely installing a container CLI. Confirm ambiguous examples with organisers.

## 8. Security, operations and delivery

| Control | Design choice | Verification |
|---|---|---|
| IAM/STS | Short-lived role credentials; separate deploy and runtime roles; scoped resource ARN | Deny unrelated bucket/table/model action |
| Cognito / application auth | Verify JWT issuer, audience/client and expiry; tenant ownership server-side | Cross-tenant read/write denied |
| Cedar / Verified Permissions | Independent policy decision for resource and operation | Table-driven allow/deny tests |
| KMS / S3 | Encryption, private buckets, constrained presigned URLs | Anonymous access blocked; URL expiry checked |
| Secrets Manager / Parameter Store | Runtime secrets outside repo and UI | Secret scanning; inspect client bundle |
| CloudTrail | Control-plane audit; selected data events only when justified | Correlate actual change, check additional costs |
| CloudWatch | Structured logs, latency/error counters, bounded retention | Trace one workflow from UI to actual AWS operation |
| OpenTelemetry | Trace model/tool/domain events across components | Redact PII, token contents and secrets before export |
| AWS Budgets | Actual/forecast alerts | Treat alerts as lagging, not hard spending caps |
| CI/CD | GitHub Actions OIDC or controlled manual deploy, test and IaC validation | No long-lived AWS access key in CI; rollback known release |

The X-Ray SDK and Daemon entered maintenance on February 25, 2026; support ends February 25, 2027 per [AWS X-Ray history](https://docs.aws.amazon.com/xray/latest/devguide/document-history.html). Prefer OpenTelemetry/ADOT for new instrumentation rather than introducing legacy SDK dependence. X-Ray service and SDK lifecycle are distinct. Powertools for AWS Lambda can simplify logs, metrics and idempotency; evaluate actual language support and tracing integration.

Threats: prompt injection through documents/tool outputs, data exfiltration, unsafe tool calls, cross-tenant data, replay, file bombs, publicly accessible inference endpoints, leaked keys, dependency and model supply chain. Mitigate with scoped tools, separate policy gates, size limits, content validation, quarantine, deny-by-default access, request rate limits, bounded retry, no raw sensitive prompts in traces, secret rotation and explicit model/dataset manifest. No need for formal security certification claims.

Deployment trade-offs: SAM for compact Lambda stacks; CDK for richer infrastructure if team knows it; Terraform/OpenTofu only if already familiar and state management clear. Do not mix three IaC frameworks. Use uv + lockfile for Python, pnpm + lockfile for TS, Ruff/type checks/pytest, Vitest/Playwright as proposed tooling. Pin versions after compatibility verification during design/build. Build once, tag image/artifact with commit, deploy, smoke test, preserve prior artifact for rollback. Avoid new VPC NAT for simple functions that only use public managed endpoints. For SSR, check hosting framework compatibility and build time before committing.

## 9. Builder Center learning and account readiness

[Builder Center](https://builder.aws.com/), [student rewards announcement](https://builder.aws.com/content/3I1qkUtKhwU6K1VaGkfYRwtbz3o), [FAQ](https://builder.aws.com/faq), [2026 resource update](https://builder.aws.com/content/3JUgsrsd0clVvy6yf7mQTNyrx8z/whats-new-on-aws-builder-center-in-2026), [AWS Workshops](https://workshops.aws/), [Skill Builder](https://skillbuilder.aws/), [Architecture Center](https://aws.amazon.com/architecture/), [Well-Architected](https://aws.amazon.com/architecture/well-architected/).

Practice unrelated exercises only: (1) IAM identity and billing console; (2) simple Strands calculator with a read-only function; (3) SAM hello-world deployment and teardown with approval; (4) S3 upload plus queue retry; (5) Cedar allow/deny exercise; (6) basic OpenTelemetry trace; (7) standalone model invocation with synthetic harmless text. Each should produce a personal learning note, not reusable project-specific code. Workshop sandboxes are temporary and may not permit durable public deployment. Verify actual sandbox duration and service permissions. Do not rely on sandbox availability during submission.

Student rewards advertised up to $579 in value: 12 months premium Skill Builder ($449), $100 foundational voucher and up to $30 AWS credits after relevant milestones; not $579 of spendable cloud balance. Free Tier gives eligible new accounts $100 immediately and up to $100 more through activities. Free plan excludes other promotional credits and some services; paid plans can incur charges. Check [AWS Free Tier FAQ](https://aws.amazon.com/free/free-tier-faqs/) and [event credit request](https://www.wemakedevs.org/forms/winter-hacks-credits-request). No redemption or plan upgrade performed. Verification before event remains essential for interview consideration.

## 10. Example architectures — alternatives, not selected products

### A. Serverless asynchronous intelligence
```mermaid
flowchart LR
 UI[SPA] --> API[HTTP API + JWT]
 UI -->|presigned upload| S3[(Private S3)]
 API --> J[(DynamoDB jobs)]
 API --> Q[SQS]
 Q --> W[Lambda worker]
 W --> S3
 W --> B[Bedrock or deterministic model]
 W --> J
 Q -. failures .-> D[DLQ]
 J --> API
 W --> O[CloudWatch / OTEL]
```
Use when jobs finish under Lambda limits. User sees job status and output evidence; worker handles duplicates. Large workloads switch to ECS task only if needed.

### B. Local-first policy or analytics
```mermaid
flowchart LR
 UI[Local UI] --> S[Local API]
 S --> D[SQLite / DuckDB]
 S --> M[Local small model / Strands]
 M --> P[Cedar policy]
 P --> E[Scoped local tool]
 E --> S
 S -. optional consented metadata .-> C[Cloud endpoint]
```
Use when data cannot leave local machine or when cloud access is blocked. Demonstrate actual AWS OSS functional use. No secret data upload by default; offline mode remains real functionality.

### C. Managed agent with durable approvals
```mermaid
flowchart LR
 UI[User] --> API[Authenticated API]
 API --> R[AgentCore Runtime or harness]
 R --> M[Bedrock]
 R --> G[Gateway read tools]
 R --> V[Independent validation]
 V --> F[Step Functions approval]
 F -->|approved| X[Scoped executor]
 X --> A[Audit and verification]
 R --> O[Observability]
```
Use only if agents/tool integration and durable action are genuinely central. Prefer app-only policy gates and direct API if managed access is unavailable. Do not run arbitrary untrusted code with host credentials.

## 11. Source register and limitations

All major current claims are grounded in official URLs embedded above. Additional official resources: [Lambda pricing](https://aws.amazon.com/lambda/pricing/), [API Gateway pricing](https://aws.amazon.com/api-gateway/pricing/), [DynamoDB pricing](https://aws.amazon.com/dynamodb/pricing/), [Step Functions pricing](https://aws.amazon.com/step-functions/pricing/), [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/), [AgentCore pricing](https://aws.amazon.com/bedrock/agentcore/pricing/), [AWS pricing calculator](https://calculator.aws/). General service catalogue links are reference entrypoints; detailed quotas, pricing and licence for each potential service are not exhaustively verified until a candidate requires it. No private account, quota, credits, actual inference latency or service deployments verified. See feasibility report for explicit budget and gates. No idea selected.
