# MVP Participation Award Flow

## Goal

Connect the Participation Points tab into a believable mock-mode MVP flow without changing the project/deliverable engine.

The intended demo flow is:

1. Admin/Producer opens a project.
2. Admin/Producer opens the Participation Points tab.
3. Admin/Producer awards points from a pending or vesting participation milestone.
4. Award records persist in localStorage.
5. Talent users see their own awarded points in the Participation Points tab.
6. Admin/Producer sees the award in Activity and Approvals as bridge state.

## Persistence

The package uses one dedicated localStorage key:

`postflow:mvp:participation-awards:v1`

This keeps the flow persistent after refresh while avoiding changes to the seeded mock data or the existing project/deliverable engines.

## Files changed

- `src/app/lib/participationAwardStateService.ts`
- `src/app/components/participation/ProjectParticipationTab.tsx`
- `src/app/components/activity/ActivityFeedPage.tsx`
- `src/app/components/approvals/ApprovalsPage.tsx`

## What changed

### Participation Points tab

- Admin/Producer users can award points from pending or vesting milestones.
- Awarded milestones are marked as awarded in mock mode.
- Effective allocated/approved/remaining point totals include mock awards.
- Talent users see their own awarded records through the existing scoped view.

### Activity

- Participation awards appear in Activity as read-only mock bridge records.

### Approvals

- Participation awards appear in Approvals as a read-only bridge section.
- This is not a replacement for the approval engine.

## What was intentionally not changed

This package does not change:

- project store logic
- deliverable workflow logic
- version control
- approval engine
- schedule engine
- asset engine
- route policy files
- `roleRouting.ts`
- `projectHierarchyMockData.ts`
- `appStore.ts`

## Why this avoids previous merge issues

Previous issues happened because shared files like `roleRouting.ts` and `projectHierarchyMockData.ts` were overwritten by later packages.

This package avoids those files completely. It adds a dedicated bridge service and only touches the UI surfaces that need to display the bridge state.

## Test flow

1. Log in as Admin or Producer.
2. Open `/app/projects`.
3. Open `Night Runner` or `Summer Breeze`.
4. Open the `Participation Points` tab.
5. Click `Award points` on a pending or vesting milestone.
6. Confirm the cards update and the milestone shows `Awarded in mock mode`.
7. Open `/app/activity` and confirm the award activity appears.
8. Open `/app/approvals` and confirm the Participation award bridge appears.
9. Log in as the relevant talent user and confirm they can see their own awarded points.

## Rollback

Remove this package's changed files and clear localStorage key:

`postflow:mvp:participation-awards:v1`
