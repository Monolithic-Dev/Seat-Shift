# Security Policy & Boundaries (`SeatShift`)

## Implemented Security Controls (Verified by Automated Tests)

1. **Authentication & Owner Isolation (`T01`, `T02`, `T19`):**
   - Cognito RS256 JWKS JWT verification (`services/api/src/seatshift/api/auth.py`).
   - Caller `owner_id` derives exclusively from verified JWT `sub` (`OWNER#<sub>`), never from query params, headers, or JSON request bodies.
   - `AUTH_MODE=local_bypass` fails closed at startup outside `stage="local"` or inside any AWS Lambda runtime (`AWS_EXECUTION_ENV` / `AWS_LAMBDA_FUNCTION_NAME`).
2. **Input & Payload Guards (`T05`, `T16`):**
   - Strict Pydantic v2 `extra="forbid"` DTOs matching `docs/general/contracts/openapi.yaml`.
   - `PayloadLimitMiddleware` enforces `200 KiB` request and `400 KiB` response caps (`413 PAYLOAD_TOO_LARGE`).
   - CSV formula neutralization escapes leading `=`, `+`, `-`, `@`, `\t`, `\r` characters (`application/export.py`).
3. **Least-Privilege AWS Edge (`infra/sam/template.yaml`):**
   - Zero wildcard `*` IAM resource scopes; DynamoDB actions scoped to `SeatShiftTable.Arn`; S3 object actions scoped to `ExportsBucket.Arn/exports/*`.
   - Private SSE-S3 (`AES256`) bucket with all four `PublicAccessBlockConfiguration` flags enabled, HTTPS-only bucket policy (`aws:SecureTransport: "false"` denied), and `7`-day expiry.
   - Cognito public PKCE client sets `GenerateSecret: false`.
   - Presigned export URLs capped at `<= 300` seconds.
4. **Error Sanitization & Layer Isolation:**
   - Unexpected exceptions return generic `500 INTERNAL_ERROR` with sanitized `requestId` and zero tracebacks.
   - Automated AST test asserts zero `boto3` imports in `domain/`, `ports/`, or `application/`.

## Pending Live Cloud Audits (Once Valid AWS STS Credentials & SAM CLI Exist)

- Execute live `T01`, `T02`, `T19`, and `T21` checks against deployed `ap-south-1` API Gateway + Cognito + CloudWatch Logs Insights.
- Verify no `Bearer` tokens or `X-Amz-Signature` query strings appear in CloudWatch logs.
- Confirm active AWS billing budget alert (`<= $12`).
