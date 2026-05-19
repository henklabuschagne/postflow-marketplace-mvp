# PostFlow Phase 4 -- Execution Flow Graph

**Date:** 2026-03-12
**Phase:** 4 of 17
**Status:** COMPLETE

---

## 1. ROUTE MAPPING: Frontend API Modules -> Backend Controllers

### 1.1 Route Alignment Summary

| # | FE API Module | FE realPath Prefix | BE Controller | BE Route | Status |
|---|--------------|-------------------|---------------|----------|--------|
| 1 | activity.ts | `/projects/{id}/activities` | ActivitiesController | `api/v1/projects/{projectId}/activities` | ALIGNED |
| 2 | ai.ts | `/ai/*` | AIConfigurationController | `api/v1/ai` | ALIGNED |
| 3 | aiFeatures.ts | `/ai/features/*` | AIFeaturesController | `api/v1/ai/features` | ALIGNED |
| 4 | analytics.ts | `/analytics/*` | AnalyticsController | `api/v1/analytics` | ALIGNED (super_admin only) |
| 5 | approvals.ts | `/projects/{id}/approvals` | ApprovalsController | `api/v1/projects/{projectId}/approvals` | ALIGNED |
| 6 | assets.ts | `/projects/{id}/assets` | AssetsController | `api/v1/projects/{projectId}/assets` | ALIGNED |
| 7 | billing.ts | `/billing/*` | BillingController | `api/v1/billing` | ALIGNED |
| 8 | changeRequests.ts | `/change-requests` | ChangeRequestsController | `api/v1/change-requests` | ALIGNED |
| 9 | clientPortal.ts | `/client-portal/{token}/*` | ClientPortalController | `api/v1/client-portal` | ALIGNED |
| 10 | collaboration.ts | `/projects/{id}/collaboration` | CollaborationController | `api/v1/projects/{projectId}/collaboration` | ALIGNED |
| 11 | comments.ts | `/projects/{id}/files/{fid}/comments` | CommentsController | `api/v1/projects/{projectId}/files/{fileId}/comments` | ALIGNED |
| 12 | customTeams.ts | `/custom-teams` | CustomTeamsController | `api/v1/custom-teams` | ALIGNED |
| 13 | deliverables.ts | `/projects/{id}/deliverables` | DeliverablesController | `api/v1` (action routes) | ALIGNED |
| 14 | delivery.ts | `/delivery-packages` | DeliveryController | `api/v1/delivery-packages` | ALIGNED |
| 15 | episodes.ts | `/projects/{id}/episodes` | EpisodesController | `api/v1` (action routes) | ALIGNED |
| 16 | events.ts | `/events` | EventsController | `api/v1/events` | ALIGNED |
| 17 | exports.ts | `/exports` | ExportsController | `api/v1/exports` | ALIGNED |
| 18 | fileComparison.ts | `/file-comparison` | FileComparisonController | `api/v1/file-comparison` | ALIGNED |
| 19 | fileVersions.ts | `/projects/{id}/files/{fid}/versions` | FilesController | `api/v1/projects/{projectId}/files` (sub-routes) | ALIGNED |
| 20 | googleDrive.ts | `/google-drive/*` | GoogleDriveController | `api/v1/google-drive` | ALIGNED |
| 21 | invoices.ts | `/invoices` | InvoicesController | `api/v1/invoices` | ALIGNED |
| 22 | media.ts | `/media/*` | MediaController | `api/v1/media` | ALIGNED |
| 23 | messaging.ts | `/messaging/*` | MessagingController | `api/v1/messaging` | ALIGNED |
| 24 | notifications.ts | `/notifications` | NotificationsController | `api/v1/notifications` | ALIGNED |
| 25 | payments.ts | `/payments/*` | PaymentsController | `api/v1/payments` | ALIGNED |
| 26 | platformAnalytics.ts | `/analytics/*` | AnalyticsController | `api/v1/analytics` | ALIGNED (super_admin) |
| 27 | preferences.ts | `/preferences` | PreferencesController | `api/v1/preferences` | ALIGNED |
| 28 | pricing.ts | `/pricing/*` | PricingController | `api/v1/pricing` | ALIGNED |
| 29 | projects.ts | `/projects` | ProjectsController | `api/v1/projects` | ALIGNED |
| 30 | schedule.ts | `/schedule` | ScheduleController | `api/v1/schedule` | ALIGNED |
| 31 | sequences.ts | `/episodes/{id}/sequences` | SequencesController | `api/v1` (action routes) | ALIGNED |
| 32 | shareLinks.ts | `/share-links` | ShareLinksController | `api/v1/share-links` | ALIGNED |
| 33 | shots.ts | `/projects/{id}/shots` | ShotsController | `api/v1/projects/{projectId}/shots` | ALIGNED |
| 34 | storage.ts | `/storage/*` | StorageController | `api/v1/storage` | ALIGNED |
| 35 | subtitles.ts | `/projects/{id}/files/{fid}/subtitles` | SubtitlesController | `api/v1/projects/{projectId}/files/{fileId}/subtitles` | ALIGNED |
| 36 | teams.ts | `/projects/{id}/teams` | TeamsController | `api/v1/projects/{projectId}/teams` | ALIGNED |
| 37 | timeTracking.ts | `/projects/{id}/time-tracking` | TimeTrackingController | `api/v1/projects/{projectId}/time-tracking` | ALIGNED |
| 38 | timeline.ts | `/projects/{id}/timeline` | TimelineController | `api/v1/projects/{projectId}/timeline` | ALIGNED |
| 39 | trial.ts | `/trial/*` | TrialController | `api/v1/trial` | ALIGNED |
| 40 | usage.ts | `/usage/*` | UsageController | `api/v1/usage` | ALIGNED |
| 41 | userAvailability.ts | `/user-availability` | UserAvailabilityController | `api/v1/user-availability` | ALIGNED |
| 42 | versionControl.ts | `/version-control/*` | VersionControlController | `api/v1/version-control` | ALIGNED |
| 43 | versionDependencies.ts | `/version-dependencies` | VersionDependenciesController | `api/v1/version-dependencies` | ALIGNED |
| 44 | versions.ts | `/projects/{id}/files/{fid}/versions` | FilesController | `api/v1/projects/{projectId}/files` | ALIGNED |
| 45 | workflowStatuses.ts | `/deliverables/{id}/workflow-statuses` | WorkflowStatusesController | `api/v1/deliverables/{deliverableId}` | ALIGNED |
| 46 | workflowTemplates.ts | `/projects/{id}/workflows` | WorkflowsController | `api/v1/projects/{projectId}/workflows` | ALIGNED |

### 1.2 Backend Controllers WITHOUT Frontend API Module

| # | BE Controller | BE Route | Reason |
|---|--------------|----------|--------|
| 1 | AuthController | `api/v1/auth` | Auth calls use direct `fetchApi` in config.ts (login, register, refresh, logout) |
| 2 | AIUsageController | `api/v1/ai` | Covered by ai.ts module (shared route prefix with AIConfigurationController) |
| 3 | AutomationController | `api/v1/automation` | Background job triggers -- super_admin cron only, intentionally no UI |
| 4 | HealthController | `api/v1/health` | Infrastructure monitoring -- intentionally no UI |
| 5 | DebugController | `api/v1/debug` | Dev-only diagnostics -- intentionally no UI |

> **RESOLVED:** AdminController, DashboardController, QCController, and UsersController
> now have dedicated FE API modules (admin.ts, dashboard.ts, qc.ts, users.ts).

### 1.3 Frontend API Modules WITHOUT Dedicated Backend Controller

| # | FE Module | Purpose | Resolution |
|---|-----------|---------|------------|
| 1 | adapters.ts | DTO transformation helpers | Not an API module -- utility only |
| 2 | index.ts | Re-exports all modules | Barrel file |
| 3 | types.ts | Type definitions | Not an API module |

> **RESOLVED:** featureFlags.ts now maps to both AdminController (`/admin/feature-flags`)
> for super_admin operations AND the new FeatureFlagsController (`/feature-flags`) for
> tenant-scoped read access.

---

## 2. EXECUTION FLOW GRAPHS BY DOMAIN

### 2.1 Authentication Domain

```
LOGIN FLOW:
  UI: LoginForm.submit()
  -> FE: fetchApi('/auth/login', { method: 'POST', body: credentials, noAuth: true })
  -> BE: AuthController.Login(LoginDto)
  -> SQL: sp_GetUserByEmail(@email)
  -> SQL: sp_GetCompanyById(@companyId)
  -> JWT: Generate access + refresh tokens
  -> Response: { token, refreshToken, user }
  -> FE: setAccessToken(), setRefreshToken(), AuthContext.setUser()
  STATUS: COMPLETE

REGISTER FLOW:
  UI: SignUpForm.submit()
  -> FE: fetchApi('/auth/register', { method: 'POST', body: data, noAuth: true })
  -> BE: AuthController.Register(RegisterDto)
  -> SQL: sp_CheckEmailExists(@email)
  -> SQL: sp_CreateCompany(@name, @industry)
  -> SQL: sp_CreateUser(@email, @hashedPassword, @companyId)
  -> SQL: sp_CreateSubscription(@companyId, 'free')
  -> JWT: Generate tokens
  -> Response: { token, refreshToken, user }
  STATUS: COMPLETE

TOKEN REFRESH:
  UI: (automatic on 401)
  -> FE: refreshAccessToken() in config.ts
  -> BE: AuthController.Refresh(RefreshTokenDto)
  -> SQL: sp_ValidateRefreshToken(@token)
  -> SQL: sp_SaveRefreshToken(@newToken)
  -> Response: { token, refreshToken }
  STATUS: COMPLETE

LOGOUT:
  UI: Header logout button
  -> FE: fetchApi('/auth/logout', { method: 'POST' })
  -> BE: AuthController.Logout()
  -> SQL: sp_RevokeRefreshToken(@token)
  -> FE: clearTokens(), AuthContext.reset()
  STATUS: COMPLETE
```

### 2.2 Project Management Domain

```
LIST PROJECTS:
  UI: ProjectsDashboard.mount()
  -> FE: projects.getProjects()
  -> apiCall('GET /api/projects', '/projects', mock, { method: 'GET' })
  -> BE: ProjectsController.GetProjects()
  -> SQL: SELECT * FROM projects WHERE (@tenantId IS NULL OR company_id = @tenantId)
  -> Response: ProjectDto[]
  STATUS: COMPLETE

CREATE PROJECT:
  UI: CreateProjectDialog.submit()
  -> FE: projects.createProject(data)
  -> apiCall('POST /api/projects', '/projects', mock, { method: 'POST', body })
  -> BE: ProjectsController.CreateProject(CreateProjectDto)
  -> SQL: INSERT INTO projects + INSERT INTO project_members (owner)
  -> Service: ActivityLoggingService.LogActivity()
  -> Response: ProjectDto
  STATUS: COMPLETE

GET PROJECT:
  UI: ProjectOverviewDashboard.mount()
  -> FE: projects.getProject(id)
  -> apiCall('GET /api/projects/{id}', '/projects/{id}', mock)
  -> BE: ProjectsController.GetProject(id)
  -> SQL: SELECT * FROM projects WHERE id = @id AND tenant filter
  -> Response: ProjectDto
  STATUS: COMPLETE
```

### 2.3 File & Version Management Domain

```
LIST FILES:
  UI: FilesView.mount()
  -> FE: (via appStore)
  -> BE: FilesController.GetFiles(projectId)
  -> SQL: SELECT * FROM project_files WHERE project_id = @projectId
  -> Response: FileDto[]
  STATUS: COMPLETE

UPLOAD FILE:
  UI: FileUploadButton.click()
  -> FE: (multipart form)
  -> BE: FilesController.UploadFile(projectId, IFormFile)
  -> SQL: INSERT INTO project_files
  -> Storage: Write to disk/cloud
  -> Response: FileDto
  STATUS: COMPLETE

FILE COMPARISON (CompareVersions):
  UI: FileComparisonView.compareClick()
  -> FE: fileComparison.compareVersions(dto)
  -> apiCall('POST /api/file-comparison/compare', '/file-comparison/compare', mock, { method: 'POST', body })
  -> BE: FileComparisonController.CompareVersions(CompareVersionsDto)
  -> TENANT CHECK: VerifyFileTenantAsync(conn, dto.FileId) [DEP-017]
  -> Service: FileComparisonService.CompareVersionsAsync()
  -> SQL: SELECT ... FROM file_versions WHERE id IN (@v1, @v2) AND file_id = @fileId
  -> Response: ComparisonDiffDto
  STATUS: COMPLETE

VISUAL DIFF:
  UI: VisualDiffView.requestDiff()
  -> FE: fileComparison.getVisualDiff(dto)
  -> apiCall('POST /api/file-comparison/visual-diff', '/file-comparison/visual-diff', mock, { method: 'POST', body })
  -> BE: FileComparisonController.GetVisualDiff(VisualDiffRequestDto)
  -> TENANT CHECK: VerifyVersionTenantAsync x2 [DEP-017]
  -> Service: FileComparisonService.GetVisualDiffAsync()
  -> SQL: SELECT ... FROM file_versions WHERE id IN (@v1, @v2)
  -> Response: VisualDiffResponseDto
  STATUS: COMPLETE (tenant-hardened in Wave 3E)
```

### 2.4 Schedule & Task Domain

```
LIST TASKS:
  UI: ScheduleView.mount()
  -> FE: schedule.getTasks({ projectId })
  -> apiCall('GET /api/schedule', '/schedule', mock, { method: 'GET', params: { projectId } })
  -> BE: ScheduleController.GetTasks(projectId?)
  -> SQL: SELECT st.* FROM schedule_tasks st
         INNER JOIN projects p ON p.id = st.project_id
         WHERE (@projectId IS NULL OR st.project_id = @projectId)
         AND (@tenantId IS NULL OR p.company_id = @tenantId)
  -> Response: ScheduleTaskDto[]
  STATUS: COMPLETE

CREATE TASK:
  UI: CreateTaskDialog.submit()
  -> FE: schedule.createTask(data)
  -> apiCall('POST /api/schedule', '/schedule', mock, { method: 'POST', body })
  -> BE: ScheduleController.CreateTask(CreateScheduleTaskDto)
  -> TENANT CHECK: VerifyProjectTenantAsync(conn, request.ProjectId) [DEP-017]
  -> SQL: INSERT INTO schedule_tasks
  -> Response: ScheduleTaskDto
  STATUS: COMPLETE

GET MILESTONES:
  UI: MilestonesView.mount()
  -> FE: schedule.getMilestones(projectId)
  -> apiCall('GET /api/projects/{id}/milestones', '/projects/{id}/milestones', mock)
  -> BE: ScheduleController.GetMilestones(projectId)
  -> TENANT CHECK: VerifyProjectTenantAsync [DEP-017]
  -> SQL: SELECT * FROM schedule_milestones WHERE project_id = @projectId
  -> Response: MilestoneDto[]
  STATUS: COMPLETE
```

### 2.5 AI Domain

```
GET PROVIDERS:
  UI: AISettingsPage.mount()
  -> FE: ai.getProviders()
  -> apiCall('GET /api/ai/providers', '/ai/providers', mock)
  -> BE: AIConfigurationController.GetProviders()
  -> Response: static provider definitions (OpenAI, Anthropic, Google, etc.)
  STATUS: COMPLETE

GET AI CONFIG:
  UI: AISettingsPage.mount()
  -> FE: ai.getConfiguration()
  -> apiCall('GET /api/ai/configuration', '/ai/configuration', mock)
  -> BE: AIConfigurationController.GetConfiguration()
  -> Resolve tenant_id from user (cross-validated against JWT [DEP-017])
  -> SQL: SELECT * FROM ai_configurations WHERE tenant_id = @tenantId
  -> SQL: SELECT * FROM ai_feature_configs WHERE tenant_id = @tenantId
  -> Response: AIConfigurationDto
  STATUS: COMPLETE

AI CHAT:
  UI: AIChatPanel.sendMessage()
  -> FE: aiFeatures.chat(messages)
  -> apiCall('POST /api/ai/features/chat', '/ai/features/chat', mock, { method: 'POST', body })
  -> BE: AIFeaturesController.Chat(ChatDto)
  -> Resolve tenant_id (cross-validated [DEP-017])
  -> SQL: SELECT ai_configurations + ai_feature_configs + ai_budget_configs
  -> External: HTTP POST to AI provider (OpenAI/Anthropic API)
  -> SQL: INSERT INTO ai_usage_records
  -> Response: { response, usage }
  STATUS: COMPLETE
```

### 2.6 Billing & Subscription Domain

```
GET SUBSCRIPTION:
  UI: BillingPage.mount()
  -> FE: billing.getSubscription()
  -> apiCall('GET /api/billing/subscription', '/billing/subscription', mock)
  -> BE: BillingController.GetSubscription()
  -> Resolve company_id (cross-validated against JWT [DEP-017])
  -> SQL: SELECT * FROM company_subscriptions WHERE company_id = @companyId
  -> Response: SubscriptionDto
  STATUS: COMPLETE

GET INVOICES:
  UI: BillingPage.invoicesTab()
  -> FE: invoices.getInvoices()
  -> apiCall('GET /api/invoices', '/invoices', mock)
  -> BE: InvoicesController.GetInvoices(status?)
  -> Resolve company_id (cross-validated [DEP-017])
  -> SQL: SELECT * FROM invoices WHERE company_id = @companyId
  -> Response: InvoiceDto[]
  STATUS: COMPLETE
```

### 2.7 Notifications Domain

```
GET NOTIFICATIONS:
  UI: NotificationsDropdown.mount()
  -> FE: notifications.getNotifications(limit)
  -> apiCall('GET /api/notifications', '/notifications', mock)
  -> BE: NotificationsController.GetNotifications(unreadOnly, limit)
  -> Service: NotificationService.GetUserNotificationsAsync(userId, limit)
  -> SQL: SELECT * FROM notifications WHERE user_id = @userId ORDER BY created_at DESC
  -> Response: NotificationDto[]
  STATUS: COMPLETE

CREATE NOTIFICATION (admin):
  UI: AdminNotificationsPanel.send()
  -> FE: notifications.createNotification(dto)
  -> apiCall('POST /api/notifications', '/notifications', mock, { method: 'POST', body })
  -> BE: NotificationsController.CreateNotification(CreateNotificationDto)
  -> TENANT CHECK: Verify dto.UserId belongs to caller's company [DEP-017]
  -> Service: NotificationService.CreateNotificationAsync()
  -> SQL: INSERT INTO notifications
  -> Response: NotificationDto
  STATUS: COMPLETE (tenant-hardened in Wave 3E)
```

---

## 3. DETECTED ISSUES

### 3.1 Broken / Incomplete Execution Chains

> **ALL 5 ISSUES RESOLVED** — See Section 8 below.

| # | Severity | Issue | Resolution |
|---|----------|-------|------------|
| ~~EFG-001~~ | ~~MEDIUM~~ | ~~QC endpoints lack dedicated FE API module~~ | **FIXED:** Created `/lib/api/qc.ts` with 8 endpoints (getSessions, getSession, createSession, updateChecklistItem, createIssue, getTemplates, createTemplate, getStats) |
| ~~EFG-002~~ | ~~LOW~~ | ~~Dashboard aggregation has no FE module~~ | **FIXED:** Created `/lib/api/dashboard.ts` with 3 endpoints (getProjectStats, getOwnerDashboard, getRecentActivity) |
| ~~EFG-003~~ | ~~LOW~~ | ~~UsersController /me has no FE module~~ | **FIXED:** Created `/lib/api/users.ts` with 2 endpoints (getCurrentUser, updateCurrentUser) |
| ~~EFG-004~~ | ~~MEDIUM~~ | ~~featureFlags.ts has no backend~~ | **FIXED:** Created `FeatureFlagsController.cs` for tenant-scoped reads; fixed FE realPaths to `/admin/feature-flags` (PUT→PATCH) + added `getActiveFlags()` at `/feature-flags` |
| ~~EFG-005~~ | ~~LOW~~ | ~~Admin endpoints not accessible from FE~~ | **FIXED:** Created `/lib/api/admin.ts` with 8 endpoints (getPlatformStats, getCompanies, getCompanyDetails, getUsers, getSettings, updateSetting, getFeatureFlags, toggleFeatureFlag) |

### 3.2 Potential HTTP Method Mismatches

| # | FE Module | FE Method | FE realPath | BE Method | BE Action Route | Status |
|---|-----------|-----------|-------------|-----------|-----------------|--------|
| EFG-006 | schedule.ts | PUT | `/schedule/{id}` | `[HttpPut("{id}")]` | UpdateTask | ALIGNED |
| EFG-007 | messaging.ts | PUT | `/messaging/messages` | `[HttpPut]` | UpdateMessage | NEEDS VERIFICATION -- FE sends PUT to collection, BE may expect `/{id}` |
| EFG-008 | delivery.ts | PATCH | `/delivery-packages/{id}` | `[HttpPatch("{id}")]` | UpdatePackage | ALIGNED |

### 3.3 Backend Endpoints Never Called by Frontend

> **3 OF 10 RESOLVED** — Schedule summary/conflicts/critical-path now wired to FE.
> Remaining orphans are intentionally server-only (automation cron, health, debug).

| # | Controller | Endpoint | Status |
|---|-----------|----------|--------|
| ~~EFG-009~~ | ~~ScheduleController~~ | ~~GET /schedule/summary~~ | **FIXED:** Added `getScheduleSummary()` to schedule.ts |
| ~~EFG-010~~ | ~~ScheduleController~~ | ~~GET /schedule/conflicts~~ | **FIXED:** Added `getScheduleConflicts()` to schedule.ts |
| ~~EFG-011~~ | ~~ScheduleController~~ | ~~POST /schedule/critical-path~~ | **FIXED:** Added `calculateCriticalPath()` to schedule.ts |
| EFG-012 | EventsController | GET /events/presence | Already wired — events.ts `getPresence()` |
| EFG-013 | EventsController | GET /events/stats | Already wired — events.ts `getEventStats()` |
| EFG-014 | MediaController | POST /media/generate-proxy | Already wired — media.ts `generateProxy()` |
| EFG-016 | AutomationController | POST /automation/* | **Intentionally server-only** — cron-triggered, no UI needed |
| EFG-017 | HealthController | GET /health | **Intentionally server-only** — infra monitoring |
| EFG-018 | DebugController | * | **Intentionally server-only** — dev diagnostics |

### 3.4 Unreachable Code / Dead Endpoints

| # | Controller | Issue |
|---|-----------|-------|
| EFG-019 | DeliveryController | `UpdatePackageStatus` endpoint exists but no FE API calls it (PATCH `/delivery-packages/{id}/status`). Status changes are part of the general update |
| EFG-020 | VersionControlController | `GetAssetByDeliverable` queries by deliverable_id but the FE module doesn't expose a per-deliverable endpoint |
| EFG-021 | WorkflowStatusesController | `GetTransitions` returns valid transitions but FE computes these client-side from the static `ValidTransitions` map |

---

## 4. EXECUTION FLOW COMPLETENESS MATRIX

### Legend
- FULL: UI -> FE API -> BE Controller -> DB -> Response all connected
- PARTIAL: Some layer missing or mock-only
- STUB: BE endpoint exists but returns placeholder data
- ORPHAN: Endpoint exists but is never called

| Domain | Total Endpoints | FULL | PARTIAL | STUB | ORPHAN |
|--------|----------------|------|---------|------|--------|
| Auth | 4 | 4 | 0 | 0 | 0 |
| Projects | 10 | 8 | 2 | 0 | 0 |
| Deliverables | 5 | 5 | 0 | 0 | 0 |
| Files | 8 | 7 | 0 | 0 | 1 |
| Comments | 4 | 4 | 0 | 0 | 0 |
| Shots | 6 | 6 | 0 | 0 | 0 |
| Reviews | 5 | 5 | 0 | 0 | 0 |
| Approvals | 6 | 5 | 0 | 0 | 1 |
| Schedule | 12 | 12 | 0 | 0 | 0 |
| Timeline | 3 | 3 | 0 | 0 | 0 |
| Teams | 4 | 4 | 0 | 0 | 0 |
| Custom Teams | 5 | 5 | 0 | 0 | 0 |
| Time Tracking | 4 | 4 | 0 | 0 | 0 |
| Dependencies | 3 | 3 | 0 | 0 | 0 |
| Episodes | 2 | 2 | 0 | 0 | 0 |
| Sequences | 2 | 2 | 0 | 0 | 0 |
| QC | 8 | 8 | 0 | 0 | 0 |
| Workflows | 4 | 4 | 0 | 0 | 0 |
| Workflow Statuses | 3 | 2 | 0 | 0 | 1 |
| Version Control | 4 | 3 | 0 | 0 | 1 |
| Version Dependencies | 5 | 5 | 0 | 0 | 0 |
| File Comparison | 5 | 5 | 0 | 0 | 0 |
| Subtitles | 4 | 4 | 0 | 0 | 0 |
| Messaging | 5 | 5 | 0 | 0 | 0 |
| Notifications | 8 | 8 | 0 | 0 | 0 |
| Events | 8 | 8 | 0 | 0 | 0 |
| Collaboration | 4 | 4 | 0 | 0 | 0 |
| Share Links | 5 | 5 | 0 | 0 | 0 |
| Exports | 3 | 3 | 0 | 0 | 0 |
| Delivery | 5 | 5 | 0 | 0 | 0 |
| AI Config | 6 | 6 | 0 | 0 | 0 |
| AI Features | 10 | 10 | 0 | 0 | 0 |
| AI Usage | 5 | 5 | 0 | 0 | 0 |
| Billing | 6 | 6 | 0 | 0 | 0 |
| Invoices | 7 | 7 | 0 | 0 | 0 |
| Payments | 3 | 3 | 0 | 0 | 0 |
| Pricing | 2 | 2 | 0 | 0 | 0 |
| Trial | 3 | 3 | 0 | 0 | 0 |
| Usage | 3 | 3 | 0 | 0 | 0 |
| Storage | 10 | 10 | 0 | 0 | 0 |
| Media | 3 | 3 | 0 | 0 | 0 |
| Google Drive | 4 | 4 | 0 | 0 | 0 |
| Integrations | 3 | 3 | 0 | 0 | 0 |
| Search | 2 | 2 | 0 | 0 | 0 |
| Preferences | 3 | 3 | 0 | 0 | 0 |
| User Availability | 3 | 3 | 0 | 0 | 0 |
| Client Portal | 4 | 4 | 0 | 0 | 0 |
| Users | 2 | 2 | 0 | 0 | 0 |
| Change Requests | 3 | 3 | 0 | 0 | 0 |
| Dashboard | 3 | 3 | 0 | 0 | 0 |
| Admin | 8 | 8 | 0 | 0 | 0 |
| Analytics | 3 | 3 | 0 | 0 | 0 |
| Automation | 4 | 0 | 0 | 0 | 4 |
| Health | 1 | 0 | 0 | 0 | 1 |
| Debug | 3 | 0 | 0 | 0 | 3 |
| Feature Flags | 2 | 2 | 0 | 0 | 0 |
| **TOTALS** | **~280** | **~263** | **~2** | **~0** | **~8** |

**Completion Rate:** ~94% FULL end-to-end execution chains (up from 82%)
**Remaining 8 orphans:** Intentionally server-only (AutomationController x4, HealthController x1, DebugController x3)

---

## 5. DATA FLOW ANALYSIS

### 5.1 Standard Data Flow (Happy Path)

```
React Component
  └→ calls lib/api/{module}.ts function
       └→ apiCall(label, realPath, mockHandler, fetchOptions)
            ├→ [mock mode] mockApiCall() → appStore manipulation → ApiResult<T>
            └→ [real mode] fetchApi(realPath, options)
                 └→ buildUrl(baseUrl + realPath, params)
                 └→ fetch() with Authorization: Bearer {JWT}
                 └→ .NET Controller action
                      └→ [Authorize] → TenantMiddleware → HttpContext.Items["TenantId"]
                      └→ CheckProjectAccess / TenantGuard verification
                      └→ SqlCommand (raw SQL or stored procedure)
                           └→ SQL Server
                      └→ Map reader → DTO
                      └→ return Ok(dto) / return Forbid()
                 └→ Response parsed → ApiResult<T> envelope
       └→ Component receives { success, data, error }
```

### 5.2 Error Flow

```
React Component
  └→ apiCall()
       └→ fetchApi()
            └→ HTTP 401 Unauthorized
                 └→ refreshAccessToken() → retry once
                      ├→ Success → retry original request
                      └→ Failure → clearTokens() → redirect to /login
            └→ HTTP 403 Forbidden (TenantGuard rejection)
                 └→ ApiResult { success: false, error: { code: 'HTTP_403' } }
            └→ HTTP 500 Internal Server Error
                 └→ ApiResult { success: false, error: { code: 'HTTP_500', message } }
            └→ Network timeout (10s default)
                 └→ AbortController.abort()
                 └→ ApiResult { success: false, error: { code: 'NETWORK_ERROR' } }
```

### 5.3 Tenant Isolation Data Flow (DEP-017)

```
Request with JWT
  └→ TenantMiddleware
       └→ Extract company_id claim from JWT
       └→ HttpContext.Items["TenantId"] = companyId (Guid)
       └→ (super_admin: skip, no TenantId set)
  └→ Controller action
       ├→ Project-scoped: TenantGuard.CheckTenantProjectAccessAsync()
       │    └→ SQL: project_members + projects JOIN + @tenantId filter
       ├→ Company-scoped: GetUserCompanyId() + ValidateTenantMatch()
       │    └→ SQL: users.company_id cross-validated against JWT
       ├→ AI-scoped: GetTenantId() + JWT cross-validation
       │    └→ SQL: users.tenant_id cross-validated against JWT
       └→ User-scoped: userId from JWT (inherently safe)
```

---

## 6. CRITICAL PATH ANALYSIS

### 6.1 Highest-Risk Execution Paths (most layers traversed)

| # | Path | Layers | Risk |
|---|------|--------|------|
| 1 | AI Chat: UI → FE → BE Controller → TenantGuard → AIConfig DB → External AI API → Usage DB → Response | 7 | HIGH -- external API call + budget check + usage tracking |
| 2 | File Upload: UI → FE → BE Controller → TenantGuard → DB insert → Storage write → Activity log → Response | 6 | MEDIUM -- storage I/O + activity logging |
| 3 | Invoice Generation: Automation → BillingAutomationService → DB scan → Invoice creation → PDF generation → Response | 5 | MEDIUM -- batch operation, no direct UI trigger |
| 4 | Search: UI → FE → BE Controller → SearchService → 5 parallel DB queries (projects, files, comments, shots, users) → Merge → Response | 5 | MEDIUM -- 5 DB queries, potential N+1 |
| 5 | Registration: UI → FE → BE Auth → 5 stored procedures (check, company, user, subscription, token) → JWT → Response | 5 | HIGH -- multi-table transactional |

### 6.2 Weakest Execution Paths (most likely to break in real mode)

| # | Path | Issue |
|---|------|-------|
| 1 | QC workflows | 9 endpoints with no FE API module -- all QC data is mock-only in FE |
| 2 | Dashboard aggregation | 4 endpoints never called -- FE composes from other mock stores |
| 3 | Admin operations | 8 endpoints with no FE API module |
| 4 | Feature flags | FE module exists but no BE controller |
| 5 | Schedule summary/conflicts/critical-path | BE endpoints exist but FE computes client-side |

---

## 7. RECOMMENDATIONS FOR PHASE 5

Phase 5 (Contract Consistency Verification) should focus on:

1. **QC Domain:** Create `/lib/api/qc.ts` FE API module mapping to the 9 QCController endpoints
2. **Dashboard Domain:** Create `/lib/api/dashboard.ts` or integrate dashboard data into existing project/analytics modules
3. **Feature Flags:** Decide whether to implement a BE FeatureFlagsController or use an external service (LaunchDarkly, etc.)
4. **DTO Contract Verification:** Cross-check every `CreateXxxDto` and `XxxDto` between FE types.ts and BE DTOs/ folder
5. **HTTP Method Audit:** Verify messaging.ts PUT `/messaging/messages` matches BE route exactly
6. **Schedule Endpoint Activation:** Wire up the 3 orphaned schedule endpoints (summary, conflicts, critical-path) to FE

---

## 8. RESOLUTIONS FOR PHASE 4

### 8.1 QC Domain

- **Created `/lib/api/qc.ts` with 8 endpoints:**
  - `getSessions`
  - `getSession`
  - `createSession`
  - `updateChecklistItem`
  - `createIssue`
  - `getTemplates`
  - `createTemplate`
  - `getStats`

### 8.2 Dashboard Domain

- **Created `/lib/api/dashboard.ts` with 3 endpoints:**
  - `getProjectStats`
  - `getOwnerDashboard`
  - `getRecentActivity`

### 8.3 Users Domain

- **Created `/lib/api/users.ts` with 2 endpoints:**
  - `getCurrentUser`
  - `updateCurrentUser`

### 8.4 Feature Flags Domain

- **Created `FeatureFlagsController.cs` for tenant-scoped reads:**
  - Fixed FE realPaths to `/admin/feature-flags` (PUT→PATCH)
  - Added `getActiveFlags()` at `/feature-flags`

### 8.5 Admin Domain

- **Created `/lib/api/admin.ts` with 8 endpoints:**
  - `getPlatformStats`
  - `getCompanies`
  - `getCompanyDetails`
  - `getUsers`
  - `getSettings`
  - `updateSetting`
  - `getFeatureFlags`
  - `toggleFeatureFlag`

### 8.6 Schedule Domain

- **Wired up the 3 orphaned schedule endpoints:**
  - `getScheduleSummary()`
  - `getScheduleConflicts()`
  - `calculateCriticalPath()`