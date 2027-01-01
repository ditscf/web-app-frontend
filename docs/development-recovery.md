# Frontend — development recovery notes

Supplements [`docs/roadmap.md`](roadmap.md). Cross-repo context: [`../../docs/PROJECT_CONTEXT.md`](../../docs/PROJECT_CONTEXT.md) (workspace root, not in this Git repo).

Last updated: **23 Dec 2026**.

## Cursor chat references

| Transcript ID | Topics |
| --- | --- |
| `20ff79a6-1ec7-4d33-9b2e-ba57b0c43659` | Auth.js + API cookie, `/auth/me`, dashboard RBAC, applications/onboarding, profile & ministries consumption |
| `913cbfa5-3d46-48f1-9e3b-74a376855e85` | Sign-up flow, Tailwind v4; Base UI → shadcn/Radix; landing + dashboard UI revamp; assisted registration UI |
| `f0690b5e-2133-4ebf-919d-1adcb58ef8b8` | Radix vs Base UI; documenting UI stack; `custom-styling.md` |

Stored under Cursor’s local `agent-transcripts` for `Users-gilbertmunuo-Gilbert-apps-ditscf-ms-frontend`.

## Current snapshot (Dec 2026)

- **V1:** Dashboard, member access, events, offerings, year closure, graduation — **Done**.
- **Production:** Live on Vercel; API on VPS (`backend/docs/deploy/vps.md`).
- **Super admin:** `/admin` — catalog, members (incl. pending), offerings, open-year.
- **Event card images:** keyword/static (`lib/event-card-photo.ts`); uploads are V2.
- **Phase 2:** [`../../docs/V2_KICKOFF.md`](../../docs/V2_KICKOFF.md).

## Stack

Documented in [`docs/design/ui-components.md`](design/ui-components.md): shadcn (Radix), Tailwind v4, brand tokens in `app/globals.css` (see [`docs/design/custom-styling.md`](design/custom-styling.md)).

## Known limitations

- Auth.js session name/email may lag profile updates; screens use `/auth/me`.
- Landing ministries/events are marketing (`lib/site-content.ts`) — not the live catalog/API.