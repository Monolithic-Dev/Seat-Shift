# New alternatives and rejection register

**Stage 05–06, 8 Dec 2026.** The research did generate new alternatives, but novelty pressure matters more than adding names. These are concept-level screening decisions, not additional ranked products.

## A1. EventWitness — serverless failure counterexample lab (reject as standalone)

Proposed user: backend engineer testing idempotency and out-of-order delivery. Example: two identical synthetic order events should result in one fulfillment, while a distinct order must still succeed. Proposed system would send controlled events through SQS/Lambda, inspect DynamoDB state, export a witness and compare repairs. AWS is genuinely essential; no real production impact.

However, [AWS First Commit ReplayGuard report](https://builder.aws.com/content/3JaGth221CS1nTh1CbbjKd8gt4b/the-retry-fix-that-rejected-the-next-order-a-lambda-and-sqs-failure-lab) describes a failure lab with duplicate fulfillment and an idempotency fix rejecting a valid order — unusually direct adjacent hackathon prior art. [AWS sample amazon-s3-endedupe](https://github.com/aws-samples/amazon-s3-endedupe) already provides duplicate/out-of-order notification simulation, and [serverless test samples](https://github.com/aws-samples/serverless-test-samples) plus [Lambda testing guide](https://docs.aws.amazon.com/us_en/lambda/latest/dg/testing-guide.html) establish the approach. [AWS idempotency guidance](https://aws-samples.github.io/eda-on-aws/concepts/idempotency/) is a strong baseline.

**Decision:** do not add a generic cloud failure lab to top candidates. Incorporate clean-host verification into ReplayCapsule only if it supports the privacy-specific hypothesis. No copied code.

## A2. ReviewBudget — adaptive human evidence acquisition (fold into InvoiceProof)

Proposed general-purpose document review allocation. Example: 20 uncertain fields, only one can change a supported amount decision. Use bounded hypothesis sets to choose a decisive question. Existing [2026 conformal KIE work](https://link.springer.com/article/10.1007/s10032-026-00572-y) and [Rossum automation](https://rossum.app/api/docs/openapi/internal/guides/automation/) substantially overlap with selective review. The narrower AP case provides objective decision and matched-budget evaluation.

**Decision:** fold into InvoiceProof v2; do not claim a distinct generic platform or double count ranking.

## A3. BoundaryLab — symbolic business-rule counterexamples (fold into RulePatch)

Generate a test case when historical decisions do not reveal policy changes. [Cedar Analysis](https://aws.amazon.com/blogs/opensource/introducing-cedar-analysis-open-source-tools-for-verifying-authorization-policies/) already formally compares authorization sets, while [LexQ simulation](https://lexq.io/en/patterns/test-rule-changes-with-impact-simulation) covers rule-change replay. Boundary generation is a useful narrow addition to RulePatch, not a new family. No formal solver novelty claim.

## A4. ContextFlow — purpose-bound privacy for multi-agent tools (reject as standalone)

Potentially richer disclosure tracking. [AgentCIScope](https://arxiv.org/abs/2610.19158), [ToolPrivacyBench](https://arxiv.org/abs/2606.28061) and [PrivacyFlow](https://arxiv.org/abs/2610.40714) directly cover multi-step contextual privacy, purpose-bound flow and risk-aware release. Four-day implementation of generic provenance and inference defenses would be unjustified. Preserve typed synthetic projection in DisclosureDiff reserve only.

## A5. RestoreProof — agent restoration certification (fold into FlowWitness)

The [November 2026 reporting standard](https://arxiv.org/abs/2611.05650) explicitly identifies measured restoration as a need. This is a plausible operational research opportunity but is already proposed in literature. A bounded Strands implementation may show useful evidence; cannot claim to originate concept. Fold into FlowWitness v2, compare Chronicle and CAR.

## A6. Reusable plan-repair engine (do not build horizontal platform)

SeatShift and ShiftRepair share binary assignment and change penalty concepts. [Timefold replanning](https://docs.timefold.ai/timefold-solver/latest/responding-to-change/non-disruptive-replanning) already addresses nonvolatile planning. A generic engine reduces demo clarity and increases scope. Choose one user and one workflow; no cross-domain SaaS for MVP.

## Summary

No genuinely independent new alternative emerged with enough evidence to outrank the narrowed shortlist. This is a negative research finding, not a failure to brainstorm. The six alternatives are either absorbed into scoped pivots or rejected as independent candidates. Reopen if subsequent primary evidence changes the assessment.
