# Frontend Event Management

Consumes backend roadmap steps 10, 10b (attendance), and 13 (participant self-join). Event contributions UI is **V2** (backend step 11 APIs remain; see `docs/design/event-contributions.md`). Fellowship offerings (11b) and event reports stay out of this phase.

## Routes

| Path | Who | Content |
| --- | --- | --- |
| `/dashboard/events` | Any onboarded member (`canViewEvents`) | Operative-year event list; create for Chairman while OPEN |
| `/dashboard/events/[eventId]` | Same; `403` / missing event → no-access | Committee, updates, participants, details, close, archive |

Nav: Events item in `components/dashboard/sidebar.tsx`, visible when `canViewEvents`.

## API helpers

`lib/api/events.ts` — Zod-parsed clients for list, create, committee, participants (list, join, withdraw, committee add/remove), updates, close, archive. Contribution helpers are kept for a future V2 UI.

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

- **Create:** Chairman enters name and optional venue. Event starts ACTIVE.
- **Committee:** Active-member lookup (`GET /v1/members/lookup/:fellowshipId`), then confirm. Associates are refused by that lookup. After appoint, `refresh()` so `/auth/me` event roles update. Appoint also creates a `COMMITTEE` participant.
- **Participants:** Paginated roster (`EventParticipantsTable`): search, filter by participation (Joined / Committee), sort, pagination, clear filters. Any onboarded member may read the list. Members see **Join** / **Withdraw** when eligible (own status via Fellowship ID lookup on the list API). Event Chairman (ACTIVE) or Vice Chairman (CLOSED) add/remove **committee** participants via Fellowship ID lookup — always `COMMITTEE`.
- **Updates:** Committee posts (title + message) on the event for participants. Event Chairman, Secretary, or Treasurer while ACTIVE; Vice Chairman while CLOSED. Any onboarded member may read.
- **ACTIVE:** Event Chairman may edit name/venue, add/remove committee participants, and close.
- **CLOSED:** Vice Chairman may correct name/venue/committee participants, updates, and archive.
- **ARCHIVED:** Read-only.

## Files

| File | Role |
| --- | --- |
| `lib/api/events.ts` | API client |
| `components/events/events-overview.tsx` | List and create |
| `components/events/create-event-dialog.tsx` | Create form |
| `components/events/event-detail.tsx` | Detail, participants, lifecycle |
| `components/events/event-updates.tsx` | Participant updates feed |
| `components/events/appoint-committee-dialog.tsx` | Committee appoint/replace |
| `app/dashboard/events/` | Pages |
