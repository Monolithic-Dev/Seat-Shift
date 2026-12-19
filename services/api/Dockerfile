# syntax=docker/dockerfile:1
FROM --platform=linux/amd64 public.ecr.aws/lambda/python:3.12

COPY --from=ghcr.io/astral-sh/uv:0.11.2 /uv /bin/uv

WORKDIR /var/task

COPY pyproject.toml uv.lock ./
COPY src ./src
COPY tests/fixtures ./tests/fixtures

RUN uv pip install --system --no-cache .

# Build-time smoke check: verify native OR-Tools CP-SAT and canonical fixture load on x86_64
RUN python -c "import json; from ortools.sat.python import cp_model; \
m = cp_model.CpModel(); x = m.new_bool_var('x'); m.add(x == 1); \
s = cp_model.CpSolver(); assert s.solve(m) == cp_model.OPTIMAL; \
from seatshift.domain.canonical import parse_snapshot, state_hash; \
snap = parse_snapshot(json.load(open('tests/fixtures/six_seat_sample.json', encoding='utf-8'))); \
assert len(state_hash(snap)) == 64; \
print('OR-Tools + canonical fixture smoke OK')"

CMD ["seatshift.api.lambda_handler.handler"]
