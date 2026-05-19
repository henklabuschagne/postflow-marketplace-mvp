# Participation Points Project Tab Spec

## Purpose

Add a dedicated, read-only **Participation Points** tab inside the existing project-level workspace so the product model is clear without changing the working project or deliverable engines.

The tab explains:

- project compensation model
- participation pool size
- allocated, approved, pending, and remaining points
- contributor participation records
- milestone sources for point awards
- payout trigger and distribution rules

## Hard guardrail

This package does **not** change:

- project store logic
- deliverable workflow logic
- version control
- approval engine
- schedule engine
- asset engine
- routing guards
- app store mutation logic
- existing project/deliverable data models

The implementation is a read-only UI layer backed by mock data keyed by existing `projectId` values.

## Changed files

```txt
src/app/lib/participationMockData.ts
src/app/components/participation/ProjectParticipationTab.tsx
src/app/components/layouts/ProjectLevelLayout.tsx
src/app/components/deliverables/DeliverablesListView.tsx
```

## Implementation details

### 1. Mock read model

`participationMockData.ts` now includes project-level mock records for:

- `ParticipationPointAllocation`
- `ParticipationMilestoneAward`

The data is keyed by:

```txt
project-1
project-2
project-3
```

It also includes helper functions:

```ts
getParticipationAllocationsForProject(projectId)
getParticipationMilestonesForProject(projectId)
getParticipationAllocationsForUser(projectId, userId)
```

### 2. New tab component

`ProjectParticipationTab.tsx` renders:

- commercial model summary
- total/allocated/approved/remaining point cards
- user-scoped participation summary for normal users
- full participation register for Admin/Producer/project-owner roles
- milestone cards showing where points originate
- clear disclaimer that this is a mock/read-only commercial view

### 3. Existing project layout integration

`ProjectLevelLayout.tsx` adds a new tab:

```txt
Participation Points
```

The tab is part of the project-level workspace, not the deliverable detail engine.

### 4. Existing list view integration

`DeliverablesListView.tsx` passes the new tab content into `ProjectLevelLayout`.

## Role behaviour

### Admin / Producer

Can see the full production participation register.

### Talent / Viewer / Client-like scoped users

Can see a scoped participation view for their own user records only.

If they do not have any visible records, they see a clear empty state explaining that points appear when the project owner assigns or approves participation.

## Notes

This is intentionally not a legal/payment/accounting implementation. Future production work should connect this read model to formal contracts, milestone approvals, revenue receipts, and payout records.
