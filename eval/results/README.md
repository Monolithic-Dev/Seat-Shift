# Role A evaluation evidence

Generated with:

```powershell
$env:UV_CACHE_DIR='.uv-cache'
uv run --project services/api python eval/run_evaluation.py
```

The run uses seed `20261218`, 50 synthetic cases, 35 development cases and 15
held-out cases. It records four rows per case in `raw_results.json`: B0 greedy,
B1 CP-SAT, B2 weighted CP-SAT, and B3 bounded frontier. Failed and unknown
outcomes remain rows in the denominator; no real guest data is used.

Observed result summary for the committed run:

| Baseline | Rows | Verified outcomes | Optimal outcomes |
|---|---:|---:|---:|
| B0 greedy | 50 | 50 | 0 |
| B1 CP-SAT | 50 | 50 | 50 |
| B2 weighted | 50 | 50 | 50 |
| B3 frontier | 50 | 50 | 50 |

The cases are intentionally small synthetic smoke/evaluation fixtures. They do
not establish support for the 200-guest production cap; that cap remains a
benchmark-dependent configuration decision.

