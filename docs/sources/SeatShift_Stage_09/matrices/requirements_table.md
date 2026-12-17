| ID | Priority | Requirement | Acceptance | Judging |
|---|---|---|---|---|
| R01 | P0 | Sign in with controlled Cognito account; reject invalid session | Given invalid issuer, expiry, scope or token_use, protected calls fail; valid owner opens own events | J3,J4 |
| R02 | P0 | Isolate owner data | Owner B gets 404 for all owner A event/revision/solve/export IDs; no mutation | J4 |
| R03 | P0 | Create/list owned events from typed snapshot or CSV | Valid CSV/sample creates one draft; bad rows show row numbers and no partial write; repeat key creates one event | J3,J4 |
| R04 | P0 | Edit draft and publish validated baseline | Stale draft version returns 409; incomplete/invalid assignment cannot publish; valid baseline is revision 1 | J3,J4 |
| R05 | P0 | Edit supported seats, locks and rules | Duplicate IDs, self pairs, unknown IDs, unsupported constraints rejected; explicit lock retained | J1,J3,J4 |
| R06 | P0 | Preview typed changes before solve | Arrival/cancel/blocked seat/accessibility and explicit rule edits change working copy only; baseline hash unchanged | J1,J3 |
| R07 | P0 | Generate bounded repair alternatives | Tiny example returns verified options (1,5) and (2,0) if both solved; no invented option on deadline | J1,J4,J5 |
| R08 | P0 | Independently verify every returned and committed option | Injected wrong score, duplicate seat, broken lock or inaccessible seat fails closed; zero invalid returned | J1,J4 |
| R09 | P0 | Distinguish solver statuses and conflicts | Locked A1 conflict proven; forced timeout UNKNOWN; model invalid is failure; no commit on any non-option | J1,J3,J4 |
| R10 | P0 | Show actual differences and preference penalties | Every move maps from original seat to new seat; new/canceled guests separate; costs match independent verifier | J1,J3,J5 |
| R11 | P0 | Commit chosen option atomically | Two concurrent commits on same head: one advances revision; loser 409; retry original key returns same revision | J2,J4 |
| R12 | P0 | Read immutable history and export | History preserves prior revision; CSV/JSON reflect requested revision; owner-only five-minute URL, safe cell encoding | J2,J3,J4 |
| R13 | P0 | Control compute spend and retries | Duplicate solve key does not run again; cap 30/hour,100/day,500 event-wide; exhausted returns 429 | J2,J4 |
| R14 | P0 | Handle lifecycle and deletion | Tombstoned event cannot solve/commit/export; resume bounded cleanup; no claim immediate backup erasure | J4 |
| R15 | P0 | Deploy real protected AWS path | Browser solves on actual Lambda, reads DynamoDB persisted revision and downloads private S3 export | J2,J4,J5 |
| R16 | P0 | Bound inputs and solver latency | 200 guest/seat,30 tables,500 rules,50 changes,200KiB request,400KiB response; target p95≤25s at measured cap | J4 |
| R17 | P0 | Provide accessible responsive experience | Keyboard-only core journey at 390/768/1440 widths; focus, live status, reduced motion; no horizontal page overflow | J3,J5 |
| R18 | P0 | Record reproducible evaluation | 50 synthetic scenarios (35 dev/15 held-out), B0–B3 equal 16s budgets; tiny exact oracle; raw results tied to commit | J1,J4,J5 |
| R19 | P0 | Keep sensitive data and secrets out of system | Synthetic aliases only, no tokens/PII in logs, no public bucket, no browser AWS secret, dependency scan | J2,J4 |
| R20 | P0 | Recover safely from cloud/API failures | Timeout shows uncertain state; poll/retry same key; failed save preserves baseline; no fabricated result | J3,J4 |
| R21 | P0 | Produce evidence and compliant submission | Public repo + under-180s video + writeup; actual traces/tests/metrics; chronological work and disclosures | J1,J2,J3,J4,J5 |
| R22 | P1 | Draft constraints from natural language | Synthetic sentence only; model output schema validated; ambiguous aliases ask; no automatic mutation; feature disabled fallback | J1,J3 |
| R23 | P1 | Restore selected historical plan as a new revision | Revalidate against current venue and active guest facts; never overwrite old revision; explicit review | J3,J4 |
| R24 | P1 | Benchmark analytics and richer experience | DuckDB optional offline summary agrees with raw metrics; motion respects reduced motion; no inactive controls | J3,J5 |
