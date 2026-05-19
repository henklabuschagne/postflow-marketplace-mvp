# Import / Export Checklist

## Preserved existing exports

`clientReviewStateService.ts` keeps the previous bridge exports used by ClientReviewPortal, ApprovalsPage, ActivityFeedPage, and the QA reset panel:

- `getClientReviewRecords`
- `getLatestClientReviewRecord`
- `submitClientReviewDecision`
- `recordClientReviewComment`
- `recordClientReviewDownload`
- `getClientReviewApprovalItems`
- `getClientReviewActivityItems`
- `clearClientReviewBridgeState`

## New exports

- `ClientReviewCoreState`
- `getClientReviewCoreStateForDeliverable`
- `getClientReviewCoreStatesForProject`
- `getClientReviewCoreStateCount`

## Shared files intentionally not changed

- `src/app/lib/roleRouting.ts`
- `src/app/lib/projectHierarchyMockData.ts`
- `src/app/lib/appStore.ts`
- `src/app/components/layouts/ProjectLevelLayout.tsx`
- `src/app/components/participation/ProjectParticipationTab.tsx`
