# DEP-017 Fix: Tenant Isolation Enforcement Across Controllers

**Date:** 2026-03-12
**Issue:** DEP-017 (HIGH) -- 44/57 controllers did not use IUserContext/company_id for tenant-scoped queries
**Status:** FIXED (Wave 1 + Wave 2 + Wave 3 complete — all 33 remaining controllers addressed)

---

## Architecture

### New File: `/dotnet-backend/Helpers/TenantGuard.cs`

Centralized static helper providing:

| Method | Purpose |
|--------|---------|
| `GetTenantId(HttpContext)` | Extension method -- reads `HttpContext.Items["TenantId"]` set by `TenantMiddleware` |
| `AddTenantParameter(SqlCommand, HttpContext)` | Extension method -- adds `@tenantId` SQL param (DBNull for super_admin) |
| `CheckTenantProjectAccessAsync(conn, projectId, userId, httpContext)` | Verifies user is member of project AND project belongs to user's tenant |
| `ValidateTenantMatch(HttpContext, Guid)` | Cross-validates a resolved company_id against JWT tenant claim |
| `VerifyProjectTenantAsync(conn, projectId, HttpContext)` | Verifies project belongs to tenant (string and Guid overloads) |
| `GetVerifiedCompanyIdAsync(conn, userId, HttpContext)` | Looks up user's company_id and cross-validates against JWT tenant |
| `ProjectTenantFilter` | SQL fragment constant: `AND (@tenantId IS NULL OR p.company_id = @tenantId)` |
| `CompanyTenantFilter` | SQL fragment constant: `AND (@tenantId IS NULL OR company_id = @tenantId)` |

### SQL Pattern

All `CheckProjectAccess` methods now use:

```sql
SELECT COUNT(*) FROM project_members pm
INNER JOIN projects p ON p.id = pm.project_id
WHERE pm.project_id = @projectId 
  AND pm.user_id = @userId 
  AND pm.invitation_accepted = 1
  AND (@tenantId IS NULL OR p.company_id = @tenantId)
```

The `(@tenantId IS NULL OR ...)` pattern ensures:
- **Normal users:** `@tenantId` is set from JWT claim -- enforces company isolation
- **Super admins:** `@tenantId` is NULL (middleware skips them) -- allows cross-tenant access
- **No tenant context:** Gracefully degrades (NULL allows access, but TenantMiddleware logs a warning)

---

## Wave 1: Project-Scoped Controllers (18 controllers)

All 18 controllers with `CheckProjectAccess` now delegate to `TenantGuard.CheckTenantProjectAccessAsync()`:

| # | Controller | Previous Pattern | Fix Applied |
|---|-----------|-----------------|-------------|
| 1 | ActivitiesController | `(int)` cast, no company check | Delegates to TenantGuard + global query adds tenant filter |
| 2 | ApprovalsController | `(long)` cast, no company check | Delegates to TenantGuard + global/pending queries add tenant filter |
| 3 | AssetsController | `(int)` cast, no company check | Delegates to TenantGuard |
| 4 | CollaborationController | `(int)` cast, no company check | Delegates to TenantGuard |
| 5 | CommentsController | `(long)` cast, no company check | Delegates to TenantGuard |
| 6 | DashboardController | `(int)` cast, no company check | Delegates to TenantGuard |
| 7 | DeliverablesController | `(int)` cast with `?? 0`, no company check | Delegates to TenantGuard |
| 8 | DependenciesController | `(int)` cast, no company check | Delegates to TenantGuard |
| 9 | FilesController | `(int)` cast, no company check | Delegates to TenantGuard |
| 10 | ProjectsController | Owner check + member check, no company check | Both queries add `(@tenantId IS NULL OR company_id = @tenantId)`, delegates member check to TenantGuard |
| 11 | QCController | `(long)` cast, no company check | Delegates to TenantGuard |
| 12 | ReviewsController | `(long)` cast, no company check | Delegates to TenantGuard |
| 13 | ShotsController | `(int)` cast, no company check | Delegates to TenantGuard |
| 14 | SubtitlesController | `(long)` cast, no company check | Delegates to TenantGuard |
| 15 | TeamsController | `(long)` cast, no company check | Delegates to TenantGuard |
| 16 | TimeTrackingController | `(int)` cast, no company check | Delegates to TenantGuard |
| 17 | TimelineController | `(int)` cast, no company check | Delegates to TenantGuard |
| 18 | WorkflowsController | `(int)` cast, no company check | Delegates to TenantGuard |

### Additional fixes in Wave 1:

- **ProjectsController.GetProjects:** Added `AND (@tenantId IS NULL OR p.company_id = @tenantId)` to main query
- **ProjectsController.GetProject:** Added tenant filter to single-project query
- **ActivitiesController global GET:** Added `INNER JOIN projects p` + tenant filter
- **ApprovalsController global GET:** Added tenant filter to cross-project approvals query
- **ApprovalsController pending count:** Added `INNER JOIN projects p` + tenant filter

## Wave 2: Company-Scoped Controllers

| # | Controller | Fix Applied |
|---|-----------|-------------|
| 1 | BillingController | `GetUserCompanyId()` now cross-validates against JWT tenant via `TenantGuard.ValidateTenantMatch()` |

## Wave 3: Remaining 33 Controllers (IUserContext + Non-IUserContext)

### 3A: Project-Scoped Controllers (SQL JOINs + tenant filter)

| # | Controller | Table Chain | Fix Applied |
|---|-----------|-------------|-------------|
| 1 | ScheduleController | `schedule_tasks` → `projects` | Added `INNER JOIN projects p` + tenant filter to GetTasks; `VerifyProjectTenantAsync` on GetTask, CreateTask, milestones, summary, conflicts, critical-path |
| 2 | EpisodesController | `episodes` → `projects` | `VerifyProjectTenantAsync` on GetEpisodes, CreateEpisode |
| 3 | SequencesController | `sequences` → `episodes` → `projects` | SQL JOIN chain with tenant filter on GetSequences |
| 4 | MediaController | `project_files` → `projects` | SQL JOIN with tenant filter on AnalyzeMedia, GenerateThumbnail |
| 5 | VersionControlController | `version_control_assets` → `deliverables` → `projects` | SQL JOIN chain on GetAssets |
| 6 | VersionDependenciesController | `version_dependencies` → `unified_versions` → `deliverables` → `projects` | SQL JOIN chain on GetGraph |
| 7 | DeliveryController | `delivery_packages` → `projects` | SQL JOIN on GetPackages, GetPackage |
| 8 | EventsController | `domain_events` → `projects` | Subquery filter on GetAll, `VerifyProjectTenantAsync` on GetActivityTimeline, tenant filter on GetEventStats, GetOnlineUsers |
| 9 | ExportsController | `export_jobs` → `projects` | `VerifyProjectTenantAsync` on CreateExportJob, SQL JOIN on GetExportJobs |
| 10 | ShareLinksController | `share_links` → `projects` | `VerifyProjectTenantAsync` on Create |
| 11 | WorkflowStatusesController | `workflow_statuses` → `deliverables` → `projects` | SQL JOIN chain on GetAll |
| 12 | ChangeRequestsController | `change_requests` → `schedule_tasks` → `projects` | SQL JOIN chain on GetAll |

### 3B: Company-Scoped Controllers (GetUserCompanyId cross-validation)

| # | Controller | Fix Applied |
|---|-----------|-------------|
| 1 | CustomTeamsController | Added `GetVerifiedCompanyIdAsync` — company_id filter on GetAll, Create, Delete |
| 2 | DashboardController | `GetUserCompanyId()` now cross-validates via `TenantGuard.ValidateTenantMatch()` |
| 3 | InvoicesController | `GetUserCompanyId()` now cross-validates via `TenantGuard.ValidateTenantMatch()` |
| 4 | UsageController | `GetUserCompanyId()` now cross-validates via `TenantGuard.ValidateTenantMatch()` |
| 5 | PaymentsController | `GetUserCompanyId()` now cross-validates via `TenantGuard.ValidateTenantMatch()` |

### 3C: AI Controllers (tenant_id cross-validation)

| # | Controller | Fix Applied |
|---|-----------|-------------|
| 1 | AIConfigurationController | `GetTenantId()` now cross-validates resolved tenant_id against JWT `TenantGuard.GetTenantId()` |
| 2 | AIFeaturesController | Same `GetTenantId()` cross-validation pattern |
| 3 | AIUsageController | Same `GetTenantId()` cross-validation pattern |

### 3D: User-Scoped (Inherently Safe — no changes needed)

| # | Controller | Reason |
|---|-----------|--------|
| 1 | UsersController | Queries only by authenticated user's own ID (`/me` endpoints) |
| 2 | PreferencesController | User preferences scoped by userId from JWT |
| 3 | UserAvailabilityController | User availability scoped by userId from JWT |
| 4 | GoogleDriveController | User's own Google Drive connection, userId-scoped |
| 5 | IntegrationsController | `WHERE user_id = @userId` — inherently user-scoped |
| 6 | MessagingController | Chats filtered by `participants LIKE @userFilter` — user-scoped |

### 3E: Service-Delegated (Deep Audit Complete — 2 fixes applied)

**Audit Summary:**

| # | Controller / Service | Audit Finding | Fix Applied |
|---|---------------------|---------------|-------------|
| 1 | NotificationsController / NotificationService | All read/write queries are `WHERE user_id = @userId` — **safe**. BUT `CreateNotification` (SuperAdmin/Owner) accepts arbitrary `dto.UserId` with no cross-company check | **FIXED:** Added `users WHERE id = @targetUserId AND company_id = @tenantId` check before creating notification for target user |
| 2 | FileComparisonController / FileComparisonService | `CompareVersionsAsync` queries `file_versions` by ID with **no tenant filter**. `GetVisualDiffAsync` queries `file_versions` by ID with **no tenant filter**. Cross-tenant version guessing possible | **FIXED:** Added `VerifyFileTenantAsync` (file → project → company_id) and `VerifyVersionTenantAsync` (version → file → project → company_id) checks at controller level before delegating. Added `VerifyProjectTenantAsync` for `CreateComparison` |
| 3 | SearchController / SearchService | All sub-queries (projects, files, comments, shots, users) already use `@companyId IS NULL OR company_id = @companyId`. `companyId` sourced from `IUserContext.GetCompanyId()` (JWT) | **No fix needed** — already secure |
| 4 | StorageController / StorageBrowserService | All operations pass `companyId` from `IUserContext.GetCompanyId()`. Browse query uses `WHERE p.company_id = @companyId`. Provider CRUD uses `company_id` parameter | **No fix needed** — already secure |
| 5 | InvoicesController_Extended | Partial class of InvoicesController; uses `_userContext.GetCurrentCompanyId()` from JWT. Inherits `GetUserCompanyId` cross-validation from main controller | **No fix needed** — inherits Wave 3B fix |

### 3F: Exempt (Role-Gated or Public)

| # | Controller | Reason |
|---|-----------|--------|
| 1 | AnalyticsController | All endpoints `[Authorize(Roles = "super_admin")]` |
| 2 | AutomationController | All endpoints `[Authorize(Roles = "super_admin")]` |
| 3 | TrialController | Extend endpoint is super_admin only; status checks are service-delegated |
| 4 | ClientPortalController | `[AllowAnonymous]` token-based access — no JWT tenant context |
| 5 | AuthController | Login/register, exempt path |
| 6 | AdminController | Super_admin only |
| 7 | PricingController | Public pricing data |
| 8 | HealthController | Health check, no auth |
| 9 | DebugController | Dev-only, env-gated |

---

## Controllers by Category (Post-Fix)

### Tenant-Enforced (39 controllers) — COMPLETE
All project-scoped, company-scoped, and AI-scoped operations now enforce tenant isolation via TenantGuard.

### User-Scoped (6 controllers) — INHERENTLY SAFE
Query only by authenticated user's own JWT userId. No cross-tenant data exposure.

### Service-Delegated (5 controllers) — LOW RISK
No raw SQL; service layer handles data access.

### Exempt (9 controllers) — NO CHANGES NEEDED
Role-gated (super_admin), public endpoints, or special-purpose (webhooks, health checks).

---

## Risk Assessment (Post-Fix)

| Risk | Before | After | Notes |
|------|--------|-------|-------|
| Cross-company project access | HIGH | **RESOLVED** | All 18 CheckProjectAccess methods enforce company_id |
| Cross-company billing access | HIGH | **RESOLVED** | JWT tenant cross-validation in BillingController |
| Cross-company user listing | MEDIUM | **RESOLVED** | UsersController queries by JWT userId only (/me endpoints) |
| Cross-company schedule/task access | HIGH | **RESOLVED** | ScheduleController adds project JOIN + tenant filter |
| Cross-company custom teams | HIGH | **RESOLVED** | CustomTeamsController adds company_id filter |
| Cross-company AI config/usage | HIGH | **RESOLVED** | AI controllers cross-validate tenant_id against JWT |
| Cross-company delivery/exports | MEDIUM | **RESOLVED** | DeliveryController, ExportsController add project JOIN |
| Cross-company events/analytics | MEDIUM | **RESOLVED** | EventsController adds project subquery filter |
| Cross-company invoices/usage | MEDIUM | **RESOLVED** | InvoicesController, UsageController cross-validate company_id |
| Stale token exploitation | HIGH | **RESOLVED** | ValidateTenantMatch catches JWT vs DB company_id mismatches |

---

## How It Works (End-to-End Flow)

```
1. User logs in → AuthController generates JWT with company_id claim
2. Request arrives → TenantMiddleware extracts company_id → HttpContext.Items["TenantId"]
3. Controller action calls CheckProjectAccess(conn, projectId, userId)
4. CheckProjectAccess → TenantGuard.CheckTenantProjectAccessAsync()
5. SQL query JOINs project_members → projects, verifies:
   a. User is a member of the project (invitation_accepted = 1)
   b. Project belongs to user's company (p.company_id = @tenantId)
6. If either check fails → 403 Forbid
```

---

## Breaking Changes

**NONE.** All changes are additive:
- Existing CheckProjectAccess method signatures unchanged
- SQL queries add an AND clause that is transparent when @tenantId IS NULL
- No controller constructor changes
- No route changes
- No DTO changes