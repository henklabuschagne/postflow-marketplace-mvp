/**
 * PostFlow API — Unified Export
 *
 * Single import point for all API functions.
 *
 * Usage:
 *   import { api } from '../lib/api';
 *   const result = await api.projects.getProjects();
 *   if (result.success) { ... result.data ... }
 *
 * Transport layer:
 *   - Mock mode (default): uses mockApiCall() with simulated latency
 *   - Real mode: set apiConfig.useMockBackend = false in config.ts
 *     Then use fetchApi/apiGet/apiPost for real .NET backend calls
 */

// ─── Re-export types ────────────────────────────────────────────────
export type {
  ApiResponse,
  ApiErrorResponse,
  ApiError,
  ApiResult,
  PaginatedData,
  PaginatedResponse,
  PaginationParams,
  SortParams,
  FilterParams,
  ListParams,
} from './types';

// ─── Re-export transport layer ──────────────────────────────────────
export {
  apiConfig,
  fetchApi,
  apiGet,
  apiPost,
  apiPut,
  apiPatch,
  apiDelete,
  getAccessToken,
  setAccessToken,
  setRefreshToken,
  clearTokens,
  isTokenExpired,
} from './config';

// ─── Domain imports ─────────────────────────────────────────────────
import * as projectsApi from './projects';
import * as deliverablesApi from './deliverables';
import * as approvalsApi from './approvals';
import * as notificationsApi from './notifications';
import * as activityApi from './activity';
import * as preferencesApi from './preferences';
import * as teamsApi from './teams';
import * as scheduleApi from './schedule';
import * as assetsApi from './assets';
import * as commentsApi from './comments';
import * as messagingApi from './messaging';
import * as versionControlApi from './versionControl';
import * as fileVersionsApi from './fileVersions';
import * as userAvailabilityApi from './userAvailability';
import * as changeRequestsApi from './changeRequests';
import * as customTeamsApi from './customTeams';
import * as featureFlagsApi from './featureFlags';
import * as versionsApi from './versions';  // Phase 0: unified versions
import * as episodesApi from './episodes';     // Phase 1: production hierarchy
import * as sequencesApi from './sequences';   // Phase 1: production hierarchy
import * as shotsApi from './shots';           // Phase 1: production hierarchy
import * as versionDependenciesApi from './versionDependencies';  // Phase 2: dependency graph
import * as workflowTemplatesApi from './workflowTemplates';      // Phase 3: configurable workflow state machine
import * as analyticsApi from './analytics';                      // Phase 6: reporting & analytics
import * as platformAnalyticsApi from './platformAnalytics';      // Phase 6: platform-level analytics (SuperAdmin)
import * as shareLinksApi from './shareLinks';                    // Phase 7: share links & client review
import * as exportsApi from './exports';                          // Phase 8: export job tracking
import * as deliveryApi from './delivery';                        // Phase 8: delivery pipeline
import * as eventsApi from './events';                            // Phase 9: event architecture & audit trail
import * as workflowStatusesApi from './workflowStatuses';        // P0 fix: workflow status transitions
import * as billingApi from './billing';                            // Phase E: billing & subscription
import * as clientPortalApi from './clientPortal';                  // Phase E: client portal
import * as collaborationApi from './collaboration';                // Phase E: real-time collaboration
import * as fileComparisonApi from './fileComparison';              // Phase E: file version comparison
import * as invoicesApi from './invoices';                          // Phase E: invoice management
import * as mediaApi from './media';                                // Phase E: media processing
import * as paymentsApi from './payments';                          // Phase E: payment processing
import * as pricingApi from './pricing';                            // Phase E: pricing tiers
import * as storageApi from './storage';                            // Phase E: storage browser
import * as subtitlesApi from './subtitles';                        // Phase E: subtitle management
import * as timeTrackingApi from './timeTracking';                  // Phase E: time tracking
import * as timelineApi from './timeline';                          // Phase E: timeline conform/export
import * as trialApi from './trial';                                // Phase E: trial management (SuperAdmin)
import * as usageApi from './usage';                                // Phase E: usage limits
import * as googleDriveApi from './googleDrive';                    // Phase E: Google Drive integration
import * as aiApi from './ai';                                      // Phase AI: BYOK AI configuration & usage
import * as aiFeaturesApi from './aiFeatures';                      // Phase AI: AI feature endpoints
import * as qcApi from './qc';                                      // Phase 4 fix: QC sessions, templates, issues
import * as dashboardApi from './dashboard';                        // Phase 4 fix: dashboard stats & owner overview
import * as adminApi from './admin';                                // Phase 4 fix: super_admin platform management
import * as usersApi from './users';                                // Phase 4 fix: user profile /me endpoints
import * as reviewsApi from './reviews';                            // Phase 15 fix: review session management
import * as searchApi from './search';                              // Phase 15 fix: global search

// DTO Adapters: bridge .NET backend DTOs ↔ frontend StoreComment/StoreApproval shapes
export {
  // Comment adapters
  adaptComment,
  adaptComments,
  adaptCommentToBackend,
  // Approval adapters
  adaptApproval,
  adaptApprovals,
  adaptApprovalToBackend,
  // Schedule adapters
  adaptScheduleTask,
  adaptScheduleTasks,
  adaptScheduleTaskToBackend,
  adaptScheduleSummary,
  adaptScheduleConflict,
  adaptScheduleConflicts,
  adaptScheduleMilestone,
  // Project adapters
  adaptProject,
  adaptProjects,
  adaptProjectToBackend,
  adaptDeliverable,
  adaptDeliverables,
  adaptDeliverableToBackend,
  adaptProjectMember,
  // QC adapters
  adaptQCSession,
  adaptQCSessions,
  adaptQCSessionToBackend,
  adaptQCTemplate,
  adaptQCChecklistItem,
  adaptQCIssue,
  // Dashboard adapters
  adaptDashboardStats,
  adaptOwnerDashboard,
  adaptRecentActivity,
  // Admin adapters
  adaptPlatformStats,
  adaptPlatformSetting,
  adaptPlatformSettings,
  adaptFeatureFlag,
  adaptFeatureFlags,
  adaptCompanyAdmin,
  adaptCompaniesAdmin,
  adaptUserAdmin,
  adaptUsersAdmin,
  // Shot / Production adapters
  adaptShot,
  adaptShots,
  adaptShotToBackend,
  adaptEpisode,
  adaptEpisodes,
  adaptSequence,
  adaptSequences,
  // Backend DTO types
  type BackendCommentDto,
  type BackendApprovalRequestDto,
  type BackendUserDto,
  type BackendScheduleTaskDto,
  type BackendScheduleSummaryDto,
  type BackendScheduleConflictDto,
  type BackendScheduleMilestoneDto,
  type BackendProjectDto,
  type BackendProjectMemberDto,
  type BackendDeliverableDto,
  type BackendQCSessionDto,
  type BackendQCTemplateDto,
  type BackendQCChecklistItemDto,
  type BackendQCIssueDto,
  type BackendDashboardStatsDto,
  type BackendOwnerDashboardDto,
  type BackendRecentActivityDto,
  type BackendPlatformStatsDto,
  type BackendPlatformSettingsDto,
  type BackendFeatureFlagDto,
  type BackendCompanyAdminDto,
  type BackendUserAdminDto,
  type BackendShotDto,
  type BackendShotDepartmentDto,
  type BackendEpisodeDto,
  type BackendSequenceDto,
} from './adapters';

// ─── Namespaced export ──────────────────────────────────────────────

export const api = {
  projects: projectsApi,
  deliverables: deliverablesApi,
  approvals: approvalsApi,
  notifications: notificationsApi,
  activity: activityApi,
  preferences: preferencesApi,
  teams: teamsApi,
  schedule: scheduleApi,
  assets: assetsApi,
  comments: commentsApi,
  messaging: messagingApi,
  versionControl: versionControlApi,
  fileVersions: fileVersionsApi,
  userAvailability: userAvailabilityApi,
  changeRequests: changeRequestsApi,
  customTeams: customTeamsApi,
  featureFlags: featureFlagsApi,
  versions: versionsApi,  // Phase 0: unified versions
  episodes: episodesApi,     // Phase 1: production hierarchy
  sequences: sequencesApi,   // Phase 1: production hierarchy
  shots: shotsApi,           // Phase 1: production hierarchy
  versionDependencies: versionDependenciesApi,  // Phase 2: dependency graph
  workflowTemplates: workflowTemplatesApi,      // Phase 3: configurable workflow state machine
  analytics: analyticsApi,                      // Phase 6: reporting & analytics
  platformAnalytics: platformAnalyticsApi,      // Phase 6: platform analytics (SuperAdmin)
  shareLinks: shareLinksApi,                    // Phase 7: share links & client review
  exports: exportsApi,                          // Phase 8: export job tracking
  delivery: deliveryApi,                        // Phase 8: delivery pipeline
  events: eventsApi,                            // Phase 9: event architecture & audit trail
  workflowStatuses: workflowStatusesApi,        // P0 fix: workflow status transitions
  billing: billingApi,                            // Phase E: billing & subscription
  clientPortal: clientPortalApi,                  // Phase E: client portal
  collaboration: collaborationApi,                // Phase E: real-time collaboration
  fileComparison: fileComparisonApi,              // Phase E: file version comparison
  invoices: invoicesApi,                          // Phase E: invoice management
  media: mediaApi,                                // Phase E: media processing
  payments: paymentsApi,                          // Phase E: payment processing
  pricing: pricingApi,                            // Phase E: pricing tiers
  storage: storageApi,                            // Phase E: storage browser
  subtitles: subtitlesApi,                        // Phase E: subtitle management
  timeTracking: timeTrackingApi,                  // Phase E: time tracking
  timeline: timelineApi,                          // Phase E: timeline conform/export
  trial: trialApi,                                // Phase E: trial management (SuperAdmin)
  usage: usageApi,                                // Phase E: usage limits
  googleDrive: googleDriveApi,                    // Phase E: Google Drive integration
  ai: aiApi,                                      // Phase AI: BYOK AI configuration & usage
  aiFeatures: aiFeaturesApi,                      // Phase AI: AI feature endpoints
  qc: qcApi,                                      // Phase 4 fix: QC sessions, templates, issues
  dashboard: dashboardApi,                        // Phase 4 fix: dashboard stats & owner overview
  admin: adminApi,                                // Phase 4 fix: super_admin platform management
  users: usersApi,                                // Phase 4 fix: user profile /me endpoints
  reviews: reviewsApi,                            // Phase 15 fix: review session management
  search: searchApi,                              // Phase 15 fix: global search
} as const;

// ─── Also export individual modules for tree-shaking ────────────────
export {
  projectsApi,
  deliverablesApi,
  approvalsApi,
  notificationsApi,
  activityApi,
  preferencesApi,
  teamsApi,
  scheduleApi,
  assetsApi,
  commentsApi,
  messagingApi,
  versionControlApi,
  fileVersionsApi,
  userAvailabilityApi,
  changeRequestsApi,
  customTeamsApi,
  featureFlagsApi,
  versionsApi,
  episodesApi,
  sequencesApi,
  shotsApi,
  versionDependenciesApi,
  workflowTemplatesApi,
  analyticsApi,
  platformAnalyticsApi,
  shareLinksApi,
  exportsApi,
  deliveryApi,
  eventsApi,
  workflowStatusesApi,
  billingApi,
  clientPortalApi,
  collaborationApi,
  fileComparisonApi,
  invoicesApi,
  mediaApi,
  paymentsApi,
  pricingApi,
  storageApi,
  subtitlesApi,
  timeTrackingApi,
  timelineApi,
  trialApi,
  usageApi,
  googleDriveApi,
  aiApi,
  aiFeaturesApi,
  qcApi,
  dashboardApi,
  adminApi,
  usersApi,
  reviewsApi,
  searchApi,
};