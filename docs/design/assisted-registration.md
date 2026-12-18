# Frontend: GS-assisted registration

Business rules: `docs/analysis/requirements-analysis.md`. API: backend `docs/design/assisted-registration.md`.

## UI

| Piece | Where |
| --- | --- |
| Entry | “Register a member” on `/dashboard/applications` when `canRegisterAssisted` |
| Form | `components/applications/assisted-registration-form.tsx` |

GS-only (`canRegisterAssisted`), year OPEN.

## Behaviour

- Successful submit → toast with Fellowship ID; activation email sent. **No** pending queue row.
- Self-service sign-ups still show on the same page for GS/VGS to approve once (`canReviewApplications`).

## API

- `POST /v1/applications/assisted` → `status: APPROVED`, `fellowshipId`
- `GET /v1/applications/list` → self-service `PENDING` only
- `POST /v1/applications/:id/approval` → single-step approve for self-service rows

Home “Needs your attention” counts pending self-registrations only (`interfaces/interface.ts` `ApprovalCounts.pending`).