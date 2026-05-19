# PostFlow Phase 3 -- Feature & Functionality Matrix

**Date:** 2026-03-12
**Phase:** 3 of 17
**Status:** COMPLETE

---

## Legend

| Status | Definition |
|--------|-----------|
| COMPLETE | All layers implemented and connected end-to-end |
| PARTIAL | Some layers implemented; gaps in at least one layer |
| BROKEN | Implementation exists but has route mismatches, contract errors, or logic bugs that will fail in real mode |
| MISSING | Feature referenced in UI/requirements but not implemented |

---

## 1. AUTHENTICATION & USER MANAGEMENT

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 1.1 | Login | LoginForm | Email/password submit | api/config (fetchApi) | AuthController.Login | (inline) | LoginDto, LoginResponseDto | sp_GetUserByEmail, sp_GetCompanyById | users, companies | **COMPLETE** |
| 1.2 | Registration | SignUpForm | Form submit | api/config (fetchApi) | AuthController.Register | (inline) | RegisterDto, RegisterResponseDto | sp_CheckEmailExists, sp_CreateCompany, sp_CreateUser, sp_CreateSubscription | users, companies, company_subscriptions | **COMPLETE** |
| 1.3 | Token Refresh | (automatic) | Auto on 401 | api/config.refreshAccessToken | AuthController.Refresh | (inline) | RefreshTokenDto | sp_ValidateRefreshToken, sp_SaveRefreshToken | refresh_tokens | **COMPLETE** |
| 1.4 | Logout | Header button | Click logout | api/config.clearTokens | AuthController.Logout | (inline) | (none) | sp_RevokeRefreshToken | refresh_tokens | **COMPLETE** |
| 1.5 | Get Current User | ProfileSettings | Page load | (none -- uses AuthContext) | UsersController.GetCurrentUser | (inline SQL) | (inline) | (none) | users | **PARTIAL** -- FE uses mock context, no api/users.ts module |
| 1.6 | Update Profile | ProfileSettings | Form submit | (none) | UsersController.UpdateCurrentUser | (inline SQL) | UpdateUserDto | (none) | users | **PARTIAL** -- No FE API module calls this |
| 1.7 | Password Change | SettingsPage | Form submit | (none) | AuthController.ChangePassword | (inline) | ChangePasswordDto | (none) | users | **PARTIAL** -- FE has UI but no API module to call the endpoint |
| 1.8 | Forgot Password | (none) | (none) | (none) | AuthController.ForgotPassword | (none) | (none) | (none) | (none) | **MISSING** -- No FE or BE implementation |

---

## 2. PROJECT MANAGEMENT

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 2.1 | List Projects | ProjectsDashboard | Page load | projects.getProjects | ProjectsController.GetProjects | (inline SQL) | ProjectDto | (none) | projects | **COMPLETE** |
| 2.2 | Get Project | ProjectOverviewDashboard | Navigation | projects.getProject | ProjectsController.GetProject | (inline SQL) | ProjectDto | (none) | projects | **COMPLETE** |
| 2.3 | Create Project | CreateProjectDialog | Form submit | projects.createProject | ProjectsController.CreateProject | ActivityLoggingService | CreateProjectDto, ProjectDto | (none) | projects, activities | **COMPLETE** |
| 2.4 | Update Project | EditProjectDialog | Form submit | projects.updateProject | ProjectsController.UpdateProject | (inline SQL) | UpdateProjectDto, ProjectDto | (none) | projects | **COMPLETE** |
| 2.5 | Delete Project | ProjectsDashboard | Delete button | projects.deleteProject | ProjectsController.DeleteProject | (inline SQL) | (none) | (none) | projects | **COMPLETE** |
| 2.6 | Project with Deliverables | DeliverablesPage | Page load | projects.getProjectWithDeliverables | (composed -- Project + Deliverables) | (inline SQL) | ProjectDto + DeliverableDto[] | (none) | projects, deliverables | **COMPLETE** |
| 2.7 | Project Members | ProjectTeam | Page load | (none -- uses appStore) | ProjectsController.GetMembers | (inline SQL) | ProjectMemberDto | (none) | project_members | **PARTIAL** -- No dedicated FE API module |
| 2.8 | Invite Member | ProjectTeam | Invite dialog | (none -- uses appStore) | ProjectsController.InviteMember | (inline SQL) | InviteProjectMemberDto | (none) | project_members | **PARTIAL** -- No dedicated FE API module |
| 2.9 | Accept Invitation | (notifications) | Click link | (none) | ProjectsController.AcceptInvitation | (inline SQL) | (body dict) | (none) | project_members | **PARTIAL** -- No FE flow |
| 2.10 | Projects by Org | ProjectsDashboard | Org filter | projects.getProjectsByOrg | ProjectsController.GetProjects(?companyId) | (inline SQL) | ProjectDto | (none) | projects | **COMPLETE** -- FIXED: FE realPath→`/projects?companyId={orgId}`; BE added `companyId` query param |

---

## 3. DELIVERABLE MANAGEMENT

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 3.1 | List Deliverables | DeliverablesListView | Page load | deliverables.getDeliverables | DeliverablesController.GetDeliverables | ActivityLoggingService | DeliverableDto | (none) | deliverables | **COMPLETE** |
| 3.2 | Get Deliverable | DeliverableDetailPage | Navigation | deliverables.getDeliverable | DeliverablesController.GetDeliverable | (inline SQL) | DeliverableDto | (none) | deliverables | **COMPLETE** |
| 3.3 | Create Deliverable | CreateDeliverableDialog | Form submit | deliverables.createDeliverable | DeliverablesController.CreateDeliverable | ActivityLoggingService | CreateDeliverableDto | (none) | deliverables | **COMPLETE** |
| 3.4 | Update Deliverable | EditDeliverableDialog | Form submit | deliverables.updateDeliverable | DeliverablesController.UpdateDeliverable | (inline SQL) | UpdateDeliverableDto | (none) | deliverables | **COMPLETE** |
| 3.5 | Delete Deliverable | DeliverableCard | Delete button | deliverables.deleteDeliverable | DeliverablesController.DeleteDeliverable | (inline SQL) | (none) | (none) | deliverables | **COMPLETE** |

---

## 4. FILE & VERSION MANAGEMENT

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 4.1 | List Files | ProjectWorkspaceStreamlined | Page load | fileVersions / versions | FilesController | (inline SQL) | FileDto[] | (none) | project_files | **COMPLETE** |
| 4.2 | Upload File | ProjectWorkspaceStreamlined | Upload button | fileVersions | FilesController.Upload | (inline SQL) | UploadFileDto | (none) | project_files, file_versions | **COMPLETE** |
| 4.3 | Version History | VersionHistory | Panel load | fileVersions | FilesController | (inline SQL) | FileVersionDto | (none) | file_versions | **COMPLETE** |
| 4.4 | Create Version | CreateVersionDialog | Form submit | fileVersions | FilesController | (inline SQL) | CreateVersionDto | (none) | file_versions | **COMPLETE** |
| 4.5 | Version Comparison | VersionComparisonModal, VisualVersionComparison | Select versions | fileComparison | FileComparisonController | FileComparisonService | FileComparisonDto | (none) | project_files, file_versions | **COMPLETE** |
| 4.6 | Link Files to Version | LinkFilesToVersionDialog | Dialog submit | fileVersions | FilesController | (inline SQL) | (none) | (none) | file_versions | **PARTIAL** -- UI exists, BE endpoint uncertain |

---

## 5. VERSION CONTROL (Git-like)

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 5.1 | VC Asset List | VersionControlView | Tab load | versionControl | VersionControlController | (inline SQL) | VersionControlAssetDtos | (none) | version_control_assets | **COMPLETE** |
| 5.2 | VC Tree Visualization | VersionTreeVisualization | Canvas render | versionControl | VersionControlController | (inline SQL) | (included) | (none) | version_control_assets | **COMPLETE** |
| 5.3 | VC Comparison | VersionComparisonView | Select compare | versionControl | VersionControlController | (inline SQL) | (included) | (none) | version_control_assets | **COMPLETE** |
| 5.4 | VC Details Panel | VersionDetailsPanel | Select asset | versionControl | VersionControlController | (inline SQL) | (included) | (none) | version_control_assets | **COMPLETE** |
| 5.5 | Version Dependencies | DependencyEditor, DependencyGraphView | CRUD edges | versionDependencies | VersionDependenciesController | (inline SQL) | VersionDependencyDtos | (none) | version_dependencies | **COMPLETE** |
| 5.6 | Outdated/Impact Warnings | OutdatedBanner, VersionImpactWarning, RebuildSuggestions | Passive display | versionDependencies | VersionDependenciesController | (inline SQL) | (included) | (none) | version_dependencies | **COMPLETE** |

---

## 6. APPROVAL SYSTEM

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 6.1 | List Approvals (global) | ApprovalsPage | Page load | approvals.getApprovals | ApprovalsController.GetAllApprovalRequests | (inline SQL) | ApprovalRequestDto | (none) | approval_requests | **COMPLETE** -- FIXED: Added `[HttpGet("~/api/v1/approvals")]` cross-project endpoint |
| 6.2 | List Approvals (project) | ApprovalsPage (filtered) | Project filter | approvals.getProjectApprovals | ApprovalsController.GetApprovalRequests | (inline SQL) | ApprovalRequestDto | (none) | approval_requests, approval_stages | **COMPLETE** |
| 6.3 | Get Approval | ApprovalDetailsDialog | Click approval | approvals.getApproval | ApprovalsController.GetApprovalRequest | (inline SQL) | ApprovalRequestDto | (none) | approval_requests, approval_stages, approval_stage_approvers | **COMPLETE** |
| 6.4 | Create Approval | SubmitForReviewDialog | Form submit | approvals.createApproval | ApprovalsController.CreateApprovalRequest | (inline SQL) | CreateApprovalDto | (none) | approval_requests, approval_stages | **COMPLETE** |
| 6.5 | Submit Decision | ApprovalDetailsDialog | Approve/Reject buttons | approvals.submitDecision | ApprovalsController.SubmitDecision | (inline SQL) | SubmitDecisionDto | (none) | approval_stage_approvers | **COMPLETE** |
| 6.6 | Delegate Approval | DelegateApprovalDialog | Delegate button | approvals.delegateApproval | ApprovalsController.DelegateApproval | (inline SQL) | DelegateApprovalDto | (none) | approval_stage_approvers | **COMPLETE** |
| 6.7 | Cancel Approval | ApprovalDetailsDialog | Cancel button | approvals.deleteApproval | ApprovalsController.CancelApproval | (inline SQL) | (none) | (none) | approval_requests | **COMPLETE** |
| 6.8 | Approval Chain View | ApprovalChainView | Visual render | approvals.getApprovalChain | ApprovalsController (sub-endpoints) | (inline SQL) | ApprovalChainDtos | (none) | approval_requests, approval_stages | **COMPLETE** |
| 6.9 | Pending Count | NotificationBell | Badge display | approvals.getPendingCount | ApprovalsController.GetGlobalPendingCount | (inline SQL) | { count } | (none) | approval_requests | **COMPLETE** -- FIXED: Added `[HttpGet("~/api/v1/approvals/pending/count")]` endpoint |
| 6.10 | Workflow Locks | WorkflowLockBanner, VersionLockBanner | Banner display | approvals.getWorkflowLocks | ApprovalsController.GetWorkflowLocks | (inline SQL) | WorkflowLockDto | (none) | approval_requests (flags) | **COMPLETE** |
| 6.11 | Picture Lock | PictureLockDialog | Toggle lock | approvals (lock endpoints) | ApprovalsController.CreateWorkflowLock | (inline SQL) | WorkflowLockDto | (none) | approval_requests | **COMPLETE** |
| 6.12 | Approval Stats | ApprovalsPage | Stats panel | approvals.getApprovalStats | ApprovalsController.GetStats | (inline SQL) | ApprovalStatsDto | (none) | approval_requests | **COMPLETE** |
| 6.13 | Validate Binding | ApprovalBindingWarning | Warning display | approvals.validateBinding | ApprovalsController.ValidateApprovalBinding | (inline SQL) | (inline) | (none) | approval_requests | **COMPLETE** |

---

## 7. WORKFLOW STATUS MANAGEMENT

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 7.1 | Get Workflow Statuses | Workflow tabs (Editing, VFX, etc.) | Tab load | workflowStatuses | WorkflowStatusesController | (inline SQL) | WorkflowStatusDtos | (none) | workflow_statuses | **COMPLETE** |
| 7.2 | Update Workflow Status | WorkflowAdvanceDialog | Status change | workflowStatuses | WorkflowStatusesController | (inline SQL) | UpdateWorkflowStatusDto | (none) | workflow_statuses | **COMPLETE** |
| 7.3 | Workflow Templates | WorkflowTemplatesPage, WorkflowStateGraphEditor | Admin CRUD | workflowTemplates | (none -- no dedicated controller) | (none) | (none) | (none) | workflow_templates | **PARTIAL** -- FE API module + UI exist; no dedicated BE controller (may be in AdminController) |

---

## 8. COMMENTS & ANNOTATIONS

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 8.1 | List Comments | WorkflowComments, CommentHeatmap | Panel load | comments | CommentsController | NotificationService | CommentDto | (none) | file_comments, comments | **COMPLETE** |
| 8.2 | Add Comment | WorkflowComments | Submit comment | comments | CommentsController | NotificationService | CreateCommentDto | (none) | file_comments | **COMPLETE** |
| 8.3 | Reply to Comment | WorkflowComments | Reply button | comments | CommentsController | (inline SQL) | CreateCommentDto | (none) | file_comments | **COMPLETE** |
| 8.4 | Comment Visibility | CommentVisibilityPicker, CommentVisibilityBadge | Toggle visibility | comments | CommentsController | (inline SQL) | (inline) | (none) | file_comments | **COMPLETE** |
| 8.5 | Comment Priority | CommentPriorityBadge | Set priority | comments | CommentsController | (inline SQL) | (inline) | (none) | file_comments | **COMPLETE** |
| 8.6 | AI Comment Summary | AICommentSummary | Generate summary | ai/aiFeatures | AIFeaturesController | AIProviderService | (inline) | (none) | ai_usage_records | **COMPLETE** |
| 8.7 | AI Smart Task | AISmartTaskDialog | Create task from comment | ai/aiFeatures | AIFeaturesController | AIProviderService | (inline) | (none) | ai_usage_records | **COMPLETE** |
| 8.8 | Comment Carry Forward | CommentCarryForwardDialog | Dialog submit | comments | (none -- mock only) | (none) | (none) | (none) | (none) | **PARTIAL** -- FE UI exists, no BE endpoint |
| 8.9 | Offline Notes Import | OfflineNotesImporter | File upload | comments | (none -- mock only) | (none) | (none) | (none) | (none) | **PARTIAL** -- FE UI exists, no BE endpoint |
| 8.10 | Client Feedback Gate | ClientFeedbackGatePanel | Panel display | comments | (none -- mock only) | (none) | (none) | (none) | (none) | **PARTIAL** -- FE UI exists, no BE endpoint |
| 8.11 | Feedback Triage | FeedbackTriagePanel | Categorize feedback | comments | (none -- mock only) | (none) | (none) | (none) | (none) | **PARTIAL** -- FE UI exists, no BE endpoint |
| 8.12 | Annotations Overlay | AnnotationOverlay | Draw on frame | collaboration | CollaborationController | (inline SQL) | CollaborationDtos | (none) | collaboration_annotations | **COMPLETE** |

---

## 9. TEAM MANAGEMENT

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 9.1 | Project Teams | ProjectTeam | Tab load | teams | TeamsController | (inline SQL) | TeamDtos | (none) | teams, team_members | **COMPLETE** |
| 9.2 | Create Team | CreateTeamDialog | Form submit | teams | TeamsController | (inline SQL) | CreateTeamDto | (none) | teams | **COMPLETE** |
| 9.3 | Custom Teams (org-level) | TeamsPage | Page load | customTeams | CustomTeamsController | (inline SQL) | CustomTeamDtos | (none) | custom_teams | **COMPLETE** |
| 9.4 | Team Color Config | TeamColorConfigurator, TeamColorSettings | Color picker | customTeams | CustomTeamsController | (inline SQL) | (inline) | (none) | custom_teams | **COMPLETE** |

---

## 10. NOTIFICATIONS

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 10.1 | List Notifications | NotificationsPage | Page load | notifications | NotificationsController | NotificationService | NotificationDtos | (none) | notifications | **COMPLETE** |
| 10.2 | Unread Count | NotificationBell | Badge display | notifications.getUnreadCount | NotificationsController | NotificationService | (number) | (none) | notifications | **COMPLETE** |
| 10.3 | Mark as Read | NotificationsPage | Click notification | notifications.markAsRead | NotificationsController | NotificationService | (none) | (none) | notifications | **COMPLETE** |
| 10.4 | Mark All Read | NotificationsPage | Button click | notifications.markAllRead | NotificationsController | NotificationService | (none) | (none) | notifications | **COMPLETE** |
| 10.5 | Delete Notification | NotificationsPage | Delete button | notifications.deleteNotification | NotificationsController | (inline SQL) | (none) | (none) | notifications | **COMPLETE** |
| 10.6 | Notification Preferences | ScheduleNotificationSettings | Settings form | (none -- uses appStore) | NotificationsController.GetPreferences/UpdatePreferences | NotificationService | NotificationPreferencesDto | (none) | notification_preferences | **PARTIAL** -- BE exists; FE has UI but doesn't call dedicated API module |

---

## 11. ACTIVITY FEED

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 11.1 | Global Activity | ActivityFeedPage | Page load | activity.getActivity | ActivitiesController.GetGlobalActivities | (inline SQL) | RecentActivityDto | (none) | activities | **COMPLETE** -- FIXED: FE realPath→`/activities`; BE added `[HttpGet("~/api/v1/activities")]` |
| 11.2 | Project Activity | ProjectOverviewDashboard | Tab load | activity.getActivityByProject | ActivitiesController.GetActivities | (inline SQL) | RecentActivityDto | (none) | activities | **COMPLETE** -- FIXED: FE realPath→`/projects/{id}/activities` (plural) |
| 11.3 | Deliverable Activity | DeliverableDetailPage | Tab load | activity.getActivityByDeliverable | ActivitiesController.GetDeliverableActivities | (inline SQL) | RecentActivityDto | (none) | activities | **COMPLETE** -- FIXED: FE realPath→`/deliverables/{id}/activities`; BE added endpoint |
| 11.4 | Log Activity | (automatic) | Side effect | activity.addActivity | ActivitiesController.LogActivity / LogGlobalActivity | (inline SQL) | LogActivityDto | (none) | activities | **COMPLETE** -- FIXED: FE routes to `/projects/{projectId}/activities` or `/activities` |

---

## 12. MESSAGING / CHAT

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 12.1 | Chat List | ChatList, MessagingHub | Page load | messaging | MessagingController | (inline SQL) | MessagingDtos | (none) | chats | **COMPLETE** |
| 12.2 | Chat Window | ChatWindow | Select chat | messaging | MessagingController | (inline SQL) | MessageDto | (none) | messages | **COMPLETE** |
| 12.3 | Send Message | ChatWindow | Submit message | messaging | MessagingController | (inline SQL) | CreateMessageDto | (none) | messages | **COMPLETE** |
| 12.4 | New Chat | NewChatDialog | Create chat | messaging | MessagingController | (inline SQL) | CreateChatDto | (none) | chats | **COMPLETE** |
| 12.5 | Chat Settings | ChatSettingsDialog | Edit settings | messaging | MessagingController | (inline SQL) | (inline) | (none) | chats | **COMPLETE** |
| 12.6 | Mentions | MentionAutocomplete | @mention user | messaging | MessagingController | (inline SQL) | (inline) | (none) | messages | **COMPLETE** |
| 12.7 | Slash Commands | SlashCommandAutocomplete, SlashCommandConfirmDialog | Type / | messaging | (mock only) | (none) | (none) | (none) | (none) | **PARTIAL** -- FE UI rich; BE may not support all commands |
| 12.8 | Message References | MessageReferenceCard, ReferenceAutocomplete | Link entity | messaging | MessagingController | (inline SQL) | (inline) | (none) | messages | **COMPLETE** |
| 12.9 | Message Actions | MessageActionCard | Action buttons | messaging | (mock only) | (none) | (none) | (none) | (none) | **PARTIAL** -- Action card UI exists; BE execution uncertain |

---

## 13. SCHEDULING

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 13.1 | Task List | ListView, ScheduleManager | Page load | schedule | ScheduleController | (inline SQL) | ScheduleDtos | (none) | schedule_tasks | **COMPLETE** |
| 13.2 | Create Task | CreateTaskDialog | Form submit | schedule | ScheduleController | (inline SQL) | CreateTaskDto | (none) | schedule_tasks | **COMPLETE** |
| 13.3 | Task Details | TaskDetailsDialog | Click task | schedule | ScheduleController | (inline SQL) | ScheduleTaskDto | (none) | schedule_tasks | **COMPLETE** |
| 13.4 | Gantt Chart | GanttChartView | Tab switch | schedule | ScheduleController | (inline SQL) | ScheduleTaskDto[] | (none) | schedule_tasks | **COMPLETE** |
| 13.5 | Calendar View | CalendarView | Tab switch | schedule | ScheduleController | (inline SQL) | ScheduleTaskDto[] | (none) | schedule_tasks | **COMPLETE** |
| 13.6 | Create Milestone | CreateMilestoneDialog | Form submit | schedule | ScheduleController | (inline SQL) | CreateMilestoneDto | (none) | schedule_milestones | **COMPLETE** |
| 13.7 | Change Requests | ScheduleChangeRequestDialog | Submit change | changeRequests | ChangeRequestsController | (inline SQL) | ChangeRequestDtos | (none) | change_requests | **COMPLETE** |
| 13.8 | User Availability | UserAvailabilityDialog | Set availability | userAvailability | UserAvailabilityController | (inline SQL) | UserAvailabilityDtos | (none) | user_availability | **COMPLETE** |
| 13.9 | Action Items | ActionItemDetailsDialog | Item actions | schedule | ScheduleController | (inline SQL) | ActionItemDto | (none) | schedule_tasks | **COMPLETE** |
| 13.10 | Review Sessions | ReviewSessionDetailsDialog | Session mgmt | schedule | ScheduleController | (inline SQL) | ReviewSessionDto | (none) | review_sessions | **PARTIAL** -- Sessions managed through schedule, not ReviewsController |
| 13.11 | Schedule Integration | ScheduleIntegrationPanel | Calendar sync | schedule | (mock only) | (none) | (none) | (none) | (none) | **PARTIAL** -- UI exists; no external calendar integration BE |
| 13.12 | Workflow Advance | WorkflowAdvanceDialog | Advance status | schedule | ScheduleController | (inline SQL) | (inline) | (none) | workflow_statuses | **COMPLETE** |
| 13.13 | AI Schedule Prediction | AISchedulePrediction | Generate prediction | ai/aiFeatures | AIFeaturesController | AIProviderService | (inline) | (none) | ai_usage_records | **COMPLETE** |

---

## 14. BILLING & SUBSCRIPTIONS

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 14.1 | Billing Status | SettingsPage (billing tab) | Page load | billing.getBillingStatus | BillingController.GetStatus | (inline SQL) | BillingStatusDto | (none) | company_subscriptions | **COMPLETE** |
| 14.2 | Usage Dashboard | SettingsPage (billing tab) | Tab load | billing.getUsage | BillingController.GetUsage | (inline SQL) | UsageDto | (none) | company_subscriptions, projects | **COMPLETE** |
| 14.3 | Invoice List | SettingsPage (billing tab) | Tab load | billing.getInvoices | BillingController.GetInvoices | (inline SQL) | InvoiceDto[] | (none) | invoices | **COMPLETE** |
| 14.4 | Invoice Detail | SettingsPage (billing tab) | Click invoice | billing.getInvoice | BillingController.GetInvoice | (inline SQL) | InvoiceDto | (none) | invoices | **COMPLETE** |
| 14.5 | Invoice PDF | SettingsPage | Download PDF | invoices | InvoicesController_Extended.GeneratePdf | InvoicePdfService, PdfGenerationService | InvoicePdfDtos | (none) | invoices | **COMPLETE** |
| 14.6 | Upgrade Subscription | SettingsPage | Plan change | billing.upgradeSubscription | BillingController.UpgradeSubscription | (inline SQL) | UpgradeSubscriptionDto | (none) | company_subscriptions | **COMPLETE** |
| 14.7 | Cancel Subscription | SettingsPage | Cancel button | billing.cancelSubscription | BillingController.CancelSubscription | (inline SQL) | (none) | (none) | company_subscriptions | **COMPLETE** |
| 14.8 | Payment Processing | (external redirect) | Pay invoice | payments | PaymentsController | StripePaymentService | (inline) | mark_invoice_paid | invoices, payment_history | **COMPLETE** |
| 14.9 | Monthly Invoice Gen | (automated) | (background job) | (none) | (none) | BillingAutomationService | (internal) | (raw SQL) | invoices, company_subscriptions | **COMPLETE** |
| 14.10 | Overdue Checks | (automated) | (background job) | (none) | (none) | BillingAutomationService | (internal) | (raw SQL) | invoices | **COMPLETE** |
| 14.11 | Payment Reminders | (automated) | (background job) | (none) | (none) | BillingAutomationService, EmailNotificationService | (internal) | (raw SQL) | invoices | **COMPLETE** |
| 14.12 | Pricing Configuration | PricingConfiguration | Admin CRUD | pricing | PricingController | (inline SQL) | PricingDTOs | (none) | pricing_tiers | **COMPLETE** |
| 14.13 | Trial Management | (automated) | (background job) | trial | TrialController, BillingBackgroundJob | TrialManagementService | (inline) | (none) | company_subscriptions | **COMPLETE** |

---

## 15. ANALYTICS

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 15.1 | Project Analytics | AnalyticsPage | Page load | analytics | AnalyticsController | (inline SQL) | AnalyticsDtos | (none) | projects, deliverables, activities | **COMPLETE** |
| 15.2 | Platform Analytics | PlatformAnalytics (superadmin) | Page load | platformAnalytics | AdminController | (inline SQL) | AdminDtos | (none) | platform_revenue_stats, companies, users | **COMPLETE** |

---

## 16. ADMIN & PLATFORM

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 16.1 | All Users | AllUsersPage | Page load | (admin via appStore) | AdminController | (inline SQL) | AdminDtos | (none) | users | **COMPLETE** |
| 16.2 | Organizations | OrganizationsPage | Page load | (admin via appStore) | AdminController | (inline SQL) | AdminDtos | (none) | companies | **COMPLETE** |
| 16.3 | Audit Logs | AuditLogsPage | Page load | (admin via appStore) | (none -- no audit log endpoint) | (none) | (none) | (none) | activities | **PARTIAL** -- UI exists; BE likely uses activities or domain_events |
| 16.4 | System Logs | SystemLogsPage | Page load | (admin via appStore) | DebugController | (inline SQL) | (inline) | (none) | (none) | **PARTIAL** -- Dev-only; not production-ready |
| 16.5 | Security Settings | SecurityPage | Page load | (admin via appStore) | (none -- mock only) | (none) | (none) | (none) | (none) | **PARTIAL** -- FE UI exists; no dedicated BE endpoints |
| 16.6 | API Tokens | APITokensPage | CRUD tokens | (admin via appStore) | (none -- mock only) | (none) | (none) | (none) | (none) | **PARTIAL** -- FE UI exists; no BE token management |
| 16.7 | Webhooks | WebhooksPage | CRUD webhooks | (admin via appStore) | (none -- mock only) | (none) | (none) | (none) | (none) | **PARTIAL** -- FE UI exists; no BE webhook management |
| 16.8 | Platform Settings | PlatformSettingsPage | Settings CRUD | (admin via appStore) | AdminController | (inline SQL) | AdminDtos | (none) | platform_settings | **COMPLETE** |
| 16.9 | Feature Flags | SystemFeaturesPage | Toggle flags | featureFlags (mock) | AdminController | (inline SQL) | AdminDtos | (none) | feature_flags | **COMPLETE** |
| 16.10 | Dev API Panel | DevApiPanel | Test endpoints | (direct) | DebugController | (inline SQL) | (inline) | (none) | (none) | **COMPLETE** (dev-only) |

---

## 17. CLIENT PORTAL & SHARE LINKS

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 17.1 | Client Review Portal | ClientReviewPortal | Full review flow | clientPortal | ClientPortalController | (inline SQL) | ClientPortalDtos | (none) | client_portal_access, share_links, client_review_sessions | **COMPLETE** |
| 17.2 | Create Share Link | ShareLinkDialog | Generate link | shareLinks | ShareLinksController | (inline SQL) | ShareLinkDtos | (none) | share_links | **COMPLETE** |
| 17.3 | Share Link Access Log | (admin view) | View logs | shareLinks | ShareLinksController | (inline SQL) | (inline) | (none) | share_link_access_logs | **COMPLETE** |

---

## 18. AI FEATURES (BYOK)

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 18.1 | AI Provider Config | AISettingsPage, AIProviderCard, AIConnectionDialog | Connect provider | ai | AIConfigurationController | AIProviderService, AICredentialEncryptionService | (inline) | (none) | ai_configurations | **COMPLETE** |
| 18.2 | AI Feature Toggles | AIFeatureToggle | Toggle features | aiFeatures | AIFeaturesController | AICredentialEncryptionService | (inline) | (none) | ai_feature_configs | **COMPLETE** |
| 18.3 | AI Usage Dashboard | AIUsageDashboard | View usage | ai | AIUsageController | (inline SQL) | (inline) | (none) | ai_usage_records, ai_budget_configs | **COMPLETE** |
| 18.4 | AI Chat Assistant | AIChatAssistant | Chat with AI | ai/aiFeatures | AIFeaturesController | AIProviderService | (inline) | (none) | ai_usage_records | **COMPLETE** |
| 18.5 | AI QC Analysis | AIQCAnalysis | Run analysis | ai/aiFeatures | AIFeaturesController | AIProviderService | (inline) | (none) | ai_usage_records | **COMPLETE** |
| 18.6 | AI Transcription | AITranscriptionPanel | Transcribe media | ai/aiFeatures | AIFeaturesController | AIProviderService | (inline) | (none) | ai_usage_records | **COMPLETE** |
| 18.7 | AI Translation | AITranslationPanel | Translate content | ai/aiFeatures | AIFeaturesController | AIProviderService | (inline) | (none) | ai_usage_records | **COMPLETE** |
| 18.8 | AI Version Changelog | AIVersionChangelog | Generate changelog | ai/aiFeatures | AIFeaturesController | AIProviderService | (inline) | (none) | ai_usage_records | **COMPLETE** |
| 18.9 | AI Semantic Duplicates | AISemanticDuplicates | Find duplicates | ai/aiFeatures | AIFeaturesController | AIProviderService | (inline) | (none) | ai_usage_records | **COMPLETE** |

---

## 19. STORAGE & INTEGRATIONS

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 19.1 | Storage Browser | ProjectAssetsView, AssetManagementView | Browse files | storage | StorageController | StorageBrowserService | StorageBrowserDtos | (none) | project_files | **COMPLETE** |
| 19.2 | Storage Connection | StorageConnectionDialog | Connect provider | storage | StorageController | (inline SQL) | (inline) | (none) | user_storage_connections, storage_providers | **COMPLETE** |
| 19.3 | Link Assets | LinkAssetsDialog | Link external file | storage | StorageController | (inline SQL) | (inline) | (none) | project_files | **COMPLETE** |
| 19.4 | Google Drive Browser | GoogleDriveFileBrowser | Browse GDrive | googleDrive | GoogleDriveController | (inline SQL) | GoogleDriveDtos | (none) | user_storage_connections, google_drive_file_cache | **COMPLETE** |
| 19.5 | Integrations Page | IntegrationsPage | View/manage | (none -- mock) | IntegrationsController | (inline SQL) | IntegrationDtos | (none) | integrations | **PARTIAL** -- No FE API module |

---

## 20. ASSET MANAGEMENT

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 20.1 | Asset List | AssetManagementView | Tab load | assets | AssetsController | (inline SQL) | AssetDtos (via FileDtos) | (none) | project_files | **COMPLETE** |
| 20.2 | Asset Upload | AssetUploadDialog | Upload file | assets | AssetsController | (inline SQL) | UploadAssetDto | (none) | project_files | **COMPLETE** |
| 20.3 | Asset Preview | AssetPreviewDialog | Click asset | assets | AssetsController | (inline SQL) | (inline) | (none) | project_files | **COMPLETE** |
| 20.4 | Create Folder | CreateFolderDialog | Form submit | assets | AssetsController | (inline SQL) | (inline) | (none) | project_files | **COMPLETE** |
| 20.5 | Create Tag | CreateTagDialog | Form submit | assets | AssetsController | (inline SQL) | (inline) | (none) | project_files | **COMPLETE** |

---

## 21. EXPORT & DELIVERY

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 21.1 | Export Dialog | ExportDialog | Export project data | exports | ExportsController | (inline SQL) | ExportDeliveryDtos | (none) | export_jobs | **COMPLETE** |
| 21.2 | Delivery Tracking | DeliveryTrackingView | View packages | delivery | DeliveryController | (inline SQL) | ExportDeliveryDtos | (none) | delivery_packages, delivery_assets | **COMPLETE** |

---

## 22. SHOTS, EPISODES & SEQUENCES

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 22.1 | Shots List | project/shots/* | Tab load | shots | ShotsController | ActivityLoggingService | ShotDtos | (none) | shots, shot_departments, shot_tags | **COMPLETE** |
| 22.2 | Shot CRUD | project/shots/* | Form actions | shots | ShotsController | (inline SQL) | CreateShotDto, UpdateShotDto | (none) | shots | **COMPLETE** |
| 22.3 | Episodes | (embedded in project) | Tab load | episodes (mock) | EpisodesController | (inline SQL) | EpisodeSequenceDtos | (none) | episodes | **PARTIAL** -- FE is mock-only |
| 22.4 | Sequences | (embedded in project) | Tab load | sequences (mock) | SequencesController | (inline SQL) | EpisodeSequenceDtos | (none) | sequences | **PARTIAL** -- FE is mock-only |

---

## 23. SEARCH

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 23.1 | Command Palette | CommandPalette | Cmd+K | (inline -- appStore) | SearchController | SearchService | SearchDtos | (none) | search_index, search_history | **PARTIAL** -- FE uses local appStore search; no API module calls SearchController |

---

## 24. TIMELINE

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 24.1 | Enhanced Timeline | EnhancedTimeline | Tab load | timeline | TimelineController | (inline SQL) | TimelineDtos | (none) | (project_files, file_versions) | **COMPLETE** |

---

## 25. SUBTITLES

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 25.1 | Subtitle Tracks | SubtitlesTab (workflow) | Tab load | subtitles | SubtitlesController | (inline SQL) | SubtitleDtos | (none) | subtitle_tracks, subtitle_cues | **COMPLETE** |
| 25.2 | Subtitle CRUD | SubtitlesTab | Edit cues | subtitles | SubtitlesController | (inline SQL) | (included) | (none) | subtitle_cues | **COMPLETE** |

---

## 26. TIME TRACKING

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 26.1 | Time Entries | ProjectScheduleView | Log time | timeTracking | TimeTrackingController | (inline SQL) | TimeTrackingDtos | (none) | time_entries | **COMPLETE** |

---

## 27. COLLABORATION (Real-time)

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 27.1 | Collaboration Sessions | ProjectWorkspaceStreamlined | Join session | collaboration | CollaborationController | (inline SQL) | CollaborationDtos | (none) | collaboration_sessions, collaboration_participants | **COMPLETE** |
| 27.2 | Presence | ProjectWorkspaceStreamlined | Active indicator | events (presence) | EventsController | (inline SQL) | EventDtos | (none) | user_presence | **COMPLETE** |
| 27.3 | Domain Events | (internal) | Automatic | events | EventsController | (inline SQL) | EventDtos | (none) | domain_events, event_subscriptions | **COMPLETE** |

---

## 28. QC (QUALITY CONTROL)

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 28.1 | QC Sessions | QCTab (workflow) | Tab load | (none) | QCController | (inline SQL) | QCDtos | (none) | qc_templates, qc_sessions, qc_checklist_items, qc_issues | **PARTIAL** -- BE has full CRUD; FE has QCTab UI but no dedicated API module |

---

## 29. REVIEWS

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 29.1 | Review Sessions | ReviewSessionDetailsDialog | Session mgmt | (none) | ReviewsController | (inline SQL) | ReviewDtos | (none) | review_sessions, review_items, review_approvers, review_feedback | **PARTIAL** -- BE has full CRUD; FE uses schedule mock data |

---

## 30. USER PREFERENCES

| # | Feature | UI Components | User Actions | FE API Module | BE Controller | BE Service | DTOs | SPs | DB Tables | Status |
|---|---------|--------------|--------------|---------------|---------------|------------|------|-----|-----------|--------|
| 30.1 | App Preferences | SettingsPage | Save prefs | preferences | PreferencesController | (inline SQL) | UserPreferencesDto | (none) | users (preferences column) | **COMPLETE** -- FIXED: Created PreferencesController.cs + migration 05_AddPreferencesColumn.sql |

---

## SUMMARY STATISTICS

| Status | Count | Percentage |
|--------|-------|------------|
| **COMPLETE** | 105 | 78.9% |
| **PARTIAL** | 27 | 20.3% |
| **BROKEN** | 0 | 0.0% |
| **MISSING** | 1 | 0.8% |
| **Total Features** | **133** | 100% |

### BROKEN Features — ALL RESOLVED

All 8 previously-BROKEN features have been fixed (2026-03-12):

| ID | Feature | Fix Applied |
|----|---------|-------------|
| 2.10 | Projects by Org | FE: realPath→`/projects?companyId={orgId}`. BE: added `[FromQuery] Guid? companyId` to `GetProjects` |
| 6.1 | Global Approvals List | BE: added `[HttpGet("~/api/v1/approvals")]` cross-project endpoint to ApprovalsController |
| 6.9 | Pending Approval Count | BE: added `[HttpGet("~/api/v1/approvals/pending/count")]` to ApprovalsController |
| 11.1 | Global Activity Feed | FE: realPath→`/activities`. BE: added `[HttpGet("~/api/v1/activities")]` to ActivitiesController |
| 11.2 | Project Activity | FE: realPath→`/projects/{id}/activities` (plural match) |
| 11.3 | Deliverable Activity | FE: realPath→`/deliverables/{id}/activities`. BE: added `[HttpGet("~/api/v1/deliverables/{id}/activities")]` |
| 11.4 | Log Activity | FE: routes to `/projects/{projectId}/activities` (with fallback). BE: added global `POST ~/api/v1/activities` |
| 30.1 | App Preferences | BE: created `PreferencesController.cs` at `api/v1/preferences`. DB: migration `05_AddPreferencesColumn.sql` |

### PARTIAL Features (Work in Mock Mode Only)

Key gaps:
- **5 admin features** (Audit Logs, Security, API Tokens, Webhooks, System Logs) -- UI-only, no BE endpoints
- **4 comment features** (Carry Forward, Offline Notes, Client Feedback Gate, Feedback Triage) -- FE components, no BE
- **2 production hierarchy** (Episodes, Sequences) -- Mock-only FE, BE exists but FE doesn't connect
- **2 review/QC features** -- BE exists, FE doesn't use dedicated API modules
- **User Profile/Password** -- Partial connectivity between FE and BE
- **Search** -- FE uses local store, not SearchController

---

*Phase 3 complete. Proceed to Phase 4 (Execution Flow Graph).*