# SeatShift — AWS cost and resource plan
**Winter Hacks 2026 | Code Blooded | Stage 08 | 8 December 2026 | v1.0 | Planning only**

This plan implements the approved SeatShift V2 scope and proposed technology decisions; see [AWS feasibility](AWS_TECHNOLOGY_FEASIBILITY.md) and [technology decisions](TECHNOLOGY_DECISIONS.md). No infrastructure, repository, project fixtures or application code has been created. All provisioning/deployment/test commands are for the authorised window starting **17 December 08:00 IST** and require account-owner approval. This document is not an AWS invoice or a spending authorization.

## 1. Executive cost decision

Retain the Stage 07 four-day planning envelope of **$4–12 gross before credits**, subject to explicit approval. Use a **$12 proposed maximum planned spend**, not a guaranteed hard cap, and an operational target below $5. The normal workload's modelled direct reference charges are about $1–2 before unknown regional/account-specific items; retain margin for hosting, retry, storage, taxes and billing uncertainty. Actual AWS regional price selection and account credits were not accessible. Do not claim exact Mumbai prices or a zero bill. Use AWS Pricing Calculator and the account's billing console before provisioning. Account owner must approve any plan change and any spend above the original envelope; if no approval, use local workflow or stop.

| Item | Decision |
|---|---|
| Primary region | ap-south-1 if all P0 services permitted and cost confirmed |
| Alternative | us-east-1 if Mumbai P0 inaccessible, synthetic-only, recompute pricing |
| Account | owner-approved isolated account or project-scoped roles in existing account |
| Compute | Lambda Event Function x86 2 GB, 25s timeout; 16s total solver budget |
| Persistent resources | one on-demand table, one private export bucket, one image repo, one Cognito user pool, one static Hosting app, explicit log groups |
| Default inference | disabled (P0 needs no model) |
| Budget control | alerts at $5/$10, application counters, private demo, throttles, kill switch |
| Post-event | teardown after evidence/submission verification unless explicitly funded retention |

## 2. Account, region and credits readiness

Public AWS Free Tier terms describe new-customer credit offers and a Free plan with restricted service access/time; paid accounts can incur usage beyond credits. Free plans are generally ineligible for other promotional offers; don't assume event credits can be stacked or used without plan change. The Winter Hacks credit request form advertises $100 per team; award/eligibility/redemption not established. Builder Center student rewards, account credit and skill-building benefits are separate. Student verification required for eligible Amazon interview consideration per competition conditions; no implication of automatically receiving an interview. Verify individual registration and profiles, not shared identities. [C1–C3].

| Readiness item | Status on 8 Dec | Required evidence / owner action |
|---|---|---|
| Actual team count and available hours | Open, assume 2 / 84 focused hours | confirm final team and role assignment |
| AWS owner and account plan | Open | identify account owner; screenshot plan/credit eligibility with account identifiers redacted |
| Credit amount/expiry/services | Open | Billing → Credits: available balance, expiration, service exclusions; no public screenshot of sensitive billing data |
| Payment / tax | Open | confirm accepted payment instrument and applicable taxes; never share payment details in chat/repo |
| Free plan service restrictions | Open | verify Lambda, ECR, API, DynamoDB, S3, Amplify, Cognito, CloudFormation, Logs access on plan |
| IAM/session | Open | owner-approved temporary credentials or SSO, MFA, separate deploy/runtime role |
| Regions and SCP | Public docs checked, actual access open | confirm selected region in account and org SCP/permission boundary, no disabling governance |
| Lambda concurrency | Open | account settings; reduced quotas possible; reserve 2 only if >=100 unreserved remain |
| Cognito | Open | Lite/classic UI, ability to create pool/client/domain and controlled users |
| Hosting | Open | conventional Amplify Hosting rather than fixed Gen 3 bundle; manual static deploy permitted |
| Model access | Open / optional | no P1 unless IAM, profile, quota and successful synthetic call verified |
| Budget ceiling | Proposed $12, unapproved | owner explicitly accepts or chooses lower cap; no automatic upgrade |

Pre-event administrative checks should not create project infrastructure or project repo; if organisers disallow even account setup actions for project, follow stricter rules. Independent unrelated AWS practice is permitted according to approved Stage 00 understanding. Confirm any ambiguity in writing. Do not activate a paid plan, redeem credit requiring plan change, create budget resources or run billed test without explicit approval. No need for Amazon interview eligibility data in public submission.

### 2.1 Read-only account inspection runbook

Run after owner authorizes account inspection, and perform project-specific work only within competition window. Use a named AWS CLI profile rather than hard-coded credentials. These commands are examples, not executed here.

```bash
export AWS_PROFILE=<approved-profile>
export AWS_REGION=ap-south-1
aws sts get-caller-identity --profile "$AWS_PROFILE"
aws configure list --profile "$AWS_PROFILE"
aws lambda get-account-settings --region "$AWS_REGION"
aws service-quotas list-service-quotas --service-code lambda --region "$AWS_REGION"
aws service-quotas list-service-quotas --service-code apigateway --region "$AWS_REGION"
aws service-quotas list-service-quotas --service-code dynamodb --region "$AWS_REGION"
aws service-quotas list-service-quotas --service-code cognito-idp --region "$AWS_REGION"
# only if P1 is approved
aws bedrock list-inference-profiles --region "$AWS_REGION"
aws bedrock get-inference-profile --inference-profile-identifier apac.amazon.nova-lite-v1:0 --region "$AWS_REGION"
```

Some quotas may not be exposed through Service Quotas or permissions may block listing; use AWS console quotas/account settings and record unknowns. Do not request quota increases by default. `get-caller-identity` output contains account ID/ARN; keep internal and redact public evidence. Verify regional prices in Pricing Calculator with selected region, tier and plan. Price List API may be used where permissions allow; its pricing endpoint region is not the product region. Record effective rate, currency, unit, quote date, location, billing plan, free tier assumption and URL/export. List API is not invoice and discounts differ. If actual rate missing, use conservative allowance or defer service. [C4].

## 3. Resource inventory and lifetime

All IDs below are proposed naming conventions; actual IDs recorded after creation. Tag where supported `Project=SeatShift`, `Environment=demo|dev`, `Owner=<team alias>`, `ExpiresOn=2026-12-21`, `ManagedBy=SAM|manual`. Tags not retroactive cost assurance; enable cost allocation where available, use isolated account or account-level budget. Never delete unrelated shared resources. Only one demo environment required; avoid duplicating all resources for dev.

| Resource | Quantity / target | Lifecycle and cost driver | Owner |
|---|---|---|---|
| SAM backend stack | 1 `seatshift-demo` | no separate SAM execution fee; underlying resources bill | cloud member |
| Packaging artifacts bucket/repo | existing dedicated or new if necessary | track generated SAM resources; no broad shared deletes | cloud member |
| Lambda | 1 Event Function, optional split only if necessary | requests and billed GB-s; no provisioned concurrency | cloud member |
| API Gateway | 1 HTTP API, one stage | request units + transfer | cloud member |
| ECR | 1 private repo, <=3 image versions, ~1 GB stored target | monthly GB + scanning/transfer; retain last known-good digest | cloud member |
| DynamoDB | 1 Standard on-demand table | item-size-rounded read/write units + storage; TTL for transient candidates | cloud member |
| S3 | 1 private exports bucket | stored bytes and GET/PUT/egress; 7d lifecycle | cloud member |
| Cognito | 1 Lite candidate pool, 1 public app client, <=5 demo users | MAU/tier, avoid SMS/federation/advanced features | cloud member |
| Amplify | 1 conventional static app, 1 branch | build minutes if Git, stored deploys, bytes served | frontend member |
| CloudWatch | Lambda/API groups, 7-day retention | ingestion, storage, queries, optional metrics/alarms | both |
| Budget alerts | 1 project or account cost budget | verify AWS Budgets charges if using actions; basic email alert | account owner |
| Bedrock optional | no provisioned throughput or agent resources | per-call input/output tokens, profile, reasoning/cache if used | solver member |
| Local | OR-Tools, uv, pnpm, Docker, ExtendDB/SAM | no cloud service charge; hardware/time costs separate | both |

No VPC/NAT, EC2, Fargate service, RDS/Aurora, Elasticache, OpenSearch, AgentCore, EKS, external paid observability, custom DNS, premium WAF, paid SMS or permanent GPU. SQS/DLQ optional fallback only after approval; separate cost estimate if activated. No PITR or backups by default for synthetic disposable data; if enabled, include cost and teardown. Do not deploy a new service just to increase count.

## 4. Pricing evidence and calculation methodology

Prices below are USD gross list reference examples, primarily US public examples, not a current quote for Mumbai. Source pages checked in this stage; where region-specific table not extracted, use reference rates explicitly labelled. Units are GB-s, million request units, GB-month, MAU, minute or token. Calculations assume 4/30 month fraction for prorated examples; actual AWS rounding/proration and retention can differ. Credits/free tier ignored so not double-counted; usage shared with other account resources can exhaust allowances. All rates should be replaced by actual region/tier rate before deployment. [C5–C14].

| Component | Public reference rate / known billing unit | Pricing caveat |
|---|---|---|
| Lambda Event x86 duration | $0.0000166667/GB-s example | regional tiers, actual billed init/runtime, memory |
| Lambda requests | $0.20 per million reference | invocations including errors/retries |
| API Gateway HTTP | $1 per million request units example | large payload billing chunks; egress extra; exact Mumbai quote open |
| DynamoDB Standard writes | $0.625 per million WRU example | round each item to 1 KB, transactional multiplier 2 |
| DynamoDB Standard reads | $0.125 per million RRU example | round each to 4 KB, strong 1/eventual 0.5/transactional 2 |
| DynamoDB storage | $0.25/GB-month example | actual stored bytes incl attributes and indices; backups separate |
| ECR storage | $0.10/GB-month public reference | image layers, transfer/scan regional/account terms |
| Amplify conventional Hosting | $0.01/min standard build beyond applicable free allocation; $0.15/GB served public reference | verify storage rate and plan, manual deploy may avoid managed build; Gen 3 separate |
| S3 Standard | per GB-month, PUT/GET and transfer | use allowance pending region; no exact Mumbai rate extracted |
| CloudWatch | ingestion/archival/query, metrics, alarms | use allowance pending region; logs may have tiered rates |
| Cognito | public Lite MAU free tier 10k eligible direct users; example $0.0055 per MAU beyond | verify account eligibility, region, tier and extra auth features; do not assume zero |
| Bedrock optional | published 2025 Nova Lite illustrative $0.06 / $0.24 per million input/output tokens | old official reference, not current Mumbai quote; recheck current pricing before enabling |
| Transfer and taxes | region, destination and account dependent | budget explicitly, don't assume all egress free |

### 4.1 Expected four-day workload (planning assumptions)

500 solve calls (including benchmark repeats and smoke tests), average billed 12s at 2 GB; 2,000 other requests averaging 0.5s at 2 GB. 100 successful commits, 500 ordinary metadata writes; each solve persists 2 KB metadata + up to 3 candidate records averaging 20 KB each; revisions average 40 KB; actual size measured and caps enforced. 1,000 total S3 operations, ≤0.1 GB objects, ~1 GB ECR layers, 60 managed build minutes if used, 1 GB static bytes served, ≤0.1 GB logs, ≤5 controlled users, 100 optional model calls (1,000 in/300 out tokens). All user data synthetic. One solve can contain several CP-SAT runs; count *Lambda invocation* not individual internal solver call. Cold starts, errors, retries and CORS preflight can add work. Cost model includes a generous margin.

### 4.2 Worked compute, database and hosting model

Formulae:

- Lambda compute = sum over invocations (billed seconds × allocated GB × regional rate). Request price = count × rate/1e6.
- RRU strong = ceil(item size KB/4); eventual = half strong; transaction = twice strong. WRU = ceil(item size KB/1), transaction = twice normal. Count actual operations, not user actions; failed conditional writes can still incur units.
- Storage = average GB × fraction month × rate (estimate). Requests + egress added separately.
- Model cost = (input tokens × price per M + output tokens × price per M)/1e6, plus any feature-specific charges.

| Component | Arithmetic | Reference cost |
|---|---|---:|
| Solver compute | 500×12×2 = 12,000 GB-s × 0.0000166667 | $0.2000 |
| Other compute | 2,000×0.5×2 = 2,000 GB-s × 0.0000166667 | $0.0333 |
| Lambda requests | 2,500×0.20/1e6 | $0.0005 |
| HTTP API | 2,500×1/1e6 (assume ≤512 KB billed unit) | $0.0025 |
| Solve writes | 500×(2+3×20)=31,000 WRU | included below |
| Commit writes | 100×2×(2+40+1)=8,600 WRU | included below |
| Other writes | 500×2=1,000 WRU | included below |
| DynamoDB write subtotal | 40,600×0.625/1e6 | $0.0254 |
| DynamoDB reads | 500×10 + 100×(5+10+1) + 2,000×5=16,600 RRU ×0.125/1e6 | $0.0021 |
| DynamoDB storage | 0.1 GB×4/30×0.25 | $0.0033 |
| ECR storage | 1 GB×4/30×0.10 | $0.0133 |
| Hosting build | 60×0.01, ignoring free allowance | $0.6000 |
| Hosting served | 1 GB×0.15 | $0.1500 |
| **Reference subtotal** | sum of priced lines above | **$1.0304** |

The larger candidate snapshot estimate intentionally replaces Stage 07's rough ≤20,000 read/write-unit assumption; DynamoDB charges by rounded item size and transactions, not simply by item count. Reads are illustrative strong-consistency equivalent; use `ReturnConsumedCapacity=TOTAL` in authorised integration tests to replace assumptions. If candidate count/size higher, cost scales with item size, so keep item caps and observe usage. Include head read, candidate read, commit recovery, metadata queries and failed conditions in actual estimate.

| Additional uncertainty reserve | Planning allowance |
|---|---:|
| S3 requests, storage, API/data transfer and ECR transfer | $0.50 |
| Hosting stored assets/extra build, regional plan differences | $0.50 |
| CloudWatch logs and queries / limited metrics | $0.75 |
| Cognito small controlled pool | $0.50 |
| Optional model usage (only if approved) | $0.75 |
| Additional tests, failed requests, region, taxes and billing delay | $2–8 |

Thus operational planning target ~$4–5 before additional contingency, envelope $4–12. The $2–8 additional contingency is a reserve, not expected normal consumption; if all upper allowances are simultaneously needed, recalculate and seek approval rather than exceed $12. These reserves are not quoted service prices; with P1 disabled remove its allowance. Published rate subtotal excludes credits and these uncertainty reserves. Model reference example: 100×1,000=0.1M input, 100×300=0.03M output; 0.1×0.06+0.03×0.24=$0.0132 at historical Nova Lite reference. If actual chosen rate is higher, recompute; cap tokens, include any reasoning tokens, and measure `usage` from Converse. No need to upgrade plan solely for optional AI.

### 4.3 Stress and post-submission scenarios

| Scenario | Compute | Other assumptions | Planning decision |
|---|---:|---|---|
| Local-only practice during event | $0 AWS runtime (assuming no cloud API) | actual qualifying AWS technology/rule confirmation still required | fallback, not deployed proof |
| Nominal | $0.2333 duration | 500 solves, 2k other, small hosting | expected direct costs plus reserves |
| Stress | 2,000×20×2 = 80k GB-s ≈ $1.3333 solver + other requests | 4× candidate ops, 4 GB served, 240 build min; around $4.5 priced direct under reference assumptions before reserves | stop/owner review; not default quota |
| Idle 30 days after event | no Lambda duration if no requests | ECR 1 GB ~$0.10, DynamoDB 0.1 GB ~$0.025, S3/log/Hosting storage and Cognito/traffic unknown | teardown preferred; no guarantee of zero |
| Abuse | unbounded with public access | repeated requests, high traffic and logs | no public mutation, explicit cap and kill switch |

Stress rough total: solver $1.3333 + 8k other calls×0.5s×2 ≈ $0.1333 + 10k request/API costs ~$0.012 + 4× database operation/storage cost ≈ $0.123 + ECR $0.013 + 240 build min $2.40 + 4 GB served $0.60 = ~$4.61. This assumes normal item sizes and storage fraction, excludes reserve. A high concurrency/rate can exceed these assumptions rapidly. At 2 GB, two concurrent functions running continuously 24h cost ~345,600 GB-s × reference rate = $5.76/day duration alone, even with bounded invocation. Gateway throttle is not billing cap; use owner-scoped quota + global cap plus actual operator stop. If actual planned budget is $0, restrict to qualifying local AWS stack; do not silently incur charges.

## 5. Cost controls and abuse resistance

```mermaid
flowchart TD
  R[Authenticated request] --> T[Gateway throttle]
  T --> Q[Atomic owner and global solve allowance]
  Q -->|available| L[Bounded Lambda solve]
  Q -->|exhausted| X[429 / operator review]
  L --> M[Usage and duration telemetry]
  M --> B[Billing / budget alerts]
  B --> H[Owner review / disable optional AI / freeze solver]
```

Proposed limits (must be configurable and tested, not represented as implemented):

| Control | Default | Behaviour |
|---|---|---|
| Per-owner solve allowance | 30/hour, 100/day | atomic count admitted calls, duplicate stable request not charged twice if existing result |
| Global event solve allowance | 500 total across four days | account owner may raise only after cost review; count attempts even failed compute; protect benchmark budget |
| Max solver wall budget | 16s per invocation | enforce monotonic deadline, no retries of long solve inside request |
| Memory / timeout | 2 GB / 25s | no increase without measured evidence and cost recalculation |
| API throttle | initially solve 1 req/s burst 2; other routes modest e.g. 5/s burst 10 | best-effort gateway throttle, not quota guarantee |
| Reserved concurrency | 2 if quota allows, otherwise restricted access and quota gate | can set 0 as emergency operator kill switch; will halt same-function commits too |
| Model calls | default 0; optional max 100 total, 1/request + max 1 bounded repair retry | atomic usage allowance; fail closed if counter unavailable |
| Input/output | 200 KiB input, 400 KiB response, item cap 200 KiB | reject oversize, no arbitrary payload logging |
| Artifact retention | candidates 24h logically, exports 7d, logs 7d | explicit teardown; TTL/lifecycle asynchronous |
| Build frequency | manual reviewed release, avoid rebuild per push | ECR retain prior rollback image, prune older after review |
| Budget alerts | $5 actual and $10 actual/forecast if supported | alert owner email; standard billing delay not hard spending limit |

Implement global/owner counters atomically with DynamoDB conditional transactions on admission; account for counter cost and transaction conflicts. No unauthenticated solve route. Fixed time buckets with TTL and explicit event-total record; don't rely on TTL to enforce limit. For concurrent same solve key, acquire idempotent request record/lease first, prevent duplicate work where practical, mark failed/expired safely. If no counter implementation ready for early slice, keep demo private with limited test invocations and operator monitoring; gate before external access. Even rejected gateway requests and authentication traffic may incur costs. Avoid automated budget action which deletes data or broadly denies shared account services; owner can explicitly disable specific route/function. AWS now documents AI-specific cost budgets for certain products; investigate if account supports Bedrock block, but standard project budget not hard cap and P0 no model. [C15].

Monitoring: check billing dashboard daily (twice daily during build), Cost Explorer if available, CloudWatch invocations/duration/throttles and logs; record observed request counts and actual spend timestamp. Do not present estimated cost as confirmed invoice. Cost allocation tags may take time; if shared account, track dedicated resource metrics and obtain account owner reconciliation. Use current cost and usage data; delayed charges may arrive after deletion. Stop optional AI at $5 or any unexpected recurring charge. At $10 planned/observed threshold freeze nonessential workloads and owner review; preserve release evidence. If projected spend >$12 without approval, stop billable work and teardown. No budget auto-upgrade.

## 6. Deployment resource plan (authorised window only)

### 6.1 Provisioning order and acceptance

| Order | Task | Proof / stop condition |
|---|---|---|
| 1 | verify identity, region, quotas and prices; approve budget | owner confirms; no proceeding on uncertainty about account permissions or spend |
| 2 | create dedicated named ECR or SAM-resolved repo, confirm ownership; build image locally | digest, compatible x86 native imports, tiny solver test |
| 3 | validate SAM, create reviewed CloudFormation change set | only named resources, no NAT/VM/database cluster |
| 4 | deploy minimal stack (function/API/table/bucket/Cognito/logs) | stack complete, actual private storage and auth |
| 5 | deploy static SPA to conventional Amplify Hosting | actual HTTPS origin and JWT callback/cors update |
| 6 | run real protected vertical slice, verify revision transaction and export | actual request ID, candidate and persisted revision, download hash |
| 7 | evaluate cost and correctness; optional model only on separate approval | actual workload counts, model usage if applicable |

Illustrative future commands; final resource names determined in approved implementation docs. `sam deploy --guided` may create deployment resources; inspect prompts, use known named repo or explicitly accept `--resolve-image-repos` during event. Use reviewed change set; IAM acknowledgement not permission grant. Do not execute commands from this document now.

```bash
sam validate --lint --template infra/template.yaml
sam build --template infra/template.yaml
# review parameters, capabilities, image repo and proposed change set
sam deploy --guided --stack-name seatshift-demo --region "$AWS_REGION" --profile "$AWS_PROFILE"
aws cloudformation describe-stacks --stack-name seatshift-demo --region "$AWS_REGION" --profile "$AWS_PROFILE"
aws cloudformation list-stack-resources --stack-name seatshift-demo --region "$AWS_REGION" --profile "$AWS_PROFILE"
```

For manual Hosting, zip built static files at archive root and upload via console; note app/branch ID, deployment job, content hash. Avoid secrets in ZIP or VITE_* config. Use exact callback URLs and API origins. Re-run real browser smoke following updates. Record all manually created resources in inventory including budget alerts and any SAM managed artifact stack. No blind account-wide deletion.

### 6.2 Fallback ladder and budget effects

| Trigger | Fallback | Cost / eligibility consequence |
|---|---|---|
| Model/profile unavailable | manual rules | no model cost, full P0 remains |
| Lambda image dependency issue | stable compatible wheel or zip if size verified | lower image cost if zip; no application architecture change |
| Solver too slow at 200 | measured lower cap, fewer options | shorter compute; disclose cap |
| Sync still inadequate | SQS job worker after approval | new queue, polling cost and operational risk; review time budget |
| Hosting unavailable | private S3+CloudFront or local UI + real protected API | reprice and label deployment accurately |
| Cognito unavailable | IAM-authorised cloud demonstration via local trusted proxy | no public writes; auth limitation disclosed |
| Mumbai restrictions | single alternative region, recompute all charges | synthetic data only; new regional stack after approval |
| Paid access absent | actual SAM local + gated ExtendDB; confirm organiser eligibility | local-only cost; no cloud proof claim |
| Cannot demonstrate qualifying AWS | stop and reconsider | do not submit ineligible or fake logs |

If adding SQS, calculate requests per job (send, receive, delete, empty polls/retries, payload size), additional API polls, DynamoDB lease/status updates, worker GB-s and DLQ. If moving to Fargate/EC2, new per-second/hourly CPU/memory/egress/idle budget and teardown required; no automatic transition. Cost comparison is not a service quote until exact region/pricing fetched.

## 7. Teardown and post-submission policy

Teardown after approved submission and evidence verification or earlier emergency. Recorded judging does not require inventing a live-host requirement; confirm whether submission portal requires live URL or retention. If user wants keep demo, obtain approved duration/budget and disable public solve/AI, set expiration review date. Verify YouTube public/unlisted playback and public repo reproduction instructions; archive only synthetic demo evidence, no real credentials or sensitive logs. Do not delete user's existing/shared resources. Commands below are future operator-controlled examples with placeholders; never automate indiscriminate deletion.

### 7.1 Safe teardown sequence

1. Confirm AWS profile, account, region, exact stack and ownership tags. Inventory CloudFormation resources plus manual Amplify app, ECR, S3, log groups, budget, Cognito domain and any fallback queue/worker. Check no shared resources are targeted. Preserve synthetic export, metrics summary, benchmark, image digest/commit and sanitized architecture evidence only if approved.
2. Freeze incoming writes (disable route/deployment or set project function reserved concurrency to zero where supported); stop model calls. If asynchronous fallback, stop admission, drain/cancel owned jobs according to approved runbook; no retry storm.
3. Disable Amplify auto builds/webhooks, delete exact owned app/branches if not retained. Revoke deploy connection access where no longer needed; do not delete GitHub repo or unrelated app.
4. Empty *dedicated* export/packaging buckets only after explicit review; list all objects and versions, delete versions and delete markers if versioned; abort incomplete multipart uploads; ensure no object lock/retention requirement. If stack deletion blocked by non-empty bucket/repo, resolve named resources and retry. Never use wildcard recursive deletion across buckets.
5. Delete named SAM stack (handles underlying CloudFormation and eligible packaging resources). Review whether SAM-managed ECR/artifacts are shared; use CloudFormation delete if SAM cleanup would target shared repo; inspect `DeletionPolicy` retained resources and termination protection; wait and verify stack status. Do not remove protections from unrelated stack.
6. Delete orphan dedicated repo/images only after function no longer uses them, any retained DynamoDB table/backups, bucket, Lambda/API logs, Cognito pool/domain, queue/DLQ, custom alarms/dashboard, IAM role/policy if exclusively project-owned. Delete actual manual objects individually. Remove unused budget alerts only after cost reconciliation or keep account monitoring. Never delete IAM account-wide roles.
7. Reconcile resource inventory, billing (delayed), region list and Cost Explorer. Set a manual follow-up for charges 24–72h later; no promise that deletion immediately clears bill. Record any retained resource, reason, cost, approved expiry and owner.

### 7.2 Example commands for verification and named deletion

```bash
# Read-only inventory first, inspect actual outputs.
aws sts get-caller-identity --profile "$AWS_PROFILE"
aws cloudformation list-stack-resources --stack-name seatshift-demo --region "$AWS_REGION" --profile "$AWS_PROFILE"
aws resourcegroupstaggingapi get-resources --tag-filters Key=Project,Values=SeatShift --region "$AWS_REGION" --profile "$AWS_PROFILE"
aws s3api list-object-versions --bucket <dedicated-export-bucket> --profile "$AWS_PROFILE"
aws ecr list-images --repository-name <dedicated-repo> --region "$AWS_REGION" --profile "$AWS_PROFILE"
# Only AFTER approval, exact names and ownership review:
sam delete --stack-name seatshift-demo --region "$AWS_REGION" --profile "$AWS_PROFILE"
# Alternative if shared packaging resources require manual review:
# aws cloudformation delete-stack --stack-name seatshift-demo --region "$AWS_REGION" --profile "$AWS_PROFILE"
# aws cloudformation wait stack-delete-complete --stack-name seatshift-demo --region "$AWS_REGION" --profile "$AWS_PROFILE"
# Manually delete only confirmed orphan project resources if required.
```

`sam delete` may delete associated artifact S3/ECR resources; inspect current CLI docs and interactive prompts [C16]. Use manual named deletion for Amplify, ECR or bucket if not managed; example `aws amplify delete-app --app-id <verified-app-id> --region "$AWS_REGION" --profile "$AWS_PROFILE"` after explicit review. No destructive wildcard scripts supplied. Tagging API does not cover all resource types or untagged resources; verify via per-service consoles/CLI. S3 versioned deletes require handling version IDs; a simple `aws s3 rm --recursive` is insufficient. DynamoDB TTL is not immediate. Retained backups, logs and ECR can continue charging.

### 7.3 Teardown evidence checklist

| Evidence | Expected | Status |
|---|---|---|
| AWS profile/account/region verified | approved, redacted | pending |
| Demo video/public repo verified | links work signed out | pending |
| CloudFormation stack | DELETE_COMPLETE / absent or approved retention | pending |
| Lambda/API/queue | no active invocation or ingress for project | pending |
| DynamoDB/table/backups | deleted or explicit retention | pending |
| S3/ECR | dedicated buckets/repo emptied/deleted or approved retention | pending |
| Amplify | removed/approved static hosting, builds off | pending |
| Cognito/logs/alarms/IAM | named orphan resources cleared | pending |
| Billing reconciliation | charges checked after lag, record residual cost | pending |

## 8. Timeline, ownership and acceptance

17 Dec morning: account and deployment gate, no more than one hour initial account troubleshooting before fallback decision; first real slice by 14:00. 17–18 Dec: small controlled workload, monitor counts and actual duration, no optional AI until P0 verified. 19 Dec: freeze benchmark inputs, budget measured runs, report actual consumed units and billed duration; identify cost/performance trade-off. 20 Dec: freeze changes, verify release and video, submit by internal 20:00 IST with buffer; preserve evidence then teardown or get retention approval. Team A solver/evaluation and B cloud/frontend provisional; account owner controls billing/permissions. No individual assignments until team composition confirmed. 

Acceptance: owner approved spend and plan; exact region quote recorded; actual AWS auth and service access verified; no uncontrolled public mutation; normal workload fits envelope; cost telemetry captured; budget alerts configured (if available); teardown inventory complete. If not, reduce scope or report limitation, no fabricated cost or cloud result. Final measured-cost report created during event, not now.

## 9. Official source register

Current public docs checked 8 Dec 2026 for core pricing examples and terms; regional quote and account-specific free-tier terms remain open. Ancillary official links for operator verification.

- C1 [AWS Free Tier](https://aws.amazon.com/free/), [Free Tier FAQs](https://aws.amazon.com/free/free-tier-faqs/), [account plans](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html).
- C2 [Winter Hacks credit request](https://www.wemakedevs.org/forms/winter-hacks-credits-request), [event overview](https://www.wemakedevs.org/aws/winter), [rules](https://www.wemakedevs.org/aws/winter/rules).
- C3 [AWS Builder Center](https://builder.aws.com/).
- C4 [AWS Pricing Calculator](https://calculator.aws/), [Price List API](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/price-changes.html), [Service Quotas](https://docs.aws.amazon.com/servicequotas/latest/userguide/intro.html).
- C5 [Lambda pricing](https://aws.amazon.com/lambda/pricing/), [quota](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html), [reserved concurrency](https://docs.aws.amazon.com/lambda/latest/dg/configuration-concurrency.html).
- C6 [API Gateway pricing](https://aws.amazon.com/api-gateway/pricing/).
- C7 [DynamoDB pricing](https://aws.amazon.com/dynamodb/pricing/), [constraints](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Constraints.html), [on-demand](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/on-demand-capacity-mode.html).
- C8 [ECR pricing](https://aws.amazon.com/ecr/pricing/).
- C9 [Amplify Hosting pricing](https://aws.amazon.com/amplify/amplifyhosting/), [Amplify pricing plans](https://aws.amazon.com/amplify/pricing/), [pricing and limits](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html).
- C10 [S3 pricing](https://aws.amazon.com/s3/pricing/).
- C11 [CloudWatch pricing](https://aws.amazon.com/cloudwatch/pricing/).
- C12 [Cognito pricing](https://aws.amazon.com/cognito/pricing/).
- C13 [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/), [historical Nova Lite reference example April 2025](https://aws.amazon.com/blogs/machine-learning/prompting-for-the-best-price-performance/).
- C14 [AWS data transfer charges reference](https://aws.amazon.com/ec2/pricing/on-demand/#Data_Transfer), check service-specific transfer rules.
- C15 [AWS Budgets](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html), [best practices and notification delay](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-best-practices.html).
- C16 [SAM delete](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/sam-cli-command-reference-sam-delete.html), [ECR delete repository](https://docs.aws.amazon.com/AmazonECR/latest/userguide/repository-delete.html), [S3 empty bucket](https://docs.aws.amazon.com/AmazonS3/latest/userguide/empty-bucket.html).

**Status:** planning complete; actual account balance, charges, selected region quote, entitlements, permissions and quota verification pending. No implementation or resource provisioning performed. Approve Stage 08 before general documentation.
