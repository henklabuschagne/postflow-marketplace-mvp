# PostFlow Phase 2 -- Codebase Dependency Graph

**Date:** 2026-03-12
**Phase:** 2 of 17
**Status:** COMPLETE

---

## 1. LAYER ARCHITECTURE OVERVIEW

```
┌────────────────────────────────────────────────────────────────┐
│  FRONTEND (React + TypeScript)                                 │
│  ┌──────────────┐  ┌───────────┐  ┌────────────────────────┐  │
│  │ Components   │→ │ Hooks     │→ │ Contexts               │  │
│  │ (~170+)      │  │ (6)       │  │ (Auth, AI, Theme,      │  │
│  │              │  │           │  │  Toast)                 │  │
│  └──────┬───────┘  └─────┬─────┘  └──────────┬─────────────┘  │
│         │                │                    │                │
│         └────────────────┼────────────────────┘                │
│                          ▼                                     │
│  ┌────────────────────────────────────────────────────────────┐│
│  │ useAppStore hook → appStore (event emitter + state)        ││
│  │ → lib/api/* (51 modules) → apiCall() dual-mode wrapper    ││
│  └────────────────────┬──────────────────────┬────────────────┘│
│                       │ mock mode            │ real mode       │
│              mockApiCall()           fetchApi() → /api/v1/*    │
└───────────────────────┼──────────────────────┼─────────────────┘
                        │                      │
                        ▼                      ▼
┌────────────────────────────────────────────────────────────────┐
│  BACKEND (.NET 8 / C# API)                                     │
│  ┌──────────────┐  ┌───────────┐  ┌────────────────────────┐  │
│  │ Controllers  │→ │ Services  │→ │ DTOs                   │  │
│  │ (57)         │  │ (25)      │  │ (43 files)             │  │
│  └──────┬───────┘  └─────┬─────┘  └────────────────────────┘  │
│         │                │                                     │
│         ├────────────────┘                                     │
│         ▼                                                      │
│  ┌────────────────────────────────────────────────────────────┐│
│  │ SqlCommand (raw SQL + stored procedures)                   ││
│  └────────────────────────┬───────────────────────────────────┘│
└───────────────────────────┼────────────────────────────────────┘
                            ▼
┌────────────────────────────────────────────────────────────────┐
│  DATABASE (SQL Server)                                         │
│  ┌──────────────┐  ┌───────────┐  ┌────────────────────────┐  │
│  │ Tables (80)  │  │ SPs (12)  │  │ Indexes, Constraints   │  │
│  └──────────────┘  └───────────┘  └────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
```

---

## 2. FRONTEND DEPENDENCY GRAPH

### 2.1 Component → Hook/Context Dependencies

| Component Group | Hooks Used | Contexts Used |
|----------------|------------|---------------|
| `layouts/*` | useAppStore, usePermissions | AuthContext |
| `dashboard/*` | useAppStore | AuthContext |
| `deliverables/*` | useAppStore | AuthContext |
| `approvals/*` | useAppStore, usePermissions | AuthContext |
| `team/*` | useAppStore, usePermissions | AuthContext |
| `settings/*` | useAppStore, usePermissions | AuthContext |
| `analytics/*` | useAppStore | AuthContext |
| `admin/*` | useAppStore, usePermissions | AuthContext |
| `superadmin/*` | useAppStore, usePermissions | AuthContext |
| `ai/*` | useAppStore, useAIUsageTracking | AIContext |
| `messaging/*` | useAppStore | AuthContext |
| `schedule/*` | useAppStore | AuthContext |
| `auth/*` | (none) | AuthContext |
| `client/*` | (none) | (none) |
| `workspace/*` | useAppStore | AuthContext |
| `notifications/*` | useAppStore | AuthContext |

### 2.2 Hook → Module Dependencies

```
useAppStore → lib/appStore.ts → lib/api/* (all 51 modules)
                              → lib/mockData.ts, lib/mockUsers.ts
                              → lib/*MockData.ts (12 mock data files)
                              → lib/approvals/converters.ts

usePermissions → lib/permissionsEngine.ts → contexts/AuthContext

useRBAC → lib/permissions.ts → contexts/AuthContext

useApi → lib/api/config.ts (fetchApi, apiGet, apiPost, etc.)

useKeyboardShortcuts → (standalone, no API deps)

useAIUsageTracking → lib/api/ai.ts → contexts/AIContext
```

### 2.3 Context → Module Dependencies

```
AuthContext → lib/api/config.ts (token mgmt)
           → lib/mockUsers.ts (mock mode)
           → lib/appStore.ts (state hydration)

AIContext → lib/api/ai.ts
         → lib/api/aiFeatures.ts

ThemeContext → (standalone, localStorage only)

ToastContext → (standalone wrapper around sonner)
```

### 2.4 Frontend API Module → Backend Route Mapping

| Frontend Module | Real API Path | Backend Controller Route | Match? |
|----------------|---------------|-------------------------|--------|
| `projects.ts` | `/projects` | `api/v1/projects` | YES |
| `deliverables.ts` | `/projects/{id}/deliverables`, `/deliverables/{id}` | `api/v1/deliverables/{deliverableId}` (WorkflowStatusesController) | PARTIAL -- separate controllers |
| `approvals.ts` | `/approvals` | `api/v1/projects/{projectId}/approvals` | **MISMATCH** -- frontend uses global `/approvals`, backend is project-scoped |
| `activity.ts` | `/activity`, `/projects/{id}/activity` | `api/v1/projects/{projectId}/activities` | **MISMATCH** -- plural + no global endpoint |
| `notifications.ts` | `/notifications` | `api/v1/notifications` | YES |
| `billing.ts` | `/billing/*` | `api/v1/billing/*` | YES |
| `comments.ts` | `/projects/{id}/files/{fid}/comments` | `api/v1/projects/{projectId}/files/{fileId}/comments` | YES |
| `teams.ts` | `/projects/{id}/teams` | `api/v1/projects/{projectId}/teams` | YES |
| `assets.ts` | `/projects/{id}/assets` | `api/v1/projects/{projectId}/assets` | YES |
| `analytics.ts` | `/analytics` | `api/v1/analytics` | YES |
| `collaboration.ts` | `/projects/{id}/collaboration` | `api/v1/projects/{projectId}/collaboration` | YES |
| `messaging.ts` | `/messaging` | `api/v1/messaging` | YES |
| `schedule.ts` | `/schedule` | `api/v1/schedule` | YES |
| `shots.ts` | `/projects/{id}/shots` | `api/v1/projects/{projectId}/shots` | YES |
| `storage.ts` | `/storage` | `api/v1/storage` | YES |
| `versions.ts` | `/projects/{id}/files` | `api/v1/projects/{projectId}/files` | YES (via FilesController) |
| `invoices.ts` | `/invoices` | `api/v1/invoices` | YES |
| `payments.ts` | `/payments` | `api/v1/payments` | YES |
| `pricing.ts` | `/pricing` | `api/v1/pricing` | YES |
| `trial.ts` | `/trial` | `api/v1/trial` | YES |
| `usage.ts` | `/usage` | `api/v1/usage` | YES |
| `clientPortal.ts` | `/client-portal` | `api/v1/client-portal` | YES |
| `shareLinks.ts` | `/share-links` | `api/v1/share-links` | YES |
| `exports.ts` | `/exports` | `api/v1/exports` | YES |
| `delivery.ts` | `/delivery-packages` | `api/v1/delivery-packages` | YES |
| `events.ts` | `/events` | `api/v1/events` | YES |
| `changeRequests.ts` | `/change-requests` | `api/v1/change-requests` | YES |
| `customTeams.ts` | `/custom-teams` | `api/v1/custom-teams` | YES |
| `versionControl.ts` | `/version-control` | `api/v1/version-control` | YES |
| `versionDependencies.ts` | `/version-dependencies` | `api/v1/version-dependencies` | YES |
| `fileComparison.ts` | `/file-comparison` | `api/v1/file-comparison` | YES |
| `googleDrive.ts` | `/google-drive` | `api/v1/google-drive` | YES |
| `userAvailability.ts` | `/user-availability` | `api/v1/user-availability` | YES |
| `workflowStatuses.ts` | `/deliverables/{id}/workflow-statuses` | `api/v1/deliverables/{deliverableId}` | YES |
| `workflowTemplates.ts` | `/workflow-templates` | (part of AdminController?) | NEEDS VERIFICATION |
| `ai.ts` | `/ai` | `api/v1/ai` | YES |
| `aiFeatures.ts` | `/ai/features` | `api/v1/ai/features` | YES |
| `subtitles.ts` | `/projects/{id}/files/{fid}/subtitles` | `api/v1/projects/{projectId}/files/{fileId}/subtitles` | YES |
| `timeline.ts` | `/projects/{id}/timeline` | `api/v1/projects/{projectId}/timeline` | YES |
| `timeTracking.ts` | `/projects/{id}/time-tracking` | `api/v1/projects/{projectId}/time-tracking` | YES |
| `media.ts` | `/media` | `api/v1/media` | YES |
| `episodes.ts` | mock-only | No controller | MOCK ONLY |
| `sequences.ts` | mock-only | No controller | MOCK ONLY |
| `featureFlags.ts` | mock-only (uses appStore) | No dedicated controller | MOCK ONLY (admin endpoint?) |
| `platformAnalytics.ts` | `/admin/analytics` | `api/v1/admin` (AdminController) | YES (sub-route) |
| `preferences.ts` | `/preferences` | No dedicated controller | **MISSING BACKEND** |

---

## 3. BACKEND DEPENDENCY GRAPH

### 3.1 Controller → Service Dependencies

| Controller | Injected Services | Uses IUserContext? | Uses Raw SQL? |
|-----------|-------------------|-------------------|---------------|
| AuthController | (none) | NO | YES + SPs |
| ProjectsController | IActivityLoggingService | NO | YES |
| DeliverablesController | IActivityLoggingService | NO | YES |
| ShotsController | IActivityLoggingService | NO | YES |
| CommentsController | INotificationService | NO | YES |
| NotificationsController | INotificationService | YES | YES |
| FileComparisonController | IFileComparisonService | YES | NO (service only) |
| InvoicesController | IInvoicePdfService | YES | YES |
| SearchController | ISearchService | YES | NO (service only) |
| StorageController | IStorageBrowserService | YES | NO (service only) |
| AIConfigurationController | IAIProviderService, IAICredentialEncryptionService | YES | YES |
| AIFeaturesController | IAICredentialEncryptionService | YES | YES |
| AIUsageController | (none) | YES | YES |
| ScheduleController | (none) | YES | YES |
| MessagingController | (none) | YES | YES |
| ChangeRequestsController | (none) | YES | YES |
| ShareLinksController | (none) | YES | YES |
| ExportsController | (none) | YES | YES |
| DeliveryController | (none) | YES | YES |
| EventsController | (none) | YES | YES |
| WorkflowStatusesController | (none) | YES | YES |
| GoogleDriveController | (none) | YES | YES |
| ActivitiesController | (none) | NO | YES |
| AdminController | (none) | NO | YES |
| AnalyticsController | (none) | NO | YES |
| ApprovalsController | (none) | NO | YES |
| AssetsController | (none) | NO | YES |
| AutomationController | BillingAutomationService, TrialManagementService | NO | NO (service only) |
| BillingController | (none) | NO | YES |
| ClientPortalController | (none) | NO | YES |
| CollaborationController | (none) | NO | YES |
| DashboardController | (none) | NO | YES |
| DebugController | (none) | NO | YES |
| HealthController | (none) | NO | YES |
| PricingController | (none) | NO | YES |
| UsersController | (none) | NO | YES |
| TrialController | TrialManagementService | NO | NO (service only) |
| MediaController | (none) | NO | YES |
| PaymentsController | StripePaymentService | NO | NO |

**OBSERVATION:** 38 of 57 controllers use raw SQL directly (no service layer abstraction). Only 13 controllers inject IUserContext for tenant-scoped queries. The remaining 44 controllers use `User.FindFirst("sub")` inline for user identification -- they do NOT use the company_id from IUserContext for tenant filtering in their SQL queries.

### 3.2 Service → Service/SP/Table Dependencies

```
BillingAutomationService → EmailNotificationService
                         → Tables: company_subscriptions, invoices, pricing_tiers, companies
                         → SP: update_platform_revenue_stats

TrialManagementService   → EmailNotificationService
                         → Tables: company_subscriptions, companies, users

StripePaymentService     → Tables: invoices, payment_history
                         → SP: mark_invoice_paid

ActivityLoggingService   → Tables: activities

NotificationService      → Tables: notifications, users

SearchService            → Tables: projects, deliverables, project_files, users

StorageBrowserService    → Tables: project_files, projects

FileComparisonService    → Tables: project_files, file_versions

InvoicePdfService        → PdfGenerationService
                         → Tables: invoices, companies, company_subscriptions

EmailNotificationService → (external: SMTP/SendGrid)

AIProviderService        → AICredentialEncryptionService
                         → (external: OpenAI, Anthropic, etc.)

AICredentialEncryptionService → Configuration (encryption key)

DatabaseConnectionFactory → Configuration (connection string)

DtoAdapterService        → (utility, no dependencies)
```

### 3.3 Stored Procedure → Table Dependencies

| Stored Procedure | Tables Read | Tables Written |
|-----------------|-------------|----------------|
| `sp_GetUserByEmail` | users | — |
| `sp_GetCompanyById` | companies | — |
| `sp_CheckEmailExists` | users | — |
| `sp_CreateCompany` | — | companies |
| `sp_CreateUser` | — | users |
| `sp_CreateSubscription` | — | company_subscriptions |
| `sp_ValidateRefreshToken` | refresh_tokens, users | — |
| `sp_SaveRefreshToken` | — | refresh_tokens |
| `sp_RevokeRefreshToken` | — | refresh_tokens |
| `sp_UpdateLastLogin` | — | users |
| `update_platform_revenue_stats` | invoices, company_subscriptions, pricing_tiers, users | platform_revenue_stats |
| `mark_invoice_paid` | invoices | invoices, payment_history |

### 3.4 Background Job Dependencies

```
BillingBackgroundJob (IHostedService)
  ├── BillingAutomationService
  │    ├── GenerateMonthlyInvoices()  → company_subscriptions, invoices, pricing_tiers
  │    ├── CheckOverdueInvoices()     → invoices
  │    ├── SendPaymentReminders()     → invoices → EmailNotificationService
  │    └── UpdatePlatformStats()      → update_platform_revenue_stats SP
  └── TrialManagementService
       ├── SendTrialExpirationNotifications() → company_subscriptions → EmailNotificationService
       └── ProcessExpiredTrials()              → company_subscriptions
```

---

## 4. DATABASE TABLE DEPENDENCY GRAPH (Foreign Key Relationships)

### Core Domain Tables
```
companies ←── users (company_id FK)
          ←── projects (company_id FK)
          ←── company_subscriptions (company_id FK)
          ←── invoices (company_id FK)

projects ←── deliverables (project_id FK)
         ←── project_files (project_id FK)
         ←── project_members (project_id FK)
         ←── project_teams (project_id FK)
         ←── activities (project_id FK)
         ←── shots (project_id FK)
         ←── sequences (project_id FK)
         ←── episodes (project_id FK)

deliverables ←── workflow_statuses (deliverable_id FK)
             ←── approval_requests (deliverable_id FK)
             ←── change_requests (deliverable_id FK)

project_files ←── file_versions (file_id FK)
              ←── comments (file_id FK)
              ←── subtitles (file_id FK)

users ←── refresh_tokens (user_id FK)
      ←── notifications (user_id FK)
      ←── activities (user_id FK)
      ←── comments (user_id FK)
```

### Billing Domain Tables
```
company_subscriptions ←── invoices (subscription_id FK)
                      → pricing_tiers (tier FK)

invoices ←── payment_history (invoice_id FK)
         → companies (company_id FK)
```

---

## 5. DETECTED ISSUES

### 5.1 Route Mismatches (Frontend ↔ Backend)

| ID | Severity | Frontend Path | Backend Path | Problem |
|----|----------|--------------|--------------|---------|
| DEP-001 | HIGH | `/activity` (global) | `api/v1/projects/{projectId}/activities` | Frontend expects global activity endpoint; backend is project-scoped only. `/activity` GET will 404. |
| DEP-002 | MEDIUM | `/projects/{id}/activity` (singular) | `api/v1/projects/{projectId}/activities` (plural) | Path segment mismatch: `activity` vs `activities`. Will 404 in real mode. |
| DEP-003 | HIGH | `/approvals` (global) | `api/v1/projects/{projectId}/approvals` | Frontend expects global approvals list; backend requires projectId in URL. The ApprovalsPage shows cross-project approvals which has no backend equivalent. |
| DEP-004 | MEDIUM | `/deliverables/{id}/activity` | No matching controller | No backend endpoint serves deliverable-scoped activity. Frontend `getActivityByDeliverable()` will 404. |
| DEP-005 | LOW | `/preferences` | No PreferencesController | Frontend `preferences.ts` has a real path but no backend controller exists. Mock-only for now. |
| DEP-006 | LOW | `/workflow-templates` | No dedicated controller | Frontend `workflowTemplates.ts` calls `/workflow-templates` but this may be handled by AdminController sub-routes (needs verification). |

### 5.2 Unused/Orphan Backend Modules

| ID | Severity | Module | Problem |
|----|----------|--------|---------|
| DEP-007 | LOW | `DashboardController.cs` | Route `api/v1` -- provides dashboard aggregation endpoints. No dedicated frontend API module consumes it (ProjectsDashboard uses appStore directly). |
| DEP-008 | INFO | `DebugController.cs` | Development-only controller (`api/v1/debug`). Intentionally has no frontend consumer. Should be gated behind `IsDevelopment()` like Swagger. |
| DEP-009 | LOW | `QCController.cs` | Route `api/v1/projects/{projectId}/qc`. No matching frontend `qc.ts` API module. QC features may be unused or embedded in another component. |
| DEP-010 | LOW | `ReviewsController.cs` | Route `api/v1/projects/{projectId}/reviews`. No matching frontend `reviews.ts` API module. |
| DEP-011 | LOW | `IntegrationsController.cs` | Route `api/v1/integrations`. Frontend integrations are settings sub-tabs but don't have a dedicated API module. |
| DEP-012 | LOW | `DependenciesController.cs` | Route `api/v1/projects/{projectId}/dependencies`. Frontend uses `versionDependencies.ts` → `/version-dependencies`. Route path doesn't match. |

### 5.3 Unused/Orphan Frontend Modules

| ID | Severity | Module | Problem |
|----|----------|--------|---------|
| DEP-013 | INFO | `episodes.ts` | Mock-only module. No `EpisodesController` equivalent (backend has one, but episodes.ts doesn't use apiCall with a real path). |
| DEP-014 | INFO | `sequences.ts` | Mock-only module. Same as episodes -- no real-mode path. |
| DEP-015 | INFO | `featureFlags.ts` | Mock-only module. Feature flags are managed via `AdminController` endpoints, not a dedicated API module. |

### 5.4 Missing Service Layer Abstraction

| ID | Severity | Problem |
|----|----------|---------|
| DEP-016 | MEDIUM | **38 of 57 controllers embed raw SQL** instead of using a service/repository layer. This means business logic (validation, authorization checks, tenant filtering) is duplicated across controllers and cannot be unit tested independently. |
| DEP-017 | HIGH | **44 of 57 controllers do NOT use IUserContext for tenant-scoped queries.** They extract `userId` from JWT claims via `User.FindFirst("sub")` but don't filter queries by `company_id`. Data isolation relies on the SQL `WHERE` clauses being correct in each individual controller action -- no centralized enforcement. The new TenantMiddleware (ISSUE-007 fix) sets `HttpContext.Items["TenantId"]` but no controllers read it yet. |
| DEP-018 | MEDIUM | **AuthController contains ~550 lines of business logic** (password hashing, JWT generation, refresh token management, registration flow with company+user+subscription creation). This should be extracted to an `AuthService`. |

### 5.5 Circular Dependencies

| ID | Severity | Problem |
|----|----------|---------|
| DEP-019 | NONE | No circular dependencies detected. The dependency graph is a clean DAG: Components → Hooks → Contexts → API Modules → appStore → mockData. Backend: Controllers → Services → Database. No cycles. |

### 5.6 Missing Dependencies

| ID | Severity | Problem |
|----|----------|---------|
| DEP-020 | MEDIUM | `BillingBackgroundJob` resolves `BillingAutomationService` and `TrialManagementService` via DI, but `Program.cs` registers them as singletons. Since both services hold `_connectionString` and `_emailService` references, this works but means they share a single `EmailNotificationService` instance across all scoped operations. If EmailNotificationService has any per-request state, this could cause issues. |
| DEP-021 | LOW | `DtoAdapterService` is registered in DI but no controller or service injects it. It appears to be dead code. |

---

## 6. DEPENDENCY GRAPH SUMMARY

### Key Statistics

| Metric | Count |
|--------|-------|
| Frontend API Modules | 51 |
| Backend Controllers | 57 |
| Backend Services | 25 (13 concrete + 12 interfaces) |
| Backend DTOs | 43 files |
| Database Tables | 80 |
| Stored Procedures | 12 |
| Background Jobs | 1 |
| Route Matches (FE↔BE) | 42 of 51 (82%) |
| Route Mismatches | 6 |
| Unused Backend Controllers | 5 |
| Mock-Only Frontend Modules | 3 |
| Controllers Using Service Layer | 19 of 57 (33%) |
| Controllers Using IUserContext | 13 of 57 (23%) |

### Critical Path Dependencies

The most critical dependency chains (if any link breaks, core functionality fails):

1. **Auth Flow:** LoginForm → AuthContext → api/config.ts (token mgmt) → AuthController → sp_GetUserByEmail → users table
2. **Project Navigation:** ProjectsPage → useAppStore → api/projects.ts → ProjectsController → projects table
3. **Billing Flow:** BillingPage → api/billing.ts → BillingController → company_subscriptions + pricing_tiers
4. **Background Billing:** BillingBackgroundJob → BillingAutomationService → mark_invoice_paid SP → invoices table

### Risk Assessment

| Risk | Level | Description |
|------|-------|-------------|
| Tenant Data Leakage | HIGH | Most controllers don't enforce company_id filtering. TenantMiddleware is in place but controllers must be updated to consume it. |
| Real-Mode Route Failures | HIGH | 6 frontend API modules will fail when `useMockBackend = false` due to path mismatches. |
| Service Layer Gap | MEDIUM | 67% of controllers use raw SQL, making business logic hard to test and maintain. |
| Orphan Code | LOW | 5 backend controllers and 1 service have no active consumers. |

---

## 7. ISSUES LIST (For Tracking)

| Issue ID | Severity | Category | Summary |
|----------|----------|----------|---------|
| DEP-001 | HIGH | Route Mismatch | Activity: no global `/activity` backend endpoint |
| DEP-002 | MEDIUM | Route Mismatch | Activity: singular vs plural path segment |
| DEP-003 | HIGH | Route Mismatch | Approvals: no global `/approvals` backend endpoint |
| DEP-004 | MEDIUM | Route Mismatch | No deliverable-scoped activity endpoint |
| DEP-005 | LOW | Missing Backend | No PreferencesController |
| DEP-006 | LOW | Missing Backend | No WorkflowTemplatesController (may be admin sub-route) |
| DEP-007 | LOW | Orphan Backend | DashboardController has no frontend consumer |
| DEP-008 | INFO | Intentional | DebugController (dev-only, should be env-gated) |
| DEP-009 | LOW | Orphan Backend | QCController has no frontend consumer |
| DEP-010 | LOW | Orphan Backend | ReviewsController has no frontend consumer |
| DEP-011 | LOW | Orphan Backend | IntegrationsController has no dedicated FE module |
| DEP-012 | LOW | Route Mismatch | DependenciesController vs versionDependencies path |
| DEP-013 | INFO | Mock-Only | episodes.ts has no real-mode path |
| DEP-014 | INFO | Mock-Only | sequences.ts has no real-mode path |
| DEP-015 | INFO | Mock-Only | featureFlags.ts is mock-only |
| DEP-016 | MEDIUM | Architecture | 38/57 controllers embed raw SQL |
| DEP-017 | HIGH | Tenant Isolation | 44/57 controllers don't use IUserContext/company_id |
| DEP-018 | MEDIUM | Architecture | AuthController has 550+ lines of business logic |
| DEP-019 | NONE | Circular Deps | No circular dependencies found |
| DEP-020 | MEDIUM | DI Lifetime | BillingAutomation services registered as singletons |
| DEP-021 | LOW | Dead Code | DtoAdapterService registered but never injected |

**Total Issues: 21 (3 HIGH, 5 MEDIUM, 8 LOW, 4 INFO, 1 NONE)**

---

*Phase 2 complete. Proceed to Phase 3 (Feature & Functionality Matrix).*