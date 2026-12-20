# SeatShift API endpoints

What each endpoint does today, how to call it, and where the code differs from the contract.

- **Checked against:** the working tree on 2026-12-20
- **Method:** every implemented endpoint was called using in-memory storage, the real solver and a fake S3 client. Creating, listing, opening and deleting events was also checked on DynamoDB Local. Nothing here has been tested on AWS.
- **Target contract:** [`general/contracts/openapi.yaml`](general/contracts/openapi.yaml). This document describes the code as it is now.

## 1. Availability

All routes below work in the running app, except draft rules. [`services.py`](../services/api/src/seatshift/api/services.py) connects them to storage:

| Setting | Storage |
|---|---|
| `DYNAMODB_TABLE_NAME` set | DynamoDB |
| Not set, `STAGE=local` | Memory. Events are lost on restart |
| Not set, any other stage | None. Event routes return `503` |

| # | Method | Path | Use | Status |
|---|---|---|---|---|
| 1 | GET | `/health` | Check the API is up | ✅ Live |
| 2 | POST | `/events` | Create an event draft | ✅ Live |
| 3 | GET | `/events` | List your events | ✅ Live |
| 4 | GET | `/events/{eventId}` | Open an event and its draft | ✅ Live |
| 5 | PUT | `/events/{eventId}/draft` | Replace the draft | ✅ Live |
| 6 | POST | `/events/{eventId}/publish` | Publish the draft as revision 1 | ✅ Live |
| 7 | POST | `/events/{eventId}/solve` | Get repair options for changes | ✅ Live |
| 8 | GET | `/events/{eventId}/solves/{solveId}` | Fetch a solve result | ✅ Live |
| 9 | POST | `/events/{eventId}/commit` | Save an option as a new revision | ✅ Live |
| 10 | GET | `/events/{eventId}/revisions` | List revision history | ✅ Live |
| 11 | GET | `/events/{eventId}/revisions/{revision}` | Open one revision | ✅ Live |
| 12 | POST | `/events/{eventId}/revisions/{revision}/export` | Get a CSV or JSON download link | ✅ Live when `EXPORT_BUCKET_NAME` is set, otherwise `503`; contract says `GET` |
| 13 | DELETE | `/events/{eventId}` | Delete an event | ✅ Live |
| 14 | POST | `/events/{eventId}/draft-rules` | Draft rules from text (optional, P1) | ❌ No route |

There are no login or sign-up endpoints. Cognito hosts those pages, and the API only checks the token.

### Normal order of calls

```text
create → (edit draft) → publish → solve → commit → revisions → export
```

A draft can also be solved before it is published. See 4.7.

## 2. Rules for every request

### Authentication

Every endpoint except `/health` needs a Cognito access or ID token:

```http
Authorization: Bearer <token>
```

The user is always taken from the verified token, never from the request. Another user's event is treated as if it does not exist.

For local work, `AUTH_MODE=local_bypass` skips the token and uses a fixed `local-dev` user. It is refused outside the `local` stage and on Lambda.

### Headers

| Header | Use |
|---|---|
| `Content-Type: application/json` | Requests with a body |
| `Idempotency-Key` | Makes retries safe on create, publish, solve and commit |
| `X-Request-Id` | Optional, 1–64 letters, digits, `_` or `-`. Always returned; generated if missing or invalid |

Send a new UUID as the `Idempotency-Key` for each user action, and reuse it only when retrying that action. The contract requires this header, but the code currently accepts requests without it.

### Limits

| Item | Limit |
|---|---|
| Guests / seats / tables / rules | 200 / 200 / 30 / 500 |
| Changes per solve | 50 |
| Request / response size | 200 KiB / 400 KiB |
| Solves | 30 per hour and 100 per day per user; 500 in total |
| IDs | 1–64 letters, digits, `_` or `-` |

Unknown JSON fields are rejected with `400`.

### Errors

Errors from the API share one format:

```json
{
  "code": "NOT_FOUND",
  "message": "Event not found.",
  "requestId": "370cea45ee304610b26301434f9b686e",
  "issues": []
}
```

| HTTP | `code` | Meaning | What to do |
|---|---|---|---|
| 400 | `INVALID_INPUT` | Bad field or invalid plan | Show `message` and `issues` |
| 401 | `UNAUTHENTICATED` | Token missing, invalid or expired | Sign in again |
| 404 | `NOT_FOUND` | Missing, or owned by someone else | Go back to the list |
| 409 | `STALE_REVISION` | Someone changed it first | Reload, then try again |
| 409 | `IDEMPOTENCY_MISMATCH` | Key reused with different data | Use a new key for a new action |
| 409 | `RESULT_EXPIRED` | The event moved on after this solve | Solve again |
| 413 | `PAYLOAD_TOO_LARGE` | Over the size limit | Reduce the data |
| 429 | `RATE_LIMITED` | Solve quota used up | Wait for the quota to reset |
| 500 | `VERIFY_FAILED` | Solver result failed its safety check | Do not show any option |
| 500 | `INTERNAL_ERROR` | Unexpected failure | Report the `requestId` |
| 503 | `DEPENDENCY_UNAVAILABLE` / `EXPORT_UNAVAILABLE` | A service is not configured | Retry later |

API Gateway can reject a request before it reaches the app, and those errors may use an AWS format instead.

## 3. Shared data

### Snapshot

A snapshot is the full seating plan. All fields are required.

```json
{
  "schemaVersion": 1,
  "title": "Team dinner",
  "guests": [
    { "guestId": "G1", "alias": "Guest 1", "needsAccessible": false },
    { "guestId": "G2", "alias": "Guest 2", "needsAccessible": false }
  ],
  "tables": [{ "tableId": "A", "label": "Table A", "capacity": 3 }],
  "seats": [
    { "seatId": "A1", "tableId": "A", "accessible": true, "usable": true },
    { "seatId": "A2", "tableId": "A", "accessible": false, "usable": true },
    { "seatId": "A3", "tableId": "A", "accessible": false, "usable": true }
  ],
  "rules": [
    { "ruleId": "R1", "type": "PREFER_SAME", "guestA": "G1", "guestB": "G2", "weight": 5 }
  ],
  "assignments": [
    { "guestId": "G1", "seatId": "A1" },
    { "guestId": "G2", "seatId": "A2" }
  ]
}
```

Use made-up aliases only, never real guest names. A larger example is in [`six_seat_sample.json`](../services/api/tests/fixtures/six_seat_sample.json).

### Wishes

A guest may have up to five optional `wishes`: `WARM`, `COOL`, `QUIET`, `NO_DRAUGHT`, `LESS_CROWDED`, `GOOD_VIEW`, `NEAR_FOOD`, `NEAR_DRINKS`, `NEAR_RESTROOM`.

They are checked against the 3D hall, so they count only if the event has one. A "near" wish needs an open service within 6 metres.

### Rules

| `type` | Other fields | Meaning |
|---|---|---|
| `LOCK` | `guestId`, `seatId` | Guest must sit in this seat |
| `HARD_SAME` | `guestA`, `guestB` | Must share a table |
| `HARD_DIFFERENT` | `guestA`, `guestB` | Must not share a table |
| `PREFER_SAME` | `guestA`, `guestB`, `weight` 1–10 | Better at the same table |
| `PREFER_DIFFERENT` | `guestA`, `guestB`, `weight` 1–10 | Better at different tables |

Every rule also needs a `ruleId`.

### Changes

These are sent to `/solve` and applied in order.

| `type` | Other fields | Meaning |
|---|---|---|
| `ARRIVAL` | `guest` (full guest object) | Add a guest |
| `CANCEL` | `guestId` | Remove a guest and any rules that mention them |
| `BLOCK_SEAT` / `UNBLOCK_SEAT` | `seatId` | Make a seat unusable or usable |
| `SET_ACCESSIBLE` | `guestId`, `needsAccessible` | Change a guest's access need |
| `SET_SEAT_ACCESSIBLE` | `seatId`, `accessible` | Change whether a seat is accessible |
| `ADD_RULE` | `rule` (full rule object) | Add a rule |
| `REMOVE_RULE` | `ruleId` | Remove a rule |

### Event detail

Create, open, edit and publish all return this shape:

```text
{
  event: { eventId, title, status, headRevision, draftVersion, updatedAt, info },
  snapshot: <snapshot>,
  snapshotHash: <64-character SHA-256>,
  layout: <3D hall> or null
}
```

- `info` holds the event form: description, type, date, times, expected guests and template.
- `layout` holds the 3D hall. Both are described in [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), sections 5 and 6.

- `status` is `DRAFT` or `PUBLISHED`. Events being deleted are hidden.
- `draftVersion` goes up with each draft edit.
- `headRevision` is the latest saved revision, or `0` before publishing.

## 4. Endpoints

### 4.1 `GET /health`

Checks that the API is running. It needs no token and does not check the database or S3.

**Returns `200`:**

```json
{ "status": "ok", "version": "0.1.0" }
```

### 4.2 `POST /events`

Creates a draft from a typed snapshot. CSV files must be converted to JSON in the browser first.

**Body:** `{ "snapshot": <snapshot>, "info": <event form>, "layout": <3D hall> }`. `info` and `layout` are optional.

**Returns:** event detail, with `201` for a new event or `200` when the same key is retried.

**Errors:** `400` invalid data; `409 IDEMPOTENCY_MISMATCH` same key, different request.

Seating conflicts, such as two guests in one seat, are not checked until publish.

### 4.3 `GET /events`

Lists your events, most recently updated first.

| Query | Default | Notes |
|---|---|---|
| `limit` | 20 | 1–50 |
| `cursor` | none | Pass `nextCursor` from the previous page |

**Returns `200`:** `{ "items": [<event summary>], "nextCursor": null }`. A `null` cursor means there are no more pages.

### 4.4 `GET /events/{eventId}`

Opens one event with its **draft** snapshot.

**Returns `200`:** event detail. **Errors:** `404`.

> After a commit, `snapshot` here is still the draft, not the latest plan. To show the current plan, call `GET /events/{eventId}/revisions/{headRevision}`.

### 4.5 `PUT /events/{eventId}/draft`

Replaces the draft. `snapshot` is always required. Leaving out `info` or `layout` keeps the saved one.

**Body:** `{ "expectedDraftVersion": 1, "snapshot": <snapshot>, "info": <event form>, "layout": <3D hall> }`

The hall must place exactly the snapshot's tables and seats, so send `layout` whenever you add or remove one.

**Returns `200`:** event detail with `draftVersion` increased by 1.

**Errors:** `400`, `404`, or `409 STALE_REVISION` if the draft was edited elsewhere.

### 4.6 `POST /events/{eventId}/publish`

Validates the draft and saves it as revision 1. This works once per event; later plans are created with commit.

**Body:**

```json
{ "expectedDraftVersion": 1 }
```

**Returns `200`:** event detail with `status: "PUBLISHED"` and `headRevision: 1`.

**Errors:** `400` with the first problem found, such as `DUPLICATE_ASSIGNED_SEAT:A2`; `404`; `409 STALE_REVISION` if the version is wrong or the event is already published.

### 4.7 `POST /events/{eventId}/solve`

Applies changes to a copy of the plan and looks for new seating. It saves nothing to the seating plan.

- `baseRevision` is the latest revision. For an event that is not published yet, use `0` to solve its draft.
- `changes` may be empty, to seat everyone or to look for a better plan.
- It searches for up to 8 seconds (`SOLVER_DEADLINE_SECONDS`).
- Options for a draft cannot be committed. Save the chosen one with `PUT /events/{eventId}/draft`.

**Body:**

```json
{
  "baseRevision": 1,
  "changes": [
    {
      "type": "ARRIVAL",
      "guest": { "guestId": "G6", "alias": "Guest 6", "needsAccessible": true }
    }
  ]
}
```

**Returns `200`**, shortened here, for the six-seat sample:

```text
{
  solveId: "sol_e27cabea081c4ae3",
  baseRevision: 1,
  status: "VERIFIED_OPTIONS",
  options: [{
    candidateId: "opt_1",
    movedCount: 2,
    penalty: 0,
    unmetWishes: [],
    moves: [
      { guestId: "G1", fromSeat: "A1", toSeat: "A3" },
      { guestId: "G3", fromSeat: "A3", toSeat: "B2" }
    ],
    violations: [],
    assignments: [ ...every guest and seat... ],
    solverStatus: "OPTIMAL",
    verified: true
  }],
  postChangeFacts: <snapshot after changes>,
  expiresAt: "2026-12-19T17:11:12Z",
  ...inputHash, runs, conflict, elapsedMs, solverVersion, discoveredPairs, message
}
```

- `movedCount` counts existing guests who change seats. New arrivals are not counted.
- `penalty` adds up the weights of the preferences that option breaks, plus 3 for each wish it does not meet. Lower is better.
- `solverStatus` is `OPTIMAL` when no better option of its kind exists, and `FEASIBLE` when time ran out first.

| `status` | HTTP | Meaning |
|---|---|---|
| `VERIFIED_OPTIONS` | 200 | One to three options, each checked against every rule |
| `INFEASIBLE` | 200 | No plan can meet the rules. `conflict` lists the reasons that were found |
| `UNKNOWN` | 200 | Time ran out before any plan was found |
| `RUNNING` | 202 | Another solve is running for this event |

The contract also defines `PARTIAL` and `FAILED`. The code never returns them, but clients should handle them.

**Errors:** `400` invalid change; `404` event or revision missing; `409 STALE_REVISION` or `IDEMPOTENCY_MISMATCH`; `429`; `500 VERIFY_FAILED`.

### 4.8 `GET /events/{eventId}/solves/{solveId}`

Fetches a finished solve, for example after a page reload.

**Returns `200`:** the same result as `/solve`.

**Errors:** `404` not found, or still running; `409 RESULT_EXPIRED` a newer revision was committed.

### 4.9 `POST /events/{eventId}/commit`

Saves one option as the next revision. If two users commit at once, only one succeeds.

**Body**, using the IDs returned by `/solve`:

```json
{
  "solveId": "sol_e27cabea081c4ae3",
  "candidateId": "opt_1",
  "expectedRevision": 1
}
```

**Returns `200`:**

```json
{
  "eventId": "ev_5cc8ca681db6436b",
  "revision": {
    "revision": 2,
    "parentRevision": 1,
    "createdAt": "2026-12-19T16:56:13Z",
    "snapshotHash": "7d440c50d11d44b598a297704f400cd8ec8c11c49452df0ecaf1187743cfb946",
    "movedCount": 2,
    "penalty": 0
  },
  "candidateId": "opt_1",
  "replayed": false
}
```

Retrying with the same key returns the same revision with `replayed: true`.

**Errors:** `404` unknown solve or option; `409 STALE_REVISION`, `RESULT_EXPIRED` or `IDEMPOTENCY_MISMATCH`.

### 4.10 `GET /events/{eventId}/revisions`

Lists saved revisions, newest first. It takes the same `limit` and `cursor` as `GET /events`.

**Returns `200`:** `{ "items": [<revision summary>], "nextCursor": null }`. A summary has the same fields as `revision` in the commit response.

An unknown event returns an empty list, not `404`.

### 4.11 `GET /events/{eventId}/revisions/{revision}`

Opens one saved plan. Revisions never change.

**Returns `200`:** `{ "revision": <revision summary>, "snapshot": <snapshot>, "layout": <3D hall> or null }`. **Errors:** `404`.

### 4.12 `POST /events/{eventId}/revisions/{revision}/export`

Creates a file for one revision and returns a private download link that lasts five minutes.

**Query:** `format=csv` (default) or `format=json`. There is no body.

**Returns `200`:**

```text
{
  revision: 2,
  format: "csv",
  sha256: <SHA-256 of the file>,
  downloadUrl: <signed S3 link>,
  expiresAt: "2026-12-19T17:01:13Z"
}
```

CSV columns are `guestId, alias, seatId, tableId, tableLabel, accessible`. Cells that a spreadsheet could run as a formula are made safe.

If the link expires, call the endpoint again. This does not create a new revision.

**Errors:** `400` unsupported format; `404`; `503 EXPORT_UNAVAILABLE`.

### 4.13 `DELETE /events/{eventId}`

Deletes the event, its revisions and its export files. This cannot be undone through the API, so ask the user to confirm first.

**Returns `200`:**

```json
{ "eventId": "ev_5cc8ca681db6436b", "status": "DELETED" }
```

Repeating the call returns the same result until the server restarts. **Errors:** `404`.

### 4.14 `POST /events/{eventId}/draft-rules`

Not available. Request and response types exist, but there is no route and no AI model is connected. Hide this feature in the UI.

## 5. Known problems

### Fix before using these in the web app

| Endpoint | Problem |
|---|---|
| Publish | Accepts a plan where some guests have no seat, although requirement R04 forbids it |
| Solve, commit, delete | Keep some or all of their state in memory, so they need changes to work reliably on Lambda |

### Differences from the contract

| Endpoint | Contract | Code |
|---|---|---|
| Export | `GET`, `format` required | `POST`, `format` defaults to `csv` |
| Create, publish, solve, commit | `Idempotency-Key` required | Optional |
| Solve | `solveId` equals the `Idempotency-Key` | Server creates a `sol_…` ID |
| Solve result | Expires at `expiresAt` | Time is not checked; expires only after a commit |
| Draft rules | Endpoint defined | Missing |

The team also needs to decide whether drafts can be edited after publishing. The code allows it, but the plan says the table and seat layout should be fixed by then.

## 6. Run it locally

From the repository root:

```bash
pnpm dev:api
```

This needs Docker. It starts DynamoDB Local on port 8001, creates the table, and runs the API on port 8000 without sign-in. Events stay in the `seatshift_dynamodb-data` Docker volume.

To run without Docker, and lose every event on restart:

```bash
AUTH_MODE=local_bypass uv run --project services/api uvicorn seatshift.api.main:app --port 8000
```

```bash
curl http://localhost:8000/health
```

Interactive docs are at `http://localhost:8000/docs`.

**Keep this document current:** update sections 1 and 5 whenever a route is connected, changed or fixed.
