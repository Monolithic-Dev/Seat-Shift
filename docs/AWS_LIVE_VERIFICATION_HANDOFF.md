# AWS Live Verification Handoff

This is the remaining cloud-owned release gate for SeatShift. The repository and
local CI are complete; do not claim live readiness until the evidence below is
captured from the deployed stack in `ap-south-1`.

## Prerequisites

Install AWS CLI and AWS SAM CLI, then configure the intended account/profile.
Verify identity and region before deploying:

```bash
aws --version
sam --version
aws sts get-caller-identity --region ap-south-1
aws budgets describe-budget --account-id <ACCOUNT_ID> --budget-name seatshift-dev-12-usd --region us-east-1
```

Stop if identity, budget ownership, or the target account is unclear. Never use
production credentials or deploy outside `ap-south-1`.

## Deploy

Run the repository stack commands exactly as documented in
[`infra/sam/README.md`](../infra/sam/README.md):

```bash
sam validate --lint -t infra/sam/template.yaml
sam build -t infra/sam/template.yaml
sam deploy --template-file .aws-sam/build/template.yaml \
  --stack-name seatshift-dev --region ap-south-1 \
  --capabilities CAPABILITY_IAM --resolve-image-repos \
  --parameter-overrides Stage=dev CorsOrigin=<AMPLIFY_ORIGIN> \
  CallbackUrl=<AMPLIFY_ORIGIN>/auth/callback \
  LogoutUrl=<AMPLIFY_ORIGIN>/ CognitoDomainPrefix=<UNIQUE_PREFIX>
```

Save the deploy output and stack outputs, including `ApiUrl`, Cognito issuer,
client ID, table name, bucket name, and Lambda image digest. Do not commit those
values if they expose account-specific infrastructure details.

## Required evidence

1. `GET <ApiUrl>/health` returns `200`.
2. `GET <ApiUrl>/events` without a JWT returns `401`.
3. A real Cognito login reaches the configured callback origin.
4. One synthetic owner journey completes: create/import → publish → solve →
   commit → history → export → delete.
5. A second owner cannot read or mutate the first owner’s event.
6. CloudWatch logs contain request IDs and no bearer tokens, credentials, or
   raw sensitive payloads.
7. Run the latency harness and preserve its raw output:

```bash
uv run --project services/api python eval/cloud_latency.py \
  --api-url <ApiUrl> --runs 5
```

Record cold/warm latency, solver status, memory, billed duration, and any
timeouts. Separately verify the AWS budget remains within the project ceiling;
alerts are not hard spending caps.

## Acceptance record

Attach the following to the release handoff: UTC timestamp, commit SHA, stack
outputs, request IDs for each `INT01`–`INT04` step, latency raw output, budget
state, and rollback result. If any step is unavailable, mark the corresponding
gate **unverified** rather than inferring success from local tests.

Teardown follows [`infra/sam/TEARDOWN.md`](../infra/sam/TEARDOWN.md) after the
judging window.
