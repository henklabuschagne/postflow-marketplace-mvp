import { User } from './mockData';

/**
 * PostFlow Role-Based Access Control (RBAC) System
 * 
 * ROLE HIERARCHY:
 * 
 * SuperAdmin (Platform Level ONLY):
 * - Platform-only role — NO access to projects, deliverables, workflows, or application data
 * - Can manage MULTIPLE organizations
 * - Can switch between organizations
 * - Can view all users across all organizations
 * - Can access platform-wide settings, system features, pricing, and platform analytics
 * - Has access to system logs
 * - Cannot access team management, approvals, schedules, or any org-level features
 * 
 * Admin (Organization Level):
 * - Can manage ONLY THEIR OWN organization
 * - CANNOT switch organizations or view other organizations
 * - Can only view and manage users within their organization
 * - Has access to organization-level admin features (API tokens, webhooks, security, etc.)
 * - Cannot access platform-wide settings
 * 
 * Other roles (Producer, Team Members, Clients):
 * - Scoped to their own organization only
 * - Different workflow and feature access based on role
 */

/**
 * Workflow types in PostFlow
 */
export const WORKFLOWS = {
  // Content workflows
  EDITING: 'editing',
  COLOR: 'color',
  VFX: 'vfx',
  SUBTITLES: 'subtitles',
  ADR: 'adr',
  FOLEY: 'foley',
  SOUND_DESIGN: 'sound-design',
  MUSIC: 'music',
  
  // Universal workflows (accessible to all)
  QC: 'qc',
  DELIVERY: 'delivery',
} as const;

export type WorkflowType = typeof WORKFLOWS[keyof typeof WORKFLOWS];

/**
 * Role-to-workflow mapping
 * Defines which workflows each role can access
 */
export const ROLE_WORKFLOW_ACCESS: Record<string, WorkflowType[]> = {
  // SuperAdmin is platform-only — no workflow access
  'SuperAdmin': [],
  // Admin and Producer have access to ALL workflows
  'Admin': Object.values(WORKFLOWS),
  'Producer': Object.values(WORKFLOWS),
  
  // Specialized team roles with specific workflow access + QC + Delivery
  'Editor': [WORKFLOWS.EDITING, WORKFLOWS.QC, WORKFLOWS.DELIVERY],
  'Colorist': [WORKFLOWS.COLOR, WORKFLOWS.QC, WORKFLOWS.DELIVERY],
  'VFX Artist': [WORKFLOWS.VFX, WORKFLOWS.QC, WORKFLOWS.DELIVERY],
  'Sound Designer': [WORKFLOWS.ADR, WORKFLOWS.FOLEY, WORKFLOWS.SOUND_DESIGN, WORKFLOWS.QC, WORKFLOWS.DELIVERY],
  'Music Composer': [WORKFLOWS.MUSIC, WORKFLOWS.QC, WORKFLOWS.DELIVERY],
  
  // Client and Viewer have no direct workflow access (they use review portal)
  'Client': [],
  'Viewer': [],
};

/**
 * Check if a user has access to a specific workflow
 */
export function canAccessWorkflow(user: User | null, workflow: WorkflowType): boolean {
  if (!user) return false;
  
  // SuperAdmin is platform-only — no workflow access
  if (user.role === 'SuperAdmin') return false;
  
  // Admin, Producer have access to everything
  if (['Admin', 'Producer'].includes(user.role)) {
    return true;
  }
  
  // Check role-based access
  const allowedWorkflows = ROLE_WORKFLOW_ACCESS[user.role] || [];
  return allowedWorkflows.includes(workflow);
}

/**
 * Get all workflows a user can access
 */
export function getUserAccessibleWorkflows(user: User | null): WorkflowType[] {
  if (!user) return [];
  
  return ROLE_WORKFLOW_ACCESS[user.role] || [];
}

/**
 * Check if user can access all workflows (admin/producer roles)
 */
export function canAccessAllWorkflows(user: User | null): boolean {
  if (!user) return false;
  return ['Admin', 'Producer'].includes(user.role);
}

/**
 * Check if user can see a specific project
 * Team members can only see projects they're assigned to
 * Admins and Producers can see all projects
 * SuperAdmin is platform-only and does not access projects
 */
export function canAccessProject(user: User | null, project: any): boolean {
  if (!user) return false;
  
  // SuperAdmin is platform-only — no project access
  if (user.role === 'SuperAdmin') return false;
  
  // Admin, Producer can see all projects in their org
  if (['Admin', 'Producer'].includes(user.role)) {
    return project.organizationId === user.organizationId;
  }
  
  // Team members can only see projects they're assigned to
  // Check if user is in the project's team members list
  if (project.teamMembers && Array.isArray(project.teamMembers)) {
    return project.teamMembers.some((member: any) => member.userId === user.id);
  }
  
  // If no team members defined, allow access (fallback for legacy data)
  // In production, this should be more restrictive
  return false;
}

/**
 * Filter projects based on user access
 */
export function filterAccessibleProjects(user: User | null, projects: any[]): any[] {
  if (!user) return [];
  
  return projects.filter(project => canAccessProject(user, project));
}

/**
 * Check if user can manage teams (create/edit/delete team members)
 */
export function canManageTeams(user: User | null): boolean {
  if (!user) return false;
  return ['Admin', 'Producer'].includes(user.role);
}

/**
 * Check if user can manage projects (create/edit/delete)
 */
export function canManageProjects(user: User | null): boolean {
  if (!user) return false;
  return ['Admin', 'Producer'].includes(user.role);
}

/**
 * Check if user can approve/reject work
 */
export function canApproveWork(user: User | null): boolean {
  if (!user) return false;
  return ['Admin', 'Producer', 'Client'].includes(user.role);
}

/**
 * Get workflow display name
 */
export function getWorkflowDisplayName(workflow: string): string {
  const names: Record<string, string> = {
    [WORKFLOWS.EDITING]: 'Editing',
    [WORKFLOWS.COLOR]: 'Color Grading',
    [WORKFLOWS.VFX]: 'VFX',
    [WORKFLOWS.SUBTITLES]: 'Subtitles',
    [WORKFLOWS.ADR]: 'ADR',
    [WORKFLOWS.FOLEY]: 'Foley',
    [WORKFLOWS.SOUND_DESIGN]: 'Sound Design',
    [WORKFLOWS.MUSIC]: 'Music',
    [WORKFLOWS.QC]: 'QC',
    [WORKFLOWS.DELIVERY]: 'Delivery',
  };
  return names[workflow] || workflow;
}

/**
 * Get workflow category for grouping
 */
export function getWorkflowCategory(workflow: WorkflowType): 'picture' | 'sound' | 'universal' {
  const pictureWorkflows: WorkflowType[] = [WORKFLOWS.EDITING, WORKFLOWS.COLOR, WORKFLOWS.VFX, WORKFLOWS.SUBTITLES];
  const soundWorkflows: WorkflowType[] = [WORKFLOWS.ADR, WORKFLOWS.FOLEY, WORKFLOWS.SOUND_DESIGN, WORKFLOWS.MUSIC];
  
  if (pictureWorkflows.includes(workflow)) return 'picture';
  if (soundWorkflows.includes(workflow)) return 'sound';
  return 'universal';
}

/**
 * UI/Feature access permissions based on role
 */
export interface UIPermissions {
  // Dashboard & Navigation
  canAccessDashboard: boolean;
  canAccessNotifications: boolean;
  canAccessActivity: boolean;
  canAccessSearch: boolean;
  canAccessTimeline: boolean;
  
  // Storage
  canViewStorage: boolean;
  canConnectStorage: boolean;
  canManageStorage: boolean;
  
  // Team Management
  canAccessTeamManagement: boolean;
  canViewTeam: boolean;
  canInviteMembers: boolean;
  canEditMembers: boolean;
  canRemoveMembers: boolean;
  canManageRoles: boolean;
  
  // Settings
  canAccessSettings: boolean;
  canViewOrganization: boolean;
  canEditOrganization: boolean;
  canManageBilling: boolean;
  canViewAnalytics: boolean;
  
  // Admin Features
  canViewAuditLogs: boolean;
  canManageAPITokens: boolean;
  canManageWebhooks: boolean;
  canViewSystemLogs: boolean;
  canManageIntegrations: boolean;
  canAccessSecuritySettings: boolean;
  canManageWorkflowTemplates: boolean;
  canAccessWorkflowTemplates: boolean;
  canManageTeamColors: boolean;
  canManageOrganization: boolean;
  canAccessPlatformSettings: boolean;
  canManageSystemFeatures: boolean;
  canManageAllUsers: boolean;
  canManageAllOrganizations: boolean;
  
  // Approvals
  canViewApprovals: boolean;
  canApproveContent: boolean;
  canRequestChanges: boolean;
  
  // Schedule Management
  canViewSchedule: boolean;
  canManageSchedule: boolean;
  canCreateTasks: boolean;
  canEditTasks: boolean;
  canDeleteTasks: boolean;
  canAssignTasks: boolean;
  canManageMilestones: boolean;
  canManageDependencies: boolean;
}

/**
 * Get UI permissions for a user role
 */
export function getUIPermissions(user: User | null): UIPermissions {
  if (!user) {
    return {
      canAccessDashboard: false,
      canAccessNotifications: false,
      canAccessActivity: false,
      canAccessSearch: false,
      canAccessTimeline: false,
      canViewStorage: false,
      canConnectStorage: false,
      canManageStorage: false,
      canAccessTeamManagement: false,
      canViewTeam: false,
      canInviteMembers: false,
      canEditMembers: false,
      canRemoveMembers: false,
      canManageRoles: false,
      canAccessSettings: false,
      canViewOrganization: false,
      canEditOrganization: false,
      canManageBilling: false,
      canViewAnalytics: false,
      canViewAuditLogs: false,
      canManageAPITokens: false,
      canManageWebhooks: false,
      canViewSystemLogs: false,
      canManageIntegrations: false,
      canAccessSecuritySettings: false,
      canManageWorkflowTemplates: false,
      canAccessWorkflowTemplates: false,
      canManageTeamColors: false,
      canManageOrganization: false,
      canAccessPlatformSettings: false,
      canManageSystemFeatures: false,
      canManageAllUsers: false,
      canManageAllOrganizations: false,
      canViewApprovals: false,
      canApproveContent: false,
      canRequestChanges: false,
      canViewSchedule: false,
      canManageSchedule: false,
      canCreateTasks: false,
      canEditTasks: false,
      canDeleteTasks: false,
      canAssignTasks: false,
      canManageMilestones: false,
      canManageDependencies: false,
    };
  }

  const { role } = user;
  const isSuperAdmin = role === 'SuperAdmin';
  const isOrgAdmin = role === 'Admin';
  const isAdmin = isSuperAdmin || isOrgAdmin;
  const isProducer = role === 'Producer';
  const isTeamMember = ['Editor', 'Colorist', 'VFX Artist', 'Sound Designer', 'Music Composer'].includes(role);
  const isClient = role === 'Client';
  const isViewer = role === 'Viewer';

  // SuperAdmin is platform-only — no application-level access
  return {
    // Dashboard & Navigation - SuperAdmin has no app-level access
    canAccessDashboard: !isClient && !isSuperAdmin,
    canAccessNotifications: !isClient && !isViewer && !isSuperAdmin,
    canAccessActivity: !isClient && !isSuperAdmin,
    canAccessSearch: !isClient && !isSuperAdmin,
    canAccessTimeline: !isClient && !isSuperAdmin,
    
    // Storage - Team members and above can view, org admins/producers can manage
    canViewStorage: isOrgAdmin || isProducer || isTeamMember,
    canConnectStorage: isOrgAdmin || isProducer,
    canManageStorage: isOrgAdmin || isProducer,
    
    // Team Management - org-level only
    canAccessTeamManagement: isOrgAdmin || isProducer,
    canViewTeam: !isClient && !isSuperAdmin,
    canInviteMembers: isOrgAdmin || isProducer,
    canEditMembers: isOrgAdmin || isProducer,
    canRemoveMembers: isOrgAdmin || isProducer,
    canManageRoles: isOrgAdmin,
    
    // Settings - org-level only
    canAccessSettings: isOrgAdmin || isProducer,
    canViewOrganization: isSuperAdmin, // SuperAdmin can view all organizations
    canEditOrganization: isOrgAdmin,
    canManageBilling: isOrgAdmin,
    canViewAnalytics: isOrgAdmin || isProducer,
    
    // Admin Features - org-level admin
    canViewAuditLogs: isSuperAdmin,
    canManageAPITokens: isOrgAdmin,
    canManageWebhooks: isOrgAdmin,
    canViewSystemLogs: isSuperAdmin,
    canManageIntegrations: isOrgAdmin,
    canAccessSecuritySettings: isOrgAdmin,
    canManageWorkflowTemplates: isOrgAdmin || isProducer,
    canAccessWorkflowTemplates: isOrgAdmin || isProducer,
    canManageTeamColors: isOrgAdmin || isProducer,
    canManageOrganization: isOrgAdmin || isProducer,
    canAccessPlatformSettings: isSuperAdmin,
    canManageSystemFeatures: isSuperAdmin,
    canManageAllUsers: isSuperAdmin,
    canManageAllOrganizations: isSuperAdmin,
    
    // Approvals - org-level only
    canViewApprovals: isOrgAdmin || isProducer || isClient || isTeamMember || isViewer,
    canApproveContent: isOrgAdmin || isProducer || isClient,
    canRequestChanges: isOrgAdmin || isProducer || isClient,
    
    // Schedule Management - org-level only
    canViewSchedule: isOrgAdmin || isProducer || isTeamMember,
    canManageSchedule: isOrgAdmin || isProducer,
    canCreateTasks: isOrgAdmin || isProducer,
    canEditTasks: isOrgAdmin || isProducer,
    canDeleteTasks: isOrgAdmin || isProducer,
    canAssignTasks: isOrgAdmin || isProducer,
    canManageMilestones: isOrgAdmin || isProducer,
    canManageDependencies: isOrgAdmin || isProducer,
  };
}