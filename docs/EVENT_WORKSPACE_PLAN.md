# Plan: events dashboard, event form and 3D hall

**Goal:** create an event, design its hall in 3D, then simulate last-minute changes in the same view.

**Status, 2026-12-20:** all six phases are built. You can create an event, edit its hall in 3D, import guests, simulate changes and publish. It has only been run locally.

## 1. What the user will see

| Step | Page | What happens |
|---|---|---|
| 1 | `/dashboard` | Cards for each event: title, description, type, date, status. **Create event** button |
| 2 | `/events/new` | Form: title, description, type, date, times, expected guests, and a starting template |
| 3 | `/events/{eventId}` | Opens straight after the form. The 3D hall, with two modes: **Design** and **Simulate** |

`/events` redirects to `/dashboard`.

### Design mode

| Area | Contents |
|---|---|
| Left | Things to add: tables, structures, services, zones |
| Middle | The 3D hall. Orbit, zoom, select, drag, turn |
| Right | Settings for the selected item, or for the hall if nothing is selected |

| Selected item | Settings |
|---|---|
| Hall | Name, width, depth, height, default warmth, noise and so on |
| Table | Label, shape, size, number of seats, VIP, open or closed, conditions |
| Seat | Accessible, usable, its own warmth, draught, noise, stage view and crowding |
| Service | Type, size, capacity, open or closed, accessible, who may enter |
| Structure | Type, label, size, position |
| Zone | Label, area, who may enter, conditions for every seat inside |

### Simulate mode

The user picks one or more changes and presses **Find seats**. The hall shows who is affected, then animates the proposed moves. The user switches between the original and proposed plan, then accepts or rejects it.

This works on a draft too. Accepting a plan then changes the draft, and can be undone. Once the event is published, accepting a plan saves a new version.

| Scenario | What is sent to the existing `/solve` endpoint |
|---|---|
| Family arrives | One `ARRIVAL` per guest, plus `ADD_RULE` to keep them together |
| Guests cancel | One `CANCEL` per guest |
| Table closes | One `BLOCK_SEAT` per seat at the table |
| Guest needs an accessible seat | `SET_ACCESSIBLE` |
| Two guests must sit together, or apart | One `ADD_RULE` |
| Several at once | All of the above in one request, up to 50 changes |
| **Seat everyone** or **Improve the seating** | No changes at all |

No LLM is used. It can later turn a typed sentence into this same list of changes.

## 2. Templates

A template is a function in the web app that returns a ready-made hall and seating plan. After that, the event is an ordinary one and everything can be edited. Only the template's ID is saved.

| Event type | Starting hall |
|---|---|
| Wedding | Round tables, stage, dance floor, two buffets, drinks, gift counter, warm and quiet zones |
| Corporate | Long tables, stage, catering, registration |
| Conference | Rows facing a stage, registration, information desk, drinks |
| Networking | Small round tables spread out, two drinks stations, photo booth, registration |
| Any type | **Start from scratch:** an empty hall |

The halls are defined in [`templates.ts`](../apps/web/src/features/venue/templates.ts). Each one grows with the expected number of guests and keeps about 10% of its seats free for late arrivals.

Each template can also add made-up guests, already seated, so a simulation works immediately.

## 3. How it is stored

Full field list: [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), sections 5 and 6.

| Data | Saved in |
|---|---|
| Description, type, date, times, expected guests | `infoJson` on the event summary, so the dashboard needs one query |
| Hall size; position, turn and size of every object; warmth and other conditions | `layoutJson` on the draft |
| Guests, seats, capacity, accessibility, rules, who sits where | The existing seating plan, unchanged |
| The hall as published | Its own frozen record, shared by later repairs |

The solver reads the hall only for guests' wishes, such as a warm seat or one near the food.

## 4. Build order

### Phase 1: schema and API fields ✅ Done

Layout and form models, both storage adapters, API fields, OpenAPI contract and web types.

### Phase 2: make the API run ✅ Done

- The app creates its services at startup in [`services.py`](../services/api/src/seatshift/api/services.py). A deployed API without a table returns `503`; it never falls back to memory.
- One DynamoDB repository, with the same tests run against it and the in-memory store.
- `pnpm dev:api` starts DynamoDB Local in Docker, so events are kept after a restart.
- The solve-limit query no longer uses a reserved word.

### Phase 3: dashboard and form ✅ Done

- Event cards, empty state and **Create event** on the dashboard.
- `/events/new`, which saves the plan, form and hall in one request, then opens the event.
- Five starting halls, tested from 1 to 200 guests for limits, overlaps and objects outside the hall.
- The event page shows the saved hall in 3D, or from above when 3D is not available.

### Phase 4: 3D design mode ✅ Done

- Add (click or drag in), select, drag, turn, resize, copy and delete, with undo and redo.
- Settings for the event, the hall and every table, seat, structure, service and zone. Everything can also be reached from lists, without a mouse.
- Keys in the hall: arrows move, `[` and `]` turn, Delete, Ctrl/Cmd+D copies, Ctrl/Cmd+Z undoes.
- Colour the hall by temperature, noise, stage view, draught or crowding.
- Warnings for overlaps, objects outside the hall, blocked exits and tables too small for their chairs.
- Saves by itself, one request at a time. If someone else saved first, it asks which version to keep.

No new dependency was needed. The drag and resize handles are in [`scene-tools.tsx`](../apps/web/src/features/venue/scene-tools.tsx).

### Phase 5: simulation ✅ Done

- `/solve` uses the CP-SAT solver, starting from the current plan. It respects seat locks, and says "unknown" when time runs out instead of "impossible".
- Up to three plans: fewest moves, fewest broken preferences, and one in between.
- Ready-made scenarios, a form for other changes, marked guests in the hall, before and after, and the reasons when no plan can work.

The five scenarios above were run on a 160-guest wedding in which about half the guests had wishes. Each returned three checked plans. Because of the wishes the solver used its full 8 seconds, so those plans may not be the best possible.

### Phase 6: use warmth, noise and services in seating ✅ Done

- Each guest can have up to five wishes: warm, cool, quiet, no draught, few people, good view, near food, drinks or a restroom. "Near" means within 6 metres.
- A wish is a preference. A plan that cannot meet one says so.
- Guest lists can be imported from a CSV file with the columns `name`, `accessible`, `wishes` and `party`.

## 5. Decisions needed

| Question | Recommendation |
|---|---|
| Your spec asks for 400 guests and 50 tables. The limit is 200 guests, 200 seats and 30 tables | Keep 200. With many wishes, 160 guests already use the full 8 seconds |
| Can the hall change after publishing? Today an event can be published only once | Keep the hall fixed for now. The schema already allows a new published hall later |
| The web app signs in with Clerk, but the API expects Cognito | Use the local bypass during development. Choose one before any deployment |

The API contract changed, and the [team handbook](SeatShift_TEAM_EXECUTION_MASTER.md) asks both other members to agree to contract changes before merging.

## 6. Not in this plan

- Several floors, and halls that are not rectangular
- Saving your own templates
- Comparing against a manual or greedy plan
- LLM input
