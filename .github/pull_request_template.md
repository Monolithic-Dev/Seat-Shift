## Summary

- **Role / Package:** <!-- e.g., Role B / B01–B02, Task N -->
- **Requirements / Tests:** <!-- e.g., R01, T03, T04 -->

## Contract & Boundary Check

- [ ] No unintended edits outside assigned role boundaries (`CODEOWNERS`).
- [ ] Matches `docs/general/contracts/openapi.yaml` (no unapproved DTO drift).
- [ ] Verifier never imports solver; `domain/`, `ports/`, and `application/` never import `boto3`.
- [ ] Zero secrets, credentials, or real PII added.

## Verification Evidence

Paste exact commands run and exit results:

```text
# e.g. uv run --project services/api pytest
# e.g. uv run --project services/api mypy services/api/src
# e.g. uv run --project services/api ruff check services/api/src services/api/tests eval
```

## Risk & Rollback

- **Risk:** <!-- low / medium / high + reason -->
- **Rollback:** <!-- e.g., revert PR / redeploy prior SAM image -->
