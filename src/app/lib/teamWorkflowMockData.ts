// Team and workflow assignment mock data

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatar: string;
  primaryRole: string;
  workflows: WorkflowAssignment[];
  isOnline: boolean;
  lastActive: string;
}

export interface WorkflowAssignment {
  workflowId: string;
  workflowName: string;
  role: string;
  isLead: boolean;
  permissions: WorkflowPermission[];
}

export type WorkflowPermission = 'view' | 'comment' | 'edit' | 'approve' | 'admin';

// Comprehensive team roster
export const projectTeamMembers: TeamMember[] = [
  {
    id: 'tm-1',
    name: 'Emma Davis',
    email: 'emma.davis@studio.com',
    avatar: 'ED',
    primaryRole: 'Senior Editor',
    workflows: [
      {
        workflowId: 'editing',
        workflowName: 'Editing',
        role: 'Lead Editor',
        isLead: true,
        permissions: ['view', 'comment', 'edit', 'approve', 'admin'],
      },
      {
        workflowId: 'qc',
        workflowName: 'QC',
        role: 'Editorial QC',
        isLead: false,
        permissions: ['view', 'comment', 'approve'],
      },
    ],
    isOnline: true,
    lastActive: '2026-01-19T14:30:00Z',
  },
  {
    id: 'tm-2',
    name: 'Sarah Chen',
    email: 'sarah.chen@studio.com',
    avatar: 'SC',
    primaryRole: 'Senior Colorist',
    workflows: [
      {
        workflowId: 'color',
        workflowName: 'Color Grading',
        role: 'Lead Colorist',
        isLead: true,
        permissions: ['view', 'comment', 'edit', 'approve', 'admin'],
      },
      {
        workflowId: 'editing',
        workflowName: 'Editing',
        role: 'Color Consultant',
        isLead: false,
        permissions: ['view', 'comment'],
      },
      {
        workflowId: 'qc',
        workflowName: 'QC',
        role: 'Color QC',
        isLead: false,
        permissions: ['view', 'comment', 'approve'],
      },
      {
        workflowId: 'delivery',
        workflowName: 'Delivery',
        role: 'Color Delivery Lead',
        isLead: true,
        permissions: ['view', 'comment', 'edit', 'approve'],
      },
    ],
    isOnline: true,
    lastActive: '2026-01-19T14:25:00Z',
  },
  {
    id: 'tm-3',
    name: 'Mike Johnson',
    email: 'mike.johnson@studio.com',
    avatar: 'MJ',
    primaryRole: 'VFX Supervisor',
    workflows: [
      {
        workflowId: 'vfx',
        workflowName: 'VFX',
        role: 'VFX Supervisor',
        isLead: true,
        permissions: ['view', 'comment', 'edit', 'approve', 'admin'],
      },
      {
        workflowId: 'editing',
        workflowName: 'Editing',
        role: 'VFX Editor',
        isLead: false,
        permissions: ['view', 'comment', 'edit'],
      },
      {
        workflowId: 'qc',
        workflowName: 'QC',
        role: 'VFX QC',
        isLead: false,
        permissions: ['view', 'comment'],
      },
    ],
    isOnline: true,
    lastActive: '2026-01-19T14:20:00Z',
  },
  {
    id: 'tm-4',
    name: 'Alex Thompson',
    email: 'alex.thompson@studio.com',
    avatar: 'AT',
    primaryRole: 'VFX Artist',
    workflows: [
      {
        workflowId: 'vfx',
        workflowName: 'VFX',
        role: 'Senior VFX Artist',
        isLead: false,
        permissions: ['view', 'comment', 'edit'],
      },
      {
        workflowId: 'color',
        workflowName: 'Color Grading',
        role: 'VFX Liaison',
        isLead: false,
        permissions: ['view', 'comment'],
      },
    ],
    isOnline: false,
    lastActive: '2026-01-19T12:00:00Z',
  },
  {
    id: 'tm-5',
    name: 'David Kim',
    email: 'david.kim@studio.com',
    avatar: 'DK',
    primaryRole: 'Sound Designer',
    workflows: [
      {
        workflowId: 'sound',
        workflowName: 'Sound Design',
        role: 'Lead Sound Designer',
        isLead: true,
        permissions: ['view', 'comment', 'edit', 'approve', 'admin'],
      },
      {
        workflowId: 'foley',
        workflowName: 'Foley',
        role: 'Foley Supervisor',
        isLead: true,
        permissions: ['view', 'comment', 'edit', 'approve'],
      },
      {
        workflowId: 'adr',
        workflowName: 'ADR',
        role: 'ADR Mixer',
        isLead: false,
        permissions: ['view', 'comment', 'edit'],
      },
      {
        workflowId: 'music',
        workflowName: 'Music Scoring',
        role: 'Music Mixer',
        isLead: false,
        permissions: ['view', 'comment'],
      },
    ],
    isOnline: true,
    lastActive: '2026-01-19T14:15:00Z',
  },
  {
    id: 'tm-6',
    name: 'Lisa Martinez',
    email: 'lisa.martinez@studio.com',
    avatar: 'LM',
    primaryRole: 'ADR Supervisor',
    workflows: [
      {
        workflowId: 'adr',
        workflowName: 'ADR',
        role: 'ADR Supervisor',
        isLead: true,
        permissions: ['view', 'comment', 'edit', 'approve', 'admin'],
      },
      {
        workflowId: 'sound',
        workflowName: 'Sound Design',
        role: 'Dialogue Editor',
        isLead: false,
        permissions: ['view', 'comment', 'edit'],
      },
    ],
    isOnline: true,
    lastActive: '2026-01-19T13:45:00Z',
  },
  {
    id: 'tm-7',
    name: 'Chris Anderson',
    email: 'chris.anderson@studio.com',
    avatar: 'CA',
    primaryRole: 'Foley Artist',
    workflows: [
      {
        workflowId: 'foley',
        workflowName: 'Foley',
        role: 'Lead Foley Artist',
        isLead: false,
        permissions: ['view', 'comment', 'edit'],
      },
      {
        workflowId: 'sound',
        workflowName: 'Sound Design',
        role: 'SFX Editor',
        isLead: false,
        permissions: ['view', 'comment'],
      },
    ],
    isOnline: false,
    lastActive: '2026-01-19T11:30:00Z',
  },
  {
    id: 'tm-8',
    name: 'Jennifer Lee',
    email: 'jennifer.lee@studio.com',
    avatar: 'JL',
    primaryRole: 'Composer',
    workflows: [
      {
        workflowId: 'music',
        workflowName: 'Music Scoring',
        role: 'Composer',
        isLead: true,
        permissions: ['view', 'comment', 'edit', 'approve', 'admin'],
      },
      {
        workflowId: 'sound',
        workflowName: 'Sound Design',
        role: 'Music Editor',
        isLead: false,
        permissions: ['view', 'comment'],
      },
    ],
    isOnline: true,
    lastActive: '2026-01-19T14:00:00Z',
  },
  {
    id: 'tm-9',
    name: 'Maria Garcia',
    email: 'maria.garcia@studio.com',
    avatar: 'MG',
    primaryRole: 'Subtitle Specialist',
    workflows: [
      {
        workflowId: 'subtitles',
        workflowName: 'Subtitles',
        role: 'Lead Subtitle Editor',
        isLead: true,
        permissions: ['view', 'comment', 'edit', 'approve', 'admin'],
      },
      {
        workflowId: 'qc',
        workflowName: 'QC',
        role: 'Subtitle QC',
        isLead: false,
        permissions: ['view', 'comment', 'approve'],
      },
      {
        workflowId: 'delivery',
        workflowName: 'Delivery',
        role: 'Localization Lead',
        isLead: false,
        permissions: ['view', 'comment'],
      },
    ],
    isOnline: true,
    lastActive: '2026-01-19T14:10:00Z',
  },
  {
    id: 'tm-10',
    name: 'Robert Chen',
    email: 'robert.chen@studio.com',
    avatar: 'RC',
    primaryRole: 'QC Supervisor',
    workflows: [
      {
        workflowId: 'qc',
        workflowName: 'QC',
        role: 'QC Supervisor',
        isLead: true,
        permissions: ['view', 'comment', 'edit', 'approve', 'admin'],
      },
      {
        workflowId: 'delivery',
        workflowName: 'Delivery',
        role: 'QC Validator',
        isLead: false,
        permissions: ['view', 'comment', 'approve'],
      },
      {
        workflowId: 'editing',
        workflowName: 'Editing',
        role: 'Technical QC',
        isLead: false,
        permissions: ['view', 'comment'],
      },
    ],
    isOnline: false,
    lastActive: '2026-01-19T10:00:00Z',
  },
  {
    id: 'tm-11',
    name: 'James Wilson',
    email: 'james.wilson@studio.com',
    avatar: 'JW',
    primaryRole: 'Assistant Editor',
    workflows: [
      {
        workflowId: 'editing',
        workflowName: 'Editing',
        role: 'Assistant Editor',
        isLead: false,
        permissions: ['view', 'comment', 'edit'],
      },
      {
        workflowId: 'delivery',
        workflowName: 'Delivery',
        role: 'Export Coordinator',
        isLead: false,
        permissions: ['view', 'comment'],
      },
    ],
    isOnline: true,
    lastActive: '2026-01-19T14:35:00Z',
  },
  {
    id: 'tm-12',
    name: 'Director',
    email: 'director@studio.com',
    avatar: 'DR',
    primaryRole: 'Director',
    workflows: [
      {
        workflowId: 'editing',
        workflowName: 'Editing',
        role: 'Creative Director',
        isLead: false,
        permissions: ['view', 'comment', 'approve'],
      },
      {
        workflowId: 'color',
        workflowName: 'Color Grading',
        role: 'Creative Approver',
        isLead: false,
        permissions: ['view', 'comment', 'approve'],
      },
      {
        workflowId: 'vfx',
        workflowName: 'VFX',
        role: 'Creative Approver',
        isLead: false,
        permissions: ['view', 'comment', 'approve'],
      },
      {
        workflowId: 'sound',
        workflowName: 'Sound Design',
        role: 'Creative Approver',
        isLead: false,
        permissions: ['view', 'comment', 'approve'],
      },
      {
        workflowId: 'music',
        workflowName: 'Music Scoring',
        role: 'Creative Approver',
        isLead: false,
        permissions: ['view', 'comment', 'approve'],
      },
    ],
    isOnline: false,
    lastActive: '2026-01-18T18:00:00Z',
  },
];

// Helper function to get team members for a specific workflow
export function getWorkflowTeam(workflowId: string): TeamMember[] {
  return projectTeamMembers.filter(member =>
    member.workflows.some(w => w.workflowId === workflowId)
  );
}

// Helper function to get a team member's role in a workflow
export function getMemberRoleInWorkflow(memberId: string, workflowId: string): WorkflowAssignment | undefined {
  const member = projectTeamMembers.find(m => m.id === memberId);
  return member?.workflows.find(w => w.workflowId === workflowId);
}

// Helper function to get workflow lead
export function getWorkflowLead(workflowId: string): TeamMember | undefined {
  return projectTeamMembers.find(member =>
    member.workflows.some(w => w.workflowId === workflowId && w.isLead)
  );
}

// Helper function to get all workflows a member is part of
export function getMemberWorkflows(memberId: string): WorkflowAssignment[] {
  const member = projectTeamMembers.find(m => m.id === memberId);
  return member?.workflows || [];
}

// Helper function to check if member has permission
export function hasPermission(
  memberId: string,
  workflowId: string,
  permission: WorkflowPermission
): boolean {
  const member = projectTeamMembers.find(m => m.id === memberId);
  const workflow = member?.workflows.find(w => w.workflowId === workflowId);
  return workflow?.permissions.includes(permission) || false;
}

// Helper function to get online team members
export function getOnlineMembers(): TeamMember[] {
  return projectTeamMembers.filter(m => m.isOnline);
}

// Helper function to format last active time
export function getLastActiveText(lastActive: string): string {
  const now = new Date();
  const past = new Date(lastActive);
  const diffMs = now.getTime() - past.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  
  if (diffMins < 1) return 'Active now';
  if (diffMins < 60) return `Active ${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `Active ${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `Active ${diffDays}d ago`;
}

// Permission badge colors
export function getPermissionBadgeColor(permission: WorkflowPermission): string {
  switch (permission) {
    case 'admin':
      return 'bg-red-500/10 text-red-600 border-red-500/20';
    case 'approve':
      return 'bg-green-500/10 text-green-600 border-green-500/20';
    case 'edit':
      return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
    case 'comment':
      return 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20';
    case 'view':
      return 'bg-gray-500/10 text-gray-600 border-gray-500/20';
    default:
      return 'bg-gray-500/10 text-gray-600 border-gray-500/20';
  }
}
