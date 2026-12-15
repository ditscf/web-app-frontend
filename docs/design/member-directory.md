# Frontend: Member directory

Consumes backend step 10c. Design authority: backend `docs/design/member-directory.md`. Access: `lib/auth/access.ts`. Charts: shadcn Chart + Recharts (`docs/design/ui-components.md`).

## Visibility

`canViewMemberDirectory(actor)` mirrors `member.viewDirectory`: onboarded, operative year present, and office is Chairman, Vice Chairman, General Secretary, or Vice General Secretary. Ministry Leaders do not see the nav item.

## UI

| Piece | Where |
| --- | --- |
| Route | `/dashboard/members` |
| Nav | “Members” in the dashboard sidebar when `canViewMemberDirectory` |
| Feature | `components/members/member-directory.tsx` |
| API | `lib/api/members.ts` — `listMembers`, `getMemberSummary` |

Layout: multi-line chart by intake year and class (`components/members/member-directory-class-chart.tsx`) from `/members/summary` (`byYearAndClass`), then a TanStack Table + shadcn UI data table for name, Fellowship ID, class, and intake year (`yearOfStudy`) from `/members/list` with server pagination and sort. Search and study-class filter sit in the table toolbar (right). Filters apply to both summary and list; changing filters resets to page 1. Direct visits without access show the no-access state.

## Charts

Use the shadcn `Chart` wrapper and Recharts `BarChart`. The class chart groups by intake year and study class. Do not invent table columns for chart dimensions.
