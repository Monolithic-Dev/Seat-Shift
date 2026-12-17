# SeatShift — Creative direction and design system

Version 1.0 proposal | Stage 10 | 8 December 2026 | Design only. Actual implementation prohibited before 17 December, 08:00 IST. This document extends (does not replace) approved Stage 09 requirements and API contracts. Read `02_SCREEN_AND_JOURNEY_SPECIFICATION.md` and `03_COMPONENT_MOTION_ACCESSIBILITY.md` alongside the canonical `design/design_tokens.json`. All preview art is static, synthetic and not a working UI.

## 1. Product identity and design principles

SeatShift is a professional seating recovery tool for event planners, not a full wedding marketplace. Primary promise: **When plans change, move fewer people.** Secondary: Compare verified repair options. Keep control of every decision. A planner under time pressure should see three things immediately: current published revision, what changed, and what the candidate would change. The primary CTA is the next real step, not a chatbot or collection of dashboard widgets. The planner remains the decision maker; a repair is not a publication. Never suggest that a checked seat guarantees physical venue accessibility. Only declared facts and supported rules are verified.

### Creative alternatives (design judgement, not user-tested scores)

| Direction | Palette and typography | Strength | Risk | Decision |
|---|---|---|---|---|
| Calm Precision Editorial | Ivory, forest teal, ink; expressive serif hero + neutral sans application | Connects calm hospitality with mathematical evidence; high contrast and manageable components | Can become bland if hierarchy and visual rhythm are weak | Selected |
| Modern Atelier | Champagne, terracotta, warm brown, fashion editorial typography | Beautiful wedding market positioning | Low contrast risks, gendered/occasion-specific branding, less usable at high information density | Reserve for future campaign |
| Control Room | Navy, cool slate, cyan, monospaced numeric displays | Strong technical signal, excellent engineering showcase | May feel like developer observability rather than event planning; dark-mode complexity | Do not use for MVP |

Brand mark: two seat nodes separated by a curved path with one accent node, implying a local move, not a sparkle. Wordmark SeatShift. use sans 700 with restrained -0.04em tracking, no full uppercase for the product. Minimum mark 24px, clear space 0.5 mark width, use vector artwork drawn during the authorised window. Use monochrome ink/white for small sizes. No copied wedding photos or generated testimonials. Design previews use geometric table layouts, avoiding stock photography and reducing asset cost. Tone: precise and calm, active verbs, direct consequences. Avoid “AI magic”, “guaranteed optimal”, “perfect seating”, “100% safe”, unmeasured savings, invented awards or customers. `Verified against declared constraints` is the precise semantic promise.

## 2. Research and reference decisions

Sources opened or located 8 December 2026. Public web documentation/gallery listings reviewed, not individual rendered animation recordings or proprietary template source. Proposed applications below are original design interpretations, not a claim that referenced sites have the same UX.

| Source | Observed capability / reason to study | Adopt | Avoid / reuse condition |
|---|---|---|---|
| [MotionSites](https://motionsites.ai/) | Prompt/template gallery for landing and dashboard motion | Narrative hero with before/after illustration and scroll progression | No paid template dependence; no copied previews; inspect applicable terms before any reuse |
| [60fps](https://60fps.design/) and [pattern filter](https://60fps.design/shots/filter) | Curated interaction examples | Short purposeful selection transitions, sheet entry/exit, attention restoration | Reference only; no copied recordings or proprietary designs |
| [21st.dev](https://21st.dev/) and [terms](https://mcp.21st.dev/terms) | Marketplace with components, prompts, templates and previews | Hierarchy, action composition, component discovery | Per-component licence; attribution/link-back and preview restrictions must be checked; no blind copy |
| [Magic UI](https://magicui.design/) / [repository](https://github.com/magicuidesign/magicui) | React/TypeScript/Tailwind/Motion component library, separate premium offering | Restrained entrance reveal; static fallback | Verify exact source and MIT notices before reuse; premium assets not assumed reusable; no infinite marquees |
| [Rare UI](https://www.rareui.com/) | Animated React component collection with shadcn installation | Micro-feedback and subtle visual polish | Check exact component licence; no decorative orb in workspace |
| [Beautiful UI](https://www.beautifului.dev/) | Catalogues approval, diff, loading, recommendation and context components | Review summary and before/after records; actual state-driven loading | Licence of individual code not established; reference only; no animated fake AI thinking |
| [PerfectTablePlan floor plan](https://www.perfecttableplan.com/help/latest/windows/html/floor_plan_pane.htm) | Seating inspection, issue highlighting, zoom/pan, proximity visualisation | Usable seat legend, clear table labels, inspect guest | No copied layout; no CAD features; no claim map is novel |
| [shadcn/ui](https://ui.shadcn.com/docs) | Component foundations and theming | Dialog, button, form, select, sheet, table, tabs | Audit actual primitive keyboard behaviour and local copied code |
| [Motion React](https://motion.dev/docs/react), [MotionConfig](https://motion.dev/docs/react-motion-config), [reduced motion](https://motion.dev/docs/react-use-reduced-motion) | Layout/SVG/scroll animations and reduced-motion handling | A single optional animation library | CSS first for simple transitions; no premium Motion+ dependency |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Accessibility standard | AA target plus 44px preferred touch targets and reduced motion | No certification claim; verify manually and with tooling |

Animation alternatives: native CSS transitions and IntersectionObserver (P0, minimal bundle), Motion for React (P1 only for map/list transitions or reveal; open-source package, verify exact licence), GSAP (not needed: timeline/scroll complexity and licence review; [official site](https://gsap.com/)), WebGL/Three.js (defer: unnecessary accessibility/performance cost). No scroll hijacking, forced smooth scrolling, heavy blur on large surfaces, autoplay background video, cursor followers or animated KPI counters. Use actual product map as illustration. No screenshots of another product in final marketing. Maintain source/version/licence/author/modified files in prior-work disclosure after authorised start.

## 3. Typography

Proposed fonts: **Newsreader** for marketing display only, **Manrope** for product and marketing body, system UI fallback. Both have OFL source references ([Newsreader](https://github.com/productiontype/Newsreader), [Manrope OFL](https://github.com/google/fonts/blob/main/ofl/manrope/OFL.txt)); verify exact font release and keep notices before use. No font files included in this planning package. Self-host WOFF2 subsets after competition starts; English UI, support Unicode aliases with system font fallback. No external font request, font-display swap, no invisible text. If font acquisition or performance fails use Georgia + system UI. Static concept plates use installed fallback fonts and do not assert pixel-identical font rendering. Tabular numbers for counts, revisions, timings, IDs. No long uppercase paragraphs.

| Role | Desktop size / line height | Tablet | Mobile | Weight / tracking |
|---|---|---|---|---|
| Display hero | 64/66 | 52/56 | 42/46 | serif 400, -0.035em |
| Editorial H2 | 44/50 | 38/44 | 32/38 | serif 400 |
| Product H1 | 32/40 | 28/36 | 26/32 | sans 700, -0.025em |
| Product H2 | 24/32 | 22/30 | 20/28 | sans 650/700 |
| Panel title | 18/26 | 18/26 | 18/26 | 700 |
| Body | 16/25 | 16/25 | 16/25 | 400–500 |
| Dense operational | 14/21 | 14/21 | 14/21 | 500 |
| Caption | 12/18 | 12/18 | 12/18 | 500, never primary information |
| Metric | 28/34 | 26/32 | 24/30 | 700, tabular |

Use semantic headings independent of visual size. Body line length 55–75 characters on marketing; constrained panels wrap naturally. IDs use monospace selectively, do not uppercase actual alias. Use ellipsis only with accessible full value on selection; no hidden error text. Default weights 400/500/600/700. All screen-copy in sentence case; high contrast.

## 4. Semantic colour, gradients and visual rhythm

Keep Stage 09 palette. New colours are role-specific, not additional branding. `design/design_tokens.json` includes semantic, seat, chart, typography, radii, elevation, layout and motion tokens. The old manifest's existing fields are preserved for compatibility; this is a proposed extension to reconcile in Stage 11.

| Role | Foreground | Background | Usage |
|---|---|---|---|
| Default | #192D2B | #F7F7F2 / #FFFFFF | Copy and surface |
| Muted | #536461 | white / ivory | Supporting text |
| Primary | white | #176B5B | Main CTA |
| Primary hover | white | #12564A | Hover/active |
| Verified | #176B5B | #E7F3ED | Scoped verified check |
| Review | #805414 | #FFF2D8 | Soft conflict, partial, review |
| Error | #A33434 | #FDE8E7 | Failed, proven conflict |
| Info | #43698B | #EAF1F6 | Non-critical factual info |
| Focus | #155D9B | ring + white offset | Visible focus |
| Control border | #647B74 | white | Required input boundary |
| Decorative line | #D8E0DA | surface | Separator only |

Gradient allowed: subtle ivory-to-mint at marketing hero (`#F7F7F2 → #E7F3ED`), dark footer CTA ink-to-deep teal (`#192D2B → #12564A`) with white text; no gradient-filled charts, status, text or operational buttons. Use matte surfaces, shadow only for elevated sheet/dialog and hero map. Three density levels: marketing spacious, workspace compact but comfortable, dense table data (14px) with 44px target controls. Use 1px borders, 8px controls, 12px panels, 20px hero; no nested card-in-card explosion. Colour-coded map states are separate visual channels: seat fill for occupancy, outer ring for accessibility, lock icon for exact lock, dash for blocked, movement arrow plus label for change. Do not combine meanings into a single colour. Selected candidate uses border+radio/label, not colour alone. Chart distinguish by label and point shape; no gradients, no trend lines between discrete alternatives. Use subtle divider instead of shadows across workspace.

## 5. Layout and responsiveness

Marketing max 1120 content, nav max 1280; workspace max 1440. Desktop 12-column grid, 24px gutter within sections, 32px page padding; tablet 24px, mobile 16px. Spacing scale 4/8/12/16/20/24/32/40/48/64/96px (128 marketing section optional). Marketing section vertical 96 desktop, 64 tablet, 48 mobile. Navbar 72 desktop/64 mobile; authenticated shell 64 + context strip auto wrap. Desktop ≥1280 repair panels 288 / fluid min 420 / 332, gap16; at 1024–1279 collapse left panel into sheet; tablet stack map and options, use full-width change step; mobile list-first and map optional. No fixed-height page trap. Sticky actions only if focus never obscured, safe-area inset and bottom scroll padding. Use 44px touch controls; small SVG marks are visual only, keyboard/list equivalents give full target. 390/768/1440 required checks, additionally 320 CSS px reflow and 200% zoom. Charts may scroll inside a labelled region only if essential; default compact list available. No horizontal body overflow.

## 6. Visual acceptance

A design is ready only if hierarchy is obvious without colour, primary actions align, no decorative/inert links, no clipped text or unusable keyboard flow, all statuses distinguish proof/timeout, and marketing facts do not imply an unbuilt or measured product. Review every screenshot at actual viewports during build. Static planning examples are not implementation evidence. See `plates/` for annotated representative layouts and `04_FRONTEND_CONTRACTS_AND_DESIGN_QA.md` for verification. Dark theme, elaborate logo animation, alternate themes and profile management deferred. Proposed richer typography/motion must fit the approved eight person-hour UI polish allowance; P0 core behaviour is not traded away.
