/**
 * PostFlow Permissions Engine
 *
 * Mimics how a real backend API would enforce authorization:
 *   - Every "API response" is scoped to the authenticated user
 *   - Role hierarchy determines base capability level
 *   - Project membership gates project-scoped data
 *   - Workflow assignment gates workflow-specific content
 *
 * ROLE HIERARCHY (highest → lowest):
 *   SuperAdmin  — platform-only, NO project/org data
 *   Admin       — full org access, all projects
 *   Producer    — full org access, all projects
 *   Editor / Colorist / VFX Artist / Sound Designer / Music Composer
 *               — assigned projects + own workflows + QC/Delivery
 *   Viewer      — assigned projects, read-only, limited tabs
 *   Client      — review portal only, scoped to assigned review projects
 */

import type { User } from './mockData';
import { mockProjects } from './projectHierarchyMockData';
import type {
  AppNotification,
  StoreApproval,
  ActivityEntry,
} from './appStore';
import type { Chat, Message } from '../types/messaging.types';
import type { CommentVisibility } from '../types/comment.types';
import type { UnifiedVersion } from '../types/version.types';
import { ROLE_WORKFLOW_ACCESS, type WorkflowType } from './permissions';

// ───────────────────────────────────────────────────────────────────
// 1. Role Hierarchy
// ────────────────────────────────────────────────────────────────────

/** Numeric power level — higher = more access */
const ROLE_LEVEL: Record<string, number> = {
  SuperAdmin: 100,
  Admin: 90,
  Producer: 80,
  Editor: 40,
  Colorist: 40,
  'VFX Artist': 40,
  'Sound Designer': 40,
  'Music Composer': 40,
  Viewer: 20,
  Client: 10,
};

export function getRoleLevel(role: string): number {
  return ROLE_LEVEL[role] ?? 0;
}

export function isOrgAdmin(user: User | null): boolean {
  if (!user) return false;
  return ['Admin', 'Producer'].includes(user.role);
}

export function isTeamMember(user: User | null): boolean {
  if (!user) return false;
  return ['Editor', 'Colorist', 'VFX Artist', 'Sound Designer', 'Music Composer'].includes(user.role);
}

export function isPlatformOnly(user: User | null): boolean {
  if (!user) return false;
  return user.role === 'SuperAdmin';
}

// ────────────────────────────────────────────────────────────────────
// 2. Project Membership Resolution
// ────────────────────────────────────────────────────────────────────

/**
 * Get all project IDs the user has access to.
 * Admin/Producer → all org projects.  Team/Viewer/Client → only assigned.
 */
export function getAccessibleProjectIds(user: User | null): string[] {
  if (!user || isPlatformOnly(user)) return [];

  const orgProjects = mockProjects.filter(p => p.organizationId === user.organizationId);

  if (isOrgAdmin(user)) {
    return orgProjects.map(p => p.id);
  }

  // Team members + viewers + clients: only projects they're explicitly assigned to
  return orgProjects
    .filter(p =>
      p.teamMembers?.some((m: any) => m.userId === user.id),
    )
    .map(p => p.id);
}

/**
 * Check if user can access a specific project
 */
export function canAccessProject(user: User | null, projectId: string): boolean {
  return getAccessibleProjectIds(user).includes(projectId);
}

// ────────────────────────────────────────────────────────────────────
// 3. Project-Level Tab Visibility
// ────────────────────────────────────────────────────────────────────

export type ProjectTab = 'workspace' | 'versions' | 'assets' | 'messages' | 'dashboard' | 'schedule' | 'shots' | 'delivery';

/**
 * Returns the set of deliverable-level tabs visible to this user.
 * Mirrors what a backend would include in a "GET /api/deliverables/:id/config" response.
 */
export function getVisibleProjectTabs(user: User | null): ProjectTab[] {
  if (!user || isPlatformOnly(user) || user.role === 'Client') return [];

  const level = getRoleLevel(user.role);
  const tabs: ProjectTab[] = [];

  // Workspace — everyone with project access
  tabs.push('workspace');

  // Versions — everyone except viewers
  if (level >= ROLE_LEVEL['Editor']) tabs.push('versions');

  // Assets — team members and above
  if (level >= ROLE_LEVEL['Editor']) tabs.push('assets');

  // Messages — team members and above (viewers can't message)
  if (level >= ROLE_LEVEL['Editor']) tabs.push('messages');

  // Dashboard — everyone with project access
  tabs.push('dashboard');

  // Schedule — team members and above (viewers read-only still excluded)
  if (level >= ROLE_LEVEL['Editor']) tabs.push('schedule');

  // Shots — team members and above (Phase 1.5)
  if (level >= ROLE_LEVEL['Editor']) tabs.push('shots');

  // Delivery — Producers and above (Phase 8)
  if (isOrgAdmin(user)) tabs.push('delivery');

  return tabs;
}

/**
 * Returns true if the user can write/mutate within a tab, false if read-only.
 */
export function canMutateInTab(user: User | null, tab: ProjectTab): boolean {
  if (!user) return false;

  const level = getRoleLevel(user.role);

  switch (tab) {
    case 'workspace':
      // Viewers are read-only on workspace
      return level >= ROLE_LEVEL['Editor'];
    case 'versions':
      return level >= ROLE_LEVEL['Editor'];
    case 'assets':
      return level >= ROLE_LEVEL['Editor'];
    case 'messages':
      return level >= ROLE_LEVEL['Editor'];
    case 'dashboard':
      // Dashboard is mostly read; editing comes via schedule/approvals
      return isOrgAdmin(user);
    case 'schedule':
      // Team members can view; only admin/producer can manage
      return isOrgAdmin(user);
    case 'shots':
      // Editors and above can manage shots
      return level >= ROLE_LEVEL['Editor'];
    case 'delivery':
      // Producers and above can manage delivery
      return isOrgAdmin(user);
    default:
      return false;
  }
}

// ────────────────────────────────────────────────────────────────────
// 4. Data Filtering — Notifications
// ────────────────────────────────────────────────────────────────────

/**
 * Filter notifications the same way a backend "GET /api/notifications" would:
 *   - Admin/Producer see all org notifications
 *   - Team members see only notifications for their assigned projects
 *   - System-wide notifications are always included
 */
export function filterNotifications(
  user: User | null,
  notifications: AppNotification[],
): AppNotification[] {
  if (!user || isPlatformOnly(user)) return [];

  // Admin/Producer see everything in their org
  if (isOrgAdmin(user)) return notifications;

  const accessibleProjectIds = new Set(getAccessibleProjectIds(user));

  return notifications.filter(n => {
    // System notifications are always visible
    if (n.type === 'system') return true;

    // No project context → show (global notification)
    if (!n.projectId) return true;

    // Scoped to a project the user can access
    return accessibleProjectIds.has(n.projectId);
  });
}

// ────────────────────────────────────────────────────────────────────
// 5. Data Filtering — Approvals
// ───────────────────────────────────────────────────────────────────

/**
 * Filter approvals like "GET /api/approvals":
 *   - Admin/Producer see all org approvals
 *   - Team members see approvals for their assigned projects AND
 *     only for workflows they have access to
 *   - Viewers see approvals for their assigned projects (read-only)
 */
export function filterApprovals(
  user: User | null,
  approvals: StoreApproval[],
): StoreApproval[] {
  if (!user || isPlatformOnly(user)) return [];

  // Admin/Producer see all
  if (isOrgAdmin(user)) return approvals;

  const accessibleProjectIds = new Set(getAccessibleProjectIds(user));
  const accessibleWorkflows = new Set(ROLE_WORKFLOW_ACCESS[user.role] || []);

  return approvals.filter(a => {
    if (!accessibleProjectIds.has(a.projectId)) return false;

    // For viewers, show all project approvals (read-only in UI)
    if (user.role === 'Viewer') return true;

    // Team members: show approvals in their workflows, OR where they are a reviewer
    const workflowMatch = accessibleWorkflows.has(a.workflow as WorkflowType);
    const isReviewer = a.reviewers.some(r => r.name === user.name);
    const isSubmitter = a.submittedBy === user.name;

    return workflowMatch || isReviewer || isSubmitter;
  });
}

// ────────────────────────────────────────────────────────────────────
// 6. Data Filtering — Activity Feed
// ────────────────────────────────────────────────────────────────────

/**
 * Filter activity like "GET /api/activity":
 *   - Admin/Producer see all org activity
 *   - Team members see activity for their assigned projects
 *   - Viewers see activity for their assigned projects
 */
export function filterActivity(
  user: User | null,
  activity: ActivityEntry[],
): ActivityEntry[] {
  if (!user || isPlatformOnly(user)) return [];

  if (isOrgAdmin(user)) return activity;

  const accessibleProjectIds = new Set(getAccessibleProjectIds(user));

  return activity.filter(a => {
    // No project context → global activity, show to all
    if (!a.projectId) return true;

    return accessibleProjectIds.has(a.projectId);
  });
}

// ────────────────────────────────────────────────────────────────────
// 7. Data Filtering — Messages / Chats
// ────────────────────────────────────────────────────────────────────

/**
 * Filter chats like "GET /api/chats":
 *   - User must be an explicit member of the chat, OR
 *   - Admin/Producer can see all project chats in their org
 */
export function filterChats(
  user: User | null,
  chats: Chat[],
): Chat[] {
  if (!user || isPlatformOnly(user)) return [];

  return chats.filter(chat => {
    // Direct membership check — always authoritative
    const isMember = chat.members.some(m => m.userId === user.id);
    if (isMember) return true;

    // Admin/Producer can see project chats even if not explicitly a member
    if (isOrgAdmin(user) && chat.projectId) {
      return canAccessProject(user, chat.projectId);
    }

    return false;
  });
}

/**
 * Filter messages for a specific chat like "GET /api/chats/:chatId/messages".
 * Assumes the caller has already verified chat access.
 */
export function filterMessagesForChat(
  user: User | null,
  messages: Message[],
  chatId: string,
): Message[] {
  if (!user) return [];

  return messages
    .filter(m => m.chatId === chatId && !m.deletedAt)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}

// ───────────────────────────────────────────────────────────────────
// 8. Data Filtering — Comments (workflow-scoped)
// ────────────────────────────────────────────────────────────────────

/**
 * Filter comments by user's workflow access.
 * Admin/Producer see all; team members see their workflow + QC + Delivery.
 */
export function filterCommentsByWorkflow<T extends { workflowType?: string; workflow?: string }>(
  user: User | null,
  comments: T[],
): T[] {
  if (!user || isPlatformOnly(user)) return [];

  if (isOrgAdmin(user)) return comments;

  const accessibleWorkflows = new Set(ROLE_WORKFLOW_ACCESS[user.role] || []);

  // If user has no workflow restrictions (shouldn't happen, but safe default)
  if (accessibleWorkflows.size === 0) return comments;

  return comments.filter(c => {
    const wf = c.workflowType || c.workflow;
    if (!wf) return true; // No workflow → visible to all
    return accessibleWorkflows.has(wf as WorkflowType);
  });
}

// ────────────────────────────────────────────────────────────────────
// 9. UI Action Permissions (mutation guards)
// ────────────────────────────────────────────────────────────────────

export interface ActionPermissions {
  // Approval actions
  canApprove: boolean;
  canReject: boolean;
  canRequestChanges: boolean;

  // Comment/message actions
  canComment: boolean;
  canResolveComments: boolean;
  canDeleteComments: boolean;

  // Version actions
  canCreateVersion: boolean;
  canDeleteVersion: boolean;
  canChangeVersionStatus: boolean;

  // Asset actions
  canUploadAssets: boolean;
  canDeleteAssets: boolean;
  canLinkAssets: boolean;

  // Schedule actions
  canCreateTasks: boolean;
  canEditTasks: boolean;
  canDeleteTasks: boolean;
  canAssignTasks: boolean;

  // Team actions
  canInviteMembers: boolean;
  canRemoveMembers: boolean;
  canChangeRoles: boolean;

  // Project actions
  canCreateProject: boolean;
  canEditProject: boolean;
  canArchiveProject: boolean;
  canDeleteProject: boolean;

  // Deliverable actions
  canCreateDeliverable: boolean;
  canEditDeliverable: boolean;
  canDeleteDeliverable: boolean;
}

/**
 * Returns the full set of action permissions for a user.
 * Mirrors what a backend would return in "GET /api/auth/permissions".
 */
export function getActionPermissions(user: User | null): ActionPermissions {
  const none: ActionPermissions = {
    canApprove: false,
    canReject: false,
    canRequestChanges: false,
    canComment: false,
    canResolveComments: false,
    canDeleteComments: false,
    canCreateVersion: false,
    canDeleteVersion: false,
    canChangeVersionStatus: false,
    canUploadAssets: false,
    canDeleteAssets: false,
    canLinkAssets: false,
    canCreateTasks: false,
    canEditTasks: false,
    canDeleteTasks: false,
    canAssignTasks: false,
    canInviteMembers: false,
    canRemoveMembers: false,
    canChangeRoles: false,
    canCreateProject: false,
    canEditProject: false,
    canArchiveProject: false,
    canDeleteProject: false,
    canCreateDeliverable: false,
    canEditDeliverable: false,
    canDeleteDeliverable: false,
  };

  if (!user || isPlatformOnly(user)) return none;

  const admin = isOrgAdmin(user);
  const team = isTeamMember(user);
  const viewer = user.role === 'Viewer';
  const client = user.role === 'Client';

  return {
    // Approvals
    canApprove: admin,
    canReject: admin,
    canRequestChanges: admin,

    // Comments
    canComment: admin || team || client, // Phase 4: Client can comment (public only)
    canResolveComments: admin || team,
    canDeleteComments: admin,

    // Versions
    canCreateVersion: admin || team,
    canDeleteVersion: admin,
    canChangeVersionStatus: admin,

    // Assets
    canUploadAssets: admin || team,
    canDeleteAssets: admin,
    canLinkAssets: admin || team,

    // Schedule
    canCreateTasks: admin,
    canEditTasks: admin,
    canDeleteTasks: admin,
    canAssignTasks: admin,

    // Team
    canInviteMembers: admin,
    canRemoveMembers: admin,
    canChangeRoles: user.role === 'Admin',

    // Projects
    canCreateProject: admin,
    canEditProject: admin,
    canArchiveProject: admin,
    canDeleteProject: user.role === 'Admin',

    // Deliverables
    canCreateDeliverable: admin,
    canEditDeliverable: admin,
    canDeleteDeliverable: admin,
  };
}

// ────────────────────────────────────────────────────────────────────
// 10. Convenience hook-ready aggregate
// ────────────────────────────────────────────────────────────────────

export interface PermissionsContext {
  roleLevel: number;
  isOrgAdmin: boolean;
  isTeamMember: boolean;
  isPlatformOnly: boolean;
  isReadOnly: boolean;
  visibleProjectTabs: ProjectTab[];
  actions: ActionPermissions;
  accessibleProjectIds: string[];
}

/**
 * Build a complete permissions context for the current user.
 * Components can destructure what they need.
 */
export function buildPermissionsContext(user: User | null): PermissionsContext {
  return {
    roleLevel: getRoleLevel(user?.role ?? ''),
    isOrgAdmin: isOrgAdmin(user),
    isTeamMember: isTeamMember(user),
    isPlatformOnly: isPlatformOnly(user),
    isReadOnly: user?.role === 'Viewer',
    visibleProjectTabs: getVisibleProjectTabs(user),
    actions: getActionPermissions(user),
    accessibleProjectIds: getAccessibleProjectIds(user),
  };
}

// ────────────────────────────────────────────────────────────────────
// 11. Phase 0: Comment Visibility Filtering
// ────────────────────────────────────────────────────────────────────

/**
 * Filter comments by visibility level.
 *   - 'public' comments are visible to everyone with project access
 *   - 'internal' comments are visible to org admins and team members only
 *   - 'department' comments are visible only to users in that department/workflow
 *
 * This filters UnifiedComment or any type with a visibility + department field.
 */
export function filterCommentsByVisibility<T extends { visibility?: CommentVisibility; department?: string; workflowType?: string }>(
  user: User | null,
  comments: T[],
): T[] {
  if (!user || isPlatformOnly(user)) return [];

  // Admin/Producer see all visibility levels
  if (isOrgAdmin(user)) return comments;

  const accessibleWorkflows = new Set(ROLE_WORKFLOW_ACCESS[user.role] || []);

  return comments.filter(c => {
    const vis = c.visibility || 'public';

    if (vis === 'public') return true;

    if (vis === 'internal') {
      // Internal = visible to all team members (not clients/viewers)
      return isTeamMember(user);
    }

    if (vis === 'department') {
      // Department = visible only if user's workflows include the comment's department
      const dept = c.department || c.workflowType;
      if (!dept) return true; // No department specified → treat as public
      return accessibleWorkflows.has(dept as WorkflowType);
    }

    return true;
  });
}

// ────────────────────────────────────────────────────────────────────
// 12. Phase 0: Version Access Filtering
// ────────────────────────────────────────────────────────────────────

/**
 * Filter versions by user's project access.
 *   - Admin/Producer see all org versions
 *   - Team members see versions for their assigned projects
 *   - Viewers see versions for their assigned projects (read-only)
 */
export function filterVersionsByAccess(
  user: User | null,
  versions: UnifiedVersion[],
): UnifiedVersion[] {
  if (!user || isPlatformOnly(user)) return [];

  if (isOrgAdmin(user)) return versions;

  const accessibleProjectIds = new Set(getAccessibleProjectIds(user));

  return versions.filter(v => accessibleProjectIds.has(v.projectId));
}

// ────────────────────────────────────────────────────────────────────
// 13. Phase 1.6: Shot Filtering
// ────────────────────────────────────────────────────────────────────

/**
 * Filter shots by user's project access, workflow/department, and assignment.
 *   - Admin/Producer see all project shots
 *   - Team members see shots in their department (workflow-mapped) within accessible projects
 *   - Viewers see shots for their assigned projects (read-only)
 *   - Vendors (Viewer role with assignedTo) see only their assigned shots
 *
 * Department-to-workflow mapping:
 *   editorial → editing, vfx → vfx, color → color, sound/music → sound/music, etc.
 */
const DEPT_TO_WORKFLOW_MAP: Record<string, string[]> = {
  editorial: ['editing'],
  vfx: ['vfx'],
  color: ['color'],
  sound: ['sound', 'adr', 'foley'],
  music: ['music'],
  graphics: ['vfx'],
  subtitles: ['subtitles'],
  qc: ['qc'],
  other: [],
};

/** Reverse map: workflowType → departments that map to it */
function getAccessibleDepartments(workflows: Set<string>): Set<string> {
  const depts = new Set<string>();
  for (const [dept, wfs] of Object.entries(DEPT_TO_WORKFLOW_MAP)) {
    if (wfs.some(wf => workflows.has(wf))) {
      depts.add(dept);
    }
  }
  // QC and Delivery workflows can see all departments
  if (workflows.has('qc') || workflows.has('delivery')) {
    Object.keys(DEPT_TO_WORKFLOW_MAP).forEach(d => depts.add(d));
  }
  return depts;
}

export function filterShots<T extends { projectId: string; department: string; assignedTo: string[] }>(
  user: User | null,
  shots: T[],
): T[] {
  if (!user || isPlatformOnly(user)) return [];

  const accessibleProjectIds = new Set(getAccessibleProjectIds(user));

  // Admin/Producer see all shots in accessible projects
  if (isOrgAdmin(user)) {
    return shots.filter(s => accessibleProjectIds.has(s.projectId));
  }

  // Viewer: project-scoped, but if they have an assignedTo match treat as vendor scoping
  if (user.role === 'Viewer') {
    return shots.filter(s => {
      if (!accessibleProjectIds.has(s.projectId)) return false;
      // Vendor scoping: if the shot has assignedTo users, viewer only sees their own
      if (s.assignedTo.length > 0) {
        return s.assignedTo.includes(user.id);
      }
      // Unassigned shots are visible to all viewers with project access
      return true;
    });
  }

  // Team members: filter by project access + department (workflow-mapped)
  const accessibleWorkflows = new Set(ROLE_WORKFLOW_ACCESS[user.role] || []);
  const accessibleDepts = getAccessibleDepartments(accessibleWorkflows);

  return shots.filter(s => {
    if (!accessibleProjectIds.has(s.projectId)) return false;
    return accessibleDepts.has(s.department);
  });
}