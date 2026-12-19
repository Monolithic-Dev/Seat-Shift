# SeatShift AWS SAM Stack (`infra/sam/template.yaml`)

Provisions the P0 serverless stack in **`ap-south-1` (`Mumbai`)**:

- **Cognito User Pool + Public PKCE Client** (`GenerateSecret: false`, OAuth code flow, `/auth/callback`)
- **HTTP API v2** with Cognito JWT Authorizer (`GET /health` public, all other routes authenticated)
- **AWS Lambda Container** (`x86_64`, `2048 MB`, `25s` timeout, JSON CloudWatch logs, `14`-day retention, `AI_ENABLED="false"`)
- **DynamoDB Single Table** (`seatshift-{stage}`, `PAY_PER_REQUEST`, `ttl`, PITR, SSE enabled)
- **Private SSE-S3 Export Bucket** (`BlockPublicAcls/Policy`, `IgnorePublicAcls`, `RestrictPublicBuckets`, `7`-day expiry, HTTPS-only bucket policy)

## Deploy Commands (Explicit `--region ap-south-1`)

```bash
sam validate --lint -t infra/sam/template.yaml
sam build -t infra/sam/template.yaml
sam deploy \
  --template-file .aws-sam/build/template.yaml \
  --stack-name seatshift-dev \
  --region ap-south-1 \
  --capabilities CAPABILITY_IAM \
  --resolve-image-repos \
  --parameter-overrides \
    Stage=dev \
    CorsOrigin=http://localhost:5173 \
    CallbackUrl=http://localhost:5173/auth/callback \
    LogoutUrl=http://localhost:5173/ \
    CognitoDomainPrefix=<globally-unique-prefix>
```

## Smoke Check After Deploy

```bash
curl -i "<ApiUrl>/health"   # Expected: 200 OK {"status":"ok","version":"0.1.0"}
curl -i "<ApiUrl>/events"   # Expected: 401 Unauthorized (JWT Authorizer)
```

## Teardown (After Judging Closes)

```bash
aws s3 rm "s3://<ExportBucketName>" --recursive --region ap-south-1
sam delete --stack-name seatshift-dev --region ap-south-1
```
