# Plan: events dashboard, event form and 3D hall

**Goal:** create an event, design its hall in 3D, then simulate last-minute changes in the same view.

**Status, 2026-12-20:** phases 1 to 3 are done: you can create an event and look around its hall in 3D. Editing the hall (phase 4) and simulating changes (phase 5) are not started.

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

| Scenario | What is sent to the existing `/solve` endpoint |
|---|---|
| Family arrives | One `ARRIVAL` per guest, plus `ADD_RULE` to keep them together |
| Guests cancel | One `CANCEL` per guest |
| Table closes | One `BLOCK_SEAT` per seat at the table |
| Guest needs an accessible seat | `SET_ACCESSIBLE` |
| Several at once | All of the above in one request, up to 50 changes |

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

Keeping the 3D data out of the seating plan means the solver is untouched, and moving a table does not invalidate a seating result.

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

### Phase 4: 3D design mode

- The hall is already shown, and drawn so that 200 seats stay smooth. Add editing to it.
- Add, select, drag, turn, resize, copy and delete, with undo and redo.
- Settings panel for each item, plus a list view so everything works without a mouse.
- Colour the floor by warmth, noise or stage view.
- Warn about overlaps, objects outside the hall and blocked exits.
- Save automatically, one request at a time. If another tab saved first, ask instead of overwriting.
- Extend the existing optimistic save so it also updates the form and the hall.

**New dependency:** `@react-three/drei`, for drag controls.

**Done when:** a hall built from scratch looks identical after a reload.

### Phase 5: simulation

**The solver must be fixed first.** At event size, `/solve` returns no options at all:

| Test | `/solve` today | CP-SAT solver already in the repo |
|---|---|---|
| Seat 40 guests from nothing | No options after 4 s | Found, but used the full 16 s |
| Close a table, 36 guests | No options after 4 s | 8 moves, best possible, 0.1 s |
| Close a table, 160 guests | No options after 4 s | 28 moves at the 16 s limit; only 8 guests lost their seats |

`/solve` uses a brute-force search meant for tiny rooms, and discards options that tie. The work is:

- Switch it to the CP-SAT solver, and start that solver from the current plan so large events finish with fewer moves.
- Pass seat locks to it, and report a timeout as "unknown", not "impossible".
- Build the scenario panel, 3D animation, comparison and accept/reject.
- Add **Seat everyone** for the first arrangement, using the same solver.

**Done when:** all five scenarios return a verified plan on a 160-guest template.

### Phase 6: use warmth, noise and services in seating

After phase 5, these conditions are saved and shown but **do not affect who sits where**. To change that:

- Store each guest's preferences: warm, quiet, good stage view, near a service.
- Add those preferences to the solver's score.
- Add CSV guest import.

## 5. Decisions needed

| Question | Recommendation |
|---|---|
| Your spec asks for 400 guests and 50 tables. The limit is 200 guests, 200 seats and 30 tables | Keep 200 until phase 5 is fast enough, then raise it. 160 guests already reaches the time limit |
| Can the hall change after publishing? Today an event can be published only once | Keep the hall fixed for now. The schema already allows a new published hall later |
| The web app signs in with Clerk, but the API expects Cognito | Use the local bypass during development. Choose one before any deployment |

The API contract changed, and the [team handbook](SeatShift_TEAM_EXECUTION_MASTER.md) asks both other members to agree to contract changes before merging.

## 6. Not in this plan

- Several floors, and halls that are not rectangular
- Saving your own templates
- Comparing against a manual or greedy plan
- LLM input
