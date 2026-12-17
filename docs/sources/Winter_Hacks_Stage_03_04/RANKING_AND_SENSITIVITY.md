# Scoring, mandatory gates and sensitivity analysis

## 1. Framework
Official criteria: J1 idea/impact, J2 AWS, J3 design/usability, J4 execution, J5 demo. [Official overview](https://www.wemakedevs.org/aws/winter) and [rules](https://www.wemakedevs.org/aws/winter/rules). No official numeric weights verified. Internal 0–10 anchors: 0 impossible/no meaningful evidence, 3 serious weakness, 5 viable but material deficiency, 7 credible with unresolved risk, 8 strong plan and clear comparator, 9 compelling plan with bounded feasibility, 10 exceptional verified results (not awarded in planning). Subjective vector assigned per candidate, rationale in each file. Score = sum(weight_i * J_i)/10; weights sum 100. No score is measured or calibrated. Separate engineering dimensions (algorithm/system depth, architecture/integration, evaluation, security/reliability, ownership) equally weighted; composite = 2 × sum five scores. Not an Amazon rubric, not part of official score.

## 2. Hard gate screening
G1 eligibility; G2 originality; G3 meaningful AWS; G4 problem relevance; G5 lawful data; G6 model access; G7 hardware; G8 cost; G9 four-day delivery; G10 demonstration; G11 evaluation; G12 safety. Each spec has a gate matrix. No candidate is fully cleared because actual account, licenses, and implementation evidence are missing. Conditional ranking is for further research, not permission to begin work. FogBridge is held for authorised rail outcomes; synthetic-only simulator may be rescored after approval. EvidenceRev held for originality overlap with prior research/project direction; no copying. Restricted data, arbitrary repair, real payment/refund, production replay, clinical decisions, and inaccessible external dependencies have been removed from P0. If actual rights or safe qualifying alternative fails, candidate remains held even if score high.

## 3. Risk scoring
Likelihood 1 rare to 5 very likely; impact 1 small to 5 makes P0 untenable. Analyst estimate of main residual P0 risk, not a measured probability. Product L×I (1–25); risk-adjusted sensitivity subtracts 0.5 × L×I from default score. It intentionally adds a risk penalty to J4, so it is an alternative stress view, not official scoring or calibrated expected value. Tie break higher J4, lower risk, stable ID. No score offsets a hard gate. Engineering scores are not used to rank official criteria.

## 4. Scenario definitions

| Scenario | J1 | J2 | J3 | J4 | J5 |
|---|---:|---:|---:|---:|---:|
| Default | 25 | 20 | 15 | 25 | 15 |
| Equal | 20 | 20 | 20 | 20 | 20 |
| Impact-heavy | 40 | 15 | 10 | 20 | 15 |
| AWS-heavy | 15 | 40 | 10 | 20 | 15 |
| Execution-heavy | 15 | 15 | 10 | 45 | 15 |
| Design-heavy | 15 | 15 | 40 | 20 | 10 |
| Demo-heavy | 15 | 15 | 15 | 20 | 35 |
| Risk-adjusted | 25 | 20 | 15 | 25 | 15 |

## 5. Top-five sensitivity results

| Scenario | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Default | FlowWitness (88.5) | InvoiceProof (88.0) | IntentLedger (86.0) | RulePatch (84.0) | SeatShift (83.5) |
| Equal | InvoiceProof (88.0) | FlowWitness (88.0) | IntentLedger (86.0) | SeatShift (84.0) | ShiftRepair (84.0) |
| Impact-heavy | FlowWitness (89.0) | InvoiceProof (88.5) | IntentLedger (87.0) | ReplayCapsule (85.0) | SeatShift (83.0) |
| AWS-heavy | FlowWitness (89.0) | IntentLedger (87.0) | InvoiceProof (86.0) | ReplayCapsule (85.0) | RootLens (84.0) |
| Execution-heavy | FlowWitness (89.0) | InvoiceProof (88.5) | SeatShift (85.5) | ShiftRepair (85.5) | RulePatch (85.5) |
| Design-heavy | InvoiceProof (88.5) | RulePatch (86.0) | FlowWitness (86.0) | SeatShift (85.5) | ShiftRepair (85.5) |
| Demo-heavy | InvoiceProof (88.5) | FlowWitness (88.5) | IntentLedger (86.5) | SeatShift (85.5) | ShiftRepair (85.5) |
| Risk-adjusted | InvoiceProof (83.5) | FlowWitness (82.5) | SeatShift (80.5) | ShiftRepair (80.5) | IntentLedger (80.0) |

## 6. Complete sensitivity rank matrix

| Candidate | Default | Equal | Impact-heavy | AWS-heavy | Execution-heavy | Design-heavy | Demo-heavy | Risk-adjusted | Top-5 appearances |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| [FlowWitness](ideas/07_FLOWWITNESS.md) | 1 | 2 | 1 | 1 | 1 | 3 | 2 | 2 | 8/8 |
| [InvoiceProof](ideas/10_INVOICEPROOF.md) | 2 | 1 | 2 | 3 | 2 | 1 | 1 | 1 | 8/8 |
| [IntentLedger](ideas/08_INTENTLEDGER.md) | 3 | 3 | 3 | 2 | 8 | 8 | 3 | 5 | 6/8 |
| [RulePatch](ideas/11_RULEPATCH.md) | 4 | 6 | 7 | 8 | 5 | 2 | 9 | 8 | 3/8 |
| [SeatShift](ideas/02_SEATSHIFT.md) | 5 | 4 | 5 | 14 | 3 | 4 | 4 | 3 | 7/8 |
| [ShiftRepair](ideas/23_SHIFTREPAIR.md) | 6 | 5 | 6 | 15 | 4 | 5 | 5 | 4 | 5/8 |
| [ReplayCapsule](ideas/06_REPLAYCAPSULE.md) | 7 | 9 | 4 | 4 | 16 | 12 | 8 | 15 | 2/8 |
| [FieldConfirm](ideas/20_FIELDCONFIRM.md) | 8 | 7 | 8 | 9 | 9 | 6 | 6 | 9 | 0/8 |
| [ScriptCheck](ideas/21_SCRIPTCHECK.md) | 9 | 8 | 9 | 10 | 10 | 7 | 7 | 10 | 0/8 |
| [DisclosureDiff](ideas/09_DISCLOSUREDIFF.md) | 10 | 10 | 10 | 11 | 6 | 10 | 11 | 6 | 0/8 |
| [ContractWitness](ideas/14_CONTRACTWITNESS.md) | 11 | 11 | 11 | 12 | 7 | 11 | 12 | 7 | 0/8 |
| [RootLens](ideas/12_ROOTLENS.md) | 12 | 12 | 12 | 5 | 12 | 13 | 13 | 11 | 1/8 |
| [BudgetWitness](ideas/13_BUDGETWITNESS.md) | 13 | 13 | 13 | 6 | 13 | 14 | 14 | 12 | 0/8 |
| [PolicyDelta](ideas/15_POLICYDELTA.md) | 14 | 14 | 14 | 7 | 14 | 15 | 15 | 13 | 0/8 |
| [ProcedureCheck](ideas/27_PROCEDURECHECK.md) | 15 | 15 | 15 | 16 | 23 | 9 | 10 | 23 | 0/8 |
| [SchemaRipple](ideas/16_SCHEMARIPPLE.md) | 16 | 16 | 16 | 17 | 15 | 19 | 18 | 14 | 0/8 |
| [Andaaz Ledger](ideas/04_ANDAAZ_LEDGER.md) | 17 | 17 | 17 | 22 | 25 | 16 | 16 | 22 | 0/8 |
| [InspectAssist](ideas/25_INSPECTASSIST.md) | 18 | 18 | 18 | 23 | 26 | 17 | 17 | 25 | 0/8 |
| [QueueFair](ideas/26_QUEUEFAIR.md) | 19 | 19 | 21 | 21 | 11 | 21 | 20 | 16 | 0/8 |
| [TraceBudget](ideas/17_TRACEBUDGET.md) | 20 | 20 | 22 | 13 | 17 | 27 | 21 | 17 | 0/8 |
| [SchemeProof](ideas/22_SCHEMEPROOF.md) | 21 | 21 | 19 | 24 | 18 | 22 | 22 | 18 | 0/8 |
| [ProofRoute](ideas/28_PROOFROUTE.md) | 22 | 22 | 23 | 18 | 19 | 23 | 23 | 19 | 0/8 |
| [WaterWindow](ideas/30_WATERWINDOW.md) | 23 | 24 | 24 | 19 | 20 | 24 | 25 | 20 | 0/8 |
| [CivicMerge](ideas/24_CIVICMERGE.md) | 24 | 25 | 25 | 20 | 21 | 25 | 26 | 24 | 0/8 |
| [LabelGuard](ideas/29_LABELGUARD.md) | 25 | 23 | 26 | 25 | 22 | 18 | 24 | 21 | 0/8 |
| [GullyCut](ideas/03_GULLYCUT.md) | 26 | 26 | 20 | 27 | 28 | 20 | 19 | 27 | 0/8 |
| [ReachNote](ideas/18_REACHNOTE.md) | 27 | 27 | 27 | 26 | 24 | 26 | 27 | 26 | 0/8 |
| [FixEvidence](ideas/05_FIXEVIDENCE.md) | 28 | 28 | 28 | 28 | 27 | 28 | 28 | 28 | 0/8 |

## 7. Interpretation and uncertainty
FlowWitness and InvoiceProof are both in the top three in every listed weighting scenario; InvoiceProof leads under risk penalty, design, demo and equal weighting. IntentLedger is strong on AWS and impact but direct overlap with AgentCore Policy and ordinary scoped approvals is a substantial risk. SeatShift and ShiftRepair tie at 83.5 default and 80.5 risk-adjusted, so ID order is administrative only. ReplayCapsule ties on default score but lower execution and high risk lower it in risk-adjusted ranking. Weighting alone cannot prove novelty. One point of J1 or J4 changes default total by 2.5 points, larger than FlowWitness–InvoiceProof gap (0.5). A one-point change in J2 changes 2.0; J3/J5 1.5. Treat all within 3 points as a cluster; evidence can reverse rank. The scores are based on explicit analyst assumptions, not separate human judges. Stage 05 must retest top 3 plus two challengers with current product documentation and licenses.

## 8. Evidence-based gate clearing checklist
Before final selection: verify current rule/credit and student status; confirm team size/time; establish rights for a minimal dataset and owned alternative; verify selected models in account/region and estimated price; inspect closest competitor's actual docs/feature set, search alternative terms and recent papers, test novelty falsifier in a planned controlled protocol; obtain organiser guidance if feasibility work before start is ambiguous. No project-specific implementation until Dec 17 at 08:00 IST. Actual experiment and deployment evidence collected during build. Re-score after each hard dependency changes. Never promise interviews or winning.
