# SeatShift — Stage 10 product experience package

**Status:** proposed visual design and UX contracts, awaiting approval. No application implementation. Approved scope and contracts preserved in `reference/`. Authorised build begins 17 December 2026 at 08:00 IST. Do not treat static plates or this package as a prebuilt application.

## Read in order

1. [Creative direction and design system](01_CREATIVE_DIRECTION_AND_DESIGN_SYSTEM.md) — brand, references, typography, palette, layout and acceptance.
2. [Screen and journey specification](02_SCREEN_AND_JOURNEY_SPECIFICATION.md) — public and protected journeys, actual API actions, all critical states.
3. [Component, motion and accessibility](03_COMPONENT_MOTION_ACCESSIBILITY.md) — component catalogue, animation timing, keyboard and state contracts.
4. [Frontend contracts and QA](04_FRONTEND_CONTRACTS_AND_DESIGN_QA.md) — integration, lifecycle, contract gaps, testing and delivery constraints.
5. [Design tokens](design/design_tokens.json) and [screen traceability](matrices/screen_traceability.csv) — machine-readable handoff.
6. [Validation report](VALIDATION_REPORT.md) — static checks and limitations.

## Representative static visual design plates

These are original raster layout concepts, not screenshots, not an interactive prototype and not actual measured results. The landing and workspace illustrate the approved six-seat example. The other event list/history records are illustrative. Local fallback fonts used for rendering; intended fonts and measurements specified in the design system. All controls are annotated by the screen specs; no executable UI is included.

| Plate | Intent |
|---|---|
| [Landing](plates/01_landing.png) | Product story, hero, first CTA |
| [Sign-in](plates/02_signin.png) | Controlled Cognito access entry |
| [Events](plates/03_events.png) | Dashboard and onboarding |
| [Draft editor](plates/04_editor.png) | Rules, validation and baseline publication |
| [Repair comparison](plates/05_workspace.png) | Signature workspace, verified options and exact moves |
| [Mobile](plates/06_mobile.png) | List-first repair comparison at 390px |
| [Conflict](plates/07_conflict.png) | Proven contradiction and human review |
| [History](plates/08_history.png) | Immutable revision and private export |
| [Import](plates/09_import.png) | Typed CSV local preview |
| [Commit review](plates/10_commit_review.png) | Explicit approval and revision boundary |

Reference copies include all six approved general docs, associated schemas, API, requirements/test matrices, manifests and Stage 07/08 reference docs. The new design tokens extend Stage 09 tokens rather than silently modifying the approved package. Resolve proposed changes in Stage 11; R23 historical restore lacks an API and is deferred pending reconciliation. Account profile editing/settings are enterprise roadmap, not P0. No new routes are assumed except frontend navigation conventions. Actual visual QA and functional browser tests must happen only after the build starts. No phase-wise implementation documents have been created.
