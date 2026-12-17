# SeatShift — Component, motion and accessibility specification

Stage 10 | v1.0 proposal | Design-only, no application code. References: Stage 09 R01–R24, canonical design tokens in `design/design_tokens.json`, screen contracts in document 02. All states must be driven by actual client or API state. Backend authorisation and verification remain authoritative.

## 1. Reusable component system

Use Tailwind and reviewed shadcn primitives, React/TypeScript with native HTML where possible; no new UI framework. A single semantic token source feeds CSS variables and utility aliases later. Feature components use typed domain DTOs, not arbitrary strings. No use of HTML from CSV or AI output. Component naming below is a contract, not a prebuilt library.

| Component | Structure and variants | Interaction / a11y | Data / authority |
|---|---|---|---|
| AppShell | public, private; 64px topbar, crumb, context strip | skip link, landmark nav, one main, menu focus restore | auth session + route |
| BrandMark | compact mark, full wordmark, monochrome | decorative mark hidden; link text Home | local navigation |
| Button | primary, secondary outline, quiet text, destructive; 44px default, 48px hero | focus ring, keyboard native, pending label + aria-busy; no fake href | real callback or route |
| IconButton | menu, zoom, close, edit; 44px | aria-label, tooltip only supplemental | local selection or real action |
| Input / Select / NumberField | default, error, readonly, disabled; 44px, helper and error below | label, describedby, native constraints; type safely, no auto-submit | RHF/Zod, server validation |
| SearchField | search only loaded snapshot/page | labelled, clear, result count polite, Escape clear optional | client filter, no search API |
| FilePicker | empty, selected, invalid, replacing | input type=file, explicit accessible button; no drag-only | local CSV parser, no S3 upload |
| Stepper | completed/current/upcoming, vertical mobile | aria-current=step; only available steps interactive | local wizard state |
| Tabs / SegmentedControl | map/list, guest/seat/rule, original/repaired/diff | arrow keys for tabs, radio for exclusive comparison, visible active | local UI state |
| Table | list, compact, error row, empty, skeleton | semantic headers, caption, keyboard row action separate, overflow region labelled | owned API snapshot / rows |
| StatusPill | neutral draft, published, verified, partial, proof, expired, stale, failed | text + icon, never only color; avoid duplicate aria labels | API enums / computed expiry |
| Banner | info, warning, danger, success | role=status or alert for blocking failure; dismiss only noncritical | state machine / safe message |
| EventCard / EventRow | DRAFT/PUBLISHED/DELETING, open/delete | button/link not nested; menu labelled; no misleading metric | EventSummary |
| EmptyState | first use, no loaded match, no revision | one actionable next step; not error | actual data count + status |
| Skeleton | event rows/map/panels | aria-hidden visuals; aria-busy wrapper + status text; no fake counts | read pending |
| Dialog / Sheet | review, conflict edit, delete, mobile change list | modal labelled/title, focus trap, initial safest action, Esc closes only before submission, restore trigger | local state + explicit API mutation |
| ConfirmAction | publish, commit, delete | actual consequence summary, disabled on invalid/stale, no double action | version and key binding |
| SeatMap | baseline, candidate, diff; abstract table grid | svg labelled overview; if decorative aria-hidden with adjacent list; keyboard controls and list; no pointer-only hover | snapshot + selected candidate |
| SeatGlyph | empty, occupied, arrived, moved, blocked; independent lock/access rings | accessible textual seat record via list; icon/shape+text | seat facts, assignment map |
| TableList | expandable tables, guest row, filters | disclosure buttons with expanded; focus target and search results | same DTO as map |
| SeatInspector | alias/id/table/seat, declared flags, locks | labelled region or modal; no inferred medical details | snapshot/verified candidate facts |
| RuleEditor | LOCK, hard pair, soft pair | unique fields, same/different choices, weight only soft, no inference | `Rule` union |
| ChangeComposer | ARRIVAL,CANCEL,BLOCK_SEAT,UNBLOCK_SEAT,SET_ACCESSIBLE,SET_SEAT_ACCESSIBLE,ADD_RULE,REMOVE_RULE | up/down/reorder labels; review cancellation/lock effects; pending disabled | ordered Change union |
| ChangePreview | added/removed/changed facts | before/after textual records, no final seating promise | local preview (backend rechecks) |
| SolveProgress | pending, uncertain, poll, quota | elapsed locally marked, aria-live on phase change only; no fake step % | mutation state, RUNNING, HTTP |
| RepairOptionCard | selected/unselected, verified/partial context | radio group with labelled M/P; keyboard selection, no auto commit | Option DTO, no locally invented score |
| FrontierPlot | 0/1/2/3 options, discovered-only point | integer axes + accessible table, selectable only candidate IDs | discoveredPairs + options |
| MoveDiffTable | survivors, arrivals, cancellations separate | from/to seat, table labels, text change count; sticky header optional | moves + snapshot set differences |
| PreferenceEvidence | soft violation list / none | rule refs, weight and guest pair, “no reported soft violations” if empty | violations DTO |
| SolverEvidenceDrawer | runs, proof, budget, bound, version, hash, expiry | expandable, no secrets; objective labels clear; copy only safe hash/id if real | SolveResult |
| ConflictPanel | DIRECT, SOLVER_SUFFICIENT, UNCONFIRMED, UNKNOWN, FAILED | precise proof copy, no invalid suggestions, focus heading | result status/proof/issues |
| RevisionTimeline | current/historical, draft empty, paginated | ordered list/buttons, selected revision labelled, no overwrite | RevisionSummary/Detail |
| ExportMenu | CSV/JSON, requesting, link expired, failed | explicit format action; aria-live success only from API; no direct public bucket | exportRevision |
| AccountMenu | signed-in / sign-out / help | menu accessible, no fake profile or settings | Cognito session |
| AIDraftPanel (P1) | proposed, clarify, unsupported, error, disabled hidden | editable reviewed rules; no fake streaming, no auto action; manual fallback | draftRules API |
| Toast | short success/info; persistent blocking issues inline | polite, dismiss, no focus theft or sole error communication | actual event success |
| ErrorBoundary | render failure / retry read | safe summary, request ID if actual, return to event list | client errors |

Component examples: error must sit adjacent to the field and in a focusable summary for failed submit. Do not disable a form with unexplained grey controls; either valid explicit action with validation or disabled reason adjacent. For pending mutation, disable only conflicting operations and provide context, not blanket inaccessible page. Destructive button always uses danger style and explicit consequence; never auto-focus it. Use menus for rare actions, not primary workflow. Prefer one primary button per panel and one primary submit per dialog.

## 2. Motion specification

Motion is semantic feedback, not a substitute for a state transition. CSS default; optional Motion React only if it improves high-value transitions after functional acceptance. No scroll hijack or repeated background motion. Use opacity/transform, not animated expensive layout; avoid large blur and parallax. Easing standard cubic-bezier(0.2,0.8,0.2,1), enter cubic-bezier(0.16,1,0.3,1), exit ease-in. No autoplay looping hero; static first paint and optional replay control only if implemented (otherwise no replay button). Use IntersectionObserver once, never conceal content when JS or observation unavailable. Reduce motion at OS preference: remove transforms, layout motion, smooth scroll, count animation, shimmer; content appears instantly; progress can use static text. MotionConfig reducedMotion=user plus explicit handling for opacity/timers. [Motion docs](https://motion.dev/docs/react-motion-config), [WCAG](https://www.w3.org/TR/WCAG22/).

| Motion ID | Trigger / before → after | Duration/ease | Reduced motion / correctness |
|---|---|---|---|
| M01 | Landing hero enters: opacity .85→1, y 8→0 | 300ms enter, no delayed CTA | instant; visible initial content |
| M02 | Marketing section enters viewport once | 240ms, max 40ms stagger, <=3 items | static, no hidden content |
| M03 | Primary button hover/press | 120ms color/border, scale .99 optional | color only; no layout shift |
| M04 | Menu/drawer opens or closes | 200ms fade/translate <=12px | instant; focus moves after mount not animation |
| M05 | Option selected | 120ms border/background | instant; radio selection synchronous |
| M06 | Original→repaired map | 300ms bounded transitions for selected visible seats | instant new positions, textual diff always present |
| M07 | Solver response appears | 200ms subtle opacity | immediate; no fabricated progress sequence |
| M08 | Conflict disclosure expands | 160–200ms | immediate; no focus occlusion |
| M09 | Commit succeeds | 160ms inline acknowledgement | immediate; only after server success, no confetti |
| M10 | Skeleton pending | static default, optional slow subtle shimmer <=1s cycle | static; no fake metrics, stop once complete |
| M11 | Revision selection | 120ms highlight, data swap after load | instant; preserve old revision label during fetch |

Map transitions never interpolate a valid seating assignment. During animation label “Preview transition”; exact data and list update atomically from selected candidate, commit action corresponds to candidate ID (if animation confusing disable until 300ms complete). Do not animate all 200 seats concurrently; restrict to visible affected seats or disable on measured low performance. Use deterministic table positions by stable table/seat identifiers, not random. Test 60fps aspiration on representative laptop, but no performance claim until measured. Animation performance is secondary to correct input and response. Disable costly effects if mobile jank, no dependency on premium libraries.

## 3. Accessibility engineering

Target WCAG 2.2 AA, not certification. Internal preferred control size 44x44 (AA target size minimum is 24 CSS px subject to exceptions; 44 is stronger preference). 4.5:1 normal text, 3:1 large text and essential nontext indicators. Focus 2px blue ring + offset, visible and not obscured by sticky bars; test actual composites. No colour-only seating or conflict status; text, icons, border/dash and explicit list. Screen reader reads heading, revision, change summary, exact option M/P, verified scope and run outcome. No aria-live countdown each second; announce meaningful pending→result, errors and save status. Form errors associated using ids; invalid submit focus summary then field; correct focus on route transitions. Modals restore trigger; avoid nested modals; Escape must not imply cancelling server operation. Keyboard-only path: sign in, create, import, edit, publish, add change, solve, compare, review, commit, history, export, delete. Ensure visible order matches DOM; no tabindex positive. Native controls, avoid div buttons. Map not solely operable via pointer; list handles all tasks. Zoom 200%, 320 CSS px reflow, text spacing, reduced motion, high contrast/forced colors. Icons decorative unless standalone labelled. Provide explicit text for chart values and axis units. Language attribute en; synthetic names/aliases escaped and rendered in Unicode; no automatic translations or RTL promise.

Manual checks: use Chromium keyboard-only and available screen reader (NVDA/VoiceOver), inspect accessible tree, zoom, reduced motion, 390/768/1440 and 320 CSS px. Automated axe via Playwright if dependency approved, no critical/serious issues in tested core path; automation not full WCAG coverage. Contrast calculation in validation report covers token pairs only, not actual screen rendering or opacity overlays. Visual regression captures after actual app starts; screenshot baseline must not be generated pre-event. Test focus while loading, stale changes, validation errors, modal confirm, logout, timeout and result arrival; capture exact commands and commit. Any inaccessible core workflow is P0 defect.

## 4. Unified state and copy matrix

| State | Headline / next action | Must not do |
|---|---|---|
| First event list | No events yet. Load synthetic example / Import | fake demo records in persisted list |
| Draft incomplete | Assign remaining guests before publishing | mark verified baseline |
| Import invalid | Check file and row details | partial write, raw upload |
| Solve RUNNING | Solving against revision N; published plan unchanged | percent completed or fake agent log |
| Network uncertain | Result not confirmed; check status / retry same request | declare failure or new solve key automatically |
| VERIFIED_OPTIONS | Bounded search complete; review verified options | claim full Pareto frontier |
| PARTIAL | Some search runs incomplete; verified options available | hide partial status or invent choice |
| INFEASIBLE | No valid repair under declared constraints | automatic relax or new seats |
| UNKNOWN | No verified repair found within search; not proof of infeasibility | red proof label |
| FAILED / VERIFY_FAILED | Could not verify repair; published plan unchanged | expose invalid option |
| 409 STALE_REVISION | A newer revision exists; reload and review changes | auto rebase/commit |
| 409 REQUEST_IN_PROGRESS | Request still in progress; check status or retry same key | duplicate job |
| 409 RESULT_EXPIRED | Repair expired; explicitly generate against current revision | commit stale candidate |
| 429 RATE_LIMITED | Solve allowance reached; wait or contact operator | fake countdown unless server supplies retry hint |
| 401 | Session expired; sign in again | show private cached data or auto mutate |
| 403/404 | Cannot open this event | disclose another owner exists |
| 413 | Plan exceeds supported input size | truncation silently |
| 422/400 | Review highlighted inputs | swallow server issues |
| 503 | Service unavailable; retry safely | fabricated offline results |
| Offline | Read-only current in-memory view, may be stale | queue mutations or claim online |
| Commit confirmed | Revision N saved (actual number) | optimistic revision success |
| Export error | Couldn’t prepare export; retry this revision | expose public URL / change plan |
| DELETING | Cleanup pending; access blocked | instant physical deletion claim |
| DELETED | Event removed from active access | backup erasure guarantee |
| P1 feature disabled | Manual rule editor available | nonfunctional AI button |

For each state, follow the authoritative HTTP contract. Some API gateway/network errors may not have domain Error JSON; show safe generic text and actual request ID only if provided. No raw exception stack traces. Use live region for meaningful outcome, no generic success toast on local preview. Offline cached data kept memory-only and cleared at logout. Recovery is not a hidden second solve. Keep state matrix aligned with `matrices/screen_traceability.csv` and Stage 09 test matrix.
