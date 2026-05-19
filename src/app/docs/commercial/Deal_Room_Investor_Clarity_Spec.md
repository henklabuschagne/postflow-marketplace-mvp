# PostFlow Deal Room & Investor Clarity Spec

## Purpose

This package clarifies the commercial layer of PostFlow without changing the project or deliverable engine.

The UI now explains how the app connects:

- project terms
- talent offers
- cash / points / hybrid compensation
- participation points
- funding and investor recoupment
- contracts and approvals
- distribution and revenue waterfall

## Non-negotiable implementation boundary

This package must not change:

- project store logic
- deliverable workflow logic
- approval state machines
- version control
- asset management
- schedule engine
- role routing
- tenant/project data mutations

All additions are UI/content/mock-data only.

## Files changed

- `src/app/lib/commercialClarityMockData.ts`
- `src/app/components/commercial/CommercialClarityCards.tsx`
- `src/app/pages/DealRoomPage.tsx`
- `src/app/pages/InvestorDashboardPage.tsx`

## Deal Room changes

The Deal Room now has a clearer purpose statement and a new Terms Map tab.

The Terms Map explains the Deal Room as six sections:

1. Project Terms
2. Talent Offers
3. Participation Points
4. Funding / Investment
5. Contracts & Approvals
6. Distribution / Revenue

The Deal Room also includes:

- investor-vs-talent participation explanation
- commercial readiness checklist
- compact revenue waterfall summary
- commercial risk notes

## Investor Dashboard changes

The Investor Dashboard now explains:

- what the dashboard is tracking
- how ROI relates to recoupment
- how investor return differs from talent participation
- forecast assumptions
- waterfall order
- risk notes

The dashboard remains mock/read-only and does not create a real financial engine.

## Terminology locked for this package

| Concept | UI term |
|---|---|
| Cash / points / hybrid work model | Compensation Model |
| Points linked to project earnings | Participation Points |
| Investor principal and upside logic | Investor Return |
| Ordered revenue distribution | Distribution Waterfall |
| Project commercial negotiation area | Deal Room |

## Validation checklist

After replacing the files:

1. Open `/app/deal-room` as Admin/Producer.
2. Confirm the new commercial purpose card appears.
3. Confirm Terms Map tab appears and loads.
4. Confirm Offer, Messages, Waterfall, Budget, Payouts, and Audit still exist.
5. Confirm the Waterfall tab still works and now has explanatory context.
6. Open `/app/investor-dashboard`.
7. Confirm the investment explainer card appears.
8. Confirm Portfolio Overview, Smart Royalties, and ROI Projections still work.
9. Confirm no project/deliverable pages changed behaviour.

## Rollback

Rollback by restoring the four changed files listed above. No data migrations or store changes are required.
