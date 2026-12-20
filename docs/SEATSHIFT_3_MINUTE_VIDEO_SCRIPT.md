# Seat-Shift — Three-Minute Demo Video

This is a 16:9 product-demo video designed for a hackathon submission. The video
should be silent beneath the narration so the presenter can record the voice track
separately. Target runtime: **3:00**. Target narration pace: approximately 130 words
per minute.

## Production rules

- Use the real Seat-Shift interface wherever possible: landing page, dashboard, event
  workspace, hall editor, disruption panel, verified options, history and export.
- Keep the product name and the four verbs visible: **Import. Publish. Repair. Explain.**
- Use captions for every spoken sentence; never rely on audio alone.
- Do not claim live AWS deployment, a measured 200-guest latency guarantee, or global
  optimality. Those are not proven by the current evidence.
- Use a clean dark navy background, warm amber for actions, mint for verified states,
  and red only for conflicts or blocked actions.

## Timed storyboard and voice-over

### 0:00–0:15 — Hook: the disruption

**Visual:** A published seating plan is visible. One seat becomes unavailable and a
guest with an accessibility requirement is highlighted. Cut between the disrupted
hall and the Seat-Shift title card.

**On-screen text:** `A disruption should not become a seating crisis.`

**Narration:**

> A seat is blocked. A guest has an accessibility requirement. And the event starts in
> less than an hour. Seat-Shift helps venue teams repair the plan quickly, safely, and
> with a clear explanation of every decision.

### 0:15–0:35 — The problem

**Visual:** Briefly show a messy spreadsheet/manual rearrangement, then replace it with
  the Seat-Shift dashboard and the words `One source of truth`.

**On-screen text:** `Manual reshuffling is slow, fragile, and hard to explain.`

**Narration:**

> Manual reshuffling is slow, easy to get wrong, and difficult to explain to an
> organiser or a guest. Seat-Shift treats the event, the hall, the seating rules, and
> the published history as one controlled workspace. The browser is used for decisions;
> the API remains the source of truth.

### 0:35–0:58 — Create or import an event

**Visual:** Open `New event`. Show the event details form, choose a starting template,
  and then show the imported guest list and hall layout.

**On-screen text:** `Import a real event in minutes` · `Guests` · `Hall` · `Rules`

**Narration:**

> Start with a new event or import an existing one. Add the guest list, the hall, the
> tables, the seats, and the preferences that matter: accessibility, quiet areas,
> proximity to food or restrooms, and who should stay together. The workspace keeps
> these details structured instead of hiding them in notes and spreadsheets.

### 0:58–1:18 — Validate and publish the baseline

**Visual:** Show the hall editor and validation messages. Fix one issue, then click
  `Publish`. Zoom into the revision number and the published-state badge.

**On-screen text:** `Validate before you publish` · `Immutable revision 1`

**Narration:**

> Before publishing, Seat-Shift checks the layout for practical problems such as
> overlaps, unusable seats, blocked exits, and table capacity. When the plan is valid,
> publish a baseline. That baseline becomes an immutable revision, so later repairs can
> be compared with what was originally approved.

### 1:18–1:43 — Describe the disruption

**Visual:** Open the disruption panel. Select a blocked seat and an arriving guest who
  needs an accessible seat. Show the compact change summary before solving.

**On-screen text:** `Describe the change` · `Blocked seat: B2` · `Accessible arrival: G6`

**Narration:**

> Now describe what changed. In this example, one seat is blocked and a new guest needs
> an accessible place. Seat-Shift does not ask the operator to manually move everyone.
> It turns the disruption into explicit constraints and sends the current published
> state to a bounded repair solver.

### 1:43–2:10 — Generate verified options

**Visual:** Show the solve progress state, then three option cards with moves, penalties,
  proof status, and the verification badge. Highlight the trade-off between fewer moves
  and fewer unmet preferences.

**On-screen text:** `Options, not guesses` · `Moves` · `Preference penalty` · `Verified`

**Narration:**

> The result is not a single mysterious answer. Seat-Shift returns a small frontier of
> verified options. Each option shows how many guests move, how many soft preferences
> are unmet, and whether the solver reached a proof of optimality or a feasible result.
> Hard rules such as locks, accessible seating, usable seats, and table capacity are
> checked independently before an option can be shown.

### 2:10–2:32 — Review and commit

**Visual:** Select one option. Use before-and-after views to show only the affected
  guests moving. Click `Commit` and show the new revision plus the audit entry.

**On-screen text:** `Review the impact` · `Commit revision 2` · `Audit trail`

**Narration:**

> The operator stays in control. Review the before-and-after view, understand the
> impact, and choose the option that fits the event. Committing creates a new revision
> rather than overwriting history. The team can see what changed, when it changed, and
> why the change was accepted.

### 2:32–2:48 — Export and explain

**Visual:** Open revision history, select the latest revision, then show the export
  action and a clean guest-facing summary.

**On-screen text:** `History you can trust` · `Export the current revision`

**Narration:**

> From the same workspace, operators can return to revision history and export the
> current plan. The result is useful for the floor team, understandable to organisers,
> and backed by the same verified state that was committed in the system.

### 2:48–3:00 — Closing

**Visual:** Fast montage: dashboard, verified option, revision history, then Seat-Shift
  logo/title card. End on the four verbs.

**On-screen text:** `Seat-Shift` · `Import. Publish. Repair. Explain.`

**Narration:**

> Seat-Shift turns seating disruption into a controlled workflow: import, publish,
> repair, and explain. Better plans for the people in the room, with the evidence the
> team needs to trust every change.

## Recording notes

- Record the narration in one take at a calm, confident pace; leave a short breath
  between sections.
- Keep the total voice track between 2:50 and 3:05. Trim pauses before speeding up the
  speech.
- Use a neutral Indian-English or international-English delivery; pronounce “CP-SAT”
  as “C-P sat” and “API” as “A-P-I”.
- Add low-volume instrumental music only under the hook, transitions, and closing. Keep
  it below the voice track and remove it entirely if the platform compresses speech.

