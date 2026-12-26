# Frontend Fellowship Offerings

Consumes backend roadmap step 11b. Business rules: backend `docs/design/fellowship-offerings.md`.

## Routes

| Path | Who | Content |
| --- | --- | --- |
| `/dashboard/offerings` | Five top officers (`canViewOfferings`) | Daily anonymous totals; Treasurer (OPEN) or Chairman (CLOSED) may upsert/remove |

Nav: Offerings item in `components/dashboard/sidebar.tsx`, visible when `canViewOfferings`.

## API helpers

`lib/api/offerings.ts` — list, upsert, remove.

## Visibility rules

In `lib/auth/access.ts`:

| Rule | Mirrors |
| --- | --- |
| `canViewOfferings` | `offering.view` (Chairman, VC, GS, VGS, Treasurer; year OPEN or CLOSED) |
| `canManageOfferings` | `offering.manage` (Treasurer, year OPEN) |
| Mutate while CLOSED | Chairman (`fellowshipYear.correctClosed` / same as correcting closed-year records) |

## UI behaviour

- Line chart (`components/offerings/offerings-daily-chart.tsx`) of daily amounts (oldest to newest in the chosen window), via `GET /v1/offerings/series`. Time frame filter: weekly, monthly, 3 months, 6 months, or 1 year (rolling, UTC, ending today).
- List offerings for the operative year, newest date first, with a year-wide total and paginated daily rows.
- **Add offering** (page header, when the actor may mutate) opens a modal: date (`YYYY-MM-DD`) + general and secret amounts (whole TZS, each ≥ 0, combined ≥ 1). **Edit** uses the same modal. Upsert replaces that day’s row.
- Remove a mistaken day when the actor may mutate.
- ARCHIVED / no operative year: no access (nav hidden).

## Files

| File | Role |
| --- | --- |
| `lib/api/offerings.ts` | API client |
| `lib/auth/access.ts` | Visibility rules |
| `components/offerings/offerings-page.tsx` | List and form |
| `app/dashboard/offerings/page.tsx` | Page |
