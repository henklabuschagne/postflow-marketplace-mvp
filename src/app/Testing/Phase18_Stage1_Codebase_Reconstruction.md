# Phase 18: 10x AI Codebase Verification Method
## Stage 1 -- Codebase Reconstruction

**Date:** 2026-03-12
**Status:** COMPLETE
**Methodology:** Reverse-engineer the entire system structure and produce a machine-understandable model. Do NOT evaluate correctness -- reconstruct the system so later stages can verify it.

---

## 1. MODULE MAP

### 1.1 Frontend -- React Components (119 total)

#### Layouts & Shell (10)
| Component | File | Purpose |
|-----------|------|---------|
| AppShell | `/components/layouts/AppShell.tsx` | Global app wrapper (sidebar, theme, auth gate) |
| RootLayout | `/components/layouts/RootLayout.tsx` | React Router outlet wrapper |
| GlobalTopBar | `/components/layouts/GlobalTopBar.tsx` | Global navigation bar |
| TopBar | `/components/layouts/TopBar.tsx` | Project-level top bar |
| ProjectsLayout | `/components/layouts/ProjectsLayout.tsx` | Projects list layout |
| ProjectLevelLayout | `/components/layouts/ProjectLevelLayout.tsx` | Single project layout wrapper |
| ProjectDetailLayout | `/components/layouts/ProjectDetailLayout.tsx` | Project detail page layout |
| ProjectContentLayout | `/components/layouts/ProjectContentLayout.tsx` | Content area within project |
| GridListTemplate | `/components/layouts/content-templates/GridListTemplate.tsx` | Reusable grid/list template |
| ScheduleTemplate | `/components/layouts/content-templates/ScheduleTemplate.tsx` | Schedule view template |
| SettingsTemplate | `/components/layouts/content-templates/SettingsTemplate.tsx` | Settings view template |
| ListGridLayout | `/components/layouts/layout-templates/ListGridLayout.tsx` | List/Grid toggle layout |

#### Pages (4)
| Page | File | Route |
|------|------|-------|
| ProjectsPage | `/pages/ProjectsPage.tsx` | `/` (index) |
| DeliverablesPage | `/pages/DeliverablesPage.tsx` | `/projects/:projectId` |
| DeliverableDetailPage | `/pages/DeliverableDetailPage.tsx` | `/projects/:projectId/deliverables/:deliverableId` |
| NotFoundPage | `/pages/NotFoundPage.tsx` | `/*` (catch-all) |

#### Auth (2)
| Component | File |
|-----------|------|
| LoginForm | `/components/auth/LoginForm.tsx` |
| SignUpForm | `/components/auth/SignUpForm.tsx` |

#### Dashboard (2)
| Component | File |
|-----------|------|
| ProjectsDashboard | `/components/dashboard/ProjectsDashboard.tsx` |
| UnifiedDashboard | `/components/dashboard/UnifiedDashboard.tsx` |

#### Project Management (7)
| Component | File |
|-----------|------|
| CreateProjectDialog | `/components/project/CreateProjectDialog.tsx` |
| EditProjectDialog | `/components/project/EditProjectDialog.tsx` |
| ProjectOverviewDashboard | `/components/project/ProjectOverviewDashboard.tsx` |
| ProjectSettings | `/components/project/ProjectSettings.tsx` |
| ProjectTeam | `/components/project/ProjectTeam.tsx` |
| ProjectAssetsView | `/components/project/ProjectAssetsView.tsx` |
| ProjectScheduleView | `/components/project/ProjectScheduleView.tsx` |

#### Deliverables (5)
| Component | File |
|-----------|------|
| CreateDeliverableDialog | `/components/deliverables/CreateDeliverableDialog.tsx` |
| EditDeliverableDialog | `/components/deliverables/EditDeliverableDialog.tsx` |
| DeliverableCard | `/components/deliverables/DeliverableCard.tsx` |
| DeliverableListItem | `/components/deliverables/DeliverableListItem.tsx` |
| DeliverablesListView | `/components/deliverables/DeliverablesListView.tsx` |

#### Shots & Production Pipeline (9)
| Component | File |
|-----------|------|
| ShotManagement | `/components/project/shots/ShotManagement.tsx` |
| ShotsList | `/components/project/shots/ShotsList.tsx` |
| ShotDetailPanel | `/components/project/shots/ShotDetailPanel.tsx` |
| ShotProgressDashboard | `/components/project/shots/ShotProgressDashboard.tsx` |
| EpisodesList | `/components/project/shots/EpisodesList.tsx` |
| SequencesList | `/components/project/shots/SequencesList.tsx` |
| BulkShotImport | `/components/project/shots/BulkShotImport.tsx` |
| FrameAnnotationCanvas | `/components/project/shots/FrameAnnotationCanvas.tsx` |
| MentionCommentInput | `/components/project/shots/MentionCommentInput.tsx` |

#### Approvals (8)
| Component | File |
|-----------|------|
| ApprovalsPage | `/components/approvals/ApprovalsPage.tsx` |
| ApprovalDetailsDialog | `/components/approvals/ApprovalDetailsDialog.tsx` |
| ApprovalChainView | `/components/approvals/ApprovalChainView.tsx` |
| ApprovalBindingWarning | `/components/approvals/ApprovalBindingWarning.tsx` |
| SubmitForReviewDialog | `/components/approvals/SubmitForReviewDialog.tsx` |
| DelegateApprovalDialog | `/components/approvals/DelegateApprovalDialog.tsx` |
| PictureLockDialog | `/components/approvals/PictureLockDialog.tsx` |
| VersionLockBanner | `/components/approvals/VersionLockBanner.tsx` |
| WorkflowLockBanner | `/components/approvals/WorkflowLockBanner.tsx` |

#### Comments & Feedback (10)
| Component | File |
|-----------|------|
| AICommentSummary | `/components/comments/AICommentSummary.tsx` |
| AISmartTaskDialog | `/components/comments/AISmartTaskDialog.tsx` |
| ClientFeedbackGatePanel | `/components/comments/ClientFeedbackGatePanel.tsx` |
| CommentCarryForwardDialog | `/components/comments/CommentCarryForwardDialog.tsx` |
| CommentHeatmap | `/components/comments/CommentHeatmap.tsx` |
| CommentPriorityBadge | `/components/comments/CommentPriorityBadge.tsx` |
| CommentVisibilityBadge | `/components/comments/CommentVisibilityBadge.tsx` |
| CommentVisibilityPicker | `/components/comments/CommentVisibilityPicker.tsx` |
| FeedbackTriagePanel | `/components/comments/FeedbackTriagePanel.tsx` |
| OfflineNotesImporter | `/components/comments/OfflineNotesImporter.tsx` |

#### Annotations (1)
| Component | File |
|-----------|------|
| AnnotationOverlay | `/components/annotations/AnnotationOverlay.tsx` |

#### Version Control (10)
| Component | File |
|-----------|------|
| VersionControlView | `/components/version-control/VersionControlView.tsx` |
| VersionComparisonView | `/components/version-control/VersionComparisonView.tsx` |
| VersionDetailsPanel | `/components/version-control/VersionDetailsPanel.tsx` |
| VersionTreeVisualization | `/components/version-control/VersionTreeVisualization.tsx` |
| DependencyEditor | `/components/version-control/dependencies/DependencyEditor.tsx` |
| DependencyGraphView | `/components/version-control/dependencies/DependencyGraphView.tsx` |
| OutdatedBanner | `/components/version-control/dependencies/OutdatedBanner.tsx` |
| RebuildSuggestions | `/components/version-control/dependencies/RebuildSuggestions.tsx` |
| VersionImpactWarning | `/components/version-control/dependencies/VersionImpactWarning.tsx` |

#### Versions (5)
| Component | File |
|-----------|------|
| CreateVersionDialog | `/components/versions/CreateVersionDialog.tsx` |
| LinkFilesToVersionDialog | `/components/versions/LinkFilesToVersionDialog.tsx` |
| VersionComparisonModal | `/components/versions/VersionComparisonModal.tsx` |
| VersionHistory | `/components/versions/VersionHistory.tsx` |
| VisualVersionComparison | `/components/versions/VisualVersionComparison.tsx` |

#### Workflow Tabs (11)
| Component | File |
|-----------|------|
| ADRTab | `/components/workflow/ADRTab.tsx` |
| ColorGradingTab | `/components/workflow/ColorGradingTab.tsx` |
| DeliveryTab | `/components/workflow/DeliveryTab.tsx` |
| EditingTab | `/components/workflow/EditingTab.tsx` |
| FoleyTab | `/components/workflow/FoleyTab.tsx` |
| MusicTab | `/components/workflow/MusicTab.tsx` |
| QCTab | `/components/workflow/QCTab.tsx` |
| SoundDesignTab | `/components/workflow/SoundDesignTab.tsx` |
| SubtitlesTab | `/components/workflow/SubtitlesTab.tsx` |
| VFXTab | `/components/workflow/VFXTab.tsx` |
| WorkflowComments | `/components/workflow/WorkflowComments.tsx` |

#### Schedule (12)
| Component | File |
|-----------|------|
| ScheduleManager | `/components/schedule/ScheduleManager.tsx` |
| CalendarView | `/components/schedule/CalendarView.tsx` |
| GanttChartView | `/components/schedule/GanttChartView.tsx` |
| ListView | `/components/schedule/ListView.tsx` |
| CreateTaskDialog | `/components/schedule/CreateTaskDialog.tsx` |
| TaskDetailsDialog | `/components/schedule/TaskDetailsDialog.tsx` |
| CreateMilestoneDialog | `/components/schedule/CreateMilestoneDialog.tsx` |
| ReviewSessionDetailsDialog | `/components/schedule/ReviewSessionDetailsDialog.tsx` |
| ActionItemDetailsDialog | `/components/schedule/ActionItemDetailsDialog.tsx` |
| ScheduleChangeRequestDialog | `/components/schedule/ScheduleChangeRequestDialog.tsx` |
| ScheduleIntegrationPanel | `/components/schedule/ScheduleIntegrationPanel.tsx` |
| ScheduleNotificationSettings | `/components/schedule/ScheduleNotificationSettings.tsx` |
| UserAvailabilityDialog | `/components/schedule/UserAvailabilityDialog.tsx` |
| WorkflowAdvanceDialog | `/components/schedule/WorkflowAdvanceDialog.tsx` |

#### Messaging (10)
| Component | File |
|-----------|------|
| MessagingHub | `/components/messaging/MessagingHub.tsx` |
| ChatList | `/components/messaging/ChatList.tsx` |
| ChatWindow | `/components/messaging/ChatWindow.tsx` |
| ChatSettingsDialog | `/components/messaging/ChatSettingsDialog.tsx` |
| NewChatDialog | `/components/messaging/NewChatDialog.tsx` |
| MentionAutocomplete | `/components/messaging/MentionAutocomplete.tsx` |
| MessageActionCard | `/components/messaging/MessageActionCard.tsx` |
| MessageReferenceCard | `/components/messaging/MessageReferenceCard.tsx` |
| ReferenceAutocomplete | `/components/messaging/ReferenceAutocomplete.tsx` |
| SlashCommandAutocomplete | `/components/messaging/SlashCommandAutocomplete.tsx` |
| SlashCommandConfirmDialog | `/components/messaging/SlashCommandConfirmDialog.tsx` |

#### Assets & Storage (6)
| Component | File |
|-----------|------|
| AssetManagementView | `/components/assets/AssetManagementView.tsx` |
| AssetPreviewDialog | `/components/assets/AssetPreviewDialog.tsx` |
| AssetUploadDialog | `/components/assets/AssetUploadDialog.tsx` |
| CreateFolderDialog | `/components/assets/CreateFolderDialog.tsx` |
| CreateTagDialog | `/components/assets/CreateTagDialog.tsx` |
| LinkAssetsDialog | `/components/storage/LinkAssetsDialog.tsx` |
| StorageConnectionDialog | `/components/storage/StorageConnectionDialog.tsx` |
| GoogleDriveFileBrowser | `/components/player/GoogleDriveFileBrowser.tsx` |

#### AI Features (7)
| Component | File |
|-----------|------|
| AIChatAssistant | `/components/ai/AIChatAssistant.tsx` |
| AIQCAnalysis | `/components/ai/AIQCAnalysis.tsx` |
| AISchedulePrediction | `/components/ai/AISchedulePrediction.tsx` |
| AISemanticDuplicates | `/components/ai/AISemanticDuplicates.tsx` |
| AITranscriptionPanel | `/components/ai/AITranscriptionPanel.tsx` |
| AITranslationPanel | `/components/ai/AITranslationPanel.tsx` |
| AIVersionChangelog | `/components/ai/AIVersionChangelog.tsx` |

#### AI Settings (5)
| Component | File |
|-----------|------|
| AISettingsPage | `/components/settings/ai/AISettingsPage.tsx` |
| AIConnectionDialog | `/components/settings/ai/AIConnectionDialog.tsx` |
| AIFeatureToggle | `/components/settings/ai/AIFeatureToggle.tsx` |
| AIProviderCard | `/components/settings/ai/AIProviderCard.tsx` |
| AIUsageDashboard | `/components/settings/ai/AIUsageDashboard.tsx` |

#### Admin / Super Admin (11)
| Component | File |
|-----------|------|
| AllUsersPage | `/components/admin/AllUsersPage.tsx` |
| OrganizationsPage | `/components/admin/OrganizationsPage.tsx` |
| AuditLogsPage | `/components/admin/AuditLogsPage.tsx` |
| SystemLogsPage | `/components/admin/SystemLogsPage.tsx` |
| SecurityPage | `/components/admin/SecurityPage.tsx` |
| APITokensPage | `/components/admin/APITokensPage.tsx` |
| WebhooksPage | `/components/admin/WebhooksPage.tsx` |
| WorkflowTemplatesPage | `/components/admin/WorkflowTemplatesPage.tsx` |
| WorkflowStateGraphEditor | `/components/admin/WorkflowStateGraphEditor.tsx` |
| DevApiPanel | `/components/admin/DevApiPanel.tsx` |
| TeamColorSettings | `/components/admin/TeamColorSettings.tsx` |

#### Super Admin Platform (4)
| Component | File |
|-----------|------|
| PlatformAnalytics | `/components/superadmin/PlatformAnalytics.tsx` |
| PlatformSettingsPage | `/components/superadmin/PlatformSettingsPage.tsx` |
| PricingConfiguration | `/components/superadmin/PricingConfiguration.tsx` |
| SystemFeaturesPage | `/components/superadmin/SystemFeaturesPage.tsx` |

#### Other Features
| Component | File |
|-----------|------|
| ProfileSettings | `/components/ProfileSettings.tsx` |
| SettingsPage | `/components/settings/SettingsPage.tsx` |
| ActivityFeedPage | `/components/activity/ActivityFeedPage.tsx` |
| AnalyticsPage | `/components/analytics/AnalyticsPage.tsx` |
| NotificationBell | `/components/notifications/NotificationBell.tsx` |
| NotificationsPage | `/components/notifications/NotificationsPage.tsx` |
| ClientReviewPortal | `/components/client/ClientReviewPortal.tsx` |
| IntegrationsPage | `/components/integrations/IntegrationsPage.tsx` |
| TeamsPage | `/components/team/TeamsPage.tsx` |
| CreateTeamDialog | `/components/team/CreateTeamDialog.tsx` |
| TeamColorConfigurator | `/components/team/TeamColorConfigurator.tsx` |
| EnhancedTimeline | `/components/timeline/EnhancedTimeline.tsx` |
| TimelinePlayer | `/components/mockup/TimelinePlayer.tsx` |
| ExportDialog | `/components/export/ExportDialog.tsx` |
| DeliveryTrackingView | `/components/delivery/DeliveryTrackingView.tsx` |
| ShareLinkDialog | `/components/share/ShareLinkDialog.tsx` |
| CommandPalette | `/components/search/CommandPalette.tsx` |
| KeyboardShortcutsHelp | `/components/help/KeyboardShortcutsHelp.tsx` |
| ProjectWorkspaceStreamlined | `/components/workspace/ProjectWorkspaceStreamlined.tsx` |
| ErrorBoundary | `/components/ErrorBoundary.tsx` |

### 1.2 Frontend -- Hooks (6)
| Hook | File | Purpose |
|------|------|---------|
| useAppStore | `/hooks/useAppStore.ts` | Central state store subscription & action dispatch |
| useApi | `/hooks/useApi.ts` | Generic API call wrapper with loading/error state |
| usePermissions | `/hooks/usePermissions.tsx` | Permission checking for current user |
| useRBAC | `/hooks/useRBAC.ts` | Role-based access control hook |
| useKeyboardShortcuts | `/hooks/useKeyboardShortcuts.ts` | Global keyboard shortcut manager |
| useAIUsageTracking | `/hooks/useAIUsageTracking.ts` | AI token usage tracking |

### 1.3 Frontend -- Contexts (4)
| Context | File | Purpose |
|---------|------|---------|
| AuthContext | `/contexts/AuthContext.tsx` | User auth state, login/logout |
| ThemeContext | `/contexts/ThemeContext.tsx` | Dark/light theme toggle |
| ToastContext | `/contexts/ToastContext.tsx` | Toast notification dispatch |
| AIContext | `/contexts/AIContext.tsx` | AI provider & feature config state |

### 1.4 Frontend -- API Layer (54 modules)
All in `/lib/api/`. Each module provides mock handlers + real backend fetch functions.

| Module | File | Domain |
|--------|------|--------|
| config | `config.ts` | Transport layer, JWT management, dual-mode routing |
| types | `types.ts` | ApiResponse, ApiResult, PaginatedData types |
| adapters | `adapters.ts` | Backend DTO <-> Frontend type transformations |
| projects | `projects.ts` | Project CRUD |
| deliverables | `deliverables.ts` | Deliverable CRUD |
| approvals | `approvals.ts` | Approval requests, stages, decisions |
| notifications | `notifications.ts` | Notification listing, mark read |
| activity | `activity.ts` | Activity feed/log |
| preferences | `preferences.ts` | User preferences |
| teams | `teams.ts` | Project team management |
| schedule | `schedule.ts` | Tasks, milestones, calendar |
| assets | `assets.ts` | Asset folders, tags, files |
| comments | `comments.ts` | File comments, replies, resolve |
| messaging | `messaging.ts` | Chat/messages |
| versionControl | `versionControl.ts` | Version control assets |
| fileVersions | `fileVersions.ts` | File version management |
| userAvailability | `userAvailability.ts` | User availability/time-off |
| changeRequests | `changeRequests.ts` | Schedule change requests |
| customTeams | `customTeams.ts` | Org-level custom teams |
| featureFlags | `featureFlags.ts` | Feature flag management |
| versions | `versions.ts` | Unified versions (Phase 0) |
| episodes | `episodes.ts` | Episode hierarchy |
| sequences | `sequences.ts` | Sequence hierarchy |
| shots | `shots.ts` | Shot management |
| versionDependencies | `versionDependencies.ts` | Dependency graph |
| workflowTemplates | `workflowTemplates.ts` | Configurable workflow state machine |
| analytics | `analytics.ts` | Project/org analytics |
| platformAnalytics | `platformAnalytics.ts` | Super admin platform analytics |
| shareLinks | `shareLinks.ts` | Share links & client review |
| exports | `exports.ts` | Export job tracking |
| delivery | `delivery.ts` | Delivery pipeline |
| events | `events.ts` | Event architecture & audit trail |
| workflowStatuses | `workflowStatuses.ts` | Workflow status transitions |
| billing | `billing.ts` | Billing & subscription |
| clientPortal | `clientPortal.ts` | Client review portal |
| collaboration | `collaboration.ts` | Real-time collaboration |
| fileComparison | `fileComparison.ts` | File version comparison |
| invoices | `invoices.ts` | Invoice management |
| media | `media.ts` | Media processing |
| payments | `payments.ts` | Payment processing |
| pricing | `pricing.ts` | Pricing tiers |
| storage | `storage.ts` | Storage browser |
| subtitles | `subtitles.ts` | Subtitle management |
| timeTracking | `timeTracking.ts` | Time tracking |
| timeline | `timeline.ts` | Timeline conform/export |
| trial | `trial.ts` | Trial management |
| usage | `usage.ts` | Usage limits |
| googleDrive | `googleDrive.ts` | Google Drive integration |
| ai | `ai.ts` | BYOK AI configuration |
| aiFeatures | `aiFeatures.ts` | AI feature endpoints |
| qc | `qc.ts` | QC sessions, templates, issues |
| dashboard | `dashboard.ts` | Dashboard stats |
| admin | `admin.ts` | Super admin platform management |
| users | `users.ts` | User profile endpoints |
| reviews | `reviews.ts` | Review session management |
| search | `search.ts` | Global search |

### 1.5 Frontend -- Type Definitions (19 modules)
All in `/types/`:
`ai.types.ts`, `analytics.types.ts`, `approval.types.ts`, `asset.types.ts`, `billing.types.ts`, `comment.types.ts`, `dependency.types.ts`, `event.types.ts`, `export.types.ts`, `messaging.types.ts`, `production.types.ts`, `project.types.ts`, `schedule.types.ts`, `shareLink.types.ts`, `storage.types.ts`, `version.types.ts`, `versionControl.types.ts`, `workflow.types.ts`, `workflowTemplate.types.ts`

### 1.6 Frontend -- State & Utility Libraries
| File | Purpose |
|------|---------|
| `/lib/appStore.ts` | Central mutable state store with pub/sub |
| `/lib/bridgeInit.ts` | Cross-domain bridge initialization (approval->schedule sync) |
| `/lib/workflowBridge.ts` | Workflow -> Schedule/Activity/Notification side effects |
| `/lib/workflowStatusStore.ts` | Workflow status state machine with transition callbacks |
| `/lib/navigationService.ts` | Programmatic navigation helper |
| `/lib/permissions.ts` | Permission constants |
| `/lib/permissionsEngine.ts` | Permission evaluation engine |
| `/lib/adapters.ts` | Legacy adapters (root-level) |
| `/lib/approvals/converters.ts` | Approval type converters |
| `/lib/schedule/converters.ts` | Schedule type converters |
| `/lib/utils.ts` | General utilities |
| `/lib/teamColors.ts` | Team color definitions |
| `/lib/utils/exportService.ts` | Export formatting service |
| `/lib/utils/shareLinkService.ts` | Share link utilities |
| `/lib/utils/storageService.ts` | Storage calculation utilities |
| `/lib/messagingActions.ts` | Messaging slash command actions |

### 1.7 Frontend -- Mock Data (12 modules)
All in `/lib/`:
`mockData.ts`, `mockServices.ts`, `mockUsers.ts`, `multiOrgMockData.ts`, `productionMockData.ts`, `projectHierarchyMockData.ts`, `projectTeamsData.ts`, `projectWorkspaceMockData.ts`, `scheduleMockData.ts`, `storageMockData.ts`, `teamManagementMockData.ts`, `teamWorkflowMockData.ts`, `timelineMockData.ts`, `versionControlMockData.ts`, `fileVersionsMockData.ts`

### 1.8 Backend -- Controllers (60)
All in `/dotnet-backend/Controllers/`:

| Controller | File | Route Prefix |
|------------|------|-------------|
| AuthController | `AuthController.cs` | `/api/v1/auth` |
| ProjectsController | `ProjectsController.cs` | `/api/v1/projects` |
| FilesController | `FilesController.cs` | `/api/v1/projects/{projectId}/files` |
| CommentsController | `CommentsController.cs` | `/api/v1/projects/{projectId}/files/{fileId}/comments` |
| ApprovalsController | `ApprovalsController.cs` | `/api/v1/projects/{projectId}/approvals` |
| ShotsController | `ShotsController.cs` | `/api/v1/projects/{projectId}/shots` |
| TeamsController | `TeamsController.cs` | `/api/v1/projects/{projectId}/teams` |
| ScheduleController | `ScheduleController.cs` | `/api/v1/projects/{projectId}/schedule` |
| ActivitiesController | `ActivitiesController.cs` | `/api/v1/projects/{projectId}/activities` |
| BillingController | `BillingController.cs` | `/api/v1/billing` |
| InvoicesController | `InvoicesController.cs` | `/api/v1/invoices` |
| InvoicesController_Extended | `InvoicesController_Extended.cs` | `/api/v1/invoices` (PDF endpoints) |
| PaymentsController | `PaymentsController.cs` | `/api/v1/payments` |
| PricingController | `PricingController.cs` | `/api/v1/pricing` |
| AdminController | `AdminController.cs` | `/api/v1/admin` |
| UsersController | `UsersController.cs` | `/api/v1/users` |
| NotificationsController | `NotificationsController.cs` | `/api/v1/notifications` |
| DashboardController | `DashboardController.cs` | `/api/v1/dashboard` |
| AnalyticsController | `AnalyticsController.cs` | `/api/v1/analytics` |
| SearchController | `SearchController.cs` | `/api/v1/search` |
| CollaborationController | `CollaborationController.cs` | `/api/v1/collaboration` |
| MessagingController | `MessagingController.cs` | `/api/v1/messaging` |
| DeliverablesController | `DeliverablesController.cs` | `/api/v1/projects/{projectId}/deliverables` |
| EpisodesController | `EpisodesController.cs` | `/api/v1/projects/{projectId}/episodes` |
| SequencesController | `SequencesController.cs` | `/api/v1/projects/{projectId}/episodes/{episodeId}/sequences` |
| VersionControlController | `VersionControlController.cs` | `/api/v1/version-control` |
| VersionDependenciesController | `VersionDependenciesController.cs` | `/api/v1/version-dependencies` |
| WorkflowsController | `WorkflowsController.cs` | `/api/v1/projects/{projectId}/workflows` |
| WorkflowStatusesController | `WorkflowStatusesController.cs` | `/api/v1/workflow-statuses` |
| ShareLinksController | `ShareLinksController.cs` | `/api/v1/share-links` |
| ClientPortalController | `ClientPortalController.cs` | `/api/v1/client-portal` |
| ReviewsController | `ReviewsController.cs` | `/api/v1/projects/{projectId}/reviews` |
| ExportsController | `ExportsController.cs` | `/api/v1/exports` |
| DeliveryController | `DeliveryController.cs` | `/api/v1/delivery` |
| EventsController | `EventsController.cs` | `/api/v1/events` |
| AssetsController | `AssetsController.cs` | `/api/v1/projects/{projectId}/assets` |
| StorageController | `StorageController.cs` | `/api/v1/storage` |
| GoogleDriveController | `GoogleDriveController.cs` | `/api/v1/google-drive` |
| MediaController | `MediaController.cs` | `/api/v1/media` |
| FileComparisonController | `FileComparisonController.cs` | `/api/v1/file-comparison` |
| SubtitlesController | `SubtitlesController.cs` | `/api/v1/subtitles` |
| TimelineController | `TimelineController.cs` | `/api/v1/timeline` |
| TimeTrackingController | `TimeTrackingController.cs` | `/api/v1/time-tracking` |
| QCController | `QCController.cs` | `/api/v1/projects/{projectId}/qc` |
| CustomTeamsController | `CustomTeamsController.cs` | `/api/v1/custom-teams` |
| ChangeRequestsController | `ChangeRequestsController.cs` | `/api/v1/change-requests` |
| UserAvailabilityController | `UserAvailabilityController.cs` | `/api/v1/user-availability` |
| PreferencesController | `PreferencesController.cs` | `/api/v1/preferences` |
| FeatureFlagsController | `FeatureFlagsController.cs` | `/api/v1/feature-flags` |
| IntegrationsController | `IntegrationsController.cs` | `/api/v1/integrations` |
| AutomationController | `AutomationController.cs` | `/api/v1/automation` |
| TrialController | `TrialController.cs` | `/api/v1/trial` |
| UsageController | `UsageController.cs` | `/api/v1/usage` |
| HealthController | `HealthController.cs` | `/health` |
| DebugController | `DebugController.cs` | `/api/v1/debug` |
| AIConfigurationController | `AIConfigurationController.cs` | `/api/v1/ai/configuration` |
| AIFeaturesController | `AIFeaturesController.cs` | `/api/v1/ai/features` |
| AIUsageController | `AIUsageController.cs` | `/api/v1/ai/usage` |
| DependenciesController | `DependenciesController.cs` | `/api/v1/dependencies` |

### 1.9 Backend -- DTOs (42 files)
All in `/dotnet-backend/DTOs/`:
`ActivityDtos.cs`, `AdminDtos.cs`, `ApprovalDtos.cs`, `AuthDtos.cs`, `BillingDtos.cs`, `ChangeRequestDtos.cs`, `ClientPortalDtos.cs`, `CollaborationDtos.cs`, `CommentDtos.cs`, `CustomTeamDtos.cs`, `DashboardDtos.cs`, `DeliverableDtos.cs`, `DependencyDtos.cs`, `EpisodeSequenceDtos.cs`, `EventDtos.cs`, `ExportDeliveryDtos.cs`, `FileComparisonDtos.cs`, `FileDtos.cs`, `GoogleDriveDtos.cs`, `IntegrationDtos.cs`, `InvoicePdfDtos.cs`, `MediaDtos.cs`, `MessagingDtos.cs`, `NotificationDtos.cs`, `PricingDTOs.cs`, `ProjectDtos.cs`, `QCDtos.cs`, `ReviewDtos.cs`, `ScheduleDtos.cs`, `SearchDtos.cs`, `ShareLinkDtos.cs`, `ShotDtos.cs`, `StorageBrowserDtos.cs`, `SubtitleDtos.cs`, `TeamDtos.cs`, `TimeTrackingDtos.cs`, `TimelineDtos.cs`, `UnifiedVersionDtos.cs`, `UserAvailabilityDtos.cs`, `VersionControlAssetDtos.cs`, `VersionDependencyDtos.cs`, `WorkflowDtos.cs`, `WorkflowStatusDtos.cs`

### 1.10 Backend -- Services (20)
All in `/dotnet-backend/Services/`:

| Service | Interface | Purpose |
|---------|-----------|---------|
| AdminService | IAdminService | Platform admin operations |
| ActivityLoggingService | -- | Activity log writing |
| AICredentialEncryptionService | -- | BYOK AI credential encryption |
| AIProviderService | IAIProviderService | AI provider routing & invocation |
| BillingAutomationService | -- | Recurring billing, invoice generation |
| DatabaseConnectionFactory | -- | SQL connection factory |
| DtoAdapterService | -- | DTO transformation helpers |
| EmailNotificationService | -- | Email dispatch |
| FileComparisonService | IFileComparisonService | File version diffing |
| InvoicePdfService | IInvoicePdfService | Invoice PDF generation |
| NotificationService | INotificationService | In-app notification dispatch |
| PdfGenerationService | -- | Generic PDF rendering |
| SearchService | ISearchService | Full-text search |
| StorageBrowserService | IStorageBrowserService | Cloud storage file browsing |
| StripePaymentService | -- | Stripe payment processing |
| TrialManagementService | -- | Trial expiration & conversion |
| UserContext | IUserContext | Per-request user/tenant resolution |

### 1.11 Backend -- Middleware (2)
| Middleware | File | Purpose |
|-----------|------|---------|
| TenantMiddleware | `Middleware/TenantMiddleware.cs` | Extracts company_id from JWT, enforces tenant context |
| ErrorSanitizationMiddleware | `Middleware/ErrorSanitizationMiddleware.cs` | Strips stack traces from error responses |

### 1.12 Backend -- Helpers (1)
| Helper | File | Purpose |
|--------|------|---------|
| TenantGuard | `Helpers/TenantGuard.cs` | Tenant isolation guard for SQL queries |

### 1.13 Backend -- Background Jobs (1)
| Job | File | Purpose |
|-----|------|---------|
| BillingBackgroundJob | `Jobs/BillingBackgroundJob.cs` | Recurring billing: invoice generation, overdue detection, trial expiration, revenue stats |

### 1.14 Backend -- Stored Procedures (13)
| Procedure | File | Used By |
|-----------|------|---------|
| sp_GetUserByEmail | `02_AuthStoredProcedures.sql` | AuthController.Login |
| sp_GetCompanyById | `02_AuthStoredProcedures.sql` | AuthController.Login |
| sp_CheckEmailExists | `02_AuthStoredProcedures.sql` | AuthController.Register |
| sp_CreateCompany | `02_AuthStoredProcedures.sql` | AuthController.Register |
| sp_CreateUser | `02_AuthStoredProcedures.sql` | AuthController.Register |
| sp_CreateSubscription | `02_AuthStoredProcedures.sql` | AuthController.Register |
| sp_ValidateRefreshToken | `02_AuthStoredProcedures.sql` | AuthController.RefreshToken |
| sp_SaveRefreshToken | `02_AuthStoredProcedures.sql` | AuthController.Login/Register |
| sp_RevokeRefreshToken | `02_AuthStoredProcedures.sql` | AuthController.Logout |
| sp_UpdateLastLogin | `02_AuthStoredProcedures.sql` | AuthController.Login |
| update_platform_revenue_stats | `02_AuthStoredProcedures.sql` | BillingBackgroundJob |
| mark_invoice_paid | `07_Phase7_SP_Fixes.sql` | StripePaymentService, InvoicesController |
| check_overdue_invoices | `07_Phase7_SP_Fixes.sql` | BillingBackgroundJob |

### 1.15 Database Tables (62 total)

#### Core Schema (`01_CoreTables.sql`) -- 34 tables
1. `companies` -- Tenant/organization
2. `users` -- User accounts (FK -> companies)
3. `refresh_tokens` -- JWT refresh tokens
4. `projects` -- Projects (FK -> companies)
5. `project_members` -- Project membership & permissions
6. `project_files` -- Uploaded files w/ media metadata
7. `file_versions` -- File version history
8. `file_comments` -- Timecoded file comments
9. `comments` -- General/client comments
10. `shots` -- VFX shots
11. `shot_departments` -- Per-department shot status
12. `shot_tags` -- Shot tags
13. `shot_dependencies` -- Shot-to-shot dependencies
14. `approval_requests` -- Approval workflow requests
15. `approval_stages` -- Multi-stage approval stages
16. `approval_stage_approvers` -- Per-stage approvers
17. `review_sessions` -- Review session tracking
18. `review_items` -- Files attached to reviews
19. `review_approvers` -- Review session approvers
20. `review_feedback` -- Review feedback items
21. `qc_templates` -- QC checklist templates
22. `qc_sessions` -- QC session instances
23. `qc_checklist_items` -- QC checklist items
24. `qc_issues` -- QC issues found
25. `teams` -- Project/org teams
26. `team_members` -- Team membership
27. `collaboration_sessions` -- Real-time collaboration sessions
28. `collaboration_participants` -- Session participants
29. `collaboration_annotations` -- Session annotations
30. `user_presence` -- Online/presence state
31. `pricing_tiers` -- Subscription tier definitions
32. `company_subscriptions` -- Active subscriptions
33. `invoices` -- Billing invoices
34. `payment_history` -- Payment records
35. `workflow_templates` -- Configurable workflow templates
36. `workflow_instances` -- Active workflow instances
37. `subtitle_tracks` -- Subtitle language tracks
38. `subtitle_cues` -- Subtitle cue entries
39. `client_portal_access` -- Client portal tokens
40. `activities` -- Activity log
41. `user_activity_summary` -- User activity aggregates
42. `platform_settings` -- Platform-level settings
43. `feature_flags` -- Feature flag toggles
44. `platform_revenue_stats` -- Revenue analytics
45. `integrations` -- Third-party integrations
46. `time_entries` -- Time tracking entries

#### Supplemental Schema (`03_SupplementalTables.sql`) -- 16 tables
47. `deliverables` -- Deliverable items within projects
48. `chats` -- Chat channels/conversations
49. `messages` -- Chat messages
50. `episodes` -- Production episodes
51. `sequences` -- Episode sequences
52. `version_control_assets` -- Version-controlled assets
53. `user_availability` -- Time-off/availability
54. `change_requests` -- Schedule change requests
55. `custom_teams` -- Org-level custom teams
56. `version_dependencies` -- Version dependency graph edges
57. `share_links` -- External share links
58. `share_link_access_logs` -- Share link access audit
59. `client_review_sessions` -- Client review sessions
60. `export_jobs` -- Export job queue
61. `delivery_packages` -- Delivery packages
62. `delivery_assets` -- Delivery package assets
63. `domain_events` -- Event audit trail
64. `event_subscriptions` -- Event webhook subscriptions
65. `workflow_statuses` -- Per-deliverable workflow state
66. `unified_versions` -- Unified version records
67. `storage_providers` -- Storage provider registry
68. `user_storage_connections` -- OAuth storage connections
69. `file_streaming_logs` -- Streaming audit

#### AI Schema (`04_AITables.sql`) -- 4 tables
70. `ai_configurations` -- BYOK AI provider configs
71. `ai_feature_configs` -- Per-feature AI settings
72. `ai_usage_records` -- AI API call tracking
73. `ai_budget_configs` -- AI spend budgets

#### Views (2)
- `subscriptions` -- Alias for `company_subscriptions`
- `v_invoices` -- Alias exposing `amount` from `total_amount`

---

## 2. DEPENDENCY GRAPH

### 2.1 Frontend Dependency Chain
```
App.tsx
  -> bridgeInit (appStore <-> workflowBridge <-> workflowStatusStore)
  -> RouterProvider (routes.ts)
       -> RootLayout
            -> ProjectsPage
            -> DeliverablesPage
            -> DeliverableDetailPage
            -> NotFoundPage
  -> AppShell
       -> AuthContext (AuthProvider)
       -> ThemeContext (ThemeProvider)
       -> AIContext (AIProvider)
       -> GlobalTopBar / TopBar
  -> ToastProvider + Toaster
  -> ErrorBoundary
```

### 2.2 State Flow
```
React Components
  -> useAppStore() hook
       -> appStore (lib/appStore.ts) -- mutable state + pub/sub
            -> api.* calls (lib/api/*.ts)
                 -> [Mock mode] mockApiCall() -- in-memory mock data
                 -> [Real mode] fetchApi() -- HTTP to .NET backend
                      -> JWT token management (config.ts)
                      -> Response adapters (adapters.ts)
```

### 2.3 Cross-Domain Bridge
```
Approval Created -> appStore.registerApprovalCreatedCallback
  -> workflowBridge.onApprovalCreated
       -> Creates schedule task + notification

Workflow Status Changed -> workflowStatusStore.registerTransitionCallback
  -> workflowBridge.onWorkflowStatusChanged
       -> Creates activity entry + notification
       -> May advance approval stages
```

### 2.4 Backend Dependency Chain
```
HTTP Request
  -> Program.cs (ASP.NET pipeline)
       -> TenantMiddleware (extracts company_id from JWT)
       -> ErrorSanitizationMiddleware (strips stack traces)
       -> JWT Authentication
       -> Rate Limiting
       -> Controller
            -> IUserContext (per-request user/tenant)
            -> SqlConnection (direct ADO.NET, not EF Core)
            -> Stored Procedures (auth flows)
            -> Inline SQL (most CRUD)
            -> Services (billing, search, PDF, etc.)
  -> BillingBackgroundJob (hosted service)
       -> BillingAutomationService
       -> TrialManagementService
```

### 2.5 Database FK Hierarchy
```
companies
  -> users (company_id)
  -> projects (company_id)
       -> project_members (project_id)
       -> project_files (project_id)
            -> file_versions (file_id)
            -> file_comments (file_id)
            -> subtitle_tracks (file_id)
       -> deliverables (project_id)
       -> shots (project_id)
            -> shot_departments (shot_id)
            -> shot_tags (shot_id)
       -> approval_requests (project_id)
            -> approval_stages (approval_request_id)
                 -> approval_stage_approvers (approval_stage_id)
       -> review_sessions (project_id)
            -> review_items (session_id)
            -> review_approvers (session_id)
            -> review_feedback (review_item_id)
       -> qc_sessions (project_id)
            -> qc_checklist_items (session_id)
            -> qc_issues (session_id)
       -> teams (project_id)
            -> team_members (team_id)
       -> collaboration_sessions (project_id)
       -> activities (project_id)
       -> episodes (project_id)
            -> sequences (episode_id)
  -> company_subscriptions (company_id)
  -> invoices (company_id)
       -> payment_history (invoice_id)
```

---

## 3. FEATURE MAP

### 3.1 Core Product Features
| ID | Feature | FE Components | BE Controller | DB Tables |
|----|---------|--------------|---------------|-----------|
| F01 | User Authentication | LoginForm, SignUpForm | AuthController | users, companies, refresh_tokens |
| F02 | Project Management | ProjectsDashboard, CreateProjectDialog, EditProjectDialog, ProjectSettings | ProjectsController | projects, project_members |
| F03 | Deliverable Management | DeliverablesListView, CreateDeliverableDialog, EditDeliverableDialog | DeliverablesController | deliverables |
| F04 | File Management | ProjectAssetsView, AssetUploadDialog | FilesController | project_files, file_versions |
| F05 | Timecoded Comments | WorkflowComments, AnnotationOverlay, MentionCommentInput | CommentsController | file_comments, comments |
| F06 | Approval Workflows | ApprovalsPage, ApprovalChainView, SubmitForReviewDialog | ApprovalsController | approval_requests, approval_stages, approval_stage_approvers |
| F07 | Review Sessions | ReviewSessionDetailsDialog | ReviewsController | review_sessions, review_items, review_approvers, review_feedback |
| F08 | Shot/VFX Pipeline | ShotManagement, ShotsList, ShotDetailPanel, ShotProgressDashboard | ShotsController | shots, shot_departments, shot_tags, shot_dependencies |
| F09 | Episode/Sequence Hierarchy | EpisodesList, SequencesList | EpisodesController, SequencesController | episodes, sequences |
| F10 | Version Control | VersionControlView, VersionComparisonView, VersionDetailsPanel | VersionControlController | version_control_assets, unified_versions |
| F11 | Version Dependencies | DependencyEditor, DependencyGraphView | VersionDependenciesController | version_dependencies |
| F12 | Workflow State Machine | WorkflowTemplatesPage, WorkflowStateGraphEditor, Workflow*Tab (x10) | WorkflowsController, WorkflowStatusesController | workflow_templates, workflow_instances, workflow_statuses |
| F13 | Schedule & Tasks | ScheduleManager, CalendarView, GanttChartView, ListView | ScheduleController | (inline SQL, schedule_tasks) |
| F14 | Team Management | ProjectTeam, TeamsPage, CreateTeamDialog | TeamsController, CustomTeamsController | teams, team_members, custom_teams |
| F15 | Messaging | MessagingHub, ChatList, ChatWindow | MessagingController | chats, messages |
| F16 | Notifications | NotificationBell, NotificationsPage | NotificationsController | (inline) |
| F17 | Activity Feed | ActivityFeedPage | ActivitiesController | activities, user_activity_summary |
| F18 | QC Sessions | QCTab, AIQCAnalysis | QCController | qc_sessions, qc_templates, qc_checklist_items, qc_issues |
| F19 | Real-time Collaboration | -- (future SignalR) | CollaborationController | collaboration_sessions, collaboration_participants, collaboration_annotations |
| F20 | Subtitles | SubtitlesTab | SubtitlesController | subtitle_tracks, subtitle_cues |
| F21 | Timeline | EnhancedTimeline, TimelinePlayer | TimelineController | (inline) |
| F22 | Time Tracking | -- | TimeTrackingController | time_entries |
| F23 | Analytics & Reporting | AnalyticsPage, PlatformAnalytics | AnalyticsController | (aggregation queries) |

### 3.2 Billing & Subscription Features
| ID | Feature | FE Components | BE Controller | DB Tables |
|----|---------|--------------|---------------|-----------|
| F24 | Subscription Management | SettingsPage | BillingController | company_subscriptions, pricing_tiers |
| F25 | Invoice Management | -- | InvoicesController, InvoicesController_Extended | invoices |
| F26 | Payment Processing | -- | PaymentsController | payment_history |
| F27 | Pricing Configuration | PricingConfiguration | PricingController | pricing_tiers |
| F28 | Trial Management | -- | TrialController | company_subscriptions |
| F29 | Usage Limits | -- | UsageController | company_subscriptions |
| F30 | Recurring Billing (BG) | -- | BillingBackgroundJob | invoices, company_subscriptions |

### 3.3 Admin & Platform Features
| ID | Feature | FE Components | BE Controller | DB Tables |
|----|---------|--------------|---------------|-----------|
| F31 | Super Admin Dashboard | PlatformSettingsPage, PlatformAnalytics | AdminController | platform_settings, platform_revenue_stats |
| F32 | Feature Flags | SystemFeaturesPage | FeatureFlagsController | feature_flags |
| F33 | User Management | AllUsersPage | AdminController, UsersController | users |
| F34 | Organization Management | OrganizationsPage | AdminController | companies |
| F35 | Audit Logs | AuditLogsPage | EventsController | domain_events |

### 3.4 Integration & External Features
| ID | Feature | FE Components | BE Controller | DB Tables |
|----|---------|--------------|---------------|-----------|
| F36 | Google Drive Integration | GoogleDriveFileBrowser, StorageConnectionDialog | GoogleDriveController, StorageController | user_storage_connections, storage_providers |
| F37 | Share Links & Client Portal | ShareLinkDialog, ClientReviewPortal | ShareLinksController, ClientPortalController | share_links, client_portal_access, client_review_sessions |
| F38 | Export/Delivery | ExportDialog, DeliveryTrackingView | ExportsController, DeliveryController | export_jobs, delivery_packages, delivery_assets |
| F39 | Integrations | IntegrationsPage | IntegrationsController | integrations |

### 3.5 AI Features (BYOK)
| ID | Feature | FE Components | BE Controller | DB Tables |
|----|---------|--------------|---------------|-----------|
| F40 | AI Configuration | AISettingsPage, AIConnectionDialog | AIConfigurationController | ai_configurations |
| F41 | AI Feature Toggles | AIFeatureToggle | AIFeaturesController | ai_feature_configs |
| F42 | AI Usage Tracking | AIUsageDashboard | AIUsageController | ai_usage_records, ai_budget_configs |
| F43 | AI Comment Summary | AICommentSummary | AIFeaturesController | (via AI provider) |
| F44 | AI Transcription | AITranscriptionPanel | AIFeaturesController | (via AI provider) |
| F45 | AI Translation | AITranslationPanel | AIFeaturesController | (via AI provider) |
| F46 | AI Smart Tasks | AISmartTaskDialog | AIFeaturesController | (via AI provider) |
| F47 | AI Schedule Prediction | AISchedulePrediction | AIFeaturesController | (via AI provider) |
| F48 | AI Semantic Duplicates | AISemanticDuplicates | AIFeaturesController | (via AI provider) |
| F49 | AI Version Changelog | AIVersionChangelog | AIFeaturesController | (via AI provider) |
| F50 | AI Chat Assistant | AIChatAssistant | AIFeaturesController | (via AI provider) |

---

## 4. USER ACTION MAP

### 4.1 Authentication Actions
| Action | Trigger | FE Handler | API Call | BE Endpoint |
|--------|---------|-----------|----------|-------------|
| Login | Login form submit | AuthContext.login() | POST /auth/login | AuthController.Login |
| Register | Sign-up form submit | AuthContext.register() | POST /auth/register | AuthController.Register |
| Logout | Logout button | AuthContext.logout() | POST /auth/logout | AuthController.Logout |
| Token Refresh | Auto (expired token) | refreshAccessToken() | POST /auth/refresh | AuthController.RefreshToken |
| Setup Super Admin | First-run setup | -- | POST /auth/setup-super-admin | AuthController.SetupSuperAdmin |

### 4.2 Project Actions
| Action | Trigger | API Call | BE Endpoint |
|--------|---------|----------|-------------|
| List Projects | Page load | GET /projects | ProjectsController.GetProjects |
| Create Project | Dialog submit | POST /projects | ProjectsController.CreateProject |
| Update Project | Edit dialog save | PUT /projects/:id | ProjectsController.UpdateProject |
| Delete Project | Delete button | DELETE /projects/:id | ProjectsController.DeleteProject |
| Get Project Details | Project page load | GET /projects/:id | ProjectsController.GetProject |
| Add Member | Team panel add | POST /projects/:id/members | ProjectsController.AddMember |
| Update Member Role | Role dropdown | PUT /projects/:id/members/:memberId | ProjectsController.UpdateMember |
| Remove Member | Remove button | DELETE /projects/:id/members/:memberId | ProjectsController.RemoveMember |

### 4.3 Approval Actions
| Action | Trigger | API Call | BE Endpoint |
|--------|---------|----------|-------------|
| List Approvals | Approvals tab load | GET /projects/:id/approvals | ApprovalsController.GetApprovals |
| Submit for Review | Dialog submit | POST /projects/:id/approvals | ApprovalsController.CreateApproval |
| Approve Stage | Approve button | POST /approvals/:id/approve | ApprovalsController.Approve |
| Reject Stage | Reject button | POST /approvals/:id/reject | ApprovalsController.Reject |
| Cancel Approval | Cancel button | POST /approvals/:id/cancel | ApprovalsController.Cancel |
| Delegate Approval | Delegate dialog | POST /approvals/:id/delegate | ApprovalsController.Delegate |

### 4.4 Comment Actions
| Action | Trigger | API Call |
|--------|---------|----------|
| Add Comment | Comment submit | POST /projects/:pid/files/:fid/comments |
| Reply to Comment | Reply submit | POST /projects/:pid/files/:fid/comments/:cid/replies |
| Resolve Comment | Resolve button | POST /projects/:pid/files/:fid/comments/:cid/resolve |
| Unresolve Comment | Unresolve button | POST /projects/:pid/files/:fid/comments/:cid/unresolve |
| Update Comment | Edit save | PUT /projects/:pid/files/:fid/comments/:cid |
| Delete Comment | Delete button | DELETE /projects/:pid/files/:fid/comments/:cid |

### 4.5 Billing Actions
| Action | Trigger | API Call |
|--------|---------|----------|
| Get Subscription | Settings load | GET /billing/subscription |
| Upgrade Tier | Upgrade button | POST /billing/upgrade |
| Get Invoices | Billing tab load | GET /invoices |
| Mark Invoice Paid | Admin action | POST /invoices/:id/mark-paid |
| Process Payment | Payment submit | POST /payments/process |

### 4.6 Background Processes
| Process | Trigger | Frequency | Handler |
|---------|---------|-----------|---------|
| Invoice Generation | BillingBackgroundJob | Daily (midnight UTC) | BillingAutomationService |
| Overdue Invoice Detection | BillingBackgroundJob | Daily (1 AM UTC) | check_overdue_invoices SP |
| Trial Expiration | BillingBackgroundJob | Daily (2 AM UTC) | TrialManagementService |
| Revenue Stats Update | BillingBackgroundJob | Daily (3 AM UTC) | update_platform_revenue_stats SP |

---

## 5. DATA FLOW MAP

### 5.1 Authentication Flow
```
LoginForm (React)
  -> AuthContext.login(email, password)
       -> [Mock] mockAuthService.login() -> localStorage
       -> [Real] POST /api/v1/auth/login
            -> AuthController.Login()
                 -> sp_GetUserByEmail(@Email)
                 -> ADV-001: isActive check
                 -> Password hash verification
                 -> JWT generation (access + refresh)
                 -> sp_SaveRefreshToken()
                 -> sp_UpdateLastLogin()
                 <- { accessToken, refreshToken, user, company }
       -> setAccessToken() + setRefreshToken() -> localStorage
       -> appStore.setCurrentUser()
```

### 5.2 Project CRUD Flow
```
CreateProjectDialog (React)
  -> useAppStore().actions.createProject(payload)
       -> api.projects.createProject(payload)
            -> [Mock] appStore.addProject() + successResponse()
            -> [Real] POST /api/v1/projects
                 -> ProjectsController.CreateProject()
                      -> TenantMiddleware: extract company_id
                      -> INSERT INTO projects (...) VALUES (...)
                      -> INSERT INTO project_members (owner)
                      <- ProjectDto
                 -> adaptProject(dto) -> Project type
```

### 5.3 Approval Flow
```
SubmitForReviewDialog (React)
  -> api.approvals.createApproval(projectId, payload)
       -> POST /api/v1/projects/:id/approvals
            -> ApprovalsController.CreateApproval()
                 -> CheckProjectAccess()
                 -> INSERT INTO approval_requests
                 -> INSERT INTO approval_stages (for each stage)
                 -> INSERT INTO approval_stage_approvers (for each approver)
                 <- ApprovalRequestDto

Approve Button (React)
  -> api.approvals.approve(approvalId, { notes })
       -> POST /api/v1/projects/:id/approvals/:aid/approve
            -> ApprovalsController.Approve()
                 -> SPA-005: Idempotency check
                 -> SPA-006: Optimistic locking (version check)
                 -> UPDATE approval_stage_approvers SET status='approved'
                 -> Check if all stage approvers approved
                 -> If yes: advance to next stage or mark request approved
                 <- Updated ApprovalRequestDto
```

### 5.4 Billing Flow
```
Upgrade Button (React)
  -> api.billing.upgradeSubscription({ newTier, billingPeriod })
       -> POST /api/v1/billing/upgrade
            -> BillingController.UpgradeSubscription()
                 -> ADV-004: Reject unrecognized tiers
                 -> SPA-003: Optimistic locking (concurrency)
                 -> Validate upgrade (not downgrade)
                 -> UPDATE company_subscriptions
                 <- SubscriptionDto

BillingBackgroundJob (daily)
  -> BillingAutomationService.GenerateMonthlyInvoices()
       -> SELECT companies with active subscriptions
       -> For each: INSERT INTO invoices
  -> check_overdue_invoices SP
       -> UPDATE invoices SET status='overdue' WHERE due_date < GETUTCDATE()
  -> TrialManagementService.ExpireTrials()
       -> UPDATE company_subscriptions SET is_active=0 WHERE trial_ends_at < GETUTCDATE()
```

---

## 6. EXECUTION ENTRY POINTS

### 6.1 UI Actions (User-Triggered)
All React component interactions that trigger API calls or state mutations. Primary entry points:

1. **Auth**: Login, Register, Logout, Token Refresh
2. **Navigation**: Route changes via React Router (`/`, `/projects/:id`, `/projects/:id/deliverables/:did`)
3. **CRUD Operations**: Create/Read/Update/Delete for all 50+ entities
4. **Workflow Transitions**: Status changes on deliverables, shots, approvals
5. **File Operations**: Upload, stream, compare, annotate
6. **Communication**: Send messages, add comments, notify
7. **Admin**: Platform settings, feature flags, user management
8. **Search**: Global command palette (CommandPalette)
9. **Keyboard Shortcuts**: Global shortcuts via useKeyboardShortcuts

### 6.2 Scheduled Jobs (Server-Triggered)
| Entry Point | Schedule | Service |
|------------|----------|---------|
| Invoice Generation | Daily 00:00 UTC | BillingAutomationService |
| Overdue Detection | Daily 01:00 UTC | check_overdue_invoices SP |
| Trial Expiration | Daily 02:00 UTC | TrialManagementService |
| Revenue Stats | Daily 03:00 UTC | update_platform_revenue_stats SP |

### 6.3 API Endpoints (~270 total)
All REST endpoints exposed by 60 controllers. Key groups:
- **Auth**: 5 endpoints (login, register, refresh, logout, setup-super-admin)
- **Projects**: ~15 endpoints (CRUD + members)
- **Approvals**: ~10 endpoints (CRUD + approve/reject/cancel/delegate)
- **Files**: ~10 endpoints (upload, list, stream, delete)
- **Comments**: ~8 endpoints (CRUD + resolve/unresolve)
- **Shots**: ~12 endpoints (CRUD + departments + dependencies)
- **Billing**: ~8 endpoints (subscription, upgrade, invoices)
- **Admin**: ~15 endpoints (platform management)
- **AI**: ~12 endpoints (config, features, usage)
- **All others**: ~175 endpoints across remaining controllers

### 6.4 Webhooks (Planned, Not Implemented)
| Webhook | Status | Notes |
|---------|--------|-------|
| Stripe Webhook Handler | NOT IMPLEMENTED (SUB-014) | Payment confirmation callback |
| Event Subscriptions | Schema exists | `event_subscriptions` table, webhook_url column |

### 6.5 Frontend Events (Internal)
| Event | Trigger | Handler |
|-------|---------|---------|
| `postflow:auth-expired` | 401 after failed refresh | Redirects to login |
| appStore pub/sub | Any state mutation | Re-renders subscribed components |
| workflowStatusStore callback | Workflow transition | Bridge side effects |

---

## Known Architecture Notes (Do NOT Evaluate -- Stage 2+ Will Verify)

1. **Dual Transport**: FE has mock mode (in-memory) and real mode (HTTP). Currently `useMockBackend: true`.
2. **No EF Core**: Backend uses raw ADO.NET (SqlConnection + inline SQL / stored procedures).
3. **Newtonsoft.Json**: Backend serialization with `StringEnumConverter` + `CamelCasePropertyNamesContractResolver`.
4. **Adapter Layer**: FE has `adaptToBackend` transforms declared but many modules lack implementation (per background context).
5. **Zero-Knowledge Encryption**: Projects table has encrypted fields (client_name, budget, notes) with per-project DEKs.
6. **Multi-Tenant**: TenantMiddleware + company_id scoping. All 60 controllers must enforce tenant isolation.
7. **RBAC**: Three-tier role system -- global_role (super_admin/admin/member), project role (owner/admin/editor/reviewer/viewer), permissions JSON.
