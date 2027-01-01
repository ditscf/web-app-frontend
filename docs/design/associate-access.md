# Associate realm (V2-4)

Technical design for the alumni **Associates** area. Business rules: workspace `docs/V2_KICKOFF.md` §V2-4 and `backend/docs/design/associate-access.md`.

## Routes

| Path | Who |
| --- | --- |
| `/auth/signup/associate` | Public legacy associate registration |
| `/associates` | Public alumni page (leadership, sign-in, registration) |
| `/associates/onboarding` | Associate one-step onboarding (no residency for now) |
| `/associates/dashboard/*` | Signed-in Associates only |
| `/dashboard/*` | Active members only (Associates redirected) |

Post-auth redirect: `resolvePostAuthPath` in `lib/auth/access.ts`.

## API clients

| Client | Endpoints |
| --- | --- |
| `lib/api/applications.ts` | `registerAssociateApplication` |
| `lib/api/onboarding.ts` | `completeAssociateOnboarding` |
| `lib/api/associates.ts` | directory, applications queue, appoint, lookup, leadership |

## Visibility (`lib/auth/access.ts`)

Mirrors backend `associate.*` and shared `event.join` (Associates limited to mission/outreach names on the API).

| Helper | Use |
| --- | --- |
| `canReviewAssociateApplications` | Applications queue (`realm="associate"`) |
| `canViewAssociateDirectory` | Associates directory page |
| `canAppointAssociateOfficers` | Leadership appoint page |
| `canJoinEvents` | Active + Associate (event list still filtered server-side for Associates) |

## UI

- **Sidebar:** `components/associates/associate-sidebar.tsx`
- **Appoint officers:** `components/associates/associate-officers-overview.tsx` + `appoint-associate-officer-dialog.tsx` (Fellowship ID lookup via `GET /v1/associates/lookup/:id`)
- **Public site:** [`/associates`](/associates) — static executive line-up in `lib/site-content.ts` (`associatePublicLeaders`); `associate-leadership.tsx` (no public API). Dashboard governance still uses `GET /v1/associates/leadership`.

### Public portraits (`public/associates/`)

Naming: `A` + office code (`AC`, `AVC`, `AGS`, `AVGS`, `AT`, `AVT`). Use `.webp` at ~4:5 (same as `public/images/leadership/`), import in `lib/site-content.ts` → `associatePublicLeaders`. Offices without a file show initials on `/associates`.

## Events

Associates reuse `EventsOverview` / `EventDetail` with `eventsBasePath="/associates/dashboard/events"`. Only mission/outreach events are returned by the API.