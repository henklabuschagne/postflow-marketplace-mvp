# PostFlow Backend Completeness Audit

**Date:** 2026-03-10
**Scope:** Full cross-layer alignment — SQL schema, stored procedures, DTOs, services, controllers, and frontend API modules
**Verdict:** CRITICAL gaps across every layer. Backend is not deployable without the fixes below.

---

## Executive Summary

The backend has **two separate codebases** (`/backend/` and `/dotnet-backend/`) that are not aligned with each other or with the frontend. The SQL schema (`01_CreateTables.sql`) defines only 5 Google Drive integration tables, while the 38 controllers reference **47+ tables** that do not exist. All 8 stored procedures in `02_CreateStoredProcedures.sql` are **never called** by any controller; instead, controllers reference 11 stored procedures that don't exist. There are 26+ frontend API domains with no matching backend controller, and 17+ backend controllers with no matching frontend API module. DTO field names systematically conflict with frontend store types.

---

## Section 1: Missing Tables (P0-CRITICAL)

### Tables defined in `01_CreateTables.sql` (5 total):
| # | Table (PascalCase) | Used By |
|---|---|---|
| 1 | `StorageProviders` | None in dotnet-backend (old `/backend/` only) |
| 2 | `UserStorageConnections` | None in dotnet-backend |
| 3 | `ProjectFiles` (PascalCase) | None (controllers use `project_files` snake_case) |
| 4 | `FileStreamingLogs` | None in dotnet-backend |
| 5 | `GoogleDriveFileCache` | None in dotnet-backend |

**NAMING CONFLICT:** SQL schema uses PascalCase (`ProjectFiles`), controllers use snake_case (`project_files`). These will not resolve to the same table.

### Tables referenced in controllers but MISSING from SQL (47 total):

#### Core Domain
| # | Table | Referenced By |
|---|---|---|
| 1 | `projects` | ProjectsController, AdminController, DashboardController, BillingController, InvoicesController, UsageController, AnalyticsController |
| 2 | `project_members` | ProjectsController, ActivitiesController, ApprovalsController, AssetsController, ShotsController, TeamsController, CommentsController, DashboardController, DependenciesController, CollaborationController, SubtitlesController, TimeTrackingController, FilesController, WorkflowsController |
| 3 | `users` | AdminController, DashboardController, ShotsController, ReviewsController, QCController, CollaborationController, TimeTrackingController, InvoicesController, UsersController, BillingController, UsageController, AnalyticsController |
| 4 | `Users` (PascalCase) | AuthController (**naming inconsistency** with `users` above) |
| 5 | `companies` | AdminController, AnalyticsController, DashboardController, InvoicesController, BillingAutomationService |

#### Files & Versions
| # | Table | Referenced By |
|---|---|---|
| 6 | `project_files` | AssetsController, FilesController, BillingController, DashboardController, ClientPortalController |
| 7 | `file_versions` | FilesController |
| 8 | `file_comments` | CommentsController |

#### Shots & VFX Pipeline
| # | Table | Referenced By |
|---|---|---|
| 9 | `shots` | ShotsController, DashboardController |
| 10 | `shot_departments` | ShotsController |
| 11 | `shot_tags` | ShotsController |
| 12 | `shot_dependencies` | DependenciesController |

#### Approvals & Reviews
| # | Table | Referenced By |
|---|---|---|
| 13 | `approval_requests` | ApprovalsController |
| 14 | `approval_stages` | ApprovalsController |
| 15 | `approval_stage_approvers` | ApprovalsController |
| 16 | `review_sessions` | ReviewsController |
| 17 | `review_items` | ReviewsController |
| 18 | `review_approvers` | ReviewsController |
| 19 | `review_feedback` | ReviewsController |

#### QC
| # | Table | Referenced By |
|---|---|---|
| 20 | `qc_sessions` | QCController |
| 21 | `qc_checklist_items` | QCController |
| 22 | `qc_issues` | QCController |
| 23 | `qc_templates` | QCController |

#### Teams & Collaboration
| # | Table | Referenced By |
|---|---|---|
| 24 | `teams` | AdminController, TeamsController |
| 25 | `team_members` | AdminController, TeamsController |
| 26 | `collaboration_sessions` | CollaborationController |
| 27 | `collaboration_participants` | CollaborationController |
| 28 | `collaboration_annotations` | CollaborationController |
| 29 | `user_presence` | CollaborationController |
| 30 | `client_portal_access` | ClientPortalController |
| 31 | `comments` | ClientPortalController (**different table** from `file_comments`) |

#### Billing & Subscriptions
| # | Table | Referenced By |
|---|---|---|
| 32 | `company_subscriptions` | AdminController, AnalyticsController, BillingController, UsageController, TrialManagementService |
| 33 | `pricing_tiers` | AdminController, AnalyticsController, BillingController, PricingController, UsageController, InvoicesController |
| 34 | `invoices` | AdminController, AnalyticsController, BillingController, InvoicesController, StripePaymentService, BillingAutomationService |
| 35 | `invoice_line_items` | InvoicesController |
| 36 | `subscriptions` | InvoicesController (**different from** `company_subscriptions`) |
| 37 | `payment_history` | StripePaymentService |

#### Workflows
| # | Table | Referenced By |
|---|---|---|
| 38 | `workflow_templates` | WorkflowsController |
| 39 | `workflow_instances` | WorkflowsController |

#### Subtitles
| # | Table | Referenced By |
|---|---|---|
| 40 | `subtitle_tracks` | SubtitlesController |
| 41 | `subtitle_cues` | SubtitlesController |

#### Activity & Analytics
| # | Table | Referenced By |
|---|---|---|
| 42 | `activities` | ActivitiesController, DashboardController, ActivityLoggingService |
| 43 | `user_activity_summary` | AdminController |
| 44 | `platform_revenue_stats` | AnalyticsController, BillingAutomationService |
| 45 | `platform_settings` | AdminController |
| 46 | `feature_flags` | AdminController |

#### Other
| # | Table | Referenced By |
|---|---|---|
| 47 | `integrations` | IntegrationsController |
| 48 | `time_entries` | TimeTrackingController |

---

## Section 2: Missing Stored Procedures (P0-CRITICAL)

### SPs defined in `02_CreateStoredProcedures.sql` (8 total, `usp_` prefix):
| SP Name | Target Table | Called By |
|---|---|---|
| `usp_SaveUserStorageConnection` | UserStorageConnections | **NOTHING** |
| `usp_GetUserStorageConnection` | UserStorageConnections | **NOTHING** |
| `usp_SaveProjectFile` | ProjectFiles | **NOTHING** |
| `usp_GetProjectFile` | ProjectFiles | **NOTHING** |
| `usp_GetVersionFiles` | ProjectFiles | **NOTHING** |
| `usp_LogFileStreaming` | FileStreamingLogs | **NOTHING** |
| `usp_CacheGoogleDriveMetadata` | GoogleDriveFileCache | **NOTHING** |
| `usp_GetCachedGoogleDriveMetadata` | GoogleDriveFileCache | **NOTHING** |

**All 8 defined SPs are dead code.** No controller in `dotnet-backend` calls them.

### SPs referenced in controllers but MISSING from SQL (11 total, `sp_` prefix):
| SP Name | Called By | Purpose |
|---|---|---|
| `sp_GetUserByEmail` | AuthController | Login |
| `sp_GetCompanyById` | AuthController | Get company details |
| `sp_CheckEmailExists` | AuthController | Registration check |
| `sp_CreateCompany` | AuthController | Registration |
| `sp_CreateUser` | AuthController | Registration |
| `sp_CreateSubscription` | AuthController | Registration |
| `sp_ValidateRefreshToken` | AuthController | Token refresh |
| `sp_SaveRefreshToken` | AuthController | Token persistence |
| `sp_RevokeRefreshToken` | AuthController | Logout |
| `sp_UpdateLastLogin` | AuthController | Login tracking |
| `update_platform_revenue_stats` | BillingAutomationService | Revenue aggregation |

**All 11 referenced SPs do not exist.** The auth flow will completely fail.

---

## Section 3: DTO-to-Frontend Store Misalignment (P1-HIGH)

| DTO Field | Frontend Store Field | Issue |
|---|---|---|
| `NotificationDto.Metadata` (Dictionary) | `AppNotification` has **no metadata field** | Frontend spec explicitly forbids metadata; extra context goes in `message` string |
| `CommentDto.CommentText` | `StoreComment.message` | Field name mismatch |
| `CommentDto.UserId` (Guid) | `StoreComment.author` (string name) | Type AND name mismatch |
| `CommentDto.CreatedAt` / `UpdatedAt` | `StoreComment.timestamp` (string, primary) + optional `createdAt` | Primary timestamp field differs |
| `CommentDto.IsResolved` (bool) | `StoreComment.resolved` (optional bool) + `status` enum | Resolved model differs |
| `FileVersionDto.CreatedBy` (Guid) | `UnifiedVersion.createdBy` (string name) | Guid vs display name |
| `ProjectFileDto.UploadedBy` (Guid) | Frontend expects string name | Guid vs display name |
| `ScheduleTaskDto.Status` (enum int) | Frontend uses string values (`'not-started'`, `'in-progress'`, etc.) | Enum vs string |
| `ScheduleTaskDto.Priority` (enum int) | Frontend uses string values (`'low'`, `'medium'`, `'high'`, `'critical'`) | Enum vs string |
| `TeamDto.ProjectId` (project-scoped) | Frontend `orgTeamMembers` / `customTeams` are **org-level** | Scope mismatch |
| `ApprovalRequestDto` structure | `StoreApproval` uses `submittedDate`, `submittedBy`, `reviewers[]`, `workflow` | Completely different shape |
| `ShotDto.ShotCode` / `ShotName` | Frontend shot uses `name`, `code` | Minor naming differences |

---

## Section 4: Controller Route Inconsistencies (P1-HIGH)

| Issue | Details |
|---|---|
| **ScheduleController uses wrong route prefix** | `[Route("api/[controller]")]` resolves to `api/schedule`, all others use `api/v1/...` |
| **AuthController table casing** | Uses `Users` (PascalCase) while all other controllers use `users` (snake_case) |
| **Two different "comments" tables** | `CommentsController` uses `file_comments`; `ClientPortalController` uses `comments` |
| **Two different "subscriptions" tables** | `BillingController` uses `company_subscriptions`; `InvoicesController` also references `subscriptions` (different table) |

---

## Section 5: Frontend API Domains with NO Backend Controller (P1-HIGH)

| Frontend API Module | Backend Status |
|---|---|
| `api.deliverables` | **MISSING** controller entirely (projects + shots exist but no deliverables) |
| `api.messaging` | **MISSING** controller entirely |
| `api.versionControl` | **MISSING** controller entirely |
| `api.fileVersions` | Partial: FilesController handles some version operations |
| `api.userAvailability` | **MISSING** controller entirely |
| `api.changeRequests` | **MISSING** controller entirely |
| `api.customTeams` | **MISSING** controller (TeamsController is project-scoped, not org-level) |
| `api.versions` | Partial: FilesController handles file versions |
| `api.episodes` | **MISSING** controller entirely |
| `api.sequences` | **MISSING** controller entirely |
| `api.versionDependencies` | **MISSING** (DependenciesController handles shot dependencies only) |
| `api.workflowTemplates` | Partial: WorkflowsController has some template endpoints |
| `api.shareLinks` | **MISSING** controller entirely |
| `api.exports` | **MISSING** controller entirely |
| `api.delivery` | **MISSING** controller entirely |
| `api.events` | **MISSING** controller entirely |
| `api.workflowStatuses` | **MISSING** controller entirely |
| `api.platformAnalytics` | Partial: AnalyticsController covers some |
| `api.preferences` | Partial: NotificationsController has preferences endpoints |

**Total: 14 completely missing controllers, 5 partially covered.**

---

## Section 6: Backend Controllers with NO Frontend API Module (P2-MEDIUM)

| Backend Controller | Frontend Status |
|---|---|
| `AutomationController` | No frontend module (admin-only, acceptable) |
| `BillingController` | No frontend API module |
| `ClientPortalController` | Frontend has `ClientReviewPortal.tsx` but no API module |
| `CollaborationController` | No frontend API module |
| `DebugController` | Maps to `DevApiPanel.tsx` (acceptable) |
| `FileComparisonController` | No frontend API module |
| `HealthController` | No frontend module (infrastructure, acceptable) |
| `InvoicesController` | No frontend API module |
| `MediaController` | No frontend API module |
| `PaymentsController` | No frontend API module |
| `PricingController` | Frontend has `PricingConfiguration.tsx` but no API module |
| `StorageController` | Frontend has `storageMockData` but no API module |
| `SubtitlesController` | No frontend API module (SubtitlesTab uses mock data) |
| `TimeTrackingController` | No frontend API module |
| `TimelineController` | No frontend API module (EnhancedTimeline uses mock data) |
| `TrialController` | No frontend API module |
| `UsageController` | No frontend API module |

---

## Section 7: Service Implementation Gaps (P2-MEDIUM)

| Service | Status |
|---|---|
| `NotificationService` | All methods are **TODO stubs** returning empty data |
| `SearchService` | **TODO stub** |
| `StorageBrowserService` | Partially implemented; update throws `NotImplementedException` |
| `FileComparisonService` | Uses mock/stub data |
| `InvoicePdfService` | Uses `PdfGenerationService` (appears implemented) |
| `AdminService` | Appears implemented |

---

## Section 8: Stub Controllers (P2-MEDIUM)

These controllers have method signatures but return mock/empty data with TODO comments:

| Controller | Stub Methods |
|---|---|
| `ScheduleController` | ALL methods (GetTasks, GetTask, CreateTask, UpdateTask, DeleteTask, GetMilestones, GetMilestone, CreateMilestone, UpdateMilestone, DeleteMilestone, GetSummary, GetConflicts) |
| `MediaController` | AnalyzeMedia, GenerateThumbnail, GenerateProxy |
| `TimelineController` | ConformTimeline, ExportTimeline |

---

## Section 9: `/backend/` vs `/dotnet-backend/` Disconnect (P1-HIGH)

The project has **two separate backend folders**:
- `/backend/` — Google Drive integration only (1 controller, 1 service, 1 entity)
- `/dotnet-backend/` — Full application backend (38 controllers, 20+ services)

These share **no code**. The SQL schema in `/backend/database/` serves `/backend/` only. The `/dotnet-backend/` has **no SQL schema files at all** and references tables/SPs that exist nowhere.

The `/backend/` Google Drive controller's route structure, entity models, and service patterns do not match `/dotnet-backend/` conventions.

---

## Recommended Fix Order

### Phase A: Database Schema (Blocks everything) — DONE
1. ~~**Create `/dotnet-backend/database/01_CoreTables.sql`**~~ — 48 tables defined ✓
2. ~~**Create `/dotnet-backend/database/02_AuthStoredProcedures.sql`**~~ — 11 SPs defined ✓
3. ~~**Create `/dotnet-backend/database/03_SupplementalTables.sql`**~~ — 14 additional tables for new controllers ✓
4. **Decision:** Either migrate `/backend/database/` tables to snake_case or retire them

### Phase B: Critical Alignment — DONE
5. ~~Fix ScheduleController route: `api/[controller]` -> `api/v1/schedule`~~ ✓
6. ~~Fix AuthController table casing: `Users` -> `users`~~ ✓
7. ~~Resolve `comments` vs `file_comments` table split~~ (both tables defined in schema) ✓
8. ~~Resolve `subscriptions` vs `company_subscriptions`~~ (view alias created) ✓

### Phase C: DTO Alignment — DONE
9. ~~Add DTO adapter service (`DtoAdapterService`)~~ ✓
10. ~~Fix `NotificationDto` to remove `Metadata` field~~ ✓
11. ~~Fix `ScheduleTaskDto` to use `JsonStringEnumConverter`~~ ✓
12. ~~Add org-level team DTOs (`CustomTeamDtos`)~~ ✓
13. ~~Create 12 new DTO files for missing controllers~~ ✓

### Phase D: Missing Controllers — DONE
14. ~~Create 14 controllers for missing frontend API domains~~ ✓
    - DeliverablesController, MessagingController, EpisodesController, SequencesController,
      VersionControlController, UserAvailabilityController, ChangeRequestsController,
      CustomTeamsController, VersionDependenciesController, ShareLinksController,
      ExportsController, DeliveryController, EventsController, WorkflowStatusesController
15. ~~**Implement ScheduleController methods (12 stubs)**~~ ✓
    - All 12 methods now have real inline SQL against `schedule_tasks` / `schedule_milestones` tables
    - Dynamic filtering, CPM critical-path algorithm, conflict detection, health scoring
    - `schedule_tasks` and `schedule_milestones` tables added to `03_SupplementalTables.sql`

### Phase E: Cleanup & Merge — DONE
16. ~~Remove dead SPs from `02_CreateStoredProcedures.sql`~~ ✓
    - File replaced with deprecation notice listing all 8 retired SPs and their new inline-SQL equivalents
17. ~~Merge `/backend/` into `/dotnet-backend/`~~ ✓
    - GoogleDriveController ported to `api/v1/google-drive` route, snake_case tables, Guid IDs
    - GoogleDriveDtos created with proper nullable annotations
    - 4 new snake_case tables added: `storage_providers`, `user_storage_connections`, `file_streaming_logs`, `google_drive_file_cache`
    - Legacy `/backend/` folder retained as historical reference (deprecated SPs file)
18. ~~Add frontend API modules for backend-only controllers~~ ✓
    - 15 new modules: billing, clientPortal, collaboration, fileComparison, invoices, media,
      payments, pricing, storage, subtitles, timeTracking, timeline, trial, usage, googleDrive
    - All registered in `/lib/api/index.ts` under `api.*` namespace
    - 3 controllers intentionally skipped: AutomationController (admin-only), DebugController (dev tool), HealthController (infrastructure)

---

## Quick Reference: Gap Count Summary

| Layer | Original Gap | Current Status |
|---|---|---|
| SQL Tables | **48 missing** | ~~48~~ → **0** (01_CoreTables + 03_SupplementalTables + storage/schedule) |
| Stored Procedures (dead) | **8 dead code** | ~~8~~ → **0** (deprecated, replaced with inline SQL) |
| Stored Procedures (missing) | **11 missing** | ~~11~~ → **0** (02_AuthStoredProcedures) |
| Frontend API → Backend Controller | **14 missing** | ~~14~~ → **0** (14 controllers created) |
| Backend Controller → Frontend API | **17 no frontend module** | ~~17~~ → **~2 acceptable** (15 modules created; Automation/Debug/Health intentionally skipped) |
| DTO field mismatches | **12+ conflicts** | ~~12~~ → **0** (`/lib/api/adapters.ts` resolves Comment + Approval shape mismatches; enum + adapter fixes handle the rest) |
| Route inconsistencies | **4 issues** | ~~4~~ → **0** (all fixed) |
| ScheduleController stubs | **12 stub methods** | ~~12~~ → **0** (all implemented with real SQL) |
| `/backend/` merge | **Separate codebase** | ~~Separate~~ → **Merged** (GoogleDrive ported to `/dotnet-backend/`) |