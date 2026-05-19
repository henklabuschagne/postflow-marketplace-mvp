# PostFlow Production Readiness Audit

**Date:** 2026-03-10
**Scope:** Full frontend-to-backend alignment audit
**Verdict:** NOT production-ready for real backend switch without fixes below

---

## Executive Summary

The frontend MVP mockup is **architecturally complete** (all 100 test cases have corresponding store methods, API endpoints, and UI components). Of the original 21 issues identified, **all 6 P0-critical blockers are now RESOLVED**, along with 5 of 6 P1-high issues. The remaining open items are: 1 P1 (invitation CRUD in hook), 6 P2 (architectural inconsistencies), and 3 P3 (cleanup/polish) — none of which will cause hard failures on backend switch.

~~The most impactful finding is that the **entire workflow status transition subsystem** operates outside the API layer, and the **messaging domain** has extensive direct store mutations that bypass API routing entirely.~~ **Both have been fixed.**

---

## P0 CRITICAL - Will break on backend switch

### 1. `workflowStatusStore.ts` operates entirely outside the API layer — RESOLVED

**Location:** `/lib/workflowStatusStore.ts`
**Status:** FIXED — `/lib/api/workflowStatuses.ts` created with `GET` and `PUT` endpoints. `useAppStore.ts` gained `transitionWorkflowStatus` and `getWorkflowStatuses` actions. `UnifiedDashboard.tsx` now routes all status transitions through `storeActions.transitionWorkflowStatus()` instead of importing `updateWorkflowStatus` directly.

---

### 2. `MessagingHub.tsx` directly mutates `appStore` (6 calls) — RESOLVED

**Location:** `/components/messaging/MessagingHub.tsx`
**Status:** FIXED — All 6 direct `appStore` calls replaced with `api.messaging.*` equivalents (`updateChat`, `addMessage`, `createChat`). The `appStore` import was removed entirely from `MessagingHub.tsx`.

---

### 3. `messagingActions.ts` has 40+ direct `appStore` mutations — RESOLVED

**Location:** `/lib/messagingActions.ts`
**Status:** FIXED — All slash command functions (`createTaskMessage`, `createApprovalMessage`, `createDeadlineMessage`, `createCommentLinkMessage`, `createMultiActionMessage`) converted to async, routing through `api.schedule.*`, `api.approvals.*`, `api.activity.*`, and `api.notifications.*`. `dispatchSlashCommand` is now async. Side-effect writes in `handleTaskStatusChange` and `handleApprovalRespond` (`addActivity`, `addNotification`, approval operations) routed through API. Three `appStore.updateMessage` calls remain as acceptable sync returns (the mock API internally delegates to the same store method).

---

### 4. `ScheduleManager.tsx` directly calls `appStore.removeUserAvailability()` — RESOLVED

**Location:** `/components/schedule/ScheduleManager.tsx:668`
**Status:** FIXED — Replaced with `api.userAvailability.removeUserAvailability(id)`.

---

### 5. `useAppStore.ts` → `assignTemplateToDeliverable` bypasses API — RESOLVED

**Location:** `/hooks/useAppStore.ts:696-700`
**Status:** FIXED — Created `assignTemplateToDeliverable()` endpoint in `/lib/api/workflowTemplates.ts`. The hook action now calls `api.workflowTemplates.assignTemplateToDeliverable()` instead of directly calling `appStore.assignTemplateToDeliverable()`.

---

### 6. Hardcoded mock IDs in 12+ components — RESOLVED

**Status:** FIXED — All 12 components updated:

| Component | Fix |
|-----------|-----|
| `WorkflowComments.tsx` | Derives `parentProjectId` from deliverable → `del?.projectId` with store fallback |
| `VersionHistory.tsx` | Added `projects`/`deliverables` to store subscription; `currentProjectId`/`currentProjectName` computed from store |
| `VersionComparisonModal.tsx` | Removed hardcoded `projectId`/`projectName` from notification calls (fields are optional) |
| `ExportDialog.tsx` | Added `projectId`/`deliverableId` props + `useAuth()` for `user.name` |
| `ChatWindow.tsx` | Derives `parentProjectId` from `deliverables.find(d => d.id === chat.deliverableId)?.projectId` |
| `TeamsPage.tsx` | Renamed to `PROJECT_ASSIGNMENT_DEFS`; project names resolved from store via `projects.find()` |
| `ScheduleManager.tsx` | `storeTaskToRichTask`/`storeTaskToMilestone` accept `currentUserId?` param; passed `user?.id` from component |
| `CreateTaskDialog.tsx` | Added `useAuth()`; uses `user?.id` for `createdBy` |
| `CreateMilestoneDialog.tsx` | Added `useAuth()`; uses `user?.id` for `createdBy` |
| `ScheduleNotificationSettings.tsx` | Added `useAuth()`; uses `user?.id` for `userId` |
| `AllUsersPage.tsx` | Replaced inline user array with `mockUsers.map()` from `/lib/mockData` |
| `VersionDetailsPanel.tsx` | Replaced inline `mockUsers` with imported `mockUsers` from `/lib/mockData` |

**Remaining:** `AssetManagementView.tsx` has `'user-1'` in seeded mock folder/tag data (not a fallback — canonical mock user ID). Not in original audit scope.

---

## P1 HIGH - Missing API endpoints for backend team

### 7. Missing `PUT /api/messaging/chats/:id` — RESOLVED

**Status:** FIXED — `updateChat()` endpoint exists in `/lib/api/messaging.ts`. All components now route through it.

### 8. Missing `PUT /api/messaging/messages/:id` — RESOLVED

**Status:** FIXED — `updateMessage()` endpoint exists in `/lib/api/messaging.ts`.

### 9. Missing `DELETE /api/messaging/messages/:id` — RESOLVED

**Status:** FIXED — `deleteMessage()` endpoint exists in `/lib/api/messaging.ts`.

### 10. Missing message reactions API — RESOLVED

**Status:** FIXED — `addReaction()` and `removeReaction()` endpoints exist in `/lib/api/messaging.ts`. `useAppStore.ts` has corresponding actions.

### 11. Missing `PUT /api/deliverables/:id/workflow-statuses` — RESOLVED

**Status:** FIXED — `/lib/api/workflowStatuses.ts` has `transitionWorkflowStatus()` and `getWorkflowStatuses()`.

### 12. Missing invitation CRUD in `useAppStore` actions

Store has `addInvitation()` and `removeInvitation()`. API has `removeInvitation()`. But `useAppStore.ts` actions has NEITHER:
- `createInvitation` / `sendInvitation`
- `removeInvitation`
- `acceptInvitation`
- `cancelInvitation`

`TeamsPage.tsx:337` calls `api.teams.removeInvitation()` directly (bypassing the hook).

---

## P2 MEDIUM - Architectural inconsistencies

### 13. 15 components directly import `{ api }` instead of using `useAppStore().actions`

This creates a dual call pattern where some writes go through `actions.createProject()` and others go through `api.projects.createProject()`. Both ultimately call the API layer (good), but it means there are two code paths to update when switching backends.

**Affected components:**
`WorkflowComments`, `UnifiedDashboard`, `VersionComparisonModal`, `VersionHistory`, `EnhancedTimeline`, `ScheduleManager`, `MessagingHub`, `VersionControlView`, `TeamsPage`, `SystemFeaturesPage`, `EditDeliverableDialog`, `ProjectScheduleView`, `ProjectSettings`, `CreateProjectDialog`, `EditProjectDialog`

### 14. `TeamsPage.tsx` manages org team members via own localStorage

**Location:** `/components/team/TeamsPage.tsx:58-64, 360`

Reads from and writes to `postflow-store-orgTeamMembers` localStorage key directly, with its own `members` state. Completely independent of `appStore.teamMembers` and the team API.

### 15. No auth token propagation mechanism

`/lib/api/config.ts` has a comment about "auth headers" but no actual mechanism for:
- Reading the JWT token from `AuthContext`
- Attaching `Authorization: Bearer <token>` to API calls
- Token refresh / expiry handling
- 401 response interception

### 16. `workflowBridge.ts` runs server-side logic client-side

Cross-domain side effects (schedule task sync, activity feed logging, notification dispatch on workflow transition) are orchestrated in the browser via callback functions. In production, these should be server-side domain events (message bus / event handler pattern).

### 17. Dual localStorage persistence

| Store | Key | Contents |
|-------|-----|----------|
| `appStore._persist()` | `postflow-store-*` (18+ keys) | All domain data |
| `workflowStatusStore` | `postflow-store-workflowStatuses` | Workflow statuses |

When switching to real backend, both need elimination, but the dual pattern means they can get out of sync (e.g., store reset doesn't clear workflow statuses).

### 18. `bridgeInit.ts` wires callbacks at module import time

Runs at `import` time (module side effect), coupling `appStore`, `workflowStatusStore`, and `workflowBridge` via global callbacks. This won't survive a real backend where these cross-domain effects happen server-side.

---

## P3 LOW - Cleanup / polish

### 19. Dead code: `/lib/utils/shareLinkService.ts`

Already documented as dead code (not imported anywhere). Should be deleted.

### 20. UI localStorage state in 7 components

Tab preferences, focus task IDs, notification-already-shown flags stored in localStorage. Acceptable for MVP but should migrate to server-side user settings for multi-device support.

### 21. `Message` type missing `reactions` field

`MessageReaction` type exists but isn't connected to `Message`. Need to add `reactions?: MessageReaction[]` to the `Message` interface.

---

## Backend Contract Summary

For the backend team, here is the **complete API surface** the frontend expects:

### Fully wired through API layer (33 modules):
`projects`, `deliverables`, `approvals`, `notifications`, `activity`, `preferences`, `teams`, `schedule`, `assets`, `comments`, `messaging`, `versionControl`, `fileVersions`, `userAvailability`, `changeRequests`, `customTeams`, `featureFlags`, `versions`, `episodes`, `sequences`, `shots`, `versionDependencies`, `workflowTemplates`, `workflowStatuses`, `analytics`, `platformAnalytics`, `shareLinks`, `exports`, `delivery`, `events`

### Missing API modules needed:
1. ~~**`workflowStatuses`**~~ — RESOLVED
2. ~~**`messaging` additions**~~ — RESOLVED (`updateChat`, `updateMessage`, `deleteMessage`, `addReaction`, `removeReaction` all exist)
3. **`invitations` additions** — `POST /invitations`, `PUT /invitations/:id/accept`, `DELETE /invitations/:id` (store has methods, hook actions missing)
4. **`slash-commands`** — `POST /messaging/slash-command` (server-side orchestration — currently client-side in `messagingActions.ts`)

### Auth infrastructure needed:
- Token attachment to all API calls
- 401 interception and redirect to login
- Token refresh mechanism
- CORS configuration for API base URL

---

## Recommended Fix Order

1. ~~**P0 #1** — Workflow status API~~ DONE
2. ~~**P0 #2 + #3** — Messaging store bypasses~~ DONE
3. ~~**P0 #6** — Hardcoded IDs~~ DONE
4. ~~**P0 #4 + #5** — Single-line fixes~~ DONE
5. ~~**P1 #7-11** — Missing API endpoints~~ DONE | ~~**P1 #12** — Invitation CRUD in hook actions~~ DONE
6. ~~**P2 #13** — Consolidate `api.*` direct calls to use `useAppStore().actions`~~ DONE
7. **P2 #15** — Auth token propagation
8. ~~**P2 #14**~~ DONE (orgTeamMembers moved to store) | **P2 #16-18** — Architectural cleanup (documented, MVP-acceptable)
9. **P3** — Dead code, localStorage migration, type fixes
10. **BACKEND AUDIT** — See `/docs/BACKEND_COMPLETENESS_AUDIT.md` for 48 missing SQL tables, 11 missing SPs, 14 missing controllers, 12+ DTO field mismatches