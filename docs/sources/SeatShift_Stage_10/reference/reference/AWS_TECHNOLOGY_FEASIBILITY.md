# SeatShift — AWS technology feasibility
**Stage 08 | Code Blooded | 8 December 2026 | v1.0 | Planning only**

SeatShift V2 is approved as the product direction. This document refines the provisional architecture in `FINAL_IDEA_SPECIFICATION.md` (Stage 07), not the product scope. Companion reports: [Technology decisions](TECHNOLOGY_DECISIONS.md) and [Cost and resource plan](AWS_COST_AND_RESOURCE_PLAN.md). All build commands and resources below are proposed for execution **only after 17 December 2026, 08:00 IST**, and spending requires account-owner approval. No application code, project data, infrastructure, tests or credentials were created in this stage.

## 1. Executive decision and evidence boundary

Use a single-region AWS serverless modular monolith with a static React application, HTTP API, one Python Lambda Event Function container, DynamoDB versioned state and S3 exports. CP-SAT and an independent verifier are the actual intelligence. Cognito protects the API; CloudWatch measures operation; SAM/CloudFormation and ECR make deployment repeatable. Bedrock is a separately gated draft-rule feature. The minimum qualifying demonstration is a real browser request to AWS which solves a seating disruption, validates the result, commits one selected option and downloads an authorised artifact. Do not confuse local simulation with cloud execution.

| Finding | Evidence status | Decision |
|---|---|---|
| HTTP API integration maximum 30 seconds | Current AWS documentation [A1] | Budget the whole request, not each solve independently |
| CPython 3.12 AL2023 + OR-Tools 9.15.6755 Linux x86 wheel | Published compatibility evidence [A2–A4] | Candidate pin; test image during window |
| DynamoDB conditional transactions | Documented [A5–A6] | Atomic revision and durable idempotency |
| Mumbai endpoints for core services | Public endpoint references [A7] | Primary region; account gate remains open |
| Nova Lite Mumbai APAC profile; Nova 2 Lite Mumbai global only | Model cards [A8–A9] | Optional Nova Lite first; no real guest data |
| ExtendDB 1.0 and AWS local development recommendation | AWS announcement/docs [A10] | Gated local adapter; not proof of cloud semantics |
| Actual credits, IAM, quotas, image startup, solve time, costs | Not accessible/tested | Explicit GO/NO-GO checks during authorised window |

A service being documented in a region does not establish that our account can create it. Numerical limits below are service properties or proposed application caps, not account-specific observations. See cost report for reference rates versus actual quotes.

## 2. Product constraints and architecture drivers

* Existing published plan is immutable; changes produce candidates, not automatic publication.
* 200 guests/seats and 500 rules are upper targets, not supported claims until measured. Start 10–50; reduce advertised cap if necessary.
* Generate bounded preference–movement alternatives, independent hard-rule verification, conflict/unknown distinction and explicit human commit. Use same baseline snapshot for all comparisons.
* Synthetic data only. No requirement to process phone numbers, real names, demographic information or detailed medical/accessibility narratives.
* 50 synthetic benchmark scenarios (35 development, 15 held out) and tiny exact-oracle cases will be created during event. No GPU or public benchmark dependency.
* Two-member assumption, 84 focused person-hours; first real vertical slice by 14:00 IST on Dec 17. Protect 20 Dec submission by 20:00 IST (official deadline end of day). Verify latest [competition rules](https://www.wemakedevs.org/aws/winter/rules).

## 3. Deployment architecture and trust boundaries

```mermaid
flowchart LR
  P[Planner browser] --> H[Amplify Hosting: static assets]
  P --> C[Cognito user pool: code + PKCE]
  P --> A[HTTP API: JWT and throttle]
  subgraph Mumbai[Proposed single regional backend]
    A --> L[Lambda Event Function: FastAPI/Mangum]
    L --> O[CP-SAT with shared time budget]
    O --> V[Independent verifier]
    V --> L
    L --> D[(DynamoDB: immutable revisions / solves)]
    L --> S[(S3: private exports)]
    L --> W[CloudWatch logs / metrics]
    E[ECR image digest] -. deployment .-> L
    L -. optional separate route .-> B[Bedrock runtime: draft rules]
  end
  S -. authorised short-lived URL .-> P
  I[SAM / CloudFormation] -. manages backend .-> Mumbai
```

Browser assets are public; all event APIs require validated access tokens and server-side owner checks. The browser does not get AWS keys, direct database access or model credentials. Backend storage and export bucket are private. CDN delivery is global even if application resources are regional; APAC inference can route outside India. No strict India-only data-residency claim. P0 traffic and data remain within selected AWS region except CDN/client networking; optional model input is synthetic aliases and typed facts only. No VPC: AWS API endpoints are reached via SDK; avoid NAT gateway, VPC endpoints, ALB and their cost/operational overhead.

## 4. Service-by-service feasibility

| Service / selection | Configuration / quota evidence | Alternative / decision | Proof for demo |
|---|---|---|---|
| Lambda Event Function | x86_64, 2048 MB initially; 25s function timeout; image <=10 GB uncompressed service limit; design target <500 MB compressed if practical; 512 MB `/tmp` default; 6 MB synchronous request/response limit for standard buffered invoke, account concurrency varies [A2,A11] | Zip deploy only if all native packages fit and pass identical tests; ECS/Fargate for long jobs post-event | Request ID, version, elapsed solve, memory usage |
| API Gateway HTTP API | payload v2.0, explicit authenticated routes, 30s integration, 10 MB service payload cap [A1]; app max 200 KiB request and 400 KiB response; exact CORS origins | REST API has more gateway features but no P0 requirement; Function URL IAM alone does not replace Cognito JWT authorization | HTTP request, 401/403, valid solve |
| DynamoDB Standard On-Demand | 400 KB item, 100 unique items/4 MB transaction, no index needed for owner/event access, byte caps [A5,A6] | RDS/Postgres needs connection and migration strategy; SQLite cannot persist across Lambda environments | Two racing commits, one winner; persisted history |
| S3 Standard | block public access, SSE-S3, bucket-owner-enforced ownership, TLS; export only, 5 min presign [A12] | JSON/CSV direct authenticated response if export service fails; S3 integration still must be shown if claimed | actual download + SHA-256 |
| ECR | one private repo per environment or dedicated shared image repo; same region as Lambda [A2]; immutable tags + digest evidence | zip avoids ECR if native dependency size verified; do not use public repo for private artifacts | image digest/commit mapping |
| Cognito | Lite/classic hosted UI candidate; public app client (no secret), authorization code + PKCE S256, admin-created users only; exact callbacks/logout; scope `seatshift/api` [A13] | external IdP is unnecessary; IAM-signed private demo if account access fails, not open writable API | unauthenticated and cross-owner rejection |
| Amplify Hosting | static Vite `dist`, manual ZIP deployment or Git connection, SPA rewrite, HTTPS; confirm conventional Hosting rather than bundled Gen 3 paid plan [A14] | private S3 + CloudFront OAC if hosting blocked and permissions/time permit; local browser + real cloud API for restricted demonstration | deployed URL, deep-link reload |
| SAM/CloudFormation | backend resources in one stack per environment, parameters/outputs and named repo; no custom deployment platform [A15] | CDK/Terraform useful at scale but extra toolchain/state | reviewed change set and stack outputs |
| CloudWatch Logs | explicit groups, 7-day retention, standard Lambda metrics, sanitized access logs [A16] | Powertools structured logging helper optional; no paid APM, high-cardinality custom metrics, verbose traces | durations and status counts |
| Bedrock P1 | runtime only, 1 bounded call per draft (max one deliberate retry), no model on solver path [A8–A9] | manual rule editor; avoid AgentCore, Knowledge Bases, vector store | actual model ID + accepted draft if implemented |

### 4.1 Regional readiness matrix

| Service | Mumbai `ap-south-1` | Secondary candidate `us-east-1` | Gate |
|---|---|---|---|
| Lambda, API Gateway, DynamoDB, S3, ECR | documented regional endpoints | documented | read-only inventory then resource creation after start |
| Cognito user pools, Amplify Hosting | regional endpoints documented | documented | exact feature/tier and ability to create app/user pool |
| CloudFormation, CloudWatch Logs/metrics | documented regional endpoints | documented | stack/role/log permissions |
| IAM, STS, billing | global or regional endpoint as appropriate | same account | short-lived session and owner-approved billing view |
| Nova Lite | APAC cross-region profile, no Mumbai direct model | direct and US profile documented | model card/profile, SCP and live invocation |
| Nova 2 Lite | global profile only | profile per card (do not assume direct) | only with explicit routing approval; not needed |

Prefer Mumbai if P0 passes. If access fails, move *entire backend* and ECR to a permitted region; never switch just one resource and assume cross-region data/permissions work. Recompute all costs and update callback origins and API issuer. For synthetic data only, us-east-1 is a practical second candidate. This is not a multi-region failover system. Service endpoint references [A7] and model cards [A8,A9] are documentation verification; no credentials were available for actual account verification.

### 4.2 Solver compute and deadline design

CPU allocated with memory: approximately one vCPU at 1769 MB per Lambda docs [A11]. Start at 2048 MB, one CP-SAT worker for reproducibility and avoid oversubscription; compare 3072 MB/4096 MB if cold/warm wall time warrants. Do not assume more workers are faster. Measure billed GB-s, cold start, memory, feasibility and frontier coverage. Keep same algorithm budgets across benchmark variants.

| Stage | Proposed budget from handler start | Contract |
|---|---:|---|
| Validate/auth/read snapshot | 2s | Fail early before solve |
| Anchor + bounded options | 16s total maximum | Monotonic clock, remaining-time checks per call |
| Independent verification and persistence | 4s | Reserve time before launching any next solve |
| Response/cleanup margin | 3s | Function 25s; inspect context remaining time |
| Gateway overhead/cold start | outside handler | Gateway 30s hard cap; p95 end-to-end target 25s, not guarantee |

Use e.g. 4s anchor and up to three 4s preference solves subject to remaining deadline; stop earlier on exhausted time, duplicate or dominated choices. CP-SAT `FEASIBLE` is not proof of optimality, `UNKNOWN` not infeasibility. Return verified partials with actual solver status and bound if available. Deduplicate objective pairs and label frontier as bounded sampled set, not global Pareto proof. Independent verifier recalculates hard rules, movement and soft penalties from assignments, not solver booleans. Any invalid result is never returnable or committable.

Cold start can consume gateway budget before handler begins. Browser abort at ~29s and show retry state; timeout does not prove no server work occurred. Use a stable solve ID/request key; read status or reuse a completed result before another run. No solve mutates published head. Commit has own durable idempotency key and payload digest. Reserve concurrency 2 only if account allows: Lambda leaves 100 concurrency units unreserved; small new accounts may not allow this configuration [A17]. If no reservation possible, use tightly restricted demo account, application quotas, throttle and operator kill switch; do not expose unauthenticated traffic. Consider split solver function only if long solver calls starve commits; same package/image, separate configured handler, not a microservice estate.

### 4.3 Asynchronous alternative (only if bounded sync fails)

```mermaid
sequenceDiagram
 actor P as Planner
 participant A as HTTP API
 participant D as DynamoDB jobs
 participant Q as SQS
 participant L as Solver Lambda
 P->>A: Submit solve request with stable ID
 A->>D: Create owned PENDING job
 A->>Q: Enqueue job ID
 A-->>P: 202 + job ID
 Q->>L: Deliver at least once
 L->>D: Conditional lease; solve and verify
 L->>D: Record terminal state and results
 P->>A: Poll with owner token
 A->>D: Read owned result
 A-->>P: Status / verified choices
```

Prefer reducing supported event size before adding jobs. If fallback approved, address DB/queue dual-write: request creates idempotent pending job, enqueue retries using same job ID, reconciliation for stranded pending jobs; do not claim atomic DB+SQS publish. Worker leases/conditional status, DLQ, bounded retries and visibility timeout based on execution limit; never process arbitrary user-provided commands. Poll with backoff (2s then up to 5s), limit owner requests, do not include guest fields in queue. Step Functions Standard offers durable multi-step orchestration but unnecessary for P0; Express has different delivery/charging semantics. EventBridge is not a job queue. If this adds >6 focused hours or threatens core path, revert and cap size. [AWS asynchronous reference](https://docs.aws.amazon.com/prescriptive-guidance/latest/patterns/process-events-asynchronously-with-amazon-api-gateway-and-aws-lambda.html).

## 5. Persistence, auth and data integrity

Proposed logical single-table design (exact contracts in Stage 09): partition `OWNER#<sub>#EVENT#<uuid>`, sort `HEAD`, `REV#<padded revision>`, `SOLVE#<id>`, `OPTION#<solve>#<id>`, `COMMIT#<key>`. Owner from verified token; input event ID validated, not a caller-supplied owner. Event listing can use an owner-scoped catalogue partition maintained transactionally; do not scan the entire table. Separate candidate records from solve metadata to avoid large item sizes. Return compact option summaries/diffs in solve response and retrieve full assignments individually if the aggregate would exceed the response cap; never truncate a plan silently. Canonical normalized JSON, schema_version, solver config/version, SHA-256 input digest and explicit base revision. 200 KiB logical cap per stored item, check DynamoDB attribute overhead as well; reject/trim unsupported input, never silently omit rules. Query paginated; consistent read for head and commit recovery.

Commit: read candidate and immutable snapshot, verify expiry, owner, hash and base revision; re-run verifier. In one TransactWriteItems: condition/update existing HEAD expected revision; put new immutable REV with not-exists condition; put COMMIT key with not-exists condition and digest. Optionally condition-check candidate existence/expiry/hash as a separate item. No ConditionCheck and Update on the same item in one transaction. Identical retry reads existing commit and returns original revision; key reused with different payload -> 409. Concurrent saves from same base: one wins; loser reloads and re-solves. DynamoDB transaction client token alone has limited idempotency window; persist durable key. TTL is asynchronous (days), so check expiry in app; explicit deletion on teardown. Candidate expiry proposed 24h; revisions retained until event deletion/teardown. [A5,A6,A18].

S3 export key `exports/<opaque owner>/<event>/<revision>/<format>` derived server-side, no caller-supplied object key. Generate deterministic sorted CSV and JSON with hash; sanitize formula-prefixed cells (`=`, `+`, `-`, `@`, tab/CR) for spreadsheet export, preserve canonical data in JSON. Export failure does not roll back committed plan. Retry from immutable revision. Presigned URLs are bearer credentials, reusable until expiry; do not log or put in public README. Default encryption with SSE-S3; no customer KMS key unless real requirement, extra IAM and cost. Bucket lifecycle 7 days for artifacts; does not guarantee immediate deletion. If versioning is enabled, remove all versions/delete markers at teardown.

Auth: Cognito code+PKCE with maintained OIDC client, access token custom scope `seatshift/api`; API Gateway issuer `https://cognito-idp.<region>.amazonaws.com/<pool-id>` and app client audience (JWT authorizer accepts client_id when aud absent), backend checks verified token_use=access and claims, owner checks per request. No ID token accepted for resource API. Scope on every state route; public `/health` returns no internals and no DB writes, or protect it. CORS unauthenticated preflight only, exact deployed + loopback development origins; no wildcard with credentials. Token storage in memory where library permits, short access token TTL and logout clearing client state, no logging tokens. Avoid SMS, federation and public signup. Admin provisions controlled demo users; never commit credentials. Test access after logout/expiry, invalid issuer, wrong audience, wrong scope, owner A vs owner B. No promise of immediate revocation of already-valid JWTs; short expiry and account removal/disable API on incident.

## 6. IAM capability matrix

| Principal | Required capability (scope to owned resources) | Explicit exclusions |
|---|---|---|
| Account owner | Billing/credits, budget, user/session provisioning, approve spending | root not for daily work; MFA |
| Deployment operator | CloudFormation change set/create/update/delete; approved deploy role PassRole; ECR upload; SAM packaging bucket, Amplify deploy as selected | no wildcard IAM administrator in runtime; not shared long-lived keys |
| CloudFormation service role (if available) | create/update/delete named Lambda/API/table/bucket/logs/user pool and associated roles/policies with boundary | scope project prefix, constrained PassRole; no broad organisational changes |
| Lambda execution role | logs CreateLogStream/PutLogEvents on own group; DynamoDB GetItem/Query/PutItem/UpdateItem/DeleteItem/transaction component actions on own table; S3 GetObject/PutObject only export prefix | no Scan unless justified, no bucket policy mutation, no IAM, no ECR push, no Bedrock if P1 off |
| API Gateway service | invoke exact function/alias via Lambda resource policy scoped to API ARN | no other function invocation |
| ECR service access | Lambda service principal repository pull permissions as required [A2] | browser and app runtime never manage repository |
| P1 model caller | bedrock:InvokeModel scoped to approved inference profile and permitted foundation model ARNs; stream permission only if used | no Marketplace admin, agents/memory/data access |
| CI | read repository, run tests without AWS credentials; optional GitHub OIDC role restricted to repo/ref/environment | never deploy from forks; no production keys in CI |

This is a permission design, not an executable universal IAM policy. Exact resource ARNs, actions, permission boundary and account SCPs must be checked with account owner; CloudFormation creation APIs may need resource `*` where resource scoping unsupported, with supported tag/name conditions and narrowly scoped roles. DynamoDB transactions authorise underlying item operations; verify policy against actual transaction rather than inventing an IAM action. Deployment approval and separate runtime role are non-negotiable. Do not disable organisational restrictions to make the optional model work. [IAM best practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html).

## 7. AI and model access feasibility

P0 has no model. Optional natural-language draft: planner supplies `Keep G1 near G2 if possible` -> bounded schema `{type: prefer_same_table, ids:[G1,G2], weight:...}` proposed for human review. Ambiguous IDs/weights trigger clarification, unsupported requests rejected. No tools to mutate, no free-form solver code, no inference of caste/religion/health. A single extraction call with schema/Pydantic validation is simpler than an autonomous agent. Strands if a bounded clarification loop really adds value, maximum 2 turns and read-only allowed tool, explicit stop; otherwise omit. No AgentCore runtime/gateway/memory, RAG or embeddings required. Explanations generated deterministically from violation IDs and movement deltas; model cannot pronounce mathematical feasibility.

| Model/alternative | Public evidence | Selection |
|---|---|---|
| Amazon Nova Lite `amazon.nova-lite-v1:0` | Converse, client-side tools; model card says no native structured outputs; Mumbai APAC profile `apac.amazon.nova-lite-v1:0` [A8] | first optional candidate, parse/validate tool arguments or JSON; no guarantee of valid output |
| Nova 2 Lite | `global.amazon.nova-2-lite-v1:0` from Mumbai; no in-region or geo profile there [A9] | reject global routing by default; no material benefit for simple extraction |
| Other Bedrock Claude/Ergo | task can be solved by lower-cost extraction; third-party entitlement and region constraints [A19] | not default; only if measured benefit and approved budget |
| Local model via Ollama / small open weights | no cloud inference cost; licensing and laptop performance model-specific | optional fallback experiment, not mandatory; manual rules preferred |
| Deterministic forms | complete core functionality without model access | default P0 and safe fallback |

Model access is usually activated on first use in commercial regions but may depend on IAM, Marketplace subscription, provider-specific requirements and account plan. Nova is Amazon model; do not assume all third-party models available. Cross-region profile requires permission to source profile and allowed destination model resources; SCP can block routing [A19]. Do not grant global model wildcard. Run `list-inference-profiles`, `get-inference-profile`, inspect exact destinations and quota, then one benign synthetic invocation only with permission/budget during authorised build. Verify actual latency, usage tokens, error codes; listing alone is not evidence. Bedrock native schema constrained output support varies; Nova Lite card explicitly lacks it. Pydantic schema rejection + one repair attempt at most + manual fallback. Separate endpoint, max input text 2 KiB, output cap 300–500 tokens, request deadline ~8s, no repeat on permission/model unavailable. No actual model access or credentials verified here.

## 8. Local development and deployment plan

```mermaid
flowchart LR
 U[Vite dev SPA] --> F[FastAPI Uvicorn on loopback]
 F --> P[Pure Python core / OR-Tools]
 F --> R[Repository port]
 R --> E[ExtendDB dev or DynamoDB Local]
 R --> M[Memory fake for unit tests]
 F --> X[Local temporary export adapter]
 S[SAM local start-api] --> P
 C[Real AWS integration tests] --> D[Isolated demo stack]
```

Windows + WSL or Linux/macOS: use one x86-compatible Docker environment, source files in Linux filesystem if WSL, not mixed Windows wheels. Bind local-only services to loopback; development credentials intentionally fake, endpoint override only in `APP_ENV=local/test`; deployment startup refuses fake auth/local endpoints. FastAPI local auth stub explicitly enabled only in test; SAM tests can inject API Gateway v2 JWT claim fixtures but do not verify actual JWT gateway behaviour. For live auth, use real Cognito test user. Separate adapters; same domain code in all modes. ExtendDB AWS-maintained open-source 1.0 is new as of Nov 2026; official local dev image uses SQLite and SigV4. Gate on Get/Query/conditional update/transaction/pagination contract, otherwise DynamoDB Local. Neither emulates all cloud behaviour, billing, IAM or quota. Use actual DynamoDB concurrent commit test for release. [A10]. No need to install LocalStack subscription or Moto beyond optional unit fakes.

Commands are future runbook examples, not executed:

```bash
# During authorised window, after approval and initial repo creation
(cd services/api && uv sync --locked && uv run pytest -q)
pnpm --dir apps/web install --frozen-lockfile
# Run these two commands in separate terminals from repo root:
(cd services/api && uv run uvicorn seatshift.api:app --host 127.0.0.1 --port 8000)
pnpm --dir apps/web dev
# separate terminal, container test
sam validate --lint --template infra/template.yaml
sam build --template infra/template.yaml
sam local start-api --template .aws-sam/build/template.yaml --env-vars local-env.json
```

Use an AWS Python 3.12 base and build single platform `linux/amd64`. Pin image digest, `uv export` from lock or install locked into Lambda task root; never copy host virtualenv. Buildx if used disable provenance manifest (`--provenance=false`) to produce single architecture image supported by Lambda. File system read-only except `/tmp`; no runtime package install. Check image imports OR-Tools and Pydantic core, tiny solve and independent verifier, then SAM event. `sam build` image package uses Docker metadata; not a second separate `--use-container` zip workflow. Container image supports up to 10 GB uncompressed; keep it lean by separating development/test/AI dependencies and excluding datasets/browser binaries.

Deployment order after start: (1) account/region/budget check; (2) minimal repo + typed solver with real example; (3) named repo + SAM backend change set (including Cognito, table, private bucket, API, log group); (4) deploy static Vite assets to conventional Amplify Hosting via manual ZIP (files at archive root) or approved Git branch; (5) configure actual domain/callback origins and rebuild static config with API URL, user pool issuer/client ID only; (6) real login then solve/commit/export; (7) capture request IDs, stack outputs, digest and version. Avoid enabling public registration to simplify demo. SPA rewrite to index.html only for application routes, not missing JS/CSS. Store configs in parameters and outputs; no secrets in VITE_* (public at build). Use one environment first, separate dev/demo only if time/cost permits. GitHub Actions CI uses lockfile installs, tests, image smoke build; manual release after review. Do not automate deployment until actual approval. [A14,A15,A20].

Rollback: record prior image digest, template commit, static build artifact and schema version. Roll back with reviewed SAM change set referencing previous image (ensure it still exists), redeploy previous static ZIP. Lambda functions resolve tag to digest on update, pushing a new tag alone does not update deployed function. Do not rollback state by deleting newer revisions; use compatible schema or forward fix, or explicitly authorized restore into new environment. Test old release can read retained revision versions. If migration impossible, freeze writes; export synthetic evidence. Cost report covers teardown. 

## 9. Observability, security and reliability proof

Structured events: request ID, route, environment, input byte count, guest/seat/rule counts, solver status, elapsed time, verified options, commit conflict outcome, cold start marker; no guest labels, raw constraints, body, JWT, presigned URL or model prompts. CloudWatch API access logs restricted to request ID/status/latency; standard Lambda Duration/Errors/Throttles/ConcurrentExecutions plus API 4xx/5xx, DynamoDB throttled requests. Record actual billed duration/memory from REPORT lines. P1 model usage logged as token counts and model ID only. Avoid high-cardinality custom metrics (event/owner ID as dimensions). Optional Powertools Logger/Metrics with small fixed dimension set; no need for OTel collector/X-Ray/Datadog during four days. If tracing needed later use OpenTelemetry/ADOT; no preview dependence.

| Risk | Controls | Acceptance test |
|---|---|---|
| invalid/oversized input or combinatorial DoS | typed schemas, 200 KiB, bounded supported size/rules/weights, max options, shared time budget | malformed/oversize rejection before solve; timeout returns no committed change |
| IDOR | claim-derived owner, every read/write/export scoped | user B cannot view/commit/export A |
| stale revision / duplicate commit | transaction + durable key | two simultaneous commits from same base, exactly one new revision |
| data leak | synthetic-only, private buckets, redaction, short URLs | anonymous GET denied; no sensitive fixtures in public repo/logs |
| compromised credentials | short-lived profiles, MFA, git secret scan | no AWS keys in bundle or history |
| solver misclassification | independent validator, status distinction | deliberately infeasible, unknown, feasible partial, invalid injected candidate |
| prompt injection | no mutation tool, typed draft allowlist, human approval | malicious text cannot publish/relax hard constraints |
| dependency vulnerabilities | lockfiles, SBOM/scan, pinned base, no preview | report high/critical reachable flaws and fix/block release |
| service throttle | bounded retries for reads; idempotency on writes, no retry storm | injected 429/503 shows retry, no duplicate mutation |
| accessibility | keyboard and list view of SVG, contrast, reduced motion | Playwright keyboard flow, manual screen-reader spot check |

RTO/RPO: no SLA. Target recover deploy within 30 min using prior artifacts during event, preserve all committed revisions unless account/data loss. No multi-region DR, no backup guarantee; synthetic export optional before teardown. Explicit release gate: actual AWS browser proof + real persisted transaction + signed-in export + independent correctness; mocks do not pass cloud gate. 

## 10. Gate schedule and fallbacks

| Gate | When (IST) | Owner role | Pass evidence / fallback |
|---|---|---|---|
| G0 | before event planning | account owner | verify membership, student status, plan/credit visibility, budget approval; no resources |
| G1 | 17 Dec 08:00–09:00 | cloud owner | identity, region, permissions, concurrency, service access; if blocked choose permitted region or confirm SAM-only eligibility |
| G2 | by 10:00 | solver owner | image import + tiny solve/verifier; if fail test supported stable version/zip or simplify |
| G3 | by 14:00 | both | real browser→AWS solver; if late drop P1, marketing polish, extra integrations |
| G4 | evening 18 Dec | both | versioned save and alternatives, security gates; reduce supported size/rules if unreliable |
| G5 | 19 Dec | both | actual paired benchmark and latency/cost, optional AI only if P0 stable |
| G6 | 20 Dec | both | final audit, signed-out video, release evidence, approval; teardown or explicitly funded retention |

If Amplify unavailable, deploy static via private S3+CloudFront OAC only if permissions and time permit, or local UI + protected real AWS API (label accurately). If Cognito unavailable, use private local UI calling IAM-authorized cloud endpoint through a trusted local proxy; no public write access or access keys in browser. If S3 export fails use authorised direct download and mark S3 unverified, fix or disclose. If cloud deployment inaccessible, confirm official local AWS technology eligibility; demonstrate actual SAM local execution and, if validated, ExtendDB; do not claim a deployed product. If no qualifying AWS use can be demonstrated, stop and reassess eligibility. No fabricated logs or results.

## 11. Official source register (checked 8 Dec 2026)

- A1 [HTTP API quotas](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-quotas.html), [JWT authorizer](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html).
- A2 [Lambda images and ECR permissions](https://docs.aws.amazon.com/lambda/latest/dg/images-create.html), [Python base images](https://docs.aws.amazon.com/lambda/latest/dg/python-image.html).
- A3 [Powertools cross-platform builds](https://docs.aws.amazon.com/powertools/python/latest/build_recipes/cross-platform/).
- A4 [OR-Tools release metadata](https://pypi.org/project/ortools/), [10.0 RC](https://pypi.org/project/ortools/10.0.0rc1/), [CP-SAT](https://developers.google.com/optimization/cp/cp_solver).
- A5 [DynamoDB constraints](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Constraints.html), [transactions](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/transaction-apis.html).
- A6 [on-demand capacity](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/on-demand-capacity-mode.html).
- A7 AWS regional references: [Lambda](https://docs.aws.amazon.com/general/latest/gr/lambda-service.html), [API Gateway](https://docs.aws.amazon.com/general/latest/gr/apigateway.html), [DynamoDB](https://docs.aws.amazon.com/general/latest/gr/ddb.html), [Cognito](https://docs.aws.amazon.com/general/latest/gr/cognito.html), [S3](https://docs.aws.amazon.com/general/latest/gr/s3.html), [ECR](https://docs.aws.amazon.com/general/latest/gr/ecr.html), [Amplify](https://docs.aws.amazon.com/general/latest/gr/amplify.html), [CloudFormation](https://docs.aws.amazon.com/general/latest/gr/cfn.html), [Logs](https://docs.aws.amazon.com/general/latest/gr/cwl_region.html).
- A8 [Nova Lite model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-lite.html).
- A9 [Nova 2 Lite model card](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-nova-2-lite.html).
- A10 [ExtendDB announcement](https://aws.amazon.com/about-aws/whats-new/2026/11/aws-extenddb-1-0/), [setup](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/ExtendDB.html), [DynamoDB Local](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.html).
- A11 [Lambda quotas](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html).
- A12 [S3 presigning](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html).
- A13 [Cognito security](https://docs.aws.amazon.com/cognito/latest/developerguide/user-pool-security-best-practices.html), [PKCE/token endpoint](https://docs.aws.amazon.com/cognito/latest/developerguide/token-endpoint.html), [custom scopes](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-user-pools-define-resource-servers.html).
- A14 [Amplify manual deploy](https://docs.aws.amazon.com/amplify/latest/userguide/manual-deploys.html), [rewrites](https://docs.aws.amazon.com/amplify/latest/userguide/redirects.html).
- A15 [SAM build](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-build.html), [SAM deploy](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference-sam-deploy.html).
- A16 [Powertools](https://docs.aws.amazon.com/powertools/python/latest/), [CloudWatch pricing](https://aws.amazon.com/cloudwatch/pricing/).
- A17 [reserved concurrency](https://docs.aws.amazon.com/lambda/latest/dg/configuration-concurrency.html).
- A18 [DynamoDB TTL](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/TTL.html).
- A19 [model access](https://docs.aws.amazon.com/bedrock/latest/userguide/model-access.html), [inference profiles](https://docs.aws.amazon.com/bedrock/latest/userguide/inference-profiles-support.html), [global inference IAM](https://docs.aws.amazon.com/bedrock/latest/userguide/global-cross-region-inference.html), [structured outputs](https://docs.aws.amazon.com/bedrock/latest/userguide/structured-output.html).
- A20 [SAM local start-api](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/using-sam-cli-local-start-api.html), [Mangum](https://mangum.fastapiexpert.com/).

**Decision status:** recommendation for architecture approval, not actual service availability certification. Account entitlement, exact regional rates, lock resolution, image build, permissions and tests are open. Next: general documentation only after approval.
