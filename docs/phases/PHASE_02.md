# Phase 02 — Domain and baseline lifecycle

## Objective and dependencies
Requirements: R03,R04,R05,R06. Read `../general/00_ARCHITECTURE_FREEZE.md`, 01–06 general documents, canonical contracts and relevant Stage 10 UX specifications. Previous phase evidence must be reviewed; Phase 01 is deliberately a narrow end-to-end slice, not a full production release. Parallel work may use separate branches with agreed contracts.

## Implementation contract
Implement domain/rules.py, changes.py, canonical.py; application/events.py; event routes; features/events, import, editor. Typed snapshot, strict references, canonical hashing, ordered changes, draft version checks, CSV row errors and initial publish. Cancellation removes related rules; arrival excluded from M.

Use exact Stage 09 LLD signatures, endpoint index, OpenAPI and schemas; do not rename fields or invent endpoints. Apply strict validation at HTTP boundary, derive owner server-side, preserve immutable snapshots and use typed errors. No fake data presented as runtime results. Keep dependencies inward; verifier never imports solver. Where a contract gap is found, document it in an ADR, update canonical contract and regenerate clients before implementation.

## Verification and acceptance
Commands (run from relevant package directory after scripts are defined): `uv run pytest tests/unit tests/property; pnpm test`. Record actual stdout/exit status and environment in docs/evidence/phase-02.md. Add unit tests for changed logic, contract tests for changed routes, integration tests for persistence and failure paths, UI tests for changed interactions. Acceptance: Invalid baseline cannot publish; valid revision 1; preview leaves baseline hash unchanged.

## Git and rollback
Branch `feat/event-domain` from current main. Make focused Conventional Commits, open PR with requirement IDs, tests, screenshots/traces where relevant, risk and rollback notes. Merge after checks and review; no fabricated approval. Revert PR if regression; for AWS use prior compatible image/template and preserve immutable records. Record remaining work and next phase prerequisites.

## Claude Code / Codex execution prompt
You are the implementation engineer for SeatShift. Implement Phase 02 (Domain and baseline lifecycle) in the current repository. First inspect git status, existing files, prior phase evidence and the complete canonical general documentation. Do not overwrite unrelated work. Requirements: R03,R04,R05,R06. Deliver: Implement domain/rules.py, changes.py, canonical.py; application/events.py; event routes; features/events, import, editor. Typed snapshot, strict references, canonical hashing, ordered changes, draft version checks, CSV row errors and initial publish. Cancellation removes related rules; arrival excluded from M. Follow uv/pnpm, domain boundaries, strict schemas, actual AWS integration where specified, and the Git workflow above. Execute the relevant verification commands, add negative and boundary tests, fix failures, and report exact files changed, commands, exit codes, commit hashes, unresolved blockers and acceptance evidence. Do not mark a requirement complete without evidence. Do not invent cloud access or results. Stop at the phase boundary with a reviewable PR and handoff; do not implement later optional scope prematurely.

