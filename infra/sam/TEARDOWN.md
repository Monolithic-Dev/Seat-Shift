# Post-Demo Teardown & Cost-Shutdown Runbook (`ap-south-1`)

> Keep stack active through **WinterHacks 2026** judging (`Dec 20, 2026` submission + judging window). Run teardown **only after** judging concludes.

## Pre-Teardown Verification (Dry Run)

```bash
aws sts get-caller-identity --region ap-south-1
aws cloudformation describe-stacks --stack-name seatshift-dev --region ap-south-1
```

## Safe Ordered Teardown (`seatshift-dev`)

1. **Empty the private S3 export bucket** (required before CloudFormation can delete it):
   ```bash
   aws s3 rm "s3://<ExportBucketName>" --recursive --region ap-south-1
   ```
2. **Delete the SAM CloudFormation stack** (removes HTTP API, Lambda, DynamoDB, Cognito, Log Group, IAM role):
   ```bash
   sam delete --stack-name seatshift-dev --region ap-south-1
   ```
3. **Prune unused ECR container images** (if SAM created an image repository):
   ```bash
   aws ecr delete-repository --repository-name <RepoName> --force --region ap-south-1
   ```
4. **Confirm zero unexpected billing accrual:**
   Check AWS Cost Explorer / Budgets dashboard in the AWS Console to verify final spend stayed `<= $12` and no stray resources remain in `ap-south-1`.
