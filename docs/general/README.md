# SeatShift — Stage 09 general documentation package

Version 0.9 · 8 December 2026 · **Approval pending. Planning only.** No project-specific code, actual fixtures, deployment, training, or phase-wise instructions are included. Start actual project only from 17 December 2026 08:00 IST under official rules. Six primary documents are authoritative together after approval; reference copies preserve the approved Stage 07/08 baseline. Where a refinement changes a preview, see the decision log below and review before approval.

## Reading order

1. [Product requirements (BRD/PRD/SRS)](01_PRODUCT_REQUIREMENTS.md)
2. [Technical architecture (TRD/HLD/LLD)](02_TECHNICAL_ARCHITECTURE.md)
3. [AWS cloud architecture](03_AWS_CLOUD_ARCHITECTURE.md)
4. [Intelligence and evaluation](04_INTELLIGENCE_AND_EVALUATION.md)
5. [Engineering, security and operations](05_ENGINEERING_SECURITY_OPERATIONS.md)
6. [Product experience and delivery](06_PRODUCT_EXPERIENCE_AND_DELIVERY.md)

## Supporting artifacts

- [OpenAPI 3.1](contracts/openapi.yaml), [endpoint index](contracts/endpoint_index.md), JSON Schema 2020-12 definitions for snapshot, solve request/result, commit, optional rule drafting and errors in `contracts/schemas/`.
- [Requirements traceability](matrices/requirements_traceability.csv), [test matrix](matrices/test_matrix.csv), human-readable [requirements table](matrices/requirements_table.md).
- [AWS manifest](manifests/aws_services.yaml), [dataset manifest](manifests/datasets.yaml), [model manifest](manifests/models.yaml), [design tokens](manifests/design_tokens.json), [initial licence register](manifests/licence_register.csv).
- `reference/`: unchanged approved final idea and three Stage 08 reports, including 18 ADRs and full official source registers. [Stage 07](reference/FINAL_IDEA_SPECIFICATION.md), [feasibility](reference/AWS_TECHNOLOGY_FEASIBILITY.md), [technology decisions](reference/TECHNOLOGY_DECISIONS.md), [cost](reference/AWS_COST_AND_RESOURCE_PLAN.md).

## Decisions refined during Stage 09 (review on approval)

- Owner-prefix DynamoDB table with separate HEAD and event prefixes, no GSI. Explicit draft version, revision transaction, solve UUID = idempotency key, durable admission record even after TTL. Cancellation removes referencing rules with preview. Tombstone deletion and repeated S3 cleanup; existing URLs may survive briefly.
- Added event list, draft update, solve status and history routes to Stage 07 preview. Typed multi-CSV local import rather than server raw uploads. 14 API operations. R23 historical restoration remains optional and requires a separately approved API contract; no fake route or UI.
- Shared 16s solver budget, at most four CP calls (anchor + ≤3 preference runs); choose budget sweep m/m+1/m+7 with deduplication. Honest statuses and partials; no globally complete frontier claim. 200 upper input cap may be reduced after measurement. Postpublish topology changes deferred.
- Single light visual direction, controlled login, optional AI disabled by default; no extra roles/SSO, signup, fake screens or model dependency. High-fidelity expansion Stage 10.
- Existing estimates $4–12 and 84 combined person-hours retained, account owner approval and actual composition pending. Cost model must incorporate actual transaction sizes/counters; no precise Mumbai quote or measured throughput.

## Approval gates and unresolved evidence

AWS permissions/credits/quotas/region prices, actual container and native dependency compatibility, emulator transaction compatibility, supported event size, actual test/benchmark outcomes, model access (optional), current team capacity and spend approval are unresolved. No claim of complete product implementation, production certification, proven novelty, or competition outcome. All requirements and tests planned. The package is ready for review, not an architecture freeze or final audit. Next: Stage 10 premium product experience design, then Stage 11 cross-document architecture review/freeze, then phase-wise specifications only once approved. See [validation report](VALIDATION_REPORT.md) for static artifact checks and limitations.
