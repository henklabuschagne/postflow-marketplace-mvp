export type ChatType = 'direct' | 'group';

export type ChatCategory = 'team' | 'group' | 'direct';

export type MessageType = 'text' | 'file' | 'image' | 'system' | 'task' | 'approval' | 'deadline' | 'comment-link' | 'action';

export type NotificationPreference = 'all' | 'mentions' | 'none';

export type TaskStatus = 'pending' | 'in-progress' | 'completed' | 'cancelled';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'changes-requested';

export type ReferenceType = 'task' | 'approval' | 'deadline' | 'comment' | 'review' | 'qc-issue';

export interface MessageReference {
  id: string;
  type: ReferenceType;
  title: string;
  description?: string;
  status?: string;
  timecode?: string;
  timestamp?: number;
  thumbnailUrl?: string; // Video frame thumbnail at timecode
  workflow?: string;
  dueDate?: string;
  url?: string; // For navigation
}

// Smart Action metadata for different message types
export interface TaskAction {
  title: string;
  description?: string;
  assignedTo: string[]; // User IDs
  assignedToNames: string[];
  dueDate?: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
  status: TaskStatus;
  completedBy?: string;
  completedAt?: string;
  linkedToTimecode?: string; // Optional link to video timecode
  workflowType?: string;
  linkedTaskId?: string; // Links to the corresponding ScheduleTask in appStore
}

export interface ApprovalAction {
  title: string;
  description?: string;
  requestedFrom: string[]; // User IDs
  requestedFromNames: string[];
  approvers: Array<{
    userId: string;
    userName: string;
    status: ApprovalStatus;
    respondedAt?: string;
    comment?: string;
  }>;
  dueDate?: string;
  linkedToTimecode?: string;
  linkedToVersionId?: string;
  workflowType?: string;
  linkedApprovalId?: string; // Links to the corresponding StoreApproval in appStore
}

export interface DeadlineAction {
  title: string;
  description?: string;
  dueDate: string;
  workflowType?: string;
  milestone?: string;
  assignedTo?: string[]; // User IDs
  assignedToNames?: string[];
}

export interface CommentLinkAction {
  commentId: string;
  timecode: string;
  timestamp: number;
  content: string;
  workflowType: string;
  authorId: string;
  authorName: string;
}

export interface Chat {
  id: string;
  name: string;
  type: ChatType;
  category?: ChatCategory; // team = auto-created per workflow, group = custom, direct = 1:1
  description?: string;
  avatar?: string;
  members: ChatMember[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  lastMessage?: Message;
  unreadCount?: number;
  workflowType?: string; // Optional: for workflow-specific chats
  projectId?: string; // Optional: for project-specific chats
  deliverableId?: string; // Optional: for deliverable-scoped team chats
  deliverableName?: string; // Optional: deliverable display name
  // Chat forwarding: include history from previous deliverable channels
  linkedDeliverableChats?: LinkedDeliverableChat[];
  forwardingEnabled?: boolean; // Whether to show messages from linked chats
}

// Represents a link to the same team's chat on another deliverable
export interface LinkedDeliverableChat {
  chatId: string;
  deliverableId: string;
  deliverableName: string;
  enabled: boolean; // Whether forwarding is active for this link
}

// Project-level team definition — source of truth for auto-creating team channels
export interface ProjectTeam {
  id: string;
  projectId: string;
  name: string;
  workflowType: string;
  color: string; // Tailwind color class
  memberIds: string[]; // User IDs
  leadId?: string; // Team lead user ID
  createdAt: string;
}

export interface ChatMember {
  userId: string;
  userName: string;
  userAvatar?: string;       // User's profile avatar URL
  userRole?: string;         // User's job title (e.g. "Executive Producer")
  chatId?: string;           // Which chat this membership belongs to
  role?: 'admin' | 'member'; // Chat-level role (admin can manage, member is default)
  isOnline?: boolean;
  lastSeen?: string;
  notificationPreference?: NotificationPreference;
  joinedAt?: string;         // ISO timestamp when user joined the chat
  isMuted?: boolean;         // Whether the user has muted this chat
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  type: MessageType;
  content: string;
  mentions?: string[]; // User IDs
  readBy?: string[]; // User IDs who have read this message
  createdAt: string;
  editedAt?: string;
  deletedAt?: string;
  // Rich action metadata (mutually exclusive with plain text)
  taskAction?: TaskAction;
  approvalAction?: ApprovalAction;
  deadlineAction?: DeadlineAction;
  commentLinkAction?: CommentLinkAction;
  // References to linked entities (for navigation)
  references?: MessageReference[];
  // Thread support
  parentMessageId?: string;
  replyCount?: number;
  // Reactions
  reactions?: Record<string, string[]>; // emoji → userId[]
}