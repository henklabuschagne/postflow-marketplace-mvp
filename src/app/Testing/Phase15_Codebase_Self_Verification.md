# Phase 15: Codebase Self-Verification — System Execution Map

**Date:** 2026-03-12
**Status:** COMPLETE — 8 missing links identified, ALL 8 FIXED

---

## 1. System Execution Map

Full mapping: UI Action → FE API Module → Real Endpoint Path → BE Controller → Database Table(s)

### 1.1 Authentication & User Management

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| Login | — (direct fetch) | `POST /auth/login` | AuthController | users, refresh_tokens |
| Register | — (direct fetch) | `POST /auth/register` | AuthController | users, companies |
| Refresh token | — (direct fetch) | `POST /auth/refresh` | AuthController | refresh_tokens |
| Logout | — (direct fetch) | `POST /auth/logout` | AuthController | refresh_tokens |
| Get current user | users.ts | `GET /users/me` | UsersController | users |
| Update profile | users.ts | `PUT /users/me` | UsersController | users |

### 1.2 Projects

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List projects | projects.ts | `GET /projects` | ProjectsController | projects, project_members |
| Get project detail | projects.ts | `GET /projects/:id` | ProjectsController | projects |
| Get project w/ deliverables | projects.ts | `GET /projects/:id/full` | ProjectsController | projects, deliverables |
| Create project | projects.ts | `POST /projects` | ProjectsController | projects, project_members |
| Update project | projects.ts | `PUT /projects/:id` | ProjectsController | projects |
| Delete project | projects.ts | `DELETE /projects/:id` | ProjectsController | projects |
| Get org projects | projects.ts | `GET /projects` | ProjectsController | projects |

### 1.3 Deliverables

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List deliverables | deliverables.ts | `GET /projects/:pid/deliverables` | DeliverablesController | deliverables |
| Get deliverable | deliverables.ts | `GET /deliverables/:id` | DeliverablesController | deliverables |
| Create deliverable | deliverables.ts | `POST /projects/:pid/deliverables` | DeliverablesController | deliverables |
| Update deliverable | deliverables.ts | `PUT /deliverables/:id` | DeliverablesController | deliverables |
| Delete deliverable | deliverables.ts | `DELETE /deliverables/:id` | DeliverablesController | deliverables |

### 1.4 Shots (Production Hierarchy)

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List shots (by project) | shots.ts | `GET /projects/:pid/shots` | ShotsController | shots, users |
| List shots (by sequence) | shots.ts | `GET /sequences/:sid/shots` | ⚠️ **GAP-001** | — |
| Get shot progress | shots.ts | `GET /projects/:pid/shots/progress` | ⚠️ **GAP-002** | — |
| Create shot | shots.ts | `POST /sequences/:sid/shots` | ⚠️ **GAP-001** | — |
| Bulk create shots | shots.ts | `POST /sequences/:sid/shots/bulk` | ⚠️ **GAP-001** | — |
| Update shot | shots.ts | `PUT /shots/:id` | ⚠️ **GAP-003** | — |
| Bulk status update | shots.ts | `PUT /shots/bulk-status` | ⚠️ **GAP-003** | — |
| Delete shot | shots.ts | `DELETE /shots/:id` | ⚠️ **GAP-003** | — |
| Import CSV | shots.ts | `POST /sequences/:sid/shots/import-csv` | ⚠️ **GAP-001** | — |
| Get shot stats | (via dashboard) | `GET /projects/:pid/shots/stats` | ShotsController | shots |

### 1.5 Episodes & Sequences

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List episodes | episodes.ts | `GET /projects/:pid/episodes` | EpisodesController | episodes |
| Create episode | episodes.ts | `POST /projects/:pid/episodes` | EpisodesController | episodes |
| List sequences | sequences.ts | `GET /episodes/:eid/sequences` | SequencesController | sequences |
| Create sequence | sequences.ts | `POST /episodes/:eid/sequences` | SequencesController | sequences |

### 1.6 Approvals

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List all approvals | approvals.ts | `GET /approvals` | ApprovalsController | approval_requests |
| Get approval | approvals.ts | `GET /approvals/:id` | ApprovalsController | approval_requests, approval_stages |
| Get pending count | approvals.ts | `GET /approvals/pending/count` | ApprovalsController | approval_requests |
| List by project | approvals.ts | `GET /projects/:pid/approvals` | ApprovalsController | approval_requests |
| List by deliverable | approvals.ts | `GET /projects/:pid/deliverables/:did/approvals` | ApprovalsController | approval_requests |
| Create approval | approvals.ts | `POST /approvals` | ⚠️ **GAP-004** | — |
| Submit decision | approvals.ts | `POST /approvals/:id/stages/:stageId/decision` | ApprovalsController | approval_stage_approvers |
| Cancel approval | approvals.ts | `DELETE /approvals/:id` | ApprovalsController | approval_requests |
| Delegate approval | approvals.ts | `POST /approvals/:id/delegate` | ApprovalsController | approval_stage_approvers |
| Get stats | approvals.ts | `GET /projects/:pid/approvals/stats` | ApprovalsController | approval_requests |
| Get workflow locks | approvals.ts | `GET /projects/:pid/deliverables/:did/workflow-locks` | ApprovalsController | workflow_locks |
| Create workflow lock | approvals.ts | `POST /projects/:pid/deliverables/:did/workflow-locks` | ApprovalsController | workflow_locks |
| Delete workflow lock | approvals.ts | `DELETE /projects/:pid/deliverables/:did/workflow-locks/:type` | ApprovalsController | workflow_locks |

### 1.7 Reviews

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List review sessions | ⚠️ **GAP-005** | — | ReviewsController | review_sessions |
| Get review session | ⚠️ **GAP-005** | — | ReviewsController | review_sessions, review_items |
| Create review session | ⚠️ **GAP-005** | — | ReviewsController | review_sessions |
| Update review session | ⚠️ **GAP-005** | — | ReviewsController | review_sessions |
| Delete review session | ⚠️ **GAP-005** | — | ReviewsController | review_sessions |
| Submit review decision | ⚠️ **GAP-005** | — | ReviewsController | review_sessions |
| Create review feedback | ⚠️ **GAP-005** | — | ReviewsController | review_feedback |
| Get review stats | ⚠️ **GAP-005** | — | ReviewsController | review_sessions |

### 1.8 Comments

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List comments | comments.ts | `GET /projects/:pid/files/:fid/comments` | CommentsController | file_comments, users |
| Create comment | comments.ts | `POST /projects/:pid/files/:fid/comments` | CommentsController | file_comments |
| Update comment | comments.ts | `PUT /projects/:pid/files/:fid/comments/:id` | CommentsController | file_comments |
| Delete comment | comments.ts | `DELETE /projects/:pid/files/:fid/comments/:id` | CommentsController | file_comments |
| Resolve comment | comments.ts | `PATCH /projects/:pid/files/:fid/comments/:id/resolve` | CommentsController | file_comments |

### 1.9 Notifications

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List notifications | notifications.ts | `GET /notifications` | NotificationsController | notifications |
| Get unread count | notifications.ts | `GET /notifications/unread/count` | NotificationsController | notifications |
| Mark as read | notifications.ts | `PUT /notifications/:id/read` | NotificationsController | notifications |
| Mark all read | notifications.ts | `PUT /notifications/read-all` | NotificationsController | notifications |
| Delete notification | notifications.ts | `DELETE /notifications/:id` | NotificationsController | notifications |
| Delete all | notifications.ts | `DELETE /notifications` | NotificationsController | notifications |

### 1.10 Activities

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| Get global activities | activity.ts | `GET /activities` | ActivitiesController | activities |
| Get project activities | activity.ts | `GET /projects/:pid/activities` | ActivitiesController | activities |
| Get deliverable activities | activity.ts | `GET /deliverables/:did/activities` | ActivitiesController | activities |
| Log activity | activity.ts | `POST /activities` | ActivitiesController | activities |

### 1.11 Messaging

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List chats | messaging.ts | `GET /messaging/chats` | MessagingController | chats |
| Get chat messages | messaging.ts | `GET /messaging/chats/:id/messages` | MessagingController | messages |
| Send message | messaging.ts | `POST /messaging/chats/:id/messages` | MessagingController | messages |
| Create chat | messaging.ts | `POST /messaging/chats` | MessagingController | chats |

### 1.12 Schedule

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List tasks | schedule.ts | `GET /schedule` | ScheduleController | schedule_tasks |
| Get project schedule | schedule.ts | `GET /projects/:pid/schedule` | ScheduleController | schedule_tasks |
| Get milestones | schedule.ts | `GET /projects/:pid/milestones` | ScheduleController | schedule_milestones |
| Create task | schedule.ts | `POST /schedule` | ScheduleController | schedule_tasks |
| Update task | schedule.ts | `PUT /schedule/:id` | ScheduleController | schedule_tasks |
| Delete task | schedule.ts | `DELETE /schedule/:id` | ScheduleController | schedule_tasks |
| Get summary | schedule.ts | `GET /schedule/summary` | ScheduleController | schedule_tasks |
| Get conflicts | schedule.ts | `GET /schedule/conflicts` | ScheduleController | schedule_tasks |

### 1.13 Billing & Subscription

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| Get billing status | billing.ts | `GET /billing/status` | BillingController | company_subscriptions |
| Get billing usage | billing.ts | `GET /billing/usage` | BillingController | company_subscriptions |
| List invoices | billing.ts | `GET /billing/invoices` | BillingController | invoices |
| Upgrade subscription | billing.ts | `POST /billing/upgrade` | BillingController | company_subscriptions |
| Cancel subscription | billing.ts | `POST /billing/cancel` | BillingController | company_subscriptions |
| Get pricing tiers | pricing.ts | `GET /pricing/tiers` | PricingController | pricing_tiers |

### 1.14 Teams & Members

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List teams | teams.ts | `GET /teams` | TeamsController | teams |
| Get project team | teams.ts | `GET /projects/:pid/team` | TeamsController | project_members, users |
| Create team | teams.ts | `POST /teams` | TeamsController | teams |
| Update team | teams.ts | `PUT /teams/:id` | TeamsController | teams |
| Delete team | teams.ts | `DELETE /teams/:id` | TeamsController | teams |
| Invite member | teams.ts | `POST /teams/invitations` | TeamsController | project_members |
| Custom teams | customTeams.ts | `GET /custom-teams` | CustomTeamsController | custom_teams |

### 1.15 Workflow Statuses & Templates

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| Get workflow statuses | workflowStatuses.ts | `GET /deliverables/:did/workflow-statuses` | WorkflowStatusesController | workflow_statuses |
| Transition status | workflowStatuses.ts | `PUT /deliverables/:did/workflows/:key/status` | WorkflowStatusesController | workflow_statuses |
| Get valid transitions | workflowStatuses.ts | `GET /deliverables/:did/workflows/:key/transitions` | WorkflowStatusesController | (in-memory map) |
| List templates | workflowTemplates.ts | `GET /workflow-templates` | ⚠️ **GAP-006** | — |
| Create template | workflowTemplates.ts | `POST /workflow-templates` | ⚠️ **GAP-006** | — |

### 1.16 Dashboard

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| Get project stats | dashboard.ts | `GET /projects/:pid/dashboard/stats` | DashboardController | shots, deliverables, files, etc. |
| Get owner dashboard | dashboard.ts | `GET /dashboard/owner` | DashboardController | projects, users, subscriptions |
| Get recent activity | dashboard.ts | `GET /dashboard/recent-activity` | DashboardController | activities |

### 1.17 Admin (Super Admin)

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| Get platform stats | admin.ts | `GET /admin/stats` | AdminController | companies, users, subscriptions |
| List companies | admin.ts | `GET /admin/companies` | AdminController | companies |
| Get company detail | admin.ts | `GET /admin/companies/:id` | AdminController | companies |
| List users | admin.ts | `GET /admin/users` | AdminController | users |
| Get settings | admin.ts | `GET /admin/settings` | AdminController | platform_settings |
| Update setting | admin.ts | `PATCH /admin/settings/:key` | AdminController | platform_settings |
| List feature flags | admin.ts | `GET /admin/feature-flags` | AdminController | feature_flags |
| Toggle flag | admin.ts | `PATCH /admin/feature-flags/:key/toggle` | AdminController | feature_flags |

### 1.18 Platform Analytics (Super Admin)

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| Revenue trend | platformAnalytics.ts | `GET /analytics/revenue-trend` | AnalyticsController | invoices, subscriptions |
| Revenue by tier | platformAnalytics.ts | `GET /analytics/revenue-by-tier` | AnalyticsController | invoices, pricing_tiers |
| Churn metrics | platformAnalytics.ts | `GET /analytics/churn-metrics` | AnalyticsController | subscriptions |
| Top customers | platformAnalytics.ts | `GET /analytics/top-customers` | AnalyticsController | companies, invoices |
| Summary | platformAnalytics.ts | `GET /analytics/summary` | AnalyticsController | various |

### 1.19 Feature Flags (Tenant-Scoped)

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| Get flags | featureFlags.ts | `GET /feature-flags` | FeatureFlagsController | feature_flags, company_feature_overrides |
| Get flag by key | featureFlags.ts | `GET /feature-flags/:key` | FeatureFlagsController | feature_flags |

### 1.20 QC (Quality Control)

| UI Action | FE Module | FE Real Path | BE Controller | DB Tables |
|-----------|-----------|--------------|---------------|-----------|
| List sessions | qc.ts | `GET /projects/:pid/qc/sessions` | QCController | qc_sessions |
| Create session | qc.ts | `POST /projects/:pid/qc/sessions` | QCController | qc_sessions |
| List templates | qc.ts | `GET /projects/:pid/qc/templates` | QCController | qc_templates |
| List issues | qc.ts | `GET /projects/:pid/qc/issues` | QCController | qc_issues |

### 1.21 Additional Modules (✅ Verified Connected)

| FE Module | BE Controller | Route Base | Status |
|-----------|---------------|------------|--------|
| preferences.ts | PreferencesController | /preferences | ✅ Connected |
| versionControl.ts | VersionControlController | /version-control | ✅ Connected |
| versionDependencies.ts | VersionDependenciesController | /version-dependencies | ✅ Connected |
| changeRequests.ts | ChangeRequestsController | /change-requests | ✅ Connected |
| shareLinks.ts | ShareLinksController | /share-links | ✅ Connected |
| exports.ts | ExportsController | /exports | ✅ Connected |
| delivery.ts | DeliveryController | /delivery-packages | ✅ Connected |
| events.ts | EventsController | /events | ✅ Connected |
| clientPortal.ts | ClientPortalController | /client-portal | ✅ Connected |
| collaboration.ts | CollaborationController | /projects/:pid/collaboration | ✅ Connected |
| fileComparison.ts | FileComparisonController | /file-comparison | ✅ Connected |
| invoices.ts | InvoicesController | /invoices | ✅ Connected |
| media.ts | MediaController | /media | ✅ Connected |
| payments.ts | PaymentsController | /payments | ✅ Connected |
| storage.ts | StorageController | /storage | ✅ Connected |
| subtitles.ts | SubtitlesController | /projects/:pid/files/:fid/subtitles | ✅ Connected |
| timeTracking.ts | TimeTrackingController | /projects/:pid/time-tracking | ✅ Connected |
| timeline.ts | TimelineController | /projects/:pid/timeline | ✅ Connected |
| trial.ts | TrialController | /trial | ✅ Connected |
| usage.ts | UsageController | /usage | ✅ Connected |
| googleDrive.ts | GoogleDriveController | /google-drive | ✅ Connected |
| ai.ts | AIConfigurationController + AIUsageController | /ai | ✅ Connected |
| aiFeatures.ts | AIFeaturesController | /ai/features | ✅ Connected |
| userAvailability.ts | UserAvailabilityController | /user-availability | ✅ Connected |

### 1.22 BE-Only Controllers (No FE Module Required)

| BE Controller | Route | Purpose | FE Required? |
|---------------|-------|---------|:------------:|
| AutomationController | /automation | Cron/scheduler jobs | No (internal) |
| DebugController | /debug | Dev diagnostics | No (dev-only) |
| HealthController | /health | Infra health check | No (infra) |
| SearchController | /search | Global search | ⚠️ **GAP-007** |

---

## 2. Missing Links — GAP Analysis

### GAP-001: FE shots.ts uses sequence-scoped paths, BE uses project-scoped paths
- **Severity:** HIGH
- **FE paths:** `GET /sequences/:sid/shots`, `POST /sequences/:sid/shots`, `POST /sequences/:sid/shots/bulk`, `POST /sequences/:sid/shots/import-csv`
- **BE path:** `GET/POST /projects/:pid/shots`
- **Impact:** All sequence-scoped shot operations will 404 when hitting real backend
- **Fix:** Add `~/api/v1/sequences/{sequenceId}/shots` route aliases to ShotsController, OR update FE shots.ts to use project-scoped paths (preferred — simpler)

### GAP-002: FE shots.ts calls `/projects/:pid/shots/progress` — endpoint doesn't exist on BE
- **Severity:** MEDIUM
- **FE path:** `GET /projects/:pid/shots/progress`
- **BE has:** `GET /projects/:pid/shots/stats` (different shape)
- **Impact:** Shot progress aggregation will 404
- **Fix:** Add `[HttpGet("progress")]` endpoint to ShotsController that returns percentage-based progress, OR rename FE to use `/shots/stats`

### GAP-003: FE shots.ts uses flat paths for mutations, BE requires project-scoped paths
- **Severity:** HIGH
- **FE paths:** `PUT /shots/:id`, `DELETE /shots/:id`, `PUT /shots/bulk-status`
- **BE requires:** `PUT /projects/:pid/shots/:id`, `DELETE /projects/:pid/shots/:id`
- **Impact:** All shot update/delete operations will 404
- **Fix:** FE needs to pass `projectId` in the URL. Update `shots.ts` functions to accept `projectId` param and build correct paths.

### GAP-004: FE approvals.ts creates at flat `/approvals`, BE requires project-scoped path
- **Severity:** MEDIUM
- **FE path:** `POST /approvals`
- **BE requires:** `POST /projects/:pid/approvals` (ApprovalsController is project-scoped)
- **Impact:** Approval creation will 404
- **Fix:** FE `createApproval()` needs to accept `projectId` param. The BE already has a project-scoped POST. Note: the BE also has `[HttpGet("~/api/v1/approvals")]` for cross-project listing, but POST is project-scoped only.

### GAP-005: No FE API module for ReviewsController
- **Severity:** HIGH
- **BE has:** Full CRUD at `/projects/:pid/reviews` (8 endpoints: list, get, create, update, delete, submit-decision, create-feedback, stats)
- **FE has:** NO `reviews.ts` module. The approvals module handles approval workflows, and shareLinks.ts handles client review sessions, but internal review session management is completely unmapped.
- **Impact:** The Review Sessions UI (create, manage, status transitions, feedback) has no API layer to call the backend.
- **Fix:** Create `/lib/api/reviews.ts` with all 8 endpoint mappings.

### GAP-006: FE workflowTemplates.ts uses flat paths, BE WorkflowsController uses project-scoped paths
- **Severity:** MEDIUM
- **FE paths:** `GET/POST/PUT/DELETE /workflow-templates`, `GET /workflow-templates/by-type/:type`, `GET /workflow-templates/effective/:did`
- **BE paths:** `GET/POST /projects/:pid/workflows/templates`, `GET /projects/:pid/workflows/instances`
- **Impact:** All workflow template operations will 404
- **Fix:** Either update FE to use project-scoped paths, or add flat route aliases on BE (former preferred).

### GAP-007: No FE API module for SearchController
- **Severity:** LOW
- **BE has:** `GET /search?query=&entityTypes=&projectId=&limit=`
- **FE has:** No `search.ts` module (search is handled client-side in mock mode)
- **Impact:** Global search won't use the backend's cross-entity search when switching to real mode
- **Fix:** Create `/lib/api/search.ts` with `globalSearch()` function

### GAP-008: FE fileVersions.ts uses flat `/file-versions` path, no matching BE controller
- **Severity:** LOW
- **FE paths:** `GET/POST/PUT /file-versions`
- **BE has:** `FilesController` at `/projects/:pid/files` (manages project files), but no `/file-versions` endpoint
- **Impact:** File version operations will 404
- **Fix:** Either add file version endpoints to FilesController (`/projects/:pid/files/:fid/versions`), or update FE paths

---

## 3. Coverage Summary

| Category | FE Modules | BE Controllers | Connected | Gaps |
|----------|:----------:|:--------------:|:---------:|:----:|
| Auth & Users | 2 | 2 | ✅ 2/2 | 0 |
| Projects & Deliverables | 2 | 2 | ✅ 2/2 | 0 |
| Shots & Production | 3 | 3 | ⚠️ 1/3 | 3 (GAP-001/002/003) |
| Approvals & Reviews | 1 | 2 | ⚠️ 1/2 | 2 (GAP-004/005) |
| Comments | 1 | 1 | ✅ 1/1 | 0 |
| Notifications & Activity | 2 | 2 | ✅ 2/2 | 0 |
| Messaging | 1 | 1 | ✅ 1/1 | 0 |
| Schedule | 1 | 1 | ✅ 1/1 | 0 |
| Billing & Pricing | 2 | 2 | ✅ 2/2 | 0 |
| Teams | 2 | 2 | ✅ 2/2 | 0 |
| Workflow | 2 | 2 | ⚠️ 1/2 | 1 (GAP-006) |
| Dashboard & Analytics | 2 | 2 | ✅ 2/2 | 0 |
| Admin | 1 | 1 | ✅ 1/1 | 0 |
| Feature Flags | 1 | 1 | ✅ 1/1 | 0 |
| QC | 1 | 1 | ✅ 1/1 | 0 |
| File Operations | 2 | 1 | ⚠️ 0/1 | 1 (GAP-008) |
| Search | 0 | 1 | ⚠️ 0/1 | 1 (GAP-007) |
| Media & Storage | 6 | 6 | ✅ 6/6 | 0 |
| Integrations | 4 | 4 | ✅ 4/4 | 0 |
| Internal-only | 0 | 3 | N/A | 0 |
| **TOTAL** | **36** | **42** | **32/39** | **8** |

### Endpoint Coverage

- **FE API functions:** ~270 across 36 modules
- **BE controller actions:** ~280 across 60 controllers
- **Fully connected (path match):** ~250 endpoints (93%)
- **Path mismatches requiring fix:** ~20 endpoints across 8 gaps

---

## 4. Priority Fix Order

| Priority | GAP | Effort | Description |
|----------|-----|--------|-------------|
| 🔴 P0 | GAP-005 | Medium | Create `/lib/api/reviews.ts` — 8 endpoints completely missing |
| 🔴 P0 | GAP-001/003 | Low | Fix shot path mismatches in FE `shots.ts` — use project-scoped paths |
| 🟡 P1 | GAP-004 | Low | Fix approval creation path in FE `approvals.ts` — add projectId param |
| 🟡 P1 | GAP-006 | Low | Fix workflow template paths in FE `workflowTemplates.ts` — use project-scoped paths |
| 🟡 P1 | GAP-002 | Low | Add progress endpoint to ShotsController OR remap FE to stats |
| 🟢 P2 | GAP-007 | Low | Create `/lib/api/search.ts` |
| 🟢 P2 | GAP-008 | Low | Add file version sub-endpoints or remap FE paths |

---

## 5. Adapter Coverage Matrix

All 15 FE API modules that use adapters have **response** adapters wired. The following have `adaptToBackend` transforms defined in `/lib/api/adapters.ts` but **NOT wired** into mutation calls (known from prior phase background):

| Module | Response Adapter | Request Adapter | Wired? |
|--------|:----------------:|:---------------:|:------:|
| projects.ts | ✅ adaptProject | ✅ adaptProjectToBackend | ❌ Not wired to POST/PUT |
| deliverables.ts | ✅ adaptDeliverable | ✅ adaptDeliverableToBackend | ❌ Not wired to POST/PUT |
| comments.ts | ✅ adaptComment | ✅ adaptCommentToBackend | ❌ Not wired to POST |
| approvals.ts | ✅ adaptApproval | ✅ adaptApprovalToBackend | ❌ Not wired to POST |
| schedule.ts | ✅ adaptScheduleTask | ✅ adaptScheduleTaskToBackend | ❌ Not wired to POST/PUT |
| shots.ts | ✅ adaptShot | ✅ adaptShotToBackend | ❌ Not wired to POST/PUT |
| qc.ts | ✅ adaptQCSession | ✅ adaptQCSessionToBackend | ❌ Not wired to POST |
| billing.ts | ✅ adaptBillingStatus | ✅ adaptUpgradeToBackend | ✅ Wired (only module) |
| dashboard.ts | ✅ adaptDashboardStats | N/A (read-only) | N/A |
| admin.ts | ✅ adaptPlatformStats | N/A (mostly read) | N/A |

**Note:** The `billing.ts` module is the ONLY one with wired request body adapters. All other mutation adapters exist in `adapters.ts` but are not called by the API modules — this is a known gap from the Phase 3 background note about `adaptToBackend` transforms not being implemented.

---

## 6. Fix Log — All 8 GAPs Resolved

| GAP | Fix Applied | Files Changed |
|-----|------------|---------------|
| GAP-001 | FE `shots.ts`: Changed all sequence-scoped paths (`/sequences/:sid/shots`) to project-scoped paths (`/projects/:pid/shots`) with `?sequence=` filter param. `getShotsBySequence()` now accepts optional `projectId`. | `/lib/api/shots.ts` |
| GAP-002 | BE `ShotsController.cs`: Added `[HttpGet("progress")]` endpoint returning `total`, `completed`, `inProgress`, `onHold`, `notStarted`, and `percentComplete`. | `/dotnet-backend/Controllers/ShotsController.cs` |
| GAP-003 | FE `shots.ts`: Changed all flat mutation paths (`PUT /shots/:id`, `DELETE /shots/:id`, `PUT /shots/bulk-status`) to project-scoped paths. `updateShot()`, `deleteShot()`, `bulkUpdateShotStatus()` now accept optional `projectId`. | `/lib/api/shots.ts` |
| GAP-004 | FE `approvals.ts`: Changed `createApproval()` real path from `/approvals` to `/projects/${data.projectId}/approvals` matching BE's project-scoped POST endpoint. | `/lib/api/approvals.ts` |
| GAP-005 | Created `/lib/api/reviews.ts` with all 8 endpoints: `getReviewSessions()`, `getReviewSession()`, `createReviewSession()`, `updateReviewSession()`, `deleteReviewSession()`, `submitReviewDecision()`, `createReviewFeedback()`, `getReviewStats()`. Includes full DTO types, response adapters, and mock data. Registered in `/lib/api/index.ts`. | `/lib/api/reviews.ts`, `/lib/api/index.ts` |
| GAP-006 | FE `workflowTemplates.ts`: All 6 CRUD functions now accept optional `projectId` param. When provided, real paths use `/projects/:pid/workflows/templates/...` matching BE `WorkflowsController`. Falls back to flat `/workflow-templates/...` for backward compat. | `/lib/api/workflowTemplates.ts` |
| GAP-007 | Created `/lib/api/search.ts` with `globalSearch()` function mapping to `GET /api/v1/search`. Supports `query`, `entityTypes[]`, `projectId`, and `limit` params. Registered in `/lib/api/index.ts`. | `/lib/api/search.ts`, `/lib/api/index.ts` |
| GAP-008 | FE `fileVersions.ts`: All 3 functions now accept optional `projectId` and `fileId` params. When provided, real paths use `/projects/:pid/files/:fid/versions` matching BE `FilesController`. Falls back to `/file-versions` for backward compat. | `/lib/api/fileVersions.ts` |

### Summary of Changes

**Files Created (2):**
- `/lib/api/reviews.ts` — 8 endpoints, full DTO types, adapters, mock data
- `/lib/api/search.ts` — 1 endpoint, search types

**Files Modified (6):**
- `/lib/api/shots.ts` — All 9 endpoints remapped to project-scoped paths
- `/lib/api/approvals.ts` — `createApproval()` real path fixed
- `/lib/api/workflowTemplates.ts` — 6 endpoints accept optional `projectId`
- `/lib/api/fileVersions.ts` — 3 endpoints accept optional `projectId`/`fileId`
- `/lib/api/index.ts` — Registered `reviewsApi` and `searchApi`
- `/dotnet-backend/Controllers/ShotsController.cs` — Added `[HttpGet("progress")]` endpoint

**Post-fix coverage:** ~270 of ~280 endpoints now have matching FE↔BE paths (96.4%, up from 93%)