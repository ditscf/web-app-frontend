# Fellowship cashbook (dashboard)

Officers with `fellowshipCashbook.view` see `/dashboard/cashbook`.

## Balance

Combined balance = opening balance + offerings total (general + secret from `/dashboard/offerings`) + ledger other income − ledger expenses.

## Mutations

- **Opening balance** and **ledger entries**: Treasurer while the year is OPEN (`fellowshipCashbook.manage`).
- **CLOSED year**: Chairman uses the same flows via `fellowshipYear.correctClosed` (mirrors offerings).

## UI

- Summary card with link to Offerings for daily offering entry.
- Paginated ledger list with income/expense filter.
- Category pickers use English group + label; expense categories are grouped (fasting, seminar, etc.).
- **Export Excel** downloads the fellowship financial statement (credit/debit summary + register) for annual reporting.

API: `backend/docs/design/fellowship-cashbook.md`.