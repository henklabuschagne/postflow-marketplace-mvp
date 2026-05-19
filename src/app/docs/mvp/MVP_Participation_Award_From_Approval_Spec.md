# MVP Participation Award From Approval

## Purpose

Connect approval completion to the existing mock Participation Points bridge without changing the approval engine, project engine, deliverable workflow engine, schedule engine, or participation visibility policy.

## Flow

```text
Admin/Producer approves an approval item
→ Approvals UI checks whether that approval will fully resolve the approval chain
→ If fully approved, the participation bridge looks for a matching pending/vesting milestone
→ Matching points are awarded into localStorage
→ Participation Points tab, Activity, and Approvals bridge sections show the award
```

## Persistence

Uses the existing key:

```text
postflow:mvp:participation-awards:v1
```

No new storage key was added.

## Matching rules

The bridge attempts to match the approved item to a participation milestone using:

- project ID
- deliverable ID, including legacy `del-1` → `deliverable-1` normalisation
- workflow/notes/version context
- milestone title/stage/owner context

Only milestones with these statuses can be awarded:

```text
pending
vesting
```

Already awarded milestones are ignored.

## Scope

Changed files:

```text
src/app/lib/participationAwardStateService.ts
src/app/components/approvals/ApprovalsPage.tsx
```

## Explicit non-goals

This does not change:

- route policy
- roleRouting exports
- project hierarchy mock data
- appStore approval mechanics
- deliverable workflows
- schedule engine
- asset engine
- real payout/finance logic

## Notes

This is intentionally a mock MVP bridge. It gives the demo a believable end-to-end path from approval to participation award while keeping the core engines stable.
