# MVP Commercial Action History

## Purpose

This batch turns the previously visible-but-light commercial actions into mock-mode history flows.

The goal is not to add a finance/payment/accounting engine. The goal is that when a user creates a mock offer, statement, report, investment draft, or distribution run, the action appears back in the UI after refresh.

## Persistence model

This uses browser `localStorage` through `src/app/lib/commercialActionHistoryService.ts`.

Keys used:

- `postflow:mvp:deal-room-offers:v1`
- `postflow:mvp:deal-room-statements:v1`
- `postflow:mvp:investor-commitments:v1`
- `postflow:mvp:portfolio-reports:v1`
- `postflow:mvp:distribution-runs:v1`

## UI changes

### Deal Room

- `Issue New Offer` now creates a visible offer history record.
- Active Deals sidebar shows the latest mock offers.
- Offer tab shows a `Mock Offer History` panel.
- `Statement History` now shows generated/exported statement records.

### Investor Dashboard

- `Portfolio Report` creates a visible report history record.
- `New Investment` creates a visible funding draft record.
- `Distribute Now` creates a visible queued distribution record.
- Overview tab shows generated reports and investment draft history.
- Smart Royalties tab shows queued distribution runs.

## Scope boundaries

This package does not touch:

- project/deliverable engines
- role routing policy
- project hierarchy mock data
- appStore mutation model
- client review bridge
- participation award bridge

## QA

1. Open `/app/deal-room`.
2. Click `Issue New Offer` and create a mock offer.
3. Confirm it appears in `Mock Offer History` and in the Active Deals sidebar.
4. Open `Statement History`, export a seeded statement, close/reopen the dialog, and confirm it remains.
5. Open `/app/investor-dashboard`.
6. Generate a Portfolio Report and confirm it appears in Generated Portfolio Reports.
7. Create New Investment and confirm it appears in Investment Draft History.
8. Open Smart Royalties, click Distribute Now, and confirm it appears in Queued Distribution Runs.
9. Refresh the browser and verify the histories persist.
