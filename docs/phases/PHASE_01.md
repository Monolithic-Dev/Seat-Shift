# Phase 01 — First real cloud vertical slice

## Objective and dependencies
Requirements: R07,R08,R15. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Implement domain/models.py, solver/cp_sat.py, verification/checker.py, api/main.py, adapters/local.py, infra/template.yaml; minimal typed sample and browser repair screen. Use real CP-SAT and separate verifier; deploy protected Lambda path and show actual request ID. Tiny example must produce valid assignment; no hard-coded output.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `uv run pytest; pnpm test; sam build; sam validate --lint`. Record actual stdout/exit status and environment in docs/evidence/phase-01.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Browser to actual AWS solver to verified response; invalid request rejected; capture trace. Temporary slice must not expose public writable endpoints.

## Git and rollback
Branch `feat/vertical-slice` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 01 (First real cloud vertical slice) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R07,R08,R15. Deliver: Implement domain/models.py, solver/cp_sat.py, verification/checker.py, api/main.py, adapters/local.py, infra/template.yaml; minimal typed sample and browser repair screen. Use real CP-SAT and separate verifier; deploy protected Lambda path and show actual request ID. Tiny example must produce valid assignment; no hard-coded output. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.

