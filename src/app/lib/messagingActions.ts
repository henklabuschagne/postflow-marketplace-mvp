/**
 * Messaging Actions — Slash command parsing & cross-domain side-effect engine.
 *
 * When a user types `/task`, `/approval`, `/deadline`, `/comment`, `/action`,
 * or `/edit` in chat, this module parses the input, creates the appropriate
 * rich Message object, and fires cross-domain side effects (schedule tasks,
 * approvals, activity log entries, notifications) through the appStore.
 *
 * Architecture notes:
 *   - This module uses appStore directly (same as workflowBridge.ts) because
 *     it runs outside React render context.
 *   - The caller (MessagingHub) is responsible for adding the returned Message
 *     to the store; this module returns the constructed Message + optional
 *     linked entity IDs for traceability.
 */

import { appStore } from './appStore';
import type { ScheduleTask } from './appStore';
import { api } from './api';
import { mockUsers } from './mockData';
import { findApprovalForMessage } from './approvals/converters';
import { projectTeams } from './projectTeamsData';
import type { Approval as ScheduleApprovalType } from '../types/approval.types';
import type { ActionItem } from '../types/schedule.types';
import type {
  Message,
  MessageType,
  MessageReference,
  TaskAction,
  ApprovalAction,
  DeadlineAction,
  CommentLinkAction,
  Chat,
} from '../types/messaging.types';

// ─── Types ─────────────────────────────────────────────────────────

export interface SlashCommandContext {
  chat: Chat;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
}

export interface ParsedSlashCommand {
  type: MessageType;
  title: string;
  description?: string;
  rawContent: string;
  mentionedUserIds: string[];
  mentionedUserNames: string[];
  dueDate?: string;          // ISO date string
  priority?: 'low' | 'medium' | 'high' | 'critical';
  milestone?: string;
  timecode?: string;
  workflowType?: string;
}

export interface MessageActionResult {
  message: Message;
  scheduleTaskId?: string;
  approvalId?: string;
}

// ─── User lookup helpers ────────────────────────────────────────────

function resolveUserByName(name: string): { id: string; name: string } | undefined {
  const lower = name.toLowerCase().trim();
  const found = mockUsers.find(u => u.name.toLowerCase() === lower || u.name.toLowerCase().startsWith(lower));
  return found ? { id: found.id, name: found.name } : undefined;
}

function resolveMentions(text: string, chatMembers: Chat['members']): { ids: string[]; names: string[] } {
  const mentionRegex = /@([\w]+(?:\s[\w]+)?)/g;
  const ids: string[] = [];
  const names: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = mentionRegex.exec(text)) !== null) {
    const raw = match[1].trim();
    // Try chat member first (exact first-name match)
    const member = chatMembers.find(m =>
      m.userName.toLowerCase().startsWith(raw.toLowerCase())
    );
    if (member && !ids.includes(member.userId)) {
      ids.push(member.userId);
      names.push(member.userName);
      continue;
    }
    // Fall back to global user list
    const user = resolveUserByName(raw);
    if (user && !ids.includes(user.id)) {
      ids.push(user.id);
      names.push(user.name);
    }
  }
  return { ids, names };
}

// ─── Date parsing ───────────────────────────────────────────────────

function parseDueDate(text: string): string | undefined {
  // Match patterns: "by March 15", "by 2026-03-15", "by Friday", "by tomorrow", "due Feb 10, 2026"
  // Stop at @mentions, priority keywords, timecodes, or end of string
  const byMatch = text.match(/(?:by|due|before)\s+(.+?)(?:\s+@|\s+(?:high|low|medium|critical|urgent)\s*(?:priority)?|\s+\d{2}:\d{2}:\d{2}|$)/i);
  const dateStr = byMatch?.[1]?.trim();
  if (!dateStr) return undefined;

  // Strip trailing non-date words (priority, asap, etc.)
  const cleaned = dateStr
    .replace(/\s+(?:high|low|medium|critical|urgent)\s*(?:priority)?$/i, '')
    .replace(/\s+asap$/i, '')
    .trim();
  if (!cleaned) return undefined;

  // Try direct date parse
  const parsed = new Date(cleaned);
  if (!isNaN(parsed.getTime()) && parsed.getFullYear() > 2000) {
    return parsed.toISOString();
  }

  // Relative dates
  const now = new Date();
  const lower = cleaned.toLowerCase();
  if (lower === 'tomorrow') {
    const d = new Date(now); d.setDate(d.getDate() + 1); d.setHours(17, 0, 0, 0);
    return d.toISOString();
  }
  if (lower === 'next week') {
    const d = new Date(now); d.setDate(d.getDate() + 7); d.setHours(17, 0, 0, 0);
    return d.toISOString();
  }
  if (lower.match(/^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i)) {
    const dayMap: Record<string, number> = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
    const targetDay = dayMap[lower];
    const d = new Date(now);
    const diff = ((targetDay - d.getDay()) + 7) % 7 || 7;
    d.setDate(d.getDate() + diff); d.setHours(17, 0, 0, 0);
    return d.toISOString();
  }

  // Try month-day patterns like "March 15" or "Feb 10, 2026"
  const monthDay = new Date(`${cleaned}, ${now.getFullYear()}`);
  if (!isNaN(monthDay.getTime())) {
    if (monthDay < now) monthDay.setFullYear(monthDay.getFullYear() + 1);
    monthDay.setHours(17, 0, 0, 0);
    return monthDay.toISOString();
  }

  // No valid date found — return undefined (not a fallback, so commands without dates don't get fake ones)
  return undefined;
}

// ─── Priority detection ─────────────────────────────────────────────

function detectPriority(text: string): 'low' | 'medium' | 'high' | 'critical' {
  const lower = text.toLowerCase();
  if (lower.includes('critical') || lower.includes('urgent')) return 'critical';
  if (lower.includes('high priority') || lower.includes('asap')) return 'high';
  if (lower.includes('low priority')) return 'low';
  return 'medium';
}

// ─── Timecode detection ─────────────────────────────────────────────

function detectTimecode(text: string): string | undefined {
  const match = text.match(/(\d{2}:\d{2}:\d{2}(?::\d{2})?)/);
  return match?.[1];
}

// ─── Workflow color mapping ─────────────────────────────────────────

const WORKFLOW_COLORS: Record<string, string> = {
  editing: '#3B82F6',
  color: '#8B5CF6',
  vfx: '#EC4899',
  'sound-design': '#F97316',
  adr: '#EF4444',
  music: '#7C3AED',
  foley: '#10B981',
  subtitles: '#06B6D4',
  qc: '#22C55E',
  delivery: '#6366F1',
};

// ─── Workflow name → workflowType mapping ───────────────────────────
// Used to resolve workflow type from chat name or explicit [bracket] syntax

const WORKFLOW_NAME_MAP: Record<string, string> = {
  editorial: 'editing',
  editing: 'editing',
  edit: 'editing',
  color: 'color',
  'color grading': 'color',
  'color-grading': 'color',
  colorgrading: 'color',
  vfx: 'vfx',
  'visual effects': 'vfx',
  sound: 'sound-design',
  'sound design': 'sound-design',
  'sound-design': 'sound-design',
  audio: 'sound-design',
  adr: 'adr',
  music: 'music',
  foley: 'foley',
  subtitles: 'subtitles',
  subtitle: 'subtitles',
  subs: 'subtitles',
  qc: 'qc',
  'quality control': 'qc',
  delivery: 'delivery',
  mastering: 'delivery',
};

/**
 * Resolve the workflow type from the chat context, command body, or mentioned users.
 *
 * Priority:
 *   1. Explicit `[workflow]` bracket syntax in the command body (e.g., `/task [vfx] Fix the shot`)
 *   2. Chat's workflowType (for generated team chats)
 *   3. Chat ID parsing (e.g., `tchat-team-editorial-p1-del-1` → team lookup)
 *   4. Chat name matching against known workflow names
 *   5. Mentioned users' primary workflow
 *   6. undefined (falls through to "Other" in schedule views)
 */
function resolveWorkflowType(
  body: string,
  ctx: SlashCommandContext,
  mentionedUserIds: string[],
): { workflowType: string | undefined; cleanedBody: string } {
  // 1. Explicit [bracket] syntax: /task [vfx] Fix the shot
  const bracketMatch = body.match(/^\[([^\]]+)\]\s*/);
  if (bracketMatch) {
    const explicit = bracketMatch[1].trim().toLowerCase();
    const resolved = WORKFLOW_NAME_MAP[explicit] || (WORKFLOW_COLORS[explicit] ? explicit : undefined);
    if (resolved) {
      return { workflowType: resolved, cleanedBody: body.slice(bracketMatch[0].length) };
    }
  }

  // 2. Chat's own workflowType (generated team chats have this)
  if (ctx.chat.workflowType) {
    return { workflowType: ctx.chat.workflowType, cleanedBody: body };
  }

  // 3. Parse generated team chat IDs: 'tchat-team-{teamSlug}-{deliverableId}'
  const teamChatMatch = ctx.chat.id.match(/^tchat-(team-[^-]+-[^-]+)-/);
  if (teamChatMatch) {
    const teamId = teamChatMatch[1];
    const team = projectTeams.find(t => t.id === teamId);
    if (team?.workflowType) {
      return { workflowType: team.workflowType, cleanedBody: body };
    }
  }

  // 4. Chat name matching
  const chatNameLower = ctx.chat.name.toLowerCase();
  for (const [name, wfType] of Object.entries(WORKFLOW_NAME_MAP)) {
    if (chatNameLower.includes(name)) {
      return { workflowType: wfType, cleanedBody: body };
    }
  }

  // 5. Mentioned users' primary workflow
  if (mentionedUserIds.length > 0) {
    const mentionedUser = mockUsers.find(u => u.id === mentionedUserIds[0]);
    if (mentionedUser?.workflows && mentionedUser.workflows.length === 1) {
      return { workflowType: mentionedUser.workflows[0], cleanedBody: body };
    }
  }

  // 6. No resolution — falls through to "Other"
  return { workflowType: undefined, cleanedBody: body };
}

// ─── Schedule Approval helper ───────────────────────────────────────

/**
 * Create a ScheduleApproval (approval.types.ts Approval) from slash command data
 * and add it to the schedule's approval section.
 */
async function createAndAddScheduleApproval(opts: {
  projectId: string;
  workflowType?: string;
  title: string;
  description: string;
  dueDate?: string;
  requestedBy: string;
  reviewerIds: string[];
  reviewerNames: string[];
}): Promise<ScheduleApprovalType> {
  const scheduleApproval: ScheduleApprovalType = {
    id: uid('sch-approval'),
    projectId: opts.projectId,
    workflowId: opts.workflowType ? `workflow-${opts.workflowType}` : undefined,
    title: opts.title,
    description: opts.description,
    type: 'internal',
    status: 'pending',
    requestedBy: opts.requestedBy,
    requestedAt: new Date().toISOString(),
    dueDate: opts.dueDate || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    approvers: opts.reviewerIds.map((userId, i) => {
      const user = mockUsers.find(u => u.id === userId);
      return {
        userId,
        userName: opts.reviewerNames[i] || 'Reviewer',
        userEmail: user?.email || `${opts.reviewerNames[i]?.toLowerCase().replace(/\s/g, '.')}@postflow.io`,
        status: 'pending' as const,
        required: true,
      };
    }),
    requiredApprovals: opts.reviewerIds.length,
    currentApprovals: 0,
    notes: opts.description,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  api.schedule.addScheduleApproval(scheduleApproval);
  return scheduleApproval;
}

// ─── Unique ID helper ───────────────────────────────────────────────

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
}

// ─── Parse slash command ────────────────────────────────────────────

export function parseSlashCommand(
  input: string,
  ctx: SlashCommandContext
): ParsedSlashCommand | null {
  const trimmed = input.trim();

  // Detect which command
  const cmdMatch = trimmed.match(/^\/(\w+)\s+([\s\S]+)$/);
  if (!cmdMatch) return null;

  const command = cmdMatch[1].toLowerCase();
  const body = cmdMatch[2].trim();

  const validCommands: Record<string, MessageType> = {
    task: 'task',
    approval: 'approval',
    deadline: 'deadline',
    comment: 'comment-link',
    action: 'action',
    edit: 'text', // edit uses 'text' type since it modifies existing
  };

  const msgType = validCommands[command];
  if (!msgType) return null;

  // For /edit, we return a special parsed command
  if (command === 'edit') {
    return {
      type: 'text',
      title: body,
      rawContent: trimmed,
      mentionedUserIds: [],
      mentionedUserNames: [],
    };
  }

  // Extract mentions
  const { ids, names } = resolveMentions(body, ctx.chat.members);

  // Resolve workflow type (may strip [bracket] prefix from body)
  const { workflowType, cleanedBody } = resolveWorkflowType(body, ctx, ids);

  // Clean title: remove [bracket] prefix, @mentions, and "by <date>" suffixes for cleaner display
  let title = cleanedBody
    .replace(/@[\w]+(?:\s[\w]+)?/g, '')
    .replace(/(?:by|due|before)\s+.+$/i, '')
    .trim();
  if (!title) title = cleanedBody.replace(/@[\w]+(?:\s[\w]+)?/g, '').trim();

  return {
    type: msgType,
    title: title || cleanedBody,
    rawContent: trimmed,
    mentionedUserIds: ids,
    mentionedUserNames: names,
    dueDate: parseDueDate(body),
    priority: detectPriority(body),
    timecode: detectTimecode(body),
    workflowType,
  };
}

// ─── Create Task Message + Schedule Task ────────────────────────────

export async function createTaskMessage(
  ctx: SlashCommandContext,
  parsed: ParsedSlashCommand,
): Promise<MessageActionResult> {
  const projectId = ctx.chat.projectId || 'project-1';
  const deliverableId = ctx.chat.deliverableId || 'del-1';

  // Assignees: mentioned users, or self if nobody mentioned
  const assignedToIds = parsed.mentionedUserIds.length > 0
    ? parsed.mentionedUserIds
    : [ctx.senderId];
  const assignedToNames = parsed.mentionedUserNames.length > 0
    ? parsed.mentionedUserNames
    : [ctx.senderName];

  // Create ScheduleTask in appStore
  const now = new Date();
  const startDate = now.toISOString().slice(0, 10);
  const endDate = parsed.dueDate
    ? new Date(parsed.dueDate).toISOString().slice(0, 10)
    : new Date(now.getTime() + 7 * 86400000).toISOString().slice(0, 10);

  const taskResult = await api.schedule.createScheduleTask({
    projectId,
    deliverableId,
    title: parsed.title,
    description: `Created from chat message by ${ctx.senderName}`,
    startDate,
    endDate,
    status: 'not-started',
    priority: parsed.priority || 'medium',
    assignedTo: assignedToNames,
    progress: 0,
    workflowType: parsed.workflowType,
    workflowColor: parsed.workflowType ? WORKFLOW_COLORS[parsed.workflowType] : undefined,
    isMilestone: false,
    notes: `Source: chat-task ${ctx.chat.id}\nTimecode: ${parsed.timecode || 'N/A'}`,
  });
  const scheduleTask = taskResult.success ? taskResult.data : { id: uid('task-fallback') } as ScheduleTask;

  // Build the task action metadata
  const taskAction: TaskAction = {
    title: parsed.title,
    description: `Created from chat by ${ctx.senderName}`,
    assignedTo: assignedToIds,
    assignedToNames,
    dueDate: parsed.dueDate,
    priority: parsed.priority,
    status: 'pending',
    linkedToTimecode: parsed.timecode,
    workflowType: parsed.workflowType,
    linkedTaskId: scheduleTask.id,
  };

  // Build the message
  const message: Message = {
    id: uid('msg-task'),
    chatId: ctx.chat.id,
    senderId: ctx.senderId,
    senderName: ctx.senderName,
    senderAvatar: ctx.senderAvatar,
    type: 'task',
    content: parsed.rawContent,
    taskAction,
    references: [{
      id: scheduleTask.id,
      type: 'task',
      title: parsed.title,
      description: `Created from chat by ${ctx.senderName}`,
      status: 'not-started',
      workflow: parsed.workflowType,
      dueDate: endDate,
    }],
    mentions: parsed.mentionedUserIds,
    readBy: [ctx.senderId],
    createdAt: new Date().toISOString(),
  };

  // Activity log (fire-and-forget)
  api.activity.addActivity({
    type: 'comment',
    title: `Task created: ${parsed.title}`,
    description: `${ctx.senderName} created a task from chat: \"${parsed.title}\"`,
    userId: ctx.senderId,
    userName: ctx.senderName,
    projectId,
    deliverableId,
    metadata: { workflow: parsed.workflowType || 'General', workflowColor: parsed.workflowType ? WORKFLOW_COLORS[parsed.workflowType] : undefined },
  });

  // Notification to assignees (other than self) — with deep-link actionUrl
  assignedToIds.filter(id => id !== ctx.senderId).forEach(() => {
    api.notifications.createNotification({
      type: 'task',
      title: `New task assigned: ${parsed.title}`,
      message: `${ctx.senderName} assigned you a task in ${ctx.chat.name}`,
      isImportant: parsed.priority === 'critical' || parsed.priority === 'high',
      projectId,
      deliverableId,
      relatedUser: { name: ctx.senderName },
      actionUrl: `schedule://${deliverableId}/${scheduleTask.id}`,
    });
  });

  return { message, scheduleTaskId: scheduleTask.id };
}

// ─── Create Approval Message ────────────────────────────────────────

export async function createApprovalMessage(
  ctx: SlashCommandContext,
  parsed: ParsedSlashCommand,
): Promise<MessageActionResult> {
  const projectId = ctx.chat.projectId || 'project-1';
  const deliverableId = ctx.chat.deliverableId || 'del-1';
  const project = appStore.projects.find(p => p.id === projectId);
  const deliverable = appStore.deliverables.find(d => d.id === deliverableId);

  // Reviewers: mentioned users
  const reviewerIds = parsed.mentionedUserIds.length > 0
    ? parsed.mentionedUserIds
    : ctx.chat.members
        .filter(m => m.userId !== ctx.senderId)
        .slice(0, 2)
        .map(m => m.userId);
  const reviewerNames = reviewerIds.map(id => {
    const u = mockUsers.find(u => u.id === id);
    return u?.name || ctx.chat.members.find(m => m.userId === id)?.userName || 'Reviewer';
  });

  // Build approvers array
  const approvers = reviewerIds.map((userId, i) => ({
    userId,
    userName: reviewerNames[i],
    status: 'pending' as const,
  }));

  const approvalAction: ApprovalAction = {
    title: parsed.title,
    description: `Approval requested by ${ctx.senderName} in ${ctx.chat.name}`,
    requestedFrom: reviewerIds,
    requestedFromNames: reviewerNames,
    approvers,
    dueDate: parsed.dueDate,
    linkedToTimecode: parsed.timecode,
    workflowType: parsed.workflowType,
  };

  const message: Message = {
    id: uid('msg-approval'),
    chatId: ctx.chat.id,
    senderId: ctx.senderId,
    senderName: ctx.senderName,
    senderAvatar: ctx.senderAvatar,
    type: 'approval',
    content: parsed.rawContent,
    approvalAction,
    mentions: reviewerIds,
    readBy: [ctx.senderId],
    createdAt: new Date().toISOString(),
  };

  // Create a StoreApproval via API
  const wfColor = parsed.workflowType ? (WORKFLOW_COLORS[parsed.workflowType] || '#6b7280') : '#6b7280';
  const approvalResult = await api.approvals.createApproval({
    projectId,
    projectName: project?.name || 'Project',
    deliverableId,
    deliverableName: deliverable?.name || ctx.chat.deliverableName || 'Deliverable',
    version: `Chat Action`,
    versionNumber: 1,
    workflow: parsed.workflowType || 'general',
    workflowColor: wfColor,
    submittedBy: ctx.senderName,
    submittedAvatar: ctx.senderAvatar || ctx.senderName.split(' ').map(n => n[0]).join(''),
    status: 'pending',
    priority: parsed.priority === 'critical' ? 'urgent' : (parsed.priority || 'medium'),
    reviewers: reviewerNames.map((name, i) => ({ userId: reviewerIds[i], name, status: 'pending' as const })),
    notes: `Created from multi-action chat command: ${parsed.title}`,
    source: { type: 'chat', chatId: ctx.chat.id, label: ctx.chat.name },
  });
  const approval = approvalResult.success ? approvalResult.data : { id: uid('approval-fallback') };

  // Link approval back to message action
  approvalAction.linkedApprovalId = approval.id;

  // Patch the approval's source.messageId
  if (approval.id) {
    const existingApproval = appStore.approvals.find(a => a.id === approval.id);
    if (existingApproval) {
      // Set source.messageId for reliable lookup by handleApprovalRespond / ChatWindow
      existingApproval.source = {
        ...(existingApproval.source || { type: 'chat' as const }),
        messageId: message.id,
      };
      api.approvals.updateApprovalNotes(approval.id, `${existingApproval.notes || ''}\nMessage ID: ${message.id}`);
    }
  }

  // Add reference to the message pointing to the real approval entity
  message.references = [{
    id: approval.id,
    type: 'approval',
    title: parsed.title,
    description: `Approval requested by ${ctx.senderName}`,
    status: 'pending',
    workflow: parsed.workflowType,
    dueDate: parsed.dueDate,
  }];

  // Also create a ScheduleApproval so it shows in the schedule's approval section
  createAndAddScheduleApproval({
    projectId,
    workflowType: parsed.workflowType,
    title: parsed.title,
    description: `Approval requested by ${ctx.senderName} in ${ctx.chat.name}`,
    dueDate: parsed.dueDate,
    requestedBy: ctx.senderId,
    reviewerIds,
    reviewerNames,
  });

  // Activity log (fire-and-forget)
  api.activity.addActivity({
    type: 'approval-decision',
    title: `Approval requested: ${parsed.title}`,
    description: `${ctx.senderName} requested approval from ${reviewerNames.join(', ')}`,
    userId: ctx.senderId,
    userName: ctx.senderName,
    projectId,
    projectName: project?.name,
    deliverableId,
    deliverableName: deliverable?.name,
  });

  return { message, approvalId: approval.id };
}

// ─── Create Deadline Message + Milestone Task ───────────────────────

export async function createDeadlineMessage(
  ctx: SlashCommandContext,
  parsed: ParsedSlashCommand,
): Promise<MessageActionResult> {
  const projectId = ctx.chat.projectId || 'project-1';
  const deliverableId = ctx.chat.deliverableId || 'del-1';

  const dueDate = parsed.dueDate || new Date(Date.now() + 14 * 86400000).toISOString();
  const dueDateStr = new Date(dueDate).toISOString().slice(0, 10);

  // Assignees
  const assignedToNames = parsed.mentionedUserNames.length > 0
    ? parsed.mentionedUserNames
    : [ctx.senderName];

  // Create milestone schedule task via API
  const taskResult = await api.schedule.createScheduleTask({
    projectId,
    deliverableId,
    title: `Deadline: ${parsed.title}`,
    description: `Deadline set by ${ctx.senderName} from chat`,
    startDate: dueDateStr,
    endDate: dueDateStr,
    status: 'not-started',
    priority: parsed.priority || 'high',
    assignedTo: assignedToNames,
    progress: 0,
    workflowType: parsed.workflowType,
    workflowColor: parsed.workflowType ? WORKFLOW_COLORS[parsed.workflowType] : undefined,
    isMilestone: true,
    notes: `Source: chat-deadline ${ctx.chat.id}`,
  });
  const scheduleTask = taskResult.success ? taskResult.data : { id: uid('task-fallback') } as ScheduleTask;

  const deadlineAction: DeadlineAction = {
    title: parsed.title,
    description: `Deadline set by ${ctx.senderName}`,
    dueDate,
    workflowType: parsed.workflowType,
    milestone: parsed.title,
    assignedTo: parsed.mentionedUserIds.length > 0 ? parsed.mentionedUserIds : undefined,
    assignedToNames: parsed.mentionedUserNames.length > 0 ? parsed.mentionedUserNames : undefined,
  };

  const message: Message = {
    id: uid('msg-deadline'),
    chatId: ctx.chat.id,
    senderId: ctx.senderId,
    senderName: ctx.senderName,
    senderAvatar: ctx.senderAvatar,
    type: 'deadline',
    content: parsed.rawContent,
    deadlineAction,
    references: [{
      id: scheduleTask.id,
      type: 'deadline',
      title: `Deadline: ${parsed.title}`,
      description: `Deadline set by ${ctx.senderName}`,
      status: 'not-started',
      workflow: parsed.workflowType,
      dueDate: dueDateStr,
    }],
    mentions: parsed.mentionedUserIds,
    readBy: [ctx.senderId],
    createdAt: new Date().toISOString(),
  };

  // Activity log (fire-and-forget)
  api.activity.addActivity({
    type: 'status-change',
    title: `Deadline set: ${parsed.title}`,
    description: `${ctx.senderName} set a deadline for ${new Date(dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
    userId: ctx.senderId,
    userName: ctx.senderName,
    projectId,
    deliverableId,
    metadata: { workflow: parsed.workflowType || 'General', workflowColor: parsed.workflowType ? WORKFLOW_COLORS[parsed.workflowType] : undefined },
  });

  // Notification to mentioned users — with deep-link actionUrl
  parsed.mentionedUserIds.filter(id => id !== ctx.senderId).forEach(() => {
    api.notifications.createNotification({
      type: 'deadline',
      title: `Deadline: ${parsed.title}`,
      message: `${ctx.senderName} set a deadline for ${new Date(dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
      isImportant: true,
      projectId,
      deliverableId,
      relatedUser: { name: ctx.senderName },
      actionUrl: `schedule://${deliverableId}/${scheduleTask.id}`,
    });
  });

  return { message, scheduleTaskId: scheduleTask.id };
}

// ─── Create Comment Link Message ───────────────────────────────────

export async function createCommentLinkMessage(
  ctx: SlashCommandContext,
  parsed: ParsedSlashCommand,
): Promise<MessageActionResult> {
  const projectId = ctx.chat.projectId || 'project-1';
  const deliverableId = ctx.chat.deliverableId || 'del-1';

  const timecode = parsed.timecode || '00:00:00:00';
  const timeInSec = timecode.split(':').reduce((acc, part, i) => {
    const n = parseInt(part, 10);
    return acc + n * [3600, 60, 1, 1 / 24][i];
  }, 0);

  // Resolve sender role from mockUsers
  const senderUser = mockUsers.find(u => u.id === ctx.senderId);
  const senderRole = senderUser?.role || 'Team Member';

  // Create a real StoreComment via API so it appears in WorkflowComments + timeline
  const commentResult = await api.comments.addComment({
    deliverableId,
    author: ctx.senderName,
    role: senderRole,
    message: parsed.title,
    timecode: parsed.timecode || undefined,
    timeInSeconds: parsed.timecode ? timeInSec : undefined,
    avatar: ctx.senderAvatar,
    workflowType: parsed.workflowType || 'editing',
    mentions: parsed.mentionedUserNames.length > 0 ? parsed.mentionedUserNames : undefined,
  });
  const storeComment = commentResult.success ? commentResult.data : { id: uid('cmt-fallback') };

  const commentLinkAction: CommentLinkAction = {
    commentId: storeComment.id, // Use the REAL comment ID from the store
    timecode,
    timestamp: timeInSec,
    content: parsed.title,
    workflowType: (parsed.workflowType || 'editing'),
    authorId: ctx.senderId,
    authorName: ctx.senderName,
  };

  // Build a reference pointing to the real comment
  const commentReference: MessageReference = {
    id: storeComment.id,
    type: 'comment',
    title: parsed.title,
    description: `Comment by ${ctx.senderName}`,
    status: 'open',
    timecode: parsed.timecode || undefined,
    timestamp: parsed.timecode ? timeInSec : undefined,
    workflow: (parsed.workflowType || 'editing'),
  };

  const message: Message = {
    id: uid('msg-cmt-link'),
    chatId: ctx.chat.id,
    senderId: ctx.senderId,
    senderName: ctx.senderName,
    senderAvatar: ctx.senderAvatar,
    type: 'comment-link',
    content: parsed.rawContent,
    commentLinkAction,
    references: [commentReference],
    mentions: parsed.mentionedUserIds,
    readBy: [ctx.senderId],
    createdAt: new Date().toISOString(),
  };

  // Activity log (fire-and-forget)
  api.activity.addActivity({
    type: 'comment',
    title: `Comment added: ${parsed.title.substring(0, 60)}`,
    description: `${ctx.senderName} added a comment from chat${parsed.timecode ? ` at ${parsed.timecode}` : ''}`,
    userId: ctx.senderId,
    userName: ctx.senderName,
    projectId,
    deliverableId,
  });

  // Notification to mentioned users
  parsed.mentionedUserIds.filter(id => id !== ctx.senderId).forEach(() => {
    api.notifications.createNotification({
      type: 'comment',
      title: `New comment: ${parsed.title.substring(0, 40)}`,
      message: `${ctx.senderName} mentioned you in a comment${parsed.timecode ? ` at ${parsed.timecode}` : ''}`,
      isImportant: false,
      projectId,
      deliverableId,
      relatedUser: { name: ctx.senderName },
    });
  });

  return { message };
}

// ─── Create Multi-Action (Compound) Message ─────────────────────────

export async function createMultiActionMessage(
  ctx: SlashCommandContext,
  parsed: ParsedSlashCommand,
): Promise<MessageActionResult> {
  const projectId = ctx.chat.projectId || 'project-1';
  const deliverableId = ctx.chat.deliverableId || 'del-1';
  const project = appStore.projects.find(p => p.id === projectId);
  const deliverable = appStore.deliverables.find(d => d.id === deliverableId);

  const now = new Date();
  const startDate = now.toISOString().slice(0, 10);
  const dueDate = parsed.dueDate || new Date(Date.now() + 7 * 86400000).toISOString();
  const dueDateStr = new Date(dueDate).toISOString().slice(0, 10);

  const assignedToIds = parsed.mentionedUserIds.length > 0
    ? parsed.mentionedUserIds
    : [ctx.senderId];
  const assignedToNames = parsed.mentionedUserNames.length > 0
    ? parsed.mentionedUserNames
    : [ctx.senderName];

  // ── 1. Create Schedule Task via API ──
  const taskResult = await api.schedule.createScheduleTask({
    projectId,
    deliverableId,
    title: parsed.title,
    description: `Multi-action item created from chat by ${ctx.senderName}`,
    startDate,
    endDate: dueDateStr,
    status: 'not-started',
    priority: parsed.priority || 'medium',
    assignedTo: assignedToNames,
    progress: 0,
    workflowType: parsed.workflowType,
    workflowColor: parsed.workflowType ? WORKFLOW_COLORS[parsed.workflowType] : undefined,
    isMilestone: false,
    notes: `Source: chat-action ${ctx.chat.id}`,
  });
  const scheduleTask = taskResult.success ? taskResult.data : { id: uid('task-fallback') } as ScheduleTask;

  // ── 2. Create Approval ──
  const reviewerIds = parsed.mentionedUserIds.length > 0
    ? parsed.mentionedUserIds
    : ctx.chat.members.filter(m => m.userId !== ctx.senderId).slice(0, 2).map(m => m.userId);
  const reviewerNames = reviewerIds.map(id => {
    const u = mockUsers.find(u => u.id === id);
    return u?.name || ctx.chat.members.find(m => m.userId === id)?.userName || 'Reviewer';
  });

  const wfColor = parsed.workflowType ? (WORKFLOW_COLORS[parsed.workflowType] || '#6b7280') : '#6b7280';
  const approvalResult = await api.approvals.createApproval({
    projectId,
    projectName: project?.name || 'Project',
    deliverableId,
    deliverableName: deliverable?.name || ctx.chat.deliverableName || 'Deliverable',
    version: `Chat Action`,
    versionNumber: 1,
    workflow: parsed.workflowType || 'general',
    workflowColor: wfColor,
    submittedBy: ctx.senderName,
    submittedAvatar: ctx.senderAvatar || ctx.senderName.split(' ').map(n => n[0]).join(''),
    status: 'pending',
    priority: parsed.priority === 'critical' ? 'urgent' : (parsed.priority || 'medium'),
    reviewers: reviewerNames.map((name, i) => ({ userId: reviewerIds[i], name, status: 'pending' as const })),
    notes: `Created from multi-action chat command: ${parsed.title}`,
    source: { type: 'chat', chatId: ctx.chat.id, label: ctx.chat.name },
  });
  const approval = approvalResult.success ? approvalResult.data : { id: uid('approval-fallback') };

  // Link approval back to message action
  approvalAction.linkedApprovalId = approval.id;

  // ── 3. Build all action metadata ──
  const taskAction: TaskAction = {
    title: parsed.title,
    description: `Created from multi-action by ${ctx.senderName}`,
    assignedTo: assignedToIds,
    assignedToNames,
    dueDate,
    priority: parsed.priority,
    status: 'pending',
    linkedToTimecode: parsed.timecode,
    workflowType: parsed.workflowType,
    linkedTaskId: scheduleTask.id,
  };

  const approvalAction: ApprovalAction = {
    title: `Approval: ${parsed.title}`,
    description: `Approval requested by ${ctx.senderName}`,
    requestedFrom: reviewerIds,
    requestedFromNames: reviewerNames,
    approvers: reviewerIds.map((userId, i) => ({
      userId,
      userName: reviewerNames[i],
      status: 'pending' as const,
    })),
    dueDate,
    linkedToTimecode: parsed.timecode,
    workflowType: parsed.workflowType,
  };

  const deadlineAction: DeadlineAction = {
    title: `Deadline: ${parsed.title}`,
    description: `Deadline set by ${ctx.senderName}`,
    dueDate,
    workflowType: parsed.workflowType,
    milestone: parsed.title,
    assignedTo: assignedToIds,
    assignedToNames,
  };

  const commentLinkAction: CommentLinkAction = {
    commentId: uid('cmt'),
    timecode: parsed.timecode || '00:00:00:00',
    timestamp: (parsed.timecode || '00:00:00:00').split(':').reduce((acc, part, i) => {
      const n = parseInt(part, 10);
      return acc + n * [3600, 60, 1, 1 / 24][i];
    }, 0),
    content: parsed.title,
    workflowType: (parsed.workflowType || 'editing'),
    authorId: ctx.senderId,
    authorName: ctx.senderName,
  };

  // ── 4. Build message with all actions ──
  const message: Message = {
    id: uid('msg-action'),
    chatId: ctx.chat.id,
    senderId: ctx.senderId,
    senderName: ctx.senderName,
    senderAvatar: ctx.senderAvatar,
    type: 'action',
    content: parsed.rawContent,
    taskAction,
    approvalAction,
    deadlineAction,
    commentLinkAction,
    mentions: parsed.mentionedUserIds,
    readBy: [ctx.senderId],
    createdAt: new Date().toISOString(),
  };

  // ── 4b. Patch approval notes with message ID for linkage ──
  // (approval was created before we had the message ID, so update notes now)
  approvalAction.linkedApprovalId = approval.id;
  if (approval.id) {
    const existingApproval = appStore.approvals.find(a => a.id === approval.id);
    if (existingApproval) {
      // Set source.messageId for reliable lookup by handleApprovalRespond / ChatWindow
      existingApproval.source = {
        ...(existingApproval.source || { type: 'chat' as const }),
        messageId: message.id,
      };
      api.approvals.updateApprovalNotes(approval.id, `${existingApproval.notes || ''}\nMessage ID: ${message.id}`);
    }
  }

  // ── 4c. Create a ScheduleApproval for the schedule view's approval section ──
  createAndAddScheduleApproval({
    projectId,
    workflowType: parsed.workflowType,
    title: `Approval: ${parsed.title}`,
    description: `Multi-action approval requested by ${ctx.senderName}`,
    dueDate: parsed.dueDate,
    requestedBy: ctx.senderId,
    reviewerIds,
    reviewerNames,
  });

  // ── 4d. Create an ActionItem for the schedule's Action Items section ──
  const priorityMap: Record<string, 'critical' | 'high' | 'medium' | 'low'> = {
    critical: 'critical', high: 'high', medium: 'medium', low: 'low',
  };
  const actionItem: ActionItem = {
    id: uid('action-item'),
    projectId,
    taskId: scheduleTask.id,
    approvalId: approval.id,
    title: parsed.title,
    description: `Multi-action created by ${ctx.senderName} from chat`,
    status: 'open',
    priority: priorityMap[parsed.priority || 'medium'] || 'medium',
    dueDate: parsed.dueDate || dueDateStr,
    assignedTo: assignedToIds,
    createdBy: ctx.senderId,
    workflowType: parsed.workflowType,
    workflowColor: parsed.workflowType ? WORKFLOW_COLORS[parsed.workflowType] : undefined,
    source: 'manual',
    sourceId: message.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  api.schedule.addActionItem(actionItem);

  // ── 5. Activity log ──
  api.activity.addActivity({
    type: 'comment',
    title: `Multi-action created: ${parsed.title}`,
    description: `${ctx.senderName} created a task, approval, deadline & comment link from chat`,
    userId: ctx.senderId,
    userName: ctx.senderName,
    projectId,
    deliverableId,
  });

  // ── 6. Notifications ──
  assignedToIds.filter(id => id !== ctx.senderId).forEach(() => {
    api.notifications.createNotification({
      type: 'task',
      title: `Action items: ${parsed.title}`,
      message: `${ctx.senderName} created a multi-action item with task, approval & deadline`,
      isImportant: parsed.priority === 'critical' || parsed.priority === 'high',
      projectId,
      deliverableId,
      relatedUser: { name: ctx.senderName },
      actionUrl: `schedule://${deliverableId}/${scheduleTask.id}`,
    });
  });

  return { message, scheduleTaskId: scheduleTask.id, approvalId: approval.id };
}

// ─── Dispatch slash command ─────────────────────────────────────────

export async function dispatchSlashCommand(
  input: string,
  ctx: SlashCommandContext,
): Promise<MessageActionResult | null> {
  const parsed = parseSlashCommand(input, ctx);
  if (!parsed) return null;

  switch (parsed.type) {
    case 'task':
      return createTaskMessage(ctx, parsed);
    case 'approval':
      return createApprovalMessage(ctx, parsed);
    case 'deadline':
      return createDeadlineMessage(ctx, parsed);
    case 'comment-link':
      return createCommentLinkMessage(ctx, parsed);
    case 'action':
      return createMultiActionMessage(ctx, parsed);
    default:
      return null;
  }
}

/**
 * Check if a string is a slash command (without dispatching).
 * Used for confirmation dialog flow.
 */
export function isSlashCommand(input: string): boolean {
  return /^\/(task|approval|deadline|comment|action|edit)\s+/i.test(input.trim());
}

/**
 * Check if a string is an /edit command.
 */
export function isEditCommand(input: string): boolean {
  return /^\/edit\s+/i.test(input.trim());
}

/**
 * Parse an /edit command into the new content text.
 * Format: /edit <new text to replace last message>
 */
export function parseEditCommand(input: string): string | null {
  const match = input.trim().match(/^\/edit\s+([\s\S]+)$/i);
  return match ? match[1].trim() : null;
}

// ─── Message Action Handlers (for card button clicks) ───────────────

/**
 * Resolve project/deliverable context from a chatId.
 * Works for both manual chats (in appStore.chats) and generated team chats
 * (whose IDs encode the deliverable ID, e.g. 'tchat-team-editorial-p1-del-1').
 */
function resolveChatContext(chatId: string): { projectId: string; deliverableId: string } {
  // 1. Try manual chats first
  const manualChat = appStore.chats.find(c => c.id === chatId);
  if (manualChat) {
    return {
      projectId: manualChat.projectId || 'project-1',
      deliverableId: manualChat.deliverableId || 'del-1',
    };
  }

  // 2. Parse generated team chat IDs: 'tchat-team-{teamSlug}-{deliverableId}'
  // Examples: 'tchat-team-editorial-p1-del-1', 'tchat-team-vfx-p1-del-2'
  const teamChatMatch = chatId.match(/^tchat-.*-(del-\d+)$/);
  if (teamChatMatch) {
    const deliverableId = teamChatMatch[1];
    // Look up project from deliverable
    const deliverable = appStore.deliverables.find(d => d.id === deliverableId);
    return {
      projectId: deliverable?.projectId || 'project-1',
      deliverableId,
    };
  }

  // 3. Fallback
  return { projectId: 'project-1', deliverableId: 'del-1' };
}

/**
 * Updates a task action status on a message AND syncs to the linked schedule task.
 * Returns the updated message, or null if not found.
 */
export function handleTaskStatusChange(
  messageId: string,
  newStatus: TaskAction['status'],
  currentUserId: string,
  currentUserName: string,
): Message | null {
  const msg = appStore.messages.find(m => m.id === messageId);
  if (!msg || !msg.taskAction) return null;

  const updatedTaskAction: TaskAction = {
    ...msg.taskAction,
    status: newStatus,
    ...(newStatus === 'completed' ? {
      completedBy: currentUserId,
      completedAt: new Date().toISOString(),
    } : {}),
  };

  const updated = appStore.updateMessage(messageId, {
    taskAction: updatedTaskAction,
  });

  // Sync to schedule: find the linked schedule task
  const linkedTaskId = msg.taskAction.linkedTaskId;
  const scheduleTaskNote = `Source: chat-task ${msg.chatId}`;
  const actionTaskNote = `Source: chat-action ${msg.chatId}`;
  const linkedTask = linkedTaskId
    ? appStore.scheduleTasks.find(t => t.id === linkedTaskId)
    : appStore.scheduleTasks.find(t =>
        (t.notes?.includes(scheduleTaskNote) || t.notes?.includes(actionTaskNote)) && t.title === msg.taskAction!.title
      );
  if (linkedTask) {
    const statusMap: Record<string, ScheduleTask['status']> = {
      'pending': 'not-started',
      'in-progress': 'in-progress',
      'completed': 'completed',
      'cancelled': 'not-started',
    };
    api.schedule.updateScheduleTask(linkedTask.id, {
      status: statusMap[newStatus] || 'not-started',
      progress: newStatus === 'completed' ? 100 : newStatus === 'in-progress' ? 50 : 0,
    });
  }

  // Activity log (fire-and-forget via API)
  const { projectId, deliverableId } = resolveChatContext(msg.chatId);
  api.activity.addActivity({
    type: 'status-change',
    title: `Task ${newStatus}: ${msg.taskAction.title}`,
    description: `${currentUserName} marked task as ${newStatus}`,
    userId: currentUserId,
    userName: currentUserName,
    projectId,
    deliverableId,
  });

  // Notification (fire-and-forget via API)
  if (newStatus === 'completed') {
    api.notifications.createNotification({
      type: 'task',
      title: `Task completed: ${msg.taskAction.title}`,
      message: `${currentUserName} completed a task in chat`,
      isImportant: false,
      projectId,
      deliverableId,
      relatedUser: { name: currentUserName },
    });
  }

  return updated || null;
}

/**
 * Responds to an approval in a message AND syncs to the linked StoreApproval.
 * Returns the updated message, or null if not found.
 */
export function handleApprovalRespond(
  messageId: string,
  currentUserId: string,
  currentUserName: string,
  status: 'approved' | 'rejected' | 'changes-requested',
  comment?: string,
): Message | null {
  const msg = appStore.messages.find(m => m.id === messageId);
  if (!msg || !msg.approvalAction) return null;

  // Check if the current user is an approver; if not, respond on behalf of the first pending approver
  const isApprover = msg.approvalAction.approvers.some(a => a.userId === currentUserId);

  const updatedApprovers = msg.approvalAction.approvers.map(a => {
    if (isApprover) {
      // Standard path: update the current user's entry
      return a.userId === currentUserId
        ? { ...a, status, respondedAt: new Date().toISOString(), comment }
        : a;
    } else {
      // Current user is not an approver (e.g. the sender) — update the first pending approver
      return a;
    }
  });

  // If the current user wasn't in the list, update the first pending approver on their behalf
  if (!isApprover) {
    const firstPendingIdx = updatedApprovers.findIndex(a => a.status === 'pending');
    if (firstPendingIdx !== -1) {
      updatedApprovers[firstPendingIdx] = {
        ...updatedApprovers[firstPendingIdx],
        status,
        respondedAt: new Date().toISOString(),
        comment,
      };
    }
  }

  const updatedApprovalAction: ApprovalAction = {
    ...msg.approvalAction,
    approvers: updatedApprovers,
  };

  const updated = appStore.updateMessage(messageId, {
    approvalAction: updatedApprovalAction,
  });

  // V2: Sync to linked StoreApproval using direct lookup (2 searches max, no fuzzy matching)
  const linkedApproval = findApprovalForMessage(
    appStore.approvals,
    msg.approvalAction.linkedApprovalId,
    messageId,
  );
  if (linkedApproval) {
    // V2: Use unified respondToApproval — maps hyphenated status to underscore
    const normalizedDecision = status === 'changes-requested' ? 'changes_requested' : status;
    appStore.respondToApproval(linkedApproval.id, normalizedDecision, currentUserId, {
      reviewerName: currentUserName,
      comment,
    });
  } else {
    // No linked approval — still create activity + notification
    const { projectId, deliverableId } = resolveChatContext(msg.chatId);
    const statusLabels: Record<string, string> = {
      approved: 'approved',
      rejected: 'rejected',
      'changes-requested': 'requested changes on',
    };

    api.activity.addActivity({
      type: 'approval-decision',
      title: `${currentUserName} ${statusLabels[status]} "${msg.approvalAction.title}"`,
      description: `Approval response via chat${comment ? `: ${comment}` : ''}`,
      userId: currentUserId,
      userName: currentUserName,
      projectId,
      deliverableId,
    });

    api.notifications.createNotification({
      type: 'approval',
      title: `Approval ${status}: ${msg.approvalAction.title}`,
      message: `${currentUserName} ${statusLabels[status]} the approval${comment ? ` — "${comment}"` : ''}`,
      isImportant: status === 'rejected',
      projectId,
      deliverableId,
      relatedUser: { name: currentUserName },
    });
  }

  return updated || null;
}

/**
 * Edit a user's last text message in a given chat.
 * Returns the updated message, or null if no editable message found.
 */
export function editLastMessage(
  chatId: string,
  userId: string,
  newContent: string,
): Message | null {
  // Find the user's most recent text message in the chat
  const chatMessages = appStore.messages
    .filter(m => m.chatId === chatId && m.senderId === userId && m.type === 'text' && !m.deletedAt)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (chatMessages.length === 0) return null;

  const lastMsg = chatMessages[0];
  const updated = appStore.updateMessage(lastMsg.id, {
    content: newContent,
    editedAt: new Date().toISOString(),
  });

  return updated || null;
}