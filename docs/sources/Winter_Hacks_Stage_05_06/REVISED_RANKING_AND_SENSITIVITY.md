# Revised ranking and sensitivity — Stage 05–06

## 1. Method and interpretation

Previous scores are from the Stage 03–04 SCORECARD in the supplied archive. Re-scored unchanged v1 after stronger prior art, then independently scored the proposed bounded v2. Direct overlap is reflected in J1, execution and risk, not hidden. Official five criteria; no official numeric weights. Same weights and tie-break as before: weighted total = sum(J_i × weight_i)/10; tie higher J4, lower risk, stable candidate ID. Risk-adjusted score = default minus 0.5 × likelihood × impact; intentionally double-counts some execution risk as sensitivity only. Engineering = 2 × sum of 5 independent scores. These are analyst estimates, not probability, external jury ratings or measured quality. Rank only the 10 reopened candidates; the 18 other previously conditional ideas have not undergone equally deep candidate-specific review and cannot be fairly mixed into this table. Two earlier holds remain holds. No candidate has passed all gates.

## 2. Re-ranked candidates

| Rank | Candidate | Previous | v1 re-score | J1/J2/J3/J4/J5 v2 | v2 | Risk | Adjusted | Engineering |
|---:|---|---:|---:|---|---:|---:|---:|---:|
| 1 | [SeatShift](candidates/SEATSHIFT_ADVERSARIAL_REVIEW.md) | 83.5 | 78.5 | 8/7/9/9/9 | 83.5 | 6 | 80.5 | 84 |
| 2 | [ReplayCapsule](candidates/REPLAYCAPSULE_ADVERSARIAL_REVIEW.md) | 83.5 | 75.0 | 9/9/8/7/9 | 83.5 | 12 | 77.5 | 88 |
| 3 | [InvoiceProof](candidates/INVOICEPROOF_ADVERSARIAL_REVIEW.md) | 88.0 | 79.0 | 8/8/9/8/9 | 83.0 | 12 | 77.0 | 82 |
| 4 | [FieldConfirm](candidates/FIELDCONFIRM_ADVERSARIAL_REVIEW.md) | 83.0 | 73.0 | 8/8/9/7/9 | 80.5 | 12 | 74.5 | 80 |
| 5 | [RulePatch](candidates/RULEPATCH_ADVERSARIAL_REVIEW.md) | 84.0 | 77.5 | 8/8/8/8/8 | 80.0 | 9 | 75.5 | 82 |
| 6 | [ScriptCheck](candidates/SCRIPTCHECK_ADVERSARIAL_REVIEW.md) | 83.0 | 73.0 | 8/7/9/8/8 | 79.5 | 12 | 73.5 | 80 |
| 7 | [FlowWitness](candidates/FLOWWITNESS_ADVERSARIAL_REVIEW.md) | 88.5 | 72.5 | 8/9/8/7/8 | 79.5 | 16 | 71.5 | 86 |
| 8 | [IntentLedger](candidates/INTENTLEDGER_ADVERSARIAL_REVIEW.md) | 86.0 | 75.0 | 8/9/8/7/8 | 79.5 | 16 | 71.5 | 86 |
| 9 | [ShiftRepair](candidates/SHIFTREPAIR_ADVERSARIAL_REVIEW.md) | 83.5 | 75.5 | 8/7/8/8/8 | 78.0 | 9 | 73.5 | 82 |
| 10 | [DisclosureDiff](candidates/DISCLOSUREDIFF_ADVERSARIAL_REVIEW.md) | 82.5 | 72.5 | 7/8/8/7/8 | 75.0 | 16 | 67.0 | 82 |

## 3. Sensitivity scenarios

| Scenario | Weights J1–J5 | First | Second | Third | Fourth | Fifth |
|---|---|---|---|---|---|---|
| Default | 25/20/15/25/15 | SeatShift (83.5) | ReplayCapsule (83.5) | InvoiceProof (83.0) | FieldConfirm (80.5) | RulePatch (80.0) |
| Equal | 20/20/20/20/20 | SeatShift (84.0) | InvoiceProof (84.0) | ReplayCapsule (84.0) | FieldConfirm (82.0) | RulePatch (80.0) |
| Impact-heavy | 40/15/10/20/15 | ReplayCapsule (85.0) | SeatShift (83.0) | InvoiceProof (82.5) | FieldConfirm (80.5) | RulePatch (80.0) |
| AWS-heavy | 15/40/10/20/15 | ReplayCapsule (85.0) | InvoiceProof (82.5) | FlowWitness (82.0) | IntentLedger (82.0) | SeatShift (80.5) |
| Execution-heavy | 15/15/10/45/15 | SeatShift (85.5) | InvoiceProof (82.5) | RulePatch (80.0) | ReplayCapsule (80.0) | ScriptCheck (79.5) |
| Design-heavy | 15/15/40/20/10 | SeatShift (85.5) | InvoiceProof (85.0) | FieldConfirm (83.0) | ScriptCheck (82.5) | ReplayCapsule (82.0) |
| Demo-heavy | 15/15/15/20/35 | SeatShift (85.5) | InvoiceProof (85.0) | ReplayCapsule (84.5) | FieldConfirm (83.0) | RulePatch (80.0) |
| Risk-adjusted | 25/20/15/25/15 | SeatShift (80.5) | ReplayCapsule (77.5) | InvoiceProof (77.0) | RulePatch (75.5) | FieldConfirm (74.5) |

| Candidate | Default | Equal | Impact-heavy | AWS-heavy | Execution-heavy | Design-heavy | Demo-heavy | Risk-adjusted | Top 5 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| SeatShift | 1 | 1 | 2 | 5 | 1 | 1 | 1 | 1 | 8/8 |
| ReplayCapsule | 2 | 3 | 1 | 1 | 4 | 5 | 3 | 2 | 8/8 |
| InvoiceProof | 3 | 2 | 3 | 2 | 2 | 2 | 2 | 3 | 8/8 |
| FieldConfirm | 4 | 4 | 4 | 6 | 7 | 3 | 4 | 5 | 6/8 |
| RulePatch | 5 | 5 | 5 | 7 | 3 | 6 | 5 | 4 | 6/8 |
| ScriptCheck | 6 | 6 | 6 | 8 | 5 | 4 | 6 | 7 | 2/8 |
| FlowWitness | 7 | 7 | 7 | 3 | 8 | 7 | 7 | 8 | 1/8 |
| IntentLedger | 8 | 8 | 8 | 4 | 9 | 8 | 8 | 9 | 1/8 |
| ShiftRepair | 9 | 9 | 9 | 10 | 6 | 9 | 9 | 6 | 0/8 |
| DisclosureDiff | 10 | 10 | 10 | 9 | 10 | 10 | 10 | 10 | 0/8 |

## 4. Perturbation and robustness

One point of J1/J4 = 2.5 total points, J2 = 2, J3/J5 = 1.5. None of the close scores establish significant superiority. In `PERTURBATION.csv`, vary each candidate's each criterion by ±1, bounded 0–10, holding others constant. Record resulting rank; this is a one-at-a-time stress test, not uncertainty probability.

## 5. Selection guidance

Keep the two highest scoring candidates as distinct risk profiles: SeatShift is low dependency and visual but weaker AWS centrality; ReplayCapsule has stronger AWS engineering and research question but harder implementation and prior art. InvoiceProof is close, with business clarity and a measurable review-budget improvement. Do not prefer prior favorites FlowWitness or IntentLedger merely because they are technically interesting. Compare strong baselines, not just naive alternatives.

## 6. Entire prior pool coverage

All earlier candidate files were available in the supplied ZIP; prior scores below are NOT new scores. These 20 candidates are screened for scope, not independently revalidated. If any become a challenger, perform the same source and baseline review before comparing scores. The prior two holds remain hard holds.

| Candidate | Prior rank/score | Stage 05–06 disposition |
|---|---|---|
| FogBridge | hold / 70.0 | HOLD: authorised historical rail-delay access unresolved |
| GullyCut | 26 / 76.0 | Reserve; amateur footage rights and domain shift |
| Andaaz Ledger | 17 / 78.5 | Reserve; previous Stage 03 score retained only as historical context; no fresh candidate-specific claim |
| FixEvidence | 28 / 73.0 | Reserve; repair content rights and safety |
| RootLens | 12 / 82.0 | Reserve; RCAEval and incident products require candidate-specific review |
| BudgetWitness | 13 / 82.0 | Reserve; model routing and evaluation prior art |
| ContractWitness | 11 / 82.5 | Reserve; API contract and counterexample tools require deeper validation |
| PolicyDelta | 14 / 82.0 | Reserve; Cedar Analysis and IAM Access Analyzer overlap directly |
| SchemaRipple | 16 / 80.0 | Reserve; previous Stage 03 score retained only as historical context; no fresh candidate-specific claim |
| TraceBudget | 20 / 78.0 | Reserve; previous Stage 03 score retained only as historical context; no fresh candidate-specific claim |
| ReachNote | 27 / 75.5 | Reserve; previous Stage 03 score retained only as historical context; no fresh candidate-specific claim |
| EvidenceRev | hold / 80.0 | HOLD: prior-work originality unresolved |
| SchemeProof | 21 / 78.0 | Reserve; previous Stage 03 score retained only as historical context; no fresh candidate-specific claim |
| CivicMerge | 24 / 77.5 | Reserve; previous Stage 03 score retained only as historical context; no fresh candidate-specific claim |
| InspectAssist | 18 / 78.5 | Reserve; previous Stage 03 score retained only as historical context; no fresh candidate-specific claim |
| QueueFair | 19 / 78.0 | Reserve; previous Stage 03 score retained only as historical context; no fresh candidate-specific claim |
| ProcedureCheck | 15 / 80.5 | Reserve; multimodal procedure data rights and model feasibility |
| ProofRoute | 22 / 77.5 | Reserve; previous Stage 03 score retained only as historical context; no fresh candidate-specific claim |
| LabelGuard | 25 / 77.0 | Reserve; previous Stage 03 score retained only as historical context; no fresh candidate-specific claim |
| WaterWindow | 23 / 77.5 | Reserve; previous Stage 03 score retained only as historical context; no fresh candidate-specific claim |

## 7. Top 3 next-decision candidates

1. SeatShift repair frontier — best risk-adjusted planning fit, not strongest AWS research.
2. ReplayCapsule verified export — strongest developer/security research challenge and official inspiration; must beat consistent substitution+ddmin.
3. InvoiceProof decision ambiguity — strongest business review story; must beat DocMatch-style and confidence review.

They are recommendations for final comparison, not selection. No evidence-based claim of global novelty.
