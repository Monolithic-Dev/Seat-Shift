# Stage 10 static design validation

8 December 2026. Planning artifact checks only. No browser, application, accessibility conformance, AWS or solver runtime test.

- All 24 approved requirement IDs and 24 test IDs appear in screen mapping, including deferred R23/T23.
- All 14 OpenAPI operation IDs represented (health is operator-only, not a user control).
- Design tokens parse as JSON; existing baseline palette preserved.
- 10 static PNG plates generated. They use local fallback fonts, synthetic example values and no product data.
- Source references reviewed at public documentation/listing level. No component licences assumed from galleries.

## Calculated token contrast

Relative luminance per WCAG formula; actual composited UI must still be checked.

| Foreground | Background | Ratio | Target | Result |
|---|---|---:|---:|---|
| text #192D2B | surface #FFFFFF | 14.47:1 | 4.5:1 | Pass |
| text #192D2B | background #F7F7F2 | 13.46:1 | 4.5:1 | Pass |
| muted #536461 | surface #FFFFFF | 6.24:1 | 4.5:1 | Pass |
| muted #536461 | background #F7F7F2 | 5.81:1 | 4.5:1 | Pass |
| onAccent #FFFFFF | accent #176B5B | 6.38:1 | 4.5:1 | Pass |
| onAccent #FFFFFF | accentHover #12564A | 8.55:1 | 4.5:1 | Pass |
| success #176B5B | successSurface #E7F3ED | 5.60:1 | 4.5:1 | Pass |
| warning #805414 | warningSurface #FFF2D8 | 5.93:1 | 4.5:1 | Pass |
| danger #A33434 | dangerSurface #FDE8E7 | 5.77:1 | 4.5:1 | Pass |
| focus #155D9B | surface #FFFFFF | 6.84:1 | 3:1 | Pass |
| focus #155D9B | background #F7F7F2 | 6.36:1 | 3:1 | Pass |
| controlBorder #647B74 | surface #FFFFFF | 4.54:1 | 3:1 | Pass |
| onAccent #FFFFFF | occupied #43698B | 5.78:1 | 4.5:1 | Pass |
| onAccent #FFFFFF | moved #805414 | 6.57:1 | 4.5:1 | Pass |
| chart #176B5B | surface #FFFFFF | 6.38:1 | 3:1 | Pass |
| chart #43698B | surface #FFFFFF | 5.78:1 | 3:1 | Pass |
| chart #76568D | surface #FFFFFF | 6.02:1 | 3:1 | Pass |
| chart #805414 | surface #FFFFFF | 6.57:1 | 3:1 | Pass |

## Outstanding

Stage 11 reconcile restore P1, proposed callback URL, revised tokens and design QA. Current account has no profile/settings route. Actual visual fidelity, font licensing at pinned release, axe/manual keyboard, motion, responsive behaviour, runtime performance, service availability and data contract conformance remain untested. Static concepts are not app screenshots.
