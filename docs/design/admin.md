# Super admin UI

`/admin/signin` and `/admin` are outside the member dashboard. They use the operator cookie, not Auth.js. Operator sign-in mirrors the member two-step code flow: email, then a centered 6-box OTP with resend and change-email actions.

The console uses the same sidebar shell as the member dashboard.

| Path | Content |
| --- | --- |
| `/admin` | Holiday status, selected year, and that year’s officers |
| `/admin/members` | Officer-style directory (search, class chart, pagination) plus read-only pending registrations |
| `/admin/offerings` | Read-only daily offerings for the selected year |
| `/admin/open-year` | Open a later year during the holiday |
| `/admin/catalog` | Manage ministries, talents, and fellowship events (replaces CLI seeding for catalogs); upload or remove ministry/event **cover images** (JPEG/PNG/WebP, max 5 MB) shown on member dashboards with static fallback when empty |

The header year dropdown switches overview officers and offerings. The member directory is the current roster, not a historical snapshot.

The operator can view these records. Recording offerings, editing members, and other office work stay on `/dashboard`.
