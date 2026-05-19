/**
 * PostFlow DTO Adapters
 *
 * Bridges the gap between .NET backend DTOs and frontend store types.
 * When the mock API is replaced with real fetch calls, these adapters
 * convert the backend's snake_case / PascalCase DTOs into the shapes
 * that the frontend's AppStore and components expect.
 *
 * ─── Resolved DTO Mismatches ───────────────────────────────────────
 *
 *  1. CommentDto.CommentText        → StoreComment.message
 *  2. CommentDto.UserId (Guid)      → StoreComment.author (display name)
 *  3. CommentDto.CreatedAt/UpdatedAt → StoreComment.timestamp (ISO string)
 *  4. CommentDto.IsResolved (bool)  → StoreComment.resolved + .status
 *  5. ApprovalRequestDto shape       → StoreApproval shape
 *     (Title/Description/RequestType/Stages → version/workflow/reviewers)
 *
 * NOTE: These adapters are NOT used by the mock API modules (they
 * already return StoreComment / StoreApproval directly). These adapters
 * are for the future real-backend migration layer.
 */

import type { StoreComment, StoreApproval, ApprovalStatus, ApprovalPriority, ApprovalLevel } from '../appStore';

// ─── Backend DTO shapes (matching .NET DTOs) ────────────────────────

/**
 * Mirrors /dotnet-backend/DTOs/CommentDtos.cs → CommentDto
 */
export interface BackendCommentDto {
  id: string;            // Guid serialized as string
  fileId: string;
  userId: string;        // Guid — NOT a display name
  parentCommentId?: string | null;
  timecode?: string | null;
  frameNumber?: number | null;
  commentText?: string | null;   // Backend field name (frontend: "message")
  annotationData?: unknown;
  stemId?: string | null;
  isResolved: boolean;           // Backend bool (frontend: optional bool + status enum)
  resolvedBy?: string | null;    // Guid
  resolvedAt?: string | null;
  createdAt: string;             // Backend primary timestamp (frontend: "timestamp")
  updatedAt: string;
  user?: BackendUserDto | null;
  replies?: BackendCommentDto[] | null;
}

/**
 * Mirrors /dotnet-backend/DTOs/UserDto.cs
 */
export interface BackendUserDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  // DCV-001 fix: AuthController returns fullName (single field) instead of firstName/lastName
  fullName?: string;
  role?: string;
  avatarUrl?: string;
}

/**
 * Mirrors /dotnet-backend/DTOs/ApprovalDtos.cs → ApprovalRequestDto
 */
export interface BackendApprovalRequestDto {
  id: string;
  projectId: string;
  title: string;             // No direct equivalent — mapped to deliverableName + workflow
  description: string;
  requestType: string;       // e.g. "version_review", "qc_pass"
  shotId?: string | null;
  fileId?: string | null;
  versionId?: string | null;
  qcSessionId?: string | null;
  requiresQCPass: boolean;
  qcStatus: string;
  status: string;            // Backend string → frontend ApprovalStatus enum
  priority: string;          // Backend string → frontend ApprovalPriority enum
  totalStages: number;
  currentStage: number;
  requestedBy: string;       // Guid
  rejectedAt?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  requestedByUser?: BackendUserDto | null;
  stages?: BackendApprovalStageDetailDto[] | null;
  // Source tracking (Phase 5+) — future backend column
  sourceType?: string | null;          // 'workspace' | 'chat' | 'ai' | 'manual'
  sourceMetadata?: Record<string, string> | null;  // JSON blob with chatId, messageId, etc.
}

export interface BackendApprovalStageDetailDto {
  id: string;
  stageName: string;
  stageNumber: number;
  approvalType: string;      // 'all' | 'any' | 'majority'
  status: string;
  completedAt?: string | null;
  approvers?: BackendApprovalApproverDetailDto[] | null;
}

export interface BackendApprovalApproverDetailDto {
  id: string;
  userId: string;
  role: string;
  status: string;
  decision: string;
  decisionDate?: string | null;
  notes?: string | null;
  canDelegate: boolean;
  delegatedTo?: string | null;
  user?: BackendUserDto | null;
  delegatedToUser?: BackendUserDto | null;
}

// ─── Adapter Functions ──────────────────────────────────────────────

/**
 * Convert a BackendUserDto to a display name string.
 */
function userDisplayName(user?: BackendUserDto | null): string {
  if (!user) return 'Unknown User';
  // DCV-001 fix: AuthController returns fullName (single field);
  // UserDto from other controllers returns firstName/lastName.
  const fromParts = `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();
  return fromParts || user.fullName || user.email;
}

/**
 * Convert a backend CommentDto to a frontend StoreComment.
 *
 * Resolves mismatches:
 *   - CommentText → message
 *   - UserId (Guid) → author (display name from embedded User object)
 *   - CreatedAt → timestamp
 *   - IsResolved (bool) → resolved (optional bool) + status enum
 */
export function adaptComment(dto: BackendCommentDto): StoreComment {
  const comment: StoreComment = {
    id: dto.id,
    author: userDisplayName(dto.user),
    role: dto.user?.role ?? 'team',
    message: dto.commentText ?? '',
    timestamp: dto.createdAt,
    timecode: dto.timecode ?? undefined,
    avatar: dto.user?.avatarUrl ?? undefined,
    resolved: dto.isResolved,
    likes: 0,
    dislikes: 0,
    likedBy: [],
    dislikedBy: [],
    parentId: dto.parentCommentId ?? undefined,
    replies: dto.replies?.map(adaptComment) ?? [],
    // Map the annotation data if present
    annotation: dto.annotationData ? (dto.annotationData as StoreComment['annotation']) : undefined,
    // Phase 0 fields: derive status from isResolved
    status: dto.isResolved ? 'resolved' : 'open',
    // Embed the backend userId as authorId for future write-back operations
    authorId: dto.userId,
  };

  return comment;
}

/**
 * Convert a frontend StoreComment back to a backend CreateCommentDto shape.
 * Used when POSTing comments to the real backend.
 */
export function adaptCommentToBackend(comment: Partial<StoreComment>): Record<string, unknown> {
  return {
    commentText: comment.message,
    authorName: comment.author,
    timecode: comment.timecode ?? null,
    annotationData: comment.annotation ?? null,
    parentCommentId: comment.parentId ?? null,
    stemId: null,
  };
}

/**
 * Map a backend status string to the frontend ApprovalStatus union.
 */
function mapApprovalStatus(backendStatus: string): ApprovalStatus {
  const statusMap: Record<string, ApprovalStatus> = {
    'pending': 'pending',
    'pending_review': 'pending',
    'in_progress': 'pending',                    // SM-006: BE now writes in_progress; FE treats as pending (still awaiting final outcome)
    'approved': 'approved',
    'rejected': 'rejected',
    'changes_requested': 'changes-requested',    // SM-001: BE now writes this as a first-class status
    'changes-requested': 'changes-requested',
  };
  return statusMap[backendStatus.toLowerCase()] ?? 'pending';
}

/**
 * Map a backend priority string to the frontend ApprovalPriority union.
 */
function mapApprovalPriority(backendPriority: string): ApprovalPriority {
  const priorityMap: Record<string, ApprovalPriority> = {
    'critical': 'urgent',
    'urgent': 'urgent',
    'high': 'high',
    'normal': 'medium',
    'medium': 'medium',
    'low': 'low',
  };
  return priorityMap[backendPriority.toLowerCase()] ?? 'medium';
}

/**
 * Convert a backend ApprovalRequestDto to a frontend StoreApproval.
 *
 * Resolves mismatches:
 *   - Title/Description → deliverableName + workflow (derived from requestType)
 *   - RequestedBy (Guid) → submittedBy (display name)
 *   - Stages[] → approvalChain[] (ApprovalLevel[])
 *   - Status string → ApprovalStatus enum
 *   - Priority string → ApprovalPriority enum
 *   - CreatedAt → submittedDate
 */
export function adaptApproval(dto: BackendApprovalRequestDto, context?: {
  projectName?: string;
  deliverableName?: string;
  versionName?: string;
  versionNumber?: number;
  workflow?: string;
  workflowColor?: string;
}): StoreApproval {
  // Build the reviewers array from the current stage's approvers
  const currentStageDto = dto.stages?.find(s => s.stageNumber === dto.currentStage);
  const reviewers = currentStageDto?.approvers?.map(a => ({
    name: userDisplayName(a.user),
    status: mapApprovalStatus(a.status || a.decision || 'pending'),
  })) ?? [];

  // Build the approval chain from all stages
  const approvalChain: ApprovalLevel[] = (dto.stages ?? []).map(stage => ({
    level: stage.stageNumber,
    role: stage.approvalType,
    label: stage.stageName,
    reviewers: (stage.approvers ?? []).map(a => ({
      name: userDisplayName(a.user),
      status: mapApprovalStatus(a.status || a.decision || 'pending'),
      comment: a.notes ?? undefined,
      respondedAt: a.decisionDate ?? undefined,
    })),
    requiredApprovals: stage.approvalType === 'all'
      ? (stage.approvers?.length ?? 1)
      : stage.approvalType === 'majority'
        ? Math.ceil((stage.approvers?.length ?? 1) / 2)
        : 1,
    isActive: stage.stageNumber === dto.currentStage,
    completedAt: stage.completedAt ?? undefined,
  }));

  return {
    id: dto.id,
    projectId: dto.projectId,
    projectName: context?.projectName ?? dto.title.split(' - ')[0] ?? 'Unknown Project',
    deliverableId: dto.fileId ?? dto.shotId ?? dto.id,
    deliverableName: context?.deliverableName ?? dto.title,
    version: context?.versionName ?? `v${dto.currentStage}`,
    versionNumber: context?.versionNumber ?? 1,
    workflow: context?.workflow ?? dto.requestType.replace(/_/g, ' '),
    workflowColor: context?.workflowColor ?? '#6366f1',
    submittedBy: userDisplayName(dto.requestedByUser),
    submittedAvatar: dto.requestedByUser?.avatarUrl ?? '',
    submittedDate: new Date(dto.createdAt),
    status: mapApprovalStatus(dto.status),
    priority: mapApprovalPriority(dto.priority),
    reviewers,
    notes: dto.description || undefined,
    // Phase 5 chain support
    approvalChain: approvalChain.length > 0 ? approvalChain : undefined,
    currentLevel: dto.currentStage,
    // Version binding
    versionId: dto.versionId ?? undefined,
    // Source tracking (mapped from backend source columns)
    source: dto.sourceType ? {
      type: dto.sourceType as 'workspace' | 'chat' | 'ai' | 'manual',
      chatId: dto.sourceMetadata?.chatId,
      messageId: dto.sourceMetadata?.messageId,
      commentId: dto.sourceMetadata?.commentId,
      workflowTab: dto.sourceMetadata?.workflowTab,
      aiFeatureId: dto.sourceMetadata?.aiFeatureId,
      label: dto.sourceMetadata?.label,
    } : undefined,
  };
}

/**
 * Convert a frontend StoreApproval back to a backend CreateApprovalRequestDto shape.
 * Used when POSTing approvals to the real backend.
 */
export function adaptApprovalToBackend(approval: Partial<StoreApproval>): Record<string, unknown> {
  // CCR-005 fix: Reverse-map FE priority values to BE values
  const priorityReverseMap: Record<string, string> = {
    'urgent': 'critical',   // FE 'urgent' → BE 'critical'
    'high': 'high',
    'medium': 'normal',     // FE 'medium' → BE 'normal'
    'low': 'low',
  };
  const backendPriority = priorityReverseMap[(approval.priority ?? 'medium')] ?? 'normal';

  return {
    title: `${approval.deliverableName} - ${approval.workflow}`,
    description: approval.notes ?? '',
    requestType: approval.workflow?.replace(/\s+/g, '_').toLowerCase() ?? 'review',
    projectId: approval.projectId ?? null,
    versionId: approval.versionId ?? null,
    priority: backendPriority,
    stages: approval.approvalChain?.map((level, i) => ({
      stageName: level.label,
      stageNumber: i + 1,
      approvalType: level.requiredApprovals >= level.reviewers.length ? 'all' : 'any',
      approvers: level.reviewers.map(r => ({
        // CC-001 fix: Use reviewer's actual userId when available
        userId: r.userId || '00000000-0000-0000-0000-000000000000',
        role: level.role,
        canDelegate: false,
      })),
    })) ?? [{
      stageName: 'Review',
      stageNumber: 1,
      approvalType: 'all',
      approvers: approval.reviewers?.map(r => ({
        // CC-001 fix: Use reviewer's actual userId when available
        userId: r.userId || '00000000-0000-0000-0000-000000000000',
        role: 'approver',
        canDelegate: false,
      })) ?? [],
    }],
  };
}

// ─── Batch Adapters ─────────────────────────────────────────────────

/** Adapt an array of backend comments to frontend StoreComment[] */
export function adaptComments(dtos: BackendCommentDto[]): StoreComment[] {
  return dtos.map(adaptComment);
}

/** Adapt an array of backend approvals to frontend StoreApproval[] */
export function adaptApprovals(dtos: BackendApprovalRequestDto[], context?: {
  projectName?: string;
}): StoreApproval[] {
  return dtos.map(dto => adaptApproval(dto, context));
}

// ─── Schedule Task Adapters ─────────────────────────────────────────

/**
 * Mirrors /dotnet-backend/DTOs/ScheduleDtos.cs → ScheduleTaskDto
 */
export interface BackendScheduleTaskDto {
  id: string;
  projectId: string;
  deliverableId?: string | null;
  name: string;
  description?: string | null;
  status: string;           // PascalCase: 'NotStarted' | 'InProgress' | 'Blocked' | 'Review' | 'Completed' | 'Cancelled'
  priority: string;         // PascalCase: 'Low' | 'Medium' | 'High' | 'Critical'
  workflowType?: string | null;
  workflowColor?: string | null;
  startDate: string;        // ISO datetime
  endDate: string;
  duration: number;
  progress: number;
  assignedTo: string[];
  assignedTeam?: string | null;
  dependencies: { taskId: string; type: string; lag?: number | null }[];
  blockedBy: string[];
  requiresApproval: boolean;
  approvalId?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string | null;
  notes?: string | null;
  // Phase 5b source tracking
  sourceType?: string | null;
  sourceMetadata?: Record<string, string> | null;
  entityType?: string | null;
  entityId?: string | null;
  department?: string | null;
}

import type { ScheduleTask, ScheduleTaskStatus, ScheduleTaskSource } from '../appStore';
import type { ScheduleTaskPriority } from '../appStore';

type ScheduleDependencyType = NonNullable<ScheduleTask['dependencies']>[number]['type'];

/**
 * Map backend PascalCase TaskStatus → frontend kebab-case ScheduleTaskStatus
 */
function mapTaskStatus(backendStatus: string): ScheduleTaskStatus {
  const map: Record<string, ScheduleTaskStatus> = {
    'notstarted': 'not-started',
    'inprogress': 'in-progress',
    'blocked': 'blocked',
    'review': 'review',
    'completed': 'completed',
    'cancelled': 'cancelled',
    // Phase 5: Also accept snake_case from [EnumMember] serialization
    'not_started': 'not-started',
    'in_progress': 'in-progress',
  };
  return map[backendStatus.toLowerCase()] ?? 'not-started';
}

/**
 * Map frontend kebab-case ScheduleTaskStatus → backend snake_case (EnumMember)
 */
function mapTaskStatusToBackend(feStatus: ScheduleTaskStatus): string {
  const map: Record<ScheduleTaskStatus, string> = {
    'not-started': 'not_started',
    'in-progress': 'in_progress',
    'blocked': 'blocked',
    'review': 'review',
    'completed': 'completed',
    'overdue': 'in_progress', // No direct BE equivalent; treat as in-progress
    'cancelled': 'cancelled',
  };
  return map[feStatus] ?? 'not_started';
}

/**
 * IMPL-006 fix: Map backend priority values → frontend ScheduleTaskPriority.
 * DB default is 'normal' which is not a valid FE type; map it to 'medium'.
 */
function mapTaskPriority(bePriority: string): ScheduleTaskPriority {
  const map: Record<string, ScheduleTaskPriority> = {
    'low': 'low',
    'Low': 'low',
    'medium': 'medium',
    'Medium': 'medium',
    'normal': 'medium',   // DB default → FE 'medium'
    'Normal': 'medium',
    'high': 'high',
    'High': 'high',
    'critical': 'critical',
    'Critical': 'critical',
    'urgent': 'critical', // alternate BE value
    'Urgent': 'critical',
  };
  return map[bePriority] ?? 'medium';
}

/**
 * Map frontend kebab-case DependencyType → backend snake_case (EnumMember)
 */
function mapDependencyTypeToBackend(feType: string): string {
  const map: Record<string, string> = {
    'finish-to-start': 'finish_to_start',
    'start-to-start': 'start_to_start',
    'finish-to-finish': 'finish_to_finish',
    'start-to-finish': 'start_to_finish',
    // Also accept snake_case passthrough
    'finish_to_start': 'finish_to_start',
    'start_to_start': 'start_to_start',
    'finish_to_finish': 'finish_to_finish',
    'start_to_finish': 'start_to_finish',
  };
  return map[feType] ?? 'finish_to_start';
}

/**
 * Convert a backend ScheduleTaskDto to a frontend ScheduleTask (appStore type).
 *
 * Resolves mismatches:
 *   - PascalCase status/priority enums → kebab-case frontend values
 *   - name → title
 *   - DateTime strings → YYYY-MM-DD date strings
 *   - isMilestone derived from duration === 0 & startDate === endDate
 *   - Source tracking fields carried through
 */
export function adaptScheduleTask(dto: BackendScheduleTaskDto): ScheduleTask {
  return {
    id: dto.id,
    projectId: dto.projectId,
    deliverableId: dto.deliverableId ?? undefined,
    title: dto.name,
    description: dto.description ?? undefined,
    startDate: dto.startDate.split('T')[0],   // 'YYYY-MM-DD'
    endDate: dto.endDate.split('T')[0],
    status: mapTaskStatus(dto.status),
    priority: mapTaskPriority(dto.priority), // IMPL-006 fix: use mapper instead of raw cast
    assignedTo: dto.assignedTo ?? [],
    progress: dto.progress,
    workflowType: dto.workflowType ?? undefined,
    workflowColor: dto.workflowColor ?? undefined,
    isMilestone: dto.duration === 0 && dto.startDate === dto.endDate,
    notes: dto.notes ?? undefined,
    entityType: dto.entityType as ScheduleTask['entityType'] ?? undefined,
    entityId: dto.entityId ?? undefined,
    department: dto.department ?? undefined,
    sourceType: (dto.sourceType as ScheduleTaskSource) ?? undefined,
    sourceMetadata: dto.sourceMetadata ?? undefined,
    dependencies: (dto.dependencies ?? []).map(d => ({
      taskId: d.taskId,
      type: d.type.toLowerCase().replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase() as ScheduleDependencyType, // PascalCase → snake_case
      lag: d.lag ?? undefined,
    })),
    blockedBy: dto.blockedBy ?? undefined,
    createdBy: dto.createdBy,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    completedAt: dto.completedAt ?? undefined,
  };
}

/** Adapt an array of backend schedule tasks */
export function adaptScheduleTasks(dtos: BackendScheduleTaskDto[]): ScheduleTask[] {
  return dtos.map(adaptScheduleTask);
}

// ═══════════════════════════════════════════════════════════════════════
// Phase 5: Domain Adapters — Project, QC, Dashboard, Admin, Shot/Production
// ═══════════════════════════════════════════════════════════════════════

import type {
  Project, Deliverable, ProjectType, ProjectStatus, ProjectMember,
} from '../../types/project.types';
import type {
  Episode, Sequence, Shot, ShotStatus, ShotPriority, ShotDepartment, EpisodeStatus,
} from '../../types/production.types';
import type {
  ScheduleSummary, ScheduleConflict, ScheduleMilestone,
} from '../../types/schedule.types';
import type {
  QCSession, QCChecklistItem, QCIssue, QCTemplate, QCStats,
} from './qc';
import type {
  DashboardStats, OwnerDashboard, RecentActivity,
} from './dashboard';
import type {
  PlatformStats, CompanyAdmin, UserAdmin, PlatformSetting, FeatureFlag,
} from './admin';

// ─── Schedule: Task → Backend ───────────────────────────────────────

/**
 * Convert a frontend ScheduleTask to a backend CreateTaskRequest / UpdateTaskRequest shape.
 */
export function adaptScheduleTaskToBackend(task: Partial<ScheduleTask>): Record<string, unknown> {
  // CCR-006 fix: Compute duration from startDate/endDate when not explicitly provided
  let duration = 0;
  if (task.startDate && task.endDate) {
    const start = new Date(task.startDate);
    const end = new Date(task.endDate);
    duration = Math.max(0, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  }

  return {
    projectId: task.projectId,
    deliverableId: task.deliverableId ?? null,
    name: task.title,                                        // title → name
    description: task.description ?? null,
    status: task.status ? mapTaskStatusToBackend(task.status) : undefined,
    priority: task.priority ?? 'medium',
    workflowType: task.workflowType ?? null,
    workflowColor: task.workflowColor ?? null,
    startDate: task.startDate,
    endDate: task.endDate,
    duration,                                                // CCR-006 fix: include computed duration
    progress: task.progress ?? 0,
    assignedTo: task.assignedTo ?? [],
    notes: task.notes ?? null,
    entityType: task.entityType ?? null,
    entityId: task.entityId ?? null,
    department: task.department ?? null,
    sourceType: task.sourceType ?? null,
    sourceMetadata: task.sourceMetadata ?? null,
    dependencies: (task.dependencies ?? []).map(d => ({
      taskId: d.taskId,
      type: mapDependencyTypeToBackend(d.type),
      lag: d.lag ?? null,
    })),
  };
}

// ─── Schedule: Summary & Conflict adapters ──────────────────────────

/** Mirrors ScheduleSummaryDto */
export interface BackendScheduleSummaryDto {
  projectId: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  blockedTasks: number;
  overdueTasks: number;
  upcomingDeadlines?: BackendScheduleTaskDto[];
  criticalPath?: string[];
  estimatedCompletionDate: string;
  milestones?: BackendScheduleMilestoneDto[];
  health: string;
}

export interface BackendScheduleMilestoneDto {
  id: string;
  projectId: string;
  name: string;
  description?: string | null;
  date: string;
  completed: boolean;
  completedAt?: string | null;
  taskIds?: string[];
  workflowType?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface BackendScheduleConflictDto {
  id: string;
  type: string;
  severity: string;
  description: string;
  affectedTasks: string[];
  suggestion?: string | null;
}

export function adaptScheduleSummary(dto: BackendScheduleSummaryDto): ScheduleSummary {
  return {
    projectId: dto.projectId,
    totalTasks: dto.totalTasks,
    completedTasks: dto.completedTasks,
    inProgressTasks: dto.inProgressTasks,
    blockedTasks: dto.blockedTasks,
    overdueTasks: dto.overdueTasks,
    upcomingDeadlines: (dto.upcomingDeadlines ?? []).map(adaptScheduleTask) as any,
    criticalPath: dto.criticalPath ?? [],
    estimatedCompletionDate: dto.estimatedCompletionDate,
    milestones: (dto.milestones ?? []).map(adaptScheduleMilestone),
    health: (dto.health as 'on-track' | 'at-risk' | 'delayed') ?? 'on-track',
  };
}

export function adaptScheduleMilestone(dto: BackendScheduleMilestoneDto): ScheduleMilestone {
  return {
    id: dto.id,
    projectId: dto.projectId,
    name: dto.name,
    description: dto.description ?? undefined,
    date: dto.date.split('T')[0],
    completed: dto.completed,
    completedAt: dto.completedAt ?? undefined,
    taskIds: dto.taskIds ?? [],
    workflowType: dto.workflowType as any ?? undefined,
    createdBy: dto.createdBy,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

export function adaptScheduleConflict(dto: BackendScheduleConflictDto): ScheduleConflict {
  // BE type is free-form string; map to canonical FE union
  const typeMap: Record<string, ScheduleConflict['type']> = {
    'overlap': 'resource_overload',
    'resource': 'resource_overload',
    'resource_overload': 'resource_overload',
    'dependency': 'dependency_cycle',
    'dependency_cycle': 'dependency_cycle',
    'date': 'date_conflict',
    'date_conflict': 'date_conflict',
    'deadline': 'date_conflict',
    'missing_dependency': 'missing_dependency',
  };
  const severityMap: Record<string, ScheduleConflict['severity']> = {
    'high': 'error',
    'critical': 'error',
    'error': 'error',
    'medium': 'warning',
    'low': 'warning',
    'warning': 'warning',
  };
  return {
    id: dto.id,
    type: typeMap[dto.type.toLowerCase()] ?? 'date_conflict',
    severity: severityMap[dto.severity.toLowerCase()] ?? 'warning',
    description: dto.description,
    affectedTasks: dto.affectedTasks,
    suggestion: dto.suggestion ?? undefined,
  };
}

export function adaptScheduleConflicts(dtos: BackendScheduleConflictDto[]): ScheduleConflict[] {
  return dtos.map(adaptScheduleConflict);
}

// ═══════════════════════════════════════════════════════════════════════
// Project Domain Adapters
// ═══════════════════════════════════════════════════════════════════════

/** Mirrors ProjectDto */
export interface BackendProjectDto {
  id: string;
  companyId: string;
  title: string;
  description?: string | null;
  posterUrl?: string | null;
  type: string;
  status: string;
  encryptedDEK?: string | null;
  clientNameCiphertext?: string | null;
  clientNameIV?: string | null;
  budgetCiphertext?: string | null;
  budgetIV?: string | null;
  notesCiphertext?: string | null;
  notesIV?: string | null;
  salt?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, unknown> | null;
  userRole?: string | null;
  userPermissions?: Record<string, boolean> | null;
  createdByUser?: BackendUserDto | null;
  members?: BackendProjectMemberDto[] | null;
}

export interface BackendProjectMemberDto {
  id: string;
  projectId: string;
  userId: string;
  role: string;
  permissions?: Record<string, boolean> | null;
  invitationAccepted: boolean;
  invitationToken?: string | null;
  invitedAt: string;
  joinedAt?: string | null;
  user?: BackendUserDto | null;
}

/** Mirrors DeliverableDto */
export interface BackendDeliverableDto {
  id: string;
  projectId: string;
  organizationId?: string | null;
  name: string;
  description?: string | null;
  status: string;
  thumbnail?: string | null;
  workflows?: string[] | null;
  metadata?: Record<string, unknown> | null;
  orderIndex: number;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * IMPL-007 fix: Map backend project status → frontend ProjectStatus.
 * DB default is 'planning' which is not in the FE union type; map it to 'active'.
 */
function mapProjectStatus(beStatus: string): ProjectStatus {
  const map: Record<string, ProjectStatus> = {
    'active': 'active',
    'review': 'review',
    'final': 'final',
    'delivered': 'delivered',
    'archived': 'archived',
    // DB defaults and non-FE statuses → closest FE equivalent
    'planning': 'active',
    'in_progress': 'active',
    'on_hold': 'active',
    'completed': 'delivered',
    'cancelled': 'archived',
  };
  return map[beStatus] ?? 'active';
}

/**
 * Convert a backend ProjectDto → frontend Project.
 *
 * Key renames: title→name, companyId→organizationId
 */
export function adaptProject(dto: BackendProjectDto): Project {
  return {
    id: dto.id,
    name: dto.title,                                         // title → name
    type: dto.type as ProjectType,
    status: mapProjectStatus(dto.status),                    // IMPL-007 fix: use mapper instead of raw cast
    description: dto.description ?? undefined,
    thumbnail: dto.posterUrl ?? undefined,                    // posterUrl → thumbnail
    organizationId: dto.companyId,                           // companyId → organizationId
    createdBy: dto.createdBy,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    deliverableTerminology: dto.metadata?.deliverableTerminology as string ?? 'Deliverable',
    deliverableTerminologyPlural: dto.metadata?.deliverableTerminologyPlural as string ?? 'Deliverables',
    metadata: dto.metadata ? {
      clientName: dto.metadata.clientName as string | undefined,
      totalDuration: dto.metadata.totalDuration as number | undefined,
      totalEpisodes: dto.metadata.totalEpisodes as number | undefined,
      season: dto.metadata.season as string | undefined,
      productionCompany: dto.metadata.productionCompany as string | undefined,
    } : undefined,
  };
}

export function adaptProjects(dtos: BackendProjectDto[]): Project[] {
  return dtos.map(adaptProject);
}

/**
 * Convert a frontend Project → backend CreateProjectDto shape.
 */
export function adaptProjectToBackend(project: Partial<Project>): Record<string, unknown> {
  return {
    title: project.name,                                     // name → title
    description: project.description ?? null,
    posterUrl: project.thumbnail ?? null,                     // thumbnail → posterUrl
    projectType: project.type ?? 'movie',                    // type → projectType
    status: project.status ?? 'active',
    metadata: {
      ...project.metadata,
      deliverableTerminology: project.deliverableTerminology,
      deliverableTerminologyPlural: project.deliverableTerminologyPlural,
    },
  };
}

/**
 * Convert a backend DeliverableDto → frontend Deliverable.
 */
export function adaptDeliverable(dto: BackendDeliverableDto, projectOrganizationId?: string): Deliverable {
  return {
    id: dto.id,
    projectId: dto.projectId,
    name: dto.name,
    status: (dto.status as ProjectStatus) ?? 'active',
    description: dto.description ?? undefined,
    thumbnail: dto.thumbnail ?? undefined,
    organizationId: dto.organizationId ?? projectOrganizationId ?? '',
    createdBy: dto.createdBy ?? '',
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    lastUpdated: dto.updatedAt,
    workflows: dto.workflows ?? [],
    orderIndex: dto.orderIndex,
    metadata: dto.metadata as any ?? undefined,
  };
}

export function adaptDeliverables(dtos: BackendDeliverableDto[], projectOrganizationId?: string): Deliverable[] {
  return dtos.map(d => adaptDeliverable(d, projectOrganizationId));
}

export function adaptDeliverableToBackend(deliverable: Partial<Deliverable>): Record<string, unknown> {
  return {
    name: deliverable.name,
    description: deliverable.description ?? null,
    thumbnail: deliverable.thumbnail ?? null,
    status: deliverable.status ?? 'active',
    workflows: deliverable.workflows ?? [],
    orderIndex: deliverable.orderIndex ?? 0,
    metadata: deliverable.metadata ?? null,
  };
}

/**
 * Convert a backend ProjectMemberDto → frontend ProjectMember.
 *
 * Resolves: permissions Dict<string,bool> → string[], invitationAccepted/invitedAt → addedAt
 */
export function adaptProjectMember(dto: BackendProjectMemberDto): ProjectMember {
  return {
    userId: dto.userId,
    projectId: dto.projectId,
    role: dto.role as any,
    permissions: dto.permissions
      ? Object.entries(dto.permissions).filter(([, v]) => v).map(([k]) => k)
      : [],
    addedAt: dto.joinedAt ?? dto.invitedAt,
    user: dto.user ? {
      id: dto.user.id,
      firstName: dto.user.firstName ?? '',
      lastName: dto.user.lastName ?? '',
      email: dto.user.email,
      avatar: dto.user.avatarUrl,
    } : undefined,
  };
}

// ═════════════════════════════════════════════════════════════════════���═
// QC Domain Adapters
// ═══════════════════════════════════════════════════════════════════════

/** Mirrors QCSessionDto */
export interface BackendQCSessionDto {
  id: string;
  projectId: string;
  templateId?: string | null;
  shotId?: string | null;
  fileId?: string | null;
  versionId?: string | null;
  title: string;                                             // BE: title, FE: name
  qcType: string;
  priority: string;
  status: string;
  assignedTo?: string | null;
  createdBy: string;
  completedAt?: string | null;
  createdAt: string;
  createdByUser?: BackendUserDto | null;                     // BE: createdByUser, FE: creator
  assignedUser?: BackendUserDto | null;
  template?: BackendQCTemplateDto | null;
  checklistItems?: BackendQCChecklistItemDto[] | null;
  issues?: BackendQCIssueDto[] | null;
}

export interface BackendQCTemplateDto {
  id: string;
  projectId: string;
  name: string;
  category: string;
  checklistItems?: { name: string; category: string; checkType?: string; expectedValue?: string }[];
  autoChecks?: Record<string, string> | null;
  isDefault: boolean;
  createdAt: string;
}

export interface BackendQCChecklistItemDto {
  id: string;
  sessionId: string;
  itemName: string;
  itemCategory: string;
  checkType: string;
  expectedValue: string;
  actualValue: string;
  status: string;
  notes?: string | null;
  sequenceOrder: number;
  checkedBy?: string | null;
  checkedAt?: string | null;
}

export interface BackendQCIssueDto {
  id: string;
  sessionId: string;
  issueType: string;
  severity: string;
  title: string;
  description: string;
  timecode?: string | null;
  frameNumber?: number | null;
  screenshotUrl?: string | null;
  status: string;
  assignedTo?: string | null;
  reportedBy: string;
  resolvedBy?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  reportedUser?: BackendUserDto | null;
  assignedUser?: BackendUserDto | null;
  resolvedUser?: BackendUserDto | null;
}

/**
 * SM-005 fix: Map backend QC session status to frontend status type.
 * BE uses 'not_started' as initial state; FE uses 'pending'.
 */
function mapQCSessionStatus(backendStatus: string): QCSession['status'] {
  const map: Record<string, QCSession['status']> = {
    'not_started': 'pending',
    'pending': 'pending',
    'in_progress': 'in_progress',
    'passed': 'passed',
    'failed': 'failed',
    'blocked': 'blocked',
  };
  return map[backendStatus.toLowerCase()] ?? 'pending';
}

export function adaptQCSession(dto: BackendQCSessionDto): QCSession {
  return {
    id: dto.id,
    projectId: dto.projectId,
    templateId: dto.templateId ?? undefined,
    shotId: dto.shotId ?? undefined,
    deliverableId: undefined,                                // BE has fileId/versionId instead
    name: dto.title,                                         // title → name
    description: undefined,
    status: mapQCSessionStatus(dto.status),                  // SM-005 fix: proper mapping
    qcType: dto.qcType,
    priority: dto.priority,
    assignedTo: dto.assignedTo ?? undefined,
    createdBy: dto.createdBy,
    createdAt: dto.createdAt,
    updatedAt: dto.createdAt,                                // BE lacks separate updatedAt
    completedAt: dto.completedAt ?? undefined,
    creator: dto.createdByUser ? {                           // createdByUser → creator
      id: dto.createdByUser.id,
      email: dto.createdByUser.email,
      fullName: userDisplayName(dto.createdByUser),
      avatarUrl: dto.createdByUser.avatarUrl,
    } : undefined,
    assignedUser: dto.assignedUser ? {
      id: dto.assignedUser.id,
      email: dto.assignedUser.email,
      fullName: userDisplayName(dto.assignedUser),
      avatarUrl: dto.assignedUser.avatarUrl,
    } : undefined,
    template: dto.template ? adaptQCTemplate(dto.template) : undefined,
    checklistItems: dto.checklistItems?.map(adaptQCChecklistItem),
    issues: dto.issues?.map(adaptQCIssue),
  };
}

export function adaptQCSessions(dtos: BackendQCSessionDto[]): QCSession[] {
  return dtos.map(adaptQCSession);
}

export function adaptQCSessionToBackend(session: Partial<QCSession>): Record<string, unknown> {
  return {
    title: session.name,                                     // name → title
    templateId: session.templateId ?? null,
    shotId: session.shotId ?? null,
    qcType: session.qcType ?? 'standard',
    priority: session.priority ?? 'normal',
    assignedTo: session.assignedTo ?? null,
  };
}

export function adaptQCTemplate(dto: BackendQCTemplateDto): QCTemplate {
  return {
    id: dto.id,
    projectId: dto.projectId,
    name: dto.name,
    category: dto.category,
    description: undefined,                                  // BE lacks description
    checklistItems: (dto.checklistItems ?? []).map(item => ({
      itemName: item.name,                                   // name → itemName
      category: item.category,
      checkType: item.checkType,
      expectedValue: item.expectedValue,
    })),
    createdAt: dto.createdAt,
  };
}

export function adaptQCChecklistItem(dto: BackendQCChecklistItemDto): QCChecklistItem {
  return {
    id: dto.id,
    sessionId: dto.sessionId,
    itemName: dto.itemName,
    itemCategory: dto.itemCategory,
    status: dto.status as QCChecklistItem['status'],
    notes: dto.notes ?? undefined,
    checkedBy: dto.checkedBy ?? undefined,
    checkedAt: dto.checkedAt ?? undefined,
    // BE has checkType/expectedValue/actualValue/sequenceOrder — FE drops them
  };
}

export function adaptQCIssue(dto: BackendQCIssueDto): QCIssue {
  return {
    id: dto.id,
    sessionId: dto.sessionId,
    issueType: dto.issueType,
    severity: dto.severity as QCIssue['severity'],
    title: dto.title,
    description: dto.description ?? undefined,
    status: dto.status as QCIssue['status'],
    timecode: dto.timecode ?? undefined,
    frameNumber: dto.frameNumber ?? undefined,
    screenshotUrl: dto.screenshotUrl ?? undefined,
    reportedBy: dto.reportedBy,
    assignedTo: dto.assignedTo ?? undefined,
    resolvedBy: dto.resolvedBy ?? undefined,
    createdAt: dto.createdAt,
    resolvedAt: dto.resolvedAt ?? undefined,
  };
}

// ═══════════════════════════════════════════════════════════════════════
// Dashboard Domain Adapters
// ═══════════════════════════════════════════════════════════════════════

/** Mirrors DashboardStatsDto (nested structure) */
export interface BackendDashboardStatsDto {
  projects?: { total: number; byStatus?: Record<string, number>; byType?: Record<string, number> };
  shots?: { total: number; byStatus?: Record<string, number> };
  reviews?: { total?: number; pending?: number; completed?: number };
  qc?: { totalSessions: number; byStatus?: Record<string, number> };
  approvals?: { totalRequests?: number; pendingApprovals?: number };
  team?: { totalMembers: number; onlineNow?: number };
  recentActivity?: BackendRecentActivityDto[];
  upcomingDeadlines?: { id: string; type: string; title: string; dueDate: string; status: string; daysUntilDue: number }[];
}

export interface BackendRecentActivityDto {
  id: string;
  entityType: string;
  entityId: string;
  action: string;                                            // BE: action, FE: type
  description: string;
  userId: string;
  user?: BackendUserDto | null;
  createdAt: string;
}

/** Mirrors OwnerDashboardDto (nested structure) */
export interface BackendOwnerDashboardDto {
  company?: { totalProjects: number; totalUsers: number; activeProjects: number; storageUsed: number };
  projects?: { id: string; title: string; type: string; status: string; totalShots: number; completedShots: number; dueDate?: string; updatedAt: string }[];
  billing?: { planName?: string; trialDaysRemaining?: number; subscriptionActive?: boolean };
  recentActivity?: BackendRecentActivityDto[];
}

/**
 * Flatten BackendDashboardStatsDto → FE DashboardStats.
 * The BE returns deeply nested sub-objects; the FE expects flat counters.
 */
export function adaptDashboardStats(dto: BackendDashboardStatsDto, projectId: string): DashboardStats {
  const completedShots = dto.shots?.byStatus?.['approved'] ?? dto.shots?.byStatus?.['final'] ?? 0;
  return {
    projectId,
    totalDeliverables: dto.projects?.total ?? 0,
    completedDeliverables: dto.projects?.byStatus?.['delivered'] ?? dto.projects?.byStatus?.['final'] ?? 0,
    totalShots: dto.shots?.total ?? 0,
    completedShots,
    totalFiles: 0,                                           // Not available in BE DTO
    totalComments: 0,                                        // Not available in BE DTO
    activeMembers: dto.team?.totalMembers ?? 0,
    overallProgress: dto.shots?.total
      ? Math.round((completedShots / dto.shots.total) * 100) : 0,
    overdueItems: dto.upcomingDeadlines?.filter(d => d.daysUntilDue < 0).length ?? 0,
    upcomingDeadlines: dto.upcomingDeadlines?.filter(d => d.daysUntilDue >= 0).length ?? 0,
  };
}

/**
 * Flatten BackendOwnerDashboardDto → FE OwnerDashboard.
 */
export function adaptOwnerDashboard(dto: BackendOwnerDashboardDto): OwnerDashboard {
  return {
    totalProjects: dto.company?.totalProjects ?? 0,
    activeProjects: dto.company?.activeProjects ?? 0,
    totalMembers: dto.company?.totalUsers ?? 0,
    storageUsedBytes: dto.company?.storageUsed ?? 0,         // BE: storageUsed (long) → FE: storageUsedBytes
    subscriptionPlan: dto.billing?.planName ?? 'free',
    trialDaysRemaining: dto.billing?.trialDaysRemaining,
    recentProjects: (dto.projects ?? []).map(p => ({
      id: p.id,
      title: p.title,
      status: p.status,
      progress: p.totalShots > 0
        ? Math.round((p.completedShots / p.totalShots) * 100) : 0,
      updatedAt: p.updatedAt,
    })),
    teamActivity: [],                                        // BE doesn't include per-user activity in this DTO
  };
}

export function adaptRecentActivity(dto: BackendRecentActivityDto, projectContext?: {
  projectId?: string; projectName?: string;
}): RecentActivity {
  return {
    id: dto.id,
    type: dto.action,                                        // action → type
    title: dto.description.split(' ').slice(0, 5).join(' '),
    description: dto.description,
    userId: dto.userId,
    userName: userDisplayName(dto.user),                      // nested User → flat userName
    projectId: projectContext?.projectId,
    projectName: projectContext?.projectName,
    entityType: dto.entityType,
    entityId: dto.entityId,
    createdAt: dto.createdAt,
  };
}

// ═══════════════════════════════════════════════════════════════════════
// Admin Domain Adapters
// ═══════════════════════════════════════════════════════════════════════

/** Mirrors PlatformStatsDto */
export interface BackendPlatformStatsDto {
  totalCompanies: number;
  totalUsers: number;
  totalProjects: number;
  activeProjects: number;
  activeSubscriptions: number;
  totalRevenue: number;
  mrr: number;
  arr: number;
  revenue30d: number;
  storageUsed: number;
}

/** Mirrors PlatformSettingsDto */
export interface BackendPlatformSettingsDto {
  id: string;
  settingKey: string;                                        // BE: settingKey, FE: key
  settingValue?: string | null;                              // BE: settingValue, FE: value
  category: string;
  description?: string | null;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors FeatureFlagDto */
export interface BackendFeatureFlagDto {
  id: string;
  flagKey: string;                                           // BE: flagKey, FE: key
  flagName: string;
  description?: string | null;
  isEnabled: boolean;                                        // BE: isEnabled, FE: enabled
  rolloutPercentage: number;
  targetTiers?: string[] | null;
  targetCompanies?: string[] | null;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors CompanyAdminDto */
export interface BackendCompanyAdminDto {
  id: string;
  name: string;
  domain?: string | null;
  isActive: boolean;
  suspensionReason?: string | null;
  createdBy: string;
  ownerName?: string | null;
  ownerEmail?: string | null;
  totalUsers: number;
  totalProjects: number;
  activeProjects: number;
  subscriptionTier?: string | null;
  subscriptionActive?: boolean | null;
  subscriptionEndsAt?: string | null;
  totalStorageGb: number;
  monthlyRevenue: number;
  createdAt: string;
  updatedAt?: string | null;
}

/** Mirrors UserAdminDto */
export interface BackendUserAdminDto {
  id: string;
  email: string;
  fullName: string;
  globalRole: string;
  isActive: boolean;
  emailConfirmed: boolean;
  companyId?: string | null;
  companyName?: string | null;
  lastLoginAt?: string | null;
  loginCount: number;
  projectsCreated: number;
  filesUploaded: number;
  commentsMade: number;
  totalStorageUsedGb: number;
  createdAt: string;
}

export function adaptPlatformStats(dto: BackendPlatformStatsDto): PlatformStats {
  return {
    totalCompanies: dto.totalCompanies,
    totalUsers: dto.totalUsers,
    totalProjects: dto.totalProjects,
    activeSubscriptions: dto.activeSubscriptions,
    monthlyRevenue: dto.mrr ?? dto.revenue30d ?? 0,          // mrr → monthlyRevenue
    trialConversionRate: 0,                                  // Not in BE DTO
    storageUsedBytes: dto.storageUsed,                       // storageUsed → storageUsedBytes
    apiCallsToday: 0,                                        // Not in BE DTO
  };
}

export function adaptPlatformSetting(dto: BackendPlatformSettingsDto): PlatformSetting {
  return {
    key: dto.settingKey,                                     // settingKey → key
    value: dto.settingValue ?? '',                           // settingValue → value
    category: dto.category,
    description: dto.description ?? undefined,
    updatedAt: dto.updatedAt,
    updatedBy: undefined,                                    // Not in BE DTO
  };
}

export function adaptPlatformSettings(dtos: BackendPlatformSettingsDto[]): PlatformSetting[] {
  return dtos.map(adaptPlatformSetting);
}

export function adaptFeatureFlag(dto: BackendFeatureFlagDto): FeatureFlag {
  return {
    key: dto.flagKey,                                        // flagKey → key
    enabled: dto.isEnabled,                                  // isEnabled → enabled
    description: dto.description ?? undefined,
    scope: 'global',                                         // BE lacks scope; default to global
    updatedAt: dto.updatedAt,
    updatedBy: undefined,
  };
}

export function adaptFeatureFlags(dtos: BackendFeatureFlagDto[]): FeatureFlag[] {
  return dtos.map(adaptFeatureFlag);
}

export function adaptCompanyAdmin(dto: BackendCompanyAdminDto): CompanyAdmin {
  return {
    id: dto.id,
    name: dto.name,
    industry: undefined,                                     // Not in BE DTO
    plan: dto.subscriptionTier ?? 'free',                    // subscriptionTier → plan
    status: dto.isActive ? (dto.suspensionReason ? 'suspended' : 'active') : 'inactive',
    userCount: dto.totalUsers,
    projectCount: dto.totalProjects,
    storageUsedBytes: Math.round(dto.totalStorageGb * 1073741824), // GB → bytes
    createdAt: dto.createdAt,
    trialEndsAt: dto.subscriptionEndsAt ?? undefined,        // subscriptionEndsAt → trialEndsAt
  };
}

export function adaptCompaniesAdmin(dtos: BackendCompanyAdminDto[]): CompanyAdmin[] {
  return dtos.map(adaptCompanyAdmin);
}

export function adaptUserAdmin(dto: BackendUserAdminDto): UserAdmin {
  return {
    id: dto.id,
    email: dto.email,
    fullName: dto.fullName,
    globalRole: dto.globalRole,
    companyId: dto.companyId ?? undefined,
    companyName: dto.companyName ?? undefined,
    isActive: dto.isActive,
    lastLoginAt: dto.lastLoginAt ?? undefined,
    createdAt: dto.createdAt,
    // Note: BE has emailConfirmed, loginCount, projectsCreated, filesUploaded,
    // commentsMade, totalStorageUsedGb — FE type drops these for now
  };
}

export function adaptUsersAdmin(dtos: BackendUserAdminDto[]): UserAdmin[] {
  return dtos.map(adaptUserAdmin);
}

// ═══════════════════════════════════════════════════════════════════════
// Shot / Production Hierarchy Domain Adapters
// ══════════════════════���════════════════════════════════════════════════

/** Mirrors ShotDto — flat structure with embedded sequence/scene names */
export interface BackendShotDto {
  id: string;
  projectId: string;
  shotCode: string;
  shotName: string;
  sequenceName: string;
  sceneNumber: string;
  description: string;
  durationFrames?: number | null;
  frameIn?: number | null;                                   // CCR-004 fix: frame range start
  frameOut?: number | null;                                  // CCR-004 fix: frame range end
  frameRate: number;
  priority: string;
  complexity: string;
  status: string;
  dueDate?: string | null;
  sequenceOrder: number;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  createdByUser?: BackendUserDto | null;
  departments?: BackendShotDepartmentDto[] | null;
  files?: { id: string; shotId: string; fileId: string; fileType: string; isCurrent: boolean; fileName: string; thumbnailUrl?: string }[];
  tags?: { id: string; tag: string; color: string }[];
}

export interface BackendShotDepartmentDto {
  id: string;
  shotId: string;
  department: string;
  status: string;
  assignedTo?: string | null;
  currentVersionId?: string | null;
  approvedVersionId?: string | null;
  dependencies?: string[] | null;
  startedAt?: string | null;
  completedAt?: string | null;
  assignedUser?: BackendUserDto | null;
}

/** Mirrors EpisodeDto */
export interface BackendEpisodeDto {
  id: string;
  projectId: string;
  name: string;
  episodeNumber: number;
  description?: string | null;
  status: string;
  airDate?: string | null;
  durationMinutes?: number | null;
  createdAt: string;
  updatedAt: string;
  sequences?: BackendSequenceDto[] | null;
}

/** Mirrors SequenceDto */
export interface BackendSequenceDto {
  id: string;
  episodeId: string;
  name: string;
  sequenceNumber: number;
  description?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * SM-003 fix: Map backend shot status (snake_case) → frontend ShotStatus (kebab-case).
 */
function mapShotStatus(backendStatus: string): ShotStatus {
  const map: Record<string, ShotStatus> = {
    'not_started': 'not-started',
    'notstarted': 'not-started',
    'not-started': 'not-started',
    'in_progress': 'in-progress',
    'inprogress': 'in-progress',
    'in-progress': 'in-progress',
    'in_review': 'in-review',
    'inreview': 'in-review',
    'in-review': 'in-review',
    'approved': 'approved',
    'final': 'final',
  };
  return map[backendStatus.toLowerCase()] ?? 'not-started';
}

/**
 * SM-003 fix: Map backend shot priority → frontend ShotPriority.
 * BE DB default is 'normal' which has no FE equivalent — mapped to 'medium'.
 */
function mapShotPriority(backendPriority: string): ShotPriority {
  const map: Record<string, ShotPriority> = {
    'low': 'low',
    'normal': 'medium',
    'medium': 'medium',
    'high': 'high',
    'critical': 'critical',
  };
  return map[backendPriority.toLowerCase()] ?? 'medium';
}

/**
 * SM-003 fix: Reverse map frontend ShotStatus → backend snake_case.
 */
function mapShotStatusToBackend(feStatus: ShotStatus): string {
  const map: Record<ShotStatus, string> = {
    'not-started': 'not_started',
    'in-progress': 'in_progress',
    'in-review': 'in_review',
    'approved': 'approved',
    'final': 'final',
  };
  return map[feStatus] ?? 'not_started';
}

/**
 * Convert a backend ShotDto → frontend Shot.
 *
 * BE is flat (shotName + sequenceName), FE is relational (sequenceId).
 * The sequenceId must be resolved externally (e.g. look up by sequenceName).
 */
export function adaptShot(dto: BackendShotDto, context?: {
  sequenceId?: string;
  episodeId?: string;
  deliverableId?: string;
}): Shot {
  // Determine primary department from departments array (first entry or fallback)
  const primaryDept = dto.departments?.[0]?.department ?? 'editorial';

  // Determine assignees from all departments
  const assignedTo = dto.departments
    ?.map(d => d.assignedTo)
    .filter((id): id is string => !!id) ?? [];

  return {
    id: dto.id,
    sequenceId: context?.sequenceId ?? '',                   // Must be resolved externally
    episodeId: context?.episodeId,
    projectId: dto.projectId,
    deliverableId: context?.deliverableId,
    shotCode: dto.shotCode,
    frameStart: dto.frameIn ?? 0,                            // CCR-004 fix: read BE frameIn
    frameEnd: dto.frameOut ?? dto.durationFrames ?? 0,       // CCR-004 fix: read BE frameOut
    durationFrames: dto.durationFrames ?? undefined,
    status: mapShotStatus(dto.status),                       // SM-003 fix: proper mapping
    priority: mapShotPriority(dto.priority),                  // SM-003 fix: 'normal' → 'medium'
    assignedTo,
    department: primaryDept as ShotDepartment,               // Array → single (first dept)
    description: dto.description ?? undefined,
    createdBy: dto.createdBy,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    totalVersions: 0,
    totalComments: 0,
  };
}

export function adaptShots(dtos: BackendShotDto[], context?: {
  sequenceId?: string;
  episodeId?: string;
}): Shot[] {
  return dtos.map(d => adaptShot(d, context));
}

export function adaptShotToBackend(shot: Partial<Shot>): Record<string, unknown> {
  // CCR-004 fix: Include frameIn/frameOut for DB columns that exist but were not sent
  const frameStart = shot.frameStart ?? 0;
  const frameEnd = shot.frameEnd ?? 0;

  return {
    shotCode: shot.shotCode,
    shotName: shot.shotCode,                                 // FE has no shotName; use shotCode
    sequenceName: '',                                        // Must be resolved from sequenceId
    sceneNumber: '',
    description: shot.description ?? '',
    durationFrames: shot.durationFrames ?? (frameEnd > frameStart ? frameEnd - frameStart : null),
    frameIn: frameStart,                                     // CCR-004 fix: map to DB frame_in
    frameOut: frameEnd,                                      // CCR-004 fix: map to DB frame_out
    frameRate: 24.0,
    status: shot.status ? mapShotStatusToBackend(shot.status) : undefined,  // SM-003 fix
    priority: shot.priority ?? 'medium',
    complexity: 'medium',
    departments: shot.department ? [{
      department: shot.department,
      assignedTo: shot.assignedTo?.[0] ?? null,
    }] : [],
  };
}

export function adaptEpisode(dto: BackendEpisodeDto): Episode {
  return {
    id: dto.id,
    projectId: dto.projectId,
    name: dto.name,
    episodeNumber: dto.episodeNumber,
    status: dto.status as EpisodeStatus,
    orderIndex: dto.episodeNumber,                           // Use episodeNumber as order
    description: dto.description ?? undefined,
    createdBy: '',                                           // Not in BE DTO
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    totalSequences: dto.sequences?.length ?? 0,
    totalShots: 0,                                           // Must be computed from sequence children
    approvedShots: 0,
  };
}

export function adaptEpisodes(dtos: BackendEpisodeDto[]): Episode[] {
  return dtos.map(adaptEpisode);
}

export function adaptSequence(dto: BackendSequenceDto, projectId?: string): Sequence {
  return {
    id: dto.id,
    episodeId: dto.episodeId,
    projectId: projectId ?? '',                              // Not in BE SequenceDto; must be passed
    name: dto.name,
    description: dto.description ?? undefined,
    orderIndex: dto.sequenceNumber,                          // sequenceNumber → orderIndex
    createdBy: '',                                           // Not in BE DTO
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    totalShots: 0,
    approvedShots: 0,
  };
}

export function adaptSequences(dtos: BackendSequenceDto[], projectId?: string): Sequence[] {
  return dtos.map(d => adaptSequence(d, projectId));
}

// ═══════════════════════════════════════════════════════════════════════
// Billing / Subscription / Invoice / Payment / Pricing Adapters (Phase 9)
// ═══════════════════════════════════════════════════════════════════════

import type {
  BillingStatus, BillingUsage, BillingInvoice, UpgradeSubscriptionPayload,
} from './billing';
import type {
  InvoiceDetail, InvoiceLineItem, BillingStats, PlatformStats as InvoicePlatformStats,
  MarkPaidPayload,
} from './invoices';
import type {
  PaymentConfig, PaymentIntent, PaymentRecord, CreatePaymentIntentPayload,
  ProcessPaymentPayload, RefundPayload,
} from './payments';
import type { PricingTier, UpsertTierPayload } from './pricing';

// ─── Backend DTO shapes (matching .NET DTOs/BillingDtos.cs + PricingDTOs.cs) ─

/** Mirrors BillingStatusDto */
export interface BackendBillingStatusDto {
  subscription: BackendSubscriptionDto;
  tier: string;
  isTrial: boolean;
  trialDaysRemaining: number;
  trialEndsAt?: string | null;
  billingStartsAt?: string | null;
  nextBillingDate?: string | null;
  currentPeriodEnd?: string | null;
  limits: BackendPricingTierLimitsDto;
  usage: BackendUsageDto;
  canCreateProject: boolean;
  canInviteUser: boolean;
  // SM-002 fix: overdue invoice detection
  hasOverdueInvoice?: boolean;
  overdueInvoiceCount?: number;
}

/** Mirrors SubscriptionDto */
export interface BackendSubscriptionDto {
  id: string;
  companyId: string;
  tier: string;
  billingPeriod: string;
  isActive: boolean;
  isTrial: boolean;
  trialEndsAt?: string | null;
  subscriptionStartsAt?: string | null;
  subscriptionEndsAt?: string | null;
  autoRenew: boolean;
  paymentMethod?: string | null;
  createdAt: string;
}

/** Mirrors PricingTierLimitsDto */
export interface BackendPricingTierLimitsDto {
  tier: string;
  name: string;
  price: number;
  maxProjects?: number | null;
  maxUsers?: number | null;
  storageGB?: number | null;
  trialDays: number;
  features: Record<string, boolean>;
}

/** Mirrors UsageDto */
export interface BackendUsageDto {
  projects: number;
  users: number;
  storageUsedBytes: number;
}

/** Mirrors InvoiceDto (PricingDTOs.cs) */
export interface BackendInvoiceDto {
  id: string;
  companyId: string;
  companyName: string;
  invoiceNumber: string;
  subscriptionId?: string | null;
  status: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  issueDate: string;
  dueDate: string;
  paidDate?: string | null;
  paidAt?: string | null;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  amount: number;
  currency: string;
  lineItems?: BackendInvoiceLineItemDto[] | null;
  paymentMethod?: string | null;
  paymentReference?: string | null;
  paymentNotes?: string | null;
  notes?: string | null;
  pdfUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Mirrors InvoiceLineItemDto */
export interface BackendInvoiceLineItemDto {
  id: string;
  invoiceId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  metadata?: Record<string, unknown> | null;
}

/** Mirrors InvoiceDetailDto */
export interface BackendInvoiceDetailDto {
  invoice: BackendInvoiceDto;
  lineItems: BackendInvoiceLineItemDto[];
}

/** Mirrors PricingTierDto */
export interface BackendPricingTierDto {
  id: string;
  tier: string;
  name: string;
  description?: string | null;
  priceMonthly: number;
  priceYearly: number;
  price: number;
  maxProjects?: number | null;
  maxUsers?: number | null;
  maxStorageGb?: number | null;
  storageGB?: number | null;
  trialDays: number;
  features: string[];
  isActive: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

/** Mirrors PaymentHistoryRecord (StripePaymentService.cs) */
export interface BackendPaymentHistoryRecordDto {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  amount: number;
  paymentMethod: string;
  paymentReference?: string | null;
  paymentDate: string;
  notes?: string | null;
}

/** Mirrors PaymentIntentResponse (StripePaymentService.cs) */
export interface BackendPaymentIntentResponseDto {
  clientSecret: string;
  amount: number;
  currency: string;
  invoiceNumber: string;
  companyName: string;
}

// ─── Billing Status Adapter (SUB-009) ───────────────────────────────

/**
 * Convert BackendBillingStatusDto → FE BillingStatus.
 *
 * Resolves:
 *   - Tier → plan
 *   - Derived subscription state → status enum
 *   - BillingStartsAt → currentPeriodStart
 *   - NextBillingDate → currentPeriodEnd
 *   - AutoRenew (inverted) → cancelAtPeriodEnd
 *   - Usage.Users / Limits.MaxUsers → seats {used, total}
 *   - Usage.StorageUsedBytes / Limits.StorageGB → storage {usedGb, totalGb}
 */
export function adaptBillingStatus(dto: BackendBillingStatusDto): BillingStatus {
  let status: BillingStatus['status'] = 'active';
  if (dto.isTrial) {
    status = 'trialing';
  } else if (!dto.subscription.isActive) {
    status = 'cancelled';
  }
  // SM-002 fix: detect past_due from overdue invoices while subscription is still active
  else if (dto.hasOverdueInvoice && dto.subscription.isActive) {
    status = 'past_due';
  }

  return {
    plan: dto.limits.name || dto.tier,
    status,
    currentPeriodStart: dto.billingStartsAt ?? dto.subscription.subscriptionStartsAt ?? '',
    currentPeriodEnd: dto.nextBillingDate ?? dto.currentPeriodEnd ?? dto.subscription.subscriptionEndsAt ?? '',
    cancelAtPeriodEnd: !dto.subscription.autoRenew,
    seats: {
      used: dto.usage.users,
      total: dto.limits.maxUsers ?? -1,
    },
    storage: {
      usedGb: Math.round(dto.usage.storageUsedBytes / 1073741824 * 100) / 100,
      totalGb: dto.limits.storageGB ?? 0,
    },
  };
}

// ─── Billing Usage Adapter ──────────────────────────────────────────

/**
 * Convert BackendBillingStatusDto → FE BillingUsage.
 * The BE doesn't have a standalone usage endpoint — derived from BillingStatusDto.
 */
export function adaptBillingUsage(dto: BackendBillingStatusDto): BillingUsage {
  return {
    projects: { used: dto.usage.projects, limit: dto.limits.maxProjects ?? -1 },
    storage: {
      usedGb: Math.round(dto.usage.storageUsedBytes / 1073741824 * 100) / 100,
      limitGb: dto.limits.storageGB ?? 0,
    },
    bandwidth: { usedGb: 0, limitGb: 0 },
    users: { active: dto.usage.users, limit: dto.limits.maxUsers ?? -1 },
  };
}

// ─── Invoice Adapters (SUB-010) ─────────────────────────────────────

/**
 * Convert BackendInvoiceDto → FE BillingInvoice (summary shape for billing.ts).
 */
export function adaptBillingInvoice(dto: BackendInvoiceDto): BillingInvoice {
  return {
    id: dto.id,
    number: dto.invoiceNumber,
    date: dto.issueDate ?? dto.createdAt,
    dueDate: dto.dueDate,
    amount: dto.totalAmount ?? dto.amount,
    currency: dto.currency ?? 'USD',
    status: dto.status as BillingInvoice['status'],
    pdfUrl: dto.pdfUrl ?? undefined,
  };
}

export function adaptBillingInvoices(dtos: BackendInvoiceDto[]): BillingInvoice[] {
  return dtos.map(adaptBillingInvoice);
}

/**
 * Convert BackendInvoiceDto → FE InvoiceDetail (rich shape for invoices.ts).
 */
export function adaptInvoiceDetail(dto: BackendInvoiceDto): InvoiceDetail {
  return {
    id: dto.id,
    number: dto.invoiceNumber,
    companyName: dto.companyName,
    issueDate: dto.issueDate ?? dto.createdAt,
    dueDate: dto.dueDate,
    status: dto.status as InvoiceDetail['status'],
    subtotal: dto.subtotal ?? dto.totalAmount,
    tax: dto.taxAmount ?? 0,
    total: dto.totalAmount ?? dto.amount,
    currency: dto.currency ?? 'USD',
    lineItems: (dto.lineItems ?? []).map(adaptInvoiceLineItem),
    paidAt: dto.paidAt ?? dto.paidDate ?? undefined,
    paymentMethod: dto.paymentMethod ?? undefined,
  };
}

/**
 * Convert BackendInvoiceDetailDto (nested) → FE InvoiceDetail.
 */
export function adaptInvoiceDetailNested(dto: BackendInvoiceDetailDto): InvoiceDetail {
  const detail = adaptInvoiceDetail(dto.invoice);
  if (dto.lineItems?.length) {
    detail.lineItems = dto.lineItems.map(adaptInvoiceLineItem);
  }
  return detail;
}

export function adaptInvoiceLineItem(dto: BackendInvoiceLineItemDto): InvoiceLineItem {
  return {
    id: dto.id,
    description: dto.description,
    quantity: dto.quantity,
    unitPrice: dto.unitPrice,
    total: dto.lineTotal,
  };
}

export function adaptInvoiceDetails(dtos: BackendInvoiceDto[]): InvoiceDetail[] {
  return dtos.map(adaptInvoiceDetail);
}

/**
 * Convert BE billing stats aggregate response → FE BillingStats.
 */
export function adaptBillingStats(dto: {
  total_invoices: number;
  paid_invoices: number;
  pending_invoices: number;
  overdue_invoices: number;
  total_paid: number;
  total_pending: number;
  total_overdue: number;
  total_amount: number;
}): BillingStats {
  return {
    totalRevenue: dto.total_paid,
    outstandingAmount: dto.total_pending,
    overdueAmount: dto.total_overdue,
    invoiceCount: {
      total: dto.total_invoices,
      paid: dto.paid_invoices,
      pending: dto.pending_invoices,
      overdue: dto.overdue_invoices,
    },
  };
}

/**
 * Convert BE platform stats response → FE PlatformStats (invoices.ts).
 */
export function adaptInvoicePlatformStats(dto: {
  total_companies: number;
  total_users: number;
  total_projects: number;
  total_invoices: number;
  total_revenue: number;
  pending_revenue: number;
  trial_subscriptions: number;
  per_project_subscriptions: number;
  professional_subscriptions: number;
  enterprise_subscriptions: number;
}): InvoicePlatformStats {
  const totalSubs = dto.trial_subscriptions + dto.per_project_subscriptions
    + dto.professional_subscriptions + dto.enterprise_subscriptions;
  return {
    mrr: dto.total_revenue > 0 ? Math.round(dto.total_revenue / 12) : 0,
    arr: dto.total_revenue,
    totalCompanies: dto.total_companies,
    activeSubscriptions: totalSubs - dto.trial_subscriptions,
    churnRate: 0,
    avgRevenuePerUser: dto.total_users > 0
      ? Math.round((dto.total_revenue / dto.total_users) * 100) / 100 : 0,
  };
}

// ─── Payment Adapters (SUB-011) ─────────────────────────────────────

/**
 * Convert BackendPaymentIntentResponseDto → FE PaymentIntent.
 */
export function adaptPaymentIntent(dto: BackendPaymentIntentResponseDto): PaymentIntent {
  return {
    clientSecret: dto.clientSecret,
    intentId: dto.clientSecret.split('_').slice(0, 2).join('_'),
    amount: dto.amount,
    currency: dto.currency,
  };
}

/**
 * Convert BackendPaymentHistoryRecordDto → FE PaymentRecord.
 */
export function adaptPaymentRecord(dto: BackendPaymentHistoryRecordDto): PaymentRecord {
  return {
    id: dto.id,
    amount: dto.amount,
    currency: 'USD',
    status: dto.amount < 0 ? 'refunded' : 'succeeded',
    method: dto.paymentMethod,
    invoiceId: dto.invoiceId,
    createdAt: dto.paymentDate,
  };
}

export function adaptPaymentHistory(dtos: BackendPaymentHistoryRecordDto[]): PaymentRecord[] {
  return dtos.map(adaptPaymentRecord);
}

/**
 * Convert FE CreatePaymentIntentPayload → BE CreatePaymentIntentRequest.
 */
export function adaptCreatePaymentIntentToBackend(data: CreatePaymentIntentPayload): Record<string, unknown> {
  return { invoiceId: data.invoiceId ?? null };
}

/**
 * Convert FE ProcessPaymentPayload → BE ProcessPaymentRequest.
 */
export function adaptProcessPaymentToBackend(data: ProcessPaymentPayload): Record<string, unknown> {
  return {
    invoiceId: null,
    paymentMethod: data.paymentMethodId,
    paymentReference: data.intentId,
    notes: null,
  };
}

/**
 * Convert FE RefundPayload → BE RefundPaymentRequest.
 */
export function adaptRefundToBackend(data: RefundPayload): Record<string, unknown> {
  return {
    invoiceId: data.paymentId,
    amount: data.amount ?? 0,
    reason: data.reason ?? '',
  };
}

// ─── Pricing Tier Adapters (SUB-017) ────────────────────────────────

/**
 * Convert BackendPricingTierDto → FE PricingTier.
 *
 * Resolves:
 *   - PriceMonthly → monthlyPrice
 *   - PriceYearly → annualPrice
 *   - MaxStorageGb → storageGb
 *   - isPopular derived from tier name
 */
export function adaptPricingTier(dto: BackendPricingTierDto): PricingTier {
  return {
    id: dto.id,
    tier: dto.tier,
    name: dto.name,
    monthlyPrice: dto.priceMonthly ?? dto.price ?? 0,
    annualPrice: dto.priceYearly ?? Math.round((dto.priceMonthly ?? 0) * 12 * 0.85),
    maxUsers: dto.maxUsers ?? -1,
    maxProjects: dto.maxProjects ?? -1,
    storageGb: dto.maxStorageGb ?? dto.storageGB ?? 0,
    features: dto.features ?? [],
    isActive: dto.isActive,
    isPopular: dto.tier === 'professional',
  };
}

export function adaptPricingTiers(dtos: BackendPricingTierDto[]): PricingTier[] {
  return dtos.map(adaptPricingTier);
}

/**
 * Convert FE UpsertTierPayload → BE UpsertPricingTierDto.
 */
export function adaptUpsertTierToBackend(data: UpsertTierPayload): Record<string, unknown> {
  return {
    tier: data.tier,
    name: data.name,
    priceMonthly: data.monthlyPrice,
    priceYearly: data.annualPrice,
    maxProjects: data.maxProjects,
    maxUsers: data.maxUsers,
    maxStorageGb: data.storageGb,
    features: data.features,
    isActive: true,
  };
}

/**
 * Convert FE UpgradeSubscriptionPayload → BE UpgradeSubscriptionDto.
 */
export function adaptUpgradeToBackend(data: UpgradeSubscriptionPayload): Record<string, unknown> {
  return {
    newTier: data.plan,
    billingPeriod: data.billingCycle === 'annual' ? 'yearly' : 'monthly',
  };
}

/**
 * Convert FE MarkPaidPayload → BE MarkInvoicePaidDto.
 */
export function adaptMarkPaidToBackend(data: MarkPaidPayload): Record<string, unknown> {
  return {
    paymentMethod: data.paymentMethod,
    paymentReference: data.transactionId ?? null,
    notes: null,
    paidDate: null,
  };
}