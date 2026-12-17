# SeatShift | 03 AWS cloud architecture and operations design

Version 0.9 · 8 December 2026 · Planning only. Governing decisions: [AWS feasibility](reference/AWS_TECHNOLOGY_FEASIBILITY.md), [cost plan](reference/AWS_COST_AND_RESOURCE_PLAN.md), [technology decisions](reference/TECHNOLOGY_DECISIONS.md). Primary region ap-south-1, alternate region only after explicit approval. Actual permissions, quota, pricing and access remain untested. No provisioning or code before 17 Dec 08:00 IST. Architecture goal: real cloud optimisation and transactional persistence with minimal infrastructure.

## 1. HLD / deployment topology and service traceability

```mermaid
flowchart TD
 U[Planner browser] -->|HTTPS| H[Amplify static hosting]
 U -->|PKCE| C[Cognito managed login]
 U -->|JWT + HTTPS| G[API Gateway HTTP API]
 subgraph Mumbai[AWS ap-south-1 preferred]
 G -->|v2 event| L[Lambda x86_64 / AL2023 / Python 3.12]
 E[ECR immutable image] --> L
 L -->|Conditional transaction| D[(DynamoDB on-demand)]
 L -->|Private export| S[(S3 SSE-S3)]
 L -->|Redacted logs| W[CloudWatch]
 I[SAM / CloudFormation] -. deploy .-> G
 I -. deploy .-> L
 I -. deploy .-> D
 I -. deploy .-> S
 I -. deploy .-> C
 end
 U -->|5-minute presigned GET| S
 L -. optional synthetic extraction .-> B[Approved Bedrock APAC profile]
```

Amplify hosted front end can be globally delivered; do not claim India-only processing merely from API region. Bedrock APAC cross-region routing may use other countries. Only synthetic data permitted in this release. No VPC/NAT: all managed AWS APIs over TLS; no RDS, Redis or private network dependency. Lambda code never receives raw credentials; runtime role supplies temporary credentials. Hosting is static Vite output, no SSR.

| Service | Requirement / business role | MVP configuration | Evidence and fallback |
|---|---|---|---|
| Amplify | R15/R17 web delivery | One app, manual/reviewed release, SPA rewrite excluding assets, HTTPS, no secrets | Browser URL and build ID; alternate private local UI connecting real protected API |
| Cognito | R01/R02 owner identity | Controlled pool, self-signup off, public app client with no secret, OAuth code + PKCE | Real login, invalid-token tests; private IAM-authorised demo only if approved |
| HTTP API | R15 secure ingress | v2 Lambda proxy, JWT authoriser, exact origins, routes and throttle | HTTP logs and smoke tests; no anonymous solve |
| Lambda | R07/R08/R16 optimisation and API | 2048 MB x86_64, 25s timeout, 16s aggregate solver, one worker | real duration, image digest, cloud result; smaller supported scale if slow |
| ECR | R15 reproducible runtime | Same region as Lambda, scan on push if available, immutable tags, retain current + rollback | digest pinned and smoke-tested; no browser pull |
| DynamoDB | R11/R13 authoritative revisions and counters | On-demand table, PK/SK, encryption default, TTL attribute `ttl`, no GSI | transaction race proof; local emulator not cloud evidence |
| S3 | R12 private exports | Block Public Access, owner-enforced, SSE-S3, TLS-only, lifecycle 7d | authorised download, unauthorized denied, digest match |
| CloudWatch | R15/R16/R20 operational visibility | Structured log group, 7d retention, native metrics, bounded queries | actual request ID/duration/status; no payload logs |
| SAM/CloudFormation | R15 reproducible deployment | Named stack and explicit parameters, change-set review | stack event + output inventory; rollback previous image |
| Bedrock optional | R22 natural-language constraints | Nova Lite APAC profile only if approved, synthetic IDs, model feature off by default | real invocation + human review; manual form fallback |

Canonical machine-readable [AWS manifest](manifests/aws_services.yaml). Cloud account owner must approve spending, resource names, region and roles; actual stack outputs stored in private operator notes, not public repo secrets. Exact ARN substitutions only after deployment. Resource names prefix `seatshift-demo`; S3 globally unique suffix account/region or approved generated name. Separate staging/local and demo; do not deploy to existing shared production stack.

## 2. Cloud LLD: configuration and interfaces

| Parameter | Default / validation |
|---|---|
| APP_STAGE / AWS_REGION | demo / ap-south-1, nonempty allowed stage/region; no implicit fallback |
| TABLE_NAME / EXPORT_BUCKET | mandatory deployed outputs, no browser credentials |
| COGNITO_ISSUER / APP_CLIENT_ID | exact pool issuer and client ID; region/account verified |
| WEB_ORIGIN | exact deployed HTTPS origin; local origin only local environment |
| MAX_GUESTS, MAX_SEATS | 200 upper caps, lower after benchmark; same server advertised configuration |
| MAX_TABLES / MAX_RULES / MAX_CHANGES | 30 / 500 / 50 |
| MAX_BODY_BYTES / MAX_RESPONSE_BYTES / MAX_ITEM_BYTES | 204800 / 409600 / 204800 |
| SOLVER_TOTAL_SECONDS / FUNCTION_TIMEOUT | 16 / 25; HTTP max 30 |
| SOLVER_WORKERS / SEED | 1 / recorded deterministic seed; reproducibility qualified |
| GLOBAL_SOLVE_LIMIT / OWNER_HOURLY / OWNER_DAILY | 500 / 30 / 100; fail closed if counter fails |
| RESULT_TTL_SECONDS / SIGNED_URL_SECONDS | 86400 / 300; logical expiry authoritative |
| AI_ENABLED / AI_TOTAL_CALLS | false / 0 unless P1 approved; max 100 total physical calls if enabled |
| BEDROCK_PROFILE_ID | absent unless P1; exact approved APAC ID and destination ARNs |
| LOG_LEVEL / LOG_RETENTION_DAYS | INFO / 7; no sensitive payload logging |

Vite public build variables: API base URL, Cognito domain, issuer/client ID, redirect URI, feature flag and displayed cap; these are public configuration, no AWS credentials. Fail startup when required vars missing; no unauthenticated dev fallback in demo. Application cap lower than schema upper max accepted and shown in UI (configuration updated with release). Export signing uses role and exact object; short-lived URL never logged. SDK clients configure short connect/read timeouts and bounded retries; no retry of solver inside same invocation. Cloud event adapter trusts gateway authorizer context only when invoked via scoped gateway permission and checks access-token `token_use`, scope, sub, issuer/client constraints. Local server verifies tokens with JWKS or explicit local-only test auth that fails startup outside local stage. No `X-Owner` bypass.

### Cognito and browser security

Code flow with PKCE S256, random state and nonce where applicable, exact registered callback/logout URLs, no implicit flow. Controlled accounts created by account owner; no public signup or SMS. Token scope `seatshift/api` custom resource server scope on every protected route (actual scope name configured in IaC); use access token, not ID token. API Gateway JWT checks issuer and audience/client ID and route scopes; backend additionally checks token_use/access and subject. See [JWT authorizer](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html). Prefer in-memory tokens and short access lifetime (~15m, validate allowed pool config); refresh handling via supported SDK with bounded lifetime, no persistent token storage by default; if library storage unavoidable document risk and choose session storage only with approval. Logout clears query/cache and tokens; cannot guarantee already issued token immediate revocation. CORS exact origin, methods and `Authorization,Content-Type,Idempotency-Key`, no wildcard credentials; allow preflight unauthenticated but no protected operation. CSP for self + explicit API/Cognito endpoints, frame denial, referrer no-referrer, nosniff. Never embed signed URLs in analytics.

## 3. IAM design and trust boundaries

| Principal | Allowed | Forbidden / condition |
|---|---|---|
| Account owner | credits/billing/Budgets, create controlled users, approve deploy/teardown | root daily use, shared access keys |
| Deployment operator | reviewed CloudFormation change sets, packaging, ECR push, Amplify deployment; PassRole only exact deployment/runtime role | no uncontrolled organisation-level changes; MFA/short session |
| CloudFormation role | create/update/delete named project resources and limited roles, tags/boundary where supported | no blanket IAM administrator, resource scope where API supports |
| Runtime role | DynamoDB GetItem/Query/PutItem/UpdateItem/DeleteItem/transaction item operations on exact table; BatchWriteItem for bounded delete; S3 GetObject/PutObject/DeleteObject on export prefix and ListBucket scoped prefix; log stream/write own group | no IAM, ECR push, public bucket policy, unrelated table, scans by default; no model if off |
| API Gateway service | Lambda invoke on exact function scoped by API source ARN | no general invoke |
| ECR service | Lambda service pull on exact repo as required | no app/browser management |
| P1 model principal | bedrock:InvokeModel on approved profile and destination foundation model ARNs | no arbitrary global profile, no agents/memory/tools mutation |
| CI | test without cloud secrets; optional repo/ref/environment-scoped GitHub OIDC deployment role | never deploy from fork/untrusted PR; no long-lived keys |

Permissions are capability design, not universal executable policy. Account owner must verify SCPs, permission boundaries and actual actions; DynamoDB transactions authorise underlying item actions, not invented transaction IAM action. Add `dynamodb:ConditionCheckItem` where required by policy and test actual transaction. No browser direct data access. Bucket policy denies non-TLS; default encryption AWS-managed; no custom KMS or Secrets Manager without need. Logs pre-created by stack so runtime need not create arbitrary log groups. Tags Project=SeatShift, Event=WinterHacks2026, Stage=demo, Owner=team-approved-alias, Expiry=review date. No PII tags.

## 4. Infrastructure/deployment design (not executable implementation)

SAM will declare HTTP API, Lambda image function, log group, DynamoDB table, S3 bucket, Cognito pool/client/resource server, role/policies, API invoke permissions and stack outputs. ECR and Amplify may be independently managed bootstrap/hosting resources with explicit inventory, ownership and teardown; do not pretend stack deletion automatically cleans these. Parameterise stage, region, allowed origin, callback URLs, caps and feature flag. S3 packaging bucket managed separately and never delete shared resources. `DeletionPolicy`/`UpdateReplacePolicy` for stateful resources must be reviewed: retain data through rollback, explicitly delete only on approved teardown. Stack updates should not replace DynamoDB table/pool inadvertently. No provisioned concurrency, NAT, reserved DB or recurring paid plans.

During authorised build only: verify account identity with AWS CLI SSO and `sts get-caller-identity`; inspect Lambda account concurrency, applicable API/DynamoDB quotas, service endpoints and credits/plan; confirm exact regional rates, ECR and CloudFormation access. Run `sam validate --lint`, `sam build --use-container` (image build for x86_64), actual container import OR-Tools and tiny solve, review `sam deploy` change set and image repository; deploy named stack with approved parameters. Provision controlled demo users without passwords in repository/terminal capture. Build Vite using frozen lock and deployed public values; publish static assets to Amplify, verify callback/CORS. Run real HTTPS login, solve, commit, competing saves, export and owner denial. Record stack ID, region, image digest, version and timestamps. Never run deploy commands before build-window check or without owner approval. Source runbook includes [approved deployment and teardown procedures](reference/AWS_COST_AND_RESOURCE_PLAN.md#6-deployment-resource-plan-authorised-window-only).

### Local parity

Use uv and pnpm lockfiles, Python 3.12 and stable OR-Tools 9.15.6755 candidate, Node 22 compatible Vite. FastAPI/Uvicorn local, Vite dev server; repository ports point to ExtendDB gated by transaction and conditional write smoke tests, else DynamoDB Local. Local fake storage adapter returns local file only under local mode and no cloud proof claims. SAM local validates API event shape and Linux native dependency. Unit tests use in-memory adapters for deterministic cases; concurrency tests also real DynamoDB because emulator may differ. `AWS_ENDPOINT_URL_DYNAMODB` local-only, no endpoint override in cloud. Separate profiles/region and resource names. Do not create project-specific fixtures or app before authorised start. Unrelated AWS practice permissible only under competition rules.

## 5. Operational objectives and failure handling

| Failure | Detection | Response |
|---|---|---|
| Solver exceeds budget | elapsed/remaining, CP status | return verified partial or UNKNOWN; no mutation |
| cold start / gateway timeout | HTTP timeout, Lambda duration | status lookup by solve UUID; same key; no duplicate work |
| DynamoDB transient | typed AWS error/transaction conflict | bounded retry within deadline, read durable receipt, 503 if unresolved |
| stale head | condition failure | 409, reload, reapply explicitly |
| S3 unavailable | export put/get error | 503, regenerate; published head unaffected |
| Auth/region denied | login/permission error | fail closed; account owner resolves, no weakening auth |
| Global allowance exhausted | atomic counter condition | 429, operator cost review |
| Model invalid/unavailable | schema check / profile denied | manual editor, feature off |
| Native wheel issue | container import smoke | stable compatible pin, test; no pretending local success is cloud |

Metrics: invocations/errors/throttles/duration/GB-seconds, API 4xx/5xx and latency, solver status/options/verifier rejections, commit conflicts/duplicates, consumed capacity sampled, export status. CloudWatch JSON log keys requestId, event pseudonymous hash, operation, status, elapsedMs, counts, errorCode, version; no body/token/alias/raw constraints or signed URL. Track p50/p95 and cold/warm using actual Lambda reports. Alarm or manual review on any verifier rejection, unexpected errors, 429 spike, budget alert. Small demo no uptime SLA; target p95 <=25s at measured cap. Keep rollback image and last release build; rollback app only if persisted schema compatible, never restore old mutable head globally. RTO/RPO are not contractually established; MVP recover from app failure by redeploy/retry, data loss risk explicitly acknowledged; enterprise PITR, backups, restore drill and separate RTO/RPO review after event.

## 6. Cost and resource plan

Approved planning envelope $4–12 before credits, $4–5 normal target; $12 ceiling subject to owner consent. Reference rates are not Mumbai quotes. 500 solves × 12s × 2GB =12,000 GB-s, 2,000 other requests ×0.5s×2GB=2,000 GB-s. At illustrative $0.0000166667/GB-s compute $0.2333, requests $0.0005; API $0.0025; DynamoDB estimated $0.0254 writes/$0.0021 reads/$0.0033 storage, ECR $0.0133, hosting build $0.60/delivery $0.15, subtotal $1.0304 before uncertainty reserves. Stage 09 adds counters, idempotency and audit records: measure actual consumed capacity and recalculate; even an extra 10,000 reference WRU ~ $0.00625 before region differences. Large snapshot writes scale with rounded bytes; no flat per operation price. Optional model max 100 physical calls, zero by default. [Cost plan](reference/AWS_COST_AND_RESOURCE_PLAN.md) contains reference source rates and stress estimates; [Lambda pricing](https://aws.amazon.com/lambda/pricing/), [DynamoDB pricing](https://aws.amazon.com/dynamodb/pricing/on-demand/), [Amplify pricing](https://aws.amazon.com/amplify/pricing/).

Hard application admission: 30 solves/owner/hour, 100/day, 500 build-wide; include held-out cloud smoke budget, local bulk evaluation. API solve throttle 1/s burst2, others 5/s burst10 target best-effort; reserved concurrency 2 only if account quota allows (leave unreserved units), emergency set reserved concurrency 0 only operator approval, halts all function routes. No hard cloud bill guarantee: throttles and budgets notifications delayed, other requests can incur charges. $5 alert stop optional AI; $10 review/freeze nonessential work; projected >$12 no approval stop billable work. Check dashboard twice daily, track actual charges and regional rates, account plan and credit expiry. No paid upgrade or provisioning without explicit approval. Use one controlled pool, no anonymous app writes, 7d logs/exports, 24h logical candidate retention, cap storage/image size, no always-on server. Teardown after judging access need confirmed; keep video and sanitised evidence public independent of deployed endpoint.

### Resource teardown runbook

1. Obtain owner approval and confirm judge access expectations; record final release evidence, export sanitised synthetic results and check actual costs.
2. Disable public/demo ingress or revoke demo accounts, disable AI, set solver off; wait for in-flight requests. Confirm no unrelated shared resources in inventory.
3. Empty only named project S3 export prefix/bucket (versions/delete markers if enabled; no broad bucket deletion). Remove project exports and records according to approved retention. No irreversible deletion until backup/evidence verified.
4. Delete named SAM stack after reviewing retained resources and change set/resource inventory. Wait for completion; inspect DELETE_FAILED and retained resources explicitly, not blindly retry broad commands.
5. Delete only confirmed project ECR images/repository, Amplify app, packaging artifacts, retained DynamoDB table/pool/logs if approved. Keep account-wide budget alerts unless owner decides otherwise; do not remove shared role/bucket.
6. Re-list by names/tags and check region-specific resources; verify no recurring resources. Billing lag can produce later charges. Record deletion timestamps, resource IDs, any retained resource and reason. Review bill again after settlement.

## 7. Fallback and scaling decisions

Priority: reduce scale to reliable 50/100 guests; if insufficient despite bounded sync, propose async SQS with job ID, visibility/timeout, idempotency, DLQ, polling and cost revision—requires new ADR/API amendment and available time, not P0. Split same package into separate solver Lambda only if concurrency starves commit. If Cognito/Amplify fails, approved private IAM-auth cloud demo or local UI protected backend; do not expose unauthenticated mutation. If account blocked entirely, actual qualifying SAM local option only after organiser clarification, do not claim deployment. If AWS service fails and no compliant fallback, stop/re-scope. Post-hackathon: async queue, per-tenant quota, WAF where applicable, managed identity federation, backup/DR, infrastructure environments, load tests and regional residency review. No untested scalability claim.
