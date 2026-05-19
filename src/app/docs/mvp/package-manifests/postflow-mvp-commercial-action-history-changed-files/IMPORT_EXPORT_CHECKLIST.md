# Import / Export Checklist

## New exports

`src/app/lib/commercialActionHistoryService.ts` exports:

- `getDealRoomOffers`
- `saveDealRoomOffer`
- `getDealRoomStatements`
- `recordDealRoomStatement`
- `getInvestorCommitments`
- `saveInvestorCommitment`
- `getPortfolioReports`
- `recordPortfolioReport`
- `getDistributionRuns`
- `recordDistributionRun`
- `formatCommercialHistoryDate`

## Files importing the new service

- `src/app/pages/DealRoomPage.tsx`
- `src/app/pages/InvestorDashboardPage.tsx`

## Shared files intentionally not touched

- `src/app/lib/roleRouting.ts`
- `src/app/lib/projectHierarchyMockData.ts`
- `src/app/lib/appStore.ts`
- `src/app/components/layouts/ProjectLevelLayout.tsx`
- `src/app/components/participation/ProjectParticipationTab.tsx`
