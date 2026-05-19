/**
 * Workflow Bridge — Cross-domain side effects
 *
 * When a workflow status changes in `workflowStatusStore`, this bridge propagates
 * the change into `appStore` so that the schedule, activity feed, and notification
 * system all stay in sync.
 *
 * This is the "missing glue" between the workflow pipeline and every other domain.
 *
 * In a real backend this would be a domain-event handler / message-bus subscriber.
 * In the mock frontend it's a plain function called after `updateWorkflowStatus()`.
 */

import { appStore } from './appStore';
import type { StoreApproval, ScheduleTask, ScheduleTaskStatus } from './appStore';
import { api } from './api';
import type { WorkflowStatus } from './projectWorkspaceMockData';
import {
  getWorkflowStatusesForDeliverable,
  updateWorkflowStatus,
  getValidTransitions,
  getStatusLabel as getWfStatusLabel,
} from './workflowStatusStore';

// ── Workflow color map (matches the colors used across the app) ──────

const WORKFLOW_COLORS: Record<string, string> = {
  'Editing': '#3b82f6',
  'Color Grading': '#f59e0b',
  'VFX': '#8b5cf6',
  'Sound Design': '#10b981',
  'ADR': '#ec4899',
  'Music Scoring': '#6366f1',
  'Subtitles': '#06b6d4',
  'QC': '#f97316',
  'Delivery': '#84cc16',
  'Foley': '#14b8a6',
};

// ── Workflow name → workflowType key (schedule/comments use these keys) ──

const WORKFLOW_NAME_TO_TYPE: Record<string, string> = {
  'Editing': 'editing',
  'Color Grading': 'color',
  'VFX': 'vfx',
  'Sound Design': 'sound-design',
  'ADR': 'adr',
  'Music Scoring': 'music',
  'Subtitles': 'subtitles',
  'QC': 'qc',
  'Delivery': 'delivery',
  'Foley': 'foley',
};

// ── Status maps ─────────────────────────────────────────────────────

const WF_STATUS_TO_SCHEDULE_STATUS: Record<string, string> = {
  'not-started': 'not-started',
  'in-progress': 'in-progress',
  'review': 'in-progress',
  'approved': 'completed',
  'blocked': 'blocked',
};

const WF_STATUS_TO_PROGRESS: Record<string, number> = {
  'not-started': 0,
  'in-progress': 40,
  'review': 85,
  'approved': 100,
  'blocked': -1, // keep existing
};

// Category-based fallback for custom template states not in the legacy maps
const CATEGORY_TO_SCHEDULE_STATUS: Record<string, string> = {
  'initial':  'not-started',
  'active':   'in-progress',
  'review':   'in-progress',
  'terminal': 'completed',
  'blocked':  'blocked',
};

/**
 * Resolve schedule status for a workflow state.
 * Uses the legacy map first, then falls back to the state's category.
 */
function resolveScheduleStatus(
  newStatus: string,
  deliverableId?: string,
  workflowType?: string
): string {
  if (WF_STATUS_TO_SCHEDULE_STATUS[newStatus]) {
    return WF_STATUS_TO_SCHEDULE_STATUS[newStatus];
  }
  // Template-aware: look up the state's category
  try {
    const stateDef = appStore.getStateDefinitionForDeliverable(deliverableId, workflowType, newStatus);
    if (stateDef) return CATEGORY_TO_SCHEDULE_STATUS[stateDef.category] || 'in-progress';
  } catch { /* fall through */ }
  return 'not-started';
}

/**
 * Resolve progress for a workflow state.
 * Uses the legacy map first, then falls back to template-aware calculation.
 */
function resolveScheduleProgress(
  newStatus: string,
  deliverableId?: string,
  workflowType?: string
): number {
  if (WF_STATUS_TO_PROGRESS[newStatus] !== undefined) {
    return WF_STATUS_TO_PROGRESS[newStatus];
  }
  // Template-aware: use getProgressForState
  try {
    return appStore.getProgressForState(deliverableId, workflowType, newStatus);
  } catch { /* fall through */ }
  return 0;
}

/**
 * Resolve status label for a workflow state — template-aware.
 * Delegates to the workflowStatusStore's getStatusLabel which already
 * handles deliverable template lookup and fallback.
 */
function resolveStatusLabel(
  status: string,
  deliverableId?: string,
  workflowType?: string
): string {
  return getWfStatusLabel(status, workflowType, deliverableId);
}

/**
 * Check if a workflow state is in the 'blocked' category.
 * Handles both legacy 'blocked' name and custom template states.
 */
function resolveIsBlocked(
  status: string,
  deliverableId?: string,
  workflowType?: string
): boolean {
  if (status === 'blocked') return true;
  try {
    const stateDef = appStore.getStateDefinitionForDeliverable(deliverableId, workflowType, status);
    if (stateDef) return stateDef.category === 'blocked';
  } catch { /* fall through */ }
  return false;
}

/**
 * Resolve the state category for template-aware notification/verb logic.
 * Returns the category string or falls back to heuristic based on status name.
 */
function resolveStateCategory(
  status: string,
  deliverableId?: string,
  workflowType?: string
): string {
  try {
    const stateDef = appStore.getStateDefinitionForDeliverable(deliverableId, workflowType, status);
    if (stateDef) return stateDef.category;
  } catch { /* fall through */ }
  // Legacy fallback
  if (status === 'not-started') return 'initial';
  if (status === 'blocked') return 'blocked';
  if (status === 'approved') return 'terminal';
  if (status === 'review') return 'review';
  return 'active';
}

// ── Public API ──────────────────────────────────────────────────────

export interface WorkflowTransitionContext {
  deliverableId: string;
  deliverableName?: string;
  parentProjectId: string;
  projectName?: string;
  userName: string;
  userId: string;
}

// ── Re-entrancy guard ───────────────────────────────────────────────
// Prevents infinite loops when advanceWorkflowFromSchedule → updateWorkflowStatus
// → transitionCallback → onWorkflowStatusChanged → syncScheduleTask ... would
// otherwise re-enter.  A simple boolean flag is sufficient because JS is
// single-threaded.
let _bridgeProcessing = false;

/**
 * Called after a successful workflow status transition.
 * Propagates the change into the schedule, activity log, and notifications.
 */
export function onWorkflowStatusChanged(
  workflow: WorkflowStatus,
  previousStatus: string,
  newStatus: string,
  ctx: WorkflowTransitionContext
): void {
  if (_bridgeProcessing) return; // prevent re-entrant loop
  _bridgeProcessing = true;

  try {
    const wfType = WORKFLOW_NAME_TO_TYPE[workflow.name] || workflow.name.toLowerCase();
    const wfColor = WORKFLOW_COLORS[workflow.name] || '#6b7280';

    // 1. Sync schedule task
    syncScheduleTask(workflow, wfType, wfColor, newStatus, ctx);

    // 2. Log activity (fire-and-forget)
    logActivity(workflow, wfType, previousStatus, newStatus, ctx);

    // 3. Create notifications for significant transitions (fire-and-forget)
    createTransitionNotifications(workflow, wfType, previousStatus, newStatus, ctx);

    // 4. Phase 5: Check for Picture Lock trigger
    checkPictureLockTrigger(workflow, wfType, newStatus, ctx);
  } finally {
    _bridgeProcessing = false;
  }
}

// ── Approval → Schedule sync ───────────────────────────────────────

/**
 * Called after a new approval is created (via `appStore.createApproval`).
 * Auto-creates a deadline-style schedule task so reviewers see the review
 * on the Gantt chart / calendar with a due-date countdown.
 */
export function onApprovalCreated(approval: StoreApproval): void {
  const wfType = WORKFLOW_NAME_TO_TYPE[approval.workflow] || approval.workflow.toLowerCase();
  const wfColor = WORKFLOW_COLORS[approval.workflow] || approval.workflowColor || '#6b7280';

  // Don't duplicate — if a review task for this workflow + deliverable already exists, skip
  const existing = appStore.scheduleTasks.find(
    t =>
      t.deliverableId === approval.deliverableId &&
      t.workflowType === wfType &&
      t.title.includes('Review') &&
      t.status !== 'completed'
  );
  if (existing) return;

  const now = new Date();
  const dueDate = new Date(now.getTime() + 3 * 86400000); // default 3-day review window

  const reviewerNames = approval.reviewers.map(r => r.name).join(', ');

  appStore.createScheduleTask({
    projectId: approval.projectId,
    deliverableId: approval.deliverableId,
    title: `Review: ${approval.workflow} — ${approval.version}`,
    description: `Review requested by ${approval.submittedBy}. Reviewers: ${reviewerNames}. Priority: ${approval.priority}.`,
    startDate: now.toISOString().slice(0, 10),
    endDate: dueDate.toISOString().slice(0, 10),
    status: 'in-progress',
    priority: approval.priority === 'urgent' ? 'critical' : approval.priority === 'high' ? 'high' : 'medium',
    assignedTo: approval.reviewers.map(r => r.name),
    progress: 0,
    workflowType: wfType,
    workflowColor: wfColor,
    isMilestone: false,
    notes: approval.notes || `Approval ${approval.id} — ${approval.priority} priority`,
  });
}

// ── Comment / Message → Task conversion ─────────────────────────────

export interface CommentTaskContext {
  commentId: string;
  commentMessage: string;
  commentAuthor: string;
  commentTimecode?: string;
  workflowType?: string;
  deliverableId?: string;
  parentProjectId: string;
}

/**
 * Creates a schedule task pre-filled from a comment or message.
 * Returns the created task ID, or `null` if a task was already created
 * from the same comment/message (duplicate guard).
 */
export function createTaskFromComment(ctx: CommentTaskContext): string | null {
  // ── Duplicate guard ───────────────────────────────────────────────
  // Check whether a task sourced from this exact comment/message already exists.
  const sourceTag = `Source: comment ${ctx.commentId}`;
  const existing = appStore.scheduleTasks.find(t => t.notes?.includes(sourceTag));
  if (existing) return null;

  const wfColor = ctx.workflowType
    ? WORKFLOW_COLORS[Object.keys(WORKFLOW_NAME_TO_TYPE).find(k => WORKFLOW_NAME_TO_TYPE[k] === ctx.workflowType) || ''] || '#6b7280'
    : '#6b7280';

  const now = new Date();
  const dueDate = new Date(now.getTime() + 7 * 86400000); // default 1-week deadline

  const title = ctx.commentMessage.length > 60
    ? ctx.commentMessage.slice(0, 57) + '...'
    : ctx.commentMessage;

  const task = appStore.createScheduleTask({
    projectId: ctx.parentProjectId,
    deliverableId: ctx.deliverableId,
    title: `Task: ${title}`,
    description: `Created from comment by ${ctx.commentAuthor}${ctx.commentTimecode ? ` at ${ctx.commentTimecode}` : ''}.\n\nOriginal comment:\n"${ctx.commentMessage}"`,
    startDate: now.toISOString().slice(0, 10),
    endDate: dueDate.toISOString().slice(0, 10),
    status: 'not-started',
    priority: 'medium',
    assignedTo: [ctx.commentAuthor],
    progress: 0,
    workflowType: ctx.workflowType,
    workflowColor: wfColor,
    isMilestone: false,
    notes: `Source: comment ${ctx.commentId}`,
  });

  // Log activity
  api.activity.addActivity({
    type: 'status-change',
    title: 'Task created from comment',
    description: `A schedule task was created from a comment by ${ctx.commentAuthor}`,
    userId: 'current-user',
    userName: ctx.commentAuthor,
    projectId: ctx.parentProjectId,
    deliverableId: ctx.deliverableId,
    metadata: { commentId: ctx.commentId, taskId: task.id },
  });

  return task.id;
}

// ── Phase 2: Version Upload → Dependency Cascade ────────────────────

/**
 * Called after a new version is uploaded/created.
 * Checks if any existing versions depend on a previous version of the same
 * workflow, and if so, cascades invalidation through the dependency graph.
 *
 * Returns the InvalidationResult or null if no cascade was triggered.
 */
export function onVersionUploaded(
  newVersionId: string,
  previousVersionId: string | undefined,
  deliverableId: string,
  workflowType: string,
  projectName: string,
  userName: string,
  projectId?: string
): { outdatedVersionIds: string[]; affectedWorkflows: string[] } | null {
  if (!previousVersionId) return null;

  // Check if any version depends on the previous version
  const dependents = appStore.getDependentsOfVersion(previousVersionId);
  if (dependents.length === 0) return null;

  // Cascade invalidation
  const result = appStore.markDependentsOutdated(previousVersionId);
  if (result.outdatedVersionIds.length === 0) return null;

  // Create notification for affected workflows
  const affectedNames = result.affectedWorkflows.join(', ');
  const newVersionInfo = appStore.getVersionInfo(newVersionId);
  const prevVersionInfo = appStore.getVersionInfo(previousVersionId);

  appStore.addNotification({
    type: 'system',
    title: 'Dependency cascade triggered',
    message: `${newVersionInfo?.name || 'New version'} supersedes ${prevVersionInfo?.name || 'previous version'} — ${result.outdatedVersionIds.length} downstream version(s) marked outdated (${affectedNames}).`,
    projectId: projectId || 'project-1',
    deliverableId,
    isImportant: true,
  });

  // Log activity
  api.activity.addActivity({
    type: 'status-change',
    title: `Dependency cascade: ${result.outdatedVersionIds.length} versions outdated`,
    description: `${userName} uploaded ${newVersionInfo?.name || 'a new version'}, invalidating ${affectedNames}. Suggested rebuild order available.`,
    userId: 'current-user',
    userName,
    projectId: projectId || 'project-1',
    deliverableId,
    metadata: {
      newVersionId,
      outdatedVersionIds: result.outdatedVersionIds,
      suggestedRebuildOrder: result.suggestedRebuildOrder,
    },
  });

  return {
    outdatedVersionIds: result.outdatedVersionIds,
    affectedWorkflows: result.affectedWorkflows,
  };
}

// ── Schedule → Workflow advance ─────────────────────────────────────

export interface WorkflowAdvanceSuggestion {
  workflowId: string;
  workflowName: string;
  currentStatus: string;
  suggestedStatus: string;
  suggestedStatusLabel: string;
}

/**
 * When a schedule task with a `workflowType` is marked completed,
 * checks if the corresponding workflow can be advanced and returns
 * a suggestion (or null if no advance is possible / already done).
 */
export function getWorkflowAdvanceSuggestion(
  deliverableId: string,
  workflowType: string
): WorkflowAdvanceSuggestion | null {
  if (!deliverableId || !workflowType) return null;

  const statuses = getWorkflowStatusesForDeliverable(deliverableId);

  // Find the workflow whose type matches
  const wfTypeKey = workflowType.toLowerCase();
  const workflow = statuses.find(wf => {
    const mappedType = WORKFLOW_NAME_TO_TYPE[wf.name] || wf.name.toLowerCase();
    return mappedType === wfTypeKey;
  });

  if (!workflow) return null;

  // Already approved — nothing to advance
  if (workflow.status === 'approved') return null;

  const validNext = getValidTransitions(workflow.status, wfTypeKey, deliverableId);
  if (validNext.length === 0) return null;

  // Pick the most "forward" transition:
  //   not-started → in-progress, in-progress → review, review → approved, blocked → in-progress
  const preferredOrder = ['approved', 'review', 'in-progress'];
  const suggested = preferredOrder.find(s => validNext.some(v => v === s)) || validNext[0];

  return {
    workflowId: workflow.id,
    workflowName: workflow.name,
    currentStatus: workflow.status,
    suggestedStatus: suggested,
    suggestedStatusLabel: getWfStatusLabel(suggested, wfTypeKey, deliverableId),
  };
}

/**
 * Actually advance the workflow status. Returns true on success.
 */
export function advanceWorkflowFromSchedule(
  deliverableId: string,
  workflowId: string,
  newStatus: string
): boolean {
  return updateWorkflowStatus(deliverableId, workflowId, newStatus);
}

// ── Schedule sync ──────────────────────────────────────────────────

function syncScheduleTask(
  workflow: WorkflowStatus,
  wfType: string,
  wfColor: string,
  newStatus: string,
  ctx: WorkflowTransitionContext
): void {
  // Find existing schedule task for this workflow + deliverable
  const existing = appStore.scheduleTasks.find(
    t => t.workflowType === wfType && t.deliverableId === ctx.deliverableId && !t.isMilestone
  );

  const schedStatus = resolveScheduleStatus(newStatus, ctx.deliverableId, wfType);
  const progressHint = resolveScheduleProgress(newStatus, ctx.deliverableId, wfType);
  const isTerminal = resolveStateCategory(newStatus, ctx.deliverableId, wfType) === 'terminal';

  if (existing) {
    // Update existing task
    const updates: Partial<ScheduleTask> = {
      status: schedStatus as ScheduleTaskStatus,
    };
    if (progressHint >= 0) {
      updates.progress = Math.max(existing.progress, progressHint);
    }
    if (isTerminal) {
      updates.progress = 100;
    }
    appStore.updateScheduleTask(existing.id, updates);
  } else if (newStatus !== 'not-started') {
    // Only create a schedule task when the workflow actually starts
    const now = new Date();
    const dueDate = workflow.dueDate
      ? workflow.dueDate
      : new Date(now.getTime() + 14 * 86400000).toISOString().slice(0, 10); // default 2 weeks
    const startDate = now.toISOString().slice(0, 10);

    appStore.createScheduleTask({
      projectId: ctx.parentProjectId,
      deliverableId: ctx.deliverableId,
      title: `${workflow.name}`,
      description: `Auto-created from workflow pipeline: ${workflow.name} moved to ${resolveStatusLabel(newStatus, ctx.deliverableId, wfType)}`,
      startDate,
      endDate: dueDate,
      status: schedStatus as ScheduleTaskStatus,
      priority: resolveIsBlocked(newStatus, ctx.deliverableId, wfType) ? 'high' : 'medium',
      assignedTo: workflow.assignedTo,
      progress: progressHint >= 0 ? progressHint : 0,
      workflowType: wfType,
      workflowColor: wfColor,
      isMilestone: false,
      notes: workflow.notes || undefined,
    });
  }
}

// ── Activity log ────────────────────────────────────────────────────

function logActivity(
  workflow: WorkflowStatus,
  wfType: string,
  previousStatus: string,
  newStatus: string,
  ctx: WorkflowTransitionContext
): void {
  const category = resolveStateCategory(newStatus, ctx.deliverableId, wfType);
  const verb = getTransitionVerb(newStatus, category);
  const prevLabel = resolveStatusLabel(previousStatus, ctx.deliverableId, wfType);
  const newLabel = resolveStatusLabel(newStatus, ctx.deliverableId, wfType);
  api.activity.addActivity({
    type: 'status-change',
    title: `${verb} ${workflow.name}`,
    description: `${workflow.name} moved from ${prevLabel} to ${newLabel}`,
    userId: ctx.userId,
    userName: ctx.userName,
    projectId: ctx.parentProjectId,
    projectName: ctx.projectName,
    deliverableId: ctx.deliverableId,
    deliverableName: ctx.deliverableName,
    metadata: {
      workflow: workflow.name,
      previousStatus,
      newStatus,
    },
  });
}

// ── Notifications ───────────────────────────────────────────────────

function createTransitionNotifications(
  workflow: WorkflowStatus,
  wfType: string,
  _previousStatus: string,
  newStatus: string,
  ctx: WorkflowTransitionContext
): void {
  const category = resolveStateCategory(newStatus, ctx.deliverableId, wfType);
  const statusLabel = resolveStatusLabel(newStatus, ctx.deliverableId, wfType);

  // Blocked category → urgent notification
  if (category === 'blocked') {
    api.notifications.createNotification({
      type: 'deadline',
      title: `${workflow.name} is now blocked`,
      message: `${ctx.userName} marked ${workflow.name} as blocked${workflow.notes ? `: ${workflow.notes}` : ''}. This may delay downstream workflows.`,
      isImportant: true,
      projectId: ctx.parentProjectId,
      projectName: ctx.projectName,
      deliverableId: ctx.deliverableId,
      deliverableName: ctx.deliverableName,
    });
  }

  // Review category → notification for reviewers/admins
  if (category === 'review') {
    api.notifications.createNotification({
      type: 'approval',
      title: `${workflow.name} ready for review`,
      message: `${ctx.userName} submitted ${workflow.name} for review (${statusLabel}) on ${ctx.deliverableName || 'deliverable'}.`,
      isImportant: false,
      projectId: ctx.parentProjectId,
      projectName: ctx.projectName,
      deliverableId: ctx.deliverableId,
      deliverableName: ctx.deliverableName,
    });
  }

  // Terminal category → notification for team
  if (category === 'terminal') {
    api.notifications.createNotification({
      type: 'approval',
      title: `${workflow.name} completed`,
      message: `${ctx.userName} moved ${workflow.name} to ${statusLabel} for ${ctx.deliverableName || 'deliverable'}.`,
      isImportant: false,
      projectId: ctx.parentProjectId,
      projectName: ctx.projectName,
      deliverableId: ctx.deliverableId,
      deliverableName: ctx.deliverableName,
    });
  }
}

// ── Phase 5: Picture Lock Trigger ───────────────────────────────────

/**
 * When the Editing workflow reaches its terminal state (e.g. 'picture-lock',
 * 'approved'), automatically lock the editing workflow if not already locked.
 * This signals downstream workflows (VFX, Color, Sound) that editorial is final.
 */
function checkPictureLockTrigger(
  workflow: WorkflowStatus,
  wfType: string,
  newStatus: string,
  ctx: WorkflowTransitionContext
): void {
  // Only applies to the editing workflow
  if (wfType !== 'editing') return;

  const category = resolveStateCategory(newStatus, ctx.deliverableId, wfType);
  if (category !== 'terminal') return;

  // Check if already locked
  if (appStore.isWorkflowLocked(ctx.deliverableId, wfType)) return;

  // Auto-lock the editing workflow (picture lock)
  appStore.lockWorkflow(ctx.deliverableId, wfType, ctx.userName, 'picture-lock');
}

// ── Helpers ─────────────────────────────────────────────────────────

/**
 * Get a human-readable verb for a transition.
 * Uses state category for custom template states.
 */
function getTransitionVerb(newStatus: string, category?: string): string {
  // Legacy exact matches first
  switch (newStatus) {
    case 'in-progress': return 'Started';
    case 'review': return 'Submitted for review:';
    case 'approved': return 'Approved';
    case 'blocked': return 'Blocked';
    case 'not-started': return 'Reset';
  }
  // Category-based fallback for custom states
  switch (category) {
    case 'initial': return 'Reset';
    case 'active': return 'Advanced';
    case 'review': return 'Submitted for review:';
    case 'terminal': return 'Completed';
    case 'blocked': return 'Blocked';
    default: return 'Updated';
  }
}