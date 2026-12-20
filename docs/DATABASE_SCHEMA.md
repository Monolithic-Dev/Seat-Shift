# SeatShift database schema

The database design as the code defines it today.

- **Database:** AWS DynamoDB, one table named `seatshift-{stage}` (`seatshift-dev` or `seatshift-prod`)
- **Table definition:** [`infra/sam/template.yaml`](../infra/sam/template.yaml)
- **Record definitions:** [`services/api/src/seatshift/adapters/dynamodb/`](../services/api/src/seatshift/adapters/dynamodb)
- **Method:** read from the code on 2026-12-20. Every record except solve results is tested against an emulated table (moto), and events were also checked on DynamoDB Local. Never on AWS.
- **Existing data:** none is deployed, so the 3D layout fields need no migration.

## 1. Table

| Setting | Value |
|---|---|
| Partition key | `PK` (string) |
| Sort key | `SK` (string) |
| Secondary indexes | None |
| Billing | On demand |
| Automatic expiry | On, using the `ttl` attribute (Unix seconds) |
| Point-in-time recovery | On |
| Encryption at rest | On |

DynamoDB only fixes the two keys. Every other field below is set by the application code.

## 2. How records relate

```mermaid
erDiagram
    OWNER ||--o{ HEAD : owns
    HEAD ||--|| DRAFT : has
    HEAD ||--o{ REVISION : has
    HEAD ||--o{ LAYOUT : "publishes"
    LAYOUT ||--o{ REVISION : "is the hall for"
    REVISION ||--|| AUDIT : "logged by"
    REVISION ||--o{ SOLVE : "starting point for"
    SOLVE ||--o{ OPTION : offers
    OWNER ||--o{ QUOTA : "limited by"
```

`OWNER` is not a record. It is the `PK` value `OWNER#{sub}`, where `sub` is the user ID in the verified sign-in token.

## 3. Event records

All of these use `PK = OWNER#{sub}`. Types: S = string, N = number, BOOL = true/false.

### Event summary: `HEAD#{eventId}`

| Field | Type | Meaning |
|---|---|---|
| `eventId` | S | `ev_` plus 16 hex characters |
| `title` | S | Event title |
| `status` | S | `DRAFT`, `PUBLISHED` or `DELETING` |
| `headRevision` | N | Latest revision; 0 until published |
| `draftVersion` | N | Starts at 1 and rises with each draft edit |
| `updatedAt` | S | UTC time |
| `infoJson` | S | What the event form collects (section 5) |

### Draft: `EVENT#{eventId}#DRAFT`

| Field | Type | Meaning |
|---|---|---|
| `eventId` | S | Event ID |
| `snapshotJson` | S | Full seating plan as JSON (section 4) |
| `snapshotHash` | S | SHA-256 of the plan |
| `layoutJson` | S | The 3D hall as JSON (section 6). Missing if the event has no layout |
| `draftVersion` | N | Matches the event summary |

The plan and the hall share one record and one version, so they cannot drift apart.

### Published hall: `EVENT#{eventId}#LAYOUT#{revision}`

A frozen copy of the hall, saved when the event is published. The number is padded to 8 digits.

| Field | Type | Meaning |
|---|---|---|
| `revision` | N | Revision that published this hall |
| `layoutJson` | S | The 3D hall as JSON (section 6) |
| `createdAt` | S | UTC time |

Repairs move guests, not furniture, so they do not copy the hall. Revision 5 uses the newest hall saved at revision 5 or earlier.

### Revision: `EVENT#{eventId}#REV#{revision}`

The number is padded to 8 digits (`00000001`) so revisions sort correctly. Revisions are never edited.

| Field | Type | Meaning |
|---|---|---|
| `revision` | N | Revision number |
| `parentRevision` | N | Previous revision; 0 for the first |
| `createdAt` | S | UTC time |
| `snapshotHash` | S | SHA-256 of the plan |
| `movedCount` | N | Guests moved |
| `penalty` | N | Score for unmet preferences |
| `snapshotJson` | S | Full seating plan as JSON |

### Audit entry: `EVENT#{eventId}#AUDIT#{revision}`

The number is not padded here.

| Field | Type | Meaning |
|---|---|---|
| `revision` | N | Revision number |
| `action` | S | `PUBLISH_BASELINE` or `COMMIT_REPAIR` |
| `candidateId` | S | Chosen option; only on `COMMIT_REPAIR` |
| `createdAt` | S | UTC time |
| `snapshotHash` | S | SHA-256 of the plan |

### Solve result: `EVENT#{eventId}#SOLVE#{solveId}`

| Field | Type | Meaning |
|---|---|---|
| `status` | S | Solve status |
| `baseRevision` | N | Revision it started from |
| `inputHash` | S | SHA-256 of the request |
| `resultJson` | S | Full result as JSON |
| `ttl` | N | Expiry time |

### Solve option: `EVENT#{eventId}#OPT#{solveId}#{candidateId}`

| Field | Type | Meaning |
|---|---|---|
| `candidateJson` | S | Proposed seating as JSON |
| `verified` | BOOL | Always true |
| `ttl` | N | Expiry time |

### Retry protection

These stop a repeated request from being applied twice.

| `SK` | Fields |
|---|---|
| `CREATE#{key}` | `eventId`, `requestHash` (SHA-256 of the plan, form and hall) |
| `EVENT#{eventId}#IDEM#PUBLISH#{key}` | `snapshotHash` |
| `EVENT#{eventId}#IDEM#COMMIT#{key}` | `revision`, `candidateId`, `snapshotHash` |
| `EVENT#{eventId}#IDEM#SOLVE#{key}` | Key name defined, but nothing writes it |

### Solve limits

| `PK` | `SK` | Default limit | `ttl` after last use |
|---|---|---|---|
| `QUOTA#GLOBAL` | `TOTAL` | 500 | 14 days |
| `QUOTA#OWNER#{sub}` | `HOUR#{YYYYMMDDHH}` | 30 | 2 hours |
| `QUOTA#OWNER#{sub}` | `DAY#{YYYYMMDD}` | 100 | 2 days |

Each has `count` (N) and `ttl` (N).

## 4. Seating plan (`snapshotJson`)

| Field | Contents | Limit |
|---|---|---|
| `schemaVersion` | Always `1` | |
| `title` | Event title | 1–120 characters |
| `guests[]` | `guestId`, `alias`, `needsAccessible`, optional `wishes` (up to 5) | 200 |
| `tables[]` | `tableId`, `label`, `capacity` (1–200) | 30 |
| `seats[]` | `seatId`, `tableId`, `accessible`, `usable` | 200 |
| `rules[]` | See below | 500 |
| `assignments[]` | `guestId`, `seatId` | 200 |

A draft may have no tables or seats, so an event can start as an empty hall. Publishing needs at least one of each.

IDs are 1–64 letters, digits, `_` or `-`. `alias` and `label` are 1–80 characters.

| Rule `type` | Fields besides `ruleId` and `type` |
|---|---|
| `LOCK` | `guestId`, `seatId` |
| `HARD_SAME`, `HARD_DIFFERENT` | `guestA`, `guestB` |
| `PREFER_SAME`, `PREFER_DIFFERENT` | `guestA`, `guestB`, `weight` (1–10) |

## 5. Event form (`infoJson`)

| Field | Contents |
|---|---|
| `description` | Up to 1,000 characters; may span lines |
| `eventType` | `WEDDING`, `CORPORATE`, `CONFERENCE`, `NETWORKING` or `OTHER` |
| `eventDate` | `YYYY-MM-DD` or null |
| `startTime`, `endTime` | `HH:MM` at the venue, or null. An end before the start means the next day |
| `expectedGuests` | 1–10,000 or null |
| `templateId` | Template the hall started from, or null |

The title stays in the seating plan and the event summary.

## 6. 3D hall (`layoutJson`)

The hall says where things are. The seating plan (section 4) stays the only source for who can sit where. They share table and seat IDs, so moving a table changes `layoutJson` and leaves the plan and its hash alone.

**Units:** metres and degrees, saved to a millimetre. **Origin:** the centre of the hall floor. `x` runs along the width, `y` points up and `z` runs along the depth, as in three.js.

| Field | Contents | Limit |
|---|---|---|
| `layoutVersion` | Always `1` | |
| `hall` | `name`, `width`, `depth` (3–100 m), `height` (2–30 m), `environment` | |
| `tables[]` | `tableId`, `shape`, `category`, `placement`, `environment` | 30 |
| `seats[]` | `seatId`, `x`, `z`, `rotationY`, `environment` | 200 |
| `structures[]` | `structureId`, `type`, `label`, `placement` | 60 |
| `services[]` | `serviceId`, `type`, `label`, `placement`, `capacity`, `open`, `accessible`, `access` | 30 |
| `zones[]` | `zoneId`, `label`, `placement`, `access`, `environment` | 20 |

`placement` is `x`, `y`, `z`, `rotationY`, `width`, `height`, `depth`. The position is the centre of the object's base. **Seats are the exception:** their position is relative to their table, so moving or turning a table carries its chairs along.

| Choice | Values |
|---|---|
| Table `shape` | `ROUND`, `RECTANGLE`, `ROW` (chairs without a table, such as a theatre row) |
| Table `category` | `STANDARD`, `VIP` |
| Structure `type` | `STAGE`, `DANCE_FLOOR`, `ENTRANCE`, `EMERGENCY_EXIT`, `DOOR`, `WINDOW`, `WALL`, `PILLAR`, `WALKWAY`, `STAIRS`, `RAMP`, `DECORATION` |
| Service `type` | `BUFFET`, `BEVERAGE`, `CATERING`, `PHOTO_BOOTH`, `GIFT_COUNTER`, `MEDICAL`, `RESTROOM`, `REGISTRATION`, `INFORMATION` |
| `access` | `PUBLIC`, `STAFF_ONLY`, `RESTRICTED` |

### Warmth, noise and other conditions

`environment` can appear on the hall, a zone, a table or a seat. Every field is optional:

| Field | Values |
|---|---|
| `temperature` | `WARM`, `NEUTRAL`, `COLD` |
| `draught`, `crowd` | `LOW`, `MEDIUM`, `HIGH` |
| `noise` | `QUIET`, `MODERATE`, `LOUD` |
| `stageView` | `GOOD`, `MODERATE`, `POOR` |

For each field, a seat uses the first value found on: the seat, its table, the smallest zone it stands in, the hall.

### Checks when saving

- The hall must place exactly the tables and seats in the plan. Otherwise the save fails with a reason such as `SEAT_NOT_PLACED:A1`.
- Overlapping objects, or objects outside the hall, are allowed. The editor should warn about them.

### Not stored

| Item | Where it comes from |
|---|---|
| Number of seats at a table | Count of the plan's seats, up to the table's `capacity` |
| A closed table | All its seats have `usable: false` in the plan |
| Seat accessibility | `accessible` in the plan |
| Distance to the stage, an entrance or a service | Calculated from positions |
| Built-in templates | Web app code; only `templateId` is saved |

### Size

Measured with every guest, seat and table slot filled. A request may be 200 KiB and a DynamoDB record 400 KB.

| Event | Plan | Hall |
|---|---|---|
| Typical: 200 guests, 100 rules, 29 objects and zones | 52 KiB | 29 KiB |
| Every list at its limit | 93 KiB | 69 KiB |
| Every list at its limit, with 64-character IDs and 80-character labels | 241 KiB, refused | 94 KiB |

## 7. How data is read and written

| Action | Operation |
|---|---|
| List events | Query `PK`, `SK` starting `HEAD#`. Reads all of the owner's summaries, then sorts by last update, because keys cannot be in that order |
| Open an event | Get `HEAD` and `DRAFT` |
| List revisions | Query `SK` starting `EVENT#{eventId}#REV#`, newest first |
| Create | One transaction: `HEAD`, `DRAFT`, retry record |
| Edit the draft | One transaction, only if `draftVersion` still matches. Leaving out the form or the hall keeps the saved one |
| Publish | One transaction: update `HEAD`, add revision 1, published hall, audit entry, retry record |
| Open a revision | Get the revision, then query for its hall |
| Commit | One transaction, only if `headRevision` still matches: update `HEAD`, add revision, audit entry, retry record |
| Delete | Mark `DELETING`, remove all `EVENT#{eventId}#` records, then remove `HEAD` |

## 8. Known gaps

1. **Solve idempotency records are not yet durable.** Completed solve results and options are now persisted through `DynamoSolveAdapter` for polling after a Lambda restart; the in-process idempotency map still needs a durable record if replay across a restart is required.
2. **The code differs from the [planned design](general/02_TECHNICAL_ARCHITECTURE.md).**

| Topic | Plan | Code |
|---|---|---|
| Draft after publishing | Deleted | Kept |
| Solve result lifetime | 24 hours | 15 minutes by default |
| Export and delete-progress records | Included | Not implemented |
| `HEAD` fields | Also `snapshotHash`, `schemaVersion` | Missing |
| Deleted event summary | Kept as a marker | Removed |
