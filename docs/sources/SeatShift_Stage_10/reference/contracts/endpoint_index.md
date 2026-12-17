| Method | Path | Operation | Request | Response |
|---|---|---|---|---|
| GET | /health | health | — | Health |
| GET | /events | listEvents | — | EventPage |
| POST | /events | createEvent | CreateEvent | EventDetail |
| GET | /events/{eventId} | getEvent | — | EventDetail |
| PUT | /events/{eventId}/draft | updateDraft | UpdateDraft | EventDetail |
| POST | /events/{eventId}/publish | publish | Publish | EventDetail |
| POST | /events/{eventId}/solve | solve | SolveRequest | SolveResult |
| GET | /events/{eventId}/solves/{solveId} | getSolve | — | SolveResult |
| POST | /events/{eventId}/commit | commit | CommitRequest | CommitResult |
| GET | /events/{eventId}/revisions | listRevisions | — | RevisionPage |
| GET | /events/{eventId}/revisions/{revision} | getRevision | — | RevisionDetail |
| GET | /events/{eventId}/revisions/{revision}/export | exportRevision | — | ExportResult |
| POST | /events/{eventId}/draft-rules | draftRules | DraftRulesRequest | DraftRulesResult |
| DELETE | /events/{eventId} | deleteEvent | — | DeleteResult |
