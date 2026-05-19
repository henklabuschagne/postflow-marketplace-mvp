export interface TeamMember {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: 'Admin' | 'Producer' | 'Editor' | 'Colorist' | 'VFX Artist' | 'Sound Designer' | 'Music Composer' | 'Client' | 'Viewer';
  workflows: string[];
  status: 'active' | 'pending' | 'inactive';
  joinedDate: string;
  lastActive: string;
  projectsAssigned: number;
}

export interface PendingInvitation {
  id: string;
  email: string;
  role: string;
  workflows: string[];
  invitedBy: string;
  invitedDate: string;
  expiresDate: string;
}

export const mockTeamMembers: TeamMember[] = [
  {
    id: 'user-1',
    name: 'Sarah Chen',
    email: 'sarah.chen@postflow.com',
    avatar: 'SC',
    role: 'Admin',
    workflows: ['Editing', 'Color', 'VFX', 'Sound', 'Music', 'QC', 'Delivery'],
    status: 'active',
    joinedDate: '2025-01-15',
    lastActive: '2026-01-19T14:45:00',
    projectsAssigned: 12,
  },
  {
    id: 'user-2',
    name: 'Mike Johnson',
    email: 'mike.johnson@postflow.com',
    avatar: 'MJ',
    role: 'Producer',
    workflows: ['Editing', 'QC', 'Delivery'],
    status: 'active',
    joinedDate: '2025-01-15',
    lastActive: '2026-01-19T13:20:00',
    projectsAssigned: 8,
  },
  {
    id: 'user-3',
    name: 'David Kim',
    email: 'david.kim@postflow.com',
    avatar: 'DK',
    role: 'Editor',
    workflows: ['Editing'],
    status: 'active',
    joinedDate: '2025-02-01',
    lastActive: '2026-01-19T12:30:00',
    projectsAssigned: 5,
  },
  {
    id: 'user-4',
    name: 'Emma Davis',
    email: 'emma.davis@postflow.com',
    avatar: 'ED',
    role: 'Colorist',
    workflows: ['Color'],
    status: 'active',
    joinedDate: '2025-02-10',
    lastActive: '2026-01-19T11:15:00',
    projectsAssigned: 7,
  },
  {
    id: 'user-5',
    name: 'James Wilson',
    email: 'james.wilson@postflow.com',
    avatar: 'JW',
    role: 'VFX Artist',
    workflows: ['VFX'],
    status: 'active',
    joinedDate: '2025-02-15',
    lastActive: '2026-01-19T10:00:00',
    projectsAssigned: 4,
  },
  {
    id: 'user-6',
    name: 'Lisa Martinez',
    email: 'lisa.martinez@postflow.com',
    avatar: 'LM',
    role: 'Sound Designer',
    workflows: ['Sound', 'ADR', 'Foley'],
    status: 'active',
    joinedDate: '2025-03-01',
    lastActive: '2026-01-19T09:30:00',
    projectsAssigned: 6,
  },
  {
    id: 'user-7',
    name: 'Robert Taylor',
    email: 'robert.taylor@postflow.com',
    avatar: 'RT',
    role: 'Music Composer',
    workflows: ['Music'],
    status: 'active',
    joinedDate: '2025-03-10',
    lastActive: '2026-01-18T16:00:00',
    projectsAssigned: 3,
  },
  {
    id: 'user-8',
    name: 'Client Studio',
    email: 'studio@clientexample.com',
    avatar: 'CS',
    role: 'Client',
    workflows: [],
    status: 'active',
    joinedDate: '2025-04-01',
    lastActive: '2026-01-19T08:00:00',
    projectsAssigned: 2,
  },
  {
    id: 'user-9',
    name: 'Alex Thompson',
    email: 'alex.thompson@postflow.com',
    avatar: 'AT',
    role: 'Editor',
    workflows: ['Editing', 'Subtitles'],
    status: 'inactive',
    joinedDate: '2025-02-20',
    lastActive: '2025-12-15T10:00:00',
    projectsAssigned: 0,
  },
];

export const mockPendingInvitations: PendingInvitation[] = [
  {
    id: 'invite-1',
    email: 'john.doe@postflow.com',
    role: 'Editor',
    workflows: ['Editing'],
    invitedBy: 'Sarah Chen',
    invitedDate: '2026-01-18T10:00:00',
    expiresDate: '2026-01-25T10:00:00',
  },
  {
    id: 'invite-2',
    email: 'jane.smith@clientstudio.com',
    role: 'Client',
    workflows: [],
    invitedBy: 'Mike Johnson',
    invitedDate: '2026-01-17T14:30:00',
    expiresDate: '2026-01-24T14:30:00',
  },
];

export const roleOptions = [
  {
    value: 'Admin',
    label: 'Admin',
    description: 'Full access to all features and settings',
    color: 'text-red-600',
  },
  {
    value: 'Producer',
    label: 'Producer',
    description: 'Manage projects, workflows, and team assignments',
    color: 'text-purple-600',
  },
  {
    value: 'Editor',
    label: 'Editor',
    description: 'Edit and manage editing workflow',
    color: 'text-blue-600',
  },
  {
    value: 'Colorist',
    label: 'Colorist',
    description: 'Manage color grading workflow',
    color: 'text-pink-600',
  },
  {
    value: 'VFX Artist',
    label: 'VFX Artist',
    description: 'Manage VFX workflow',
    color: 'text-green-600',
  },
  {
    value: 'Sound Designer',
    label: 'Sound Designer',
    description: 'Manage sound design, ADR, and foley workflows',
    color: 'text-orange-600',
  },
  {
    value: 'Music Composer',
    label: 'Music Composer',
    description: 'Manage music composition workflow',
    color: 'text-indigo-600',
  },
  {
    value: 'Client',
    label: 'Client',
    description: 'Review and approve content (read-only)',
    color: 'text-yellow-600',
  },
  {
    value: 'Viewer',
    label: 'Viewer',
    description: 'View-only access to projects',
    color: 'text-gray-600',
  },
];

export const workflowOptions = [
  'Editing',
  'Color',
  'VFX',
  'Sound',
  'Subtitles',
  'ADR',
  'Foley',
  'Music',
  'QC',
  'Delivery',
];

export function formatLastActive(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
