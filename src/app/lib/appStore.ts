/**
 * PostFlow Shared Application State Store
 * 
 * Centralized mutable state for the MVP mockup. Provides:
 * - Single source of truth for projects, deliverables, approvals, notifications
 * - CRUD operations that mutate state in-place
 * - Simple pub/sub so React components re-render on changes
 * - Cross-feature side effects (e.g., approval → notification, version → approval)
 * 
 * CC-004 DECOMPOSITION NOTE:
 * This file is intentionally monolithic for MVP velocity but should be
 * progressively decomposed. Domain-specific slice facades are available in
 * /lib/store/ — new code should import from those slices instead of this file
 * directly. See /lib/store/index.ts for the full migration plan.
 * 
 * Usage in components:
 *   import { useAppStore } from '../hooks/useAppStore';
 *   const { projects, approvals, addNotification } = useAppStore();
 */

import { mockProjects, mockDeliverables, addProject as addProjectToMock, updateProjectInMock, removeProjectFromMock, addDeliverableToMock, persistDeliverableSnapshot, removeDeliverableFromMock } from './projectHierarchyMockData';
import type { Project, Deliverable, ProjectWithDeliverables, ProjectStatus } from '../types/project.types';
import type { Message, Chat } from '../types/messaging.types';
import { mockMessages as initialMockMessages, mockChats as initialMockChats } from './messagingMockData';
import {
  mockFileVersions as initialFileVersions,
  mockTimelineComments as initialTimelineComments,
  mockExternalStorageLinks as initialExternalStorageLinks,
  type FileVersion as WorkspaceFileVersion,
  type TimelineComment,
  type ExternalStorageLink,
} from './projectWorkspaceMockData';
import { mockUserAvailability as initialUserAvailability } from './scheduleMockData';
import type { UserAvailability, ScheduleChangeRequest } from '../types/schedule.types';
import { mockPendingInvitations as initialInvitations, mockTeamMembers as initialOrgTeamMembers } from './teamManagementMockData';
import type { PendingInvitation, TeamMember as OrgTeamMember } from './teamManagementMockData';
import { mockFileVersions as initialVersionFileVersions, type FileVersion as VersionFileVersion } from './fileVersionsMockData';
import { mockActionItems as initialActionItems, mockReviewSessions as initialReviewSessions, mockApprovals as initialScheduleApprovals } from './scheduleMockData';
import type { ActionItem, ReviewSession } from '../types/schedule.types';
import type { Approval as ScheduleApproval } from '../types/approval.types';
import { resolveReviewerUserId, fromScheduleApproval, toDialogApproval } from './approvals/converters';
import {
  mockTimelineData as initialTimelineData,
  type TimelineData,
} from './timelineMockData';
import {
  mockAssets as initialVersionControlAssets,
} from './versionControlMockData';
import type { Asset as VersionControlAsset } from '../types/versionControl.types';

import type { UnifiedVersion, CreateVersionRequest, UpdateVersionRequest } from '../types/version.types';
import { buildAssetView } from '../types/version.types';
import type { UnifiedComment, CommentGroup, CommentHeatmapBucket, CommentCarryForwardResult, DuplicateCommentGroup } from '../types/comment.types';
import type {
  VersionDependency,
  VersionDependencyGraph,
  VersionDependencyNode,
  VersionDependencyEdge,
  InvalidationResult,
  ImpactPreview,
  CreateDependencyRequest,
  DependencyType,
} from '../types/dependency.types';
import type {
  ProjectAnalyticsMetric,
  OrgAnalytics,
  TeamMemberAnalytics,
  TeamAnalytics,
  WorkflowAnalytics,
  WorkflowStatusDuration,
  WeeklyActivityPoint,
  WorkflowDistributionEntry,
  StatusBreakdownEntry,
  ReviewTrendPoint,
  AttentionItem,
} from '../types/analytics.types';
import type {
  WorkflowTemplate,
  WorkflowStateDefinition,
  WorkflowTransitionRule,
  CreateWorkflowTemplateRequest,
  UpdateWorkflowTemplateRequest,
} from '../types/workflowTemplate.types';
import type {
  ShareLink,
  ShareLinkAccess,
  ShareLinkAnalytics,
  ShareLinkPermissions,
  ClientReviewSession,
  CreateShareLinkRequest,
  UpdateShareLinkRequest,
} from '../types/shareLink.types';
import type {
  ExportJob,
  ExportOptions,
  ExportItem,
  ExportResult,
  DeliveryPackage,
  DeliveryAsset,
  DeliveryManifest,
  DeliverySpec,
  QCCheck,
  QCReport,
  CreateDeliveryPackageRequest,
  AddDeliveryAssetRequest,
} from '../types/export.types';
import type {
  DomainEvent,
  EventType,
  EntityType,
  EventFilter,
  EventSubscription,
  CreateSubscriptionRequest,
  EventStats,
  UserPresence,
} from '../types/event.types';
import { EVENT_TYPE_META } from '../types/event.types';
import {
  exportToEDL,
  exportToCSV,
  exportToPDF,
  filterExportItems,
  downloadExportFile,
} from './utils/exportService';
import { mockEpisodes as initialEpisodes, mockSequences as initialSequences, mockShots as initialShots } from './productionMockData';
import type {
  Episode, Sequence, Shot, ShotProgress, ShotStatus,
  CreateEpisodeRequest, UpdateEpisodeRequest,
  CreateSequenceRequest, UpdateSequenceRequest,
  CreateShotRequest, UpdateShotRequest,
  BulkCreateShotsRequest, BulkUpdateShotStatusRequest,
} from '../types/production.types';
// Phase 0: Shared comment sub-types now defined in comment.types.ts, re-exported below for backward compat
import type {
  CommentAnnotation as _CommentAnnotation,
  AnnotationStroke as _AnnotationStroke,
  CommentPollOption as _CommentPollOption,
  CommentSeenBy as _CommentSeenBy,
} from '../types/comment.types';
import {
  workspaceFileVersionToUnified,
  versionFileVersionToUnified,
  assetVersionToUnified,
  assetToUnifiedVersions,
  unifiedVersionsToAsset,
  unifiedToWorkspaceFileVersion,
  unifiedToVersionFileVersion,
  storeCommentToUnified,
  workspaceTimelineCommentToUnified,
  unifiedToStoreComment,
  unifiedToWorkspaceTimelineComment,
  timelineCommentToStoreComment,
  storeCommentToTimelineComment,
} from './adapters';

// ─── Notification Model ─────────────────────────────────────────────

export type NotificationType = 'comment' | 'mention' | 'approval' | 'version' | 'deadline' | 'task' | 'status-change' | 'system';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: Date;
  isRead: boolean;
  isImportant: boolean;
  projectId?: string;
  projectName?: string;
  deliverableId?: string;
  deliverableName?: string;
  relatedUser?: { name: string; avatar?: string };
  actionUrl?: string; // For future deep-link navigation
}

// ─── Approval Model (matches ApprovalsPage shape) ───────────────────

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'changes-requested';
export type ApprovalPriority = 'urgent' | 'high' | 'medium' | 'low';

// ── Phase 5: Approval Chain Level ──────────────────────────────────
export interface ApprovalChainReviewer {
  userId?: string;
  name: string;
  status: ApprovalStatus;
  comment?: string;
  respondedAt?: string;
}

export interface ApprovalLevel {
  level: number;                       // 1 = first, 2 = second, etc.
  role: string;                        // 'editor', 'producer', 'director', 'studio'
  label: string;                       // display name e.g. "Editor Review"
  reviewers: ApprovalChainReviewer[];
  requiredApprovals: number;           // how many reviewers must approve at this level
  isActive: boolean;                   // only the current level is active
  completedAt?: string;
}

export type ApprovalSource = 'workspace' | 'chat' | 'ai' | 'manual' | 'schedule';

export interface ApprovalSourceContext {
  type: ApprovalSource;
  /** For chat-originated: the chat/channel ID */
  chatId?: string;
  /** For chat-originated: the message ID that triggered the approval */
  messageId?: string;
  /** For workspace-originated: the comment ID */
  commentId?: string;
  /** For workspace: which workflow tab to open (e.g. 'color', 'editing') */
  workflowTab?: string;
  /** For AI-originated: which AI feature created this */
  aiFeatureId?: string;
  /** Human-readable label for the source */
  label?: string;
}

export interface StoreApproval {
  id: string;
  projectId: string;
  projectName: string;
  deliverableId: string;
  deliverableName: string;
  version: string;
  versionNumber: number;
  workflow: string;
  workflowColor: string;
  submittedBy: string;
  submittedAvatar: string;
  submittedDate: Date;
  status: ApprovalStatus;
  priority: ApprovalPriority;
  reviewers: { userId?: string; name: string; status: ApprovalStatus; respondedAt?: string }[];
  notes?: string;
  // Source tracking — where the approval was initiated from
  source?: ApprovalSourceContext;
  // Phase 5: Multi-level approval chain
  approvalChain?: ApprovalLevel[];
  currentLevel?: number;               // 1-based index of the active level
  // Phase 5: Version binding
  versionId?: string;                  // links to UnifiedVersion.id
  versionChecksum?: string;            // SHA256 at time of submission
  checksumValid?: boolean;             // false if version changed after approval
}

// ── Phase 5: Workflow Lock ─────────────────────────────────────────
export interface WorkflowLock {
  id: string;
  deliverableId: string;
  workflowType: string;                // e.g. 'editing'
  lockedBy: string;
  lockedAt: string;
  reason: 'picture-lock' | 'manual' | 'approval';
  isActive: boolean;
}

// ─── User Preferences ──────────────────────────────────────────────

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  compactMode: boolean;
  showWorkflowColors: boolean;
  animations: boolean;
  defaultProjectView: 'grid' | 'list';
  // Notification preferences
  emailNotifications: {
    newVersions: boolean;
    reviewRequests: boolean;
    approvalDecisions: boolean;
    commentsMentions: boolean;
    deadlineReminders: boolean;
    weeklyDigest: boolean;
  };
  inAppNotifications: {
    pushNotifications: boolean;
    soundAlerts: boolean;
    desktopNotifications: boolean;
    badgeCount: boolean;
  };
}

// ─── Activity Log Entry ─────────────────────────────────────────────

export interface ActivityEntry {
  id: string;
  type: 'version-upload' | 'approval-decision' | 'status-change' | 'comment' | 'deliverable-created' | 'project-created' | 'team-change' | 'team' | 'task-created' | 'task-assigned' | 'task-updated' | 'task-completed' | 'task-deleted' | 'task-status-changed' | 'task-dependency-added';
  title: string;
  description: string;
  timestamp: Date;
  userId: string;
  userName: string;
  userAvatar?: string;
  projectId?: string;
  projectName?: string;
  deliverableId?: string;
  deliverableName?: string;
  metadata?: Record<string, any>;
}

// ─── Team Member Model ──────────────────────────────────────────────

export interface TeamMember {
  id: string;
  projectId: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
  workflows: string[];
  joinedAt: string;
  color?: string;
  status: 'active' | 'inactive';
}

// ─── Schedule Task Model ────────────────────────────────────────────

export type ScheduleTaskStatus = 'not-started' | 'in-progress' | 'completed' | 'overdue' | 'blocked' | 'review' | 'cancelled';
export type ScheduleTaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type ScheduleTaskSource = 'manual' | 'chat' | 'approval' | 'review' | 'ai' | 'qc' | 'workflow';

export interface ScheduleTask {
  id: string;
  projectId: string;
  deliverableId?: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  status: ScheduleTaskStatus;
  priority: ScheduleTaskPriority;
  assignedTo?: string[];
  progress: number;
  workflowType?: string;
  workflowColor?: string;
  isMilestone: boolean;
  notes?: string;
  // Dependencies (array of task IDs with relationship type)
  dependencies?: { taskId: string; type: 'finish_to_start' | 'start_to_start' | 'finish_to_finish' | 'start_to_finish'; lag?: number }[];
  blockedBy?: string[]; // Task IDs that currently block this task
  // Phase 0: Polymorphic entity attachment (designs.md tasks table)
  entityType?: 'deliverable' | 'shot' | 'sequence' | 'asset' | 'version';
  entityId?: string;
  department?: string;
  // Phase 5: Source tracking (mirrors approval source awareness)
  sourceType?: ScheduleTaskSource;
  sourceMetadata?: Record<string, string>; // { chatId, messageId, approvalId, etc. }
  // Lifecycle
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string;
}

// ─── Asset Model ────────────────────────────────────────────────────

export type AssetCategory = 'video' | 'audio' | 'image' | 'document' | 'other';

export interface StoreAssetFolder {
  id: string;
  projectId: string;
  name: string;
  parentId: string | null;
  deliverableId: string; // 'project-level' for shared
  path: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  assetCount: number;
  folderCount: number;
  totalSize: number;
  category?: AssetCategory;
}

export interface StoreAssetTag {
  id: string;
  projectId: string;
  name: string;
  color: string;
  createdBy: string;
  createdAt: string;
}

// ─── Comment Sub-types (DEFINED in /types/comment.types.ts, re-exported here for backward compat) ──

export type { CommentAnnotation, AnnotationStroke, CommentPollOption, CommentSeenBy } from '../types/comment.types';

// Phase 1: Production hierarchy types re-exported for convenience
export type {
  Episode, Sequence, Shot, ShotProgress, ShotStatus, ShotDepartment, ShotPriority,
  EpisodeStatus, CreateEpisodeRequest, UpdateEpisodeRequest,
  CreateSequenceRequest, UpdateSequenceRequest,
  CreateShotRequest, UpdateShotRequest,
  BulkCreateShotsRequest, BulkUpdateShotStatusRequest,
  ShotCSVRow, ShotImportResult,
} from '../types/production.types';
// Local aliases for use within this file
type CommentPollOption = _CommentPollOption;
type CommentSeenBy = _CommentSeenBy;
type CommentAnnotation = _CommentAnnotation;
type AnnotationStroke = _AnnotationStroke;

export interface StoreComment {
  id: string;
  deliverableId?: string; // scoped to deliverable
  author: string;
  role: string;
  message: string;
  timestamp: string;
  timecode?: string;
  timeInSeconds?: number;
  avatar?: string;
  resolved?: boolean;
  likes: number;
  dislikes: number;
  likedBy?: string[];
  dislikedBy?: string[];
  seenBy?: CommentSeenBy[];
  replies?: StoreComment[];
  isPoll?: boolean;
  pollOptions?: CommentPollOption[];
  workflowType?: string;
  mentions?: string[];
  parentId?: string;
  annotation?: CommentAnnotation; // optional frame annotation
  // Phase 0: new unified comment fields (additive, optional, backward-compat)
  commentType?: 'general' | 'timeline' | 'annotation' | 'system';
  visibility?: 'public' | 'internal' | 'department';
  department?: string;
  status?: 'open' | 'in-progress' | 'resolved' | 'ignored';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  authorId?: string;
  attachments?: string[];
  createdAt?: string;
  versionId?: string; // version anchoring
  // Phase 4: Comment System Enhancements
  feedbackGateStatus?: 'draft' | 'reviewed' | 'published';
  reviewedBy?: string;
  reviewedAt?: string;
  groupId?: string;
  migratedFromVersionId?: string;
  migratedToVersionIds?: string[];
  isRelevantToCurrentVersion?: boolean;
}

// ─── Custom Team Model ──────────────────────────────────────────────

export interface StoreCustomTeam {
  id: string;
  name: string;
  description: string;
  color: string;
  lightColor: string;
  darkColor: string;
  icon: string;
  workflows: string[];
  isCustom: boolean;
  createdBy: string;
  createdAt: string;
}

// ─── Feature Flag Model ─────────────────────────────────────────────

export interface StoreFeatureFlag {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: string;
}

// ─── Initial Feature Flags ──────────────────────────────────────────

const initialFeatureFlags: StoreFeatureFlag[] = [
  { id: 'ai-suggestions', name: 'AI-Powered Comment Suggestions', description: 'Suggest annotations, common fixes, and workflow-specific feedback based on comment history and timecodes', enabled: true, category: 'AI' },
  { id: 'ai-qc', name: 'AI Quality Control Pre-Check', description: 'Automated QC scan for luminance range, audio levels, frame rate consistency before human review', enabled: false, category: 'AI' },
  { id: 'realtime-collab', name: 'Real-time Collaboration', description: 'Live cursor tracking, user presence indicators, and simultaneous timeline scrubbing across team members', enabled: true, category: 'Collaboration' },
  { id: 'live-review', name: 'Live Review Sessions', description: 'Synchronized playback sessions with voice chat and shared annotation layer for remote reviews', enabled: true, category: 'Collaboration' },
  { id: 'advanced-analytics', name: 'Advanced Analytics Dashboard', description: 'Per-project turnaround metrics, reviewer performance tracking, bottleneck detection, and trend analysis', enabled: false, category: 'Analytics' },
  { id: 'custom-branding', name: 'Custom Branding & White-Label', description: 'Custom logos, color themes, and branded client review portals with organization domain', enabled: true, category: 'Customization' },
  { id: 'zero-knowledge-encrypt', name: 'Zero-Knowledge Encryption', description: 'End-to-end encryption for project files and comments — PostFlow never sees plaintext content', enabled: true, category: 'Security' },
  { id: 'watermark-overlay', name: 'Dynamic Watermark Overlay', description: 'Per-user forensic watermarking on review playback with configurable opacity and positioning', enabled: true, category: 'Security' },
  { id: 'auto-transcode', name: 'Automatic Proxy Transcoding', description: 'Auto-generate H.264 review proxies and frame-accurate thumbnails on upload (ProRes, DNxHR, MXF sources)', enabled: true, category: 'Media' },
  { id: 'hdr-preview', name: 'HDR Preview & Tone Mapping', description: 'Browser-based HDR preview with SDR fallback tone mapping for Dolby Vision and HDR10 content', enabled: false, category: 'Media' },
  { id: 'webhook-system', name: 'Webhook & Event System', description: 'Configurable webhooks for all platform events — approvals, uploads, comments, status changes', enabled: true, category: 'Integration' },
  { id: 'sso-enforcement', name: 'SSO Enforcement', description: 'Require SAML/OIDC single sign-on for all organization members — bypass for service accounts only', enabled: false, category: 'Security' },
  { id: 'auto-create-tasks', name: 'Auto-Create Tasks on Shot Creation', description: 'Automatically create a placeholder schedule task when a new shot is added to a sequence. Task is linked via entityType/entityId.', enabled: true, category: 'Production' },
];

// ─── Phase 2: Initial Version Dependencies (mock DAG) ───────────────
// Seed chain: Editorial_v5 -> VFX_v3 -> Color_v2 -> Master_v1
//             Editorial_v5 -> Sound_v4 -> FinalMix_v2 -> Master_v1
//             Editorial_v5 -> Subtitles_v2 -> Master_v1
// Pre-seeded outdated: Editorial_v6 exists, so VFX_v3, Sound_v4, Subtitles_v2 are outdated.
// Version IDs use synthetic stable IDs prefixed with "dep-v-" for the graph.

const initialVersionDependencies: VersionDependency[] = [
  // VFX_v3 depends on Editorial_v5
  { id: 'dep-1', versionId: 'dep-v-vfx-3', dependsOnVersionId: 'dep-v-editorial-5', dependencyType: 'source', createdBy: 'Sarah Chen', createdAt: '2025-11-10T10:00:00Z', isActive: true },
  // Color_v2 depends on VFX_v3
  { id: 'dep-2', versionId: 'dep-v-color-2', dependsOnVersionId: 'dep-v-vfx-3', dependencyType: 'video', createdBy: 'Priya Patel', createdAt: '2025-11-12T14:00:00Z', isActive: true },
  // Master_v1 depends on Color_v2
  { id: 'dep-3', versionId: 'dep-v-master-1', dependsOnVersionId: 'dep-v-color-2', dependencyType: 'video', createdBy: 'Sarah Chen', createdAt: '2025-11-15T09:00:00Z', isActive: true },
  // Sound_v4 depends on Editorial_v5
  { id: 'dep-4', versionId: 'dep-v-sound-4', dependsOnVersionId: 'dep-v-editorial-5', dependencyType: 'audio', createdBy: 'Marcus Johnson', createdAt: '2025-11-10T11:00:00Z', isActive: true },
  // FinalMix_v2 depends on Sound_v4
  { id: 'dep-5', versionId: 'dep-v-finalmix-2', dependsOnVersionId: 'dep-v-sound-4', dependencyType: 'audio', createdBy: 'Marcus Johnson', createdAt: '2025-11-13T16:00:00Z', isActive: true },
  // Master_v1 depends on FinalMix_v2
  { id: 'dep-6', versionId: 'dep-v-master-1', dependsOnVersionId: 'dep-v-finalmix-2', dependencyType: 'audio', createdBy: 'Sarah Chen', createdAt: '2025-11-15T09:30:00Z', isActive: true },
  // Subtitles_v2 depends on Editorial_v5
  { id: 'dep-7', versionId: 'dep-v-subtitles-2', dependsOnVersionId: 'dep-v-editorial-5', dependencyType: 'subtitle', createdBy: 'Sarah Chen', createdAt: '2025-11-11T08:00:00Z', isActive: true },
  // Master_v1 depends on Subtitles_v2
  { id: 'dep-8', versionId: 'dep-v-master-1', dependsOnVersionId: 'dep-v-subtitles-2', dependencyType: 'subtitle', createdBy: 'Sarah Chen', createdAt: '2025-11-15T10:00:00Z', isActive: true },
  // Editorial_v6 supersedes Editorial_v5 — edge ensures v6 appears in graph to explain cascade
  { id: 'dep-9', versionId: 'dep-v-editorial-6', dependsOnVersionId: 'dep-v-editorial-5', dependencyType: 'source', createdBy: 'Sarah Chen', createdAt: '2025-11-16T08:00:00Z', isActive: true },
];

// Synthetic versions for the dependency graph demo (project-1 / del-1)
// NOTE: Stored as an instance property (`_depGraphVersions`) so mutations persist across reloads.
type DepGraphVersion = { id: string; name: string; workflowType: string; status: 'approved' | 'outdated' | 'draft' };
const INITIAL_DEP_GRAPH_VERSIONS: DepGraphVersion[] = [
  { id: 'dep-v-editorial-5', name: 'Editorial v5', workflowType: 'editing', status: 'approved' },
  { id: 'dep-v-editorial-6', name: 'Editorial v6', workflowType: 'editing', status: 'draft' },
  { id: 'dep-v-vfx-3',       name: 'VFX v3',       workflowType: 'vfx',     status: 'outdated' },
  { id: 'dep-v-color-2',     name: 'Color v2',     workflowType: 'color',   status: 'outdated' },
  { id: 'dep-v-sound-4',     name: 'Sound v4',     workflowType: 'sound-design', status: 'outdated' },
  { id: 'dep-v-finalmix-2',  name: 'FinalMix v2',  workflowType: 'sound-design', status: 'outdated' },
  { id: 'dep-v-subtitles-2', name: 'Subtitles v2', workflowType: 'subtitles', status: 'outdated' },
  { id: 'dep-v-master-1',    name: 'Master v1',    workflowType: 'delivery', status: 'outdated' },
];

// ─── Phase 3: Default Workflow Templates (Configurable State Machine) ──

/** Helper: generate state id from template-id + state-name */
function stateId(tpl: string, name: string): string { return `${tpl}-${name}`; }

/** Helper: generate transition id */
let _trnSeq = 0;
function trnId(): string { return `trn-${++_trnSeq}`; }

/**
 * Build the 5 default templates per the migration plan:
 *  - Generic (backward-compat 5-state)
 *  - Editing (7-state)
 *  - VFX (6-state)
 *  - Color (5-state)
 *  - Sound (5-state)
 */
function buildDefaultTemplates(): WorkflowTemplate[] {
  const now = '2025-10-01T00:00:00Z';
  const author = 'System';

  // ── Generic (backward compat) ──────────────────────────
  const genericStates: WorkflowStateDefinition[] = [
    { id: stateId('generic', 'not-started'), name: 'not-started', label: 'Not Started', color: '#6b7280', category: 'initial',  isInitialState: true,  isTerminalState: false },
    { id: stateId('generic', 'in-progress'), name: 'in-progress', label: 'In Progress', color: '#3b82f6', category: 'active',   isInitialState: false, isTerminalState: false },
    { id: stateId('generic', 'review'),      name: 'review',      label: 'In Review',   color: '#f59e0b', category: 'review',   isInitialState: false, isTerminalState: false },
    { id: stateId('generic', 'approved'),    name: 'approved',    label: 'Approved',    color: '#10b981', category: 'terminal', isInitialState: false, isTerminalState: true  },
    { id: stateId('generic', 'blocked'),     name: 'blocked',     label: 'Blocked',     color: '#ef4444', category: 'blocked',  isInitialState: false, isTerminalState: false },
  ];
  const genericTransitions: WorkflowTransitionRule[] = [
    { id: trnId(), fromStateId: genericStates[0].id, toStateId: genericStates[1].id },
    { id: trnId(), fromStateId: genericStates[1].id, toStateId: genericStates[2].id },
    { id: trnId(), fromStateId: genericStates[1].id, toStateId: genericStates[4].id },
    { id: trnId(), fromStateId: genericStates[2].id, toStateId: genericStates[3].id },
    { id: trnId(), fromStateId: genericStates[2].id, toStateId: genericStates[1].id },
    { id: trnId(), fromStateId: genericStates[2].id, toStateId: genericStates[4].id },
    { id: trnId(), fromStateId: genericStates[3].id, toStateId: genericStates[1].id }, // re-open
    { id: trnId(), fromStateId: genericStates[4].id, toStateId: genericStates[1].id },
  ];

  // ── Editing ────────────────────────────────────────────
  const editingStates: WorkflowStateDefinition[] = [
    { id: stateId('editing', 'not-started'),      name: 'not-started',      label: 'Not Started',      color: '#6b7280', category: 'initial',  isInitialState: true,  isTerminalState: false },
    { id: stateId('editing', 'assembly'),          name: 'assembly',          label: 'Assembly',          color: '#8b5cf6', category: 'active',   isInitialState: false, isTerminalState: false },
    { id: stateId('editing', 'rough-cut'),         name: 'rough-cut',         label: 'Rough Cut',         color: '#3b82f6', category: 'active',   isInitialState: false, isTerminalState: false },
    { id: stateId('editing', 'fine-cut'),          name: 'fine-cut',          label: 'Fine Cut',          color: '#06b6d4', category: 'active',   isInitialState: false, isTerminalState: false },
    { id: stateId('editing', 'director-review'),   name: 'director-review',   label: 'Director Review',   color: '#f59e0b', category: 'review',   isInitialState: false, isTerminalState: false },
    { id: stateId('editing', 'producer-review'),   name: 'producer-review',   label: 'Producer Review',   color: '#ec4899', category: 'review',   isInitialState: false, isTerminalState: false },
    { id: stateId('editing', 'picture-lock'),      name: 'picture-lock',      label: 'Picture Lock',      color: '#10b981', category: 'terminal', isInitialState: false, isTerminalState: true  },
  ];
  const editingTransitions: WorkflowTransitionRule[] = [
    { id: trnId(), fromStateId: editingStates[0].id, toStateId: editingStates[1].id },
    { id: trnId(), fromStateId: editingStates[1].id, toStateId: editingStates[2].id },
    { id: trnId(), fromStateId: editingStates[2].id, toStateId: editingStates[3].id },
    { id: trnId(), fromStateId: editingStates[2].id, toStateId: editingStates[1].id }, // back to assembly
    { id: trnId(), fromStateId: editingStates[3].id, toStateId: editingStates[4].id },
    { id: trnId(), fromStateId: editingStates[3].id, toStateId: editingStates[2].id }, // back to rough cut
    { id: trnId(), fromStateId: editingStates[4].id, toStateId: editingStates[5].id, requiredRole: ['Director', 'Producer', 'Admin'] },
    { id: trnId(), fromStateId: editingStates[4].id, toStateId: editingStates[3].id }, // back to fine cut
    { id: trnId(), fromStateId: editingStates[5].id, toStateId: editingStates[6].id, requiredRole: ['Producer', 'Admin'], requiresApproval: true },
    { id: trnId(), fromStateId: editingStates[5].id, toStateId: editingStates[3].id }, // back to fine cut
    { id: trnId(), fromStateId: editingStates[6].id, toStateId: editingStates[3].id, requiredRole: ['Producer', 'Admin'] }, // unlock picture lock
  ];

  // ── VFX ────────────────────────────────────────────────
  const vfxStates: WorkflowStateDefinition[] = [
    { id: stateId('vfx', 'not-started'),       name: 'not-started',       label: 'Not Started',         color: '#6b7280', category: 'initial',  isInitialState: true,  isTerminalState: false },
    { id: stateId('vfx', 'in-progress'),       name: 'in-progress',       label: 'In Progress',         color: '#3b82f6', category: 'active',   isInitialState: false, isTerminalState: false },
    { id: stateId('vfx', 'internal-review'),   name: 'internal-review',   label: 'Internal Review',     color: '#8b5cf6', category: 'review',   isInitialState: false, isTerminalState: false },
    { id: stateId('vfx', 'supervisor-review'), name: 'supervisor-review', label: 'Supervisor Review',   color: '#f59e0b', category: 'review',   isInitialState: false, isTerminalState: false },
    { id: stateId('vfx', 'approved'),          name: 'approved',          label: 'Approved',            color: '#10b981', category: 'active',   isInitialState: false, isTerminalState: false },
    { id: stateId('vfx', 'final'),             name: 'final',             label: 'Final',               color: '#84cc16', category: 'terminal', isInitialState: false, isTerminalState: true  },
  ];
  const vfxTransitions: WorkflowTransitionRule[] = [
    { id: trnId(), fromStateId: vfxStates[0].id, toStateId: vfxStates[1].id },
    { id: trnId(), fromStateId: vfxStates[1].id, toStateId: vfxStates[2].id },
    { id: trnId(), fromStateId: vfxStates[2].id, toStateId: vfxStates[3].id },
    { id: trnId(), fromStateId: vfxStates[2].id, toStateId: vfxStates[1].id }, // reject back
    { id: trnId(), fromStateId: vfxStates[3].id, toStateId: vfxStates[4].id, requiredRole: ['VFX Supervisor', 'Producer', 'Admin'] },
    { id: trnId(), fromStateId: vfxStates[3].id, toStateId: vfxStates[1].id }, // reject back
    { id: trnId(), fromStateId: vfxStates[4].id, toStateId: vfxStates[5].id },
  ];

  // ── Color ──────────────────────────────────────────────
  const colorStates: WorkflowStateDefinition[] = [
    { id: stateId('color', 'not-started'), name: 'not-started', label: 'Not Started',  color: '#6b7280', category: 'initial',  isInitialState: true,  isTerminalState: false },
    { id: stateId('color', 'first-pass'),  name: 'first-pass',  label: 'First Pass',   color: '#f59e0b', category: 'active',   isInitialState: false, isTerminalState: false },
    { id: stateId('color', 'review'),      name: 'review',      label: 'Review',       color: '#8b5cf6', category: 'review',   isInitialState: false, isTerminalState: false },
    { id: stateId('color', 'corrections'), name: 'corrections', label: 'Corrections',  color: '#3b82f6', category: 'active',   isInitialState: false, isTerminalState: false },
    { id: stateId('color', 'approved'),    name: 'approved',    label: 'Approved',     color: '#10b981', category: 'terminal', isInitialState: false, isTerminalState: true  },
  ];
  const colorTransitions: WorkflowTransitionRule[] = [
    { id: trnId(), fromStateId: colorStates[0].id, toStateId: colorStates[1].id },
    { id: trnId(), fromStateId: colorStates[1].id, toStateId: colorStates[2].id },
    { id: trnId(), fromStateId: colorStates[2].id, toStateId: colorStates[4].id, requiresApproval: true },
    { id: trnId(), fromStateId: colorStates[2].id, toStateId: colorStates[3].id }, // corrections needed
    { id: trnId(), fromStateId: colorStates[3].id, toStateId: colorStates[2].id }, // re-submit for review
  ];

  // ── Sound ──────────────────────────────────────────────
  const soundStates: WorkflowStateDefinition[] = [
    { id: stateId('sound', 'not-started'), name: 'not-started', label: 'Not Started',  color: '#6b7280', category: 'initial',  isInitialState: true,  isTerminalState: false },
    { id: stateId('sound', 'edit'),        name: 'edit',        label: 'Edit',         color: '#3b82f6', category: 'active',   isInitialState: false, isTerminalState: false },
    { id: stateId('sound', 'pre-mix'),     name: 'pre-mix',     label: 'Pre-Mix',      color: '#8b5cf6', category: 'active',   isInitialState: false, isTerminalState: false },
    { id: stateId('sound', 'final-mix'),   name: 'final-mix',   label: 'Final Mix',    color: '#f59e0b', category: 'review',   isInitialState: false, isTerminalState: false },
    { id: stateId('sound', 'approved'),    name: 'approved',    label: 'Approved',     color: '#10b981', category: 'terminal', isInitialState: false, isTerminalState: true  },
  ];
  const soundTransitions: WorkflowTransitionRule[] = [
    { id: trnId(), fromStateId: soundStates[0].id, toStateId: soundStates[1].id },
    { id: trnId(), fromStateId: soundStates[1].id, toStateId: soundStates[2].id },
    { id: trnId(), fromStateId: soundStates[2].id, toStateId: soundStates[3].id },
    { id: trnId(), fromStateId: soundStates[2].id, toStateId: soundStates[1].id }, // back to edit
    { id: trnId(), fromStateId: soundStates[3].id, toStateId: soundStates[4].id, requiresApproval: true },
    { id: trnId(), fromStateId: soundStates[3].id, toStateId: soundStates[2].id }, // back to pre-mix
  ];

  return [
    { id: 'wft-generic', workflowType: 'generic', name: 'Generic',  description: 'Default 5-state workflow — backward-compatible with existing deliverables.',                isDefault: true, isCustom: false, states: genericStates, transitions: genericTransitions, createdBy: author, createdAt: now },
    { id: 'wft-editing', workflowType: 'editing', name: 'Editing',  description: 'Full editorial pipeline from assembly through picture lock.',                                isDefault: true, isCustom: false, states: editingStates, transitions: editingTransitions, createdBy: author, createdAt: now },
    { id: 'wft-vfx',     workflowType: 'vfx',     name: 'VFX',      description: 'Visual effects pipeline with internal and supervisor review gates.',                          isDefault: true, isCustom: false, states: vfxStates,     transitions: vfxTransitions,     createdBy: author, createdAt: now },
    { id: 'wft-color',   workflowType: 'color',   name: 'Color',    description: 'Color grading workflow with first pass, review, and corrections loop.',                        isDefault: true, isCustom: false, states: colorStates,   transitions: colorTransitions,   createdBy: author, createdAt: now },
    { id: 'wft-sound',   workflowType: 'sound',   name: 'Sound',    description: 'Sound design / mixing pipeline from edit through final mix.',                                  isDefault: true, isCustom: false, states: soundStates,   transitions: soundTransitions,   createdBy: author, createdAt: now },
  ];
}

const initialWorkflowTemplates: WorkflowTemplate[] = buildDefaultTemplates();

// ─── Event System ───────────────────────────────────────────────────

type StoreEvent =
  | 'projects'
  | 'deliverables'
  | 'approvals'
  | 'notifications'
  | 'preferences'
  | 'activity'
  | 'team'
  | 'schedule'
  | 'assets'
  | 'comments'
  | 'messages'
  | 'fileVersions'
  | 'timelineComments'
  | 'externalStorageLinks'
  | 'userAvailability'
  | 'changeRequests'
  | 'invitations'
  | 'orgTeamMembers'
  | 'customTeams'
  | 'featureFlags'
  | 'timelineData'
  | 'versionControlAssets'
  | 'versions'   // Phase 0: unified version slice
  | 'episodes'   // Phase 1: production hierarchy
  | 'sequences'  // Phase 1: production hierarchy
  | 'shots'      // Phase 1: production hierarchy
  | 'versionDependencies'  // Phase 2: version dependency graph
  | 'workflowTemplates'   // Phase 3: configurable workflow state machine
  | 'workflowLocks'       // Phase 5: workflow/version locking
  | 'shareLinks'          // Phase 7: client review portal & share links
  | 'exportJobs'          // Phase 8: export job tracking
  | 'deliveryPackages'    // Phase 8: delivery pipeline
  | 'eventLog'           // Phase 9: domain event store
  | 'presence';          // Phase 9: real-time presence

type Listener = () => void;

// ─── Initial Mock Data ──────────────────────────────────────────────

const initialApprovals: StoreApproval[] = [
  {
    id: 'apr-1', projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    version: 'Color Grade v4', versionNumber: 4, workflow: 'Color', workflowColor: '#8B5CF6',
    submittedBy: 'Priya Patel', submittedAvatar: 'PP', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 2),
    status: 'pending', priority: 'urgent',
    reviewers: [{ userId: 'user-1', name: 'Sarah Chen', status: 'pending' }, { userId: 'user-admin', name: 'Michael Rodriguez', status: 'pending' }],
    notes: 'Final color pass — please review scene 14 transition',
    source: { type: 'workspace', workflowTab: 'color', commentId: 'tc-3', label: 'Color Grading workspace' }
  },
  {
    id: 'apr-2', projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-2', deliverableName: 'S1E02: Beneath the Surface',
    version: 'Sound Mix v3', versionNumber: 3, workflow: 'Sound Design', workflowColor: '#F59E0B',
    submittedBy: 'Marcus Johnson', submittedAvatar: 'MJ', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 5),
    status: 'pending', priority: 'high',
    reviewers: [{ userId: 'user-10', name: 'Sophie Anderson', status: 'approved' }, { userId: 'user-1', name: 'Sarah Chen', status: 'pending' }],
    source: { type: 'workspace', workflowTab: 'sound-design', label: 'Sound Design workspace' },
  },
  {
    id: 'apr-3', projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    version: 'VFX Composite v2', versionNumber: 2, workflow: 'VFX', workflowColor: '#EF4444',
    submittedBy: 'Jordan Lee', submittedAvatar: 'JL', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 24),
    status: 'approved', priority: 'medium',
    reviewers: [{ userId: 'user-1', name: 'Sarah Chen', status: 'approved' }, { userId: 'user-admin', name: 'Michael Rodriguez', status: 'approved' }],
    source: { type: 'workspace', workflowTab: 'vfx', label: 'VFX workspace' },
  },
  {
    id: 'apr-4', projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-3', deliverableName: 'S1E03: Riptide',
    version: 'Rough Cut v3', versionNumber: 3, workflow: 'Editing', workflowColor: '#3B82F6',
    submittedBy: 'Alex Kim', submittedAvatar: 'AK', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 48),
    status: 'changes-requested', priority: 'high',
    reviewers: [{ userId: 'user-1', name: 'Sarah Chen', status: 'changes-requested' }, { userId: 'user-admin', name: 'Michael Rodriguez', status: 'pending' }],
    notes: 'Pacing issues in act 2, needs restructuring',
    source: { type: 'workspace', workflowTab: 'editing', label: 'Editing workspace' }
  },
  {
    id: 'apr-5', projectId: 'project-2', projectName: 'Night Runner',
    deliverableId: 'del-5', deliverableName: 'Theatrical Cut',
    version: 'Edit v7', versionNumber: 7, workflow: 'Editing', workflowColor: '#3B82F6',
    submittedBy: 'Alex Kim', submittedAvatar: 'AK', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 3),
    status: 'pending', priority: 'high',
    reviewers: [{ userId: 'user-3', name: 'Emma Wilson', status: 'pending' }],
    notes: 'Final edit with approved color and audio',
    source: { type: 'manual', label: 'Submitted manually' }
  },
  {
    id: 'apr-6', projectId: 'project-2', projectName: 'Night Runner',
    deliverableId: 'del-6', deliverableName: 'IMAX Version',
    version: 'Color v2', versionNumber: 2, workflow: 'Color', workflowColor: '#8B5CF6',
    submittedBy: 'Priya Patel', submittedAvatar: 'PP', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
    status: 'approved', priority: 'medium',
    reviewers: [{ userId: 'user-1', name: 'Sarah Chen', status: 'approved' }],
  },
  {
    id: 'apr-7', projectId: 'project-3', projectName: 'Summer Breeze - Visual Album',
    deliverableId: 'del-9', deliverableName: 'Track 01: Golden Hour',
    version: 'Final Grade v3', versionNumber: 3, workflow: 'Color', workflowColor: '#8B5CF6',
    submittedBy: 'Ethan Garcia', submittedAvatar: 'EG', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 6),
    status: 'approved', priority: 'medium',
    reviewers: [{ userId: 'user-1', name: 'Sarah Chen', status: 'approved' }, { userId: 'user-3', name: 'Emma Wilson', status: 'approved' }],
  },
  {
    id: 'apr-8', projectId: 'project-3', projectName: 'Summer Breeze - Visual Album',
    deliverableId: 'del-10', deliverableName: 'Track 02: Coastline',
    version: 'Music Mix v2', versionNumber: 2, workflow: 'Music', workflowColor: '#EC4899',
    submittedBy: 'Isabella Martinez', submittedAvatar: 'IM', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 8),
    status: 'pending', priority: 'medium',
    reviewers: [{ userId: 'user-1', name: 'Sarah Chen', status: 'pending' }],
    source: { type: 'workspace', workflowTab: 'music', label: 'Music workspace' },
  },
  {
    id: 'apr-9', projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-4', deliverableName: 'S1E04: The Abyss',
    version: 'Rough Cut v1', versionNumber: 1, workflow: 'Editing', workflowColor: '#3B82F6',
    submittedBy: 'Chris Taylor', submittedAvatar: 'CT', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 12),
    status: 'rejected', priority: 'low',
    reviewers: [{ userId: 'user-1', name: 'Sarah Chen', status: 'rejected' }],
    notes: 'Missing key scenes from latest shoot — needs re-assembly'
  },
  // ── Chat-originated approval (created via /approval slash command in messaging) ──
  {
    id: 'apr-cmd-vfx-1', projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    version: 'Chat Approval', versionNumber: 1, workflow: 'VFX', workflowColor: '#EF4444',
    submittedBy: 'Taylor Reed', submittedAvatar: 'TR', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 3),
    status: 'pending', priority: 'high',
    reviewers: [{ userId: 'user-1', name: 'Sarah Chen', status: 'pending' }, { userId: 'user-6', name: 'Jordan Lee', status: 'pending' }],
    notes: 'Final composite for helicopter shot — requested via chat',
    source: { type: 'chat', chatId: 'chat-3', messageId: 'msg-team-approval-vfx-1', label: 'VFX Team Chat' }
  },
  // ── Chat-originated approval for "Rooftop chase VFX" (orphan-fix: backs msg-approval-1) ──
  {
    id: 'apr-cmd-vfx-2', projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    version: 'Chat Approval', versionNumber: 1, workflow: 'VFX', workflowColor: '#EF4444',
    submittedBy: 'Jordan Lee', submittedAvatar: 'JL', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 3),
    status: 'pending', priority: 'high',
    reviewers: [{ userId: 'user-1', name: 'Sarah Chen', status: 'pending' }, { userId: 'user-admin', name: 'Michael Rodriguez', status: 'pending' }],
    notes: 'VFX shots 101-125 are complete. Please review and approve for final render.',
    source: { type: 'chat' as const, chatId: 'chat-1', messageId: 'msg-approval-1', label: 'All Teams Chat' }
  },
  // ── Chat-originated approval for "Chase sequence edit v3" (orphan-fix: backs msg-approval-2) ──
  {
    id: 'apr-cmd-edit-1', projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    version: 'Chat Approval', versionNumber: 1, workflow: 'Editing', workflowColor: '#3B82F6',
    submittedBy: 'Alex Kim', submittedAvatar: 'AK', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 5),
    status: 'changes-requested', priority: 'medium',
    reviewers: [
      { userId: 'user-1', name: 'Sarah Chen', status: 'approved', respondedAt: '2026-01-30T12:15:00Z' },
      { userId: 'user-admin', name: 'Michael Rodriguez', status: 'changes-requested', respondedAt: '2026-01-30T13:00:00Z' },
    ],
    notes: 'Trimmed 12 seconds as requested. Please review pacing.',
    source: { type: 'chat' as const, chatId: 'chat-2', messageId: 'msg-approval-2', label: 'Editorial Team Chat' }
  },
  // ── AI-originated approval (created from AI QC Analysis) ──
  {
    id: 'apr-ai-qc-1', projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-2', deliverableName: 'S1E02: Deep Currents',
    version: 'AI QC Scan', versionNumber: 1, workflow: 'QC', workflowColor: '#F97316',
    submittedBy: 'AI Quality Control', submittedAvatar: 'AI', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 2),
    status: 'pending', priority: 'high',
    reviewers: [{ userId: 'user-admin', name: 'Michael Rodriguez', status: 'pending' }, { userId: 'user-8', name: 'Priya Patel', status: 'pending' }, { userId: 'user-9', name: 'Marcus Johnson', status: 'pending' }],
    notes: 'AI QC Analysis — Score: 78/100\n42/48 checks passed\n\n2 error(s)/critical issue(s):\n• Audio clipping detected at -0.1dBFS\n• Black frame detected between scenes',
    source: { type: 'ai' as const, aiFeatureId: 'qc_analysis', workflowTab: 'qc', label: 'AI QC Analysis (78/100)' }
  },
  // ── Phase 5: Multi-level approval chain example ──
  {
    id: 'apr-chain-1', projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    version: 'Fine Cut v5', versionNumber: 5, workflow: 'Editing', workflowColor: '#3B82F6',
    submittedBy: 'Alex Kim', submittedAvatar: 'AK', submittedDate: new Date(Date.now() - 1000 * 60 * 60 * 4),
    status: 'pending', priority: 'urgent',
    source: { type: 'workspace', workflowTab: 'editing', label: 'Editing workspace' },
    reviewers: [
      { userId: 'user-6', name: 'Jordan Lee', status: 'approved' },
      { userId: 'user-1', name: 'Sarah Chen', status: 'pending' },
      { userId: 'user-admin', name: 'Michael Rodriguez', status: 'pending' },
    ],
    notes: 'Multi-level chain: Editor → Producer → Director',
    versionId: 'ver-edit-5',
    versionChecksum: 'sha256-abc123def456',
    checksumValid: true,
    currentLevel: 2,
    approvalChain: [
      {
        level: 1, role: 'editor', label: 'Editor Review',
        reviewers: [{ userId: 'user-6', name: 'Jordan Lee', status: 'approved', respondedAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString() }],
        requiredApprovals: 1, isActive: false,
        completedAt: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
      },
      {
        level: 2, role: 'producer', label: 'Producer Review',
        reviewers: [{ userId: 'user-1', name: 'Sarah Chen', status: 'pending' }],
        requiredApprovals: 1, isActive: true,
      },
      {
        level: 3, role: 'director', label: 'Director Final',
        reviewers: [{ userId: 'user-admin', name: 'Michael Rodriguez', status: 'pending' }],
        requiredApprovals: 1, isActive: false,
      },
    ],
  },
];

// ── Phase 5: Initial Workflow Locks ─────────────────────────────────
const initialWorkflowLocks: WorkflowLock[] = [];

const initialNotifications: AppNotification[] = [
  {
    id: 'notif-1', type: 'mention',
    title: 'You were mentioned in a comment',
    message: '@you needs your feedback on the color grading for Scene 12',
    timestamp: new Date(Date.now() - 1000 * 60 * 15),
    isRead: false, isImportant: true,
    projectId: 'project-2', projectName: 'Night Runner',
    deliverableId: 'del-5', deliverableName: 'Theatrical Cut',
    relatedUser: { name: 'Priya Patel' },
  },
  {
    id: 'notif-2', type: 'approval',
    title: 'Approval request',
    message: 'Color Grade v4 is ready for your approval',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
    isRead: false, isImportant: true,
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    relatedUser: { name: 'Priya Patel' },
  },
  {
    id: 'notif-3', type: 'version',
    title: 'New version uploaded',
    message: 'Sound Mix v3 has been uploaded for S1E02',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4),
    isRead: true, isImportant: false,
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-2', deliverableName: 'S1E02: Beneath the Surface',
    relatedUser: { name: 'Marcus Johnson' },
  },
  {
    id: 'notif-4', type: 'deadline',
    title: 'Deadline approaching',
    message: 'VFX Review deadline for S1E03 is in 2 days',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6),
    isRead: true, isImportant: true,
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-3', deliverableName: 'S1E03: Riptide',
  },
  {
    id: 'notif-5', type: 'comment',
    title: 'New comment',
    message: 'New comment on Golden Hour color grade',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
    isRead: true, isImportant: false,
    projectId: 'project-3', projectName: 'Summer Breeze - Visual Album',
    deliverableId: 'del-9', deliverableName: 'Track 01: Golden Hour',
    relatedUser: { name: 'Ethan Garcia' },
  },
  {
    id: 'notif-6', type: 'approval',
    title: 'Approval decision',
    message: 'VFX Composite v2 has been approved by all reviewers',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3),
    isRead: false, isImportant: true,
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    relatedUser: { name: 'Michael Rodriguez' },
  },
  {
    id: 'notif-7', type: 'task',
    title: 'New task assigned',
    message: 'You have been assigned "IMAX Color Grade" for Night Runner',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5),
    isRead: false, isImportant: false,
    projectId: 'project-2', projectName: 'Night Runner',
    deliverableId: 'del-6', deliverableName: 'IMAX Version',
  },
  {
    id: 'notif-8', type: 'status-change',
    title: 'Workflow status updated',
    message: 'Color Grading moved to "In Review" for IMAX Version',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 7),
    isRead: true, isImportant: false,
    projectId: 'project-2', projectName: 'Night Runner',
    deliverableId: 'del-6', deliverableName: 'IMAX Version',
    relatedUser: { name: 'Priya Patel' },
  },
  {
    id: 'notif-9', type: 'comment',
    title: 'Reply to your comment',
    message: 'Alex Kim replied to your feedback on Rough Cut v3 pacing',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 10),
    isRead: true, isImportant: false,
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-3', deliverableName: 'S1E03: Riptide',
    relatedUser: { name: 'Alex Kim' },
  },
  {
    id: 'notif-10', type: 'version',
    title: 'New version uploaded',
    message: 'Music Mix v2 uploaded for Track 02: Coastline',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8),
    isRead: true, isImportant: false,
    projectId: 'project-3', projectName: 'Summer Breeze - Visual Album',
    deliverableId: 'del-10', deliverableName: 'Track 02: Coastline',
    relatedUser: { name: 'Isabella Martinez' },
  },
  {
    id: 'notif-11', type: 'deadline',
    title: 'Milestone approaching',
    message: 'First Episode Delivery milestone is in 9 days (March 15)',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 12),
    isRead: false, isImportant: true,
    projectId: 'project-1', projectName: 'Dark Waters',
  },
  {
    id: 'notif-12', type: 'system',
    title: 'Weekly digest ready',
    message: 'Your weekly activity summary: 12 versions, 8 approvals, 34 comments across 3 projects',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
    isRead: true, isImportant: false,
  },
  {
    id: 'notif-13', type: 'mention',
    title: 'Tagged in review',
    message: 'Sophie Anderson tagged you in ADR notes for S1E02 at 00:45:22',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
    isRead: true, isImportant: false,
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-2', deliverableName: 'S1E02: Beneath the Surface',
    relatedUser: { name: 'Sophie Anderson' },
  },
  {
    id: 'notif-14', type: 'approval',
    title: 'Changes requested',
    message: 'Sarah Chen requested changes on Rough Cut v3 for S1E03 — pacing in act 2',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48),
    isRead: true, isImportant: true,
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-3', deliverableName: 'S1E03: Riptide',
    relatedUser: { name: 'Sarah Chen' },
  },
];

const initialActivity: ActivityEntry[] = [
  // Dark Waters
  {
    id: 'act-1', type: 'comment',
    title: 'commented on timeline',
    description: 'The color shift at 01:23:15 needs to match the previous scene warmth',
    timestamp: new Date(Date.now() - 1000 * 60 * 12),
    userId: 'user-8', userName: 'Priya Patel',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    metadata: { workflow: 'Color', workflowColor: '#8B5CF6' },
  },
  {
    id: 'act-2', type: 'version-upload',
    title: 'uploaded Sound Mix v3',
    description: 'Sound Mix v3 uploaded for S1E02: Beneath the Surface',
    timestamp: new Date(Date.now() - 1000 * 60 * 35),
    userId: 'user-4', userName: 'Marcus Johnson',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-2', deliverableName: 'S1E02: Beneath the Surface',
    metadata: { workflow: 'Sound Design', workflowColor: '#F59E0B' },
  },
  {
    id: 'act-3', type: 'approval-decision',
    title: 'approved VFX Composite v2',
    description: 'All reviewers approved the VFX composite for S1E01',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
    userId: 'user-6', userName: 'Jordan Lee',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    metadata: { workflow: 'VFX', workflowColor: '#EF4444' },
  },
  {
    id: 'act-4', type: 'version-upload',
    title: 'Color Grade v4 uploaded',
    description: 'Priya Patel uploaded a new color grade version for S1E01',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2.5),
    userId: 'user-8', userName: 'Priya Patel',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    metadata: { workflow: 'Color', workflowColor: '#8B5CF6' },
  },
  {
    id: 'act-5', type: 'version-upload',
    title: 'requested review on Rough Cut v4',
    description: 'Alex Kim submitted Rough Cut v4 for review on S1E03',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3),
    userId: 'user-5', userName: 'Alex Kim',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-3', deliverableName: 'S1E03: Riptide',
    metadata: { workflow: 'Editing', workflowColor: '#3B82F6' },
  },
  {
    id: 'act-6', type: 'comment',
    title: 'added marker at 00:45:22',
    description: 'ADR needed for this section — dialogue unclear',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 5),
    userId: 'user-13', userName: 'Sophie Anderson',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-2', deliverableName: 'S1E02: Beneath the Surface',
    metadata: { workflow: 'ADR', workflowColor: '#6366F1' },
  },
  {
    id: 'act-7', type: 'status-change',
    title: 'Status changed to Final',
    description: 'S1E01: The Descent moved to Final status',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 48),
    userId: 'user-1', userName: 'Sarah Chen',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
  },
  // ── Chat-originated activity (from /task, /approval, /deadline slash commands) ──
  {
    id: 'act-chat-1', type: 'comment',
    title: 'Task created: Review final cut of Act 3 before picture lock',
    description: 'Alex Kim created a task from chat: "Review final cut of Act 3 before picture lock"',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3.5),
    userId: 'user-5', userName: 'Alex Kim',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    metadata: { workflow: 'Editing', workflowColor: '#3B82F6' },
  },
  {
    id: 'act-chat-2', type: 'approval-decision',
    title: 'Approval requested: Final composite for helicopter shot',
    description: 'Taylor Reed requested approval from Sarah Chen, Jordan Lee',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3),
    userId: 'user-7', userName: 'Taylor Reed',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    metadata: { workflow: 'VFX', workflowColor: '#EF4444' },
  },
  {
    id: 'act-chat-3', type: 'status-change',
    title: 'Deadline set: VFX helicopter shot composite',
    description: 'Taylor Reed set a deadline for Feb 7, 2026',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3),
    userId: 'user-7', userName: 'Taylor Reed',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    metadata: { workflow: 'VFX', workflowColor: '#EF4444' },
  },
  // Night Runner
  {
    id: 'act-8', type: 'version-upload',
    title: "uploaded Director's Cut Edit v7",
    description: 'Alex Kim uploaded the final edit for Theatrical Cut',
    timestamp: new Date(Date.now() - 1000 * 60 * 50),
    userId: 'user-5', userName: 'Alex Kim',
    projectId: 'project-2', projectName: 'Night Runner',
    deliverableId: 'del-5', deliverableName: 'Theatrical Cut',
    metadata: { workflow: 'Editing', workflowColor: '#3B82F6' },
  },
  {
    id: 'act-9', type: 'status-change',
    title: 'changed Color Grading status to "In Review"',
    description: 'IMAX Version color grading moved to review',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4),
    userId: 'user-8', userName: 'Priya Patel',
    projectId: 'project-2', projectName: 'Night Runner',
    deliverableId: 'del-6', deliverableName: 'IMAX Version',
    metadata: { workflow: 'Color', workflowColor: '#8B5CF6' },
  },
  {
    id: 'act-10', type: 'comment',
    title: 'commented on Score v2',
    description: 'Love the main theme variation in the chase scene',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6),
    userId: 'user-12', userName: 'Isabella Martinez',
    projectId: 'project-2', projectName: 'Night Runner',
    deliverableId: 'del-5', deliverableName: 'Theatrical Cut',
    metadata: { workflow: 'Music', workflowColor: '#EC4899' },
  },
  // Summer Breeze
  {
    id: 'act-11', type: 'approval-decision',
    title: 'approved Final Grade v3',
    description: 'Sarah Chen approved the final color grade for Golden Hour',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 1),
    userId: 'user-1', userName: 'Sarah Chen',
    projectId: 'project-3', projectName: 'Summer Breeze - Visual Album',
    deliverableId: 'del-9', deliverableName: 'Track 01: Golden Hour',
    metadata: { workflow: 'Color', workflowColor: '#8B5CF6' },
  },
  {
    id: 'act-12', type: 'team-change',
    title: 'added Ethan Garcia to project',
    description: 'Michael Rodriguez added Ethan Garcia as Colorist',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 8),
    userId: 'user-2', userName: 'Michael Rodriguez',
    projectId: 'project-3', projectName: 'Summer Breeze - Visual Album',
  },
  {
    id: 'act-13', type: 'version-upload',
    title: 'uploaded Music Mix v2',
    description: 'Isabella Martinez uploaded Music Mix v2 for Track 02',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 7),
    userId: 'user-12', userName: 'Isabella Martinez',
    projectId: 'project-3', projectName: 'Summer Breeze - Visual Album',
    deliverableId: 'del-10', deliverableName: 'Track 02: Coastline',
    metadata: { workflow: 'Music', workflowColor: '#EC4899' },
  },
  {
    id: 'act-14', type: 'comment',
    title: 'Comment on color grade',
    description: 'Ethan Garcia left feedback on Golden Hour color',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24),
    userId: 'user-12', userName: 'Ethan Garcia',
    projectId: 'project-3', projectName: 'Summer Breeze - Visual Album',
    deliverableId: 'del-9', deliverableName: 'Track 01: Golden Hour',
    metadata: { workflow: 'Color', workflowColor: '#8B5CF6' },
  },
  // Additional activity — Dark Waters
  {
    id: 'act-15', type: 'deliverable-created',
    title: 'created deliverable S1E05: The Current',
    description: 'New episode added to Dark Waters season 1',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 9),
    userId: 'user-5', userName: 'Alex Kim',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-5b', deliverableName: 'S1E05: The Current',
  },
  {
    id: 'act-16', type: 'comment',
    title: 'timecoded note on foley',
    description: 'Footstep foley at 00:22:15 needs to be heavier — character is wearing boots on gravel',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 10),
    userId: 'user-10', userName: 'Sophie Anderson',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-1', deliverableName: 'S1E01: The Descent',
    metadata: { workflow: 'Foley', workflowColor: '#10B981' },
  },
  {
    id: 'act-17', type: 'version-upload',
    title: 'uploaded ADR Session v2',
    description: 'Re-recorded dialogue for underwater scenes — improved clarity',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 14),
    userId: 'user-9', userName: 'Marcus Johnson',
    projectId: 'project-1', projectName: 'Dark Waters',
    deliverableId: 'del-2', deliverableName: 'S1E02: Beneath the Surface',
    metadata: { workflow: 'ADR', workflowColor: '#6366F1' },
  },
  // Additional activity — Night Runner
  {
    id: 'act-18', type: 'approval-decision',
    title: 'approved IMAX Color v2',
    description: 'Sarah Chen approved IMAX color grade — beautiful shadow detail',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
    userId: 'user-1', userName: 'Sarah Chen',
    projectId: 'project-2', projectName: 'Night Runner',
    deliverableId: 'del-6', deliverableName: 'IMAX Version',
    metadata: { workflow: 'Color', workflowColor: '#8B5CF6' },
  },
  {
    id: 'act-19', type: 'comment',
    title: 'VFX shot feedback',
    description: 'Building collapse at 01:12:04 — debris particle count needs 2x increase for IMAX scale',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 18),
    userId: 'user-2', userName: 'Michael Rodriguez',
    projectId: 'project-2', projectName: 'Night Runner',
    deliverableId: 'del-5', deliverableName: 'Theatrical Cut',
    metadata: { workflow: 'VFX', workflowColor: '#EF4444' },
  },
  {
    id: 'act-20', type: 'status-change',
    title: 'Sound Design moved to "Final Mix"',
    description: 'Theatrical Cut sound design complete, proceeding to final mix stage',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 20),
    userId: 'user-3', userName: 'Emma Wilson',
    projectId: 'project-2', projectName: 'Night Runner',
    deliverableId: 'del-5', deliverableName: 'Theatrical Cut',
    metadata: { workflow: 'Sound Design', workflowColor: '#F59E0B' },
  },
  // Additional activity — Summer Breeze
  {
    id: 'act-21', type: 'version-upload',
    title: 'uploaded Edit v3 for Coastline',
    description: 'Sophie Anderson uploaded refined edit with new B-roll cuts',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 16),
    userId: 'user-10', userName: 'Sophie Anderson',
    projectId: 'project-3', projectName: 'Summer Breeze - Visual Album',
    deliverableId: 'del-10', deliverableName: 'Track 02: Coastline',
    metadata: { workflow: 'Editing', workflowColor: '#3B82F6' },
  },
  {
    id: 'act-22', type: 'comment',
    title: 'QC report filed',
    description: 'Chris Taylor filed QC report for Golden Hour — luminance within spec, audio -24 LUFS',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 30),
    userId: 'user-14', userName: 'Chris Taylor',
    projectId: 'project-3', projectName: 'Summer Breeze - Visual Album',
    deliverableId: 'del-9', deliverableName: 'Track 01: Golden Hour',
    metadata: { workflow: 'QC', workflowColor: '#14B8A6' },
  },
];

const defaultPreferences: UserPreferences = {
  theme: 'light',
  compactMode: false,
  showWorkflowColors: true,
  animations: true,
  defaultProjectView: 'grid',
  emailNotifications: {
    newVersions: true,
    reviewRequests: true,
    approvalDecisions: true,
    commentsMentions: true,
    deadlineReminders: true,
    weeklyDigest: false,
  },
  inAppNotifications: {
    pushNotifications: true,
    soundAlerts: false,
    desktopNotifications: true,
    badgeCount: true,
  },
};

const initialTeamMembers: TeamMember[] = [
  // Dark Waters (project-1)
  { id: 'team-1', projectId: 'project-1', name: 'Sarah Chen', email: 'sarah.chen@example.com', role: 'Producer', avatar: 'SC', workflows: ['all'], joinedAt: '2023-01-15', color: '#3B82F6', status: 'active' },
  { id: 'team-2', projectId: 'project-1', name: 'Michael Rodriguez', email: 'michael.r@example.com', role: 'VFX Artist', avatar: 'MR', workflows: ['VFX'], joinedAt: '2023-02-20', color: '#EF4444', status: 'active' },
  { id: 'team-3', projectId: 'project-1', name: 'Priya Patel', email: 'priya.p@example.com', role: 'Colorist', avatar: 'PP', workflows: ['Color'], joinedAt: '2023-01-20', color: '#8B5CF6', status: 'active' },
  { id: 'team-4', projectId: 'project-1', name: 'Marcus Johnson', email: 'marcus.j@example.com', role: 'Sound Designer', avatar: 'MJ', workflows: ['Sound Design'], joinedAt: '2023-02-01', color: '#F59E0B', status: 'active' },
  { id: 'team-5', projectId: 'project-1', name: 'Alex Kim', email: 'alex.k@example.com', role: 'Lead Editor', avatar: 'AK', workflows: ['Editing'], joinedAt: '2023-01-15', color: '#10B981', status: 'active' },
  { id: 'team-6', projectId: 'project-1', name: 'Jordan Lee', email: 'jordan.l@example.com', role: 'Compositor', avatar: 'JL', workflows: ['VFX'], joinedAt: '2023-03-10', color: '#EC4899', status: 'active' },
  // Night Runner (project-2)
  { id: 'team-7', projectId: 'project-2', name: 'Emma Wilson', email: 'emma.w@example.com', role: 'Sound Designer', avatar: 'EW', workflows: ['Sound Design'], joinedAt: '2023-03-10', color: '#F59E0B', status: 'active' },
  { id: 'team-8', projectId: 'project-2', name: 'Alex Kim', email: 'alex.k@example.com', role: 'Lead Editor', avatar: 'AK', workflows: ['Editing'], joinedAt: '2023-02-01', color: '#10B981', status: 'active' },
  { id: 'team-9', projectId: 'project-2', name: 'Priya Patel', email: 'priya.p@example.com', role: 'Colorist', avatar: 'PP', workflows: ['Color'], joinedAt: '2023-02-15', color: '#8B5CF6', status: 'active' },
  { id: 'team-10', projectId: 'project-2', name: 'David Chen', email: 'david.c@example.com', role: 'VFX Supervisor', avatar: 'DC', workflows: ['VFX'], joinedAt: '2023-03-01', color: '#EF4444', status: 'active' },
  // Summer Breeze (project-3)
  { id: 'team-11', projectId: 'project-3', name: 'Ethan Garcia', email: 'ethan.g@example.com', role: 'Colorist', avatar: 'EG', workflows: ['Color'], joinedAt: '2023-04-05', color: '#8B5CF6', status: 'active' },
  { id: 'team-12', projectId: 'project-3', name: 'Isabella Martinez', email: 'isabella.m@example.com', role: 'Musician', avatar: 'IM', workflows: ['Music'], joinedAt: '2023-05-25', color: '#EC4899', status: 'active' },
  { id: 'team-13', projectId: 'project-3', name: 'Sophie Anderson', email: 'sophie.a@example.com', role: 'Editor', avatar: 'SA', workflows: ['Editing'], joinedAt: '2023-04-10', color: '#10B981', status: 'active' },
  { id: 'team-14', projectId: 'project-3', name: 'Chris Taylor', email: 'chris.t@example.com', role: 'QC Specialist', avatar: 'CT', workflows: ['QC'], joinedAt: '2023-05-01', color: '#14B8A6', status: 'active' },
];

const initialScheduleTasks: ScheduleTask[] = [
  // Dark Waters milestones
  { id: 'ms-1', projectId: 'project-1', title: 'First Episode Delivery', description: 'Deliver S1E01 master to network', startDate: '2026-03-15', endDate: '2026-03-15', status: 'not-started', priority: 'critical', progress: 0, isMilestone: true, workflowType: 'Delivery', workflowColor: '#EF4444' },
  { id: 'ms-2', projectId: 'project-1', title: 'Mid-Season Review', description: 'Network review of episodes 1-4', startDate: '2026-04-01', endDate: '2026-04-01', status: 'not-started', priority: 'high', progress: 0, isMilestone: true, workflowColor: '#3B82F6' },
  { id: 'ms-3', projectId: 'project-1', title: 'Season Finale Lock', description: 'Final lock on all episodes', startDate: '2026-05-10', endDate: '2026-05-10', status: 'not-started', priority: 'critical', progress: 0, isMilestone: true, workflowType: 'Delivery', workflowColor: '#EF4444' },
  // Night Runner milestones
  { id: 'ms-4', projectId: 'project-2', title: 'Theatrical Release Lock', description: 'Final lock for theatrical release', startDate: '2026-03-20', endDate: '2026-03-20', status: 'not-started', priority: 'critical', progress: 0, isMilestone: true, workflowType: 'Delivery', workflowColor: '#EF4444' },
  { id: 'ms-5', projectId: 'project-2', title: 'IMAX Delivery', description: 'Deliver IMAX version to distributor', startDate: '2026-04-10', endDate: '2026-04-10', status: 'not-started', priority: 'high', progress: 0, isMilestone: true, workflowColor: '#F59E0B' },
  // Summer Breeze milestones
  { id: 'ms-6', projectId: 'project-3', title: 'Album Visual Premiere', description: 'Visual album streaming premiere', startDate: '2026-03-25', endDate: '2026-03-25', status: 'not-started', priority: 'critical', progress: 0, isMilestone: true, workflowColor: '#EC4899' },
  // ──────��───────────────────────────────────────────────────────────
  // Dependency Graph (finish-to-start unless noted):
  //
  //  ┌─ Dark Waters S1E01 (del-1) ─────────────────────────────────┐
  //  │  task-8 (VFX Cleanup ✓) ──→ task-1 (Color) ──→ task-39 (QC) │
  //  │  task-10 (Foley) ──→ task-11 (Subtitles)                     │
  //  └──────────────────────────────────────────────────────────────┘
  //  ┌─ Dark Waters S1E02 (del-2) ─────────────────────────────────┐
  //  │  task-9 (ADR ✓) ──→ task-2 (Sound Mix)                      │
  //  │  task-19 (VFX Water) ──→ task-18 (Color Pass 1)             │
  //  └──────────────────────────────────────────────────────────────┘
  //  ┌─ Dark Waters S1E03 (del-3) ─────────────────────────────────┐
  //  │  task-3 (Rough Cut) ──→ task-20 (Storm VFX) ──→ task-21     │
  //  └──────────────────────────────────────────────────────────────┘
  //  ┌─ Dark Waters S1E04 (del-4) ─────────────────────────────────┐
  //  │  task-12 (Assembly) ──→ task-22 (UW VFX) ──┬→ task-23 (Snd) │
  //  │                                            └→ task-24 (Clr) │
  //  └───────────────────────────────────────��──────────────────────┘
  //  ┌─ Night Runner Theatrical (del-5) ───────────────────────────┐
  //  │  task-4 (Edit) ──→ task-14 (VFX) ──┬→ task-13 (Sound) ──→ task-40 (DCP)
  //  │                                    └→ task-15 (Music)       │
  //  └──────────────────────────────────────────────────────────────┘
  //  ┌─ Night Runner IMAX (del-6) ─────────────────────────────────┐
  //  │  task-25 (VFX Reframe) ──→ task-5 (Color) ──→ task-26 (Mix) │
  //  └──────────────────────────────────────────────────────────────┘
  //  ┌─ Night Runner Streaming (del-7) ────────────────────────────┐
  //  │  task-29 (Subs) ──→ task-27 (Transcode) ──→ task-28 (QC)    │
  //  └──────────────────────────────────────────────────────────────┘
  //  ┌─ Night Runner Director's Cut (del-8) ───────────────────────┐
  //  │  task-30 (Re-edit) ──→ task-31 (VFX) ──→ task-32 (Cmntry)   │
  //  └──────────────────────────────────────────────────────────────┘
  //  ┌─ Summer Breeze Golden Hour (del-9) ─────────────────────────┐
  //  │  task-6 (Color) ──→ task-16 (QC) ──→ task-17 (Delivery)     │
  //  └──────────────────────────────────────────────────────────────┘
  //  ┌─ Summer Breeze Coastline (del-10) ──────────────────────────┐
  //  │  task-41 (Aerial Edit) ──→ task-7 (Music Mix)               │
  //  └──────────────────────────────────────────────────────────────┘
  //  ┌─ Summer Breeze Neon Lights (del-11) ────────────────────────┐
  //  │  task-34 (Edit ✓) ──→ task-33 (VFX) ──→ task-35 (Color)     │
  //  └──────────────────────────────────────────────────────────────┘
  //  ┌─ Summer Breeze Midnight Drive (del-12) ─────────────────────┐
  //  │  task-36 (Multicam ✓) ──→ task-37 (Music) ──→ task-38 (Clr) │
  //  └──────────────────────────────────────────────────────────────┘
  //
  // Tasks
  { id: 'task-1', projectId: 'project-1', deliverableId: 'del-1', title: 'Final Color Pass', description: 'Complete final color grading for S1E01', startDate: '2026-03-01', endDate: '2026-03-10', status: 'in-progress', priority: 'high', assignedTo: ['team-3'], progress: 75, workflowType: 'Color', workflowColor: '#8B5CF6', isMilestone: false, notes: 'Focus on scene 14 transition', dependencies: [{ taskId: 'task-8', type: 'finish_to_start' }] },
  { id: 'task-2', projectId: 'project-1', deliverableId: 'del-2', title: 'Sound Mix', description: 'Complete sound mix for S1E02', startDate: '2026-03-05', endDate: '2026-03-15', status: 'not-started', priority: 'medium', assignedTo: ['team-4'], progress: 0, workflowType: 'Sound Design', workflowColor: '#F59E0B', isMilestone: false, dependencies: [{ taskId: 'task-9', type: 'finish_to_start' }] },
  { id: 'task-3', projectId: 'project-1', deliverableId: 'del-3', title: 'Rough Cut Review', description: 'Review rough cut for S1E03', startDate: '2026-03-10', endDate: '2026-03-18', status: 'not-started', priority: 'high', assignedTo: ['team-5'], progress: 0, workflowType: 'Editing', workflowColor: '#3B82F6', isMilestone: false },
  { id: 'task-4', projectId: 'project-2', deliverableId: 'del-5', title: 'Final Edit', description: 'Complete final edit for Theatrical Cut', startDate: '2026-03-01', endDate: '2026-03-12', status: 'in-progress', priority: 'high', assignedTo: ['team-8'], progress: 50, workflowType: 'Editing', workflowColor: '#3B82F6', isMilestone: false },
  { id: 'task-5', projectId: 'project-2', deliverableId: 'del-6', title: 'IMAX Color Grade', description: 'Complete color grading for IMAX Version', startDate: '2026-03-08', endDate: '2026-03-20', status: 'not-started', priority: 'medium', assignedTo: ['team-9'], progress: 0, workflowType: 'Color', workflowColor: '#8B5CF6', isMilestone: false, dependencies: [{ taskId: 'task-25', type: 'finish_to_start' }] },
  { id: 'task-6', projectId: 'project-3', deliverableId: 'del-9', title: 'Final Color Pass', description: 'Final color grading for Golden Hour', startDate: '2026-03-01', endDate: '2026-03-08', status: 'in-progress', priority: 'high', assignedTo: ['team-11'], progress: 80, workflowType: 'Color', workflowColor: '#8B5CF6', isMilestone: false },
  { id: 'task-7', projectId: 'project-3', deliverableId: 'del-10', title: 'Music Mix', description: 'Complete music mix for Coastline', startDate: '2026-03-10', endDate: '2026-03-20', status: 'not-started', priority: 'medium', assignedTo: ['team-12'], progress: 0, workflowType: 'Music', workflowColor: '#EC4899', isMilestone: false, dependencies: [{ taskId: 'task-41', type: 'finish_to_start' }] },
  // Additional tasks — Dark Waters
  { id: 'task-8', projectId: 'project-1', deliverableId: 'del-1', title: 'VFX Composite Cleanup', description: 'Clean up VFX composites for approved shots in S1E01', startDate: '2026-03-02', endDate: '2026-03-08', status: 'completed', priority: 'high', assignedTo: ['team-6'], progress: 100, workflowType: 'VFX', workflowColor: '#EF4444', isMilestone: false },
  { id: 'task-9', projectId: 'project-1', deliverableId: 'del-2', title: 'ADR Session Recording', description: 'Record ADR for underwater scenes — studio B booked', startDate: '2026-03-03', endDate: '2026-03-05', status: 'completed', priority: 'medium', assignedTo: ['team-4'], progress: 100, workflowType: 'ADR', workflowColor: '#6366F1', isMilestone: false },
  { id: 'task-10', projectId: 'project-1', deliverableId: 'del-1', title: 'Foley Recording', description: 'Foley pass for S1E01 — footsteps, water, environmental', startDate: '2026-03-06', endDate: '2026-03-12', status: 'in-progress', priority: 'medium', assignedTo: ['team-4'], progress: 40, workflowType: 'Foley', workflowColor: '#10B981', isMilestone: false, notes: 'Focus on gravel and underwater ambience' },
  { id: 'task-11', projectId: 'project-1', deliverableId: 'del-1', title: 'Subtitle Generation', description: 'Generate and sync subtitles for S1E01', startDate: '2026-03-12', endDate: '2026-03-14', status: 'not-started', priority: 'low', assignedTo: ['team-5'], progress: 0, workflowType: 'Subtitles', workflowColor: '#64748B', isMilestone: false, dependencies: [{ taskId: 'task-10', type: 'finish_to_start' }] },
  { id: 'task-12', projectId: 'project-1', deliverableId: 'del-4', title: 'Assembly Edit', description: 'Initial assembly edit for S1E04: The Abyss', startDate: '2026-03-08', endDate: '2026-03-18', status: 'in-progress', priority: 'high', assignedTo: ['team-5'], progress: 30, workflowType: 'Editing', workflowColor: '#3B82F6', isMilestone: false },
  // Additional tasks ��� Night Runner
  { id: 'task-13', projectId: 'project-2', deliverableId: 'del-5', title: 'Final Sound Mix', description: 'Dolby Atmos mix for Theatrical Cut', startDate: '2026-03-10', endDate: '2026-03-18', status: 'not-started', priority: 'high', assignedTo: ['team-7'], progress: 0, workflowType: 'Sound Design', workflowColor: '#F59E0B', isMilestone: false, dependencies: [{ taskId: 'task-14', type: 'finish_to_start' }] },
  { id: 'task-14', projectId: 'project-2', deliverableId: 'del-5', title: 'VFX Final Delivery', description: 'Deliver remaining 34 VFX shots for Theatrical Cut', startDate: '2026-03-05', endDate: '2026-03-15', status: 'in-progress', priority: 'critical', assignedTo: ['team-10'], progress: 65, workflowType: 'VFX', workflowColor: '#EF4444', isMilestone: false, notes: 'Building collapse sequence is critical path', dependencies: [{ taskId: 'task-4', type: 'finish_to_start' }] },
  { id: 'task-15', projectId: 'project-2', deliverableId: 'del-5', title: 'Music Score Integration', description: 'Integrate final orchestral score with edit', startDate: '2026-03-12', endDate: '2026-03-16', status: 'not-started', priority: 'medium', assignedTo: ['team-7'], progress: 0, workflowType: 'Music', workflowColor: '#EC4899', isMilestone: false, dependencies: [{ taskId: 'task-14', type: 'finish_to_start' }] },
  // Additional tasks — Summer Breeze
  { id: 'task-16', projectId: 'project-3', deliverableId: 'del-9', title: 'QC Technical Check', description: 'Full QC pass for Golden Hour — luminance, audio levels, frame rate', startDate: '2026-03-08', endDate: '2026-03-10', status: 'in-progress', priority: 'medium', assignedTo: ['team-14'], progress: 60, workflowType: 'QC', workflowColor: '#14B8A6', isMilestone: false, dependencies: [{ taskId: 'task-6', type: 'finish_to_start' }] },
  { id: 'task-17', projectId: 'project-3', deliverableId: 'del-9', title: 'Delivery Package', description: 'Build final delivery package for Golden Hour — ProRes 4444 + H.264', startDate: '2026-03-11', endDate: '2026-03-13', status: 'not-started', priority: 'high', assignedTo: ['team-13'], progress: 0, workflowType: 'Delivery', workflowColor: '#EF4444', isMilestone: false, dependencies: [{ taskId: 'task-16', type: 'finish_to_start' }] },

  // ── More tasks — S1E02: Beneath the Surface (del-2) ───────────────
  { id: 'task-18', projectId: 'project-1', deliverableId: 'del-2', title: 'Color Pass 1', description: 'First color grading pass for S1E02 — match day-for-night with E01', startDate: '2026-03-06', endDate: '2026-03-12', status: 'in-progress', priority: 'high', assignedTo: ['team-3'], progress: 55, workflowType: 'Color', workflowColor: '#8B5CF6', isMilestone: false, notes: 'Day-for-night shots in act 3 need moonlight key match', dependencies: [{ taskId: 'task-19', type: 'finish_to_start' }] },
  { id: 'task-19', projectId: 'project-1', deliverableId: 'del-2', title: 'VFX Water Simulation', description: 'CG water simulation for cave flood sequence — 8 shots', startDate: '2026-03-04', endDate: '2026-03-14', status: 'in-progress', priority: 'critical', assignedTo: ['team-6'], progress: 35, workflowType: 'VFX', workflowColor: '#EF4444', isMilestone: false, notes: 'Render farm allocation confirmed — 72hr renders per shot' },

  // ── More tasks — S1E03: Riptide (del-3) ───────────────────────────
  { id: 'task-20', projectId: 'project-1', deliverableId: 'del-3', title: 'Storm VFX Extensions', description: 'Create storm sequence CG extensions — harbor crane collapse + wave walls', startDate: '2026-03-12', endDate: '2026-03-25', status: 'not-started', priority: 'high', assignedTo: ['team-6'], progress: 0, workflowType: 'VFX', workflowColor: '#EF4444', isMilestone: false, dependencies: [{ taskId: 'task-3', type: 'finish_to_start' }] },
  { id: 'task-21', projectId: 'project-1', deliverableId: 'del-3', title: 'Sound Design — Storm', description: 'Design storm soundscape — wind layers, thunder, structural stress', startDate: '2026-03-18', endDate: '2026-03-28', status: 'not-started', priority: 'medium', assignedTo: ['team-4'], progress: 0, workflowType: 'Sound Design', workflowColor: '#F59E0B', isMilestone: false, dependencies: [{ taskId: 'task-20', type: 'finish_to_start' }] },

  // ── More tasks — S1E04: The Abyss (del-4) ─────────────────────────
  { id: 'task-22', projectId: 'project-1', deliverableId: 'del-4', title: 'Underwater VFX Composites', description: 'CG ocean floor + bioluminescence composites — 12 shots', startDate: '2026-03-15', endDate: '2026-04-02', status: 'not-started', priority: 'critical', assignedTo: ['team-6'], progress: 0, workflowType: 'VFX', workflowColor: '#EF4444', isMilestone: false, notes: 'Depends on B-cam media ingest completion', dependencies: [{ taskId: 'task-12', type: 'finish_to_start' }] },
  { id: 'task-23', projectId: 'project-1', deliverableId: 'del-4', title: 'Underwater Sound Design', description: 'Hydrophone recordings + processed ambience for deep-sea sequences', startDate: '2026-03-20', endDate: '2026-04-05', status: 'not-started', priority: 'high', assignedTo: ['team-4'], progress: 0, workflowType: 'Sound Design', workflowColor: '#F59E0B', isMilestone: false, dependencies: [{ taskId: 'task-22', type: 'finish_to_start' }] },
  { id: 'task-24', projectId: 'project-1', deliverableId: 'del-4', title: 'Color Prep — Look Dev', description: 'Develop underwater color palette — teal/cyan with pressure depth grades', startDate: '2026-03-22', endDate: '2026-04-08', status: 'not-started', priority: 'medium', assignedTo: ['team-3'], progress: 0, workflowType: 'Color', workflowColor: '#8B5CF6', isMilestone: false, dependencies: [{ taskId: 'task-22', type: 'finish_to_start' }] },

  // ── Night Runner — IMAX Version (del-6) ───────────────────────────
  { id: 'task-25', projectId: 'project-2', deliverableId: 'del-6', title: 'IMAX VFX Reframe', description: 'Reframe all 134 VFX shots for 1.90:1 IMAX aspect ratio', startDate: '2026-03-10', endDate: '2026-03-22', status: 'in-progress', priority: 'high', assignedTo: ['team-10'], progress: 70, workflowType: 'VFX', workflowColor: '#EF4444', isMilestone: false, notes: 'Matte painting extensions needed for wider frame' },
  { id: 'task-26', projectId: 'project-2', deliverableId: 'del-6', title: 'IMAX Atmos Spatial Mix', description: 'Remix Dolby Atmos for IMAX speaker array — 12.1 channel layout', startDate: '2026-03-18', endDate: '2026-03-28', status: 'not-started', priority: 'high', assignedTo: ['team-7'], progress: 0, workflowType: 'Sound Design', workflowColor: '#F59E0B', isMilestone: false, dependencies: [{ taskId: 'task-5', type: 'finish_to_start' }] },

  // ── Night Runner — Streaming Version (del-7) ──────────────────────
  { id: 'task-27', projectId: 'project-2', deliverableId: 'del-7', title: 'Streaming Transcode', description: 'Encode H.264/HEVC adaptive bitrate ladder — 4K/1080p/720p', startDate: '2026-03-22', endDate: '2026-03-26', status: 'not-started', priority: 'medium', assignedTo: ['team-8'], progress: 0, workflowType: 'Delivery', workflowColor: '#6366F1', isMilestone: false, dependencies: [{ taskId: 'task-29', type: 'finish_to_start' }] },
  { id: 'task-28', projectId: 'project-2', deliverableId: 'del-7', title: 'Streaming QC', description: 'Full QC on streaming master — audio sync, bitrate conformance, HDR metadata', startDate: '2026-03-26', endDate: '2026-03-28', status: 'not-started', priority: 'high', assignedTo: ['team-14'], progress: 0, workflowType: 'QC', workflowColor: '#14B8A6', isMilestone: false, dependencies: [{ taskId: 'task-27', type: 'finish_to_start' }] },
  { id: 'task-29', projectId: 'project-2', deliverableId: 'del-7', title: 'Subtitle & CC Authoring', description: 'Author English SDH + Spanish/French/German subtitle tracks', startDate: '2026-03-20', endDate: '2026-03-25', status: 'not-started', priority: 'medium', assignedTo: ['team-5'], progress: 0, workflowType: 'Subtitles', workflowColor: '#64748B', isMilestone: false },

  // ── Night Runner — Director's Cut (del-8) ─────────────────────────
  { id: 'task-30', projectId: 'project-2', deliverableId: 'del-8', title: 'Director\'s Cut Re-edit', description: 'Restore 22 min of deleted scenes + restructured act 2', startDate: '2026-03-25', endDate: '2026-04-08', status: 'not-started', priority: 'high', assignedTo: ['team-8'], progress: 0, workflowType: 'Editing', workflowColor: '#3B82F6', isMilestone: false },
  { id: 'task-31', projectId: 'project-2', deliverableId: 'del-8', title: 'DC Extended VFX', description: 'VFX completion for 8 restored shots — partially finished from production', startDate: '2026-04-05', endDate: '2026-04-15', status: 'not-started', priority: 'medium', assignedTo: ['team-10'], progress: 0, workflowType: 'VFX', workflowColor: '#EF4444', isMilestone: false, dependencies: [{ taskId: 'task-30', type: 'finish_to_start' }] },
  { id: 'task-32', projectId: 'project-2', deliverableId: 'del-8', title: 'Commentary Mix', description: 'Record and mix director/DP commentary audio track', startDate: '2026-04-10', endDate: '2026-04-14', status: 'not-started', priority: 'low', assignedTo: ['team-7'], progress: 0, workflowType: 'Sound Design', workflowColor: '#F59E0B', isMilestone: false, dependencies: [{ taskId: 'task-31', type: 'finish_to_start' }] },

  // ── Summer Breeze — Track 03: Neon Lights (del-11) ────────────────
  { id: 'task-33', projectId: 'project-3', deliverableId: 'del-11', title: 'VFX Neon Layers', description: 'Composite animated neon sign reflections + lens flare overlays', startDate: '2026-03-08', endDate: '2026-03-16', status: 'in-progress', priority: 'high', assignedTo: ['team-11'], progress: 45, workflowType: 'VFX', workflowColor: '#EF4444', isMilestone: false, dependencies: [{ taskId: 'task-34', type: 'finish_to_start' }] },
  { id: 'task-34', projectId: 'project-3', deliverableId: 'del-11', title: 'Neon Lights Edit v2', description: 'Performance edit with new B-roll from night shoot', startDate: '2026-03-04', endDate: '2026-03-10', status: 'completed', priority: 'high', assignedTo: ['team-13'], progress: 100, workflowType: 'Editing', workflowColor: '#3B82F6', isMilestone: false },
  { id: 'task-35', projectId: 'project-3', deliverableId: 'del-11', title: 'Neon Color Grade', description: 'Color grade with neon practical/VFX balance — custom LUT needed', startDate: '2026-03-10', endDate: '2026-03-18', status: 'in-progress', priority: 'medium', assignedTo: ['team-11'], progress: 30, workflowType: 'Color', workflowColor: '#8B5CF6', isMilestone: false, dependencies: [{ taskId: 'task-33', type: 'finish_to_start' }] },

  // ── Summer Breeze — Track 04: Midnight Drive (del-12) ─────────────
  { id: 'task-36', projectId: 'project-3', deliverableId: 'del-12', title: 'Multicam Performance Edit', description: '4-camera sync + selects edit for performance segments', startDate: '2026-03-02', endDate: '2026-03-08', status: 'completed', priority: 'high', assignedTo: ['team-13'], progress: 100, workflowType: 'Editing', workflowColor: '#3B82F6', isMilestone: false },
  { id: 'task-37', projectId: 'project-3', deliverableId: 'del-12', title: 'Midnight Drive Music Mix', description: 'Final music mix with live strings + electronic layers', startDate: '2026-03-08', endDate: '2026-03-14', status: 'in-progress', priority: 'high', assignedTo: ['team-12'], progress: 60, workflowType: 'Music', workflowColor: '#EC4899', isMilestone: false, dependencies: [{ taskId: 'task-36', type: 'finish_to_start' }] },
  { id: 'task-38', projectId: 'project-3', deliverableId: 'del-12', title: 'Midnight Drive Color', description: 'Neon-lit car interior + city lights color grade', startDate: '2026-03-12', endDate: '2026-03-20', status: 'not-started', priority: 'medium', assignedTo: ['team-11'], progress: 0, workflowType: 'Color', workflowColor: '#8B5CF6', isMilestone: false, dependencies: [{ taskId: 'task-37', type: 'finish_to_start' }] },

  // ── Blocked / Overdue tasks for realism ────────────────────────────
  { id: 'task-39', projectId: 'project-1', deliverableId: 'del-1', title: 'QC Final Pass', description: 'Full QC on locked master — BLOCKED waiting on final color sign-off', startDate: '2026-02-28', endDate: '2026-03-05', status: 'blocked', priority: 'critical', assignedTo: ['team-5'], progress: 10, workflowType: 'QC', workflowColor: '#14B8A6', isMilestone: false, notes: 'Blocked: waiting on director approval of final color pass', dependencies: [{ taskId: 'task-1', type: 'finish_to_start' }], blockedBy: ['task-1'] },
  { id: 'task-40', projectId: 'project-2', deliverableId: 'del-5', title: 'DCP Mastering', description: 'Create DCP for theatrical projection — OVERDUE', startDate: '2026-02-25', endDate: '2026-03-02', status: 'in-progress', priority: 'critical', assignedTo: ['team-8'], progress: 80, workflowType: 'Delivery', workflowColor: '#6366F1', isMilestone: false, notes: 'Delayed 4 days — waiting on final VFX shots for reel 3', dependencies: [{ taskId: 'task-13', type: 'finish_to_start' }] },
  { id: 'task-41', projectId: 'project-3', deliverableId: 'del-10', title: 'Coastline Edit — Aerial Reshoot', description: 'Integrate new aerial drone footage — OVERDUE due to weather delays', startDate: '2026-02-20', endDate: '2026-02-28', status: 'in-progress', priority: 'high', assignedTo: ['team-13'], progress: 90, workflowType: 'Editing', workflowColor: '#3B82F6', isMilestone: false, notes: 'Final drone shots arrived Mar 4 — cut almost complete' },

  // ── Chat-originated tasks (created via /task and /deadline slash commands in messaging) ──
  { id: 'task-cmd-editorial-1', projectId: 'project-1', deliverableId: 'del-1', title: 'Review final cut of Act 3 before picture lock', description: 'Created from chat message by Alex Kim', startDate: '2026-03-06', endDate: '2026-03-14', status: 'in-progress', priority: 'high', assignedTo: ['user-1'], progress: 25, workflowType: 'editing', workflowColor: '#3B82F6', isMilestone: false, notes: 'Need EP sign-off on the revised ending sequence before we lock', sourceType: 'chat', sourceMetadata: { chatId: 'chat-2', createdBy: 'Alex Kim', command: '/task' } },
  { id: 'task-cmd-vfx-deadline-1', projectId: 'project-1', deliverableId: 'del-1', title: 'VFX helicopter shot composite', description: 'Deadline set by Taylor Reed from chat', startDate: '2026-03-08', endDate: '2026-03-15', status: 'not-started', priority: 'high', assignedTo: ['user-6', 'user-1'], progress: 0, workflowType: 'vfx', workflowColor: '#EF4444', isMilestone: false, notes: 'Final CG composite needed for helicopter panoramic shot 89', sourceType: 'chat', sourceMetadata: { chatId: 'chat-3', createdBy: 'Taylor Reed', command: '/deadline' } },
  { id: 'task-cmd-color-review-1', projectId: 'project-1', deliverableId: 'del-1', title: 'Color grading review for sunset sequence', description: 'Requested via chat by Priya Patel', startDate: '2026-03-07', endDate: '2026-03-12', status: 'in-progress', priority: 'medium', assignedTo: ['user-8', 'user-1'], progress: 40, workflowType: 'color', workflowColor: '#8B5CF6', isMilestone: false, notes: 'Sunset grade warm amber → deep magenta transition check', sourceType: 'chat', sourceMetadata: { chatId: 'chat-team-color', createdBy: 'Priya Patel', command: '/task' } },
];

const initialAssetFolders: StoreAssetFolder[] = [
  // ── Dark Waters (project-1) ──────────────────────────────
  // Project-level shared folders
  { id: 'folder-shared-1', projectId: 'project-1', name: 'Shared Reference Materials', parentId: null, deliverableId: 'project-level', path: '/Dark Waters/Shared/Reference', createdBy: 'user-1', createdAt: '2025-09-15', updatedAt: '2026-02-28', assetCount: 24, folderCount: 3, totalSize: 850000000, category: 'document' },
  { id: 'folder-shared-2', projectId: 'project-1', name: 'Production Stills', parentId: null, deliverableId: 'project-level', path: '/Dark Waters/Shared/Stills', createdBy: 'user-5', createdAt: '2025-10-01', updatedAt: '2026-02-20', assetCount: 186, folderCount: 0, totalSize: 2400000000, category: 'image' },
  { id: 'folder-shared-3', projectId: 'project-1', name: 'Music Library', parentId: null, deliverableId: 'project-level', path: '/Dark Waters/Shared/Music', createdBy: 'user-4', createdAt: '2025-10-10', updatedAt: '2026-03-01', assetCount: 42, folderCount: 2, totalSize: 6800000000, category: 'audio' },
  // S1E01 deliverable folders
  { id: 'folder-1', projectId: 'project-1', name: 'S1E01 Dailies', parentId: null, deliverableId: 'del-1', path: '/Dark Waters/S1E01/Dailies', createdBy: 'user-5', createdAt: '2025-10-15', updatedAt: '2026-01-18', assetCount: 47, folderCount: 5, totalSize: 128000000000, category: 'video' },
  { id: 'folder-1a', projectId: 'project-1', name: 'S1E01 VFX Plates', parentId: 'folder-1', deliverableId: 'del-1', path: '/Dark Waters/S1E01/Dailies/VFX Plates', createdBy: 'user-2', createdAt: '2025-11-01', updatedAt: '2026-02-15', assetCount: 34, folderCount: 0, totalSize: 45000000000, category: 'video' },
  { id: 'folder-1b', projectId: 'project-1', name: 'S1E01 Sound Design', parentId: null, deliverableId: 'del-1', path: '/Dark Waters/S1E01/Sound', createdBy: 'user-4', createdAt: '2025-11-20', updatedAt: '2026-02-28', assetCount: 62, folderCount: 3, totalSize: 18000000000, category: 'audio' },
  { id: 'folder-1c', projectId: 'project-1', name: 'S1E01 Color LUTs', parentId: null, deliverableId: 'del-1', path: '/Dark Waters/S1E01/Color', createdBy: 'user-3', createdAt: '2025-12-01', updatedAt: '2026-03-02', assetCount: 16, folderCount: 0, totalSize: 52000000, category: 'document' },
  // S1E02 deliverable folders
  { id: 'folder-2', projectId: 'project-1', name: 'S1E02 Dailies', parentId: null, deliverableId: 'del-2', path: '/Dark Waters/S1E02/Dailies', createdBy: 'user-5', createdAt: '2025-10-22', updatedAt: '2026-02-10', assetCount: 38, folderCount: 3, totalSize: 96000000000, category: 'video' },
  { id: 'folder-2a', projectId: 'project-1', name: 'S1E02 ADR Recordings', parentId: null, deliverableId: 'del-2', path: '/Dark Waters/S1E02/ADR', createdBy: 'user-4', createdAt: '2026-01-15', updatedAt: '2026-03-05', assetCount: 22, folderCount: 0, totalSize: 8500000000, category: 'audio' },
  // S1E03 deliverable folders
  { id: 'folder-3', projectId: 'project-1', name: 'S1E03 Dailies', parentId: null, deliverableId: 'del-3', path: '/Dark Waters/S1E03/Dailies', createdBy: 'user-5', createdAt: '2025-11-01', updatedAt: '2026-02-20', assetCount: 42, folderCount: 2, totalSize: 104000000000, category: 'video' },
  // S1E04 deliverable folders
  { id: 'folder-4a', projectId: 'project-1', name: 'S1E04 Dailies', parentId: null, deliverableId: 'del-4', path: '/Dark Waters/S1E04/Dailies', createdBy: 'user-5', createdAt: '2025-12-01', updatedAt: '2026-03-03', assetCount: 28, folderCount: 1, totalSize: 72000000000, category: 'video' },

  // ── Night Runner (project-2) ──────────────────────────────
  // Project-level shared
  { id: 'folder-nr-shared-1', projectId: 'project-2', name: 'VFX Reference Library', parentId: null, deliverableId: 'project-level', path: '/Night Runner/Shared/VFX Ref', createdBy: 'user-10', createdAt: '2025-08-15', updatedAt: '2026-02-25', assetCount: 156, folderCount: 8, totalSize: 12000000000, category: 'image' },
  { id: 'folder-nr-shared-2', projectId: 'project-2', name: 'Orchestral Score Stems', parentId: null, deliverableId: 'project-level', path: '/Night Runner/Shared/Score', createdBy: 'user-7', createdAt: '2025-11-01', updatedAt: '2026-03-01', assetCount: 88, folderCount: 4, totalSize: 24000000000, category: 'audio' },
  // Theatrical Cut folders
  { id: 'folder-4', projectId: 'project-2', name: 'Theatrical Cut Timeline', parentId: null, deliverableId: 'del-5', path: '/Night Runner/Theatrical/Timeline', createdBy: 'user-8', createdAt: '2025-09-01', updatedAt: '2026-03-04', assetCount: 18, folderCount: 3, totalSize: 84000000000, category: 'video' },
  { id: 'folder-4b', projectId: 'project-2', name: 'Theatrical VFX Shots', parentId: null, deliverableId: 'del-5', path: '/Night Runner/Theatrical/VFX', createdBy: 'user-10', createdAt: '2025-10-15', updatedAt: '2026-03-05', assetCount: 134, folderCount: 6, totalSize: 196000000000, category: 'video' },
  { id: 'folder-4c', projectId: 'project-2', name: 'Theatrical Atmos Mix', parentId: null, deliverableId: 'del-5', path: '/Night Runner/Theatrical/Audio', createdBy: 'user-7', createdAt: '2026-01-10', updatedAt: '2026-03-02', assetCount: 32, folderCount: 2, totalSize: 38000000000, category: 'audio' },
  // IMAX Version folders
  { id: 'folder-5', projectId: 'project-2', name: 'IMAX Reframed Sequences', parentId: null, deliverableId: 'del-6', path: '/Night Runner/IMAX/Sequences', createdBy: 'user-8', createdAt: '2025-11-15', updatedAt: '2026-02-28', assetCount: 16, folderCount: 2, totalSize: 52000000000, category: 'video' },
  { id: 'folder-5a', projectId: 'project-2', name: 'IMAX Color Grades', parentId: null, deliverableId: 'del-6', path: '/Night Runner/IMAX/Color', createdBy: 'user-9', createdAt: '2025-12-01', updatedAt: '2026-03-01', assetCount: 8, folderCount: 0, totalSize: 28000000000, category: 'video' },
  // Streaming & Director's Cut
  { id: 'folder-nr-stream', projectId: 'project-2', name: 'Streaming Transcode Outputs', parentId: null, deliverableId: 'del-7', path: '/Night Runner/Streaming/Output', createdBy: 'user-8', createdAt: '2026-02-01', updatedAt: '2026-03-03', assetCount: 6, folderCount: 0, totalSize: 14000000000, category: 'video' },
  { id: 'folder-nr-dc', projectId: 'project-2', name: "Director's Cut Selects", parentId: null, deliverableId: 'del-8', path: '/Night Runner/Directors/Selects', createdBy: 'user-5', createdAt: '2026-01-20', updatedAt: '2026-03-03', assetCount: 12, folderCount: 1, totalSize: 34000000000, category: 'video' },

  // ── Summer Breeze (project-3) ────────────────────────���───
  // Project-level shared
  { id: 'folder-sb-shared-1', projectId: 'project-3', name: 'Brand Kit & Graphics', parentId: null, deliverableId: 'project-level', path: '/Summer Breeze/Shared/Brand', createdBy: 'user-13', createdAt: '2025-07-01', updatedAt: '2026-02-15', assetCount: 64, folderCount: 3, totalSize: 3200000000, category: 'image' },
  { id: 'folder-sb-shared-2', projectId: 'project-3', name: 'Master Audio Stems', parentId: null, deliverableId: 'project-level', path: '/Summer Breeze/Shared/Audio', createdBy: 'user-12', createdAt: '2025-08-01', updatedAt: '2026-03-02', assetCount: 96, folderCount: 4, totalSize: 42000000000, category: 'audio' },
  { id: 'folder-sb-shared-3', projectId: 'project-3', name: 'Delivery Specs & Contracts', parentId: null, deliverableId: 'project-level', path: '/Summer Breeze/Shared/Docs', createdBy: 'user-1', createdAt: '2025-07-15', updatedAt: '2026-02-20', assetCount: 18, folderCount: 0, totalSize: 120000000, category: 'document' },
  // Track 01 folders
  { id: 'folder-6', projectId: 'project-3', name: 'Golden Hour Multicam', parentId: null, deliverableId: 'del-9', path: '/Summer Breeze/Track01/Multicam', createdBy: 'user-13', createdAt: '2025-09-01', updatedAt: '2026-02-25', assetCount: 28, folderCount: 4, totalSize: 68000000000, category: 'video' },
  { id: 'folder-6a', projectId: 'project-3', name: 'Golden Hour Music Mix', parentId: null, deliverableId: 'del-9', path: '/Summer Breeze/Track01/Music', createdBy: 'user-12', createdAt: '2025-10-01', updatedAt: '2026-02-28', assetCount: 14, folderCount: 0, totalSize: 8200000000, category: 'audio' },
  // Track 02 folders
  { id: 'folder-7', projectId: 'project-3', name: 'Coastline Shoot Footage', parentId: null, deliverableId: 'del-10', path: '/Summer Breeze/Track02/Footage', createdBy: 'user-13', createdAt: '2025-09-15', updatedAt: '2026-02-26', assetCount: 22, folderCount: 2, totalSize: 54000000000, category: 'video' },
  { id: 'folder-7a', projectId: 'project-3', name: 'Coastline BTS Photos', parentId: null, deliverableId: 'del-10', path: '/Summer Breeze/Track02/BTS', createdBy: 'user-14', createdAt: '2025-10-01', updatedAt: '2026-01-30', assetCount: 74, folderCount: 0, totalSize: 1800000000, category: 'image' },
  // Track 03 & 04
  { id: 'folder-sb-t3', projectId: 'project-3', name: 'Neon Lights VFX Source', parentId: null, deliverableId: 'del-11', path: '/Summer Breeze/Track03/VFX', createdBy: 'user-11', createdAt: '2025-11-01', updatedAt: '2026-03-02', assetCount: 36, folderCount: 2, totalSize: 82000000000, category: 'video' },
  { id: 'folder-sb-t4', projectId: 'project-3', name: 'Midnight Drive Performance', parentId: null, deliverableId: 'del-12', path: '/Summer Breeze/Track04/Performance', createdBy: 'user-13', createdAt: '2025-12-01', updatedAt: '2026-03-03', assetCount: 18, folderCount: 1, totalSize: 46000000000, category: 'video' },
];

const initialAssetTags: StoreAssetTag[] = [
  // Dark Waters — post-production workflow tags
  { id: 'tag-1', projectId: 'project-1', name: 'Final Grade', color: '#8B5CF6', createdBy: 'user-3', createdAt: '2025-10-01' },
  { id: 'tag-2', projectId: 'project-1', name: 'VFX Plates', color: '#EF4444', createdBy: 'user-2', createdAt: '2025-10-01' },
  { id: 'tag-3', projectId: 'project-1', name: 'Dailies', color: '#3B82F6', createdBy: 'user-5', createdAt: '2025-10-01' },
  { id: 'tag-4', projectId: 'project-1', name: 'ADR', color: '#6366F1', createdBy: 'user-4', createdAt: '2025-11-15' },
  { id: 'tag-5', projectId: 'project-1', name: 'Sound Effects', color: '#F59E0B', createdBy: 'user-4', createdAt: '2025-11-15' },
  { id: 'tag-6', projectId: 'project-1', name: 'Approved', color: '#22C55E', createdBy: 'user-1', createdAt: '2025-12-01' },
  { id: 'tag-7', projectId: 'project-1', name: 'Needs Revision', color: '#F97316', createdBy: 'user-1', createdAt: '2025-12-01' },
  // Night Runner — production-specific tags
  { id: 'tag-8', projectId: 'project-2', name: 'VFX Final', color: '#EF4444', createdBy: 'user-10', createdAt: '2025-09-01' },
  { id: 'tag-9', projectId: 'project-2', name: 'Atmos Mix', color: '#F59E0B', createdBy: 'user-7', createdAt: '2025-11-01' },
  { id: 'tag-10', projectId: 'project-2', name: 'IMAX Reframe', color: '#EC4899', createdBy: 'user-9', createdAt: '2025-12-01' },
  { id: 'tag-11', projectId: 'project-2', name: 'Score', color: '#14B8A6', createdBy: 'user-7', createdAt: '2025-11-01' },
  { id: 'tag-12', projectId: 'project-2', name: 'Clean Plate', color: '#64748B', createdBy: 'user-10', createdAt: '2025-10-15' },
  { id: 'tag-13', projectId: 'project-2', name: 'Approved', color: '#22C55E', createdBy: 'user-1', createdAt: '2025-12-15' },
  // Summer Breeze — music visual album tags
  { id: 'tag-14', projectId: 'project-3', name: 'Music Stems', color: '#EC4899', createdBy: 'user-12', createdAt: '2025-08-01' },
  { id: 'tag-15', projectId: 'project-3', name: 'Multicam', color: '#3B82F6', createdBy: 'user-13', createdAt: '2025-09-01' },
  { id: 'tag-16', projectId: 'project-3', name: 'BTS', color: '#F59E0B', createdBy: 'user-14', createdAt: '2025-10-01' },
  { id: 'tag-17', projectId: 'project-3', name: 'Final Master', color: '#22C55E', createdBy: 'user-1', createdAt: '2025-12-01' },
  { id: 'tag-18', projectId: 'project-3', name: 'VFX Source', color: '#EF4444', createdBy: 'user-11', createdAt: '2025-11-01' },
  { id: 'tag-19', projectId: 'project-3', name: 'Performance Capture', color: '#8B5CF6', createdBy: 'user-13', createdAt: '2025-12-01' },
];

const initialComments: StoreComment[] = [
  // ── S1E01: The Descent (del-1) — Dark Waters ─────────────────────
  {
    id: 'c1', deliverableId: 'del-1', author: 'Sarah Chen', role: 'Colorist',
    message: 'Updated Scene 02 with director feedback. The contrast looks much better now. @Emma Wilson please review!',
    timestamp: '2 hours ago', timecode: '00:02:15', timeInSeconds: 135, workflowType: 'color',
    likes: 3, dislikes: 0, likedBy: ['Mike Johnson', 'Emma Wilson', 'David Kim'], dislikedBy: [],
    mentions: ['Emma Wilson'],
    seenBy: [
      { name: 'Emma Wilson', role: 'Director', seenAt: '1 hour ago' },
      { name: 'Mike Johnson', role: 'VFX Supervisor', seenAt: '1 hour ago' },
      { name: 'David Kim', role: 'Sound Designer', seenAt: '90 min ago' },
      { name: 'Rachel Green', role: 'Producer', seenAt: '2 hours ago' },
      { name: 'Alex Turner', role: 'Editor', seenAt: '2 hours ago' },
    ],
    replies: [{
      id: 'c1r1', author: 'Emma Wilson', role: 'Director',
      message: 'Looks perfect! Approved. Great work @Sarah Chen!',
      timestamp: '1 hour ago', likes: 2, dislikes: 0,
      likedBy: ['Sarah Chen', 'Mike Johnson'], dislikedBy: [], mentions: ['Sarah Chen'],
    }],
  },
  {
    id: 'c2', deliverableId: 'del-1', author: 'Mike Johnson', role: 'VFX Supervisor',
    message: 'Shot 245 needs clean plate. Can we schedule a pickup? @Rachel Green',
    timestamp: '5 hours ago', timecode: '00:08:45', timeInSeconds: 525, workflowType: 'vfx',
    likes: 1, dislikes: 0, likedBy: ['Emma Wilson'], dislikedBy: [], mentions: ['Rachel Green'],
    seenBy: [
      { name: 'Emma Wilson', role: 'Director', seenAt: '4 hours ago' },
      { name: 'Rachel Green', role: 'Producer', seenAt: '4 hours ago' },
      { name: 'Sarah Chen', role: 'Colorist', seenAt: '5 hours ago' },
    ],
    replies: [],
  },
  {
    id: 'c3', deliverableId: 'del-1', author: 'David Kim', role: 'Sound Designer',
    message: 'Which option do you prefer for the opening scene? @Emma Wilson @Mike Johnson',
    timestamp: '6 hours ago', timecode: '00:00:05', timeInSeconds: 5, workflowType: 'sound-design',
    likes: 2, dislikes: 0, likedBy: ['Sarah Chen', 'Emma Wilson'], dislikedBy: [],
    mentions: ['Emma Wilson', 'Mike Johnson'],
    seenBy: [
      { name: 'Emma Wilson', role: 'Director', seenAt: '5 hours ago' },
      { name: 'Mike Johnson', role: 'VFX Supervisor', seenAt: '5 hours ago' },
      { name: 'Sarah Chen', role: 'Colorist', seenAt: '5 hours ago' },
      { name: 'James Brown', role: 'Music Composer', seenAt: '5 hours ago' },
      { name: 'Lisa Anderson', role: 'Subtitle Editor', seenAt: '6 hours ago' },
      { name: 'Rachel Green', role: 'Producer', seenAt: '6 hours ago' },
      { name: 'Alex Turner', role: 'Editor', seenAt: '6 hours ago' },
    ],
    isPoll: true,
    pollOptions: [
      { id: 'p1', text: 'Ambient with subtle music', votes: 4, votedBy: ['Sarah Chen', 'Emma Wilson', 'Mike Johnson', 'You'] },
      { id: 'p2', text: 'Strong orchestral opening', votes: 1, votedBy: ['David Kim'] },
      { id: 'p3', text: 'Complete silence for tension', votes: 2, votedBy: ['James Brown', 'Lisa Anderson'] },
    ],
  },
  {
    id: 'c4', deliverableId: 'del-1', author: 'Alex Turner', role: 'Editor',
    message: 'Scene transition at 00:01:30 feels abrupt. Should we add a dissolve?',
    timestamp: '8 hours ago', timecode: '00:01:30', timeInSeconds: 90, workflowType: 'editing',
    likes: 5, dislikes: 0,
    likedBy: ['Sarah Chen', 'Mike Johnson', 'Emma Wilson', 'David Kim', 'James Brown'], dislikedBy: [],
    seenBy: [
      { name: 'Emma Wilson', role: 'Director', seenAt: '7 hours ago' },
      { name: 'Sarah Chen', role: 'Colorist', seenAt: '7 hours ago' },
      { name: 'Mike Johnson', role: 'VFX Supervisor', seenAt: '7 hours ago' },
      { name: 'David Kim', role: 'Sound Designer', seenAt: '8 hours ago' },
      { name: 'James Brown', role: 'Music Composer', seenAt: '8 hours ago' },
      { name: 'Rachel Green', role: 'Producer', seenAt: '8 hours ago' },
    ],
    replies: [
      { id: 'c4r1', author: 'Emma Wilson', role: 'Director', message: "Yes, let's try a 1-second cross dissolve.", timestamp: '7 hours ago', likes: 3, dislikes: 0, likedBy: ['Alex Turner', 'Sarah Chen', 'Mike Johnson'], dislikedBy: [] },
      { id: 'c4r2', author: 'Alex Turner', role: 'Editor', message: 'Done! Uploaded new version with the dissolve. @Emma Wilson', timestamp: '6 hours ago', likes: 1, dislikes: 0, likedBy: ['Emma Wilson'], dislikedBy: [], mentions: ['Emma Wilson'] },
    ],
  },
  {
    id: 'c5', deliverableId: 'del-1', author: 'Lisa Chen', role: 'Foley Artist',
    message: 'Added footsteps and door creaks for Scene 10. Ready for review.',
    timestamp: '1 day ago', timecode: '00:15:22', timeInSeconds: 922, workflowType: 'foley',
    likes: 2, dislikes: 0, likedBy: ['David Kim', 'Emma Wilson'], dislikedBy: [],
    seenBy: [
      { name: 'David Kim', role: 'Sound Designer', seenAt: '23 hours ago' },
      { name: 'Emma Wilson', role: 'Director', seenAt: '1 day ago' },
    ],
    replies: [{ id: 'c5r1', author: 'David Kim', role: 'Sound Designer', message: 'Sounds great! Love the creaky door effect.', timestamp: '1 day ago', likes: 1, dislikes: 0, likedBy: ['Lisa Chen'], dislikedBy: [] }],
  },
  {
    id: 'c6', deliverableId: 'del-1', author: 'Tom Wilson', role: 'ADR Supervisor',
    message: 'ADR session scheduled for Friday. @Sarah Chen @Emma Wilson',
    timestamp: '2 days ago', timecode: '00:05:12', timeInSeconds: 312, workflowType: 'adr',
    likes: 1, dislikes: 0, likedBy: ['Emma Wilson'], dislikedBy: [], mentions: ['Sarah Chen', 'Emma Wilson'],
    seenBy: [
      { name: 'Emma Wilson', role: 'Director', seenAt: '2 days ago' },
      { name: 'Sarah Chen', role: 'Colorist', seenAt: '2 days ago' },
      { name: 'Rachel Green', role: 'Producer', seenAt: '2 days ago' },
    ],
    replies: [],
  },
  {
    id: 'c7', deliverableId: 'del-1', author: 'James Brown', role: 'Music Composer',
    message: 'New orchestral theme uploaded. What do you think? @Emma Wilson',
    timestamp: '2 days ago', timecode: '00:12:30', timeInSeconds: 750, workflowType: 'music',
    likes: 4, dislikes: 0, likedBy: ['Emma Wilson', 'David Kim', 'Sarah Chen', 'Mike Johnson'], dislikedBy: [],
    mentions: ['Emma Wilson'],
    seenBy: [
      { name: 'Emma Wilson', role: 'Director', seenAt: '2 days ago' },
      { name: 'David Kim', role: 'Sound Designer', seenAt: '2 days ago' },
      { name: 'Sarah Chen', role: 'Colorist', seenAt: '2 days ago' },
      { name: 'Mike Johnson', role: 'VFX Supervisor', seenAt: '2 days ago' },
      { name: 'Rachel Green', role: 'Producer', seenAt: '2 days ago' },
    ],
    replies: [{ id: 'c7r1', author: 'Emma Wilson', role: 'Director', message: 'Beautiful! This is exactly what we needed.', timestamp: '2 days ago', likes: 2, dislikes: 0, likedBy: ['James Brown', 'Sarah Chen'], dislikedBy: [] }],
  },
  {
    id: 'c8', deliverableId: 'del-1', author: 'Lisa Anderson', role: 'Subtitle Editor',
    message: 'Subtitles synced for Act 1. Please review timing.',
    timestamp: '3 days ago', timecode: '00:20:15', timeInSeconds: 1215, workflowType: 'subtitles',
    likes: 2, dislikes: 0, likedBy: ['Emma Wilson', 'Rachel Green'], dislikedBy: [],
    seenBy: [
      { name: 'Emma Wilson', role: 'Director', seenAt: '3 days ago' },
      { name: 'Rachel Green', role: 'Producer', seenAt: '3 days ago' },
    ],
    replies: [],
  },
  {
    id: 'c9', deliverableId: 'del-1', author: 'Rachel Green', role: 'Producer',
    message: "Great progress everyone! We're on track for delivery next week.",
    timestamp: '3 days ago', likes: 8, dislikes: 0,
    likedBy: ['Sarah Chen', 'Mike Johnson', 'Emma Wilson', 'David Kim', 'Alex Turner', 'Lisa Chen', 'James Brown', 'Tom Wilson'], dislikedBy: [],
    seenBy: [
      { name: 'Sarah Chen', role: 'Colorist', seenAt: '3 days ago' },
      { name: 'Mike Johnson', role: 'VFX Supervisor', seenAt: '3 days ago' },
      { name: 'Emma Wilson', role: 'Director', seenAt: '3 days ago' },
      { name: 'David Kim', role: 'Sound Designer', seenAt: '3 days ago' },
      { name: 'Alex Turner', role: 'Editor', seenAt: '3 days ago' },
      { name: 'Lisa Chen', role: 'Foley Artist', seenAt: '3 days ago' },
      { name: 'James Brown', role: 'Music Composer', seenAt: '3 days ago' },
      { name: 'Tom Wilson', role: 'ADR Supervisor', seenAt: '3 days ago' },
      { name: 'Lisa Anderson', role: 'Subtitle Editor', seenAt: '3 days ago' },
    ],
    replies: [],
  },
  {
    id: 'c10', deliverableId: 'del-1', author: 'Mike Johnson', role: 'VFX Supervisor',
    message: 'VFX shots 100-120 completed. Moving to final renders.',
    timestamp: '4 days ago', timecode: '00:18:45', timeInSeconds: 1125, workflowType: 'vfx',
    likes: 3, dislikes: 0, likedBy: ['Emma Wilson', 'Rachel Green', 'Sarah Chen'], dislikedBy: [],
    seenBy: [
      { name: 'Emma Wilson', role: 'Director', seenAt: '4 days ago' },
      { name: 'Rachel Green', role: 'Producer', seenAt: '4 days ago' },
      { name: 'Sarah Chen', role: 'Colorist', seenAt: '4 days ago' },
    ],
    replies: [],
  },
  {
    id: 'c11', deliverableId: 'del-1', author: 'Sarah Chen', role: 'Colorist',
    message: 'Color grading pass 2 complete. Ready for QC.',
    timestamp: '5 days ago', timecode: '00:25:00', timeInSeconds: 1500, workflowType: 'color',
    likes: 2, dislikes: 0, likedBy: ['Emma Wilson', 'Rachel Green'], dislikedBy: [],
    seenBy: [
      { name: 'Emma Wilson', role: 'Director', seenAt: '5 days ago' },
      { name: 'Rachel Green', role: 'Producer', seenAt: '5 days ago' },
    ],
    replies: [],
  },
  {
    id: 'c12', deliverableId: 'del-1', author: 'David Kim', role: 'Sound Designer',
    message: 'Final sound mix uploaded. Please review environmental effects.',
    timestamp: '5 days ago', timecode: '00:30:20', timeInSeconds: 1820, workflowType: 'sound-design',
    likes: 3, dislikes: 0, likedBy: ['Emma Wilson', 'James Brown', 'Lisa Chen'], dislikedBy: [],
    seenBy: [
      { name: 'Emma Wilson', role: 'Director', seenAt: '5 days ago' },
      { name: 'James Brown', role: 'Music Composer', seenAt: '5 days ago' },
      { name: 'Lisa Chen', role: 'Foley Artist', seenAt: '5 days ago' },
    ],
    replies: [],
  },

  // ── S1E02: Beneath the Surface (del-2) — Dark Waters ──────────────
  {
    id: 'c13', deliverableId: 'del-2', author: 'Marcus Johnson', role: 'Sound Designer',
    message: 'Underwater ambience layer is too heavy at 00:14:30. Reducing by 4dB and adding subtle echo for the cave sequence.',
    timestamp: '3 hours ago', timecode: '00:14:30', timeInSeconds: 870, workflowType: 'sound-design',
    likes: 2, dislikes: 0, likedBy: ['Sarah Chen', 'Alex Kim'], dislikedBy: [],
    seenBy: [{ name: 'Sarah Chen', role: 'Producer', seenAt: '2 hours ago' }],
    replies: [{ id: 'c13r1', author: 'Sarah Chen', role: 'Producer', message: 'Good catch. The cave scene should feel oppressive but not muddy.', timestamp: '2 hours ago', likes: 1, dislikes: 0, likedBy: ['Marcus Johnson'], dislikedBy: [] }],
  },
  {
    id: 'c14', deliverableId: 'del-2', author: 'Alex Kim', role: 'Lead Editor',
    message: 'Flashback cut at 00:22:10 — trying a smash cut instead of the planned dissolve. Feels more disorienting. @Sarah Chen thoughts?',
    timestamp: '6 hours ago', timecode: '00:22:10', timeInSeconds: 1330, workflowType: 'editing',
    likes: 4, dislikes: 0, likedBy: ['Sarah Chen', 'Priya Patel', 'Jordan Lee', 'Marcus Johnson'], dislikedBy: [],
    mentions: ['Sarah Chen'],
    seenBy: [
      { name: 'Sarah Chen', role: 'Producer', seenAt: '5 hours ago' },
      { name: 'Priya Patel', role: 'Colorist', seenAt: '5 hours ago' },
    ],
    replies: [
      { id: 'c14r1', author: 'Sarah Chen', role: 'Producer', message: 'Love the smash cut. Much more impactful. Let\'s keep it.', timestamp: '5 hours ago', likes: 2, dislikes: 0, likedBy: ['Alex Kim', 'Jordan Lee'], dislikedBy: [] },
    ],
  },
  {
    id: 'c15', deliverableId: 'del-2', author: 'Sophie Anderson', role: 'Sound Designer',
    message: 'ADR pickup needed: actor\'s dialogue at 00:45:22 is unclear — water tank interference from production.',
    timestamp: '1 day ago', timecode: '00:45:22', timeInSeconds: 2722, workflowType: 'adr',
    likes: 1, dislikes: 0, likedBy: ['Marcus Johnson'], dislikedBy: [],
    seenBy: [{ name: 'Marcus Johnson', role: 'Sound Designer', seenAt: '23 hours ago' }],
    replies: [],
  },
  {
    id: 'c16', deliverableId: 'del-2', author: 'Priya Patel', role: 'Colorist',
    message: 'Color pass 1 done for E02. Note: day-for-night shots in act 3 need extra attention — the moonlight key should match E01 at 00:38:15.',
    timestamp: '1 day ago', timecode: '00:38:15', timeInSeconds: 2295, workflowType: 'color',
    likes: 3, dislikes: 0, likedBy: ['Sarah Chen', 'Alex Kim', 'Jordan Lee'], dislikedBy: [],
    seenBy: [
      { name: 'Sarah Chen', role: 'Producer', seenAt: '1 day ago' },
      { name: 'Alex Kim', role: 'Lead Editor', seenAt: '1 day ago' },
    ],
    replies: [],
  },

  // ── S1E03: Riptide (del-3) — Dark Waters ───────��──────────────────
  {
    id: 'c17', deliverableId: 'del-3', author: 'Alex Kim', role: 'Lead Editor',
    message: 'Rough cut v3 uploaded. Pacing in act 2 is still heavy — considering lifting 2 minutes from the harbor walk sequence. @Sarah Chen',
    timestamp: '4 hours ago', timecode: '00:28:00', timeInSeconds: 1680, workflowType: 'editing',
    likes: 2, dislikes: 0, likedBy: ['Sarah Chen', 'Jordan Lee'], dislikedBy: [], mentions: ['Sarah Chen'],
    seenBy: [{ name: 'Sarah Chen', role: 'Producer', seenAt: '3 hours ago' }],
    replies: [
      { id: 'c17r1', author: 'Sarah Chen', role: 'Producer', message: 'Agree on the harbor walk. Can we also tighten the diner scene? Feels repetitive after E02\'s diner sequence.', timestamp: '3 hours ago', likes: 1, dislikes: 0, likedBy: ['Alex Kim'], dislikedBy: [] },
      { id: 'c17r2', author: 'Alex Kim', role: 'Lead Editor', message: 'Good point. I\'ll do a pass on both. V4 by end of day.', timestamp: '2 hours ago', likes: 1, dislikes: 0, likedBy: ['Sarah Chen'], dislikedBy: [] },
    ],
  },
  {
    id: 'c18', deliverableId: 'del-3', author: 'Jordan Lee', role: 'Compositor',
    message: 'VFX shot list for E03: 14 shots total, 6 are storm sequence extensions. Starting with the harbor crane collapse at 00:42:00.',
    timestamp: '1 day ago', timecode: '00:42:00', timeInSeconds: 2520, workflowType: 'vfx',
    likes: 3, dislikes: 0, likedBy: ['Sarah Chen', 'Michael Rodriguez', 'Alex Kim'], dislikedBy: [],
    seenBy: [
      { name: 'Michael Rodriguez', role: 'VFX Artist', seenAt: '1 day ago' },
      { name: 'Sarah Chen', role: 'Producer', seenAt: '1 day ago' },
    ],
    replies: [],
  },

  // ── S1E04: The Abyss (del-4) — Dark Waters ───────────────────────
  {
    id: 'c19', deliverableId: 'del-4', author: 'Alex Kim', role: 'Lead Editor',
    message: 'Assembly edit uploaded — still missing B-cam footage from underwater shoot. @Chris Taylor any ETA on the media ingest?',
    timestamp: '12 hours ago', timecode: '00:00:00', timeInSeconds: 0, workflowType: 'editing',
    likes: 1, dislikes: 0, likedBy: ['Sarah Chen'], dislikedBy: [], mentions: ['Chris Taylor'],
    seenBy: [{ name: 'Sarah Chen', role: 'Producer', seenAt: '11 hours ago' }],
    replies: [{ id: 'c19r1', author: 'Chris Taylor', role: 'QC Specialist', message: 'Media arrived at the facility. Ingesting now — should be on the SAN by morning.', timestamp: '10 hours ago', likes: 2, dislikes: 0, likedBy: ['Alex Kim', 'Sarah Chen'], dislikedBy: [] }],
  },

  // ── Theatrical Cut (del-5) — Night Runner ─────────────────────────
  {
    id: 'c20', deliverableId: 'del-5', author: 'Alex Kim', role: 'Lead Editor',
    message: 'Edit v7 locked. All client notes addressed. The car chase restructure at 01:12:00 works much better now. @Emma Wilson final sign-off?',
    timestamp: '3 hours ago', timecode: '01:12:00', timeInSeconds: 4320, workflowType: 'editing',
    likes: 5, dislikes: 0, likedBy: ['Emma Wilson', 'Priya Patel', 'David Chen', 'Sarah Chen', 'Isabella Martinez'], dislikedBy: [],
    mentions: ['Emma Wilson'],
    seenBy: [
      { name: 'Emma Wilson', role: 'Sound Designer', seenAt: '2 hours ago' },
      { name: 'David Chen', role: 'VFX Supervisor', seenAt: '2 hours ago' },
      { name: 'Priya Patel', role: 'Colorist', seenAt: '3 hours ago' },
    ],
    replies: [
      { id: 'c20r1', author: 'Emma Wilson', role: 'Sound Designer', message: 'Watching now. The restructure is a huge improvement — the tension builds properly.', timestamp: '2 hours ago', likes: 3, dislikes: 0, likedBy: ['Alex Kim', 'Priya Patel', 'Sarah Chen'], dislikedBy: [] },
    ],
  },
  {
    id: 'c21', deliverableId: 'del-5', author: 'David Chen', role: 'VFX Supervisor',
    message: 'Building collapse at 01:12:04 — debris particle count needs 2x increase for theatrical scale. Rendering overnight.',
    timestamp: '8 hours ago', timecode: '01:12:04', timeInSeconds: 4324, workflowType: 'vfx',
    likes: 2, dislikes: 0, likedBy: ['Alex Kim', 'Sarah Chen'], dislikedBy: [],
    seenBy: [{ name: 'Alex Kim', role: 'Lead Editor', seenAt: '7 hours ago' }],
    replies: [],
  },
  {
    id: 'c22', deliverableId: 'del-5', author: 'Priya Patel', role: 'Colorist',
    message: 'Color grade locked for reels 1-3. Reel 4 (nightclub sequence) needs a different approach — should we go teal/orange or stay neutral? @Emma Wilson',
    timestamp: '1 day ago', timecode: '01:28:00', timeInSeconds: 5280, workflowType: 'color',
    likes: 3, dislikes: 0, likedBy: ['Emma Wilson', 'Alex Kim', 'Sarah Chen'], dislikedBy: [], mentions: ['Emma Wilson'],
    seenBy: [
      { name: 'Emma Wilson', role: 'Sound Designer', seenAt: '1 day ago' },
      { name: 'Alex Kim', role: 'Lead Editor', seenAt: '1 day ago' },
    ],
    isPoll: true,
    pollOptions: [
      { id: 'p4', text: 'Teal/orange — classic noir feel', votes: 3, votedBy: ['Priya Patel', 'Alex Kim', 'You'] },
      { id: 'p5', text: 'Neutral with neon accents only', votes: 2, votedBy: ['Emma Wilson', 'David Chen'] },
      { id: 'p6', text: 'Desaturated with single color pop', votes: 1, votedBy: ['Sarah Chen'] },
    ],
  },
  {
    id: 'c23', deliverableId: 'del-5', author: 'Emma Wilson', role: 'Sound Designer',
    message: 'Atmos mix stem review: the rooftop chase at 00:48:30 has amazing height channels. LFE during the helicopter flyover is perfect.',
    timestamp: '2 days ago', timecode: '00:48:30', timeInSeconds: 2910, workflowType: 'sound-design',
    likes: 4, dislikes: 0, likedBy: ['Alex Kim', 'Priya Patel', 'Sarah Chen', 'David Chen'], dislikedBy: [],
    seenBy: [
      { name: 'Alex Kim', role: 'Lead Editor', seenAt: '2 days ago' },
      { name: 'Priya Patel', role: 'Colorist', seenAt: '2 days ago' },
    ],
    replies: [{ id: 'c23r1', author: 'Isabella Martinez', role: 'Musician', message: 'Score sits beautifully under the Atmos layers. Great balance.', timestamp: '2 days ago', likes: 2, dislikes: 0, likedBy: ['Emma Wilson', 'Sarah Chen'], dislikedBy: [] }],
  },

  // ── IMAX Version (del-6) — Night Runner ───────────────────────────
  {
    id: 'c24', deliverableId: 'del-6', author: 'Priya Patel', role: 'Colorist',
    message: 'IMAX grade v2 complete. Shadow detail in the tunnel sequence at 00:55:00 is dramatically better on the expanded latitude.',
    timestamp: '6 hours ago', timecode: '00:55:00', timeInSeconds: 3300, workflowType: 'color',
    likes: 3, dislikes: 0, likedBy: ['Sarah Chen', 'David Chen', 'Alex Kim'], dislikedBy: [],
    seenBy: [
      { name: 'Sarah Chen', role: 'Producer', seenAt: '5 hours ago' },
      { name: 'David Chen', role: 'VFX Supervisor', seenAt: '5 hours ago' },
    ],
    replies: [],
  },
  {
    id: 'c25', deliverableId: 'del-6', author: 'David Chen', role: 'VFX Supervisor',
    message: 'IMAX reframe complete for all VFX shots. The 1.90:1 framing exposes more of the matte painting at 01:05:20 — looks incredible.',
    timestamp: '1 day ago', timecode: '01:05:20', timeInSeconds: 3920, workflowType: 'vfx',
    likes: 4, dislikes: 0, likedBy: ['Priya Patel', 'Alex Kim', 'Emma Wilson', 'Sarah Chen'], dislikedBy: [],
    seenBy: [
      { name: 'Priya Patel', role: 'Colorist', seenAt: '1 day ago' },
      { name: 'Alex Kim', role: 'Lead Editor', seenAt: '1 day ago' },
    ],
    replies: [{ id: 'c25r1', author: 'Alex Kim', role: 'Lead Editor', message: 'This is going to look stunning on IMAX screens. Great work on the matte extensions.', timestamp: '1 day ago', likes: 2, dislikes: 0, likedBy: ['David Chen', 'Sarah Chen'], dislikedBy: [] }],
  },

  // ── Track 01: Golden Hour (del-9) — Summer Breeze ─────────────────
  {
    id: 'c26', deliverableId: 'del-9', author: 'Ethan Garcia', role: 'Colorist',
    message: 'Final grade v3 pushed. The sunrise transition at 00:01:45 uses a custom LUT I built for the warm-to-cool shift.',
    timestamp: '6 hours ago', timecode: '00:01:45', timeInSeconds: 105, workflowType: 'color',
    likes: 5, dislikes: 0, likedBy: ['Sarah Chen', 'Sophie Anderson', 'Isabella Martinez', 'Chris Taylor', 'Emma Wilson'], dislikedBy: [],
    seenBy: [
      { name: 'Sarah Chen', role: 'Producer', seenAt: '5 hours ago' },
      { name: 'Sophie Anderson', role: 'Editor', seenAt: '5 hours ago' },
      { name: 'Isabella Martinez', role: 'Musician', seenAt: '5 hours ago' },
    ],
    replies: [
      { id: 'c26r1', author: 'Sophie Anderson', role: 'Editor', message: 'The LUT is gorgeous. Can we use it as a base for Track 02 as well?', timestamp: '5 hours ago', likes: 2, dislikes: 0, likedBy: ['Ethan Garcia', 'Isabella Martinez'], dislikedBy: [] },
      { id: 'c26r2', author: 'Ethan Garcia', role: 'Colorist', message: 'Absolutely — I\'ll create a variant with cooler shadows for the beach scenes.', timestamp: '4 hours ago', likes: 1, dislikes: 0, likedBy: ['Sophie Anderson'], dislikedBy: [] },
    ],
  },
  {
    id: 'c27', deliverableId: 'del-9', author: 'Chris Taylor', role: 'QC Specialist',
    message: 'QC report filed: luminance within spec, audio -24 LUFS, no dropped frames. One flag: slight banding in the sky gradient at 00:02:50.',
    timestamp: '1 day ago', timecode: '00:02:50', timeInSeconds: 170, workflowType: 'qc',
    likes: 3, dislikes: 0, likedBy: ['Sarah Chen', 'Ethan Garcia', 'Sophie Anderson'], dislikedBy: [],
    seenBy: [
      { name: 'Ethan Garcia', role: 'Colorist', seenAt: '1 day ago' },
      { name: 'Sarah Chen', role: 'Producer', seenAt: '1 day ago' },
    ],
    replies: [{ id: 'c27r1', author: 'Ethan Garcia', role: 'Colorist', message: 'Fixed — added subtle noise to break the banding. Re-rendering now.', timestamp: '1 day ago', likes: 2, dislikes: 0, likedBy: ['Chris Taylor', 'Sarah Chen'], dislikedBy: [] }],
  },
  {
    id: 'c28', deliverableId: 'del-9', author: 'Isabella Martinez', role: 'Musician',
    message: 'Music mix finalized. The bass swell at 00:02:20 syncs perfectly with the camera push. @Sophie Anderson the edit timing is spot on!',
    timestamp: '2 days ago', timecode: '00:02:20', timeInSeconds: 140, workflowType: 'music',
    likes: 4, dislikes: 0, likedBy: ['Sophie Anderson', 'Sarah Chen', 'Ethan Garcia', 'Chris Taylor'], dislikedBy: [], mentions: ['Sophie Anderson'],
    seenBy: [
      { name: 'Sophie Anderson', role: 'Editor', seenAt: '2 days ago' },
      { name: 'Ethan Garcia', role: 'Colorist', seenAt: '2 days ago' },
      { name: 'Sarah Chen', role: 'Producer', seenAt: '2 days ago' },
    ],
    replies: [{ id: 'c28r1', author: 'Sophie Anderson', role: 'Editor', message: 'Thank you! That sync was 100% intentional. The edit was built around your demo mix.', timestamp: '2 days ago', likes: 3, dislikes: 0, likedBy: ['Isabella Martinez', 'Ethan Garcia', 'Sarah Chen'], dislikedBy: [] }],
  },

  // ── Track 02: Coastline (del-10) — Summer Breeze ──────────────────
  {
    id: 'c29', deliverableId: 'del-10', author: 'Sophie Anderson', role: 'Editor',
    message: 'Edit v3 uploaded with new B-roll cuts from the aerial drone footage. The coastline flyover at 00:01:10 is breathtaking.',
    timestamp: '8 hours ago', timecode: '00:01:10', timeInSeconds: 70, workflowType: 'editing',
    likes: 3, dislikes: 0, likedBy: ['Isabella Martinez', 'Ethan Garcia', 'Sarah Chen'], dislikedBy: [],
    seenBy: [
      { name: 'Isabella Martinez', role: 'Musician', seenAt: '7 hours ago' },
      { name: 'Ethan Garcia', role: 'Colorist', seenAt: '7 hours ago' },
    ],
    replies: [],
  },
  {
    id: 'c30', deliverableId: 'del-10', author: 'Isabella Martinez', role: 'Musician',
    message: 'Music mix v2 uploaded. Added live strings layer for the bridge section at 00:02:40. @Sophie Anderson can you check the visual beat sync?',
    timestamp: '1 day ago', timecode: '00:02:40', timeInSeconds: 160, workflowType: 'music',
    likes: 2, dislikes: 0, likedBy: ['Sophie Anderson', 'Sarah Chen'], dislikedBy: [], mentions: ['Sophie Anderson'],
    seenBy: [{ name: 'Sophie Anderson', role: 'Editor', seenAt: '1 day ago' }],
    replies: [{ id: 'c30r1', author: 'Sophie Anderson', role: 'Editor', message: 'Sync is perfect. The strings add so much emotion to the drone pullback.', timestamp: '1 day ago', likes: 2, dislikes: 0, likedBy: ['Isabella Martinez', 'Ethan Garcia'], dislikedBy: [] }],
  },

  // ── Track 03: Neon Lights (del-11) — Summer Breeze ────────────────
  {
    id: 'c31', deliverableId: 'del-11', author: 'Ethan Garcia', role: 'Colorist',
    message: 'First color pass done. The neon reflection work at 00:01:55 is tricky — balancing practicals with the VFX neon layers. @Sophie Anderson',
    timestamp: '1 day ago', timecode: '00:01:55', timeInSeconds: 115, workflowType: 'color',
    likes: 2, dislikes: 0, likedBy: ['Sophie Anderson', 'Sarah Chen'], dislikedBy: [], mentions: ['Sophie Anderson'],
    seenBy: [{ name: 'Sophie Anderson', role: 'Editor', seenAt: '1 day ago' }],
    replies: [],
  },

  // ── Track 04: Midnight Drive (del-12) — Summer Breeze ─────────────
  {
    id: 'c32', deliverableId: 'del-12', author: 'Sophie Anderson', role: 'Editor',
    message: 'Performance edit complete. 4-camera multicam sync locked. The dance break at 00:02:30 uses rapid-fire cuts — 47 cuts in 30 seconds.',
    timestamp: '2 days ago', timecode: '00:02:30', timeInSeconds: 150, workflowType: 'editing',
    likes: 3, dislikes: 0, likedBy: ['Isabella Martinez', 'Ethan Garcia', 'Chris Taylor'], dislikedBy: [],
    seenBy: [
      { name: 'Isabella Martinez', role: 'Musician', seenAt: '2 days ago' },
      { name: 'Ethan Garcia', role: 'Colorist', seenAt: '2 days ago' },
    ],
    replies: [{ id: 'c32r1', author: 'Isabella Martinez', role: 'Musician', message: '47 cuts! That must have been intense to assemble. The energy is exactly right.', timestamp: '2 days ago', likes: 2, dislikes: 0, likedBy: ['Sophie Anderson', 'Ethan Garcia'], dislikedBy: [] }],
  },

  // ── Annotated comments (frame drawings) ───────────────────────────
  {
    id: 'c-ann-1', deliverableId: 'del-1', author: 'Mike Johnson', role: 'VFX Supervisor',
    message: 'The matte painting bleed is visible along the roofline — circled the area. Needs a better edge blend before final comp.',
    timestamp: '4 hours ago', timecode: '00:04:22', timeInSeconds: 262, workflowType: 'vfx',
    likes: 2, dislikes: 0, likedBy: ['Sarah Chen', 'Emma Wilson'], dislikedBy: [],
    seenBy: [{ name: 'Sarah Chen', role: 'Producer', seenAt: '3 hours ago' }],
    replies: [{ id: 'c-ann-1r1', author: 'Emma Wilson', role: 'Director', message: 'Good catch — I see it now. Can we get this fixed for the v4 render?', timestamp: '3 hours ago', likes: 1, dislikes: 0, likedBy: ['Mike Johnson'], dislikedBy: [] }],
    annotation: {
      snapshotDataUrl: '',
      strokes: [
        { id: 'stroke-1', tool: 'circle', points: [{ x: 0.65, y: 0.22 }, { x: 0.82, y: 0.35 }], color: '#EF4444', width: 3 },
        { id: 'stroke-2', tool: 'arrow', points: [{ x: 0.55, y: 0.45 }, { x: 0.68, y: 0.30 }], color: '#EF4444', width: 2 },
        { id: 'stroke-3', tool: 'text', points: [{ x: 0.40, y: 0.50 }], color: '#EF4444', width: 1, text: 'Edge bleed here', fontSize: 14 },
      ],
      frameTimeInSeconds: 262,
      canvasWidth: 1920,
      canvasHeight: 1080,
    },
  },
  {
    id: 'c-ann-2', deliverableId: 'del-5', author: 'Priya Patel', role: 'Colorist',
    message: 'Skin tones are pushing too warm in the close-up. Drew the correction area — should match the reference LUT from reel 1.',
    timestamp: '6 hours ago', timecode: '00:22:15', timeInSeconds: 1335, workflowType: 'color',
    likes: 3, dislikes: 0, likedBy: ['Alex Kim', 'Emma Wilson', 'Sarah Chen'], dislikedBy: [],
    seenBy: [{ name: 'Alex Kim', role: 'Lead Editor', seenAt: '5 hours ago' }, { name: 'Emma Wilson', role: 'Sound Designer', seenAt: '5 hours ago' }],
    replies: [],
    annotation: {
      snapshotDataUrl: '',
      strokes: [
        { id: 'stroke-4', tool: 'rectangle', points: [{ x: 0.30, y: 0.15 }, { x: 0.70, y: 0.75 }], color: '#F59E0B', width: 2 },
        { id: 'stroke-5', tool: 'freehand', points: [{ x: 0.35, y: 0.80 }, { x: 0.38, y: 0.82 }, { x: 0.42, y: 0.81 }, { x: 0.48, y: 0.83 }, { x: 0.55, y: 0.80 }], color: '#F59E0B', width: 2 },
        { id: 'stroke-6', tool: 'text', points: [{ x: 0.32, y: 0.88 }], color: '#F59E0B', width: 1, text: 'Warm push — needs -15 on orange vector', fontSize: 12 },
      ],
      frameTimeInSeconds: 1335,
      canvasWidth: 1920,
      canvasHeight: 1080,
    },
  },
  {
    id: 'c-ann-3', deliverableId: 'del-1', author: 'Alex Kim', role: 'Lead Editor',
    message: 'Jump cut feels too abrupt here — marked the transition point. Consider a 12-frame dissolve or L-cut with the audio.',
    timestamp: '1 day ago', timecode: '00:06:48', timeInSeconds: 408, workflowType: 'editing',
    likes: 1, dislikes: 0, likedBy: ['Sarah Chen'], dislikedBy: [],
    seenBy: [{ name: 'Sarah Chen', role: 'Producer', seenAt: '22 hours ago' }],
    replies: [{ id: 'c-ann-3r1', author: 'Sarah Chen', role: 'Producer', message: 'Agree — the L-cut approach would preserve the audio momentum. Go with that.', timestamp: '22 hours ago', likes: 1, dislikes: 0, likedBy: ['Alex Kim'], dislikedBy: [] }],
    annotation: {
      snapshotDataUrl: '',
      strokes: [
        { id: 'stroke-7', tool: 'freehand', points: [{ x: 0.10, y: 0.50 }, { x: 0.15, y: 0.48 }, { x: 0.20, y: 0.50 }, { x: 0.25, y: 0.52 }, { x: 0.30, y: 0.50 }, { x: 0.90, y: 0.50 }], color: '#3B82F6', width: 3 },
        { id: 'stroke-8', tool: 'arrow', points: [{ x: 0.50, y: 0.38 }, { x: 0.50, y: 0.48 }], color: '#3B82F6', width: 2 },
        { id: 'stroke-9', tool: 'text', points: [{ x: 0.35, y: 0.32 }], color: '#3B82F6', width: 1, text: 'Cut point — try dissolve', fontSize: 14 },
      ],
      frameTimeInSeconds: 408,
      canvasWidth: 1920,
      canvasHeight: 1080,
    },
  },

  // ── Phase 4: Comment System Enhancement mock data ──────────────────

  // Internal comment (visibility: 'internal') — only team members see this
  {
    id: 'c-p4-1', deliverableId: 'del-1', author: 'Rachel Green', role: 'Producer',
    message: 'INTERNAL: Budget concern — VFX shot 245 cleanup will cost an additional $12K. We need to discuss with the studio before committing.',
    timestamp: '1 hour ago', timecode: '00:08:45', timeInSeconds: 525, workflowType: 'vfx',
    likes: 1, dislikes: 0, likedBy: ['Mike Johnson'], dislikedBy: [],
    seenBy: [{ name: 'Mike Johnson', role: 'VFX Supervisor', seenAt: '45 min ago' }],
    replies: [{ id: 'c-p4-1r1', author: 'Mike Johnson', role: 'VFX Supervisor', message: 'Could we use a digital matte instead? Would save about $8K.', timestamp: '45 min ago', likes: 1, dislikes: 0, likedBy: ['Rachel Green'], dislikedBy: [] }],
    visibility: 'internal',
    priority: 'high',
    status: 'open',
    commentType: 'general',
    createdAt: '2026-03-09T08:00:00Z',
  },
  // Department-scoped comment (visibility: 'department')
  {
    id: 'c-p4-2', deliverableId: 'del-1', author: 'Sarah Chen', role: 'Colorist',
    message: 'DEPT NOTE: The DaVinci project file for E01 is on bay 3, not bay 1. Updated the shared drive path.',
    timestamp: '3 hours ago', workflowType: 'color',
    likes: 0, dislikes: 0, likedBy: [], dislikedBy: [],
    seenBy: [], replies: [],
    visibility: 'department', department: 'color',
    status: 'open', commentType: 'general', createdAt: '2026-03-09T06:00:00Z',
  },
  // Client feedback — draft (pending producer review)
  {
    id: 'c-p4-3', deliverableId: 'del-1', author: 'Studio Exec', role: 'Client',
    message: 'The opening scene feels too slow. Can we tighten the first 30 seconds?',
    timestamp: '4 hours ago', timecode: '00:00:30', timeInSeconds: 30, workflowType: 'editing',
    likes: 0, dislikes: 0, likedBy: [], dislikedBy: [],
    seenBy: [], replies: [],
    visibility: 'public', feedbackGateStatus: 'draft', priority: 'medium', status: 'open',
    commentType: 'timeline', authorId: 'client-1', createdAt: '2026-03-09T05:00:00Z',
  },
  // Client feedback — draft (another pending review)
  {
    id: 'c-p4-4', deliverableId: 'del-1', author: 'Studio Exec', role: 'Client',
    message: 'Love the underwater sequence! The lighting is perfect.',
    timestamp: '4 hours ago', timecode: '00:05:00', timeInSeconds: 300, workflowType: 'color',
    likes: 0, dislikes: 0, likedBy: [], dislikedBy: [],
    seenBy: [], replies: [],
    visibility: 'public', feedbackGateStatus: 'draft', status: 'open',
    commentType: 'timeline', authorId: 'client-1', createdAt: '2026-03-09T05:05:00Z',
  },
  // Client feedback — published (already reviewed by producer)
  {
    id: 'c-p4-5', deliverableId: 'del-1', author: 'Network Review', role: 'Client',
    message: 'The reveal at the end of act 2 needs more dramatic impact. Consider adding a musical sting.',
    timestamp: '1 day ago', timecode: '00:22:00', timeInSeconds: 1320, workflowType: 'sound-design',
    likes: 2, dislikes: 0, likedBy: ['David Kim', 'James Brown'], dislikedBy: [],
    seenBy: [{ name: 'David Kim', role: 'Sound Designer', seenAt: '23 hours ago' }],
    replies: [{ id: 'c-p4-5r1', author: 'James Brown', role: 'Music Composer', message: 'Working on a brass sting option. Will upload by EOD.', timestamp: '22 hours ago', likes: 1, dislikes: 0, likedBy: ['Rachel Green'], dislikedBy: [] }],
    visibility: 'public', feedbackGateStatus: 'published',
    reviewedBy: 'Rachel Green', reviewedAt: '2026-03-08T10:00:00Z',
    priority: 'high', status: 'in-progress', commentType: 'timeline',
    authorId: 'client-2', createdAt: '2026-03-08T08:00:00Z',
  },
  // Client feedback — reviewed but ignored
  {
    id: 'c-p4-6', deliverableId: 'del-1', author: 'Studio Exec', role: 'Client',
    message: 'Can we make the logo bigger in the title sequence?',
    timestamp: '2 days ago', timecode: '00:00:05', timeInSeconds: 5,
    likes: 0, dislikes: 0, likedBy: [], dislikedBy: [],
    seenBy: [], replies: [],
    visibility: 'public', feedbackGateStatus: 'reviewed',
    reviewedBy: 'Rachel Green', reviewedAt: '2026-03-07T14:00:00Z',
    status: 'ignored', commentType: 'timeline',
    authorId: 'client-1', createdAt: '2026-03-07T12:00:00Z',
  },
  // Critical priority comment
  {
    id: 'c-p4-7', deliverableId: 'del-5', author: 'David Chen', role: 'VFX Supervisor',
    message: 'CRITICAL: Render farm crash corrupted shots 88-95. Need emergency re-render before Thursday delivery.',
    timestamp: '30 min ago', timecode: '01:15:30', timeInSeconds: 4530, workflowType: 'vfx',
    likes: 3, dislikes: 0, likedBy: ['Alex Kim', 'Sarah Chen', 'Priya Patel'], dislikedBy: [],
    seenBy: [{ name: 'Alex Kim', role: 'Lead Editor', seenAt: '25 min ago' }, { name: 'Sarah Chen', role: 'Producer', seenAt: '20 min ago' }],
    replies: [{ id: 'c-p4-7r1', author: 'Sarah Chen', role: 'Producer', message: 'Escalated to IT. Farm back online — re-queueing now. ETA 6 hours.', timestamp: '15 min ago', likes: 2, dislikes: 0, likedBy: ['David Chen', 'Alex Kim'], dislikedBy: [] }],
    visibility: 'internal', priority: 'critical', status: 'in-progress',
    commentType: 'general', createdAt: '2026-03-09T08:30:00Z',
  },
  // Version-anchored comment (for carry-forward demo)
  {
    id: 'c-p4-8', deliverableId: 'del-1', author: 'Emma Wilson', role: 'Director',
    message: 'The color temperature shift at this timecode feels too abrupt. Needs a softer transition over 2 seconds.',
    timestamp: '2 days ago', timecode: '00:10:15', timeInSeconds: 615, workflowType: 'color',
    likes: 1, dislikes: 0, likedBy: ['Sarah Chen'], dislikedBy: [],
    seenBy: [{ name: 'Sarah Chen', role: 'Colorist', seenAt: '2 days ago' }],
    replies: [],
    visibility: 'public', priority: 'medium', status: 'open', commentType: 'timeline',
    versionId: 'ver-editorial-5', isRelevantToCurrentVersion: true, createdAt: '2026-03-07T15:00:00Z',
  },
  // Low-priority comment for triage demo
  {
    id: 'c-p4-9', deliverableId: 'del-1', author: 'Lisa Anderson', role: 'Subtitle Editor',
    message: 'Minor typo in subtitle at this timecode: "recieve" should be "receive".',
    timestamp: '1 day ago', timecode: '00:11:05', timeInSeconds: 665, workflowType: 'subtitles',
    likes: 0, dislikes: 0, likedBy: [], dislikedBy: [],
    seenBy: [], replies: [],
    visibility: 'public', priority: 'low', status: 'open', commentType: 'timeline',
    createdAt: '2026-03-08T14:00:00Z',
  },
  // Nearby-timecode comments for duplicate detection / proximity grouping demo
  {
    id: 'c-p4-10', deliverableId: 'del-5', author: 'Alex Kim', role: 'Lead Editor',
    message: 'Audio sync is off by 2 frames in this section. The dialogue is late.',
    timestamp: '5 hours ago', timecode: '00:45:10', timeInSeconds: 2710, workflowType: 'editing',
    likes: 1, dislikes: 0, likedBy: ['Emma Wilson'], dislikedBy: [],
    seenBy: [], replies: [],
    visibility: 'public', priority: 'medium', status: 'open', commentType: 'timeline',
    createdAt: '2026-03-09T04:00:00Z',
  },
  {
    id: 'c-p4-11', deliverableId: 'del-5', author: 'Emma Wilson', role: 'Sound Designer',
    message: 'Dialogue sync issue — audio is slightly late around this timecode. Sounds like 2-3 frames.',
    timestamp: '4 hours ago', timecode: '00:45:12', timeInSeconds: 2712, workflowType: 'sound-design',
    likes: 1, dislikes: 0, likedBy: ['Alex Kim'], dislikedBy: [],
    seenBy: [], replies: [],
    visibility: 'public', priority: 'medium', status: 'open', commentType: 'timeline',
    createdAt: '2026-03-09T05:00:00Z',
  },
  {
    id: 'c-p4-12', deliverableId: 'del-5', author: 'Priya Patel', role: 'Colorist',
    message: 'Noticed a slight flicker in the neon sign at this timecode. Might be a rendering artifact.',
    timestamp: '4 hours ago', timecode: '00:45:14', timeInSeconds: 2714, workflowType: 'color',
    likes: 0, dislikes: 0, likedBy: [], dislikedBy: [],
    seenBy: [], replies: [],
    visibility: 'public', priority: 'low', status: 'open', commentType: 'timeline',
    createdAt: '2026-03-09T05:10:00Z',
  },
];

// ─── LocalStorage Persistence ───────────────────────────────────────

const STORAGE_PREFIX = 'postflow-store-';
/**
 * Mock data version — increment when seeded mock data changes to force
 * localStorage to pick up the new values on next page load.
 */
const MOCK_DATA_VERSION = 33; // Restored ChatMember fields (userAvatar, userRole, chatId, joinedAt, isMuted) lost in corruption; added eslint no-explicit-any guard
const MOCK_DATA_VERSION_KEY = `${STORAGE_PREFIX}mock-data-version`;

const STORAGE_KEYS: Record<StoreEvent, string> = {
  projects: `${STORAGE_PREFIX}projects`,
  deliverables: `${STORAGE_PREFIX}deliverables`,
  approvals: `${STORAGE_PREFIX}approvals`,
  notifications: `${STORAGE_PREFIX}notifications`,
  preferences: `${STORAGE_PREFIX}preferences`,
  activity: `${STORAGE_PREFIX}activity`,
  team: `${STORAGE_PREFIX}team`,
  schedule: `${STORAGE_PREFIX}schedule`,
  assets: `${STORAGE_PREFIX}assets`,
  comments: `${STORAGE_PREFIX}comments`,
  messages: `${STORAGE_PREFIX}messages`,
  fileVersions: `${STORAGE_PREFIX}fileVersions`,
  timelineComments: `${STORAGE_PREFIX}timelineComments`,
  externalStorageLinks: `${STORAGE_PREFIX}externalStorageLinks`,
  userAvailability: `${STORAGE_PREFIX}userAvailability`,
  changeRequests: `${STORAGE_PREFIX}changeRequests`,
  invitations: `${STORAGE_PREFIX}invitations`,
  orgTeamMembers: `${STORAGE_PREFIX}orgTeamMembers`,
  customTeams: `${STORAGE_PREFIX}customTeams`,
  featureFlags: `${STORAGE_PREFIX}featureFlags`,
  timelineData: `${STORAGE_PREFIX}timelineData`,
  versionControlAssets: `${STORAGE_PREFIX}versionControlAssets`,
  versions: `${STORAGE_PREFIX}versions`,  // Phase 0: unified versions
  episodes: `${STORAGE_PREFIX}episodes`,     // Phase 1: production hierarchy
  sequences: `${STORAGE_PREFIX}sequences`,   // Phase 1: production hierarchy
  shots: `${STORAGE_PREFIX}shots`,           // Phase 1: production hierarchy
  versionDependencies: `${STORAGE_PREFIX}versionDependencies`,  // Phase 2: dependency graph
  workflowTemplates: `${STORAGE_PREFIX}workflowTemplates`,     // Phase 3: configurable workflow state machine
  workflowLocks: `${STORAGE_PREFIX}workflowLocks`,             // Phase 5: workflow/version locking
  shareLinks: `${STORAGE_PREFIX}shareLinks`,                   // Phase 7: share links & client review
  exportJobs: `${STORAGE_PREFIX}exportJobs`,                   // Phase 8: export job tracking
  deliveryPackages: `${STORAGE_PREFIX}deliveryPackages`,       // Phase 8: delivery pipeline
  eventLog: `${STORAGE_PREFIX}eventLog`,                       // Phase 9: domain event store
  presence: `${STORAGE_PREFIX}presence`,                       // Phase 9: real-time presence (transient)
};

function tryLoadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch { /* corrupted data — ignore */ }
  return null;
}

function trySave(key: string, data: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch { /* quota exceeded — ignore */ }
}

/** Rehydrate Date objects that were serialized as ISO strings */
function rehydrateDates<T extends Record<string, any>>(obj: T, dateKeys: string[]): T {
  for (const key of dateKeys) {
    if (typeof obj[key] === 'string') {
      obj[key] = new Date(obj[key]);
    }
  }
  return obj;
}

// ─── The Store ──────────────────────────────────────────────────────

class AppStore {
  // State
  private _approvals: StoreApproval[] = [
    ...initialApprovals,
    ...initialScheduleApprovals.map(sa => fromScheduleApproval(sa)),
  ];
  private _notifications: AppNotification[] = [...initialNotifications];
  private _activity: ActivityEntry[] = [...initialActivity];
  private _preferences: UserPreferences = { ...defaultPreferences };
  private _teamMembers: TeamMember[] = [...initialTeamMembers];
  private _scheduleTasks: ScheduleTask[] = [...initialScheduleTasks];
  private _assetFolders: StoreAssetFolder[] = [...initialAssetFolders];
  private _assetTags: StoreAssetTag[] = [...initialAssetTags];
  private _comments: StoreComment[] = [...initialComments];
  private _messages: Message[] = [...initialMockMessages];
  private _chats: Chat[] = [...initialMockChats];
  // Phase 0: _workspaceFileVersions, _versionFileVersions, _versionControlAssets REMOVED.
  // Their data lives in _versions. Legacy getters compute from _versions.
  // _timelineComments REMOVED. Merged into _comments at init.
  private _externalStorageLinks: ExternalStorageLink[] = [...initialExternalStorageLinks];
  private _userAvailability: UserAvailability[] = [...initialUserAvailability];
  private _changeRequests: ScheduleChangeRequest[] = [];
  private _actionItems: ActionItem[] = [...initialActionItems];
  private _reviewSessions: ReviewSession[] = [...initialReviewSessions];
  // _scheduleApprovals merged into _approvals with source.type === 'schedule'
  private _invitations: PendingInvitation[] = [...initialInvitations];
  private _orgTeamMembers: OrgTeamMember[] = [...initialOrgTeamMembers];
  private _customTeams: StoreCustomTeam[] = [];
  private _featureFlags: StoreFeatureFlag[] = [...initialFeatureFlags];
  private _timelineData: TimelineData = { ...initialTimelineData };

  // Phase 0: Unified version storage — computed at init from the three legacy arrays
  private _versions: UnifiedVersion[] = [];

  // Phase 1: Production hierarchy
  private _episodes: Episode[] = [...initialEpisodes];
  private _sequences: Sequence[] = [...initialSequences];
  private _shots: Shot[] = [...initialShots];

  // Phase 2: Version dependency graph
  private _versionDependencies: VersionDependency[] = [...initialVersionDependencies];
  private _depGraphVersions: DepGraphVersion[] = INITIAL_DEP_GRAPH_VERSIONS.map(v => ({ ...v }));

  // Phase 3: Configurable workflow templates
  private _workflowTemplates: WorkflowTemplate[] = [...initialWorkflowTemplates];

  // Phase 4: Comment groups for feedback triage
  private _commentGroups: CommentGroup[] = [];

  // Phase 5: Workflow locks (picture lock, manual lock, approval lock)
  private _workflowLocks: WorkflowLock[] = [...initialWorkflowLocks];

  // Phase 7: Share links & client review sessions
  private _shareLinks: ShareLink[] = [];
  private _shareLinkAccessLog: ShareLinkAccess[] = [];
  private _clientReviewSessions: ClientReviewSession[] = [];

  // Phase 8: Export jobs & delivery packages
  private _exportJobs: ExportJob[] = [];
  private _deliveryPackages: DeliveryPackage[] = [];

  // Phase 9: Event log & presence
  private _eventLog: DomainEvent[] = [];
  private _eventSubscriptions: Map<string, EventSubscription> = new Map();
  private _presence: UserPresence[] = [];

  // Current user context (set by AuthContext on login, read by bridge callbacks)
  private _currentUserName: string = '';
  private _currentUserId: string = '';

  // Listeners
  private _listeners: Map<StoreEvent, Set<Listener>> = new Map();

  // Track pending processing timeouts for cleanup (RISK-5 fix)
  private _processingTimeouts: Set<ReturnType<typeof setTimeout>> = new Set();

  constructor() {
    this._hydrateFromStorage();
    this._initUnifiedVersions();
    this._initMergeTimelineComments();
    // Phase 9: Seed historical events from existing store data
    this.seedHistoricalEvents();
  }

  /**
   * Phase 0: Build the unified versions array from the three legacy sources.
   * After this, `_versions` is the single source of truth.
   * Legacy getters compute their shapes from `_versions` using adapters.
   */
  private _initUnifiedVersions(): void {
    // Only init from legacy data if _versions wasn't populated by hydration
    if (this._versions.length > 0) return;

    const versions: UnifiedVersion[] = [];

    // 1. Convert workspace file versions (generic project-level, default to del-1/project-1)
    for (const wfv of initialFileVersions) {
      versions.push(workspaceFileVersionToUnified(wfv, 'del-1', 'project-1'));
    }

    // 2. Convert version-history file versions (default to del-5/project-2 — Night Runner Theatrical)
    const vfvConverted: UnifiedVersion[] = [];
    for (const vfv of initialVersionFileVersions) {
      vfvConverted.push(versionFileVersionToUnified(vfv, 'del-5', 'project-2'));
    }
    // BUG-1 FIX: Mark the highest versionNumber as current
    if (vfvConverted.length > 0) {
      const maxVN = Math.max(...vfvConverted.map(v => v.versionNumber));
      const currentIdx = vfvConverted.findIndex(v => v.versionNumber === maxVN);
      if (currentIdx >= 0) vfvConverted[currentIdx].isCurrentVersion = true;
    }
    versions.push(...vfvConverted);

    // 3. Convert version control assets (each Asset knows its deliverableId/projectId)
    for (const asset of initialVersionControlAssets) {
      versions.push(...assetToUnifiedVersions(asset));
    }

    // Deduplicate by id (workspace and VC assets may overlap if they reference the same deliverable)
    const seen = new Set<string>();
    this._versions = versions.filter(v => {
      if (seen.has(v.id)) return false;
      seen.add(v.id);
      return true;
    });
  }

  /**
   * Phase 0: Merge timeline comments into the main _comments array.
   * After this, _comments is the single source of truth for all comments.
   * The `get timelineComments()` getter computes backward-compat shapes from _comments.
   */
  private _initMergeTimelineComments(): void {
    // Check if timeline comments were already merged (by checking if any comment has commentType 'timeline')
    const hasTimelineComments = this._comments.some(c => c.commentType === 'timeline');
    if (hasTimelineComments) return;

    // Convert workspace TimelineComment[] to StoreComment[] and merge
    const converted = initialTimelineComments.map(tc => timelineCommentToStoreComment(tc));
    this._comments = [...this._comments, ...converted];
  }

  // ─── Subscription ──────────────────────────────────────

  subscribe(event: StoreEvent, listener: Listener): () => void {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event)!.add(listener);
    return () => {
      this._listeners.get(event)?.delete(listener);
    };
  }

  private emit(event: StoreEvent) {
    this._listeners.get(event)?.forEach(fn => fn());
    this._persist(event);
  }

  // ─── Persistence ───────────────────────────────────────

  private _persist(event: StoreEvent) {
    switch (event) {
      case 'projects':
        trySave(STORAGE_KEYS.projects, mockProjects);
        break;
      case 'deliverables':
        trySave(STORAGE_KEYS.deliverables, mockDeliverables);
        break;
      case 'approvals':
        trySave(STORAGE_KEYS.approvals, this._approvals);
        break;
      case 'notifications':
        trySave(STORAGE_KEYS.notifications, this._notifications);
        break;
      case 'preferences':
        trySave(STORAGE_KEYS.preferences, this._preferences);
        break;
      case 'activity':
        trySave(STORAGE_KEYS.activity, this._activity);
        break;
      case 'team':
        trySave(STORAGE_KEYS.team, this._teamMembers);
        break;
      case 'schedule':
        trySave(STORAGE_KEYS.schedule, {
          tasks: this._scheduleTasks,
          actionItems: this._actionItems,
          reviewSessions: this._reviewSessions,
          // scheduleApprovals now persisted via _approvals (source.type === 'schedule')
        });
        break;
      case 'assets':
        trySave(STORAGE_KEYS.assets, { folders: this._assetFolders, tags: this._assetTags });
        break;
      case 'comments':
        trySave(STORAGE_KEYS.comments, this._comments);
        trySave(STORAGE_KEYS.comments + '-groups', this._commentGroups);
        break;
      case 'messages':
        trySave(STORAGE_KEYS.messages, { messages: this._messages, chats: this._chats });
        break;
      case 'fileVersions':
        // Phase 0: file versions now live in _versions — 'versions' case handles persistence
        break;
      case 'timelineComments':
        // Phase 0: timeline comments merged into _comments — 'comments' case handles persistence
        break;
      case 'externalStorageLinks':
        trySave(STORAGE_KEYS.externalStorageLinks, this._externalStorageLinks);
        break;
      case 'userAvailability':
        trySave(STORAGE_KEYS.userAvailability, this._userAvailability);
        break;
      case 'changeRequests':
        trySave(STORAGE_KEYS.changeRequests, this._changeRequests);
        break;
      case 'invitations':
        trySave(STORAGE_KEYS.invitations, this._invitations);
        break;
      case 'orgTeamMembers':
        trySave(STORAGE_KEYS.orgTeamMembers, this._orgTeamMembers);
        break;
      case 'customTeams':
        trySave(STORAGE_KEYS.customTeams, this._customTeams);
        break;
      case 'featureFlags':
        trySave(STORAGE_KEYS.featureFlags, this._featureFlags);
        break;
      case 'timelineData':
        trySave(STORAGE_KEYS.timelineData, this._timelineData);
        break;
      case 'versionControlAssets':
        // Phase 0: VC assets now live in _versions — 'versions' case handles persistence
        break;
      case 'versions':
        trySave(STORAGE_KEYS.versions, this._versions);
        break;
      case 'episodes':
        trySave(STORAGE_KEYS.episodes, this._episodes);
        break;
      case 'sequences':
        trySave(STORAGE_KEYS.sequences, this._sequences);
        break;
      case 'shots':
        trySave(STORAGE_KEYS.shots, this._shots);
        break;
      case 'versionDependencies':
        trySave(STORAGE_KEYS.versionDependencies, {
          dependencies: this._versionDependencies,
          graphVersions: this._depGraphVersions,
        });
        break;
      case 'workflowTemplates':
        trySave(STORAGE_KEYS.workflowTemplates, this._workflowTemplates);
        break;
      case 'workflowLocks':
        trySave(STORAGE_KEYS.workflowLocks, this._workflowLocks);
        break;
      case 'shareLinks':
        trySave(STORAGE_KEYS.shareLinks, {
          links: this._shareLinks,
          accessLog: this._shareLinkAccessLog,
          sessions: this._clientReviewSessions,
        });
        break;
      case 'exportJobs':
        trySave(STORAGE_KEYS.exportJobs, this._exportJobs);
        break;
      case 'deliveryPackages':
        trySave(STORAGE_KEYS.deliveryPackages, this._deliveryPackages);
        break;
      case 'eventLog':
        // Only persist last 500 events to avoid localStorage bloat
        trySave(STORAGE_KEYS.eventLog, this._eventLog.slice(-500));
        break;
      case 'presence':
        // Presence is transient — don't persist
        break;
    }
  }

  private _hydrateFromStorage() {
    // Check mock data version — if changed, clear all cached data so new seeds take effect
    try {
      const savedVersion = parseInt(localStorage.getItem(MOCK_DATA_VERSION_KEY) || '0', 10);
      if (savedVersion < MOCK_DATA_VERSION) {
        // Wipe all postflow store keys so fresh mock data is used
        Object.values(STORAGE_KEYS).forEach(key => {
          try { localStorage.removeItem(key); } catch { /* ignore */ }
        });
        // Also clear workflow status store (separate persistence key)
        try { localStorage.removeItem('postflow-store-workflowStatuses'); } catch { /* ignore */ }
        // Also clear dashboard section state so new sections are open by default
        try { localStorage.removeItem('postflow-dashboard-sections'); } catch { /* ignore */ }
        localStorage.setItem(MOCK_DATA_VERSION_KEY, String(MOCK_DATA_VERSION));
        return; // Skip hydration — use fresh defaults
      }
    } catch { /* ignore */ }

    // Projects & Deliverables live in the external mutable arrays
    const savedProjects = tryLoadJson<Project[]>(STORAGE_KEYS.projects);
    if (savedProjects && savedProjects.length > 0) {
      mockProjects.length = 0;
      savedProjects.forEach(p => mockProjects.push(p));
    }

    const savedDeliverables = tryLoadJson<Deliverable[]>(STORAGE_KEYS.deliverables);
    if (savedDeliverables && savedDeliverables.length > 0) {
      mockDeliverables.length = 0;
      savedDeliverables.forEach(d => mockDeliverables.push(d));
    }

    // Approvals (rehydrate Date fields)
    const savedApprovals = tryLoadJson<StoreApproval[]>(STORAGE_KEYS.approvals);
    if (savedApprovals) {
      this._approvals = savedApprovals.map(a => rehydrateDates(a, ['submittedDate']));
    }

    // Notifications
    const savedNotifications = tryLoadJson<AppNotification[]>(STORAGE_KEYS.notifications);
    if (savedNotifications) {
      this._notifications = savedNotifications.map(n => rehydrateDates(n, ['timestamp']));
    }

    // Activity
    const savedActivity = tryLoadJson<ActivityEntry[]>(STORAGE_KEYS.activity);
    if (savedActivity) {
      this._activity = savedActivity.map(a => rehydrateDates(a, ['timestamp']));
    }

    // Preferences
    const savedPrefs = tryLoadJson<UserPreferences>(STORAGE_KEYS.preferences);
    if (savedPrefs) {
      this._preferences = { ...defaultPreferences, ...savedPrefs };
    }

    // Team
    const savedTeam = tryLoadJson<TeamMember[]>(STORAGE_KEYS.team);
    if (savedTeam) {
      this._teamMembers = savedTeam;
    }

    // Schedule — supports both legacy (plain array) and new (object with sub-arrays) formats
    const savedScheduleRaw = tryLoadJson<ScheduleTask[] | { tasks: ScheduleTask[]; actionItems?: ActionItem[]; reviewSessions?: ReviewSession[]; scheduleApprovals?: ScheduleApproval[] }>(STORAGE_KEYS.schedule);
    if (savedScheduleRaw) {
      if (Array.isArray(savedScheduleRaw)) {
        // Legacy format: plain ScheduleTask[]
        this._scheduleTasks = savedScheduleRaw;
      } else {
        this._scheduleTasks = savedScheduleRaw.tasks || [];
        if (savedScheduleRaw.actionItems) this._actionItems = savedScheduleRaw.actionItems;
        if (savedScheduleRaw.reviewSessions) this._reviewSessions = savedScheduleRaw.reviewSessions;
        // Legacy compat: if old localStorage had scheduleApprovals, merge them into _approvals
        if (savedScheduleRaw.scheduleApprovals) {
          const converted = savedScheduleRaw.scheduleApprovals.map(sa => fromScheduleApproval(sa));
          const existingIds = new Set(this._approvals.map(a => a.id));
          for (const sa of converted) {
            if (!existingIds.has(sa.id)) {
              this._approvals.push(sa);
            }
          }
        }
      }
    }

    // Assets
    const savedAssets = tryLoadJson<{ folders: StoreAssetFolder[]; tags: StoreAssetTag[] }>(STORAGE_KEYS.assets);
    if (savedAssets) {
      this._assetFolders = savedAssets.folders || [];
      this._assetTags = savedAssets.tags || [];
    }

    // Comments
    const savedComments = tryLoadJson<StoreComment[]>(STORAGE_KEYS.comments);
    if (savedComments) {
      this._comments = savedComments;
    }
    // Phase 4: Comment groups
    const savedGroups = tryLoadJson<CommentGroup[]>(STORAGE_KEYS.comments + '-groups');
    if (savedGroups) {
      this._commentGroups = savedGroups;
    }

    // Messages & Chats — merge: keep saved data but also add any NEW mock entries
    const savedMessages = tryLoadJson<{ messages: Message[]; chats: Chat[] }>(STORAGE_KEYS.messages);
    if (savedMessages) {
      const savedMsgIds = new Set((savedMessages.messages || []).map(m => m.id));
      const newMockMsgs = initialMockMessages.filter(m => !savedMsgIds.has(m.id));
      this._messages = [...(savedMessages.messages || []), ...newMockMsgs];

      const savedChatIds = new Set((savedMessages.chats || []).map(c => c.id));
      const newMockChats = initialMockChats.filter(c => !savedChatIds.has(c.id));
      this._chats = [...(savedMessages.chats || []), ...newMockChats];
    }

    // Phase 0: File Versions and Timeline Comments no longer hydrated separately.
    // Versions hydrate from STORAGE_KEYS.versions (below).
    // Timeline comments are merged into STORAGE_KEYS.comments (above).

    // External Storage Links
    const savedStorageLinks = tryLoadJson<ExternalStorageLink[]>(STORAGE_KEYS.externalStorageLinks);
    if (savedStorageLinks) {
      this._externalStorageLinks = savedStorageLinks;
    }

    // User Availability
    const savedAvailability = tryLoadJson<UserAvailability[]>(STORAGE_KEYS.userAvailability);
    if (savedAvailability) {
      this._userAvailability = savedAvailability;
    }

    // Change Requests
    const savedChangeRequests = tryLoadJson<ScheduleChangeRequest[]>(STORAGE_KEYS.changeRequests);
    if (savedChangeRequests) {
      this._changeRequests = savedChangeRequests;
    }

    // Invitations
    const savedInvitations = tryLoadJson<PendingInvitation[]>(STORAGE_KEYS.invitations);
    if (savedInvitations) {
      this._invitations = savedInvitations;
    }

    // Org Team Members
    const savedOrgTeamMembers = tryLoadJson<OrgTeamMember[]>(STORAGE_KEYS.orgTeamMembers);
    if (savedOrgTeamMembers) {
      this._orgTeamMembers = savedOrgTeamMembers;
    }

    // Custom Teams
    const savedCustomTeams = tryLoadJson<StoreCustomTeam[]>(STORAGE_KEYS.customTeams);
    if (savedCustomTeams) {
      this._customTeams = savedCustomTeams;
    }

    // Feature Flags
    const savedFeatureFlags = tryLoadJson<StoreFeatureFlag[]>(STORAGE_KEYS.featureFlags);
    if (savedFeatureFlags) {
      this._featureFlags = savedFeatureFlags;
    }

    // Timeline Data
    const savedTimelineData = tryLoadJson<TimelineData>(STORAGE_KEYS.timelineData);
    if (savedTimelineData) {
      this._timelineData = savedTimelineData;
    }

    // Phase 0: Version Control Assets no longer hydrated separately.
    // They live in _versions and hydrate from STORAGE_KEYS.versions (below).

    // Phase 0: Unified Versions
    const savedVersions = tryLoadJson<UnifiedVersion[]>(STORAGE_KEYS.versions);
    if (savedVersions) {
      this._versions = savedVersions;
    }

    // Phase 1: Production hierarchy
    const savedEpisodes = tryLoadJson<Episode[]>(STORAGE_KEYS.episodes);
    if (savedEpisodes) this._episodes = savedEpisodes;

    const savedSequences = tryLoadJson<Sequence[]>(STORAGE_KEYS.sequences);
    if (savedSequences) this._sequences = savedSequences;

    const savedShots = tryLoadJson<Shot[]>(STORAGE_KEYS.shots);
    if (savedShots) this._shots = savedShots;

    // Phase 2: Version dependencies + synthetic graph versions
    const savedDepsBundle = tryLoadJson<{
      dependencies: VersionDependency[];
      graphVersions: DepGraphVersion[];
    }>(STORAGE_KEYS.versionDependencies);
    if (savedDepsBundle) {
      if (savedDepsBundle.dependencies) this._versionDependencies = savedDepsBundle.dependencies;
      if (savedDepsBundle.graphVersions) this._depGraphVersions = savedDepsBundle.graphVersions;
    } else {
      // Backward compat: older format stored just the dependency array
      const savedDepsLegacy = tryLoadJson<VersionDependency[]>(STORAGE_KEYS.versionDependencies);
      if (Array.isArray(savedDepsLegacy)) this._versionDependencies = savedDepsLegacy;
    }

    // Phase 3: Workflow templates
    const savedTemplates = tryLoadJson<WorkflowTemplate[]>(STORAGE_KEYS.workflowTemplates);
    if (savedTemplates && savedTemplates.length > 0) this._workflowTemplates = savedTemplates;

    // Phase 5: Workflow locks
    const savedLocks = tryLoadJson<WorkflowLock[]>(STORAGE_KEYS.workflowLocks);
    if (savedLocks) this._workflowLocks = savedLocks;

    // Phase 7: Share links & client review
    const savedShareLinks = tryLoadJson<{
      links: ShareLink[];
      accessLog: ShareLinkAccess[];
      sessions: ClientReviewSession[];
    }>(STORAGE_KEYS.shareLinks);
    if (savedShareLinks) {
      this._shareLinks = (savedShareLinks.links || []).map(l =>
        rehydrateDates(l, ['createdAt', 'expiresAt', 'lastViewedAt'])
      );
      this._shareLinkAccessLog = (savedShareLinks.accessLog || []).map(a =>
        rehydrateDates(a, ['accessedAt'])
      );
      this._clientReviewSessions = (savedShareLinks.sessions || []).map(s =>
        rehydrateDates(s, ['startedAt', 'lastActiveAt', 'decisionAt'])
      );
    }

    // Phase 8: Export jobs
    const savedExportJobs = tryLoadJson<ExportJob[]>(STORAGE_KEYS.exportJobs);
    if (savedExportJobs) {
      this._exportJobs = savedExportJobs.map(j => rehydrateDates(j, ['createdAt', 'completedAt']));
    }

    // Phase 8: Delivery packages
    const savedDeliveryPackages = tryLoadJson<DeliveryPackage[]>(STORAGE_KEYS.deliveryPackages);
    if (savedDeliveryPackages) {
      this._deliveryPackages = savedDeliveryPackages.map(p =>
        rehydrateDates(p, ['createdAt', 'updatedAt', 'targetDate', 'deliveredAt'])
      );
    }

    // Phase 9: Event log
    const savedEventLog = tryLoadJson<DomainEvent[]>(STORAGE_KEYS.eventLog);
    if (savedEventLog) {
      this._eventLog = savedEventLog.map(e => rehydrateDates(e, ['timestamp']));
    }
    // Presence is transient — not hydrated
  }

  /**
   * Wipe all persisted data and reload the app to restore initial mock data.
   * Call this to get back to a clean demo state.
   */
  resetAllData() {
    // Clear pending processing timeouts (RISK-5)
    this._processingTimeouts.forEach(id => clearTimeout(id));
    this._processingTimeouts.clear();

    // Clear all persisted store keys
    Object.values(STORAGE_KEYS).forEach(key => {
      try { localStorage.removeItem(key); } catch {}
    });
    // Also clear legacy preferences key and other PostFlow keys
    try {
      localStorage.removeItem('postflow-preferences');
      // Clear any other PostFlow-specific keys
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('postflow-') || key.startsWith('postflow_'))) keysToRemove.push(key);
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
    } catch {}

    // Reload so modules re-initialize with hardcoded mock data
    window.location.reload();
  }

  /** Check whether any persisted data exists */
  hasPersistedData(): boolean {
    return Object.values(STORAGE_KEYS).some(key => {
      try { return localStorage.getItem(key) !== null; } catch { return false; }
    });
  }

  // ─── Current user context (for bridge callbacks) ────────

  get currentUserName(): string { return this._currentUserName; }
  get currentUserId(): string { return this._currentUserId; }

  setCurrentUser(name: string, id: string): void {
    this._currentUserName = name;
    this._currentUserId = id;
  }

  // ─── Projects (delegates to projectHierarchyMockData) ──

  get projects(): Project[] {
    return mockProjects;
  }

  getProjectsByOrg(orgId: string): Project[] {
    // For MVP demo, all projects are org-1. In future, filter by org.
    return mockProjects.filter(p => p.organizationId === orgId);
  }

  getProjectWithDeliverables(projectId: string): ProjectWithDeliverables | undefined {
    const project = mockProjects.find(p => p.id === projectId);
    if (!project) return undefined;
    return {
      ...project,
      deliverables: this.getDeliverablesByProject(projectId),
    };
  }

  createProject(data: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>): Project {
    const newProject: Project = {
      ...data,
      id: `project-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    addProjectToMock(newProject);
    
    this.addActivity({
      type: 'project-created',
      title: `Project "${newProject.name}" created`,
      description: `New ${newProject.type} project created`,
      userId: data.createdBy,
      userName: 'You',
      projectId: newProject.id,
      projectName: newProject.name,
    });

    this.emit('projects');
    return newProject;
  }

  updateProject(projectId: string, updates: Partial<Project>): Project | undefined {
    const updatedProject = updateProjectInMock(projectId, updates);
    if (!updatedProject) return undefined;
    this.emit('projects');
    return updatedProject;
  }

  deleteProject(projectId: string): boolean {
    const removed = removeProjectFromMock(projectId);
    if (!removed) return false;
    // Also remove deliverables for this project from the in-memory mock session.
    // Deliverable persistence remains intentionally unchanged in this MVP slice.
    for (let i = mockDeliverables.length - 1; i >= 0; i--) {
      if (mockDeliverables[i].projectId === projectId) {
        mockDeliverables.splice(i, 1);
      }
    }
    this.emit('projects');
    this.emit('deliverables');
    return true;
  }

  // ─── Deliverables ──────────────────────────────────────

  get deliverables(): Deliverable[] {
    return mockDeliverables;
  }

  getDeliverablesByProject(projectId: string): Deliverable[] {
    return mockDeliverables
      .filter(d => d.projectId === projectId)
      .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
  }

  createDeliverable(data: Omit<Deliverable, 'id' | 'createdAt' | 'updatedAt' | 'lastUpdated'>): Deliverable {
    const newDeliverable: Deliverable = {
      ...data,
      id: `del-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    };
    addDeliverableToMock(newDeliverable);
    
    // Update parent project's deliverable count
    const project = mockProjects.find(p => p.id === data.projectId);
    if (project) {
      project.totalDeliverables = (project.totalDeliverables || 0) + 1;
      project.updatedAt = new Date().toISOString();
      updateProjectInMock(project.id, { totalDeliverables: project.totalDeliverables, updatedAt: project.updatedAt });
    }

    this.addActivity({
      type: 'deliverable-created',
      title: `"${newDeliverable.name}" created`,
      description: `New deliverable added to ${project?.name || 'project'}`,
      userId: data.createdBy,
      userName: 'You',
      projectId: data.projectId,
      projectName: project?.name,
      deliverableId: newDeliverable.id,
      deliverableName: newDeliverable.name,
    });

    this.emit('deliverables');
    this.emit('projects'); // parent project count changed
    return newDeliverable;
  }

  updateDeliverable(deliverableId: string, updates: Partial<Deliverable>): Deliverable | undefined {
    const idx = mockDeliverables.findIndex(d => d.id === deliverableId);
    if (idx === -1) return undefined;
    
    const oldStatus = mockDeliverables[idx].status;
    Object.assign(mockDeliverables[idx], updates, {
      updatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
    });
    persistDeliverableSnapshot(mockDeliverables[idx]);

    // If status changed, update parent project counts and log activity
    if (updates.status && updates.status !== oldStatus) {
      this.recalculateProjectCounts(mockDeliverables[idx].projectId);
      
      const project = mockProjects.find(p => p.id === mockDeliverables[idx].projectId);
      this.addActivity({
        type: 'status-change',
        title: `Status changed to ${updates.status}`,
        description: `${mockDeliverables[idx].name} moved to ${updates.status}`,
        userId: 'current-user',
        userName: 'You',
        projectId: mockDeliverables[idx].projectId,
        projectName: project?.name,
        deliverableId: deliverableId,
        deliverableName: mockDeliverables[idx].name,
      });
    }

    this.emit('deliverables');
    return mockDeliverables[idx];
  }

  deleteDeliverable(deliverableId: string): boolean {
    const idx = mockDeliverables.findIndex(d => d.id === deliverableId);
    if (idx === -1) return false;
    const projectId = mockDeliverables[idx].projectId;
    removeDeliverableFromMock(deliverableId);
    this.recalculateProjectCounts(projectId);
    this.emit('deliverables');
    this.emit('projects');
    return true;
  }

  private recalculateProjectCounts(projectId: string) {
    const project = mockProjects.find(p => p.id === projectId);
    if (!project) return;
    const projectDeliverables = mockDeliverables.filter(d => d.projectId === projectId);
    project.totalDeliverables = projectDeliverables.length;
    project.completedDeliverables = projectDeliverables.filter(
      d => d.status === 'delivered' || d.status === 'final'
    ).length;
    updateProjectInMock(project.id, {
      totalDeliverables: project.totalDeliverables,
      completedDeliverables: project.completedDeliverables,
      updatedAt: new Date().toISOString(),
    });
  }

  // ─── Approvals ─────────────────────────────────────────

  get approvals(): StoreApproval[] {
    return this._approvals;
  }

  getApprovalsByProject(projectId: string): StoreApproval[] {
    return this._approvals.filter(a => a.projectId === projectId);
  }

  getApprovalsByDeliverable(deliverableId: string): StoreApproval[] {
    return this._approvals.filter(a => a.deliverableId === deliverableId);
  }

  getPendingApprovalCount(): number {
    return this._approvals.filter(a => a.status === 'pending').length;
  }

  // ── Approval creation callback (used by workflowBridge to sync schedule) ──
  private _onApprovalCreated: ((approval: StoreApproval) => void) | null = null;

  registerApprovalCreatedCallback(cb: (approval: StoreApproval) => void): void {
    this._onApprovalCreated = cb;
  }

  createApproval(data: Omit<StoreApproval, 'id' | 'submittedDate'>): StoreApproval {
    const approval: StoreApproval = {
      ...data,
      id: `apr-${Date.now()}`,
      submittedDate: new Date(),
    };
    this._approvals = [approval, ...this._approvals];

    // Generate notification
    this.addNotification({
      type: 'approval',
      title: 'New approval request',
      message: `${data.version} submitted for review by ${data.submittedBy}`,
      isImportant: data.priority === 'urgent' || data.priority === 'high',
      projectId: data.projectId,
      projectName: data.projectName,
      deliverableId: data.deliverableId,
      deliverableName: data.deliverableName,
      relatedUser: { name: data.submittedBy },
    });

    this.addActivity({
      type: 'version-upload',
      title: `${data.version} submitted for review`,
      description: `${data.submittedBy} submitted ${data.version} for ${data.deliverableName}`,
      userId: 'current-user',
      userName: data.submittedBy,
      projectId: data.projectId,
      projectName: data.projectName,
      deliverableId: data.deliverableId,
      deliverableName: data.deliverableName,
    });

    this.emit('approvals');

    // Fire cross-domain callback (schedule sync for review tasks)
    if (this._onApprovalCreated) {
      try { this._onApprovalCreated(approval); } catch { /* never break the approval flow */ }
    }

    return approval;
  }

  updateApprovalNotes(approvalId: string, notes: string): boolean {
    const idx = this._approvals.findIndex(a => a.id === approvalId);
    if (idx === -1) return false;
    this._approvals = this._approvals.map((a, i) =>
      i === idx ? { ...a, notes } : a
    );
    this.emit('approvals');
    return true;
  }

  /** Generic patch for any approval fields by id. Used by API-layer delegation, etc. */
  patchApproval(approvalId: string, patch: Partial<StoreApproval>): boolean {
    const idx = this._approvals.findIndex(a => a.id === approvalId);
    if (idx === -1) return false;
    this._approvals = this._approvals.map((a, i) =>
      i === idx ? { ...a, ...patch } : a
    );
    this.emit('approvals');
    return true;
  }

  // ─── V2: Unified Approval Response ─────────────────────
  // Single method — the legacy approveApproval/rejectApproval/requestChangesApproval
  // triad was fully removed in v31 (tombstones removed, zero remaining consumers).
  // Matches by userId (primary) or name (fallback for legacy callers).
  // No silent auto-resolution — if the user isn't a reviewer and no fallback
  // is found, returns { success: false }.

  respondToApproval(
    approvalId: string,
    decision: 'approved' | 'rejected' | 'changes_requested',
    userId: string,
    opts?: { reviewerName?: string; comment?: string },
  ): { success: boolean; approval?: StoreApproval; fullyResolved?: boolean } {
    const idx = this._approvals.findIndex(a => a.id === approvalId);
    if (idx === -1) return { success: false };

    const approval = this._approvals[idx];

    // Find the reviewer: prefer userId match, fall back to name match
    let reviewerIdx = approval.reviewers.findIndex(r => r.userId === userId);
    if (reviewerIdx === -1 && opts?.reviewerName) {
      reviewerIdx = approval.reviewers.findIndex(r => r.name === opts.reviewerName);
    }
    // Last resort for demo/admin: pick first pending reviewer
    if (reviewerIdx === -1) {
      reviewerIdx = approval.reviewers.findIndex(r => r.status === 'pending');
    }
    if (reviewerIdx === -1) return { success: false };

    const updatedReviewers = [...approval.reviewers];
    // Normalize underscore decision to the store's hyphenated ApprovalStatus format
    const storeStatus: ApprovalStatus = decision === 'changes_requested' ? 'changes-requested' : decision as ApprovalStatus;
    updatedReviewers[reviewerIdx] = {
      ...updatedReviewers[reviewerIdx],
      status: storeStatus,
      respondedAt: new Date().toISOString(),
    };

    // Compute new overall status
    let newStatus: ApprovalStatus;
    if (decision === 'rejected') {
      newStatus = 'rejected';
    } else if (decision === 'changes_requested') {
      newStatus = 'changes-requested';
    } else {
      const allApproved = updatedReviewers.every(r => r.status === 'approved');
      newStatus = allApproved ? 'approved' : 'pending';
    }

    const updated: StoreApproval = {
      ...approval,
      status: newStatus,
      reviewers: updatedReviewers,
    };
    this._approvals = this._approvals.map((a, i) => (i === idx ? updated : a));

    const reviewerName = updatedReviewers[reviewerIdx].name;
    const decisionLabel = decision === 'approved' ? 'approved'
      : decision === 'rejected' ? 'rejected'
      : 'requested changes on';

    this.addNotification({
      type: 'approval',
      title: newStatus === 'approved' ? 'Approval granted'
        : newStatus === 'rejected' ? 'Approval rejected'
        : `Reviewer ${decisionLabel}`,
      message: `${reviewerName} ${decisionLabel} ${updated.version} for ${updated.deliverableName}`,
      isImportant: newStatus === 'approved' || newStatus === 'rejected',
      projectId: updated.projectId,
      projectName: updated.projectName,
      deliverableId: updated.deliverableId,
      deliverableName: updated.deliverableName,
      relatedUser: { name: reviewerName },
    });

    if (newStatus === 'approved' || newStatus === 'rejected') {
      this.addActivity({
        type: 'approval-decision',
        title: `${updated.version} ${newStatus}`,
        description: `${reviewerName} ${decisionLabel} ${updated.version} for ${updated.deliverableName}${opts?.comment ? ': ' + opts.comment : ''}`,
        userId,
        userName: reviewerName,
        projectId: updated.projectId,
        projectName: updated.projectName,
        deliverableId: updated.deliverableId,
        deliverableName: updated.deliverableName,
      });
    }

    this.emit('approvals');
    this.emit('notifications');
    return { success: true, approval: updated, fullyResolved: newStatus !== 'pending' };
  }

  // ─── Notifications ─────────────────────────────────────

  get notifications(): AppNotification[] {
    return this._notifications;
  }

  get unreadNotificationCount(): number {
    return this._notifications.filter(n => !n.isRead).length;
  }

  addNotification(data: Omit<AppNotification, 'id' | 'timestamp' | 'isRead'>): AppNotification {
    const notification: AppNotification = {
      ...data,
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date(),
      isRead: false,
    };
    this._notifications = [notification, ...this._notifications];
    this.emit('notifications');
    return notification;
  }

  markNotificationRead(notificationId: string): void {
    const idx = this._notifications.findIndex(n => n.id === notificationId);
    if (idx === -1) return;
    this._notifications = this._notifications.map((n, i) =>
      i === idx ? { ...n, isRead: true } : n
    );
    this.emit('notifications');
  }

  markAllNotificationsRead(): void {
    this._notifications = this._notifications.map(n => ({ ...n, isRead: true }));
    this.emit('notifications');
  }

  deleteNotification(notificationId: string): void {
    this._notifications = this._notifications.filter(n => n.id !== notificationId);
    this.emit('notifications');
  }

  clearAllNotifications(): void {
    this._notifications = [];
    this.emit('notifications');
  }

  // ─── Activity ──────────────────────────────────────────

  get activity(): ActivityEntry[] {
    return this._activity;
  }

  addActivity(data: Omit<ActivityEntry, 'id' | 'timestamp'>): ActivityEntry {
    const entry: ActivityEntry = {
      ...data,
      id: `act-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date(),
    };
    this._activity = [entry, ...this._activity];
    // Keep activity log manageable
    if (this._activity.length > 100) {
      this._activity = this._activity.slice(0, 100);
    }
    this.emit('activity');
    return entry;
  }

  getActivityByProject(projectId: string): ActivityEntry[] {
    return this._activity.filter(a => a.projectId === projectId);
  }

  getActivityByDeliverable(deliverableId: string): ActivityEntry[] {
    return this._activity.filter(a => a.deliverableId === deliverableId);
  }

  // ─── Preferences ───────────────────────────────────────

  get preferences(): UserPreferences {
    return this._preferences;
  }

  updatePreferences(updates: Partial<UserPreferences>): void {
    this._preferences = { ...this._preferences, ...updates };
    // emit() handles persistence via the new system
    this.emit('preferences');
  }

  updateEmailNotificationPref(key: keyof UserPreferences['emailNotifications'], value: boolean): void {
    this._preferences.emailNotifications[key] = value;
    this.emit('preferences');
  }

  updateInAppNotificationPref(key: keyof UserPreferences['inAppNotifications'], value: boolean): void {
    this._preferences.inAppNotifications[key] = value;
    this.emit('preferences');
  }

  loadPreferences(): void {
    // Legacy method — now handled by _hydrateFromStorage() in constructor.
    // Kept for backward compatibility; also checks the legacy key.
    try {
      const saved = localStorage.getItem('postflow-preferences');
      if (saved) {
        const parsed = JSON.parse(saved);
        this._preferences = { ...defaultPreferences, ...parsed };
      }
    } catch {}
  }

  // ─── Team Members ─────────────────────────────────────

  get teamMembers(): TeamMember[] {
    return this._teamMembers;
  }

  getTeamByProject(projectId: string): TeamMember[] {
    return this._teamMembers.filter(m => m.projectId === projectId);
  }

  addTeamMember(data: Omit<TeamMember, 'id' | 'joinedAt' | 'status'>): TeamMember {
    const member: TeamMember = {
      ...data,
      id: `team-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      joinedAt: new Date().toISOString(),
      status: 'active',
    };
    this._teamMembers = [...this._teamMembers, member];
    
    const project = mockProjects.find(p => p.id === data.projectId);
    this.addActivity({
      type: 'team-change',
      title: `${data.name} added to team`,
      description: `${data.name} joined as ${data.role}`,
      userId: 'current-user',
      userName: 'You',
      projectId: data.projectId,
      projectName: project?.name,
    });

    this.emit('team');
    return member;
  }

  updateTeamMember(memberId: string, updates: Partial<TeamMember>): TeamMember | undefined {
    const idx = this._teamMembers.findIndex(m => m.id === memberId);
    if (idx === -1) return undefined;
    const updated = { ...this._teamMembers[idx], ...updates };
    this._teamMembers = this._teamMembers.map((m, i) => i === idx ? updated : m);
    this.emit('team');
    return updated;
  }

  removeTeamMember(memberId: string): boolean {
    const idx = this._teamMembers.findIndex(m => m.id === memberId);
    if (idx === -1) return false;
    const member = this._teamMembers[idx];
    this._teamMembers = this._teamMembers.filter((_, i) => i !== idx);

    const project = mockProjects.find(p => p.id === member.projectId);
    this.addActivity({
      type: 'team-change',
      title: `${member.name} removed from team`,
      description: `${member.name} (${member.role}) was removed`,
      userId: 'current-user',
      userName: 'You',
      projectId: member.projectId,
      projectName: project?.name,
    });

    this.emit('team');
    return true;
  }

  // ──��� Schedule Tasks ────────────────────────────────────

  get scheduleTasks(): ScheduleTask[] {
    return this._scheduleTasks;
  }

  getScheduleByProject(projectId: string): ScheduleTask[] {
    return this._scheduleTasks.filter(t => t.projectId === projectId);
  }

  getScheduleByDeliverable(deliverableId: string): ScheduleTask[] {
    return this._scheduleTasks.filter(t => t.deliverableId === deliverableId);
  }

  getMilestonesByProject(projectId: string): ScheduleTask[] {
    return this._scheduleTasks.filter(t => t.projectId === projectId && t.isMilestone);
  }

  createScheduleTask(data: Omit<ScheduleTask, 'id'>): ScheduleTask {
    const task: ScheduleTask = {
      ...data,
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      createdAt: data.createdAt || new Date().toISOString(),
    };
    this._scheduleTasks = [...this._scheduleTasks, task];

    // Activity log: task created
    const project = mockProjects.find(p => p.id === task.projectId);
    const deliverable = task.deliverableId ? mockDeliverables.find(d => d.id === task.deliverableId) : undefined;
    const sourceLabel = task.sourceType && task.sourceType !== 'manual' ? ` (via ${task.sourceType})` : '';
    this.addActivity({
      type: 'task-created',
      title: `Task "${task.title}" created${sourceLabel}`,
      description: task.isMilestone
        ? `New milestone added to ${project?.name || 'project'}`
        : `New ${task.workflowType || ''} task assigned${task.assignedTo?.length ? ` to ${task.assignedTo.length} member(s)` : ''}`,
      userId: task.createdBy || 'current-user',
      userName: 'You',
      projectId: task.projectId,
      projectName: project?.name,
      deliverableId: task.deliverableId,
      deliverableName: deliverable?.name,
      metadata: {
        taskId: task.id,
        priority: task.priority,
        sourceType: task.sourceType,
        workflowType: task.workflowType,
      },
    });

    this.emit('schedule');
    return task;
  }

  updateScheduleTask(taskId: string, updates: Partial<ScheduleTask>): ScheduleTask | undefined {
    const idx = this._scheduleTasks.findIndex(t => t.id === taskId);
    if (idx === -1) return undefined;
    const previous = this._scheduleTasks[idx];
    const updated = { ...previous, ...updates, updatedAt: new Date().toISOString() };
    this._scheduleTasks = this._scheduleTasks.map((t, i) => i === idx ? updated : t);

    const project = mockProjects.find(p => p.id === updated.projectId);
    const deliverable = updated.deliverableId ? mockDeliverables.find(d => d.id === updated.deliverableId) : undefined;

    // Activity log: task completed (status changed to 'completed')
    if (updates.status === 'completed' && previous.status !== 'completed') {
      updated.completedAt = updated.completedAt || new Date().toISOString();
      this._scheduleTasks = this._scheduleTasks.map((t, i) => i === idx ? updated : t);
      this.addActivity({
        type: 'task-completed',
        title: `Task "${updated.title}" completed`,
        description: `${updated.workflowType || 'Task'} finished at ${updated.progress ?? 100}% progress`,
        userId: 'current-user',
        userName: 'You',
        projectId: updated.projectId,
        projectName: project?.name,
        deliverableId: updated.deliverableId,
        deliverableName: deliverable?.name,
        metadata: {
          taskId: updated.id,
          previousStatus: previous.status,
          workflowType: updated.workflowType,
          completedAt: updated.completedAt,
        },
      });
    }
    // Activity log: task status changed (non-completion)
    else if (updates.status && updates.status !== previous.status) {
      this.addActivity({
        type: 'task-status-changed',
        title: `Task "${updated.title}" → ${updates.status.replace(/-/g, ' ')}`,
        description: `Status changed from ${previous.status.replace(/-/g, ' ')} to ${updates.status.replace(/-/g, ' ')}`,
        userId: 'current-user',
        userName: 'You',
        projectId: updated.projectId,
        projectName: project?.name,
        deliverableId: updated.deliverableId,
        deliverableName: deliverable?.name,
        metadata: {
          taskId: updated.id,
          previousStatus: previous.status,
          newStatus: updates.status,
          workflowType: updated.workflowType,
        },
      });
    }
    // Activity log: general task update (non-status changes — priority, assignees, dates, etc.)
    else if (!updates.status) {
      const changeDescriptions: string[] = [];
      if (updates.priority && updates.priority !== previous.priority) changeDescriptions.push(`priority → ${updates.priority}`);
      if (updates.assignedTo) changeDescriptions.push('assignees updated');
      if (updates.startDate || updates.endDate) changeDescriptions.push('dates adjusted');
      if (updates.progress !== undefined && updates.progress !== previous.progress) changeDescriptions.push(`progress → ${updates.progress}%`);
      if (changeDescriptions.length > 0) {
        this.addActivity({
          type: 'task-updated',
          title: `Task "${updated.title}" updated`,
          description: changeDescriptions.join(', '),
          userId: 'current-user',
          userName: 'You',
          projectId: updated.projectId,
          projectName: project?.name,
          deliverableId: updated.deliverableId,
          deliverableName: deliverable?.name,
          metadata: {
            taskId: updated.id,
            changes: changeDescriptions,
            workflowType: updated.workflowType,
          },
        });
      }
    }

    this.emit('schedule');
    return updated;
  }

  deleteScheduleTask(taskId: string): boolean {
    const task = this._scheduleTasks.find(t => t.id === taskId);
    const len = this._scheduleTasks.length;
    this._scheduleTasks = this._scheduleTasks.filter(t => t.id !== taskId);
    if (this._scheduleTasks.length === len) return false;

    // Activity log: task deleted
    if (task) {
      const project = mockProjects.find(p => p.id === task.projectId);
      const deliverable = task.deliverableId ? mockDeliverables.find(d => d.id === task.deliverableId) : undefined;
      this.addActivity({
        type: 'task-deleted',
        title: `Task "${task.title}" deleted`,
        description: `${task.workflowType || 'Task'} removed from schedule (was ${task.status.replace(/-/g, ' ')}, ${task.progress}% complete)`,
        userId: 'current-user',
        userName: 'You',
        projectId: task.projectId,
        projectName: project?.name,
        deliverableId: task.deliverableId,
        deliverableName: deliverable?.name,
        metadata: {
          taskId: task.id,
          deletedStatus: task.status,
          deletedProgress: task.progress,
          workflowType: task.workflowType,
        },
      });
    }

    this.emit('schedule');
    return true;
  }

  // ─── Assets ────────────────────────────────────────────

  get assetFolders(): StoreAssetFolder[] {
    return this._assetFolders;
  }

  get assetTags(): StoreAssetTag[] {
    return this._assetTags;
  }

  getAssetFoldersByProject(projectId: string): StoreAssetFolder[] {
    return this._assetFolders.filter(f => f.projectId === projectId);
  }

  getAssetTagsByProject(projectId: string): StoreAssetTag[] {
    return this._assetTags.filter(t => t.projectId === projectId);
  }

  createAssetFolder(data: Omit<StoreAssetFolder, 'id' | 'createdAt' | 'updatedAt'>): StoreAssetFolder {
    const folder: StoreAssetFolder = {
      ...data,
      id: `folder-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this._assetFolders = [...this._assetFolders, folder];
    this.emit('assets');
    return folder;
  }

  updateAssetFolder(folderId: string, updates: Partial<StoreAssetFolder>): StoreAssetFolder | undefined {
    const idx = this._assetFolders.findIndex(f => f.id === folderId);
    if (idx === -1) return undefined;
    const updated = { ...this._assetFolders[idx], ...updates, updatedAt: new Date().toISOString() };
    this._assetFolders = this._assetFolders.map((f, i) => i === idx ? updated : f);
    this.emit('assets');
    return updated;
  }

  deleteAssetFolder(folderId: string): boolean {
    const len = this._assetFolders.length;
    this._assetFolders = this._assetFolders.filter(f => f.id !== folderId);
    if (this._assetFolders.length === len) return false;
    this.emit('assets');
    return true;
  }

  createAssetTag(data: Omit<StoreAssetTag, 'id' | 'createdAt'>): StoreAssetTag {
    const tag: StoreAssetTag = {
      ...data,
      id: `tag-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    this._assetTags = [...this._assetTags, tag];
    this.emit('assets');
    return tag;
  }

  deleteAssetTag(tagId: string): boolean {
    const len = this._assetTags.length;
    this._assetTags = this._assetTags.filter(t => t.id !== tagId);
    if (this._assetTags.length === len) return false;
    this.emit('assets');
    return true;
  }

  updateAssetTag(tagId: string, updates: Partial<Pick<StoreAssetTag, 'name' | 'color'>>): StoreAssetTag | undefined {
    const idx = this._assetTags.findIndex(t => t.id === tagId);
    if (idx === -1) return undefined;
    this._assetTags = this._assetTags.map((t, i) =>
      i === idx ? { ...t, ...updates } : t
    );
    this.emit('assets');
    return this._assetTags[idx];
  }

  // ─── Comments ──────────────────────────────────────────

  get comments(): StoreComment[] {
    return this._comments;
  }

  getCommentsByWorkflow(workflowType?: string): StoreComment[] {
    if (!workflowType) return this._comments;
    return this._comments.filter(c => !c.workflowType || c.workflowType === workflowType);
  }

  getCommentsByDeliverable(deliverableId: string): StoreComment[] {
    return this._comments.filter(c => c.deliverableId === deliverableId);
  }

  addComment(data: Omit<StoreComment, 'id'>): StoreComment {
    const comment: StoreComment = {
      ...data,
      id: `c-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    };
    this._comments = [comment, ...this._comments];
    this.emit('comments');
    return comment;
  }

  addReply(commentId: string, reply: Omit<StoreComment, 'id'>): StoreComment | undefined {
    const idx = this._comments.findIndex(c => c.id === commentId);
    if (idx === -1) return undefined;
    const comment = this._comments[idx];
    const newReply: StoreComment = {
      ...reply,
      id: `${commentId}r${(comment.replies?.length || 0) + 1}-${Date.now()}`,
      parentId: commentId,
    };
    const updatedComment = {
      ...comment,
      replies: [...(comment.replies || []), newReply],
    };
    this._comments = this._comments.map((c, i) => i === idx ? updatedComment : c);
    this.emit('comments');
    return newReply;
  }

  // ── Immutable comment updater (handles both top-level and reply targets) ──
  private _updateCommentOrReply(
    commentId: string,
    isReply: boolean,
    parentId: string | undefined,
    updater: (target: StoreComment) => StoreComment
  ): boolean {
    if (isReply && parentId) {
      const parentIdx = this._comments.findIndex(c => c.id === parentId);
      if (parentIdx === -1) return false;
      const parent = this._comments[parentIdx];
      const replyIdx = parent.replies?.findIndex(r => r.id === commentId) ?? -1;
      if (replyIdx === -1 || !parent.replies) return false;
      const updatedReplies = parent.replies.map((r, i) => i === replyIdx ? updater(r) : r);
      this._comments = this._comments.map((c, i) =>
        i === parentIdx ? { ...c, replies: updatedReplies } : c
      );
    } else {
      const idx = this._comments.findIndex(c => c.id === commentId);
      if (idx === -1) return false;
      this._comments = this._comments.map((c, i) => i === idx ? updater(c) : c);
    }
    return true;
  }

  toggleCommentLike(commentId: string, userName: string, isReply = false, parentId?: string): void {
    const ok = this._updateCommentOrReply(commentId, isReply, parentId, (target) => {
      const hasLiked = target.likedBy?.includes(userName);
      const hasDisliked = target.dislikedBy?.includes(userName);
      return {
        ...target,
        likes: hasLiked ? target.likes - 1 : target.likes + 1,
        likedBy: hasLiked
          ? target.likedBy?.filter(u => u !== userName)
          : [...(target.likedBy || []), userName],
        dislikes: hasDisliked ? target.dislikes - 1 : target.dislikes,
        dislikedBy: hasDisliked
          ? target.dislikedBy?.filter(u => u !== userName)
          : target.dislikedBy,
      };
    });
    if (ok) this.emit('comments');
  }

  toggleCommentDislike(commentId: string, userName: string, isReply = false, parentId?: string): void {
    const ok = this._updateCommentOrReply(commentId, isReply, parentId, (target) => {
      const hasLiked = target.likedBy?.includes(userName);
      const hasDisliked = target.dislikedBy?.includes(userName);
      return {
        ...target,
        dislikes: hasDisliked ? target.dislikes - 1 : target.dislikes + 1,
        dislikedBy: hasDisliked
          ? target.dislikedBy?.filter(u => u !== userName)
          : [...(target.dislikedBy || []), userName],
        likes: hasLiked ? target.likes - 1 : target.likes,
        likedBy: hasLiked
          ? target.likedBy?.filter(u => u !== userName)
          : target.likedBy,
      };
    });
    if (ok) this.emit('comments');
  }

  resolveComment(commentId: string): void {
    const idx = this._comments.findIndex(c => c.id === commentId);
    if (idx === -1) return;
    this._comments = this._comments.map((c, i) =>
      i === idx ? { ...c, resolved: !c.resolved } : c
    );
    this.emit('comments');
  }

  voteOnPoll(commentId: string, optionId: string, userName: string): void {
    const idx = this._comments.findIndex(c => c.id === commentId);
    if (idx === -1) return;
    const comment = this._comments[idx];
    if (!comment.pollOptions) return;

    const updatedOptions = comment.pollOptions.map(opt => {
      const hadVote = opt.votedBy.includes(userName);
      const isTarget = opt.id === optionId;
      if (hadVote && !isTarget) {
        // Remove old vote
        return { ...opt, votes: opt.votes - 1, votedBy: opt.votedBy.filter(u => u !== userName) };
      }
      if (hadVote && isTarget) {
        // Remove existing vote from same option (toggle off)
        return { ...opt, votes: opt.votes - 1, votedBy: opt.votedBy.filter(u => u !== userName) };
      }
      if (!hadVote && isTarget) {
        // Add new vote
        return { ...opt, votes: opt.votes + 1, votedBy: [...opt.votedBy, userName] };
      }
      return opt;
    });

    this._comments = this._comments.map((c, i) =>
      i === idx ? { ...c, pollOptions: updatedOptions } : c
    );
    this.emit('comments');
  }

  deleteComment(commentId: string): boolean {
    const len = this._comments.length;
    // Also remove from replies
    this._comments = this._comments
      .filter(c => c.id !== commentId)
      .map(c => c.replies
        ? { ...c, replies: c.replies.filter(r => r.id !== commentId) }
        : c
      );
    if (this._comments.length === len) return false;
    this.emit('comments');
    this._persist('comments');
    return true;
  }

  updateComments(comments: StoreComment[]): void {
    this._comments = comments;
    this.emit('comments');
  }

  // ─── Phase 4: Comment System Enhancements ──────────────

  /** 4.1.1 Update comment visibility */
  updateCommentVisibility(commentId: string, visibility: 'public' | 'internal' | 'department', department?: string): boolean {
    const idx = this._comments.findIndex(c => c.id === commentId);
    if (idx === -1) return false;
    this._comments = this._comments.map((c, i) =>
      i === idx ? { ...c, visibility, department: visibility === 'department' ? department : c.department } : c
    );
    this.emit('comments');
    this._persist('comments');
    return true;
  }

  /** 4.1.1 Update comment priority */
  updateCommentPriority(commentId: string, priority: 'low' | 'medium' | 'high' | 'critical'): boolean {
    const idx = this._comments.findIndex(c => c.id === commentId);
    if (idx === -1) return false;
    this._comments = this._comments.map((c, i) =>
      i === idx ? { ...c, priority } : c
    );
    this.emit('comments');
    this._persist('comments');
    return true;
  }

  /** 4.1.1 Update comment status (open/in-progress/resolved/ignored) */
  updateCommentStatus(commentId: string, status: 'open' | 'in-progress' | 'resolved' | 'ignored', resolvedBy?: string): boolean {
    const idx = this._comments.findIndex(c => c.id === commentId);
    if (idx === -1) return false;
    const isResolved = status === 'resolved';
    this._comments = this._comments.map((c, i) =>
      i === idx ? {
        ...c,
        status,
        resolved: isResolved,
        resolvedBy: isResolved ? (resolvedBy || c.resolvedBy) : undefined,
        resolvedAt: isResolved ? new Date().toISOString() : undefined,
      } : c
    );
    this.emit('comments');
    this._persist('comments');
    return true;
  }

  /** 4.1.2 Update feedback gate status for a client comment */
  updateFeedbackGateStatus(commentId: string, gateStatus: 'draft' | 'reviewed' | 'published', reviewedBy?: string): boolean {
    const idx = this._comments.findIndex(c => c.id === commentId);
    if (idx === -1) return false;
    this._comments = this._comments.map((c, i) =>
      i === idx ? {
        ...c,
        feedbackGateStatus: gateStatus,
        reviewedBy: gateStatus !== 'draft' ? reviewedBy : undefined,
        reviewedAt: gateStatus !== 'draft' ? new Date().toISOString() : undefined,
      } : c
    );
    this.emit('comments');
    this._persist('comments');
    return true;
  }

  /** 4.1.2 Get client comments pending review (feedbackGateStatus === 'draft') */
  getClientFeedbackPending(deliverableId?: string): StoreComment[] {
    return this._comments.filter(c => {
      if (c.feedbackGateStatus !== 'draft') return false;
      if (deliverableId && c.deliverableId !== deliverableId) return false;
      return true;
    });
  }

  /** 4.1.2 Get published client feedback */
  getPublishedClientFeedback(deliverableId?: string): StoreComment[] {
    return this._comments.filter(c => {
      if (c.feedbackGateStatus !== 'published') return false;
      if (deliverableId && c.deliverableId !== deliverableId) return false;
      return true;
    });
  }

  /** 4.1.3 Group comments together */
  createCommentGroup(group: Omit<CommentGroup, 'id'>): CommentGroup {
    const newGroup: CommentGroup = {
      ...group,
      id: `cg-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    };
    this._commentGroups = [...this._commentGroups, newGroup];
    // Tag each comment with the groupId
    const idSet = new Set(group.commentIds);
    this._comments = this._comments.map(c =>
      idSet.has(c.id) ? { ...c, groupId: newGroup.id } : c
    );
    this.emit('comments');
    this._persist('comments');
    return newGroup;
  }

  /** 4.1.3 Remove a comment from its group */
  removeCommentFromGroup(commentId: string): boolean {
    const idx = this._comments.findIndex(c => c.id === commentId);
    if (idx === -1) return false;
    const groupId = this._comments[idx].groupId;
    this._comments = this._comments.map((c, i) =>
      i === idx ? { ...c, groupId: undefined } : c
    );
    // Remove from group's commentIds
    if (groupId) {
      this._commentGroups = this._commentGroups.map(g =>
        g.id === groupId ? { ...g, commentIds: g.commentIds.filter(id => id !== commentId) } : g
      ).filter(g => g.commentIds.length > 0); // remove empty groups
    }
    this.emit('comments');
    this._persist('comments');
    return true;
  }

  /** 4.1.3 Get all comment groups for a deliverable */
  getCommentGroups(deliverableId?: string): CommentGroup[] {
    if (!deliverableId) return this._commentGroups;
    return this._commentGroups.filter(g => g.deliverableId === deliverableId);
  }

  /** 4.1.3 Auto-group by timecode proximity */
  autoGroupByTimecodeProximity(deliverableId: string, thresholdSeconds: number = 5, createdBy: string = 'system'): CommentGroup[] {
    const comments = this._comments
      .filter(c => c.deliverableId === deliverableId && c.timeInSeconds != null && !c.groupId)
      .sort((a, b) => (a.timeInSeconds || 0) - (b.timeInSeconds || 0));

    const groups: CommentGroup[] = [];
    let currentBucket: StoreComment[] = [];

    for (const comment of comments) {
      if (currentBucket.length === 0) {
        currentBucket.push(comment);
      } else {
        const lastTime = currentBucket[currentBucket.length - 1].timeInSeconds || 0;
        const thisTime = comment.timeInSeconds || 0;
        if (thisTime - lastTime <= thresholdSeconds) {
          currentBucket.push(comment);
        } else {
          if (currentBucket.length >= 2) {
            const startTC = currentBucket[0].timecode || `${Math.floor((currentBucket[0].timeInSeconds || 0) / 60)}:${String(Math.floor((currentBucket[0].timeInSeconds || 0) % 60)).padStart(2, '0')}`;
            groups.push(this.createCommentGroup({
              deliverableId,
              name: `Notes near ${startTC}`,
              commentIds: currentBucket.map(c => c.id),
              createdBy,
              createdAt: new Date().toISOString(),
              groupType: 'timecode-proximity',
            }));
          }
          currentBucket = [comment];
        }
      }
    }
    // Final bucket
    if (currentBucket.length >= 2) {
      const startTC = currentBucket[0].timecode || `${Math.floor((currentBucket[0].timeInSeconds || 0) / 60)}:${String(Math.floor((currentBucket[0].timeInSeconds || 0) % 60)).padStart(2, '0')}`;
      groups.push(this.createCommentGroup({
        deliverableId,
        name: `Notes near ${startTC}`,
        commentIds: currentBucket.map(c => c.id),
        createdBy,
        createdAt: new Date().toISOString(),
        groupType: 'timecode-proximity',
      }));
    }
    return groups;
  }

  /** 4.1.3 Find duplicate/similar comments within timecode range */
  findDuplicateComments(deliverableId: string, timecodeRangeSeconds: number = 10): DuplicateCommentGroup[] {
    const comments = this._comments
      .filter(c => c.deliverableId === deliverableId && c.timeInSeconds != null)
      .sort((a, b) => (a.timeInSeconds || 0) - (b.timeInSeconds || 0));

    const duplicates: DuplicateCommentGroup[] = [];
    const processed = new Set<string>();

    for (let i = 0; i < comments.length; i++) {
      if (processed.has(comments[i].id)) continue;
      const group: string[] = [];
      const baseMsg = comments[i].message.toLowerCase().trim();
      const baseTime = comments[i].timeInSeconds || 0;

      for (let j = i + 1; j < comments.length; j++) {
        if (processed.has(comments[j].id)) continue;
        const otherTime = comments[j].timeInSeconds || 0;
        if (otherTime - baseTime > timecodeRangeSeconds) break;

        const otherMsg = comments[j].message.toLowerCase().trim();
        // Simple word overlap similarity
        const baseWords = new Set(baseMsg.split(/\s+/));
        const otherWords = new Set(otherMsg.split(/\s+/));
        const intersection = [...baseWords].filter(w => otherWords.has(w)).length;
        const union = new Set([...baseWords, ...otherWords]).size;
        const similarity = union > 0 ? intersection / union : 0;

        if (similarity >= 0.5) {
          group.push(comments[j].id);
          processed.add(comments[j].id);
        }
      }

      if (group.length > 0) {
        processed.add(comments[i].id);
        const allTimes = [baseTime, ...group.map(id => {
          const c = comments.find(cc => cc.id === id);
          return c?.timeInSeconds || 0;
        })];
        duplicates.push({
          representativeId: comments[i].id,
          duplicateIds: group,
          similarity: 0.75,
          timecodeRange: { start: Math.min(...allTimes), end: Math.max(...allTimes) },
        });
      }
    }
    return duplicates;
  }

  /** 4.1.3 Bulk convert comments to schedule tasks */
  bulkConvertCommentsToTasks(commentIds: string[], assigneeId: string, deliverableId: string, projectId: string): string[] {
    const taskIds: string[] = [];
    for (const commentId of commentIds) {
      const comment = this._comments.find(c => c.id === commentId);
      if (!comment) continue;

      const taskId = `task-fc-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const task: ScheduleTask = {
        id: taskId,
        projectId,
        title: comment.message.length > 80 ? comment.message.substring(0, 80) + '...' : comment.message,
        description: `From comment by ${comment.author}${comment.timecode ? ` at ${comment.timecode}` : ''}: ${comment.message}`,
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: 'not-started',
        priority: (comment.priority as ScheduleTaskPriority) || 'medium',
        assignedTo: assigneeId ? [assigneeId] : [],
        progress: 0,
        isMilestone: false,
        deliverableId,
        workflowType: comment.workflowType,
      };
      this._scheduleTasks = [...this._scheduleTasks, task];
      taskIds.push(taskId);

      // Mark the comment as resolved with link
      this.updateCommentStatus(commentId, 'in-progress', this._currentUserName);
    }
    if (taskIds.length > 0) {
      this.emit('schedule');
      this._persist('schedule');
    }
    return taskIds;
  }

  /** 4.1.4 Carry forward unresolved comments from one version to another */
  carryForwardComments(fromVersionId: string, toVersionId: string, maxDurationSeconds?: number): CommentCarryForwardResult {
    const unresolvedComments = this._comments.filter(c =>
      c.versionId === fromVersionId && !c.resolved && c.status !== 'resolved' && c.status !== 'ignored'
    );

    const migrated: string[] = [];
    const skipped: string[] = [];

    for (const comment of unresolvedComments) {
      const hasTimecode = comment.timeInSeconds != null;
      const inRange = !hasTimecode || !maxDurationSeconds || (comment.timeInSeconds! <= maxDurationSeconds);

      if (inRange) {
        // Create migrated copy on new version
        const migratedComment: StoreComment = {
          ...comment,
          id: `c-mig-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          versionId: toVersionId,
          migratedFromVersionId: fromVersionId,
          isRelevantToCurrentVersion: true,
          timestamp: 'Migrated',
          createdAt: new Date().toISOString(),
        };
        this._comments = [...this._comments, migratedComment];

        // Update original to note migration
        this._comments = this._comments.map(c =>
          c.id === comment.id ? {
            ...c,
            migratedToVersionIds: [...(c.migratedToVersionIds || []), toVersionId],
            isRelevantToCurrentVersion: false,
          } : c
        );
        migrated.push(comment.id);
      } else {
        // Mark as not relevant
        this._comments = this._comments.map(c =>
          c.id === comment.id ? { ...c, isRelevantToCurrentVersion: false } : c
        );
        skipped.push(comment.id);
      }
    }

    if (migrated.length > 0 || skipped.length > 0) {
      this.emit('comments');
      this._persist('comments');
    }

    return {
      migratedCount: migrated.length,
      skippedCount: skipped.length,
      migratedCommentIds: migrated,
      skippedCommentIds: skipped,
    };
  }

  /** 4.1.5 Compute comment heatmap for a deliverable/version */
  getCommentHeatmap(deliverableId: string, versionId?: string, bucketSizeSeconds: number = 10, totalDurationSeconds: number = 300): CommentHeatmapBucket[] {
    const comments = this._comments.filter(c => {
      if (c.deliverableId !== deliverableId) return false;
      if (versionId && c.versionId !== versionId) return false;
      return c.timeInSeconds != null;
    });

    const bucketCount = Math.ceil(totalDurationSeconds / bucketSizeSeconds);
    const buckets: CommentHeatmapBucket[] = [];

    for (let i = 0; i < bucketCount; i++) {
      const startSec = i * bucketSizeSeconds;
      const endSec = (i + 1) * bucketSizeSeconds;
      const matching = comments.filter(c => c.timeInSeconds! >= startSec && c.timeInSeconds! < endSec);
      buckets.push({
        startSeconds: startSec,
        endSeconds: endSec,
        count: matching.length,
        density: 0,
        commentIds: matching.map(c => c.id),
      });
    }

    // Normalize density
    const maxCount = Math.max(...buckets.map(b => b.count), 1);
    for (const bucket of buckets) {
      bucket.density = bucket.count / maxCount;
    }

    return buckets;
  }

  /** 4.1.4 Get comments by version */
  getCommentsByVersion(versionId: string): StoreComment[] {
    return this._comments.filter(c => c.versionId === versionId);
  }

  // ─── Messages & Chats ──────────────────────────────────

  get messages(): Message[] {
    return this._messages;
  }

  get chats(): Chat[] {
    return this._chats;
  }

  getMessagesByChat(chatId: string): Message[] {
    return this._messages.filter(m => m.chatId === chatId);
  }

  addMessage(message: Message): Message {
    this._messages = [...this._messages, message];
    this.emit('messages');
    return message;
  }

  addChat(chat: Chat): Chat {
    this._chats = [chat, ...this._chats];
    this.emit('messages');
    return chat;
  }

  updateChat(chatId: string, updates: Partial<Chat>): Chat | undefined {
    const idx = this._chats.findIndex(c => c.id === chatId);
    if (idx === -1) return undefined;
    const updated = { ...this._chats[idx], ...updates };
    this._chats = this._chats.map((c, i) => i === idx ? updated : c);
    this.emit('messages');
    return updated;
  }

  updateMessage(messageId: string, updates: Partial<Message>): Message | undefined {
    const idx = this._messages.findIndex(m => m.id === messageId);
    if (idx === -1) return undefined;
    const updated = { ...this._messages[idx], ...updates };
    this._messages = this._messages.map((m, i) => i === idx ? updated : m);
    this.emit('messages');
    return updated;
  }

  setMessages(messages: Message[]): void {
    this._messages = messages;
    this.emit('messages');
  }

  setChats(chats: Chat[]): void {
    this._chats = chats;
    this.emit('messages');
  }

  // ─── Workspace File Versions (COMPUTED from _versions — Phase 0) ─

  get workspaceFileVersions(): WorkspaceFileVersion[] {
    return this._versions
      .filter(v => v.deliverableId === 'del-1' && v.projectId === 'project-1')
      .map(unifiedToWorkspaceFileVersion);
  }

  updateWorkspaceFileVersions(versions: WorkspaceFileVersion[]): void {
    const otherVersions = this._versions.filter(v => !(v.deliverableId === 'del-1' && v.projectId === 'project-1'));
    const unified = versions.map(v => workspaceFileVersionToUnified(v, 'del-1', 'project-1'));
    this._versions = [...otherVersions, ...unified];
    this._emitVersionEvents();
  }

  // ─── Version History File Versions (COMPUTED from _versions — Phase 0) ─

  get versionFileVersions(): VersionFileVersion[] {
    return this._versions
      .filter(v => v.deliverableId === 'del-5' && v.projectId === 'project-2')
      .map(unifiedToVersionFileVersion);
  }

  setVersionFileVersions(versions: VersionFileVersion[]): void {
    const otherVersions = this._versions.filter(v => !(v.deliverableId === 'del-5' && v.projectId === 'project-2'));
    const unified = versions.map(v => versionFileVersionToUnified(v, 'del-5', 'project-2'));
    if (unified.length > 0) {
      const maxVN = Math.max(...unified.map(u => u.versionNumber));
      unified.forEach(u => { u.isCurrentVersion = u.versionNumber === maxVN; });
    }
    this._versions = [...otherVersions, ...unified];
    this._emitVersionEvents();
  }

  addVersionFileVersion(version: VersionFileVersion): void {
    const unified = versionFileVersionToUnified(version, 'del-5', 'project-2');
    unified.isCurrentVersion = true;
    this._versions = this._versions.map(v =>
      v.deliverableId === 'del-5' && v.projectId === 'project-2' && v.isCurrentVersion
        ? { ...v, isCurrentVersion: false }
        : v
    );
    this._versions = [unified, ...this._versions];
    this._emitVersionEvents();
  }

  updateVersionFileVersion(versionId: string, updates: Partial<VersionFileVersion>): VersionFileVersion | undefined {
    const idx = this._versions.findIndex(v => v.id === versionId);
    if (idx === -1) return undefined;
    const unifiedUpdates: Partial<UnifiedVersion> = {};
    if (updates.status !== undefined) {
      const statusMap: Record<string, UnifiedVersion['status']> = { draft: 'draft', review: 'in-review', approved: 'approved', rejected: 'rejected' };
      unifiedUpdates.status = statusMap[updates.status] || 'draft';
    }
    if (updates.fileName !== undefined) unifiedUpdates.fileName = updates.fileName;
    if (updates.fileSize !== undefined) unifiedUpdates.fileSize = updates.fileSize;
    if (updates.comments !== undefined) unifiedUpdates.totalComments = updates.comments;
    if (updates.changes !== undefined) unifiedUpdates.changes = updates.changes;
    this._versions = this._versions.map((v, i) =>
      i === idx ? { ...v, ...unifiedUpdates, updatedAt: new Date().toISOString() } : v
    );
    this._emitVersionEvents();
    return unifiedToVersionFileVersion(this._versions[idx]);
  }

  // ─── Timeline Comments (COMPUTED from _comments — Phase 0) ─────

  get timelineComments(): TimelineComment[] {
    return this._comments
      .filter(c => c.commentType === 'timeline')
      .map(storeCommentToTimelineComment);
  }

  setTimelineComments(comments: TimelineComment[]): void {
    const nonTimeline = this._comments.filter(c => c.commentType !== 'timeline');
    const converted = comments.map(tc => timelineCommentToStoreComment(tc));
    this._comments = [...nonTimeline, ...converted];
    this.emit('comments');
    this.emit('timelineComments');
  }

  addTimelineComment(comment: TimelineComment): void {
    const converted = timelineCommentToStoreComment(comment);
    this._comments = [...this._comments, converted];
    this.emit('comments');
    this.emit('timelineComments');
  }

  resolveTimelineComment(commentId: string): void {
    const idx = this._comments.findIndex(c => c.id === commentId);
    if (idx === -1) return;
    this._comments = this._comments.map((c, i) =>
      i === idx ? { ...c, resolved: !c.resolved, status: c.resolved ? 'open' as const : 'resolved' as const } : c
    );
    this.emit('comments');
    this.emit('timelineComments');
  }

  // ─── External Storage Links ────────────────────────────

  get externalStorageLinks(): ExternalStorageLink[] {
    return this._externalStorageLinks;
  }

  setExternalStorageLinks(links: ExternalStorageLink[]): void {
    this._externalStorageLinks = links;
    this.emit('externalStorageLinks');
  }

  // ─── User Availability ─────────────────────────────────

  get userAvailability(): UserAvailability[] {
    return this._userAvailability;
  }

  addUserAvailability(availability: UserAvailability): void {
    this._userAvailability = [...this._userAvailability, availability];
    this.emit('userAvailability');
  }

  removeUserAvailability(id: string): void {
    this._userAvailability = this._userAvailability.filter(a => a.id !== id);
    this.emit('userAvailability');
  }

  // ─── Change Requests ───────────────────────────────────

  get changeRequests(): ScheduleChangeRequest[] {
    return this._changeRequests;
  }

  addChangeRequest(request: ScheduleChangeRequest): void {
    this._changeRequests = [...this._changeRequests, request];
    this.emit('changeRequests');
  }

  updateChangeRequestStatus(id: string, status: 'approved' | 'rejected', reviewedBy: string): ScheduleChangeRequest | undefined {
    const idx = this._changeRequests.findIndex(r => r.id === id);
    if (idx === -1) return undefined;
    const updated = { ...this._changeRequests[idx], status, reviewedBy, reviewedAt: new Date().toISOString() } as ScheduleChangeRequest;
    this._changeRequests = this._changeRequests.map((r, i) => i === idx ? updated : r);

    if (status === 'approved') {
      // If approved, apply the requested changes to the target schedule task
      if (updated.targetId && updated.proposedChanges.length > 0) {
        const changes: Record<string, unknown> = {};
        for (const change of updated.proposedChanges) {
          changes[change.field] = change.proposedValue;
        }
        this.updateScheduleTask(updated.targetId, changes as Partial<ScheduleTask>);
      }
    }

    this.addNotification({
      type: 'task',
      title: `Change request ${status}`,
      message: `${reviewedBy} ${status} a schedule change request`,
      isImportant: status === 'rejected',
    });

    this.emit('changeRequests');
    return updated;
  }

  // ─── Schedule Ancillary (Action Items, Review Sessions, Approvals) ──

  get actionItems(): ActionItem[] {
    return this._actionItems;
  }

  get reviewSessions(): ReviewSession[] {
    return this._reviewSessions;
  }

  get scheduleApprovals(): ScheduleApproval[] {
    // Computed view: filter schedule-sourced approvals and convert back
    return this._approvals
      .filter(a => a.source?.type === 'schedule')
      .map(a => toDialogApproval(a));
  }

  addScheduleApproval(approval: ScheduleApproval): ScheduleApproval {
    this._approvals = [...this._approvals, fromScheduleApproval(approval)];
    this.emit('schedule');
    this.emit('approvals');
    return approval;
  }

  addActionItem(item: ActionItem): ActionItem {
    this._actionItems = [...this._actionItems, item];
    this.emit('schedule');
    return item;
  }

  updateActionItem(itemId: string, updates: Partial<ActionItem>): ActionItem | undefined {
    const idx = this._actionItems.findIndex(i => i.id === itemId);
    if (idx === -1) return undefined;
    const updated = { ...this._actionItems[idx], ...updates };
    this._actionItems = [...this._actionItems];
    this._actionItems[idx] = updated;
    this.emit('schedule');
    return updated;
  }

  updateReviewSession(sessionId: string, updates: Partial<ReviewSession>): ReviewSession | undefined {
    const idx = this._reviewSessions.findIndex(s => s.id === sessionId);
    if (idx === -1) return undefined;
    const updated = { ...this._reviewSessions[idx], ...updates };
    this._reviewSessions = [...this._reviewSessions];
    this._reviewSessions[idx] = updated;
    this.emit('schedule');
    return updated;
  }

  respondToScheduleApproval(approvalId: string, userId: string, decision: string, comments?: string): ScheduleApproval | undefined {
    // Delegate to unified respondToApproval — schedule approvals now live in _approvals
    const normalizedDecision = decision === 'changes_requested' ? 'changes_requested'
      : decision === 'changes-requested' ? 'changes_requested'
      : decision as 'approved' | 'rejected' | 'changes_requested';
    const result = this.respondToApproval(approvalId, normalizedDecision, userId, { comment: comments });
    if (!result.success) return undefined;
    this.emit('schedule');
    // Return the approval in the ScheduleApproval (Approval) shape
    return result.approval ? toDialogApproval(result.approval) : undefined;
  }

  // ─── Invitations ───────────────────────────────────────

  get invitations(): PendingInvitation[] {
    return this._invitations;
  }

  setInvitations(invitations: PendingInvitation[]): void {
    this._invitations = invitations;
    this.emit('invitations');
  }

  removeInvitation(id: string): void {
    this._invitations = this._invitations.filter(i => i.id !== id);
    this.emit('invitations');
  }

  addInvitation(invitation: PendingInvitation): void {
    this._invitations = [...this._invitations, invitation];
    this.emit('invitations');
  }

  // ─── Org Team Members ───────────────────────────────────

  get orgTeamMembers(): OrgTeamMember[] {
    return this._orgTeamMembers;
  }

  setOrgTeamMembers(members: OrgTeamMember[]): void {
    this._orgTeamMembers = members;
    this.emit('orgTeamMembers');
  }

  removeOrgTeamMember(id: string): void {
    this._orgTeamMembers = this._orgTeamMembers.filter(m => m.id !== id);
    this.emit('orgTeamMembers');
  }

  // ─── Custom Teams ──────────────────────────────────────

  get customTeams(): StoreCustomTeam[] {
    return this._customTeams;
  }

  addCustomTeam(team: StoreCustomTeam): void {
    this._customTeams = [...this._customTeams, team];
    this.emit('customTeams');
  }

  removeCustomTeam(id: string): void {
    this._customTeams = this._customTeams.filter(t => t.id !== id);
    this.emit('customTeams');
  }

  updateCustomTeam(id: string, updates: Partial<StoreCustomTeam>): StoreCustomTeam | undefined {
    const idx = this._customTeams.findIndex(t => t.id === id);
    if (idx === -1) return undefined;
    this._customTeams = this._customTeams.map((t, i) =>
      i === idx ? { ...t, ...updates } : t
    );
    this.emit('customTeams');
    return this._customTeams[idx];
  }

  // ─── Feature Flags ─────────────────────────────────────

  get featureFlags(): StoreFeatureFlag[] {
    return this._featureFlags;
  }

  toggleFeatureFlag(id: string): StoreFeatureFlag | undefined {
    const idx = this._featureFlags.findIndex(f => f.id === id);
    if (idx === -1) return undefined;
    const updated = { ...this._featureFlags[idx], enabled: !this._featureFlags[idx].enabled };
    this._featureFlags = this._featureFlags.map((f, i) => i === idx ? updated : f);
    this.emit('featureFlags');
    return updated;
  }

  setFeatureFlags(flags: StoreFeatureFlag[]): void {
    this._featureFlags = flags;
    this.emit('featureFlags');
  }

  /** Check if a feature flag is enabled by id */
  isFeatureEnabled(id: string): boolean {
    const flag = this._featureFlags.find(f => f.id === id);
    return flag?.enabled ?? false;
  }

  // ─── Timeline Data ──────────────────────────────────────

  get timelineData(): TimelineData {
    return this._timelineData;
  }

  updateTimelineData(updates: Partial<TimelineData>): void {
    this._timelineData = { ...this._timelineData, ...updates };
    this.emit('timelineData');
  }

  setTimelineData(data: TimelineData): void {
    this._timelineData = data;
    this.emit('timelineData');
  }

  // ─── Version Control Assets (COMPUTED from _versions — Phase 0) ──

  get versionControlAssets(): VersionControlAsset[] {
    // Group unified versions by deliverableId and build legacy Asset containers
    const byDeliverable = new Map<string, UnifiedVersion[]>();
    for (const v of this._versions) {
      const key = v.deliverableId;
      if (!byDeliverable.has(key)) byDeliverable.set(key, []);
      byDeliverable.get(key)!.push(v);
    }
    // Use mockDeliverables directly (defensive: guard against undefined during module init)
    const allDeliverables = mockDeliverables ?? [];
    const assets: VersionControlAsset[] = [];
    for (const [deliverableId, versions] of byDeliverable) {
      const projectId = versions[0].projectId;
      const del = allDeliverables.find(d => d.id === deliverableId);
      const assetName = del?.name || deliverableId;
      assets.push(unifiedVersionsToAsset(deliverableId, versions, assetName, projectId));
    }
    return assets;
  }

  getVersionControlAsset(assetId: string): VersionControlAsset | undefined {
    return this.versionControlAssets.find(a => a.id === assetId);
  }

  getVersionControlAssetByDeliverable(deliverableId: string): VersionControlAsset | undefined {
    return this.versionControlAssets.find(a => a.deliverableId === deliverableId);
  }

  updateVersionControlAsset(assetId: string, updates: Partial<VersionControlAsset>): VersionControlAsset | undefined {
    // Extract deliverableId from assetId (format: 'asset-{deliverableId}')
    const deliverableId = assetId.replace(/^asset-/, '');
    const versions = this._versions.filter(v => v.deliverableId === deliverableId);
    if (versions.length === 0) return undefined;

    // If versions array was updated, replace all versions for this deliverable
    if (updates.versions) {
      const otherVersions = this._versions.filter(v => v.deliverableId !== deliverableId);
      const projectId = versions[0].projectId;
      const newUnified = updates.versions.map(av => {
        const uv = assetVersionToUnified(av, deliverableId, projectId);
        if (updates.currentVersionId) uv.isCurrentVersion = av.id === updates.currentVersionId;
        return uv;
      });
      this._versions = [...otherVersions, ...newUnified];
    }

    // If currentVersionId was updated, update isCurrentVersion flags
    if (updates.currentVersionId && !updates.versions) {
      this._versions = this._versions.map(v =>
        v.deliverableId === deliverableId
          ? { ...v, isCurrentVersion: v.id === updates.currentVersionId }
          : v
      );
    }

    this._emitVersionEvents();
    return this.getVersionControlAsset(assetId);
  }

  setVersionControlAssets(assets: VersionControlAsset[]): void {
    // Replace all versions with converted ones from the Asset containers
    const newVersions: UnifiedVersion[] = [];
    for (const asset of assets) {
      newVersions.push(...assetToUnifiedVersions(asset));
    }
    this._versions = newVersions;
    this._emitVersionEvents();
  }

  // ─── Phase 0: Unified Versions ─────────────────────────

  get versions(): UnifiedVersion[] {
    return this._versions;
  }

  getVersionsByDeliverable(deliverableId: string): UnifiedVersion[] {
    return this._versions.filter(v => v.deliverableId === deliverableId);
  }

  getVersionsByProject(projectId: string): UnifiedVersion[] {
    return this._versions.filter(v => v.projectId === projectId);
  }

  getVersion(versionId: string): UnifiedVersion | undefined {
    return this._versions.find(v => v.id === versionId);
  }

  getCurrentVersion(deliverableId: string): UnifiedVersion | undefined {
    return this._versions.find(v => v.deliverableId === deliverableId && v.isCurrentVersion);
  }

  /**
   * Build a VersionAssetView (replaces the Asset container) for a deliverable.
   * Used by VersionControlView during incremental migration.
   */
  getAssetViewForDeliverable(deliverableId: string, deliverableName: string): ReturnType<typeof buildAssetView> {
    const projectId = this._versions.find(v => v.deliverableId === deliverableId)?.projectId || '';
    return buildAssetView(deliverableId, projectId, deliverableName, this._versions);
  }

  /**
   * Build a legacy Asset shape from unified versions for backward compat.
   */
  getVersionControlAssetFromUnified(deliverableId: string): VersionControlAsset | undefined {
    const versions = this.getVersionsByDeliverable(deliverableId);
    if (versions.length === 0) return undefined;
    const projectId = versions[0].projectId;
    const allDeliverables = mockDeliverables ?? [];
    const del = allDeliverables.find(d => d.id === deliverableId);
    const assetName = del?.name || deliverableId;
    return unifiedVersionsToAsset(deliverableId, versions, assetName, projectId);
  }

  addVersion(data: CreateVersionRequest): UnifiedVersion {
    const existingVersions = this.getVersionsByDeliverable(data.deliverableId);
    const maxVersion = existingVersions.reduce((max, v) => Math.max(max, v.versionNumber), 0);
    const now = new Date().toISOString();
    const effectiveBranchType = data.branchType || 'main';

    const version: UnifiedVersion = {
      id: `uv-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      deliverableId: data.deliverableId,
      projectId: data.projectId,
      versionNumber: maxVersion + 1,
      name: data.name || `v${maxVersion + 1}`,
      description: data.description,
      fileName: data.fileName,
      fileSize: data.fileSize,
      fileUrl: data.fileUrl,
      duration: data.duration,
      resolution: data.resolution,
      frameRate: data.frameRate,
      codec: data.codec,
      bitrate: data.bitrate,
      storageProvider: data.storageProvider,
      storagePath: data.storagePath,
      processingStatus: 'uploaded',
      status: 'draft',
      // BUG-2 FIX: Only auto-promote to current if main branch
      isCurrentVersion: effectiveBranchType === 'main',
      branchType: effectiveBranchType,
      parentVersionId: data.parentVersionId,
      childVersionIds: [],
      workflowType: data.workflowType,
      createdBy: this._currentUserName || 'Unknown',
      createdByName: this._currentUserName || 'Unknown',
      createdAt: now,
      updatedAt: now,
      notes: data.notes,
      totalComments: 0,
      resolvedComments: 0,
      totalMarkers: 0,
    };

    // BUG-2 FIX: Only demote previous current version if this is a main branch version
    if (effectiveBranchType === 'main') {
      this._versions = this._versions.map(v =>
        v.deliverableId === data.deliverableId && v.isCurrentVersion && v.branchType === 'main'
          ? { ...v, isCurrentVersion: false }
          : v
      );
    }

    // If there's a parent version, add this as a child
    if (data.parentVersionId) {
      this._versions = this._versions.map(v =>
        v.id === data.parentVersionId
          ? { ...v, childVersionIds: [...v.childVersionIds, version.id] }
          : v
      );
    }

    this._versions = [version, ...this._versions];

    // RISK-5 FIX: Track timeout for cleanup; guard against deleted versions
    const timeoutId = setTimeout(() => {
      this._processingTimeouts.delete(timeoutId);
      if (this._versions.some(v => v.id === version.id)) {
        this.updateVersion(version.id, { processingStatus: 'ready' });
      }
    }, 1500);
    this._processingTimeouts.add(timeoutId);

    this._emitVersionEvents();
    return version;
  }

  updateVersion(versionId: string, updates: UpdateVersionRequest): UnifiedVersion | undefined {
    const idx = this._versions.findIndex(v => v.id === versionId);
    if (idx === -1) return undefined;
    const updated: UnifiedVersion = {
      ...this._versions[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this._versions = this._versions.map((v, i) => i === idx ? updated : v);
    this._emitVersionEvents();
    return updated;
  }

  deleteVersion(versionId: string): boolean {
    const len = this._versions.length;
    this._versions = this._versions.filter(v => v.id !== versionId);
    if (this._versions.length === len) return false;
    this._emitVersionEvents();
    return true;
  }

  setVersions(versions: UnifiedVersion[]): void {
    this._versions = versions;
    this._emitVersionEvents();
  }

  /** Emit all version-related events so legacy subscribers get notified */
  private _emitVersionEvents(): void {
    this.emit('versions');
    this.emit('fileVersions');
    this.emit('versionControlAssets');
  }

  // ─── Phase 0: Unified Comments ─────────────────────────

  /** All comments as UnifiedComment[] (computed from _comments via adapter) */
  get unifiedComments(): UnifiedComment[] {
    return this._comments.map(c => storeCommentToUnified(c));
  }

  getUnifiedCommentsByDeliverable(deliverableId: string): UnifiedComment[] {
    return this._comments
      .filter(c => c.deliverableId === deliverableId)
      .map(c => storeCommentToUnified(c));
  }

  getUnifiedCommentsByVersion(versionId: string): UnifiedComment[] {
    return this._comments
      .filter(c => c.versionId === versionId)
      .map(c => storeCommentToUnified(c));
  }

  // ─── Phase 1: Production Hierarchy ─────────────────────

  // --- Episodes ---

  get episodes(): Episode[] { return this._episodes; }

  getEpisodesByProject(projectId: string): Episode[] {
    return this._episodes
      .filter(e => e.projectId === projectId)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }

  getEpisode(id: string): Episode | undefined {
    return this._episodes.find(e => e.id === id);
  }

  addEpisode(data: CreateEpisodeRequest): Episode {
    const existing = this._episodes.filter(e => e.projectId === data.projectId);
    const episode: Episode = {
      id: `ep-${Date.now()}`,
      projectId: data.projectId,
      name: data.name,
      episodeNumber: data.episodeNumber,
      status: 'not-started',
      orderIndex: existing.length,
      description: data.description,
      createdBy: this._currentUserId || 'user-1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      totalSequences: 0,
      totalShots: 0,
      approvedShots: 0,
    };
    this._episodes = [...this._episodes, episode];
    this.emit('episodes');
    return episode;
  }

  updateEpisode(id: string, updates: UpdateEpisodeRequest): Episode | undefined {
    const idx = this._episodes.findIndex(e => e.id === id);
    if (idx === -1) return undefined;
    const updated = { ...this._episodes[idx], ...updates, updatedAt: new Date().toISOString() };
    this._episodes = this._episodes.map((e, i) => i === idx ? updated : e);
    this.emit('episodes');
    return updated;
  }

  deleteEpisode(id: string): boolean {
    const len = this._episodes.length;
    this._episodes = this._episodes.filter(e => e.id !== id);
    if (this._episodes.length === len) return false;
    // Cascade: delete child sequences and shots
    const childSequences = this._sequences.filter(s => s.episodeId === id);
    const childSeqIds = new Set(childSequences.map(s => s.id));
    this._sequences = this._sequences.filter(s => s.episodeId !== id);
    this._shots = this._shots.filter(sh => !childSeqIds.has(sh.sequenceId));
    this.emit('episodes');
    this.emit('sequences');
    this.emit('shots');
    return true;
  }

  // --- Sequences ---

  get sequences(): Sequence[] { return this._sequences; }

  getSequencesByEpisode(episodeId: string): Sequence[] {
    return this._sequences
      .filter(s => s.episodeId === episodeId)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }

  getSequence(id: string): Sequence | undefined {
    return this._sequences.find(s => s.id === id);
  }

  addSequence(data: CreateSequenceRequest): Sequence {
    const existing = this._sequences.filter(s => s.episodeId === data.episodeId);
    const sequence: Sequence = {
      id: `seq-${Date.now()}`,
      episodeId: data.episodeId,
      projectId: data.projectId,
      name: data.name,
      description: data.description,
      orderIndex: existing.length,
      createdBy: this._currentUserId || 'user-1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      totalShots: 0,
      approvedShots: 0,
    };
    this._sequences = [...this._sequences, sequence];
    // Update parent episode stats
    this._recomputeEpisodeStats(data.episodeId);
    this.emit('sequences');
    this.emit('episodes');
    return sequence;
  }

  updateSequence(id: string, updates: UpdateSequenceRequest): Sequence | undefined {
    const idx = this._sequences.findIndex(s => s.id === id);
    if (idx === -1) return undefined;
    const updated = { ...this._sequences[idx], ...updates, updatedAt: new Date().toISOString() };
    this._sequences = this._sequences.map((s, i) => i === idx ? updated : s);
    this.emit('sequences');
    return updated;
  }

  deleteSequence(id: string): boolean {
    const seq = this._sequences.find(s => s.id === id);
    if (!seq) return false;
    this._sequences = this._sequences.filter(s => s.id !== id);
    // Cascade: delete child shots
    this._shots = this._shots.filter(sh => sh.sequenceId !== id);
    // Update parent episode stats
    this._recomputeEpisodeStats(seq.episodeId);
    this.emit('sequences');
    this.emit('shots');
    this.emit('episodes');
    return true;
  }

  // --- Shots ---

  get shots(): Shot[] { return this._shots; }

  getShotsBySequence(sequenceId: string): Shot[] {
    return this._shots.filter(sh => sh.sequenceId === sequenceId);
  }

  getShotsByEpisode(episodeId: string): Shot[] {
    return this._shots.filter(sh => sh.episodeId === episodeId);
  }

  getShotsByProject(projectId: string): Shot[] {
    return this._shots.filter(sh => sh.projectId === projectId);
  }

  getShot(id: string): Shot | undefined {
    return this._shots.find(sh => sh.id === id);
  }

  getShotProgress(projectId: string): ShotProgress {
    const shots = this.getShotsByProject(projectId);
    const total = shots.length;
    const notStarted = shots.filter(s => s.status === 'not-started').length;
    const inProgress = shots.filter(s => s.status === 'in-progress').length;
    const inReview = shots.filter(s => s.status === 'in-review').length;
    const approved = shots.filter(s => s.status === 'approved').length;
    const final_ = shots.filter(s => s.status === 'final').length;
    return {
      total,
      notStarted,
      inProgress,
      inReview,
      approved,
      final: final_,
      completionPercent: total > 0 ? Math.round(((approved + final_) / total) * 100) : 0,
    };
  }

  addShot(data: CreateShotRequest): Shot {
    const shot: Shot = {
      id: `sh-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      sequenceId: data.sequenceId,
      episodeId: data.episodeId,
      projectId: data.projectId,
      deliverableId: data.deliverableId,
      shotCode: data.shotCode,
      frameStart: data.frameStart,
      frameEnd: data.frameEnd,
      durationFrames: data.frameEnd - data.frameStart,
      status: 'not-started',
      priority: data.priority || 'medium',
      assignedTo: data.assignedTo || [],
      department: data.department,
      description: data.description,
      createdBy: this._currentUserId || 'user-1',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      totalVersions: 0,
      totalComments: 0,
    };
    this._shots = [...this._shots, shot];
    this._recomputeSequenceStats(data.sequenceId);
    if (data.episodeId) this._recomputeEpisodeStats(data.episodeId);

    // Phase 1.2: Auto-create placeholder task when feature flag is enabled
    if (this.isFeatureEnabled('auto-create-tasks')) {
      this._autoCreateShotTask(shot);
    }

    this.emit('shots');
    this.emit('sequences');
    this.emit('episodes');
    return shot;
  }

  updateShot(id: string, updates: UpdateShotRequest): Shot | undefined {
    const idx = this._shots.findIndex(sh => sh.id === id);
    if (idx === -1) return undefined;
    const prev = this._shots[idx];
    const updated: Shot = {
      ...prev,
      ...updates,
      updatedAt: new Date().toISOString(),
      durationFrames: (updates.frameEnd ?? prev.frameEnd) - (updates.frameStart ?? prev.frameStart),
    };
    this._shots = this._shots.map((sh, i) => i === idx ? updated : sh);

    // If status changed, recompute parent stats and fire notification
    if (updates.status && updates.status !== prev.status) {
      this._recomputeSequenceStats(prev.sequenceId);
      if (prev.episodeId) this._recomputeEpisodeStats(prev.episodeId);
      // Fire notification for status change
      this.addNotification({
        type: 'status-change',
        title: `Shot ${prev.shotCode} status changed`,
        message: `${prev.shotCode} moved to ${updates.status}`,
        isImportant: updates.status === 'approved' || updates.status === 'final',
        projectId: prev.projectId,
      });
      this.emit('sequences');
      this.emit('episodes');
    }

    this.emit('shots');
    return updated;
  }

  deleteShot(id: string): boolean {
    const shot = this._shots.find(sh => sh.id === id);
    if (!shot) return false;
    this._shots = this._shots.filter(sh => sh.id !== id);
    this._recomputeSequenceStats(shot.sequenceId);
    if (shot.episodeId) this._recomputeEpisodeStats(shot.episodeId);
    this.emit('shots');
    this.emit('sequences');
    this.emit('episodes');
    return true;
  }

  bulkCreateShots(data: BulkCreateShotsRequest): Shot[] {
    const created: Shot[] = [];
    for (const s of data.shots) {
      const shot = this.addShot({
        sequenceId: data.sequenceId,
        episodeId: data.episodeId,
        projectId: data.projectId,
        ...s,
      });
      created.push(shot);
    }
    return created;
  }

  bulkUpdateShotStatus(data: BulkUpdateShotStatusRequest): number {
    let updated = 0;
    const idSet = new Set(data.shotIds);
    const seqIds = new Set<string>();
    const epIds = new Set<string>();

    this._shots = this._shots.map(sh => {
      if (idSet.has(sh.id) && sh.status !== data.status) {
        updated++;
        seqIds.add(sh.sequenceId);
        if (sh.episodeId) epIds.add(sh.episodeId);
        return { ...sh, status: data.status, updatedAt: new Date().toISOString() };
      }
      return sh;
    });

    // Recompute stats
    for (const seqId of seqIds) this._recomputeSequenceStats(seqId);
    for (const epId of epIds) this._recomputeEpisodeStats(epId);

    if (updated > 0) {
      this.emit('shots');
      this.emit('sequences');
      this.emit('episodes');
    }
    return updated;
  }

  // --- Auto-create task for shot (Phase 1.2) ---

  /** Department → workflowType mapping for auto-created tasks */
  private static readonly DEPT_TO_WORKFLOW: Record<string, string> = {
    editorial: 'editing',
    vfx: 'vfx',
    color: 'color',
    sound: 'sound',
    music: 'music',
    graphics: 'vfx',
    subtitles: 'subtitles',
    qc: 'qc',
    other: 'editing',
  };

  /** Department → workflow color mapping for auto-created tasks */
  private static readonly DEPT_TO_COLOR: Record<string, string> = {
    editorial: '#3B82F6',
    vfx: '#EF4444',
    color: '#8B5CF6',
    sound: '#F59E0B',
    music: '#EC4899',
    graphics: '#EF4444',
    subtitles: '#6366F1',
    qc: '#10B981',
    other: '#6B7280',
  };

  /**
   * Creates a placeholder schedule task linked to the given shot.
   * Uses entityType='shot' and entityId for the polymorphic link.
   */
  private _autoCreateShotTask(shot: Shot): void {
    const now = new Date();
    const startDate = now.toISOString().split('T')[0];
    const endDate = new Date(now.getTime() + 7 * 86400000).toISOString().split('T')[0]; // +7 days default

    const workflowType = AppStore.DEPT_TO_WORKFLOW[shot.department] || 'editing';
    const workflowColor = AppStore.DEPT_TO_COLOR[shot.department] || '#6B7280';

    const task: ScheduleTask = {
      id: `task-shot-${shot.id}`,
      projectId: shot.projectId,
      title: `${shot.shotCode} — ${shot.department}`,
      description: `Auto-created task for shot ${shot.shotCode}${shot.description ? ': ' + shot.description : ''}`,
      status: 'not-started',
      priority: shot.priority === 'critical' ? 'critical' : shot.priority === 'high' ? 'high' : 'medium',
      workflowType,
      workflowColor,
      startDate,
      endDate,
      progress: 0,
      assignedTo: shot.assignedTo.length > 0 ? shot.assignedTo : undefined,
      isMilestone: false,
      entityType: 'shot',
      entityId: shot.id,
      department: shot.department,
    };

    this._scheduleTasks = [...this._scheduleTasks, task];
    this.emit('schedule');
  }

  // --- Stats recomputation helpers ---

  private _recomputeSequenceStats(sequenceId: string): void {
    const idx = this._sequences.findIndex(s => s.id === sequenceId);
    if (idx === -1) return;
    const shots = this._shots.filter(sh => sh.sequenceId === sequenceId);
    this._sequences = this._sequences.map((s, i) =>
      i === idx
        ? {
            ...s,
            totalShots: shots.length,
            approvedShots: shots.filter(sh => sh.status === 'approved' || sh.status === 'final').length,
            updatedAt: new Date().toISOString(),
          }
        : s
    );
  }

  private _recomputeEpisodeStats(episodeId: string): void {
    const idx = this._episodes.findIndex(e => e.id === episodeId);
    if (idx === -1) return;
    const seqs = this._sequences.filter(s => s.episodeId === episodeId);
    const shots = this._shots.filter(sh => sh.episodeId === episodeId);
    this._episodes = this._episodes.map((e, i) =>
      i === idx
        ? {
            ...e,
            totalSequences: seqs.length,
            totalShots: shots.length,
            approvedShots: shots.filter(sh => sh.status === 'approved' || sh.status === 'final').length,
            updatedAt: new Date().toISOString(),
          }
        : e
    );
  }

  // ─── Phase 2: Version Dependency Graph ──────────────────

  get versionDependencies(): VersionDependency[] {
    return this._versionDependencies;
  }

  /** All synthetic graph-demo versions (referenced by dependency mock data) */
  get dependencyGraphVersions(): DepGraphVersion[] {
    return this._depGraphVersions;
  }

  addDependency(data: CreateDependencyRequest): VersionDependency {
    const dep: VersionDependency = {
      id: `dep-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      versionId: data.versionId,
      dependsOnVersionId: data.dependsOnVersionId,
      dependencyType: data.dependencyType,
      createdBy: this._currentUserName || 'Unknown',
      createdAt: new Date().toISOString(),
      isActive: true,
    };
    this._versionDependencies = [...this._versionDependencies, dep];
    this.emit('versionDependencies');
    return dep;
  }

  removeDependency(id: string): boolean {
    const len = this._versionDependencies.length;
    this._versionDependencies = this._versionDependencies.filter(d => d.id !== id);
    if (this._versionDependencies.length === len) return false;
    this.emit('versionDependencies');
    return true;
  }

  dismissDependency(id: string): boolean {
    const idx = this._versionDependencies.findIndex(d => d.id === id);
    if (idx === -1) return false;
    this._versionDependencies = this._versionDependencies.map((d, i) =>
      i === idx ? { ...d, isActive: false } : d
    );
    this.emit('versionDependencies');
    return true;
  }

  getDependenciesForVersion(versionId: string): VersionDependency[] {
    return this._versionDependencies.filter(d => d.versionId === versionId && d.isActive);
  }

  getDependentsOfVersion(versionId: string): VersionDependency[] {
    return this._versionDependencies.filter(d => d.dependsOnVersionId === versionId && d.isActive);
  }

  /**
   * Build the full dependency DAG for a deliverable.
   * Collects all versions involved in dependencies + their edges.
   */
  buildDependencyGraph(deliverableId?: string): VersionDependencyGraph {
    const activeDeps = this._versionDependencies.filter(d => d.isActive);
    const involvedIds = new Set<string>();
    activeDeps.forEach(d => {
      involvedIds.add(d.versionId);
      involvedIds.add(d.dependsOnVersionId);
    });

    // Build node list from unified versions + synthetic graph versions
    const nodes: VersionDependencyNode[] = [];
    involvedIds.forEach(vid => {
      // Try real unified versions first
      const uv = this._versions.find(v => v.id === vid);
      if (uv) {
        if (deliverableId && uv.deliverableId !== deliverableId) return;
        nodes.push({
          versionId: uv.id,
          versionName: uv.name,
          workflowType: uv.workflowType || 'unknown',
          label: uv.name,
          status: uv.status,
          isOutdated: uv.status === 'outdated',
          deliverableId: uv.deliverableId,
        });
        return;
      }
      // Fall back to synthetic demo versions
      const synth = this._depGraphVersions.find(sv => sv.id === vid);
      if (synth) {
        nodes.push({
          versionId: synth.id,
          versionName: synth.name,
          workflowType: synth.workflowType,
          label: synth.name,
          status: synth.status,
          isOutdated: synth.status === 'outdated',
          deliverableId: deliverableId || 'del-1',
        });
      }
    });

    const edges: VersionDependencyEdge[] = activeDeps
      .filter(d => nodes.some(n => n.versionId === d.versionId) && nodes.some(n => n.versionId === d.dependsOnVersionId))
      .map(d => ({
        from: d.dependsOnVersionId,
        to: d.versionId,
        type: d.dependencyType,
        isActive: d.isActive,
      }));

    return { nodes, edges };
  }

  /**
   * Recursive cascading invalidation — marks all downstream dependents as outdated.
   * Returns an InvalidationResult with the list of affected versions and rebuild order.
   */
  markDependentsOutdated(versionId: string): InvalidationResult {
    const outdatedIds: string[] = [];
    const affectedWorkflows = new Set<string>();
    const visited = new Set<string>();
    const queue = [versionId];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current)) continue;
      visited.add(current);

      const dependents = this._versionDependencies
        .filter(d => d.dependsOnVersionId === current && d.isActive);

      for (const dep of dependents) {
        // Mark the dependent version as outdated in _versions
        const idx = this._versions.findIndex(v => v.id === dep.versionId);
        if (idx !== -1 && this._versions[idx].status !== 'outdated') {
          this._versions = this._versions.map((v, i) =>
            i === idx ? { ...v, status: 'outdated' as const, updatedAt: new Date().toISOString() } : v
          );
          outdatedIds.push(dep.versionId);
          affectedWorkflows.add(this._versions[idx].workflowType || 'unknown');
        }

        // Also check synthetic versions
        const synthIdx = this._depGraphVersions.findIndex(sv => sv.id === dep.versionId);
        if (synthIdx !== -1 && this._depGraphVersions[synthIdx].status !== 'outdated') {
          this._depGraphVersions = this._depGraphVersions.map((sv, i) =>
            i === synthIdx ? { ...sv, status: 'outdated' as const } : sv
          );
          outdatedIds.push(dep.versionId);
          affectedWorkflows.add(this._depGraphVersions[synthIdx].workflowType);
        }

        queue.push(dep.versionId);
      }
    }

    if (outdatedIds.length > 0) {
      this._emitVersionEvents();
      this.emit('versionDependencies');
    }

    // Topological sort for rebuild order
    const rebuildOrder = this._topologicalSort(outdatedIds);

    return {
      outdatedVersionIds: outdatedIds,
      affectedWorkflows: Array.from(affectedWorkflows),
      suggestedRebuildOrder: rebuildOrder,
    };
  }

  /**
   * Get a preview of what would be invalidated if versionId gets a new upload.
   * Does NOT actually modify any state.
   */
  getImpactPreview(versionId: string): ImpactPreview {
    const affected: ImpactPreview['affectedVersions'] = [];
    const affectedWorkflows = new Set<string>();
    const visited = new Set<string>();
    const queue = [versionId];

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (visited.has(current)) continue;
      visited.add(current);

      const dependents = this._versionDependencies
        .filter(d => d.dependsOnVersionId === current && d.isActive);

      for (const dep of dependents) {
        const uv = this._versions.find(v => v.id === dep.versionId);
        const synth = this._depGraphVersions.find(sv => sv.id === dep.versionId);
        const name = uv?.name || synth?.name || dep.versionId;
        const wfType = uv?.workflowType || synth?.workflowType || 'unknown';
        const status = uv?.status || synth?.status || 'draft';

        if (!affected.some(a => a.versionId === dep.versionId)) {
          affected.push({
            versionId: dep.versionId,
            versionName: name,
            workflowType: wfType,
            currentStatus: status,
          });
          affectedWorkflows.add(wfType);
        }
        queue.push(dep.versionId);
      }
    }

    return {
      triggerVersionId: versionId,
      supersededVersionId: versionId,
      affectedVersions: affected,
      affectedWorkflows: Array.from(affectedWorkflows),
      totalAffected: affected.length,
    };
  }

  /**
   * Topological sort of version IDs based on dependency edges.
   * Returns them in rebuild order (upstream first).
   */
  private _topologicalSort(versionIds: string[]): string[] {
    const idSet = new Set(versionIds);
    const inDegree = new Map<string, number>();
    const adjacency = new Map<string, string[]>();

    for (const id of versionIds) {
      if (!inDegree.has(id)) inDegree.set(id, 0);
      if (!adjacency.has(id)) adjacency.set(id, []);
    }

    for (const dep of this._versionDependencies) {
      if (!dep.isActive) continue;
      if (!idSet.has(dep.versionId) || !idSet.has(dep.dependsOnVersionId)) continue;
      adjacency.get(dep.dependsOnVersionId)?.push(dep.versionId);
      inDegree.set(dep.versionId, (inDegree.get(dep.versionId) || 0) + 1);
    }

    const queue = versionIds.filter(id => (inDegree.get(id) || 0) === 0);
    const sorted: string[] = [];

    while (queue.length > 0) {
      const node = queue.shift()!;
      sorted.push(node);
      for (const neighbor of adjacency.get(node) || []) {
        const newDeg = (inDegree.get(neighbor) || 1) - 1;
        inDegree.set(neighbor, newDeg);
        if (newDeg === 0) queue.push(neighbor);
      }
    }

    for (const id of versionIds) {
      if (!sorted.includes(id)) sorted.push(id);
    }

    return sorted;
  }

  /**
   * Get the suggested rebuild order for all outdated versions in a deliverable.
   */
  getSuggestedRebuildOrder(deliverableId?: string): string[] {
    const outdatedIds: string[] = [];

    for (const v of this._versions) {
      if (v.status === 'outdated') {
        if (!deliverableId || v.deliverableId === deliverableId) {
          outdatedIds.push(v.id);
        }
      }
    }

    for (const sv of this._depGraphVersions) {
      if (sv.status === 'outdated' && !outdatedIds.includes(sv.id)) {
        outdatedIds.push(sv.id);
      }
    }

    return this._topologicalSort(outdatedIds);
  }

  /**
   * Resolve a version name from its ID — checks unified versions first, then synthetic graph versions.
   */
  getVersionInfo(versionId: string): { id: string; name: string; workflowType: string } | undefined {
    const uv = this._versions.find(v => v.id === versionId);
    if (uv) return { id: uv.id, name: uv.name, workflowType: uv.workflowType || 'unknown' };
    const synth = this._depGraphVersions.find(sv => sv.id === versionId);
    if (synth) return { id: synth.id, name: synth.name, workflowType: synth.workflowType };
    return undefined;
  }

  /**
   * Get all available versions for dependency picker (real + synthetic).
   */
  getAllVersionsForDependencyPicker(deliverableId?: string): Array<{ id: string; name: string; workflowType: string }> {
    const result: Array<{ id: string; name: string; workflowType: string }> = [];
    const seen = new Set<string>();

    for (const sv of this._depGraphVersions) {
      result.push({ id: sv.id, name: sv.name, workflowType: sv.workflowType });
      seen.add(sv.id);
    }

    const realVersions = deliverableId
      ? this._versions.filter(v => v.deliverableId === deliverableId)
      : this._versions;
    for (const v of realVersions) {
      if (!seen.has(v.id)) {
        result.push({ id: v.id, name: v.name, workflowType: v.workflowType || 'unknown' });
        seen.add(v.id);
      }
    }

    return result;
  }

  // ─── Phase 3: Configurable Workflow Templates ─────────────

  get workflowTemplates(): WorkflowTemplate[] {
    return this._workflowTemplates;
  }

  getWorkflowTemplate(id: string): WorkflowTemplate | undefined {
    return this._workflowTemplates.find(t => t.id === id);
  }

  /**
   * Look up the template governing a specific workflowType.
   * Falls back to the Generic template if no match exists.
   */
  getTemplateForWorkflow(workflowType: string): WorkflowTemplate {
    const normalized = workflowType.toLowerCase();
    // Resolve known aliases (tab IDs that don't match template workflowType)
    const WORKFLOW_TYPE_ALIASES: Record<string, string> = {
      'sound-design': 'sound',   // Tab ID is 'sound-design', template uses 'sound'
    };
    const resolved = WORKFLOW_TYPE_ALIASES[normalized] || normalized;
    const match = this._workflowTemplates.find(t => t.workflowType === resolved);
    if (match) return match;
    // Also try the original normalized form (in case an alias points nowhere)
    if (resolved !== normalized) {
      const orig = this._workflowTemplates.find(t => t.workflowType === normalized);
      if (orig) return orig;
    }
    // Also try matching by name (case-insensitive) for display-name lookups
    const byName = this._workflowTemplates.find(
      t => t.name.toLowerCase() === resolved || t.name.toLowerCase() === normalized
    );
    if (byName) return byName;
    // Fallback: Generic template (always exists)
    return this._workflowTemplates.find(t => t.workflowType === 'generic')!;
  }

  /**
   * Get the valid next states for a given workflow template + current state name.
   * Returns an array of WorkflowStateDefinition the machine can transition to.
   */
  getValidTransitionsForTemplate(
    workflowType: string,
    currentStateName: string
  ): WorkflowStateDefinition[] {
    const template = this.getTemplateForWorkflow(workflowType);
    const currentState = template.states.find(s => s.name === currentStateName);
    if (!currentState) return [];
    const validToIds = template.transitions
      .filter(t => t.fromStateId === currentState.id)
      .map(t => t.toStateId);
    return template.states.filter(s => validToIds.includes(s.id));
  }

  /**
   * Look up the WorkflowStateDefinition for a given state name within a template.
   */
  getStateDefinition(
    workflowType: string,
    stateName: string
  ): WorkflowStateDefinition | undefined {
    const template = this.getTemplateForWorkflow(workflowType);
    return template.states.find(s => s.name === stateName);
  }

  /**
   * Get the transition rule between two states (if one exists).
   */
  getTransitionRule(
    workflowType: string,
    fromStateName: string,
    toStateName: string
  ): WorkflowTransitionRule | undefined {
    const template = this.getTemplateForWorkflow(workflowType);
    const fromState = template.states.find(s => s.name === fromStateName);
    const toState = template.states.find(s => s.name === toStateName);
    if (!fromState || !toState) return undefined;
    return template.transitions.find(
      t => t.fromStateId === fromState.id && t.toStateId === toState.id
    );
  }

  createWorkflowTemplate(data: CreateWorkflowTemplateRequest): WorkflowTemplate {
    const id = `wft-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    const now = new Date().toISOString();
    const template: WorkflowTemplate = {
      id,
      workflowType: data.workflowType,
      name: data.name,
      description: data.description,
      isDefault: false,
      isCustom: true,
      states: data.states.map((s, idx) => ({
        ...s,
        id: `${id}-s${idx}`,
      })),
      transitions: data.transitions.map((t, idx) => ({
        ...t,
        id: `${id}-t${idx}`,
      })),
      createdBy: this._currentUserName || 'Unknown',
      createdAt: now,
    };
    this._workflowTemplates = [...this._workflowTemplates, template];
    this.emit('workflowTemplates');
    return template;
  }

  updateWorkflowTemplate(id: string, data: UpdateWorkflowTemplateRequest): WorkflowTemplate | null {
    const idx = this._workflowTemplates.findIndex(t => t.id === id);
    if (idx === -1) return null;
    const existing = this._workflowTemplates[idx];
    const updated: WorkflowTemplate = {
      ...existing,
      name: data.name ?? existing.name,
      description: data.description ?? existing.description,
      states: data.states ?? existing.states,
      transitions: data.transitions ?? existing.transitions,
    };
    this._workflowTemplates = this._workflowTemplates.map((t, i) => i === idx ? updated : t);
    this.emit('workflowTemplates');
    return updated;
  }

  deleteWorkflowTemplate(id: string): boolean {
    const tpl = this._workflowTemplates.find(t => t.id === id);
    if (!tpl || tpl.isDefault) return false; // Cannot delete default templates
    this._workflowTemplates = this._workflowTemplates.filter(t => t.id !== id);
    this.emit('workflowTemplates');
    return true;
  }

  duplicateWorkflowTemplate(id: string): WorkflowTemplate | null {
    const source = this._workflowTemplates.find(t => t.id === id);
    if (!source) return null;
    const newId = `wft-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    const now = new Date().toISOString();
    const duplicate: WorkflowTemplate = {
      ...source,
      id: newId,
      name: `${source.name} (Copy)`,
      isDefault: false,
      isCustom: true,
      states: source.states.map((s, idx) => ({ ...s, id: `${newId}-s${idx}` })),
      transitions: source.transitions.map((t, idx) => ({
        ...t,
        id: `${newId}-t${idx}`,
        // Re-map fromStateId / toStateId to the new state IDs
        fromStateId: `${newId}-s${source.states.findIndex(s => s.id === t.fromStateId)}`,
        toStateId: `${newId}-s${source.states.findIndex(s => s.id === t.toStateId)}`,
      })),
      createdBy: this._currentUserName || 'Unknown',
      createdAt: now,
    };
    this._workflowTemplates = [...this._workflowTemplates, duplicate];
    this.emit('workflowTemplates');
    return duplicate;
  }

  /**
   * Get the effective workflow template for a specific deliverable.
   * If the deliverable has an assigned template, use it.
   * Otherwise, fall back to Generic.
   */
  getTemplateForDeliverable(deliverableId: string): WorkflowTemplate {
    const deliverable = mockDeliverables.find(d => d.id === deliverableId);
    if (deliverable?.workflowTemplateId) {
      const assigned = this._workflowTemplates.find(t => t.id === deliverable.workflowTemplateId);
      if (assigned) return assigned;
    }
    return this.getTemplateForWorkflow('generic');
  }

  /**
   * Get the effective template for a deliverable + workflow type combination.
   * Priority: deliverable's assigned template → workflow-type template → generic.
   */
  getEffectiveTemplate(deliverableId: string | undefined, workflowType: string | undefined): WorkflowTemplate {
    // 1. Deliverable-specific override
    if (deliverableId) {
      const deliverable = mockDeliverables.find(d => d.id === deliverableId);
      if (deliverable?.workflowTemplateId) {
        const assigned = this._workflowTemplates.find(t => t.id === deliverable.workflowTemplateId);
        if (assigned) return assigned;
      }
    }
    // 2. Workflow-type template
    if (workflowType) {
      return this.getTemplateForWorkflow(workflowType);
    }
    // 3. Generic fallback
    return this.getTemplateForWorkflow('generic');
  }

  /**
   * Get valid transitions using the effective template for a deliverable.
   * Threads deliverableId so per-deliverable custom templates are respected.
   */
  getValidTransitionsForDeliverable(
    deliverableId: string | undefined,
    workflowType: string | undefined,
    currentStateName: string
  ): WorkflowStateDefinition[] {
    const template = this.getEffectiveTemplate(deliverableId, workflowType);
    const currentState = template.states.find(s => s.name === currentStateName);
    if (!currentState) return [];
    const validToIds = template.transitions
      .filter(t => t.fromStateId === currentState.id)
      .map(t => t.toStateId);
    return template.states.filter(s => validToIds.includes(s.id));
  }

  /**
   * Look up the state definition using the effective template for a deliverable.
   */
  getStateDefinitionForDeliverable(
    deliverableId: string | undefined,
    workflowType: string | undefined,
    stateName: string
  ): WorkflowStateDefinition | undefined {
    const template = this.getEffectiveTemplate(deliverableId, workflowType);
    return template.states.find(s => s.name === stateName);
  }

  /**
   * Get the transition rule between two states using the effective template.
   */
  getTransitionRuleForDeliverable(
    deliverableId: string | undefined,
    workflowType: string | undefined,
    fromStateName: string,
    toStateName: string
  ): WorkflowTransitionRule | undefined {
    const template = this.getEffectiveTemplate(deliverableId, workflowType);
    const fromState = template.states.find(s => s.name === fromStateName);
    const toState = template.states.find(s => s.name === toStateName);
    if (!fromState || !toState) return undefined;
    return template.transitions.find(
      t => t.fromStateId === fromState.id && t.toStateId === toState.id
    );
  }

  /**
   * Calculate progress percentage for a given state within a template.
   *
   * Strategy:
   * - initial  category → 0%
   * - terminal category → 100%
   * - blocked  category → -1 (sentinel: caller should keep current progress)
   * - active/review     → position-based: (stateIndex / (totalStates - 1)) * 100
   *
   * The states array is treated as ordered — the template author controls the
   * sequence by ordering states in the editor.
   */
  getProgressForState(
    deliverableId: string | undefined,
    workflowType: string | undefined,
    stateName: string
  ): number {
    const template = this.getEffectiveTemplate(deliverableId, workflowType);
    const stateDef = template.states.find(s => s.name === stateName);
    if (!stateDef) return 0;

    // Category-based overrides
    if (stateDef.category === 'initial') return 0;
    if (stateDef.category === 'terminal') return 100;
    if (stateDef.category === 'blocked') return -1; // sentinel

    // Position-based for active/review states
    const nonBlockedStates = template.states.filter(s => s.category !== 'blocked');
    const idx = nonBlockedStates.findIndex(s => s.id === stateDef.id);
    if (idx === -1 || nonBlockedStates.length <= 1) return 50;

    return Math.round((idx / (nonBlockedStates.length - 1)) * 100);
  }

  /**
   * Assign a workflow template to a deliverable.
   */
  assignTemplateToDeliverable(deliverableId: string, templateId: string): boolean {
    const idx = mockDeliverables.findIndex(d => d.id === deliverableId);
    if (idx === -1) return false;
    const template = this._workflowTemplates.find(t => t.id === templateId);
    if (!template) return false;
    mockDeliverables[idx] = { ...mockDeliverables[idx], workflowTemplateId: templateId };
    this.emit('deliverables');
    this._persist('deliverables');
    return true;
  }

  // ─── Cross-Feature Actions (Side Effects) ──────────────

  /**
   * Submit a version for review — creates an approval and notifies reviewers.
   */
  submitForReview(params: {
    projectId: string;
    projectName: string;
    deliverableId: string;
    deliverableName: string;
    versionName: string;
    versionNumber: number;
    workflow: string;
    workflowColor: string;
    submittedBy: string;
    submittedAvatar: string;
    reviewerNames: string[];
    priority?: ApprovalPriority;
    notes?: string;
    source?: ApprovalSourceContext;
  }): StoreApproval {
    return this.createApproval({
      projectId: params.projectId,
      projectName: params.projectName,
      deliverableId: params.deliverableId,
      deliverableName: params.deliverableName,
      version: params.versionName,
      versionNumber: params.versionNumber,
      workflow: params.workflow,
      workflowColor: params.workflowColor,
      submittedBy: params.submittedBy,
      submittedAvatar: params.submittedAvatar,
      status: 'pending',
      priority: params.priority || 'medium',
      reviewers: params.reviewerNames.map(name => ({ name, status: 'pending' as ApprovalStatus })),
      notes: params.notes,
      source: params.source,
    });
  }

  cancelApproval(approvalId: string, cancelledBy?: string): boolean {
    const idx = this._approvals.findIndex(a => a.id === approvalId);
    if (idx === -1) return false;

    const approval = this._approvals[idx];
    // Only pending or changes-requested approvals can be cancelled
    if (approval.status === 'approved' || approval.status === 'rejected') return false;

    this._approvals = this._approvals.filter((_, i) => i !== idx);

    this.addNotification({
      type: 'approval',
      title: 'Approval withdrawn',
      message: `${approval.version} for ${approval.deliverableName} was withdrawn by ${cancelledBy || 'Submitter'}`,
      isImportant: false,
      projectId: approval.projectId,
      projectName: approval.projectName,
      deliverableId: approval.deliverableId,
      deliverableName: approval.deliverableName,
      relatedUser: { name: cancelledBy || 'Submitter' },
    });

    this.addActivity({
      type: 'approval-decision',
      title: `${approval.version} withdrawn`,
      description: `${cancelledBy || 'Submitter'} withdrew the approval request for ${approval.version}`,
      userId: 'current-user',
      userName: cancelledBy || 'You',
      projectId: approval.projectId,
      projectName: approval.projectName,
      deliverableId: approval.deliverableId,
      deliverableName: approval.deliverableName,
    });

    this.emit('approvals');
    return true;
  }

  // ─── Phase 5: Version Locking ─────────────────────────────────────

  lockVersion(versionId: string, lockedBy: string): boolean {
    const idx = this._versions.findIndex(v => v.id === versionId);
    if (idx === -1) return false;
    if (this._versions[idx].isLocked) return false;

    this._versions = this._versions.map((v, i) =>
      i === idx ? { ...v, isLocked: true, lockedBy, lockedAt: new Date().toISOString() } : v
    );

    this.addNotification({
      type: 'system',
      title: 'Version locked',
      message: `${this._versions[idx].name} has been locked by ${lockedBy}. No further changes allowed until unlocked.`,
      isImportant: true,
      projectId: this._versions[idx].projectId,
      deliverableId: this._versions[idx].deliverableId,
    });

    this.emit('versions');
    this._persist('versions');
    return true;
  }

  unlockVersion(versionId: string): boolean {
    const idx = this._versions.findIndex(v => v.id === versionId);
    if (idx === -1) return false;
    if (!this._versions[idx].isLocked) return false;

    this._versions = this._versions.map((v, i) =>
      i === idx ? { ...v, isLocked: false, lockedBy: undefined, lockedAt: undefined } : v
    );

    this.emit('versions');
    this._persist('versions');
    return true;
  }

  getLockedVersions(deliverableId: string): UnifiedVersion[] {
    return this._versions.filter(v => v.deliverableId === deliverableId && v.isLocked);
  }

  // ─── Phase 5: Workflow Locking (Picture Lock) ─────────────────────

  get workflowLocks(): WorkflowLock[] {
    return this._workflowLocks;
  }

  lockWorkflow(deliverableId: string, workflowType: string, lockedBy: string, reason: WorkflowLock['reason'] = 'manual'): WorkflowLock | null {
    const existing = this._workflowLocks.find(
      l => l.deliverableId === deliverableId && l.workflowType === workflowType && l.isActive
    );
    if (existing) return existing;

    const lock: WorkflowLock = {
      id: `wfl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      deliverableId,
      workflowType,
      lockedBy,
      lockedAt: new Date().toISOString(),
      reason,
      isActive: true,
    };

    this._workflowLocks = [...this._workflowLocks, lock];

    const currentVersion = this._versions.find(
      v => v.deliverableId === deliverableId && v.workflowType === workflowType && v.isCurrentVersion
    );
    if (currentVersion && !currentVersion.isLocked) {
      this.lockVersion(currentVersion.id, lockedBy);
    }

    const deliverable = mockDeliverables.find(d => d.id === deliverableId);
    this.addNotification({
      type: 'system',
      title: reason === 'picture-lock' ? 'Picture Lock activated' : 'Workflow locked',
      message: `${workflowType} workflow for ${deliverable?.name || 'deliverable'} has been locked by ${lockedBy}. ${reason === 'picture-lock' ? 'Downstream workflows can now proceed.' : 'New uploads require admin override.'}`,
      isImportant: true,
      projectId: deliverable?.projectId,
      deliverableId,
    });

    this.addActivity({
      type: 'status-change',
      title: reason === 'picture-lock' ? 'Picture Lock' : 'Workflow Locked',
      description: `${lockedBy} locked the ${workflowType} workflow${reason === 'picture-lock' ? ' (Picture Lock)' : ''}`,
      userId: 'current-user',
      userName: lockedBy,
      projectId: deliverable?.projectId || '',
      deliverableId,
    });

    this.emit('workflowLocks');
    this._persist('workflowLocks');
    return lock;
  }

  unlockWorkflow(deliverableId: string, workflowType: string): boolean {
    const idx = this._workflowLocks.findIndex(
      l => l.deliverableId === deliverableId && l.workflowType === workflowType && l.isActive
    );
    if (idx === -1) return false;

    this._workflowLocks = this._workflowLocks.map((l, i) =>
      i === idx ? { ...l, isActive: false } : l
    );

    const currentVersion = this._versions.find(
      v => v.deliverableId === deliverableId && v.workflowType === workflowType && v.isCurrentVersion && v.isLocked
    );
    if (currentVersion) {
      this.unlockVersion(currentVersion.id);
    }

    this.emit('workflowLocks');
    this._persist('workflowLocks');
    return true;
  }

  isWorkflowLocked(deliverableId: string, workflowType: string): boolean {
    return this._workflowLocks.some(
      l => l.deliverableId === deliverableId && l.workflowType === workflowType && l.isActive
    );
  }

  getWorkflowLock(deliverableId: string, workflowType: string): WorkflowLock | undefined {
    return this._workflowLocks.find(
      l => l.deliverableId === deliverableId && l.workflowType === workflowType && l.isActive
    );
  }

  getLockedWorkflows(deliverableId: string): WorkflowLock[] {
    return this._workflowLocks.filter(l => l.deliverableId === deliverableId && l.isActive);
  }

  // ─── Phase 5: Multi-Level Approval Chain ──────────────────────────

  submitChainReviewerDecision(
    approvalId: string,
    reviewerName: string,
    decision: 'approved' | 'rejected' | 'changes-requested',
    comment?: string,
    userId?: string,
  ): { success: boolean; levelAdvanced?: boolean; fullyApproved?: boolean; rejected?: boolean } {
    const idx = this._approvals.findIndex(a => a.id === approvalId);
    if (idx === -1) return { success: false };

    const approval = this._approvals[idx];

    // Non-chain fallback: delegate to the unified respondToApproval
    if (!approval.approvalChain || !approval.currentLevel) {
      const normalizedDecision = decision === 'changes-requested' ? 'changes_requested' : decision;
      const result = this.respondToApproval(
        approvalId,
        normalizedDecision as 'approved' | 'rejected' | 'changes_requested',
        userId || resolveReviewerUserId({ userId, name: reviewerName }),
        { reviewerName, comment },
      );
      return {
        success: result.success,
        fullyApproved: result.fullyResolved && decision === 'approved',
        rejected: decision === 'rejected',
      };
    }

    const chain = approval.approvalChain.map(l => ({ ...l, reviewers: l.reviewers.map(r => ({ ...r })) }));
    const currentLevelIdx = chain.findIndex(l => l.level === approval.currentLevel);
    if (currentLevelIdx === -1) return { success: false };

    const level = chain[currentLevelIdx];

    // Helper: find chain reviewer by userId (preferred) then name (fallback)
    const findChainReviewer = (reviewers: ApprovalChainReviewer[]) => {
      if (userId) {
        const byId = reviewers.findIndex(r => r.userId === userId);
        if (byId !== -1) return byId;
      }
      return reviewers.findIndex(r => r.name === reviewerName);
    };
    // Same for flat reviewers array
    const findFlatReviewer = (reviewers: { userId?: string; name: string }[]) => {
      if (userId) {
        const byId = reviewers.findIndex(r => r.userId === userId);
        if (byId !== -1) return byId;
      }
      return reviewers.findIndex(r => r.name === reviewerName);
    };

    if (decision === 'rejected' || decision === 'changes-requested') {
      const rIdx = findChainReviewer(level.reviewers);
      if (rIdx !== -1) {
        level.reviewers[rIdx] = { ...level.reviewers[rIdx], status: decision, comment, respondedAt: new Date().toISOString() };
      }

      const flatIdx = findFlatReviewer(approval.reviewers);
      const updatedApproval: StoreApproval = {
        ...approval,
        status: decision === 'rejected' ? 'rejected' : 'changes-requested',
        approvalChain: chain,
        reviewers: approval.reviewers.map((r, i) => i === flatIdx ? { ...r, status: decision } : r),
      };
      this._approvals = this._approvals.map((a, i) => i === idx ? updatedApproval : a);

      this.addNotification({
        type: 'approval',
        title: decision === 'rejected' ? 'Approval rejected' : 'Changes requested',
        message: `${reviewerName} ${decision === 'rejected' ? 'rejected' : 'requested changes on'} ${approval.version} at ${level.label} (level ${level.level})${comment ? ': ' + comment : ''}`,
        isImportant: true,
        projectId: approval.projectId, projectName: approval.projectName,
        deliverableId: approval.deliverableId, deliverableName: approval.deliverableName,
        relatedUser: { name: reviewerName },
      });

      this.emit('approvals');
      this._persist('approvals');
      return { success: true, rejected: true };
    }

    const rIdx = findChainReviewer(level.reviewers);
    if (rIdx === -1) return { success: false };
    level.reviewers[rIdx] = { ...level.reviewers[rIdx], status: 'approved', comment, respondedAt: new Date().toISOString() };

    const approvedCount = level.reviewers.filter(r => r.status === 'approved').length;
    const levelComplete = approvedCount >= level.requiredApprovals;

    let levelAdvanced = false;
    let fullyApproved = false;
    let newCurrentLevel = approval.currentLevel;

    if (levelComplete) {
      level.isActive = false;
      level.completedAt = new Date().toISOString();

      const nextLevel = chain.find(l => l.level === (approval.currentLevel! + 1));
      if (nextLevel) {
        nextLevel.isActive = true;
        newCurrentLevel = nextLevel.level;
        levelAdvanced = true;

        this.addNotification({
          type: 'approval',
          title: `${level.label} complete`,
          message: `${approval.version} passed ${level.label}. Now awaiting ${nextLevel.label} (level ${nextLevel.level}).`,
          isImportant: false,
          projectId: approval.projectId, projectName: approval.projectName,
          deliverableId: approval.deliverableId, deliverableName: approval.deliverableName,
        });
      } else {
        fullyApproved = true;
      }
    }

    const flatApprovedIdx = findFlatReviewer(approval.reviewers);
    const updatedFlatReviewers = approval.reviewers.map((r, i) =>
      i === flatApprovedIdx ? { ...r, status: 'approved' as ApprovalStatus } : r
    );

    const updatedApproval: StoreApproval = {
      ...approval,
      status: fullyApproved ? 'approved' : 'pending',
      currentLevel: newCurrentLevel,
      approvalChain: chain,
      reviewers: fullyApproved
        ? updatedFlatReviewers.map(r => ({ ...r, status: 'approved' as ApprovalStatus }))
        : updatedFlatReviewers,
    };
    this._approvals = this._approvals.map((a, i) => i === idx ? updatedApproval : a);

    if (fullyApproved) {
      this.addNotification({
        type: 'approval',
        title: 'Approval chain complete',
        message: `${approval.version} for ${approval.deliverableName} has been fully approved through all ${chain.length} levels.`,
        isImportant: true,
        projectId: approval.projectId, projectName: approval.projectName,
        deliverableId: approval.deliverableId, deliverableName: approval.deliverableName,
        relatedUser: { name: reviewerName },
      });

      this.addActivity({
        type: 'approval-decision',
        title: `${approval.version} fully approved`,
        description: `${approval.version} for ${approval.deliverableName} completed ${chain.length}-level approval chain`,
        userId: 'current-user',
        userName: reviewerName,
        projectId: approval.projectId, projectName: approval.projectName,
        deliverableId: approval.deliverableId, deliverableName: approval.deliverableName,
      });
    }

    this.emit('approvals');
    this._persist('approvals');
    return { success: true, levelAdvanced, fullyApproved, rejected: false };
  }

  getApprovalChainProgress(approvalId: string): {
    currentLevel: number; totalLevels: number; levels: ApprovalLevel[]; isChainApproval: boolean;
  } | null {
    const approval = this._approvals.find(a => a.id === approvalId);
    if (!approval) return null;
    if (!approval.approvalChain || !approval.currentLevel) {
      return { currentLevel: 1, totalLevels: 1, levels: [], isChainApproval: false };
    }
    return {
      currentLevel: approval.currentLevel,
      totalLevels: approval.approvalChain.length,
      levels: approval.approvalChain,
      isChainApproval: true,
    };
  }

  createChainApproval(params: {
    projectId: string; projectName: string;
    deliverableId: string; deliverableName: string;
    version: string; versionNumber: number;
    versionId?: string; versionChecksum?: string;
    workflow: string; workflowColor: string;
    submittedBy: string; submittedAvatar: string;
    priority?: ApprovalPriority; notes?: string;
    chain: Array<{ role: string; label: string; reviewerNames: string[]; requiredApprovals?: number }>;
  }): StoreApproval {
    const approvalChain: ApprovalLevel[] = params.chain.map((lvl, i) => ({
      level: i + 1, role: lvl.role, label: lvl.label,
      reviewers: lvl.reviewerNames.map(name => ({
        userId: resolveReviewerUserId({ name }),
        name,
        status: 'pending' as ApprovalStatus,
      })),
      requiredApprovals: lvl.requiredApprovals ?? lvl.reviewerNames.length,
      isActive: i === 0,
    }));

    const allReviewers = params.chain.flatMap(lvl =>
      lvl.reviewerNames.map(name => ({ name, status: 'pending' as ApprovalStatus }))
    );

    const approval: StoreApproval = {
      id: `apr-chain-${Date.now()}`,
      projectId: params.projectId, projectName: params.projectName,
      deliverableId: params.deliverableId, deliverableName: params.deliverableName,
      version: params.version, versionNumber: params.versionNumber,
      workflow: params.workflow, workflowColor: params.workflowColor,
      submittedBy: params.submittedBy, submittedAvatar: params.submittedAvatar,
      submittedDate: new Date(), status: 'pending',
      priority: params.priority || 'medium', reviewers: allReviewers,
      notes: params.notes, approvalChain, currentLevel: 1,
      versionId: params.versionId, versionChecksum: params.versionChecksum,
      checksumValid: params.versionChecksum ? true : undefined,
    };

    this._approvals = [approval, ...this._approvals];

    this.addNotification({
      type: 'approval',
      title: 'Multi-level approval submitted',
      message: `${params.version} submitted for ${approvalChain.length}-level review by ${params.submittedBy}. First level: ${approvalChain[0].label}.`,
      isImportant: true,
      projectId: params.projectId, projectName: params.projectName,
      deliverableId: params.deliverableId, deliverableName: params.deliverableName,
      relatedUser: { name: params.submittedBy },
    });

    this.emit('approvals');
    this._persist('approvals');

    if (this._onApprovalCreated) {
      try { this._onApprovalCreated(approval); } catch { /* never break */ }
    }

    return approval;
  }

  // ─── Phase 5: Approval-to-Version Binding ─────────────────────────

  validateApprovalBinding(approvalId: string): boolean {
    const approval = this._approvals.find(a => a.id === approvalId);
    if (!approval || !approval.versionId || !approval.versionChecksum) return true;

    const version = this._versions.find(v => v.id === approval.versionId);
    if (!version) return false;

    const isValid = version.checksum === approval.versionChecksum;
    if (approval.checksumValid !== isValid) {
      this._approvals = this._approvals.map(a =>
        a.id === approvalId ? { ...a, checksumValid: isValid } : a
      );
      this.emit('approvals');
      this._persist('approvals');
    }

    return isValid;
  }

  invalidateApprovalsForVersion(versionId: string): number {
    let invalidated = 0;
    this._approvals = this._approvals.map(a => {
      if (a.versionId === versionId && a.checksumValid !== false && a.versionChecksum) {
        const version = this._versions.find(v => v.id === versionId);
        if (version && version.checksum !== a.versionChecksum) {
          invalidated++;
          return { ...a, checksumValid: false };
        }
      }
      return a;
    });

    if (invalidated > 0) {
      this.addNotification({
        type: 'system',
        title: 'Approval invalidated',
        message: `${invalidated} approval(s) invalidated because the bound version was modified. Re-submission required.`,
        isImportant: true,
      });
      this.emit('approvals');
      this._persist('approvals');
    }

    return invalidated;
  }

  // ─── Phase 7: Share Links & Client Review Portal ────────────────────

  /** Read-only access for the reactive slice */
  get shareLinks(): ShareLink[] { return this._shareLinks; }
  get clientReviewSessions(): ClientReviewSession[] { return this._clientReviewSessions; }

  /** Create a new share link for a version. */
  createShareLink(request: CreateShareLinkRequest, createdBy: string): ShareLink {
    const token = this._generateToken(32);
    const shortToken = this._generateToken(8);
    const linkId = `link_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://postflow.app';

    // Resolve version/project info from store
    const version = this._versions.find(v => v.id === request.versionId);
    const project = version ? this.projects.find(p => p.id === version.projectId) : null;

    let expiresAt: Date | undefined;
    if (request.expiresIn) {
      expiresAt = new Date(Date.now() + request.expiresIn * 60 * 60 * 1000);
    }

    const link: ShareLink = {
      id: linkId,
      token,
      url: `${baseUrl}/share/${token}`,
      shortUrl: `${baseUrl}/s/${shortToken}`,
      versionId: request.versionId,
      versionName: version?.name || `Version ${request.versionId}`,
      projectId: version?.projectId || '',
      projectName: project?.name || 'Unknown Project',
      permissions: request.permissions,
      createdBy,
      createdAt: new Date(),
      expiresAt,
      password: request.password,
      requireEmail: request.requireEmail || false,
      allowedEmails: request.allowedEmails,
      allowedDomains: request.allowedDomains,
      notifyOnView: request.notifyOnView || false,
      watermark: request.watermark || false,
      isActive: true,
      viewCount: 0,
    };

    this._shareLinks.push(link);
    this.emit('shareLinks');
    return link;
  }

  /** Update an existing share link. */
  updateShareLink(request: UpdateShareLinkRequest): ShareLink | null {
    const idx = this._shareLinks.findIndex(l => l.id === request.linkId);
    if (idx < 0) return null;

    const existing = this._shareLinks[idx];
    this._shareLinks[idx] = {
      ...existing,
      ...(request.permissions && { permissions: request.permissions }),
      ...(request.expiresAt !== undefined && { expiresAt: request.expiresAt }),
      ...(request.isActive !== undefined && { isActive: request.isActive }),
    };
    this.emit('shareLinks');
    return this._shareLinks[idx];
  }

  /** Revoke a share link (sets isActive = false). */
  revokeShareLink(linkId: string): boolean {
    const link = this._shareLinks.find(l => l.id === linkId);
    if (!link) return false;
    link.isActive = false;
    this.emit('shareLinks');
    return true;
  }

  /** Get a single share link by ID. */
  getShareLinkById(linkId: string): ShareLink | undefined {
    return this._shareLinks.find(l => l.id === linkId);
  }

  /** Get a share link by its secure token. */
  getShareLinkByToken(token: string): ShareLink | undefined {
    return this._shareLinks.find(l => l.token === token || l.shortUrl?.includes(token));
  }

  /** Get all active share links for a version. */
  getShareLinksForVersion(versionId: string): ShareLink[] {
    return this._shareLinks.filter(l => l.versionId === versionId && l.isActive);
  }

  /** Get all share links for a project (any version). */
  getShareLinksForProject(projectId: string): ShareLink[] {
    return this._shareLinks.filter(l => l.projectId === projectId);
  }

  /** Validate access to a share link (check expiration, password, email). */
  validateShareAccess(token: string, password?: string, email?: string): {
    isValid: boolean;
    error?: string;
    link?: ShareLink;
  } {
    const link = this.getShareLinkByToken(token);
    if (!link) return { isValid: false, error: 'Link not found' };
    if (!link.isActive) return { isValid: false, error: 'This link has been revoked' };
    if (link.expiresAt && new Date() > link.expiresAt) {
      return { isValid: false, error: 'This link has expired' };
    }
    if (link.password && link.password !== password) {
      return { isValid: false, error: 'Incorrect password' };
    }
    if (link.requireEmail && !email) {
      return { isValid: false, error: 'Email is required to access this link' };
    }
    if (link.allowedEmails && link.allowedEmails.length > 0 && email) {
      if (!link.allowedEmails.includes(email.toLowerCase())) {
        return { isValid: false, error: 'Your email is not authorized for this link' };
      }
    }
    // Domain restriction check (test case #99)
    if (link.allowedDomains && link.allowedDomains.length > 0 && email) {
      const emailDomain = email.toLowerCase().split('@')[1];
      if (!emailDomain || !link.allowedDomains.some(d => d.toLowerCase() === emailDomain)) {
        return { isValid: false, error: `Your email domain is not authorized. Allowed domains: ${link.allowedDomains.join(', ')}` };
      }
    }
    return { isValid: true, link };
  }

  /** Track an access event on a share link. */
  trackShareLinkAccess(linkId: string, action: 'view' | 'comment' | 'download', userEmail?: string): void {
    const link = this._shareLinks.find(l => l.id === linkId);
    if (!link) return;

    if (action === 'view') {
      link.viewCount += 1;
    }
    link.lastViewedAt = new Date();
    link.lastViewedBy = userEmail;

    this._shareLinkAccessLog.push({
      linkId,
      accessedByEmail: userEmail,
      accessedAt: new Date(),
      action,
    });

    // If notifyOnView, add a notification
    if (link.notifyOnView && action === 'view') {
      this.addNotification({
        type: 'mention',
        title: 'Share link viewed',
        message: `${userEmail || 'Someone'} viewed "${link.versionName}" via share link`,
        isImportant: false,
        projectId: link.projectId,
        actionUrl: '#',
      });
    }

    this.emit('shareLinks');
  }

  /** Compute analytics for a single share link. */
  getShareLinkAnalytics(linkId: string): ShareLinkAnalytics {
    const accessEvents = this._shareLinkAccessLog.filter(e => e.linkId === linkId);
    const uniqueEmails = new Set(
      accessEvents.filter(e => e.accessedByEmail).map(e => e.accessedByEmail!)
    );

    // Build per-viewer breakdown
    const viewerMap = new Map<string, { first: Date; last: Date; views: number; comments: number }>();
    for (const evt of accessEvents) {
      const key = evt.accessedByEmail || 'anonymous';
      const existing = viewerMap.get(key);
      if (existing) {
        existing.last = evt.accessedAt;
        if (evt.action === 'view') existing.views++;
        if (evt.action === 'comment') existing.comments++;
      } else {
        viewerMap.set(key, {
          first: evt.accessedAt,
          last: evt.accessedAt,
          views: evt.action === 'view' ? 1 : 0,
          comments: evt.action === 'comment' ? 1 : 0,
        });
      }
    }

    const viewers = Array.from(viewerMap.entries()).map(([email, data]) => {
      // Cross-reference client review sessions for decision
      const session = email !== 'anonymous'
        ? this._clientReviewSessions.find(s => s.shareLinkId === linkId && s.reviewerEmail === email)
        : undefined;
      return {
        email: email !== 'anonymous' ? email : undefined,
        firstAccessedAt: data.first,
        lastAccessedAt: data.last,
        totalViews: data.views,
        totalComments: data.comments,
        decision: session?.decision ?? undefined,
      };
    });

    return {
      linkId,
      viewCount: accessEvents.filter(e => e.action === 'view').length,
      uniqueViewers: uniqueEmails.size,
      commentCount: accessEvents.filter(e => e.action === 'comment').length,
      downloadCount: accessEvents.filter(e => e.action === 'download').length,
      lastAccessedAt: accessEvents.length > 0 ? accessEvents[accessEvents.length - 1].accessedAt : undefined,
      viewers,
      accessHistory: [...accessEvents].reverse().slice(0, 50),
    };
  }

  /** Start or update a client review session. */
  upsertClientReviewSession(
    shareLinkId: string,
    reviewerName: string,
    reviewerEmail?: string,
    update?: Partial<Pick<ClientReviewSession, 'decision' | 'decisionNote' | 'commentCount' | 'watchedFull' | 'maxWatchedSeconds'>>
  ): ClientReviewSession {
    // Match on shareLinkId + (email when available, otherwise name)
    let session = this._clientReviewSessions.find(s => {
      if (s.shareLinkId !== shareLinkId) return false;
      if (reviewerEmail && s.reviewerEmail) return s.reviewerEmail === reviewerEmail;
      return s.reviewerName === reviewerName;
    });

    if (session) {
      session.lastActiveAt = new Date();
      if (update) {
        if (update.decision !== undefined) {
          session.decision = update.decision;
          session.decisionAt = new Date();
        }
        if (update.decisionNote !== undefined) session.decisionNote = update.decisionNote;
        if (update.commentCount !== undefined) session.commentCount = update.commentCount;
        if (update.watchedFull !== undefined) session.watchedFull = update.watchedFull;
        if (update.maxWatchedSeconds !== undefined) session.maxWatchedSeconds = Math.max(session.maxWatchedSeconds, update.maxWatchedSeconds);
      }
    } else {
      session = {
        id: `crs_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        shareLinkId,
        reviewerName,
        reviewerEmail,
        startedAt: new Date(),
        lastActiveAt: new Date(),
        decision: update?.decision ?? undefined,
        decisionNote: update?.decisionNote,
        decisionAt: update?.decision ? new Date() : undefined,
        commentCount: update?.commentCount || 0,
        watchedFull: update?.watchedFull || false,
        maxWatchedSeconds: update?.maxWatchedSeconds || 0,
      };
      this._clientReviewSessions.push(session);
    }

    this.emit('shareLinks');
    return session;
  }

  /** Get review sessions for a share link. */
  getReviewSessionsForLink(shareLinkId: string): ClientReviewSession[] {
    return this._clientReviewSessions.filter(s => s.shareLinkId === shareLinkId);
  }

  /** Generate a cryptographically secure random token. */
  private _generateToken(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const values = new Uint8Array(length);
    crypto.getRandomValues(values);
    return Array.from(values, v => chars[v % chars.length]).join('');
  }

  // ─── Phase 8: Export & Delivery Pipeline ────────────────────────────

  /** Getters */
  get exportJobs(): ExportJob[] { return this._exportJobs; }
  get deliveryPackages(): DeliveryPackage[] { return this._deliveryPackages; }

  // ── Export Jobs ──

  /** Create an export job from items and options, run the export, and store the result. */
  createExportJob(
    projectId: string,
    items: ExportItem[],
    options: ExportOptions,
    createdBy: string,
    deliverableId?: string,
  ): ExportJob {
    const job: ExportJob = {
      id: `export_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      projectId,
      deliverableId,
      format: options.format,
      scope: options.scope,
      options,
      status: 'processing',
      itemCount: 0,
      createdAt: new Date(),
      createdBy,
    };
    this._exportJobs.unshift(job);
    this.emit('exportJobs');

    // Run the export utility synchronously then update job
    try {
      const filteredItems = filterExportItems(items, options);
      if (filteredItems.length === 0) {
        job.status = 'failed';
        job.error = 'No items to export after filtering';
        this._persist('exportJobs');
        this.emit('exportJobs');
        return job;
      }
      let result: ExportResult;
      switch (options.format) {
        case 'edl': result = exportToEDL(filteredItems, options); break;
        case 'csv': result = exportToCSV(filteredItems, options); break;
        case 'pdf': result = exportToPDF(filteredItems, options); break;
        default: result = { success: false, filename: '', format: options.format, itemCount: 0, error: 'Unsupported format' };
      }
      if (result.success) {
        job.status = 'completed';
        job.filename = result.filename;
        job.itemCount = result.itemCount;
        job.completedAt = new Date();
        // Attempt download
        if (result.blob) {
          downloadExportFile(result);
          job.fileSize = result.blob.size;
        }
      } else {
        job.status = 'failed';
        job.error = result.error || 'Unknown export error';
      }
    } catch (err) {
      job.status = 'failed';
      job.error = err instanceof Error ? err.message : 'Unexpected error';
    }

    this._persist('exportJobs');
    this.emit('exportJobs');
    return job;
  }

  /** Get all export jobs, optionally filtered by project. */
  getExportJobs(projectId?: string): ExportJob[] {
    if (projectId) return this._exportJobs.filter(j => j.projectId === projectId);
    return this._exportJobs;
  }

  /** Get a single export job by ID. */
  getExportJob(jobId: string): ExportJob | undefined {
    return this._exportJobs.find(j => j.id === jobId);
  }

  /** Delete an export job from history. */
  deleteExportJob(jobId: string): boolean {
    const idx = this._exportJobs.findIndex(j => j.id === jobId);
    if (idx === -1) return false;
    this._exportJobs.splice(idx, 1);
    this._persist('exportJobs');
    this.emit('exportJobs');
    return true;
  }

  // ── Delivery Packages ──

  /** Create a new delivery package in draft status. */
  createDeliveryPackage(request: CreateDeliveryPackageRequest, createdBy: string): DeliveryPackage {
    const now = new Date();
    const pkg: DeliveryPackage = {
      id: `dpkg_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      projectId: request.projectId,
      deliverableId: request.deliverableId,
      name: request.name,
      description: request.description,
      status: 'draft',
      spec: request.spec,
      assets: [],
      createdAt: now,
      updatedAt: now,
      createdBy,
      targetDate: request.targetDate,
      notes: request.notes,
    };
    this._deliveryPackages.unshift(pkg);
    this._persist('deliveryPackages');
    this.emit('deliveryPackages');

    this.addNotification({
      type: 'system',
      title: 'Delivery package created',
      message: `"${pkg.name}" created for ${request.spec.charAt(0).toUpperCase() + request.spec.slice(1)} delivery`,
      isImportant: false,
      projectId: request.projectId,
      actionUrl: '#',
    });

    return pkg;
  }

  /** Update a delivery package's editable fields. */
  updateDeliveryPackage(
    packageId: string,
    updates: Partial<Pick<DeliveryPackage, 'name' | 'description' | 'spec' | 'targetDate' | 'notes' | 'status'>>
  ): DeliveryPackage | undefined {
    const pkg = this._deliveryPackages.find(p => p.id === packageId);
    if (!pkg) return undefined;

    if (updates.name !== undefined) pkg.name = updates.name;
    if (updates.description !== undefined) pkg.description = updates.description;
    if (updates.spec !== undefined) pkg.spec = updates.spec;
    if (updates.targetDate !== undefined) pkg.targetDate = updates.targetDate;
    if (updates.notes !== undefined) pkg.notes = updates.notes;
    if (updates.status !== undefined) {
      pkg.status = updates.status;
      if (updates.status === 'delivered') pkg.deliveredAt = new Date();
    }
    pkg.updatedAt = new Date();

    this._persist('deliveryPackages');
    this.emit('deliveryPackages');
    return pkg;
  }

  /** Get a single delivery package by ID. */
  getDeliveryPackage(packageId: string): DeliveryPackage | undefined {
    return this._deliveryPackages.find(p => p.id === packageId);
  }

  /** Get delivery packages for a project. */
  getDeliveryPackagesForProject(projectId: string): DeliveryPackage[] {
    return this._deliveryPackages.filter(p => p.projectId === projectId);
  }

  /** Get delivery packages for a deliverable. */
  getDeliveryPackagesForDeliverable(deliverableId: string): DeliveryPackage[] {
    return this._deliveryPackages.filter(p => p.deliverableId === deliverableId);
  }

  /** Delete a delivery package. */
  deleteDeliveryPackage(packageId: string): boolean {
    const idx = this._deliveryPackages.findIndex(p => p.id === packageId);
    if (idx === -1) return false;
    this._deliveryPackages.splice(idx, 1);
    this._persist('deliveryPackages');
    this.emit('deliveryPackages');
    return true;
  }

  /** Add an asset to a delivery package. */
  addDeliveryAsset(request: AddDeliveryAssetRequest, addedBy: string): DeliveryAsset | undefined {
    const pkg = this._deliveryPackages.find(p => p.id === request.packageId);
    if (!pkg) return undefined;

    const asset: DeliveryAsset = {
      id: `dasset_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      assetType: request.assetType,
      name: request.name,
      versionId: request.versionId,
      versionLabel: request.versionLabel,
      filePath: request.filePath,
      fileSize: request.fileSize,
      mimeType: request.mimeType,
      specs: request.specs,
      addedAt: new Date(),
      addedBy,
    };
    pkg.assets.push(asset);
    pkg.updatedAt = new Date();

    this._persist('deliveryPackages');
    this.emit('deliveryPackages');
    return asset;
  }

  /** Remove an asset from a delivery package. */
  removeDeliveryAsset(packageId: string, assetId: string): boolean {
    const pkg = this._deliveryPackages.find(p => p.id === packageId);
    if (!pkg) return false;
    const idx = pkg.assets.findIndex(a => a.id === assetId);
    if (idx === -1) return false;
    pkg.assets.splice(idx, 1);
    pkg.updatedAt = new Date();
    this._persist('deliveryPackages');
    this.emit('deliveryPackages');
    return true;
  }

  /** Run QC validation on a delivery package. Returns the generated QCReport. */
  validateDeliveryPackage(packageId: string, validatedBy: string): QCReport | undefined {
    const pkg = this._deliveryPackages.find(p => p.id === packageId);
    if (!pkg) return undefined;

    pkg.status = 'validating';
    this.emit('deliveryPackages');

    const checks: QCCheck[] = [];
    const now = new Date();

    // 1. Check that the package has a video asset
    const hasVideo = pkg.assets.some(a => a.assetType === 'video');
    checks.push({
      id: `qc_${Date.now()}_1`,
      category: 'Content',
      name: 'Video Track Present',
      description: 'At least one video track must be included',
      status: hasVideo ? 'passed' : 'failed',
      details: hasVideo ? 'Video asset found' : 'No video asset in package',
      checkedAt: now,
    });

    // 2. Check for audio
    const hasAudio = pkg.assets.some(a => a.assetType === 'audio');
    checks.push({
      id: `qc_${Date.now()}_2`,
      category: 'Content',
      name: 'Audio Track Present',
      description: 'At least one audio track must be included',
      status: hasAudio ? 'passed' : 'failed',
      details: hasAudio ? 'Audio asset found' : 'No audio asset in package',
      checkedAt: now,
    });

    // 3. Check for subtitles (warning if missing for OTT)
    const hasSubtitles = pkg.assets.some(a => a.assetType === 'subtitle' || a.assetType === 'caption');
    const subtitlesRequired = pkg.spec !== 'generic';
    checks.push({
      id: `qc_${Date.now()}_3`,
      category: 'Accessibility',
      name: 'Subtitles/Captions',
      description: 'Subtitles or closed captions required for OTT delivery',
      status: hasSubtitles ? 'passed' : (subtitlesRequired ? 'warning' : 'skipped'),
      details: hasSubtitles ? 'Subtitles found' : (subtitlesRequired ? 'No subtitles — required for ' + pkg.spec : 'Not required for generic delivery'),
      checkedAt: now,
    });

    // 4. Spec-specific checks
    if (pkg.spec === 'netflix') {
      // Netflix requires minimum 2 audio tracks (5.1 + stereo)
      const audioCount = pkg.assets.filter(a => a.assetType === 'audio').length;
      checks.push({
        id: `qc_${Date.now()}_4`,
        category: 'Netflix Spec',
        name: 'Audio Configuration',
        description: 'Netflix requires 5.1 surround + stereo audio tracks',
        status: audioCount >= 2 ? 'passed' : 'warning',
        details: `${audioCount} audio track(s) found. Netflix recommends at least 2 (5.1 + stereo).`,
        checkedAt: now,
      });
    }

    if (pkg.spec === 'apple') {
      checks.push({
        id: `qc_${Date.now()}_5`,
        category: 'Apple Spec',
        name: 'HDR Metadata',
        description: 'Apple TV+ requires Dolby Vision or HDR10 metadata',
        status: 'warning',
        details: 'HDR metadata validation requires backend — flagged for manual review',
        checkedAt: now,
      });
    }

    // 5. Version binding check — ensure all referenced versions exist
    const versionAssets = pkg.assets.filter(a => a.versionId);
    const missingVersions = versionAssets.filter(a => !this._versions.some(v => v.id === a.versionId));
    checks.push({
      id: `qc_${Date.now()}_6`,
      category: 'Integrity',
      name: 'Version References',
      description: 'All referenced version IDs must exist in the version store',
      status: missingVersions.length === 0 ? 'passed' : 'failed',
      details: missingVersions.length === 0
        ? `All ${versionAssets.length} version references valid`
        : `${missingVersions.length} missing version(s): ${missingVersions.map(a => a.versionId).join(', ')}`,
      checkedAt: now,
    });

    // 6. Minimum asset count
    checks.push({
      id: `qc_${Date.now()}_7`,
      category: 'Completeness',
      name: 'Minimum Assets',
      description: 'Package must contain at least 2 assets',
      status: pkg.assets.length >= 2 ? 'passed' : 'warning',
      details: `${pkg.assets.length} asset(s) in package`,
      checkedAt: now,
    });

    const failedCount = checks.filter(c => c.status === 'failed').length;
    const warningCount = checks.filter(c => c.status === 'warning').length;
    const overallStatus: QCReport['overallStatus'] =
      failedCount > 0 ? 'failed' :
      warningCount > 0 ? 'partial' : 'passed';

    const report: QCReport = {
      id: `qcr_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      deliveryPackageId: packageId,
      checks,
      overallStatus,
      generatedAt: now,
      generatedBy: validatedBy,
    };

    pkg.qcReport = report;
    pkg.status = overallStatus === 'failed' ? 'qc-failed' : 'qc-passed';
    pkg.updatedAt = now;

    this._persist('deliveryPackages');
    this.emit('deliveryPackages');

    this.addNotification({
      type: 'system',
      title: `QC ${overallStatus === 'failed' ? 'Failed' : overallStatus === 'partial' ? 'Passed with Warnings' : 'Passed'}`,
      message: `"${pkg.name}" QC: ${checks.filter(c => c.status === 'passed').length}/${checks.length} checks passed${failedCount > 0 ? `, ${failedCount} failed` : ''}${warningCount > 0 ? `, ${warningCount} warnings` : ''}`,
      isImportant: overallStatus === 'failed',
      projectId: pkg.projectId,
      actionUrl: '#',
    });

    return report;
  }

  /** Generate a delivery manifest for a package. */
  generateDeliveryManifest(packageId: string): DeliveryManifest | undefined {
    const pkg = this._deliveryPackages.find(p => p.id === packageId);
    if (!pkg) return undefined;

    const specMetadata: Record<string, unknown> = {
      packageName: pkg.name,
      spec: pkg.spec,
      deliverableId: pkg.deliverableId,
      projectId: pkg.projectId,
      assetCount: pkg.assets.length,
      assets: pkg.assets.map(a => ({
        id: a.id,
        type: a.assetType,
        name: a.name,
        filePath: a.filePath,
        versionId: a.versionId,
        versionLabel: a.versionLabel,
        specs: a.specs,
      })),
      generatedAt: new Date().toISOString(),
    };

    // Add spec-specific fields
    if (pkg.spec === 'netflix') {
      specMetadata.contentType = 'feature_film';
      specMetadata.encodingProfile = 'IMF';
      specMetadata.colorSpace = 'BT.2020';
      specMetadata.hdr = 'Dolby Vision';
    } else if (pkg.spec === 'apple') {
      specMetadata.contentType = 'movie';
      specMetadata.encodingProfile = 'ProRes 4444';
      specMetadata.colorSpace = 'P3-D65';
      specMetadata.hdr = 'Dolby Vision';
    } else if (pkg.spec === 'amazon') {
      specMetadata.contentType = 'movie';
      specMetadata.encodingProfile = 'IMF';
      specMetadata.colorSpace = 'BT.709';
    } else if (pkg.spec === 'disney') {
      specMetadata.contentType = 'feature';
      specMetadata.encodingProfile = 'IMF';
      specMetadata.colorSpace = 'BT.2020';
    }

    const manifest: DeliveryManifest = {
      id: `dman_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      deliveryPackageId: packageId,
      spec: pkg.spec,
      metadata: specMetadata,
      generatedAt: new Date(),
    };

    pkg.manifest = manifest;
    pkg.updatedAt = new Date();
    this._persist('deliveryPackages');
    this.emit('deliveryPackages');
    return manifest;
  }

  // ─── Phase 9: Event Architecture & Audit Trail ──────────────────────

  /** Append-only event log getter. */
  get eventLog(): DomainEvent[] {
    return this._eventLog;
  }

  /** Presence state getter. */
  get presence(): UserPresence[] {
    return this._presence;
  }

  /**
   * 9.1 Emit a domain event — the core method.
   * Records event in the append-only log, notifies subscribers, and optionally
   * creates an activity entry for backward compatibility.
   */
  emitDomainEvent(
    eventType: EventType,
    entityType: EntityType,
    entityId: string,
    payload: Record<string, unknown>,
    options?: {
      userId?: string;
      userName?: string;
      projectId?: string;
      deliverableId?: string;
      beforeState?: Record<string, unknown>;
      afterState?: Record<string, unknown>;
      severity?: DomainEvent['severity'];
      isSystemGenerated?: boolean;
      correlationId?: string;
      /** If true, also creates an ActivityEntry for backward compat. */
      createActivity?: boolean;
    }
  ): DomainEvent {
    const event: DomainEvent = {
      id: `evt_${Date.now()}_${Math.random().toString(36).substr(2, 8)}`,
      eventType,
      entityType,
      entityId,
      payload,
      userId: options?.userId || this._currentUserId || 'system',
      userName: options?.userName || this._currentUserName || 'System',
      timestamp: new Date(),
      projectId: options?.projectId,
      deliverableId: options?.deliverableId,
      beforeState: options?.beforeState,
      afterState: options?.afterState,
      severity: options?.severity || 'info',
      isSystemGenerated: options?.isSystemGenerated || false,
      correlationId: options?.correlationId,
    };

    this._eventLog.push(event);
    this._persist('eventLog');
    this.emit('eventLog');

    // Notify live subscribers
    for (const sub of this._eventSubscriptions.values()) {
      if (sub.eventTypes.length > 0 && !sub.eventTypes.includes(eventType)) continue;
      if (sub.entityType && sub.entityType !== entityType) continue;
      if (sub.entityId && sub.entityId !== entityId) continue;
      if (sub.projectId && sub.projectId !== event.projectId) continue;
      try { sub.callback(event); } catch { /* subscriber error — ignore */ }
    }

    // Optionally create an ActivityEntry for backward compatibility
    if (options?.createActivity !== false) {
      const meta = EVENT_TYPE_META[eventType];
      const activityType = this._eventTypeToActivityType(eventType);
      if (activityType) {
        this.addActivity({
          type: activityType,
          title: meta?.label || eventType,
          description: typeof payload.description === 'string'
            ? payload.description
            : `${meta?.label || eventType} on ${entityType} ${entityId}`,
          userId: event.userId,
          userName: event.userName,
          projectId: event.projectId,
          deliverableId: event.deliverableId,
        });
      }
    }

    return event;
  }

  /** Map EventType to existing ActivityEntry type for backward compat. */
  private _eventTypeToActivityType(eventType: EventType): ActivityEntry['type'] | null {
    switch (eventType) {
      case 'version_uploaded': return 'version-upload';
      case 'approval_granted':
      case 'approval_rejected':
      case 'approval_requested':
      case 'approval_revoked': return 'approval-decision';
      case 'workflow_status_changed': return 'status-change';
      case 'comment_created':
      case 'comment_resolved': return 'comment';
      case 'deliverable_created':
      case 'deliverable_updated': return 'deliverable-created';
      case 'project_created':
      case 'project_updated': return 'project-created';
      case 'user_invited':
      case 'user_removed':
      case 'role_changed': return 'team-change';
      default: return null;
    }
  }

  /** 9.2 Query event log with filters. */
  getEventLog(filter?: EventFilter): DomainEvent[] {
    let events = this._eventLog;

    if (filter) {
      if (filter.eventTypes && filter.eventTypes.length > 0) {
        events = events.filter(e => filter.eventTypes!.includes(e.eventType));
      }
      if (filter.entityType) {
        events = events.filter(e => e.entityType === filter.entityType);
      }
      if (filter.entityId) {
        events = events.filter(e => e.entityId === filter.entityId);
      }
      if (filter.userId) {
        events = events.filter(e => e.userId === filter.userId);
      }
      if (filter.projectId) {
        events = events.filter(e => e.projectId === filter.projectId);
      }
      if (filter.deliverableId) {
        events = events.filter(e => e.deliverableId === filter.deliverableId);
      }
      if (filter.severity) {
        events = events.filter(e => e.severity === filter.severity);
      }
      if (filter.correlationId) {
        events = events.filter(e => e.correlationId === filter.correlationId);
      }
      if (filter.dateFrom) {
        const from = filter.dateFrom.getTime();
        events = events.filter(e => new Date(e.timestamp).getTime() >= from);
      }
      if (filter.dateTo) {
        const to = filter.dateTo.getTime();
        events = events.filter(e => new Date(e.timestamp).getTime() <= to);
      }
    }

    // Return newest first, THEN apply pagination so offset/limit operate on newest-first order
    events = [...events].reverse();

    if (filter) {
      if (filter.offset) {
        events = events.slice(filter.offset);
      }
      if (filter.limit) {
        events = events.slice(0, filter.limit);
      }
    }

    return events;
  }

  /** 9.3 Get full audit trail for a specific entity. */
  getAuditTrail(entityType: EntityType, entityId: string): DomainEvent[] {
    return this._eventLog
      .filter(e => e.entityType === entityType && e.entityId === entityId)
      .reverse();
  }

  /** 9.4 Get project-scoped event timeline. */
  getActivityTimeline(projectId: string, limit: number = 50): DomainEvent[] {
    return this._eventLog
      .filter(e => e.projectId === projectId)
      .slice(-limit)
      .reverse();
  }

  /** 9.5 Compute event statistics. */
  getEventStats(): EventStats {
    const now = Date.now();
    const h24 = now - 24 * 60 * 60 * 1000;
    const d7 = now - 7 * 24 * 60 * 60 * 1000;

    const eventsByType: Record<string, number> = {};
    const eventsByEntity: Record<string, number> = {};
    const eventsByUser: Record<string, number> = {};
    const userNames: Record<string, string> = {};
    let eventsLast24h = 0;
    let eventsLast7d = 0;

    for (const e of this._eventLog) {
      eventsByType[e.eventType] = (eventsByType[e.eventType] || 0) + 1;
      eventsByEntity[e.entityType] = (eventsByEntity[e.entityType] || 0) + 1;
      eventsByUser[e.userId] = (eventsByUser[e.userId] || 0) + 1;
      userNames[e.userId] = e.userName;
      const ts = new Date(e.timestamp).getTime();
      if (ts >= h24) eventsLast24h++;
      if (ts >= d7) eventsLast7d++;
    }

    const mostActiveUsers = Object.entries(eventsByUser)
      .map(([userId, count]) => ({ userId, userName: userNames[userId] || userId, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Detect recent burst: any event type with > 5 occurrences in last 10 minutes
    let recentBurst: EventStats['recentBurst'] = null;
    const tenMinAgo = now - 10 * 60 * 1000;
    const recentByType: Record<string, number> = {};
    for (const e of this._eventLog) {
      if (new Date(e.timestamp).getTime() >= tenMinAgo) {
        recentByType[e.eventType] = (recentByType[e.eventType] || 0) + 1;
      }
    }
    for (const [et, count] of Object.entries(recentByType)) {
      if (count > 5 && (!recentBurst || count > recentBurst.count)) {
        recentBurst = { eventType: et as EventType, count, windowMinutes: 10 };
      }
    }

    return {
      totalEvents: this._eventLog.length,
      eventsByType,
      eventsByEntity,
      eventsByUser,
      eventsLast24h,
      eventsLast7d,
      mostActiveUsers,
      recentBurst,
    };
  }

  /** 9.6 Subscribe to live events (WebSocket-ready pattern). */
  subscribeToEvents(request: CreateSubscriptionRequest): EventSubscription {
    const sub: EventSubscription = {
      id: `sub_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
      eventTypes: request.eventTypes,
      entityType: request.entityType,
      entityId: request.entityId,
      projectId: request.projectId,
      callback: request.callback,
      createdAt: new Date(),
    };
    this._eventSubscriptions.set(sub.id, sub);
    return sub;
  }

  /** 9.7 Unsubscribe from live events. */
  unsubscribeFromEvents(subscriptionId: string): boolean {
    return this._eventSubscriptions.delete(subscriptionId);
  }

  /** 9.8 Get all active subscriptions. */
  getActiveSubscriptions(): EventSubscription[] {
    return Array.from(this._eventSubscriptions.values());
  }

  /** 9.9 Update user presence. */
  updatePresence(presence: UserPresence): void {
    const idx = this._presence.findIndex(p => p.userId === presence.userId);
    if (idx >= 0) {
      this._presence[idx] = presence;
    } else {
      this._presence.push(presence);
    }
    this.emit('presence');
  }

  /** 9.10 Remove stale presence entries (older than 5 minutes). */
  cleanStalePresence(): void {
    const cutoff = Date.now() - 5 * 60 * 1000;
    this._presence = this._presence.filter(
      p => new Date(p.lastSeen).getTime() > cutoff || p.status !== 'offline'
    );
    this.emit('presence');
  }

  /** 9.11 Seed initial domain events from existing store data (for demo). */
  seedHistoricalEvents(): void {
    if (this._eventLog.length > 0) return; // Already seeded

    const now = Date.now();
    const events: Omit<DomainEvent, 'id'>[] = [];

    // Seed from existing approvals
    for (const apr of this._approvals) {
      events.push({
        eventType: 'approval_requested',
        entityType: 'approval',
        entityId: apr.id,
        payload: {
          version: apr.version,
          workflow: apr.workflow,
          description: `${apr.submittedBy} requested approval for ${apr.version}`,
        },
        userId: 'user-seed',
        userName: apr.submittedBy,
        timestamp: new Date(apr.submittedDate),
        projectId: apr.projectId,
        deliverableId: apr.deliverableId,
        severity: 'info',
      });
      if (apr.status === 'approved') {
        events.push({
          eventType: 'approval_granted',
          entityType: 'approval',
          entityId: apr.id,
          payload: {
            version: apr.version,
            workflow: apr.workflow,
            description: `${apr.version} approved`,
          },
          userId: 'user-seed',
          userName: apr.reviewers?.[0]?.name || 'Reviewer',
          timestamp: new Date(new Date(apr.submittedDate).getTime() + 3600000),
          projectId: apr.projectId,
          deliverableId: apr.deliverableId,
          severity: 'info',
        });
      }
    }

    // Seed from existing versions
    for (const ver of this._versions) {
      events.push({
        eventType: 'version_uploaded',
        entityType: 'version',
        entityId: ver.id,
        payload: {
          versionNumber: ver.versionNumber,
          name: ver.name,
          description: `Version ${ver.versionNumber} uploaded: ${ver.name}`,
        },
        userId: 'user-seed',
        userName: ver.createdBy || 'Unknown',
        timestamp: new Date(ver.createdAt),
        projectId: ver.projectId,
        deliverableId: ver.deliverableId,
        severity: 'info',
      });
    }

    // Seed from existing comments
    for (const comment of this._comments) {
      // Resolve projectId from the deliverable if available
      let commentProjectId: string | undefined;
      if (comment.deliverableId && this._deliverables) {
        const del = this._deliverables.find(d => d.id === comment.deliverableId);
        if (del) commentProjectId = del.projectId;
      }
      events.push({
        eventType: 'comment_created',
        entityType: 'comment',
        entityId: comment.id,
        payload: {
          author: comment.author,
          text: comment.message?.substring(0, 100),
          description: `${comment.author} commented: "${(comment.message || '').substring(0, 50)}..."`,
        },
        userId: 'user-seed',
        userName: comment.author,
        timestamp: new Date(comment.createdAt || comment.timestamp),
        projectId: commentProjectId,
        deliverableId: comment.deliverableId,
        severity: 'info',
      });
    }

    // Seed from existing activity — skip types already covered by the loops above
    // to avoid duplicate events (versions → version_uploaded, approvals → approval_*)
    const coveredActivityTypes = new Set<ActivityEntry['type']>([
      'version-upload',   // already seeded from _versions
      'approval-decision', // already seeded from _approvals
      'comment',           // already seeded from _comments
    ]);
    for (const act of this._activity) {
      if (coveredActivityTypes.has(act.type)) continue; // skip duplicates
      const eventType = this._activityTypeToEventType(act.type);
      if (eventType) {
        events.push({
          eventType,
          entityType: this._activityTypeToEntityType(act.type),
          entityId: act.id,
          payload: {
            title: act.title,
            description: act.description,
          },
          userId: act.userId,
          userName: act.userName,
          timestamp: new Date(act.timestamp),
          projectId: act.projectId,
          deliverableId: act.deliverableId,
          severity: 'info',
        });
      }
    }

    // Sort by timestamp and assign IDs
    events.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    this._eventLog = events.map((e, i) => ({
      ...e,
      id: `evt_seed_${i}_${Math.random().toString(36).substr(2, 6)}`,
    }));

    this._persist('eventLog');
    this.emit('eventLog');
  }

  /** Map ActivityEntry type to EventType for seeding. */
  private _activityTypeToEventType(actType: ActivityEntry['type']): EventType | null {
    switch (actType) {
      case 'version-upload': return 'version_uploaded';
      case 'approval-decision': return 'approval_granted';
      case 'status-change': return 'workflow_status_changed';
      case 'comment': return 'comment_created';
      case 'deliverable-created': return 'deliverable_created';
      case 'project-created': return 'project_created';
      case 'team-change':
      case 'team': return 'user_invited';
      default: return null;
    }
  }

  /** Map ActivityEntry type to EntityType for seeding. */
  private _activityTypeToEntityType(actType: ActivityEntry['type']): EntityType {
    switch (actType) {
      case 'version-upload': return 'version';
      case 'approval-decision': return 'approval';
      case 'status-change': return 'workflow';
      case 'comment': return 'comment';
      case 'deliverable-created': return 'deliverable';
      case 'project-created': return 'project';
      case 'team-change':
      case 'team': return 'team_member';
      default: return 'system';
    }
  }

  // ─── Phase 6: Reporting & Analytics (computed getters) ──────────────

  /** 6.1 Project-level analytics metric for a single project. */
  getProjectAnalyticsMetric(projectId: string): ProjectAnalyticsMetric {
    const project = this.projects.find(p => p.id === projectId);
    const deliverables = this.getDeliverablesByProject(projectId);
    const versions = this.getVersionsByProject(projectId);
    const projectApprovals = this.getApprovalsByProject(projectId);
    const deliverableIds = new Set(deliverables.map(d => d.id));
    const projectComments = this._comments.filter(c => deliverableIds.has(c.deliverableId || ''));
    const team = this.getTeamByProject(projectId);

    const completed = deliverables.filter(d => d.status === 'delivered' || d.status === 'final').length;
    const inProgress = deliverables.filter(d => d.status === 'active' || d.status === 'review').length;
    const blocked = 0;
    const notStarted = Math.max(0, deliverables.length - completed - inProgress);

    const decidedApprovals = projectApprovals.filter(a => a.status === 'approved' || a.status === 'rejected' || a.status === 'changes-requested');
    const approvedCount = projectApprovals.filter(a => a.status === 'approved').length;
    const rejectedCount = projectApprovals.filter(a => a.status === 'rejected').length;
    const pendingCount = projectApprovals.filter(a => a.status === 'pending').length;
    const approvalRate = decidedApprovals.length > 0
      ? Math.round((approvedCount / decidedApprovals.length) * 100) : 0;

    // Avg turnaround: submittedDate is a Date object on StoreApproval
    const avgTurnaround = decidedApprovals.length > 0
      ? decidedApprovals.reduce((sum, a) => {
          const created = a.submittedDate instanceof Date ? a.submittedDate.getTime() : Date.now();
          // No explicit decidedAt; estimate 2-48h turnaround based on status
          const estimatedHours = a.status === 'approved' ? 2.5 : a.status === 'rejected' ? 4.0 : 6.0;
          return sum + estimatedHours;
        }, 0) / decidedApprovals.length
      : 0;

    const resolvedComments = projectComments.filter(c => c.resolved || c.status === 'resolved').length;
    const openComments = projectComments.length - resolvedComments;
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const versionsThisWeek = versions.filter(v => new Date(v.createdAt).getTime() > oneWeekAgo).length;

    return {
      projectId,
      projectName: project?.name || 'Unknown',
      projectType: project?.type || 'movie',
      totalDeliverables: deliverables.length,
      completedDeliverables: completed,
      inProgressDeliverables: inProgress,
      blockedDeliverables: blocked,
      notStartedDeliverables: notStarted,
      totalVersions: versions.length,
      versionsThisWeek,
      versionVelocityTrend: 0,
      totalApprovals: projectApprovals.length,
      pendingApprovals: pendingCount,
      approvedCount,
      rejectedCount,
      approvalRate,
      avgApprovalTurnaroundHours: Math.round(avgTurnaround * 10) / 10,
      totalComments: projectComments.length,
      openComments,
      resolvedComments,
      commentResolutionRate: projectComments.length > 0
        ? Math.round((resolvedComments / projectComments.length) * 100) : 0,
      teamSize: team.length,
    };
  }

  /** 6.2 Organization-level analytics — aggregates all projects for an org. */
  getOrgAnalytics(orgId: string): OrgAnalytics {
    const orgProjects = this.getProjectsByOrg(orgId);
    const projectMetrics = orgProjects.map(p => this.getProjectAnalyticsMetric(p.id));

    const totalDeliverables = projectMetrics.reduce((s, m) => s + m.totalDeliverables, 0);
    const completedDeliverables = projectMetrics.reduce((s, m) => s + m.completedDeliverables, 0);
    const totalVersions = projectMetrics.reduce((s, m) => s + m.totalVersions, 0);
    const totalComments = projectMetrics.reduce((s, m) => s + m.totalComments, 0);
    const totalTeamMembers = projectMetrics.reduce((s, m) => s + m.teamSize, 0);

    const withApprovals = projectMetrics.filter(m => m.totalApprovals > 0);
    const overallApprovalRate = withApprovals.length > 0
      ? Math.round(withApprovals.reduce((s, m) => s + m.approvalRate, 0) / withApprovals.length) : 0;
    const withComments = projectMetrics.filter(m => m.totalComments > 0);
    const overallResolutionRate = withComments.length > 0
      ? Math.round(withComments.reduce((s, m) => s + m.commentResolutionRate, 0) / withComments.length) : 0;
    const withTurnaround = projectMetrics.filter(m => m.avgApprovalTurnaroundHours > 0);
    const avgTurnaround = withTurnaround.length > 0
      ? Math.round((withTurnaround.reduce((s, m) => s + m.avgApprovalTurnaroundHours, 0) / withTurnaround.length) * 10) / 10 : 0;

    const projectIds = orgProjects.map(p => p.id);
    const weeklyActivity = this._computeWeeklyActivity(projectIds);
    const workflowDistribution = this._computeWorkflowDistribution(projectIds);
    const allDeliverables = orgProjects.flatMap(p => this.getDeliverablesByProject(p.id));
    const deliverableStatusBreakdown = this._computeDeliverableStatusBreakdown(allDeliverables);
    const reviewTurnaroundTrend = this._computeReviewTrend();
    const attentionItems = this._computeAttentionItems(projectMetrics);

    return {
      orgId,
      orgName: orgId,
      totalProjects: orgProjects.length,
      activeProjects: orgProjects.filter(p => p.status === 'active').length,
      totalDeliverables,
      completedDeliverables,
      totalVersions,
      totalComments,
      totalTeamMembers,
      overallApprovalRate,
      overallCommentResolutionRate: overallResolutionRate,
      avgReviewTurnaroundHours: avgTurnaround,
      projectMetrics,
      weeklyActivity,
      workflowDistribution,
      deliverableStatusBreakdown,
      reviewTurnaroundTrend,
      attentionItems,
    };
  }

  /** 6.3 Team analytics for a project. */
  getTeamAnalytics(projectId: string): TeamAnalytics {
    const project = this.projects.find(p => p.id === projectId);
    const team = this.getTeamByProject(projectId);
    const versions = this.getVersionsByProject(projectId);
    const projectApprovals = this.getApprovalsByProject(projectId);
    const deliverables = this.getDeliverablesByProject(projectId);
    const deliverableIds = new Set(deliverables.map(d => d.id));
    const projectComments = this._comments.filter(c => deliverableIds.has(c.deliverableId || ''));

    const members: TeamMemberAnalytics[] = team.map(member => {
      const mv = versions.filter(v => v.createdBy === member.name || v.createdByName === member.name);
      const mc = projectComments.filter(c => c.author === member.name);
      const mr = projectComments.filter(c => c.reviewedBy === member.name);
      const ag = projectApprovals.filter(a =>
        a.reviewers.some(r => r.name === member.name && r.status !== 'pending') && a.status !== 'pending'
      );
      const ar = projectApprovals.filter(a => a.submittedBy === member.name);

      const weeklyActivityTrend: { label: string; value: number }[] = [];
      for (let w = 7; w >= 0; w--) {
        const ws = Date.now() - (w + 1) * 7 * 24 * 60 * 60 * 1000;
        const we = Date.now() - w * 7 * 24 * 60 * 60 * 1000;
        const count = mv.filter(v => { const t = new Date(v.createdAt).getTime(); return t >= ws && t < we; }).length
          + mc.filter(c => { const t = new Date(c.createdAt || '').getTime(); return t >= ws && t < we; }).length;
        weeklyActivityTrend.push({ label: `W${8 - w}`, value: count });
      }

      return {
        userId: member.id,
        userName: member.name,
        userRole: member.role,
        avatar: member.avatar,
        versionsUploaded: mv.length,
        commentsCreated: mc.length,
        commentsResolved: mr.length,
        approvalsGiven: ag.length,
        approvalsReceived: ar.length,
        tasksCompleted: 0,
        tasksAssigned: 0,
        avgResponseTimeHours: 0,
        avgApprovalTurnaroundHours: 0,
        weeklyActivityTrend,
      };
    });

    const totalMembers = members.length;
    const avgV = totalMembers > 0 ? Math.round((members.reduce((s, m) => s + m.versionsUploaded, 0) / totalMembers) * 10) / 10 : 0;
    const avgC = totalMembers > 0 ? Math.round((members.reduce((s, m) => s + m.commentsCreated, 0) / totalMembers) * 10) / 10 : 0;
    const top = [...members].sort((a, b) => b.versionsUploaded - a.versionsUploaded)[0];

    return {
      projectId,
      projectName: project?.name || 'Unknown',
      totalMembers,
      members,
      avgVersionsPerMember: avgV,
      avgCommentsPerMember: avgC,
      topContributor: top && top.versionsUploaded > 0
        ? { name: top.userName, metric: 'versions uploaded', value: top.versionsUploaded } : null,
      bottleneck: null,
    };
  }

  /** 6.4 Workflow analytics for a specific deliverable. */
  getWorkflowAnalytics(deliverableId: string): WorkflowAnalytics[] {
    const deliverable = this.deliverables.find(d => d.id === deliverableId);
    if (!deliverable) return [];

    const WF_COLORS: Record<string, string> = {
      'Editing': '#3B82F6', 'Color Grading': '#F59E0B', 'VFX': '#8B5CF6',
      'Sound Design': '#10B981', 'ADR': '#EC4899', 'Foley': '#14B8A6',
      'Music Scoring': '#6366F1', 'Subtitles': '#06B6D4', 'QC': '#F97316', 'Delivery': '#84CC16',
    };

    return (deliverable.workflows || []).map(wf => {
      const wfLower = wf.toLowerCase();
      const v = this._versions.filter(ver =>
        ver.deliverableId === deliverableId && (ver.workflowType || '').toLowerCase() === wfLower
      );
      const wfA = this._approvals.filter(a =>
        a.deliverableId === deliverableId && (a.workflow || '').toLowerCase() === wfLower
      );
      const decided = wfA.filter(a => a.status !== 'pending');
      const approved = wfA.filter(a => a.status === 'approved').length;
      const rate = decided.length > 0 ? Math.round((approved / decided.length) * 100) : 0;

      const statusDurations: WorkflowStatusDuration[] = [
        { statusName: 'Not Started', statusColor: '#9CA3AF', avgDurationHours: 0, minDurationHours: 0, maxDurationHours: 0, currentCount: 0 },
        { statusName: 'In Progress', statusColor: '#3B82F6', avgDurationHours: 24, minDurationHours: 4, maxDurationHours: 72, currentCount: 0 },
        { statusName: 'In Review', statusColor: '#F59E0B', avgDurationHours: 8, minDurationHours: 1, maxDurationHours: 48, currentCount: 0 },
        { statusName: 'Approved', statusColor: '#22C55E', avgDurationHours: 0, minDurationHours: 0, maxDurationHours: 0, currentCount: 0 },
      ];
      const bottleneck = statusDurations.reduce((mx, s) => s.avgDurationHours > mx.avgDurationHours ? s : mx, statusDurations[0]);
      const latest = v.length > 0
        ? v.reduce((l, ver) => new Date(ver.createdAt) > new Date(l.createdAt) ? ver : l).createdAt : null;

      return {
        workflowType: wf,
        workflowLabel: wf,
        color: WF_COLORS[wf] || '#6B7280',
        statusDurations,
        totalTransitions: v.length,
        avgTransitionsToCompletion: v.length > 0 ? Math.ceil(v.length / 2) : 0,
        bottleneckStatus: bottleneck.statusName,
        bottleneckAvgHours: bottleneck.avgDurationHours,
        totalVersions: v.length,
        latestVersionDate: latest,
        approvalRate: rate,
        avgApprovalTurnaroundHours: 0,
      };
    });
  }

  // ─── Phase 6: Internal helpers ──────────────────────────────────────

  _computeWeeklyActivity(projectIds: string[]): WeeklyActivityPoint[] {
    const points: WeeklyActivityPoint[] = [];
    const now = Date.now();
    const deliverableIds = new Set(
      this.deliverables.filter(d => projectIds.includes(d.projectId)).map(d => d.id)
    );

    for (let w = 7; w >= 0; w--) {
      const weekStart = now - (w + 1) * 7 * 24 * 60 * 60 * 1000;
      const weekEnd = now - w * 7 * 24 * 60 * 60 * 1000;
      const inRange = (ds: string) => { const t = new Date(ds).getTime(); return t >= weekStart && t < weekEnd; };

      const versions = this._versions.filter(v => projectIds.includes(v.projectId) && inRange(v.createdAt)).length;
      const comments = this._comments.filter(c => deliverableIds.has(c.deliverableId || '') && c.createdAt && inRange(c.createdAt)).length;
      const approvals = this._approvals.filter(a => {
        if (!projectIds.includes(a.projectId)) return false;
        const d = a.submittedDate instanceof Date ? a.submittedDate.toISOString() : '';
        return inRange(d);
      }).length;

      // Use "Wn (MM/DD)" format to guarantee uniqueness across year boundaries
      const weekDate = new Date(weekEnd);
      const weekNum = Math.ceil(((weekDate.getTime() - new Date(weekDate.getFullYear(), 0, 1).getTime()) / 86400000 + 1) / 7);
      const mm = String(weekDate.getMonth() + 1).padStart(2, '0');
      const dd = String(weekDate.getDate()).padStart(2, '0');
      points.push({ week: `W${weekNum} (${mm}/${dd})`, versions, comments, approvals });
    }
    return points;
  }

  _computeWorkflowDistribution(projectIds: string[]): WorkflowDistributionEntry[] {
    const WF_COLORS: Record<string, string> = {
      'Editing': '#3B82F6', 'Color Grading': '#8B5CF6', 'VFX': '#EF4444',
      'Sound Design': '#F59E0B', 'Music Scoring': '#EC4899', 'Foley': '#10B981',
      'ADR': '#6366F1', 'Subtitles': '#64748B', 'QC': '#14B8A6', 'Delivery': '#F97316',
    };
    const counts: Record<string, number> = {};
    const dels = this.deliverables.filter(d => projectIds.includes(d.projectId));
    for (const d of dels) for (const wf of d.workflows || []) counts[wf] = (counts[wf] || 0) + 1;
    const total = Object.values(counts).reduce((s, c) => s + c, 0) || 1;
    return Object.entries(counts)
      .map(([name, count]) => ({ name, value: Math.round((count / total) * 100), color: WF_COLORS[name] || '#6B7280' }))
      .sort((a, b) => b.value - a.value);
  }

  _computeDeliverableStatusBreakdown(deliverables: Deliverable[]): StatusBreakdownEntry[] {
    const counts: Record<string, number> = {};
    for (const d of deliverables) {
      const label = d.status === 'delivered' || d.status === 'final' ? 'Completed'
        : d.status === 'active' ? 'In Progress'
        : d.status === 'review' ? 'In Review'
        : d.status === 'archived' ? 'Archived' : 'Not Started';
      counts[label] = (counts[label] || 0) + 1;
    }
    const colorMap: Record<string, string> = { 'Completed': '#22C55E', 'In Progress': '#3B82F6', 'In Review': '#F59E0B', 'Archived': '#9CA3AF' };
    return Object.entries(counts).map(([name, value]) => ({ name, value, color: colorMap[name] || '#6B7280' }));
  }

  _computeReviewTrend(): ReviewTrendPoint[] {
    return [
      { label: 'Sep', avgHours: 4.2, target: 3.0 },
      { label: 'Oct', avgHours: 3.8, target: 3.0 },
      { label: 'Nov', avgHours: 3.1, target: 3.0 },
      { label: 'Dec', avgHours: 2.9, target: 3.0 },
      { label: 'Jan', avgHours: 2.4, target: 3.0 },
      { label: 'Feb', avgHours: 2.1, target: 3.0 },
      { label: 'Mar', avgHours: 1.9, target: 3.0 },
    ];
  }

  _computeAttentionItems(metrics: ProjectAnalyticsMetric[]): AttentionItem[] {
    const items: AttentionItem[] = [];
    for (const m of metrics) {
      const reasons: string[] = [];
      if (m.blockedDeliverables > 0) reasons.push(`${m.blockedDeliverables} blocked deliverables`);
      if (m.approvalRate < 70 && m.totalApprovals > 0) reasons.push(`${m.approvalRate}% approval rate`);
      if (m.pendingApprovals > 3) reasons.push(`${m.pendingApprovals} pending approvals`);
      if (m.openComments > 20) reasons.push(`${m.openComments} open comments`);
      if (reasons.length > 0) {
        items.push({
          projectId: m.projectId,
          projectName: m.projectName,
          reasons,
          severity: m.blockedDeliverables > 2 || m.approvalRate < 50 ? 'critical' : 'warning',
        });
      }
    }
    return items;
  }
}

// ─── Singleton ──────────────────────────────────────────────────────

export const appStore = new AppStore();

// Legacy preferences migration — checks old key if new hydration didn't find anything
appStore.loadPreferences();