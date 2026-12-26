# Frontend Event Management

Consumes backend roadmap steps 10, 10b (attendance), and 13 (participant self-join). Event contributions UI is **V2** (backend step 11 APIs remain; see `docs/design/event-contributions.md`). Fellowship offerings (11b) and event reports stay out of this phase.

## Routes

| Path | Who | Content |
| --- | --- | --- |
| `/dashboard/events` | Any onboarded member (`canViewEvents`) | Operative-year event list; create for Chairman while OPEN |
| `/dashboard/events/mine` | Same | Events the member joined, including past years |
| `/dashboard/history` | Same | Fellowship years, including archived |
| `/dashboard/history/[yearId]` | Same | Events for one year, read-only when archived |
| `/dashboard/events/[eventId]` | Same; `403` / missing event → no-access | Committee, updates, participants, details, close, archive. Loads `GET /v1/events/:eventId` so past-year events open |

Nav: Events item in `components/dashboard/sidebar.tsx`, visible when `canViewEvents`.

## API helpers

`lib/api/events.ts` — Zod-parsed clients for list, my events, year history, one event, create, committee, participants (merged roster with guests, join, withdraw, member add/remove), guests (add/remove), updates, close, archive. Contribution helpers are kept for a future V2 UI.

## Visibility rules

In `lib/auth/access.ts`:

| Rule | Mirrors |
| --- | --- |
| `canViewEvents` | List: any onboarded member |
| `canCreateEvents` / `canAppointEventCommittee` | `event.create` / `event.appointCommittee` |
| `canOperateEvent(actor, eventId)` | `event.manageOperations` (Event Chairman of that event, year OPEN) |
| `canJoinEvent` | Event ACTIVE, year OPEN, onboarded (not already current participant) |
| `canWithdrawFromEvent` | Current `SELF` participant on that event |
| `canCloseEvent` | `event.close` |
| `canManageEventUpdates(actor, eventId)` | `event.manageUpdates` (Event Chairman, Secretary, or Treasurer, year OPEN) |
| `canViewEventFinances(actor, eventId)` | `event.viewFinances` (Event Chairman, Treasurer, or Secretary) |
| `canManageEventFinances(actor, eventId)` | `event.manageFinances` (Event Treasurer, year OPEN) |
| `canCorrectOrArchiveEvent` | `event.correctClosed` / `event.archive` (Vice Chairman) |

## UI behaviour

- **Event card photos:** When the API returns `coverStorageKey`, cards load the cover via credentialed fetch (`components/media/authenticated-cover-image.tsx`). Otherwise `getEventCardPhotoUrl` (`lib/event-card-photo.ts`) applies keyword/static fallbacks. Operators upload covers in `/admin/catalog` (`backend/docs/design/media-assets.md`).
- **Create:** Chairman enters name and optional venue. Event starts ACTIVE.
- **Committee:** Active-member lookup (`GET /v1/members/lookup/:fellowshipId`), then confirm. Associates are refused by that lookup. After appoint, `refresh()` so `/auth/me` event roles update. Appoint also creates a `COMMITTEE` participant.
- **Participants:** Members without leadership or event-committee roles see **Join** / **Withdraw** only (`GET …/participants/me`). The paginated roster (`EventParticipantsTable`) is for fellowship Chairman or Vice Chairman and that event’s committee (`canViewEventParticipantRoster`); one table lists **members** (Fellowship ID, ACTIVE/ASSOCIATE) and **guests** (name + phone, no account). Filters: type, participation (members), search. Event Chairman (ACTIVE) or Vice Chairman (CLOSED) may **add member** by Fellowship ID, **add guest** (outreach visitors / alumni not in the DB), and remove either from the roster.
- **Updates:** Committee posts (title + message) on the event for participants. Event Chairman, Secretary, or Treasurer while ACTIVE; Vice Chairman while CLOSED. Any onboarded member may read.
- **ACTIVE:** Event Chairman may edit name/venue (header **Edit** dialog), manage roster (members + guests), and close.
- **CLOSED:** Vice Chairman may correct name/venue (same dialog), roster, updates, and archive.
- **ARCHIVED:** Read-only event page (roster, updates) for leadership and committee; nobody may change data.
- **ARCHIVED:** Read-only.

## Files

| File | Role |
| --- | --- |
| `lib/api/events.ts` | API client |
| `components/events/events-overview.tsx` | List and create |
| `components/events/create-event-dialog.tsx` | Create form |
| `components/events/edit-event-dialog.tsx` | Edit name and venue |
| `components/events/event-detail.tsx` | Detail, participants, lifecycle |
| `components/events/event-updates.tsx` | Participant updates feed |
| `components/events/appoint-committee-dialog.tsx` | Committee appoint/replace |
| `app/dashboard/events/` | Pages |
