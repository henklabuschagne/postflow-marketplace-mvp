# PostFlow Production Readiness Audit -- Phase 1 Results

**Audit Date:** 2026-03-12
**Auditor:** Automated Enterprise Software Audit
**MOCK_DATA_VERSION:** 33
**Audit Scope:** Full codebase system inventory + initial critical findings

---

## AUDIT STATE

```
Session:        1 (Phase 1 -- Codebase System Inventory)
Status:         COMPLETE
Next Session:   Phase 2 -- Dependency Graph
Issues Found:   14 (3 Critical, 4 High, 5 Medium, 2 Low)
```

---

## PHASE 1 -- CODEBASE SYSTEM INVENTORY

### 1.1 DATABASE LAYER

#### Tables (80 total)

| # | Table | Schema File | Domain |
|---|-------|-------------|--------|
| 1 | `companies` | 01_CoreTables | Tenancy |
| 2 | `users` | 01_CoreTables | Auth |
| 3 | `refresh_tokens` | 01_CoreTables | Auth |
| 4 | `projects` | 01_CoreTables | Projects |
| 5 | `project_members` | 01_CoreTables | Projects |
| 6 | `project_files` | 01_CoreTables | Files |
| 7 | `file_versions` | 01_CoreTables | Files |
| 8 | `file_comments` | 01_CoreTables | Comments |
| 9 | `comments` | 01_CoreTables | Comments (client portal) |
| 10 | `shots` | 01_CoreTables | VFX Pipeline |
| 11 | `shot_departments` | 01_CoreTables | VFX Pipeline |
| 12 | `shot_tags` | 01_CoreTables | VFX Pipeline |
| 13 | `shot_dependencies` | 01_CoreTables | VFX Pipeline |
| 14 | `approval_requests` | 01_CoreTables + ALTER in 03 | Approvals |
| 15 | `approval_stages` | 01_CoreTables | Approvals |
| 16 | `approval_stage_approvers` | 01_CoreTables | Approvals |
| 17 | `review_sessions` | 01_CoreTables | Reviews |
| 18 | `review_items` | 01_CoreTables | Reviews |
| 19 | `review_approvers` | 01_CoreTables | Reviews |
| 20 | `review_feedback` | 01_CoreTables | Reviews |
| 21 | `qc_templates` | 01_CoreTables | QC |
| 22 | `qc_sessions` | 01_CoreTables | QC |
| 23 | `qc_checklist_items` | 01_CoreTables | QC |
| 24 | `qc_issues` | 01_CoreTables | QC |
| 25 | `teams` | 01_CoreTables | Teams |
| 26 | `team_members` | 01_CoreTables | Teams |
| 27 | `collaboration_sessions` | 01_CoreTables | Collaboration |
| 28 | `collaboration_participants` | 01_CoreTables | Collaboration |
| 29 | `collaboration_annotations` | 01_CoreTables | Collaboration |
| 30 | `user_presence` | 01_CoreTables | Collaboration |
| 31 | `pricing_tiers` | 01_CoreTables | Billing |
| 32 | `company_subscriptions` | 01_CoreTables | Billing |
| 33 | `invoices` | 01_CoreTables | Billing |
| 34 | `payment_history` | 01_CoreTables | Billing |
| 35 | `workflow_templates` | 01_CoreTables | Workflows |
| 36 | `workflow_instances` | 01_CoreTables | Workflows |
| 37 | `subtitle_tracks` | 01_CoreTables | Subtitles |
| 38 | `subtitle_cues` | 01_CoreTables | Subtitles |
| 39 | `client_portal_access` | 01_CoreTables | Client Portal |
| 40 | `activities` | 01_CoreTables | Activity Log |
| 41 | `user_activity_summary` | 01_CoreTables | Activity Log |
| 42 | `platform_settings` | 01_CoreTables | Platform Admin |
| 43 | `feature_flags` | 01_CoreTables | Platform Admin |
| 44 | `platform_revenue_stats` | 01_CoreTables | Platform Admin |
| 45 | `integrations` | 01_CoreTables | Integrations |
| 46 | `time_entries` | 01_CoreTables | Time Tracking |
| 47 | `deliverables` | 03_Supplemental | Deliverables |
| 48 | `chats` | 03_Supplemental | Messaging |
| 49 | `messages` | 03_Supplemental | Messaging |
| 50 | `episodes` | 03_Supplemental | Production Hierarchy |
| 51 | `sequences` | 03_Supplemental | Production Hierarchy |
| 52 | `version_control_assets` | 03_Supplemental | Version Control |
| 53 | `user_availability` | 03_Supplemental | Schedule |
| 54 | `change_requests` | 03_Supplemental | Schedule |
| 55 | `custom_teams` | 03_Supplemental | Teams (org-level) |
| 56 | `version_dependencies` | 03_Supplemental | Version Control |
| 57 | `share_links` | 03_Supplemental | Sharing |
| 58 | `share_link_access_logs` | 03_Supplemental | Sharing |
| 59 | `client_review_sessions` | 03_Supplemental | Client Portal |
| 60 | `export_jobs` | 03_Supplemental | Exports |
| 61 | `delivery_packages` | 03_Supplemental | Delivery |
| 62 | `delivery_assets` | 03_Supplemental | Delivery |
| 63 | `domain_events` | 03_Supplemental | Audit Trail |
| 64 | `event_subscriptions` | 03_Supplemental | Audit Trail |
| 65 | `workflow_statuses` | 03_Supplemental | Workflows |
| 66 | `unified_versions` | 03_Supplemental + ALTER | Version Control |
| 67 | `storage_providers` | 03_Supplemental | Storage |
| 68 | `user_storage_connections` | 03_Supplemental | Storage |
| 69 | `file_streaming_logs` | 03_Supplemental | Storage |
| 70 | `google_drive_file_cache` | 03_Supplemental | Storage |
| 71 | `schedule_tasks` | 03_Supplemental | Schedule |
| 72 | `schedule_milestones` | 03_Supplemental | Schedule |
| 73 | `notifications` | 03_Supplemental | Notifications |
| 74 | `notification_preferences` | 03_Supplemental | Notifications |
| 75 | `search_history` | 03_Supplemental | Search |
| 76 | `search_index` | 03_Supplemental | Search |
| 77 | `ai_configurations` | 04_AITables | AI/BYOK |
| 78 | `ai_feature_configs` | 04_AITables | AI/BYOK |
| 79 | `ai_usage_records` | 04_AITables | AI/BYOK |
| 80 | `ai_budget_configs` | 04_AITables | AI/BYOK |

#### Views (2)

| View | Purpose |
|------|---------|
| `subscriptions` | Alias for `company_subscriptions` + `tier_id` column |
| `v_invoices` | Alias for `invoices` + `amount` column (backward compat) |

#### Stored Procedures (12)

| SP | Called By | Schema File |
|----|-----------|-------------|
| `sp_GetUserByEmail` | AuthController.Login | 02_Auth |
| `sp_GetCompanyById` | AuthController.Login | 02_Auth |
| `sp_CheckEmailExists` | AuthController.Register, SetupSuperAdmin | 02_Auth |
| `sp_CreateCompany` | AuthController.Register | 02_Auth |
| `sp_CreateUser` | AuthController.Register | 02_Auth |
| `sp_CreateSubscription` | AuthController.Register | 02_Auth |
| `sp_ValidateRefreshToken` | AuthController.RefreshToken | 02_Auth |
| `sp_SaveRefreshToken` | AuthController (post-login) | 02_Auth |
| `sp_RevokeRefreshToken` | AuthController.Logout | 02_Auth |
| `sp_UpdateLastLogin` | AuthController (post-login) | 02_Auth |
| `mark_invoice_paid` | StripePaymentService.ProcessPayment | 01_Core |
| `update_platform_revenue_stats` | BillingAutomationService | 01_Core + 02_Auth (duplicate) |

#### Indexes

Comprehensive index coverage across all tables. Notable patterns:
- All FK columns indexed
- `created_at DESC` on activities, notifications, domain_events
- Filtered index on `notifications(user_id, is_read) WHERE is_read = 0`
- Unique constraints on business keys (email, tier, tokens, etc.)

#### Triggers

None defined.

---

### 1.2 BACKEND LAYER (.NET/C#)

#### Controllers (57)

| Category | Controllers |
|----------|------------|
| **Auth** | AuthController |
| **Core** | ProjectsController, DeliverablesController, FilesController, CommentsController |
| **VFX Pipeline** | ShotsController, SequencesController, EpisodesController, DependenciesController |
| **Approvals & Reviews** | ApprovalsController, ReviewsController |
| **QC** | QCController |
| **Schedule** | ScheduleController, ChangeRequestsController, UserAvailabilityController, TimeTrackingController |
| **Workflows** | WorkflowsController, WorkflowStatusesController |
| **Messaging** | MessagingController |
| **Version Control** | VersionControlController, VersionDependenciesController |
| **Collaboration** | CollaborationController |
| **Billing & Payments** | BillingController, PricingController, PaymentsController, InvoicesController, InvoicesController_Extended, TrialController, UsageController |
| **Admin & Platform** | AdminController, DashboardController, AnalyticsController |
| **Storage & Media** | StorageController, MediaController, GoogleDriveController, FileComparisonController |
| **Teams** | TeamsController, CustomTeamsController |
| **Notifications** | NotificationsController |
| **Client Portal & Sharing** | ClientPortalController, ShareLinksController |
| **Search** | SearchController |
| **Integrations** | IntegrationsController |
| **Exports & Delivery** | ExportsController, DeliveryController |
| **Subtitles & Timeline** | SubtitlesController, TimelineController |
| **AI** | AIConfigurationController, AIFeaturesController, AIUsageController |
| **Events** | EventsController |
| **Users** | UsersController |
| **Assets** | AssetsController |
| **Automation** | AutomationController |
| **System** | HealthController, DebugController |

#### DTOs (43 files)

ActivityDtos, AdminDtos, ApprovalDtos, AuthDtos, BillingDtos, ChangeRequestDtos, ClientPortalDtos, CollaborationDtos, CommentDtos, CustomTeamDtos, DashboardDtos, DeliverableDtos, DependencyDtos, EpisodeSequenceDtos, EventDtos, ExportDeliveryDtos, FileComparisonDtos, FileDtos, GoogleDriveDtos, IntegrationDtos, InvoicePdfDtos, MediaDtos, MessagingDtos, NotificationDtos, PricingDTOs, ProjectDtos, QCDtos, ReviewDtos, ScheduleDtos, SearchDtos, ShareLinkDtos, ShotDtos, StorageBrowserDtos, SubtitleDtos, TeamDtos, TimeTrackingDtos, TimelineDtos, UnifiedVersionDtos, UserAvailabilityDtos, VersionControlAssetDtos, VersionDependencyDtos, WorkflowDtos, WorkflowStatusDtos

#### Services (25, of which 7 are interfaces)

| Service | Type | Purpose |
|---------|------|---------|
| `ActivityLoggingService` | Scoped | Activity audit logging |
| `AdminService` | Scoped | Admin operations |
| `AIProviderService` | Scoped | BYOK AI connection testing |
| `AICredentialEncryptionService` | Singleton | AES-256-GCM credential encryption |
| `BillingAutomationService` | Scoped | Invoice generation, trial expiration |
| `DatabaseConnectionFactory` | Singleton | SQL connection management |
| `DtoAdapterService` | Scoped | GUID-to-string frontend alignment |
| `EmailNotificationService` | Scoped | Email dispatch |
| `FileComparisonService` | Scoped | Version diff comparison |
| `InvoicePdfService` | Scoped | PDF invoice generation |
| `NotificationService` | Scoped | In-app notification management |
| `PdfGenerationService` | Scoped | Generic PDF generation |
| `SearchService` | Scoped | Full-text search |
| `StorageBrowserService` | Scoped | Storage provider file browsing |
| `StripePaymentService` | Scoped | Stripe payment processing |
| `TrialManagementService` | Scoped | Trial lifecycle management |
| `UserContext` | Scoped | Current user context extraction |

#### Background Jobs (1)

| Job | Purpose |
|-----|---------|
| `BillingBackgroundJob` | Hosted service for recurring billing tasks |

---

### 1.3 FRONTEND LAYER (React + TypeScript + Tailwind CSS)

#### State Management

| Module | Pattern |
|--------|---------|
| `appStore.ts` | Event-emitter pattern with 46+ API modules |
| `MOCK_DATA_VERSION` | 33 (current) |
| Mock data files | 12 files under `/lib/` |

#### Type Definitions (19 files)

ai, analytics, approval, asset, billing, comment, dependency, event, export, messaging, production, project, schedule, shareLink, storage, version, versionControl, workflow, workflowTemplate

#### API Client Modules (51 files under `/lib/api/`)

activity, adapters, ai, aiFeatures, analytics, approvals, assets, billing, changeRequests, clientPortal, collaboration, comments, config, customTeams, deliverables, delivery, episodes, events, exports, featureFlags, fileComparison, fileVersions, googleDrive, index, invoices, media, messaging, notifications, payments, platformAnalytics, preferences, pricing, projects, schedule, sequences, shareLinks, shots, storage, subtitles, teams, timeTracking, timeline, trial, types, usage, userAvailability, versionControl, versionDependencies, versions, workflowStatuses, workflowTemplates

#### Hooks (6)

| Hook | Purpose |
|------|---------|
| `useAIUsageTracking` | AI token/cost tracking |
| `useApi` | Generic API fetch wrapper |
| `useAppStore` | Selective store subscription |
| `useKeyboardShortcuts` | Global keyboard shortcuts |
| `usePermissions` | Permission gate helper |
| `useRBAC` | Role-based access control context |

#### Contexts (4)

| Context | Purpose |
|---------|---------|
| `AIContext` | BYOK AI provider state |
| `AuthContext` | Authentication state, mock user |
| `ThemeContext` | Light/dark theme |
| `ToastContext` | Toast notification dispatch |

#### Frontend Services (2)

| Service | Purpose |
|---------|---------|
| `googleDriveService` | Google Drive file operations |
| `notificationService` | Push notification handling |

#### Infrastructure Libraries

| Library | Purpose |
|---------|---------|
| `permissionsEngine.ts` | RBAC engine, admin role gating |
| `permissions.ts` | Permission definitions |
| `navigationService.ts` | Cross-component navigation |
| `bridgeInit.ts` | Cross-domain bridge (approval-to-schedule) |
| `workflowBridge.ts` | Workflow state bridge |
| `workflowStatusStore.ts` | Workflow status persistence |
| `teamColors.ts` | Team color configuration |
| `adapters.ts` | Legacy DTO adapters |
| `schedule/converters.ts` | Schedule type converters |
| `approvals/converters.ts` | Approval type converters |

#### Components (~170+ across 35 directories)

| Directory | Count | Key Components |
|-----------|-------|---------------|
| `/components/admin/` | 8 | DevApiPanel, AllUsersPage, AuditLogsPage, SecurityPage, SystemLogsPage, WebhooksPage, WorkflowTemplatesPage, TeamColorSettings |
| `/components/ai/` | 7 | AIChatAssistant, AIQCAnalysis, AISchedulePrediction, AISemanticDuplicates, AITranscriptionPanel, AITranslationPanel, AIVersionChangelog |
| `/components/analytics/` | 1 | AnalyticsPage |
| `/components/annotations/` | 1 | AnnotationOverlay |
| `/components/approvals/` | 8 | ApprovalsPage, ApprovalDetailsDialog, ApprovalChainView, ApprovalBindingWarning, DelegateApprovalDialog, PictureLockDialog, SubmitForReviewDialog, VersionLockBanner, WorkflowLockBanner |
| `/components/assets/` | 4 | AssetManagementView, AssetPreviewDialog, AssetUploadDialog, CreateFolderDialog, CreateTagDialog |
| `/components/auth/` | 2 | LoginForm, SignUpForm |
| `/components/client/` | 1 | ClientReviewPortal |
| `/components/comments/` | 9 | AICommentSummary, AISmartTaskDialog, ClientFeedbackGatePanel, CommentCarryForwardDialog, CommentHeatmap, CommentPriorityBadge, CommentVisibilityBadge, CommentVisibilityPicker, FeedbackTriagePanel, OfflineNotesImporter |
| `/components/dashboard/` | 2 | ProjectsDashboard, UnifiedDashboard |
| `/components/deliverables/` | 5 | DeliverablesListView, DeliverableCard, DeliverableListItem, CreateDeliverableDialog, EditDeliverableDialog |
| `/components/delivery/` | 1 | DeliveryTrackingView |
| `/components/export/` | 1 | ExportDialog |
| `/components/help/` | 1 | KeyboardShortcutsHelp |
| `/components/integrations/` | 1 | IntegrationsPage |
| `/components/layouts/` | 8 | AppShell, GlobalTopBar, ProjectContentLayout, ProjectDetailLayout, ProjectLevelLayout, ProjectsLayout, TopBar + content-templates |
| `/components/messaging/` | 10 | ChatWindow, ChatList, ChatSettingsDialog, MentionAutocomplete, MessageActionCard, MessageReferenceCard, MessagingHub, NewChatDialog, ReferenceAutocomplete, SlashCommandAutocomplete, SlashCommandConfirmDialog |
| `/components/mockup/` | 1 | TimelinePlayer |
| `/components/notifications/` | 2 | NotificationBell, NotificationsPage |
| `/components/player/` | 1 | GoogleDriveFileBrowser |
| `/components/project/` | 7+ | CreateProjectDialog, EditProjectDialog, ProjectAssetsView, ProjectOverviewDashboard, ProjectScheduleView, ProjectSettings, ProjectTeam + shots/ subdirectory (8 files) |
| `/components/schedule/` | 12 | ScheduleManager, GanttChartView, CalendarView, ListView, TaskDetailsDialog, CreateTaskDialog, CreateMilestoneDialog, various dialogs |
| `/components/search/` | 1 | CommandPalette |
| `/components/settings/` | 2+ | SettingsPage + ai/ subdirectory (6 files) |
| `/components/share/` | 1 | ShareLinkDialog |
| `/components/storage/` | 2 | LinkAssetsDialog, StorageConnectionDialog |
| `/components/superadmin/` | 4 | PlatformAnalytics, PlatformSettingsPage, PricingConfiguration, SystemFeaturesPage |
| `/components/team/` | 3 | CreateTeamDialog, TeamColorConfigurator, TeamsPage |
| `/components/timeline/` | 1 | EnhancedTimeline |
| `/components/ui/` | 42 | Radix-based primitives (button, dialog, select, etc.) |
| `/components/version-control/` | 4+ | VersionControlView, VersionDetailsPanel, VersionComparisonView, VersionTreeVisualization + dependencies/ (6 files) |
| `/components/versions/` | 5 | CreateVersionDialog, LinkFilesToVersionDialog, VersionComparisonModal, VersionHistory, VisualVersionComparison |
| `/components/workflow/` | 11 | Per-workflow tabs (Editing, Color, VFX, Sound, Subtitles, ADR, Foley, Music, QC, Delivery) + WorkflowComments |
| `/components/workspace/` | 1 | ProjectWorkspaceStreamlined |

#### Routing

No React Router -- uses state-driven view switching in `/App.tsx`:
- `View` type: `'projects' | 'deliverables' | 'deliverable'`
- `AuthView` type: `'login' | 'signup'`
- Client role gets `ClientReviewPortal`
- Tab navigation handled inside `ProjectDetailLayout`

---

## EARLY CRITICAL FINDINGS (Discovered During Inventory)

> **STATUS: All 3 Critical issues + 1 bonus Critical issue FIXED on 2026-03-12.**
> See "FIX APPLIED" notes on each issue below.

### ISSUE-001: AuthController Login -- SP Column Ordinal Mismatch

| Field | Value |
|-------|-------|
| **Severity** | CRITICAL |
| **Status** | FIXED |
| **Location** | `/dotnet-backend/Controllers/AuthController.cs` lines 50-60 |
| **Problem** | `sp_GetUserByEmail` returns columns in order: `id, company_id, email, password_hash, full_name, avatar_url, global_role, salt, encrypted_dek, is_active, last_login_at, created_at, updated_at`. The controller read them by positional ordinal but assigned to wrong variables: ordinal 1 (`company_id`, a GUID) was read as `email` via `GetString(1)`, ordinal 2 (`email`) was read as `passwordHash`, etc. |
| **Impact** | Login would crash at runtime with `InvalidCastException` (GUID column read as String). Authentication was completely non-functional. |
| **Fix Applied** | Replaced all positional ordinal reads with `reader.GetOrdinal("column_name")` named access. Added null-safety for nullable columns (`company_id`, `salt`). |

### ISSUE-002: AuthController Login -- Company Reader Column Mismatch

| Field | Value |
|-------|-------|
| **Severity** | CRITICAL |
| **Status** | FIXED |
| **Location** | `/dotnet-backend/Controllers/AuthController.cs` lines 85-91 |
| **Problem** | `sp_GetCompanyById` returns `id, name, slug, logo_url, salt, is_active, created_at, updated_at`. Controller read ordinal 2 as `salt` (actually `slug`) and ordinal 3 as `createdAt` via `GetDateTime` (actually `logo_url`, a string). |
| **Impact** | Login would crash with `InvalidCastException` when attempting `GetDateTime` on a URL string column. Company data in login response would be wrong even if the type cast didn't crash. |
| **Fix Applied** | Replaced positional ordinals with `companyReader.GetOrdinal("salt")`, `companyReader.GetOrdinal("created_at")`, etc. Added null-safety for `salt`. |

### ISSUE-003: AuthController Register -- SP Parameter Name Mismatch

| Field | Value |
|-------|-------|
| **Severity** | CRITICAL |
| **Status** | FIXED |
| **Location** | `/dotnet-backend/Controllers/AuthController.cs` line 190 |
| **Problem** | Register passed `@Status` parameter (string: "trial"/"active") to `sp_CreateSubscription`, but the SP defines `@IsTrial BIT` not `@Status`. SQL Server rejects unknown parameters. |
| **Impact** | User registration failed at the subscription creation step. New users could not onboard. Company and user records were created but subscription was not, leaving the account in a broken state. |
| **Fix Applied** | Replaced `@Status` parameter with `@IsTrial` and pass `isTrial` (bool) directly. The SP's BIT parameter now receives the correct type. |

### ISSUE-001b: AuthController RefreshToken -- SP Column Ordinal Mismatch (BONUS FINDING)

| Field | Value |
|-------|-------|
| **Severity** | CRITICAL |
| **Status** | FIXED |
| **Location** | `/dotnet-backend/Controllers/AuthController.cs` RefreshToken method |
| **Problem** | `sp_ValidateRefreshToken` returns 10 columns: `rt.id(0), rt.user_id(1), rt.token(2), rt.expires_at(3), rt.is_revoked(4), u.email(5), u.full_name(6), u.global_role(7), u.company_id(8), u.is_active(9)`. Controller read ordinal 0 as `userId` (actually `rt.id`, not `user_id`), ordinal 1 as `email` (actually `user_id`, a GUID), and ordinal 2 as `globalRole` (actually `token`, a string). |
| **Impact** | Token refresh would crash with `InvalidCastException` (GUID read as String at ordinal 1). Even if it didn't crash, the wrong user ID would be used for the new JWT, and the role would contain the old refresh token string. |
| **Fix Applied** | Replaced positional ordinals with `reader.GetOrdinal("user_id")`, `reader.GetOrdinal("email")`, `reader.GetOrdinal("global_role")`. |

### ISSUE-004: Duplicate Stored Procedure Definition

| Field | Value |
|-------|-------|
| **Severity** | HIGH |
| **Location** | `01_CoreTables.sql` line 1133 and `02_AuthStoredProcedures.sql` line 225 |
| **Problem** | `update_platform_revenue_stats` is defined in both files with slightly different implementations (01 uses MERGE, 02 uses DELETE+INSERT). If both files run, the 02 version overwrites 01. The 02 version calculates `total_revenue` differently (all paid invoices vs. today's paid invoices only). |
| **Impact** | Revenue statistics may be incorrect depending on which version executes last. The 02 version (DELETE+INSERT) computes `total_revenue` as ALL-TIME paid revenue, not daily, which inflates the daily stat. |
| **Required Fix** | Remove the duplicate in 01_CoreTables.sql (it was superseded by the 02 version). Verify the correct business logic for `total_revenue`. |

### ISSUE-005: Billing Cancellation Has No Grace Period

| Field | Value |
|-------|-------|
| **Severity** | HIGH |
| **Location** | `/dotnet-backend/Controllers/BillingController.cs` lines 357-361 |
| **Problem** | `CancelSubscription` immediately sets `is_active = 0` and `auto_renew = 0`. No end-of-billing-period handling. Customer paid for the full period but loses access instantly. |
| **Impact** | Customers who cancel mid-period lose remaining paid time. Violates standard SaaS billing expectations. May cause billing disputes. |
| **Required Fix** | Set `auto_renew = 0` but keep `is_active = 1` until `subscription_ends_at`. Add a background check to deactivate at period end. |

### ISSUE-006: BillingController.GetBillingStatus Returns Null

| Field | Value |
|-------|-------|
| **Severity** | HIGH |
| **Location** | `/dotnet-backend/Controllers/BillingController.cs` line 396 |
| **Problem** | When no subscription exists for a company, `GetBillingStatus` returns `null`. The caller `GetStatus()` returns `Ok(status)` with a null body. |
| **Impact** | Frontend receives `200 OK` with no body, causing deserialization errors or blank billing page. |
| **Required Fix** | Return `NotFound` or a default "free/no subscription" response object. |

### ISSUE-007: No Tenant Isolation in Direct SQL Queries

| Field | Value |
|-------|-------|
| **Severity** | HIGH |
| **Location** | Multiple controllers (e.g., BillingController, ProjectsController) |
| **Problem** | Controllers extract `userId` from JWT and look up `company_id` per request. However, there is no middleware-level tenant enforcement. Each controller must manually call `GetUserCompanyId()` and filter by it. A missed filter in any query would expose cross-tenant data. |
| **Impact** | Single missed `company_id` filter in any of the 57 controllers creates a cross-tenant data leak. This is an architectural gap. |
| **Required Fix** | Implement a tenant middleware that sets `company_id` once per request and enforces it at the connection/query level (e.g., SQL Server Row-Level Security or a query interceptor). |

### ISSUE-008: Swagger Exposed in All Environments

| Field | Value |
|-------|-------|
| **Severity** | MEDIUM |
| **Location** | `/dotnet-backend/Program.cs` lines 245-251 |
| **Problem** | Swagger UI is enabled unconditionally (not gated behind `IsDevelopment()`). Production deployment exposes full API documentation. |
| **Impact** | Attackers get a complete API surface map including endpoint signatures, DTO schemas, and authentication requirements. |
| **Required Fix** | Wrap Swagger registration and middleware behind `if (app.Environment.IsDevelopment())`. |

### ISSUE-009: Error Responses Leak Exception Details

| Field | Value |
|-------|-------|
| **Severity** | MEDIUM |
| **Location** | All catch blocks across controllers (e.g., AuthController line 119, BillingController line 49) |
| **Problem** | Error responses include `details = ex.Message` which can expose SQL errors, connection strings, stack traces, and internal implementation details. |
| **Impact** | Information disclosure vulnerability. SQL error messages may reveal table names, column names, and query structure to attackers. |
| **Required Fix** | Remove `details = ex.Message` from production responses. Log the full exception server-side but return only generic error messages to clients. |

### ISSUE-010: CORS Configuration Allows Credentials with Specific Origins Only

| Field | Value |
|-------|-------|
| **Severity** | MEDIUM |
| **Location** | `/dotnet-backend/Program.cs` lines 37-54 |
| **Problem** | CORS allows credentials only from localhost origins. Production deployment requires adding production domain(s). Currently no configuration-driven origin list. |
| **Impact** | Frontend cannot communicate with the API when deployed to a production domain unless CORS is manually updated. |
| **Required Fix** | Move allowed origins to `appsettings.json` configuration. Add production URLs. |

### ISSUE-011: No Request Rate Limiting

| Field | Value |
|-------|-------|
| **Severity** | MEDIUM |
| **Location** | `/dotnet-backend/Program.cs` (absent) |
| **Problem** | No rate limiting middleware is configured. Auth endpoints (`/api/v1/auth/login`, `/api/v1/auth/register`) are completely unthrottled. |
| **Impact** | Brute-force attacks on login, credential stuffing, and registration abuse are all possible. |
| **Required Fix** | Add `Microsoft.AspNetCore.RateLimiting` middleware with per-IP and per-endpoint limits. Prioritize auth endpoints. |

### ISSUE-012: JWT ClockSkew Set to Zero

| Field | Value |
|-------|-------|
| **Severity** | MEDIUM |
| **Location** | `/dotnet-backend/Program.cs` line 73 |
| **Problem** | `ClockSkew = TimeSpan.Zero` means even 1-second clock drift between client and server causes token rejection. |
| **Impact** | Users will experience random 401 errors if their system clock is even slightly off, or during brief server clock drift. |
| **Required Fix** | Set `ClockSkew = TimeSpan.FromMinutes(1)` (standard practice). |

### ISSUE-013: Frontend Uses State-Driven Navigation (No URL Routing)

| Field | Value |
|-------|-------|
| **Severity** | LOW |
| **Location** | `/App.tsx` |
| **Problem** | App uses `useState<View>` for navigation. No URL routing (React Router). Users cannot bookmark, share, or use browser back/forward navigation. |
| **Impact** | Poor UX for deep-linking. Refresh loses navigation state. Not production-grade for a SaaS platform. |
| **Required Fix** | Implement React Router with data mode pattern. Map views to URL paths. |

### ISSUE-014: HTTPS Redirection Disabled

| Field | Value |
|-------|-------|
| **Severity** | LOW |
| **Location** | `/dotnet-backend/Program.cs` line 254 |
| **Problem** | `app.UseHttpsRedirection()` is commented out. HTTP traffic is accepted without redirect. |
| **Impact** | Credentials and tokens can be transmitted over plain HTTP in production. Man-in-the-middle attack vector. |
| **Required Fix** | Enable HTTPS redirection for production builds. Use `if (!app.Environment.IsDevelopment())` guard if needed for local dev. |

---

## INVENTORY STATISTICS

| Layer | Count |
|-------|-------|
| Database Tables | 80 |
| Database Views | 2 |
| Stored Procedures | 12 (11 unique, 1 duplicate) |
| Backend Controllers | 57 |
| Backend DTOs | 43 files |
| Backend Services | 25 (18 implementations + 7 interfaces) |
| Background Jobs | 1 |
| Frontend Types | 19 files |
| Frontend API Modules | 51 files |
| Frontend Hooks | 6 |
| Frontend Contexts | 4 |
| Frontend Services | 2 |
| Frontend Components | ~170+ |
| Infrastructure Libraries | 10+ |

---

## NEXT SESSION: PHASE 2 -- DEPENDENCY GRAPH

Phase 2 will construct the full dependency graph:
- Frontend Component -> API Module -> Backend Controller
- Backend Controller -> DTO -> Service -> Stored Procedure -> Table
- Detect circular dependencies, unused modules, unreachable logic, and missing dependencies

---

*End of Phase 1 Audit Results*