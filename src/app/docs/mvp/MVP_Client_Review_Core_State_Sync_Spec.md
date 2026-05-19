# MVP Client Review Core State Sync

## Purpose

This batch connects the existing Client Review Portal bridge more visibly back into the internal production workspace.

The previous bridge already persisted client approvals, change requests, comments, and downloads into mock localStorage and displayed them in Approvals and Activity. This batch adds a lightweight core-state read layer so the deliverable workspace header reflects the latest client review state.

## Scope

Implemented:

- Latest client review state can be resolved by deliverable ID.
- Deliverable workspace header shows a client-review badge when the client has approved, requested changes, commented, or downloaded.
- Deliverable workspace header shows a client review sync card with comment/download counts and latest update date.
- Approvals copy now describes the bridge as a core sync rather than only a detached review bridge.

## Mock persistence

No new storage key is added.

This batch derives core state from the existing key:

- `postflow:mvp:client-review-decisions:v1`

## Important non-goals

This batch does not mutate or rewrite:

- project engine
- deliverable engine
- version control engine
- approval engine
- schedule engine
- asset engine
- app store mutation logic
- route policy
- project hierarchy mock data

The sync is deliberately read-only. It reflects the latest review state in the UI without changing seeded version status or workflow transitions.

## Why read-only for MVP

For mock MVP, the important demo flow is:

Client decision -> internal producer/admin visibility -> deliverable context reflects that decision.

A later real implementation can decide whether a client approval automatically transitions a version, creates a formal approval response, or requires producer acceptance first.

## Files changed

- `src/app/lib/clientReviewStateService.ts`
- `src/app/components/layouts/ProjectDetailLayout.tsx`
- `src/app/components/approvals/ApprovalsPage.tsx`
