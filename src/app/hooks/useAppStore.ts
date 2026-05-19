/**
 * React hook for subscribing to the PostFlow shared state store.
 *
 * Architecture:
 *   READS  → Reactive state from appStore pub/sub (simulates SignalR real-time)
 *   WRITES → Async calls through the API layer (simulates .NET Web API controllers)
 *
 * Usage:
 *   const { projects, approvals, notifications, actions } = useAppStore();
 *
 *   // Reading data (reactive — auto-updates when store changes):
 *   projects.map(p => <ProjectCard key={p.id} project={p} />)
 *
 *   // Writing data (async — goes through API layer):
 *   const result = await actions.createProject(data);
 *   if (result.success) toast(`Created ${result.data.name}`);
 *
 * For performance, subscribe to specific slices:
 *   const { approvals } = useAppStore('approvals');
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  appStore,
  type StoreApproval,
  type AppNotification,
  type ActivityEntry,
  type UserPreferences,
  type ApprovalPriority,
  type ApprovalStatus,
  type TeamMember,
  type ScheduleTask,
  type StoreAssetFolder,
  type StoreAssetTag,
  type StoreComment,
  type StoreCustomTeam,
  type StoreFeatureFlag,
  type WorkflowLock,
  type ApprovalLevel,
} from '../lib/appStore';
import type { Project, Deliverable, ProjectWithDeliverables } from '../types/project.types';
import type { ApiResult } from '../lib/api/types';
import { api } from '../lib/api';
import type { CreateProjectPayload, UpdateProjectPayload } from '../lib/api/projects';
import type { CreateDeliverablePayload, UpdateDeliverablePayload } from '../lib/api/deliverables';
import type { CreateApprovalPayload, SubmitForReviewPayload } from '../lib/api/approvals';
import type { CreateNotificationPayload } from '../lib/api/notifications';
import type { CreateActivityPayload } from '../lib/api/activity';
import type { AddTeamMemberPayload, UpdateTeamMemberPayload, CreateInvitationPayload } from '../lib/api/teams';
import type { CreateScheduleTaskPayload, UpdateScheduleTaskPayload } from '../lib/api/schedule';
import type { CreateAssetFolderPayload, UpdateAssetFolderPayload, CreateAssetTagPayload, UpdateAssetTagPayload } from '../lib/api/assets';
import type { AddCommentPayload, AddReplyPayload } from '../lib/api/comments';
import type { SendMessagePayload } from '../lib/api/messaging';
import type { Message, Chat } from '../types/messaging.types';
import type { WorkflowStatus } from '../lib/projectWorkspaceMockData';
import type { Asset as VersionControlAsset } from '../types/versionControl.types';
import type { FileVersion as VersionFileVersion } from '../lib/fileVersionsMockData';
import type { UnifiedVersion, CreateVersionRequest, UpdateVersionRequest } from '../types/version.types';
import type { UnifiedComment } from '../types/comment.types';
import type { UserAvailability, ScheduleChangeRequest, ActionItem, ReviewSession } from '../types/schedule.types';
import type { Approval as ScheduleApproval } from '../types/approval.types';
import type { PendingInvitation } from '../lib/teamManagementMockData';
import type {
  Episode, Sequence, Shot, ShotProgress,
  CreateEpisodeRequest, UpdateEpisodeRequest,
  CreateSequenceRequest, UpdateSequenceRequest,
  CreateShotRequest, UpdateShotRequest,
  BulkCreateShotsRequest, BulkUpdateShotStatusRequest,
  ShotCSVRow, ShotImportResult,
} from '../types/production.types';
import type {
  VersionDependency,
  VersionDependencyGraph,
  InvalidationResult,
  ImpactPreview,
  CreateDependencyRequest,
} from '../types/dependency.types';
import type {
  WorkflowTemplate,
  WorkflowStateDefinition,
  WorkflowTransitionRule,
  CreateWorkflowTemplateRequest,
  UpdateWorkflowTemplateRequest,
} from '../types/workflowTemplate.types';
import type {
  ProjectAnalyticsMetric,
  OrgAnalytics,
  TeamAnalytics,
  WorkflowAnalytics,
} from '../types/analytics.types';
import type { PlatformAnalytics, OrganizationBilling } from '../types/billing.types';
import type {
  ShareLink,
  ShareLinkAnalytics,
  ClientReviewSession,
  CreateShareLinkRequest,
  UpdateShareLinkRequest,
} from '../types/shareLink.types';
import type {
  ExportJob,
  ExportOptions,
  ExportItem,
  DeliveryPackage,
  DeliveryAsset,
  DeliveryManifest,
  QCReport,
  CreateDeliveryPackageRequest,
  AddDeliveryAssetRequest,
} from '../types/export.types';
import type {
  DomainEvent,
  EventFilter,
  EventStats,
  EntityType,
  UserPresence,
  CreateSubscriptionRequest,
  EventSubscription,
} from '../types/event.types';

type StoreSlice = 'projects' | 'deliverables' | 'approvals' | 'notifications' | 'preferences' | 'activity' | 'team' | 'schedule' | 'assets' | 'comments' | 'messages' | 'fileVersions' | 'timelineComments' | 'externalStorageLinks' | 'userAvailability' | 'changeRequests' | 'invitations' | 'orgTeamMembers' | 'customTeams' | 'featureFlags' | 'timelineData' | 'versionControlAssets' | 'versions' | 'episodes' | 'sequences' | 'shots' | 'versionDependencies' | 'workflowTemplates' | 'workflowLocks' | 'shareLinks' | 'exportJobs' | 'deliveryPackages' | 'eventLog' | 'presence';

/**
 * Subscribe to one or more store slices. Re-renders when any subscribed slice changes.
 * Pass no arguments to subscribe to all slices.
 */
export function useAppStore(...slices: StoreSlice[]) {
  const subscribeTo = slices.length > 0 ? slices : ['projects', 'deliverables', 'approvals', 'notifications', 'preferences', 'activity', 'team', 'schedule', 'assets', 'comments', 'messages', 'fileVersions', 'timelineComments', 'externalStorageLinks', 'userAvailability', 'changeRequests', 'invitations', 'orgTeamMembers', 'customTeams', 'featureFlags', 'timelineData', 'versionControlAssets', 'versions', 'episodes', 'sequences', 'shots', 'versionDependencies'] as StoreSlice[];

  // Simple version counter to trigger re-renders
  const [, setVersion] = useState(0);
  const bump = useCallback(() => setVersion(v => v + 1), []);

  useEffect(() => {
    const unsubscribes = subscribeTo.map(slice => appStore.subscribe(slice, bump));
    return () => unsubscribes.forEach(unsub => unsub());
  }, [subscribeTo.join(','), bump]);

  // ─── Reactive State (reads from appStore — simulates SignalR) ────

  const projects = appStore.projects;
  const deliverables = appStore.deliverables;
  const approvals = appStore.approvals;
  const notifications = appStore.notifications;
  const activity = appStore.activity;
  const preferences = appStore.preferences;
  const unreadCount = appStore.unreadNotificationCount;
  const pendingApprovalCount = appStore.getPendingApprovalCount();
  const teamMembers = appStore.teamMembers;
  const scheduleTasks = appStore.scheduleTasks;
  const assetFolders = appStore.assetFolders;
  const assetTags = appStore.assetTags;
  const comments = appStore.comments;
  const messages = appStore.messages;
  const chats = appStore.chats;
  const workspaceFileVersions = appStore.workspaceFileVersions;
  const versionFileVersions = appStore.versionFileVersions;
  const timelineComments = appStore.timelineComments;
  const externalStorageLinks = appStore.externalStorageLinks;
  const userAvailability = appStore.userAvailability;
  const changeRequests = appStore.changeRequests;
  const invitations = appStore.invitations;
  const orgTeamMembers = appStore.orgTeamMembers;
  const customTeams = appStore.customTeams;
  const featureFlags = appStore.featureFlags;
  const actionItems = appStore.actionItems;
  const reviewSessions = appStore.reviewSessions;
  const scheduleApprovals = appStore.scheduleApprovals;
  const timelineData = appStore.timelineData;
  const versionControlAssets = appStore.versionControlAssets;
  const versions = appStore.versions;
  const versionDependencies = appStore.versionDependencies;
  // Phase 3: Workflow templates
  const workflowTemplates = appStore.workflowTemplates;
  // Phase 0: Unified comments (computed from _comments via adapter)
  const unifiedComments = appStore.unifiedComments;
  // Phase 1: Production hierarchy
  const episodes = appStore.episodes;
  const sequences = appStore.sequences;
  const shots = appStore.shots;
  // Phase 5: Workflow locks
  const workflowLocks = appStore.workflowLocks;
  // Phase 7: Share links
  const shareLinks = appStore.shareLinks;
  // Phase 8: Export jobs
  const exportJobs = appStore.exportJobs;
  // Phase 8: Delivery packages
  const deliveryPackages = appStore.deliveryPackages;
  // Phase 9: Event log
  const eventLog = appStore.eventLog;
  // Phase 9: Presence
  const presence = appStore.presence;

  // ─── Synchronous Read Helpers (for inline rendering — mirrors appStore getters) ──

  const reads = useMemo(() => ({
    getProjectWithDeliverables: (id: string) => appStore.getProjectWithDeliverables(id),
    getProjectsByOrg: (orgId: string) => appStore.getProjectsByOrg(orgId),
    getDeliverablesByProject: (projectId: string) => appStore.getDeliverablesByProject(projectId),
    getApprovalsByProject: (projectId: string) => appStore.getApprovalsByProject(projectId),
    getApprovalsByDeliverable: (delId: string) => appStore.getApprovalsByDeliverable(delId),
    getPendingApprovalCount: () => appStore.getPendingApprovalCount(),
    getActivityByProject: (projectId: string) => appStore.getActivityByProject(projectId),
    getActivityByDeliverable: (delId: string) => appStore.getActivityByDeliverable(delId),
    // Team
    getTeamByProject: (projectId: string) => appStore.getTeamByProject(projectId),
    // Schedule
    getScheduleByProject: (projectId: string) => appStore.getScheduleByProject(projectId),
    getScheduleByDeliverable: (delId: string) => appStore.getScheduleByDeliverable(delId),
    getMilestonesByProject: (projectId: string) => appStore.getMilestonesByProject(projectId),
    // Assets
    getAssetFoldersByProject: (projectId: string) => appStore.getAssetFoldersByProject(projectId),
    getAssetTagsByProject: (projectId: string) => appStore.getAssetTagsByProject(projectId),
    // Comments
    getCommentsByDeliverable: (delId: string) => appStore.getCommentsByDeliverable(delId),
    getCommentsByWorkflow: (workflowType?: string) => appStore.getCommentsByWorkflow(workflowType),
    // Phase 0: Unified Comments
    getUnifiedCommentsByDeliverable: (delId: string) => appStore.getUnifiedCommentsByDeliverable(delId),
    getUnifiedCommentsByVersion: (versionId: string) => appStore.getUnifiedCommentsByVersion(versionId),
    // Phase 4: Comment System Enhancements
    getCommentsByVersion: (versionId: string) => appStore.getCommentsByVersion(versionId),
    getClientFeedbackPending: (deliverableId?: string) => appStore.getClientFeedbackPending(deliverableId),
    getPublishedClientFeedback: (deliverableId?: string) => appStore.getPublishedClientFeedback(deliverableId),
    getCommentGroups: (deliverableId?: string) => appStore.getCommentGroups(deliverableId),
    getCommentHeatmap: (deliverableId: string, versionId?: string, bucketSize?: number, totalDuration?: number) => appStore.getCommentHeatmap(deliverableId, versionId, bucketSize, totalDuration),
    findDuplicateComments: (deliverableId: string, timecodeRange?: number) => appStore.findDuplicateComments(deliverableId, timecodeRange),
    // Messages
    getMessagesByChat: (chatId: string) => appStore.getMessagesByChat(chatId),
    // Version Control
    getVersionControlAssetByDeliverable: (delId: string) => appStore.getVersionControlAssetByDeliverable(delId),
    // Team (by project)
    getTeamMembersForProject: (projectId: string) => appStore.getTeamByProject(projectId),
    // Phase 0: Unified Versions
    getVersionsByDeliverable: (delId: string) => appStore.getVersionsByDeliverable(delId),
    getVersionsByProject: (projectId: string) => appStore.getVersionsByProject(projectId),
    getVersion: (versionId: string) => appStore.getVersion(versionId),
    getCurrentVersion: (delId: string) => appStore.getCurrentVersion(delId),
    getAssetViewForDeliverable: (delId: string, name: string) => appStore.getAssetViewForDeliverable(delId, name),
    // Phase 1: Production hierarchy reads
    getEpisodesByProject: (projectId: string) => appStore.getEpisodesByProject(projectId),
    getEpisode: (id: string) => appStore.getEpisode(id),
    getSequencesByEpisode: (episodeId: string) => appStore.getSequencesByEpisode(episodeId),
    getSequence: (id: string) => appStore.getSequence(id),
    getShotsBySequence: (sequenceId: string) => appStore.getShotsBySequence(sequenceId),
    getShotsByEpisode: (episodeId: string) => appStore.getShotsByEpisode(episodeId),
    getShotsByProject: (projectId: string) => appStore.getShotsByProject(projectId),
    getShot: (id: string) => appStore.getShot(id),
    getShotProgress: (projectId: string) => appStore.getShotProgress(projectId),
    // Phase 2: Version dependency graph reads
    getDependenciesForVersion: (versionId: string) => appStore.getDependenciesForVersion(versionId),
    getDependentsOfVersion: (versionId: string) => appStore.getDependentsOfVersion(versionId),
    buildDependencyGraph: (deliverableId?: string) => appStore.buildDependencyGraph(deliverableId),
    getImpactPreview: (versionId: string) => appStore.getImpactPreview(versionId),
    getSuggestedRebuildOrder: (deliverableId?: string) => appStore.getSuggestedRebuildOrder(deliverableId),
    getVersionInfo: (versionId: string) => appStore.getVersionInfo(versionId),
    getAllVersionsForDependencyPicker: (deliverableId?: string) => appStore.getAllVersionsForDependencyPicker(deliverableId),
    // Phase 3: Workflow template reads
    getWorkflowTemplate: (id: string) => appStore.getWorkflowTemplate(id),
    getTemplateForWorkflow: (workflowType: string) => appStore.getTemplateForWorkflow(workflowType),
    getValidTransitionsForTemplate: (workflowType: string, currentStateName: string) => appStore.getValidTransitionsForTemplate(workflowType, currentStateName),
    getStateDefinition: (workflowType: string, stateName: string) => appStore.getStateDefinition(workflowType, stateName),
    getTransitionRule: (workflowType: string, fromStateName: string, toStateName: string) => appStore.getTransitionRule(workflowType, fromStateName, toStateName),
    getTemplateForDeliverable: (deliverableId: string) => appStore.getTemplateForDeliverable(deliverableId),
    // Phase 3+: Deliverable-aware template resolution
    getEffectiveTemplate: (deliverableId: string | undefined, workflowType: string | undefined) => appStore.getEffectiveTemplate(deliverableId, workflowType),
    getValidTransitionsForDeliverable: (deliverableId: string | undefined, workflowType: string | undefined, currentStateName: string) => appStore.getValidTransitionsForDeliverable(deliverableId, workflowType, currentStateName),
    getStateDefinitionForDeliverable: (deliverableId: string | undefined, workflowType: string | undefined, stateName: string) => appStore.getStateDefinitionForDeliverable(deliverableId, workflowType, stateName),
    getTransitionRuleForDeliverable: (deliverableId: string | undefined, workflowType: string | undefined, fromStateName: string, toStateName: string) => appStore.getTransitionRuleForDeliverable(deliverableId, workflowType, fromStateName, toStateName),
    getProgressForState: (deliverableId: string | undefined, workflowType: string | undefined, stateName: string) => appStore.getProgressForState(deliverableId, workflowType, stateName),
    // Phase 5: Approval & Locking reads
    getApprovalChainProgress: (approvalId: string) => appStore.getApprovalChainProgress(approvalId),
    getLockedVersions: (deliverableId: string) => appStore.getLockedVersions(deliverableId),
    isWorkflowLocked: (deliverableId: string, workflowType: string) => appStore.isWorkflowLocked(deliverableId, workflowType),
    getWorkflowLock: (deliverableId: string, workflowType: string) => appStore.getWorkflowLock(deliverableId, workflowType),
    getLockedWorkflows: (deliverableId: string) => appStore.getLockedWorkflows(deliverableId),
    validateApprovalBinding: (approvalId: string) => appStore.validateApprovalBinding(approvalId),
    // Phase 6: Analytics reads (computed from existing store data)
    getProjectAnalyticsMetric: (projectId: string) => appStore.getProjectAnalyticsMetric(projectId),
    getOrgAnalytics: (orgId: string) => appStore.getOrgAnalytics(orgId),
    getTeamAnalytics: (projectId: string) => appStore.getTeamAnalytics(projectId),
    getWorkflowAnalytics: (deliverableId: string) => appStore.getWorkflowAnalytics(deliverableId),
    // Phase 7: Share Links reads
    getShareLinksForVersion: (versionId: string) => appStore.getShareLinksForVersion(versionId),
    getShareLinksForProject: (projectId: string) => appStore.getShareLinksForProject(projectId),
    getShareLinkById: (linkId: string) => appStore.getShareLinkById(linkId),
    getShareLinkAnalytics: (linkId: string) => appStore.getShareLinkAnalytics(linkId),
    getReviewSessionsForLink: (shareLinkId: string) => appStore.getReviewSessionsForLink(shareLinkId),
    // Phase 8: Export & Delivery reads
    getExportJob: (jobId: string) => appStore.getExportJob(jobId),
    getExportJobs: (projectId?: string) => appStore.getExportJobs(projectId),
    getDeliveryPackage: (packageId: string) => appStore.getDeliveryPackage(packageId),
    getDeliveryPackagesForProject: (projectId: string) => appStore.getDeliveryPackagesForProject(projectId),
    getDeliveryPackagesForDeliverable: (deliverableId: string) => appStore.getDeliveryPackagesForDeliverable(deliverableId),
    // Phase 9: Event log reads
    getEventLog: (filters?: EventFilter) => appStore.getEventLog(filters),
    getAuditTrail: (entityType: EntityType, entityId: string) => appStore.getAuditTrail(entityType, entityId),
    getActivityTimeline: (projectId: string, limit?: number) => appStore.getActivityTimeline(projectId, limit),
    getEventStats: () => appStore.getEventStats(),
  }), []);

  // ─── Async Actions (routed through API layer — simulates .NET controllers) ──

  const actions = useMemo(() => ({
    // ── Projects ──────────────────────────────────────────
    createProject: async (data: CreateProjectPayload): Promise<ApiResult<Project>> => {
      return api.projects.createProject(data);
    },
    updateProject: async (id: string, data: UpdateProjectPayload): Promise<ApiResult<Project>> => {
      return api.projects.updateProject(id, data);
    },
    deleteProject: async (id: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.projects.deleteProject(id);
    },
    getProjectWithDeliverables: async (id: string): Promise<ApiResult<ProjectWithDeliverables>> => {
      return api.projects.getProjectWithDeliverables(id);
    },
    getProjectsByOrg: async (orgId: string): Promise<ApiResult<Project[]>> => {
      return api.projects.getProjectsByOrg(orgId);
    },

    // ── Deliverables ──────────────────────────────────────
    createDeliverable: async (projectId: string, data: CreateDeliverablePayload): Promise<ApiResult<Deliverable>> => {
      return api.deliverables.createDeliverable(projectId, data);
    },
    updateDeliverable: async (id: string, data: UpdateDeliverablePayload): Promise<ApiResult<Deliverable>> => {
      return api.deliverables.updateDeliverable(id, data);
    },
    deleteDeliverable: async (id: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.deliverables.deleteDeliverable(id);
    },
    getDeliverablesByProject: async (projectId: string): Promise<ApiResult<Deliverable[]>> => {
      return api.deliverables.getDeliverablesByProject(projectId);
    },

    // ── Approvals ─────────────────────────────────────────
    createApproval: async (data: CreateApprovalPayload): Promise<ApiResult<StoreApproval>> => {
      return api.approvals.createApproval(data);
    },
    /** V2 unified approval response — prefers userId over reviewerName */
    respondToApproval: async (
      id: string,
      decision: 'approved' | 'rejected' | 'changes_requested',
      userId: string,
      opts?: { reviewerName?: string; comment?: string },
    ): Promise<ApiResult<{ success: boolean }>> => {
      const result = appStore.respondToApproval(id, decision, userId, opts);
      if (!result.success) {
        return { success: false, error: { code: 'NOT_FOUND', message: `Approval ${id} not found or no matching reviewer` } };
      }
      return { success: true, data: { success: true } };
    },
    getApprovalsByProject: async (projectId: string): Promise<ApiResult<StoreApproval[]>> => {
      return api.approvals.getApprovalsByProject(projectId);
    },
    getApprovalsByDeliverable: async (deliverableId: string): Promise<ApiResult<StoreApproval[]>> => {
      return api.approvals.getApprovalsByDeliverable(deliverableId);
    },
    submitForReview: async (data: SubmitForReviewPayload): Promise<ApiResult<StoreApproval>> => {
      return api.approvals.submitForReview(data);
    },
    cancelApproval: async (id: string, cancelledBy?: string): Promise<ApiResult<{ cancelled: boolean }>> => {
      return api.approvals.cancelApproval(id, cancelledBy);
    },
    delegateApproval: async (id: string, fromReviewerName: string, toReviewerName: string, notes?: string): Promise<ApiResult<{ delegated: boolean }>> => {
      return api.approvals.delegateApproval(id, fromReviewerName, toReviewerName, notes);
    },

    // ── Notifications ─────────────────────────────────────
    addNotification: async (data: CreateNotificationPayload): Promise<ApiResult<AppNotification>> => {
      return api.notifications.createNotification(data);
    },
    markNotificationRead: async (id: string): Promise<ApiResult<{ marked: boolean }>> => {
      return api.notifications.markAsRead(id);
    },
    markAllNotificationsRead: async (): Promise<ApiResult<{ marked: boolean }>> => {
      return api.notifications.markAllAsRead();
    },
    deleteNotification: async (id: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.notifications.deleteNotification(id);
    },
    clearAllNotifications: async (): Promise<ApiResult<{ cleared: boolean }>> => {
      return api.notifications.clearAllNotifications();
    },

    // ── Activity ──────────────────────────────────────────
    addActivity: async (data: CreateActivityPayload): Promise<ApiResult<ActivityEntry>> => {
      return api.activity.addActivity(data);
    },
    getActivityByProject: async (projectId: string): Promise<ApiResult<ActivityEntry[]>> => {
      return api.activity.getActivityByProject(projectId);
    },
    getActivityByDeliverable: async (deliverableId: string): Promise<ApiResult<ActivityEntry[]>> => {
      return api.activity.getActivityByDeliverable(deliverableId);
    },

    // ── Preferences ───────────────────────────────────────
    updatePreferences: async (updates: Partial<UserPreferences>): Promise<ApiResult<UserPreferences>> => {
      return api.preferences.updatePreferences(updates);
    },
    updateEmailNotificationPref: async (key: keyof UserPreferences['emailNotifications'], value: boolean): Promise<ApiResult<UserPreferences>> => {
      return api.preferences.updateEmailNotificationPref(key, value);
    },
    updateInAppNotificationPref: async (key: keyof UserPreferences['inAppNotifications'], value: boolean): Promise<ApiResult<UserPreferences>> => {
      return api.preferences.updateInAppNotificationPref(key, value);
    },

    // ── Teams ─────────────────────────────────────────────
    addTeamMember: async (data: AddTeamMemberPayload): Promise<ApiResult<TeamMember>> => {
      return api.teams.addTeamMember(data);
    },
    updateTeamMember: async (id: string, data: UpdateTeamMemberPayload): Promise<ApiResult<TeamMember>> => {
      return api.teams.updateTeamMember(id, data);
    },
    removeTeamMember: async (id: string): Promise<ApiResult<{ removed: boolean }>> => {
      return api.teams.removeTeamMember(id);
    },
    getTeamByProject: async (projectId: string): Promise<ApiResult<TeamMember[]>> => {
      return api.teams.getTeamByProject(projectId);
    },
    createInvitation: async (data: CreateInvitationPayload): Promise<ApiResult<PendingInvitation>> => {
      return api.teams.createInvitation(data);
    },
    removeInvitation: async (id: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.teams.removeInvitation(id);
    },
    resendInvitation: async (id: string): Promise<ApiResult<PendingInvitation>> => {
      return api.teams.resendInvitation(id);
    },

    // ── Org Team Members ─────────────────────────────────
    removeOrgTeamMember: (id: string): void => {
      appStore.removeOrgTeamMember(id);
    },

    // ── Schedule ──────────────────────────────────────────
    createScheduleTask: async (data: CreateScheduleTaskPayload): Promise<ApiResult<ScheduleTask>> => {
      return api.schedule.createScheduleTask(data);
    },
    updateScheduleTask: async (id: string, data: UpdateScheduleTaskPayload): Promise<ApiResult<ScheduleTask>> => {
      return api.schedule.updateScheduleTask(id, data);
    },
    deleteScheduleTask: async (id: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.schedule.deleteScheduleTask(id);
    },
    getScheduleByProject: async (projectId: string): Promise<ApiResult<ScheduleTask[]>> => {
      return api.schedule.getScheduleByProject(projectId);
    },
    getScheduleByDeliverable: async (deliverableId: string): Promise<ApiResult<ScheduleTask[]>> => {
      return api.schedule.getScheduleByDeliverable(deliverableId);
    },
    getMilestonesByProject: async (projectId: string): Promise<ApiResult<ScheduleTask[]>> => {
      return api.schedule.getMilestonesByProject(projectId);
    },
    updateActionItem: (itemId: string, updates: Partial<ActionItem>) => {
      return appStore.updateActionItem(itemId, updates);
    },
    updateReviewSession: (sessionId: string, updates: Partial<ReviewSession>) => {
      return appStore.updateReviewSession(sessionId, updates);
    },
    respondToScheduleApproval: (approvalId: string, userId: string, decision: string, comments?: string) => {
      return appStore.respondToScheduleApproval(approvalId, userId, decision, comments);
    },

    // ── Assets ────────────────────────────────────────────
    createAssetFolder: async (data: CreateAssetFolderPayload): Promise<ApiResult<StoreAssetFolder>> => {
      return api.assets.createAssetFolder(data);
    },
    updateAssetFolder: async (id: string, data: UpdateAssetFolderPayload): Promise<ApiResult<StoreAssetFolder>> => {
      return api.assets.updateAssetFolder(id, data);
    },
    deleteAssetFolder: async (id: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.assets.deleteAssetFolder(id);
    },
    createAssetTag: async (data: CreateAssetTagPayload): Promise<ApiResult<StoreAssetTag>> => {
      return api.assets.createAssetTag(data);
    },
    updateAssetTag: async (id: string, data: UpdateAssetTagPayload): Promise<ApiResult<StoreAssetTag>> => {
      return api.assets.updateAssetTag(id, data);
    },
    deleteAssetTag: async (id: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.assets.deleteAssetTag(id);
    },
    getAssetFoldersByProject: async (projectId: string): Promise<ApiResult<StoreAssetFolder[]>> => {
      return api.assets.getAssetFoldersByProject(projectId);
    },
    getAssetTagsByProject: async (projectId: string): Promise<ApiResult<StoreAssetTag[]>> => {
      return api.assets.getAssetTagsByProject(projectId);
    },

    // ── Comments ──────────────────────────────────────────
    addComment: async (data: AddCommentPayload): Promise<ApiResult<StoreComment>> => {
      return api.comments.addComment(data);
    },
    addReply: async (commentId: string, data: AddReplyPayload): Promise<ApiResult<StoreComment>> => {
      return api.comments.addReply(commentId, data);
    },
    toggleCommentLike: async (commentId: string, userName: string, isReply?: boolean, parentId?: string): Promise<ApiResult<{ toggled: boolean }>> => {
      return api.comments.toggleLike(commentId, userName, isReply, parentId);
    },
    toggleCommentDislike: async (commentId: string, userName: string, isReply?: boolean, parentId?: string): Promise<ApiResult<{ toggled: boolean }>> => {
      return api.comments.toggleDislike(commentId, userName, isReply, parentId);
    },
    resolveComment: async (commentId: string): Promise<ApiResult<{ resolved: boolean }>> => {
      return api.comments.resolveComment(commentId);
    },
    voteOnPoll: async (commentId: string, optionId: string, userName: string): Promise<ApiResult<{ voted: boolean }>> => {
      return api.comments.voteOnPoll(commentId, optionId, userName);
    },
    getComments: async (filters?: { workflowType?: string; deliverableId?: string }): Promise<ApiResult<StoreComment[]>> => {
      return api.comments.getComments(filters);
    },
    deleteComment: async (commentId: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.comments.deleteComment(commentId);
    },

    // ── Phase 4: Comment System Enhancements ──────────────
    updateCommentVisibility: async (commentId: string, visibility: 'public' | 'internal' | 'department', department?: string): Promise<ApiResult<{ updated: boolean }>> => {
      return api.comments.updateVisibility(commentId, visibility, department);
    },
    updateCommentPriority: async (commentId: string, priority: 'low' | 'medium' | 'high' | 'critical'): Promise<ApiResult<{ updated: boolean }>> => {
      return api.comments.updatePriority(commentId, priority);
    },
    updateCommentStatus: async (commentId: string, status: 'open' | 'in-progress' | 'resolved' | 'ignored', resolvedBy?: string): Promise<ApiResult<{ updated: boolean }>> => {
      return api.comments.updateStatus(commentId, status, resolvedBy);
    },
    updateFeedbackGate: async (commentId: string, gateStatus: 'draft' | 'reviewed' | 'published', reviewedBy?: string): Promise<ApiResult<{ updated: boolean }>> => {
      return api.comments.updateFeedbackGate(commentId, gateStatus, reviewedBy);
    },
    getClientFeedbackPending: async (deliverableId?: string): Promise<ApiResult<StoreComment[]>> => {
      return api.comments.getClientFeedbackPending(deliverableId);
    },
    getPublishedClientFeedback: async (deliverableId?: string): Promise<ApiResult<StoreComment[]>> => {
      return api.comments.getPublishedClientFeedback(deliverableId);
    },
    createCommentGroup: async (group: any): Promise<ApiResult<any>> => {
      return api.comments.createCommentGroup(group);
    },
    removeCommentFromGroup: async (commentId: string): Promise<ApiResult<{ removed: boolean }>> => {
      return api.comments.removeCommentFromGroup(commentId);
    },
    autoGroupByTimecodeProximity: async (deliverableId: string, thresholdSeconds?: number, createdBy?: string): Promise<ApiResult<any[]>> => {
      return api.comments.autoGroupByTimecodeProximity(deliverableId, thresholdSeconds, createdBy);
    },
    findDuplicateComments: async (deliverableId: string, timecodeRange?: number): Promise<ApiResult<any[]>> => {
      return api.comments.findDuplicateComments(deliverableId, timecodeRange);
    },
    bulkConvertCommentsToTasks: async (commentIds: string[], assigneeId: string, deliverableId: string, projectId: string): Promise<ApiResult<{ taskIds: string[] }>> => {
      return api.comments.bulkConvertToTasks(commentIds, assigneeId, deliverableId, projectId);
    },
    carryForwardComments: async (fromVersionId: string, toVersionId: string, maxDurationSeconds?: number): Promise<ApiResult<any>> => {
      return api.comments.carryForwardComments(fromVersionId, toVersionId, maxDurationSeconds);
    },
    getCommentHeatmap: async (deliverableId: string, versionId?: string, bucketSize?: number, totalDuration?: number): Promise<ApiResult<any[]>> => {
      return api.comments.getCommentHeatmap(deliverableId, versionId, bucketSize, totalDuration);
    },
    getCommentsByVersion: async (versionId: string): Promise<ApiResult<StoreComment[]>> => {
      return api.comments.getCommentsByVersion(versionId);
    },

    // ── Messaging ─────────────────────────────────────────
    sendMessage: async (data: SendMessagePayload): Promise<ApiResult<Message>> => {
      return api.messaging.sendMessage(data);
    },
    setMessages: async (messages: Message[]): Promise<ApiResult<{ updated: boolean }>> => {
      return api.messaging.setMessages(messages);
    },
    createChat: async (chat: Chat): Promise<ApiResult<Chat>> => {
      return api.messaging.createChat(chat);
    },
    updateChat: async (chatId: string, updates: Partial<Chat>): Promise<ApiResult<Chat>> => {
      return api.messaging.updateChat(chatId, updates);
    },
    addMessage: async (message: Message): Promise<ApiResult<Message>> => {
      return api.messaging.addMessage(message);
    },

    // ── Version Control ───────────────────────────────────
    createVersionControlAsset: async (asset: VersionControlAsset): Promise<ApiResult<VersionControlAsset>> => {
      return api.versionControl.createAsset(asset);
    },
    updateVersionControlAsset: async (id: string, updates: Partial<VersionControlAsset>): Promise<ApiResult<VersionControlAsset>> => {
      return api.versionControl.updateAsset(id, updates);
    },

    // ── File Versions ─────────────────────────────────────
    addVersionFileVersion: async (version: VersionFileVersion): Promise<ApiResult<VersionFileVersion>> => {
      return api.fileVersions.addVersionFileVersion(version);
    },
    setVersionFileVersions: async (versions: VersionFileVersion[]): Promise<ApiResult<{ updated: boolean }>> => {
      return api.fileVersions.setVersionFileVersions(versions);
    },

    // ── User Availability ─────────────────────────────────
    addUserAvailability: async (availability: UserAvailability): Promise<ApiResult<UserAvailability>> => {
      return api.userAvailability.addUserAvailability(availability);
    },
    removeUserAvailability: async (id: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.userAvailability.removeUserAvailability(id);
    },

    // ── Change Requests ───────────────────────────────────
    addChangeRequest: async (request: ScheduleChangeRequest): Promise<ApiResult<ScheduleChangeRequest>> => {
      return api.changeRequests.addChangeRequest(request);
    },
    updateChangeRequestStatus: async (id: string, status: 'approved' | 'rejected', reviewedBy: string): Promise<ApiResult<ScheduleChangeRequest>> => {
      return api.changeRequests.updateChangeRequestStatus(id, status, reviewedBy);
    },

    // ── Custom Teams ──────────────────────────────────────
    addCustomTeam: async (team: StoreCustomTeam): Promise<ApiResult<StoreCustomTeam>> => {
      return api.customTeams.addCustomTeam(team);
    },
    removeCustomTeam: async (id: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.customTeams.removeCustomTeam(id);
    },
    updateCustomTeam: async (id: string, updates: Partial<StoreCustomTeam>): Promise<ApiResult<StoreCustomTeam>> => {
      return api.customTeams.updateCustomTeam(id, updates);
    },

    // ── Feature Flags ─────────────────────────────────────
    toggleFeatureFlag: async (id: string): Promise<ApiResult<StoreFeatureFlag>> => {
      return api.featureFlags.toggleFeatureFlag(id);
    },

    // ── Phase 0: Unified Versions ─────────────────────────
    addVersion: async (data: CreateVersionRequest): Promise<ApiResult<UnifiedVersion>> => {
      return api.versions.createVersion(data);
    },
    updateVersion: async (versionId: string, data: UpdateVersionRequest): Promise<ApiResult<UnifiedVersion>> => {
      return api.versions.updateVersion(versionId, data);
    },
    deleteVersion: async (versionId: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.versions.deleteVersion(versionId);
    },
    getVersionsByDeliverable: async (deliverableId: string): Promise<ApiResult<UnifiedVersion[]>> => {
      return api.versions.getVersionsByDeliverable(deliverableId);
    },
    getVersionsByProject: async (projectId: string): Promise<ApiResult<UnifiedVersion[]>> => {
      return api.versions.getVersionsByProject(projectId);
    },

    // ── Phase 1: Episodes ────────────────────────────────
    getEpisodesByProject: async (projectId: string): Promise<ApiResult<Episode[]>> => {
      return api.episodes.getEpisodesByProject(projectId);
    },
    createEpisode: async (data: CreateEpisodeRequest): Promise<ApiResult<Episode>> => {
      return api.episodes.createEpisode(data);
    },
    updateEpisode: async (id: string, data: UpdateEpisodeRequest): Promise<ApiResult<Episode>> => {
      return api.episodes.updateEpisode(id, data);
    },
    deleteEpisode: async (id: string): Promise<ApiResult<boolean>> => {
      return api.episodes.deleteEpisode(id);
    },

    // ── Phase 1: Sequences ───────────────────────────────
    getSequencesByEpisode: async (episodeId: string): Promise<ApiResult<Sequence[]>> => {
      return api.sequences.getSequencesByEpisode(episodeId);
    },
    createSequence: async (data: CreateSequenceRequest): Promise<ApiResult<Sequence>> => {
      return api.sequences.createSequence(data);
    },
    updateSequence: async (id: string, data: UpdateSequenceRequest): Promise<ApiResult<Sequence>> => {
      return api.sequences.updateSequence(id, data);
    },
    deleteSequence: async (id: string): Promise<ApiResult<boolean>> => {
      return api.sequences.deleteSequence(id);
    },

    // ── Phase 1: Shots ───────────────────────────────────
    getShotsBySequence: async (sequenceId: string): Promise<ApiResult<Shot[]>> => {
      return api.shots.getShotsBySequence(sequenceId);
    },
    getShotsByProject: async (projectId: string): Promise<ApiResult<Shot[]>> => {
      return api.shots.getShotsByProject(projectId);
    },
    getShotProgress: async (projectId: string): Promise<ApiResult<ShotProgress>> => {
      return api.shots.getShotProgress(projectId);
    },
    createShot: async (data: CreateShotRequest): Promise<ApiResult<Shot>> => {
      return api.shots.createShot(data);
    },
    updateShot: async (id: string, data: UpdateShotRequest): Promise<ApiResult<Shot>> => {
      return api.shots.updateShot(id, data);
    },
    deleteShot: async (id: string): Promise<ApiResult<boolean>> => {
      return api.shots.deleteShot(id);
    },
    bulkCreateShots: async (data: BulkCreateShotsRequest): Promise<ApiResult<Shot[]>> => {
      return api.shots.bulkCreateShots(data);
    },
    bulkUpdateShotStatus: async (data: BulkUpdateShotStatusRequest): Promise<ApiResult<number>> => {
      return api.shots.bulkUpdateShotStatus(data);
    },
    importShotsFromCSV: async (sequenceId: string, episodeId: string | undefined, projectId: string, rows: ShotCSVRow[]): Promise<ApiResult<ShotImportResult>> => {
      return api.shots.importShotsFromCSV(sequenceId, episodeId, projectId, rows);
    },

    // ── Phase 2: Version Dependencies ────────────────────
    addDependency: async (data: CreateDependencyRequest): Promise<ApiResult<VersionDependency>> => {
      return api.versionDependencies.addDependency(data);
    },
    removeDependency: async (id: string): Promise<ApiResult<void>> => {
      return api.versionDependencies.removeDependency(id);
    },
    dismissDependency: async (id: string): Promise<ApiResult<void>> => {
      return api.versionDependencies.dismissDependency(id);
    },
    getDependencyGraph: async (deliverableId?: string): Promise<ApiResult<VersionDependencyGraph>> => {
      return api.versionDependencies.getDependencyGraph(deliverableId);
    },
    getImpactPreview: async (versionId: string): Promise<ApiResult<ImpactPreview>> => {
      return api.versionDependencies.getImpactPreview(versionId);
    },
    markDependentsOutdated: async (versionId: string): Promise<ApiResult<InvalidationResult>> => {
      return api.versionDependencies.markDependentsOutdated(versionId);
    },
    getSuggestedRebuildOrder: async (deliverableId?: string): Promise<ApiResult<string[]>> => {
      return api.versionDependencies.getSuggestedRebuildOrder(deliverableId);
    },
    checkForOutdatedDependencies: async (versionId: string): Promise<ApiResult<{ isOutdated: boolean; outdatedDependencies: VersionDependency[] }>> => {
      return api.versionDependencies.checkForOutdatedDependencies(versionId);
    },

    // Phase 3: Workflow template actions
    createWorkflowTemplate: async (data: CreateWorkflowTemplateRequest): Promise<ApiResult<WorkflowTemplate>> => {
      return api.workflowTemplates.createTemplate(data);
    },
    updateWorkflowTemplate: async (id: string, data: UpdateWorkflowTemplateRequest): Promise<ApiResult<WorkflowTemplate>> => {
      return api.workflowTemplates.updateTemplate(id, data);
    },
    deleteWorkflowTemplate: async (id: string): Promise<ApiResult<void>> => {
      return api.workflowTemplates.deleteTemplate(id);
    },
    duplicateWorkflowTemplate: async (id: string): Promise<ApiResult<WorkflowTemplate>> => {
      return api.workflowTemplates.duplicateTemplate(id);
    },
    assignTemplateToDeliverable: async (deliverableId: string, templateId: string): Promise<ApiResult<boolean>> => {
      return api.workflowTemplates.assignTemplateToDeliverable(deliverableId, templateId);
    },

    // ── Phase 5: Approval & Locking ──────────────────────
    submitChainDecision: async (approvalId: string, reviewerName: string, decision: 'approved' | 'rejected' | 'changes-requested', comment?: string) => {
      return api.approvals.submitChainDecision(approvalId, reviewerName, decision, comment);
    },
    getChainProgress: async (approvalId: string) => {
      return api.approvals.getChainProgress(approvalId);
    },
    createChainApproval: async (data: import('../lib/api/approvals').CreateChainApprovalPayload) => {
      return api.approvals.createChainApproval(data);
    },
    validateApprovalBinding: async (approvalId: string) => {
      return api.approvals.validateApprovalBinding(approvalId);
    },
    invalidateApprovalsForVersion: async (versionId: string) => {
      return api.approvals.invalidateApprovalsForVersion(versionId);
    },
    lockVersion: async (versionId: string, lockedBy: string) => {
      return api.approvals.lockVersion(versionId, lockedBy);
    },
    unlockVersion: async (versionId: string) => {
      return api.approvals.unlockVersion(versionId);
    },
    lockWorkflow: async (deliverableId: string, workflowType: string, lockedBy: string, reason?: WorkflowLock['reason']) => {
      return api.approvals.lockWorkflow(deliverableId, workflowType, lockedBy, reason);
    },
    unlockWorkflow: async (deliverableId: string, workflowType: string) => {
      return api.approvals.unlockWorkflow(deliverableId, workflowType);
    },
    getWorkflowLocks: async (deliverableId: string) => {
      return api.approvals.getWorkflowLocks(deliverableId);
    },
    getWorkflowLockStatus: async (deliverableId: string, workflowType: string) => {
      return api.approvals.getWorkflowLockStatus(deliverableId, workflowType);
    },

    // ── Phase 6: Analytics ───────────────────────────────
    getProjectAnalytics: async (projectId: string): Promise<ApiResult<ProjectAnalyticsMetric>> => {
      return api.analytics.getProjectAnalytics(projectId);
    },
    getOrgAnalytics: async (orgId: string): Promise<ApiResult<OrgAnalytics>> => {
      return api.analytics.getOrgAnalytics(orgId);
    },
    getTeamAnalytics: async (projectId: string): Promise<ApiResult<TeamAnalytics>> => {
      return api.analytics.getTeamAnalytics(projectId);
    },
    getWorkflowAnalytics: async (deliverableId: string): Promise<ApiResult<WorkflowAnalytics[]>> => {
      return api.analytics.getWorkflowAnalytics(deliverableId);
    },
    getAllProjectAnalytics: async (orgId: string): Promise<ApiResult<ProjectAnalyticsMetric[]>> => {
      return api.analytics.getAllProjectAnalytics(orgId);
    },
    // ── Phase 6: Platform Analytics (SuperAdmin) ─────────
    getPlatformAnalytics: async (): Promise<ApiResult<PlatformAnalytics>> => {
      return api.platformAnalytics.getPlatformAnalytics();
    },
    getOrganizationsBilling: async (): Promise<ApiResult<OrganizationBilling[]>> => {
      return api.platformAnalytics.getOrganizationsBilling();
    },
    // ── Phase 7: Share Links & Client Review ─────────────
    createShareLink: async (request: CreateShareLinkRequest, createdBy: string): Promise<ApiResult<ShareLink>> => {
      return api.shareLinks.createShareLink(request, createdBy);
    },
    updateShareLink: async (request: UpdateShareLinkRequest): Promise<ApiResult<ShareLink>> => {
      return api.shareLinks.updateShareLink(request);
    },
    revokeShareLink: async (linkId: string): Promise<ApiResult<{ success: boolean }>> => {
      return api.shareLinks.revokeShareLink(linkId);
    },
    fetchShareLinksForVersion: async (versionId: string): Promise<ApiResult<ShareLink[]>> => {
      return api.shareLinks.getShareLinksForVersion(versionId);
    },
    fetchShareLinksForProject: async (projectId: string): Promise<ApiResult<ShareLink[]>> => {
      return api.shareLinks.getShareLinksForProject(projectId);
    },
    validateShareAccess: async (token: string, password?: string, email?: string): Promise<ApiResult<{ isValid: boolean; error?: string; link?: ShareLink }>> => {
      return api.shareLinks.validateShareAccess(token, password, email);
    },
    trackShareLinkAccess: async (linkId: string, action: 'view' | 'comment' | 'download', userEmail?: string): Promise<ApiResult<{ tracked: boolean }>> => {
      return api.shareLinks.trackShareLinkAccess(linkId, action, userEmail);
    },
    fetchShareLinkAnalytics: async (linkId: string): Promise<ApiResult<ShareLinkAnalytics>> => {
      return api.shareLinks.getShareLinkAnalytics(linkId);
    },
    upsertClientReviewSession: async (
      shareLinkId: string,
      reviewerName: string,
      reviewerEmail?: string,
      update?: Partial<Pick<ClientReviewSession, 'decision' | 'decisionNote' | 'commentCount' | 'watchedFull' | 'maxWatchedSeconds'>>
    ): Promise<ApiResult<ClientReviewSession>> => {
      return api.shareLinks.upsertClientReviewSession(shareLinkId, reviewerName, reviewerEmail, update);
    },
    fetchReviewSessions: async (shareLinkId: string): Promise<ApiResult<ClientReviewSession[]>> => {
      return api.shareLinks.getReviewSessions(shareLinkId);
    },
    generateShareLinkQRCode: async (linkUrl: string): Promise<ApiResult<{ qrCodeUrl: string }>> => {
      return api.shareLinks.generateQRCode(linkUrl);
    },
    // ── Phase 8: Export & Delivery Pipeline ──────────────
    createExportJob: async (
      projectId: string,
      items: ExportItem[],
      options: ExportOptions,
      createdBy: string,
      deliverableId?: string,
    ): Promise<ApiResult<ExportJob>> => {
      return api.exports.createExportJob(projectId, items, options, createdBy, deliverableId);
    },
    fetchExportJobs: async (projectId?: string): Promise<ApiResult<ExportJob[]>> => {
      return api.exports.getExportJobs(projectId);
    },
    fetchExportJob: async (jobId: string): Promise<ApiResult<ExportJob>> => {
      return api.exports.getExportJob(jobId);
    },
    deleteExportJob: async (jobId: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.exports.deleteExportJob(jobId);
    },
    createDeliveryPackage: async (request: CreateDeliveryPackageRequest, createdBy: string): Promise<ApiResult<DeliveryPackage>> => {
      return api.delivery.createDeliveryPackage(request, createdBy);
    },
    updateDeliveryPackage: async (
      packageId: string,
      updates: Partial<Pick<DeliveryPackage, 'name' | 'description' | 'spec' | 'targetDate' | 'notes' | 'status'>>,
    ): Promise<ApiResult<DeliveryPackage>> => {
      return api.delivery.updateDeliveryPackage(packageId, updates);
    },
    fetchDeliveryPackage: async (packageId: string): Promise<ApiResult<DeliveryPackage>> => {
      return api.delivery.getDeliveryPackage(packageId);
    },
    fetchDeliveryPackagesForProject: async (projectId: string): Promise<ApiResult<DeliveryPackage[]>> => {
      return api.delivery.getDeliveryPackagesForProject(projectId);
    },
    fetchDeliveryPackagesForDeliverable: async (deliverableId: string): Promise<ApiResult<DeliveryPackage[]>> => {
      return api.delivery.getDeliveryPackagesForDeliverable(deliverableId);
    },
    deleteDeliveryPackage: async (packageId: string): Promise<ApiResult<{ deleted: boolean }>> => {
      return api.delivery.deleteDeliveryPackage(packageId);
    },
    addDeliveryAsset: async (request: AddDeliveryAssetRequest, addedBy: string): Promise<ApiResult<DeliveryAsset>> => {
      return api.delivery.addDeliveryAsset(request, addedBy);
    },
    removeDeliveryAsset: async (packageId: string, assetId: string): Promise<ApiResult<{ removed: boolean }>> => {
      return api.delivery.removeDeliveryAsset(packageId, assetId);
    },
    validateDeliveryPackage: async (packageId: string, validatedBy: string): Promise<ApiResult<QCReport>> => {
      return api.delivery.validateDeliveryPackage(packageId, validatedBy);
    },
    generateDeliveryManifest: async (packageId: string): Promise<ApiResult<DeliveryManifest>> => {
      return api.delivery.generateManifest(packageId);
    },
    // ── Phase 9: Event log ───────────────────────────────
    subscribeToEvents: async (request: CreateSubscriptionRequest): Promise<ApiResult<EventSubscription>> => {
      return api.events.subscribeToEvents(request);
    },
    unsubscribeFromEvents: async (subscriptionId: string): Promise<ApiResult<{ success: boolean }>> => {
      return api.events.unsubscribeFromEvents(subscriptionId);
    },
    fetchEvents: async (filters?: EventFilter): Promise<ApiResult<DomainEvent[]>> => {
      return api.events.getEventLog(filters);
    },
    fetchEventStats: async (): Promise<ApiResult<EventStats>> => {
      return api.events.getEventStats();
    },
    fetchAuditTrail: async (entityType: EntityType, entityId: string): Promise<ApiResult<DomainEvent[]>> => {
      return api.events.getAuditTrail(entityType, entityId);
    },
    fetchActivityTimeline: async (projectId: string, limit?: number): Promise<ApiResult<DomainEvent[]>> => {
      return api.events.getActivityTimeline(projectId, limit);
    },
    // ── Phase 9: Presence ────────────────────────────────
    updatePresence: async (userPresence: UserPresence): Promise<ApiResult<UserPresence>> => {
      return api.events.updatePresence(userPresence);
    },

    // ── P0 Fix: Workflow Status Transitions ──────────────
    getWorkflowStatuses: async (deliverableId: string): Promise<ApiResult<WorkflowStatus[]>> => {
      return api.workflowStatuses.getWorkflowStatuses(deliverableId);
    },
    transitionWorkflowStatus: async (
      deliverableId: string,
      workflowId: string,
      newStatus: string
    ): Promise<ApiResult<{ transitioned: boolean; workflow: WorkflowStatus | null }>> => {
      return api.workflowStatuses.transitionWorkflowStatus(deliverableId, workflowId, newStatus);
    },
    getAvailableTransitions: async (
      deliverableId: string,
      workflowId: string
    ): Promise<ApiResult<{ currentStatus: string; validTransitions: string[] }>> => {
      return api.workflowStatuses.getAvailableTransitions(deliverableId, workflowId);
    },

    // ── P0 Fix: Schedule Approvals & Action Items ────────
    addScheduleApproval: async (data: ScheduleApproval): Promise<ApiResult<ScheduleApproval>> => {
      return api.schedule.addScheduleApproval(data);
    },
    addActionItem: async (data: ActionItem): Promise<ApiResult<ActionItem>> => {
      return api.schedule.addActionItem(data);
    },

    // ── P0 Fix: Approval Notes ───────────────────────────
    updateApprovalNotes: async (id: string, notes: string): Promise<ApiResult<{ updated: boolean }>> => {
      return api.approvals.updateApprovalNotes(id, notes);
    },
  }), []);

  return {
    // State (reactive reads)
    projects,
    deliverables,
    approvals,
    notifications,
    activity,
    preferences,
    unreadCount,
    pendingApprovalCount,
    teamMembers,
    scheduleTasks,
    assetFolders,
    assetTags,
    comments,
    messages,
    chats,
    workspaceFileVersions,
    versionFileVersions,
    timelineComments,
    externalStorageLinks,
    userAvailability,
    changeRequests,
    invitations,
    orgTeamMembers,
    customTeams,
    featureFlags,
    actionItems,
    reviewSessions,
    scheduleApprovals,
    timelineData,
    versionControlAssets,
    versions,
    versionDependencies,
    unifiedComments,
    // Phase 1: Production hierarchy
    episodes,
    sequences,
    shots,
    // Phase 3: Workflow templates
    workflowTemplates,
    // Phase 5: Workflow locks
    workflowLocks,
    // Phase 7: Share links
    shareLinks,
    // Phase 8: Export jobs
    exportJobs,
    // Phase 8: Delivery packages
    deliveryPackages,
    // Phase 9: Event log
    eventLog,
    // Phase 9: Presence
    presence,

    // Synchronous read helpers
    reads,

    // Actions (async writes through API)
    actions,
  };
}

/**
 * Lightweight hook for just notification count (e.g., NotificationBell).
 */
export function useNotificationCount(): number {
  const [, setVersion] = useState(0);
  useEffect(() => {
    return appStore.subscribe('notifications', () => setVersion(v => v + 1));
  }, []);
  return appStore.unreadNotificationCount;
}

/**
 * Lightweight hook for just pending approval count.
 */
export function useApprovalCount(): number {
  const [, setVersion] = useState(0);
  useEffect(() => {
    return appStore.subscribe('approvals', () => setVersion(v => v + 1));
  }, []);
  return appStore.getPendingApprovalCount();
}

/**
 * Lightweight hook for user preferences.
 */
export function usePreferences(): [UserPreferences, (updates: Partial<UserPreferences>) => void] {
  const [, setVersion] = useState(0);
  useEffect(() => {
    return appStore.subscribe('preferences', () => setVersion(v => v + 1));
  }, []);
  const updatePrefs = useCallback((updates: Partial<UserPreferences>) => {
    api.preferences.updatePreferences(updates);
  }, []);
  return [appStore.preferences, updatePrefs];
}