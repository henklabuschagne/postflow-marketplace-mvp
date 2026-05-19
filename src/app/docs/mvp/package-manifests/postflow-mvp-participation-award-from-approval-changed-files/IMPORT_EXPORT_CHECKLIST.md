# Import / Export Checklist

## Files changed

- `src/app/lib/participationAwardStateService.ts`
- `src/app/components/approvals/ApprovalsPage.tsx`

## New exports added

- `hasParticipationAwardForApproval`
- `getEligibleParticipationMilestoneForApproval`
- `getParticipationAwardPreviewForApproval`
- `awardParticipationFromApprovedApproval`

## Preserved exports

- `getParticipationAwards`
- `getParticipationAwardsForProject`
- `hasParticipationAwardForMilestone`
- `canAwardParticipationMilestone`
- `awardParticipationMilestone`
- `getEffectiveParticipationAllocations`
- `getEffectiveParticipationMilestones`
- `getParticipationAwardSummary`
- `getParticipationAwardApprovalItems`
- `getParticipationAwardActivityItems`
- `clearParticipationAwardsForProject`

## Shared files intentionally not changed

- `src/app/lib/roleRouting.ts`
- `src/app/lib/projectHierarchyMockData.ts`
- `src/app/lib/appStore.ts`
- `src/app/components/layouts/ProjectLevelLayout.tsx`
- `src/app/components/participation/ProjectParticipationTab.tsx`
