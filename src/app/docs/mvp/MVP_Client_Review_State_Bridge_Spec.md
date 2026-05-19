# MVP Client Review State Bridge

## Purpose

Connect the isolated Client Review Portal to the internal producer/admin review surfaces in mock mode.

The goal is an end-to-end MVP demo flow:

1. Client opens `/app/review`.
2. Client approves, requests changes, adds comments, or downloads the review copy.
3. The action is persisted in browser `localStorage`.
4. Producer/Admin can see the result in Approvals and Activity.
5. The project/deliverable engine remains untouched.

## Persistence model

This package uses a dedicated mock bridge store:

`postflow:mvp:client-review-decisions:v1`

This keeps client review state separate from:

- project store
- deliverable store
- approval engine
- activity engine
- version control
- schedule engine
- asset engine

The bridge can later be replaced by real API calls without changing the project/deliverable workflow model.

## Files changed

- `src/app/lib/clientReviewStateService.ts`
- `src/app/lib/clientReviewMockData.ts`
- `src/app/pages/ClientReviewPage.tsx`
- `src/app/components/client/ClientReviewPortal.tsx`
- `src/app/components/approvals/ApprovalsPage.tsx`
- `src/app/components/activity/ActivityFeedPage.tsx`

## Important guardrails

This package intentionally does not modify:

- `src/app/lib/roleRouting.ts`
- `src/app/lib/projectHierarchyMockData.ts`
- `src/app/lib/appStore.ts`
- project/deliverable routing
- project/deliverable workflow logic
- participation point logic
- marketplace staffing bridge

## Behaviour

### Client Review Portal

The portal now writes review actions to the bridge service:

- approve version
- request changes
- add client review comment
- download review copy

It also restores the submitted review decision after refresh.

### Approvals

Approvals now shows a separate **Client review bridge** section for project-scoped client review outcomes.

This does not inject fake approvals into the core approval engine. It is a read-only bridge panel.

### Activity

Activity now merges client review bridge activity with store-backed activity:

- client approved version
- client requested changes
- client added review comment

Activity remains role/project scoped through existing `hasProjectAccess(projectId)` checks.

## Test flow

1. Log in as `client@studio.com`.
2. Open `/app/review`.
3. Add a comment.
4. Request changes or approve.
5. Log in as Admin or Producer.
6. Open `/app/approvals`.
7. Confirm the Client Review Bridge section shows the client decision/comment count.
8. Open `/app/activity`.
9. Confirm the client review action appears in the activity feed.
10. Navigate to the linked deliverable from the bridge card.

## Rollback

Remove these replacement files and clear:

`localStorage.removeItem('postflow:mvp:client-review-decisions:v1')`
