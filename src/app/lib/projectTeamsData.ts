/**
 * Project Teams — Source of truth for auto-generated team channels.
 * 
 * When a deliverable exists in a project, every team defined here 
 * automatically gets a channel for that deliverable. No manual creation.
 */
import { ProjectTeam, Chat, ChatMember, LinkedDeliverableChat } from '../types/messaging.types';
import { mockUsers } from './mockData';
import { mockDeliverables } from './projectHierarchyMockData';

// ─── Project Teams ───────────────────────────────────────────────────────────

export const projectTeams: ProjectTeam[] = [
  // Dark Waters teams
  {
    id: 'team-editorial-p1',
    projectId: 'project-1',
    name: 'Editorial',
    workflowType: 'editing',
    color: 'bg-blue-500',
    memberIds: ['user-1', 'user-5', 'user-14'],
    leadId: 'user-5',
    createdAt: '2024-01-15T10:00:00Z',
  },
  {
    id: 'team-vfx-p1',
    projectId: 'project-1',
    name: 'VFX',
    workflowType: 'vfx',
    color: 'bg-pink-500',
    memberIds: ['user-1', 'user-6', 'user-7'],
    leadId: 'user-6',
    createdAt: '2024-01-15T10:00:00Z',
  },
  {
    id: 'team-color-p1',
    projectId: 'project-1',
    name: 'Color Grading',
    workflowType: 'color',
    color: 'bg-purple-500',
    memberIds: ['user-1', 'user-2', 'user-8'],
    leadId: 'user-8',
    createdAt: '2024-01-15T10:00:00Z',
  },
  {
    id: 'team-sound-p1',
    projectId: 'project-1',
    name: 'Sound Design',
    workflowType: 'sound-design',
    color: 'bg-orange-500',
    memberIds: ['user-9', 'user-10'],
    leadId: 'user-9',
    createdAt: '2024-01-15T10:00:00Z',
  },
  {
    id: 'team-music-p1',
    projectId: 'project-1',
    name: 'Music',
    workflowType: 'music',
    color: 'bg-violet-500',
    memberIds: ['user-9', 'user-11'],
    leadId: 'user-11',
    createdAt: '2024-01-15T10:00:00Z',
  },
  {
    id: 'team-qc-p1',
    projectId: 'project-1',
    name: 'QC',
    workflowType: 'qc',
    color: 'bg-green-500',
    memberIds: ['user-1', 'user-12'],
    leadId: 'user-12',
    createdAt: '2024-01-15T10:00:00Z',
  },

  // Night Runner teams
  {
    id: 'team-editorial-p2',
    projectId: 'project-2',
    name: 'Editorial',
    workflowType: 'editing',
    color: 'bg-blue-500',
    memberIds: ['user-1', 'user-5', 'user-14'],
    leadId: 'user-5',
    createdAt: '2024-02-01T09:00:00Z',
  },
  {
    id: 'team-vfx-p2',
    projectId: 'project-2',
    name: 'VFX',
    workflowType: 'vfx',
    color: 'bg-pink-500',
    memberIds: ['user-1', 'user-6', 'user-7'],
    leadId: 'user-6',
    createdAt: '2024-02-01T09:00:00Z',
  },
  {
    id: 'team-color-p2',
    projectId: 'project-2',
    name: 'Color Grading',
    workflowType: 'color',
    color: 'bg-purple-500',
    memberIds: ['user-1', 'user-8', 'user-12'],
    leadId: 'user-8',
    createdAt: '2024-02-01T09:00:00Z',
  },
  {
    id: 'team-sound-p2',
    projectId: 'project-2',
    name: 'Sound Design',
    workflowType: 'sound-design',
    color: 'bg-orange-500',
    memberIds: ['user-9', 'user-10'],
    leadId: 'user-9',
    createdAt: '2024-02-01T09:00:00Z',
  },
  {
    id: 'team-music-p2',
    projectId: 'project-2',
    name: 'Music',
    workflowType: 'music',
    color: 'bg-violet-500',
    memberIds: ['user-9', 'user-11'],
    leadId: 'user-11',
    createdAt: '2024-02-01T09:00:00Z',
  },
  {
    id: 'team-qc-p2',
    projectId: 'project-2',
    name: 'QC',
    workflowType: 'qc',
    color: 'bg-green-500',
    memberIds: ['user-1', 'user-12'],
    leadId: 'user-12',
    createdAt: '2024-02-01T09:00:00Z',
  },

  // Summer Breeze teams (project-3)
  {
    id: 'team-editorial-p3',
    projectId: 'project-3',
    name: 'Editorial',
    workflowType: 'editing',
    color: 'bg-blue-500',
    memberIds: ['user-1', 'user-5', 'user-14'],
    leadId: 'user-5',
    createdAt: '2024-03-01T09:00:00Z',
  },
  {
    id: 'team-vfx-p3',
    projectId: 'project-3',
    name: 'VFX',
    workflowType: 'vfx',
    color: 'bg-pink-500',
    memberIds: ['user-1', 'user-6', 'user-7'],
    leadId: 'user-6',
    createdAt: '2024-03-01T09:00:00Z',
  },
  {
    id: 'team-color-p3',
    projectId: 'project-3',
    name: 'Color Grading',
    workflowType: 'color',
    color: 'bg-purple-500',
    memberIds: ['user-1', 'user-8', 'user-12'],
    leadId: 'user-8',
    createdAt: '2024-03-01T09:00:00Z',
  },
  {
    id: 'team-sound-p3',
    projectId: 'project-3',
    name: 'Sound Design',
    workflowType: 'sound-design',
    color: 'bg-orange-500',
    memberIds: ['user-9', 'user-10'],
    leadId: 'user-9',
    createdAt: '2024-03-01T09:00:00Z',
  },
  {
    id: 'team-music-p3',
    projectId: 'project-3',
    name: 'Music',
    workflowType: 'music',
    color: 'bg-violet-500',
    memberIds: ['user-9', 'user-11'],
    leadId: 'user-11',
    createdAt: '2024-03-01T09:00:00Z',
  },
  {
    id: 'team-qc-p3',
    projectId: 'project-3',
    name: 'QC',
    workflowType: 'qc',
    color: 'bg-green-500',
    memberIds: ['user-1', 'user-12'],
    leadId: 'user-12',
    createdAt: '2024-03-01T09:00:00Z',
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function getTeamsForProject(projectId: string): ProjectTeam[] {
  return projectTeams.filter(t => t.projectId === projectId);
}

/**
 * Deterministic chat ID for a team channel on a specific deliverable.
 * This ensures the same team + deliverable always resolves to the same chat.
 */
export function teamChatId(teamId: string, deliverableId: string): string {
  return `tchat-${teamId}-${deliverableId}`;
}

/**
 * Generate all team channels for a deliverable.
 * 
 * This is the core function — given a deliverable, it looks up the parent
 * project's teams and creates a Chat per team. It also wires up 
 * linkedDeliverableChats pointing to the same team's channels on sibling
 * deliverables (for the forwarding feature).
 */
export function generateTeamChatsForDeliverable(
  deliverableId: string,
  deliverableName: string,
  projectId: string,
): Chat[] {
  const teams = getTeamsForProject(projectId);
  const siblingDeliverables = mockDeliverables
    .filter(d => d.projectId === projectId && d.id !== deliverableId)
    .sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));

  // Load forwarding preferences from localStorage
  const forwardingPrefs = loadForwardingPreferences();

  return teams.map(team => {
    const chatId = teamChatId(team.id, deliverableId);

    // Build members from team memberIds
    const members: ChatMember[] = team.memberIds.map(userId => {
      const user = mockUsers.find(u => u.id === userId);
      return {
        userId,
        userName: user?.name || 'Unknown',
        userAvatar: user?.avatar,
        userRole: user?.role,
        chatId,
        role: userId === team.leadId ? 'admin' as const : 'member' as const,
        notificationPreference: 'all' as const,
        joinedAt: team.createdAt,
      };
    });

    // Build linked deliverable chats (siblings)
    const linkedDeliverableChats: LinkedDeliverableChat[] = siblingDeliverables.map(sibling => {
      const linkedChatId = teamChatId(team.id, sibling.id);
      const prefKey = `${chatId}:${linkedChatId}`;
      return {
        chatId: linkedChatId,
        deliverableId: sibling.id,
        deliverableName: sibling.name,
        enabled: forwardingPrefs[prefKey] ?? false, // Off by default
      };
    });

    // Check if forwarding is enabled for any link
    const forwardingEnabled = linkedDeliverableChats.some(l => l.enabled);

    return {
      id: chatId,
      name: team.name,
      type: 'group' as const,
      category: 'team' as const,
      description: `${team.name} team channel for ${deliverableName}`,
      members,
      createdBy: team.leadId || team.memberIds[0],
      createdAt: team.createdAt,
      updatedAt: team.createdAt,
      workflowType: team.workflowType,
      projectId,
      deliverableId,
      deliverableName,
      linkedDeliverableChats,
      forwardingEnabled,
      unreadCount: 0,
    };
  });
}

// ─── Forwarding Preference Persistence ──────────────────────────────────────

const FORWARDING_STORAGE_KEY = 'postflow-chat-forwarding';

function loadForwardingPreferences(): Record<string, boolean> {
  try {
    const stored = localStorage.getItem(FORWARDING_STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

export function saveForwardingPreference(
  chatId: string,
  linkedChatId: string,
  enabled: boolean,
): void {
  const prefs = loadForwardingPreferences();
  prefs[`${chatId}:${linkedChatId}`] = enabled;
  try {
    localStorage.setItem(FORWARDING_STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}

/**
 * Legacy chat ID mapping — maps generated team chat IDs to old mock data chat IDs
 * so we don't have to rewrite hundreds of lines of mock messages.
 * In production this wouldn't exist; messages would reference the real chat IDs.
 */
export const LEGACY_CHAT_ID_MAP: Record<string, string> = {
  // Generated team chat ID → old mock chat ID (for message lookup)
  [`tchat-team-editorial-p1-del-1`]: 'chat-2',
  [`tchat-team-vfx-p1-del-1`]: 'chat-3',
  [`tchat-team-sound-p1-del-1`]: 'chat-4',
  [`tchat-team-color-p1-del-1`]: 'chat-team-color',
  [`tchat-team-qc-p1-del-1`]: 'chat-team-qc',
};

/**
 * Get all messages that should appear in a team channel, 
 * including forwarded messages from linked deliverable channels.
 * Also handles legacy chat ID mapping for mock data.
 */
export function getMessagesWithForwarding(
  chat: Chat,
  allMessages: import('../types/messaging.types').Message[],
): import('../types/messaging.types').Message[] {
  const chatIds = [chat.id];
  
  // Add legacy ID if exists
  const legacyId = LEGACY_CHAT_ID_MAP[chat.id];
  if (legacyId) chatIds.push(legacyId);
  
  // If forwarding is enabled, include messages from linked chats
  if (chat.forwardingEnabled && chat.linkedDeliverableChats) {
    for (const link of chat.linkedDeliverableChats) {
      if (link.enabled) {
        chatIds.push(link.chatId);
        const linkedLegacy = LEGACY_CHAT_ID_MAP[link.chatId];
        if (linkedLegacy) chatIds.push(linkedLegacy);
      }
    }
  }

  return allMessages
    .filter(msg => chatIds.includes(msg.chatId))
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
}