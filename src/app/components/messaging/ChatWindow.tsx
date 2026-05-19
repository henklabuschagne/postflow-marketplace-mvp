import React, { useState, useRef, useEffect } from 'react';
import { Send, Settings, Users, MoreVertical, Phone, Video, Search, Bell, BellOff, LogOut, User, GitFork } from 'lucide-react';
import { Chat, Message, ChatMember, MessageReference } from '../../types/messaging.types';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns';
import { mockUsers } from '../../lib/mockData';
import { LEGACY_CHAT_ID_MAP } from '../../lib/projectTeamsData';
import { useNavigation } from '../../lib/navigationService';
import { MessageActionCard } from './MessageActionCard';
import { MessageReferenceCard } from './MessageReferenceCard';
import { MentionAutocomplete } from './MentionAutocomplete';
import { SlashCommandAutocomplete } from './SlashCommandAutocomplete';
import { ReferenceAutocomplete, ReferenceItem } from './ReferenceAutocomplete';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

import { toast } from 'sonner';
import { handleTaskStatusChange, handleApprovalRespond } from '../../lib/messagingActions';
import type { TaskAction, ApprovalAction, DeadlineAction } from '../../types/messaging.types';
import { useAppStore } from '../../hooks/useAppStore';
import { cn } from "@/lib/utils";
import { TaskDetailsDialog } from '../schedule/TaskDetailsDialog';
import { ApprovalDetailsDialog } from '../approvals/ApprovalDetailsDialog';
import type { ScheduleTask as StoreScheduleTask } from '../../lib/appStore';
import type { ScheduleTask as TypesScheduleTask } from '../../types/schedule.types';
import type { Approval } from '../../types/approval.types';
import { toDialogApproval, findApprovalForMessage } from '../../lib/approvals/converters';
import type { TaskStatus as TypesTaskStatus, TaskPriority as TypesTaskPriority } from '../../types/schedule.types';
import type { WorkflowType } from '../../types/workflow.types';
import type { ApprovalStatus as TypesApprovalStatus } from '../../types/approval.types';
import { storeTaskToTypesTask, toTypesTaskStatus } from '../../lib/schedule/converters';

// ─── Type mapping helpers (store ↔ types) ──────────────────────────

/** Normalize a raw status string to types/approval.types ApprovalStatus */
function toTypesApprovalStatus(s: string): TypesApprovalStatus {
  if (s === 'changes-requested') return 'changes_requested';
  if (s === 'approved' || s === 'rejected' || s === 'pending' || s === 'changes_requested') return s as TypesApprovalStatus;
  return 'pending';
}

interface ChatWindowProps {
  chat: Chat;
  messages: Message[];
  currentUserId: string;
  onSendMessage: (content: string, mentions?: string[], references?: MessageReference[]) => void;
  onOpenSettings: () => void;
  onLeaveChat: (chatId: string) => void;
  /** If set, scroll to this message and highlight it (then call onScrollToMessageConsumed) */
  scrollToMessageId?: string;
  onScrollToMessageConsumed?: () => void;
}

// Helper function to get user's primary workflow/team color
const getUserTeamColor = (userId: string) => {
  const user = mockUsers.find(u => u.id === userId);
  if (!user || !user.workflows || user.workflows.length === 0) {
    return { textColor: 'text-primary', bgColor: 'bg-primary/10' };
  }

  // If multiple workflows, use amber/yellow
  if (user.workflows.length > 1) {
    return { textColor: 'text-amber-700 dark:text-amber-500', bgColor: 'bg-amber-100 dark:bg-amber-950/30' };
  }

  // Single workflow - use that team's color
  const teamColorMap: Record<string, { textColor: string; bgColor: string }> = {
    'editing': { textColor: 'text-blue-700 dark:text-blue-500', bgColor: 'bg-blue-100 dark:bg-blue-950/30' },
    'color': { textColor: 'text-purple-700 dark:text-purple-500', bgColor: 'bg-purple-100 dark:bg-purple-950/30' },
    'vfx': { textColor: 'text-pink-700 dark:text-pink-500', bgColor: 'bg-pink-100 dark:bg-pink-950/30' },
    'sound-design': { textColor: 'text-orange-700 dark:text-orange-500', bgColor: 'bg-orange-100 dark:bg-orange-950/30' },
    'subtitles': { textColor: 'text-cyan-700 dark:text-cyan-500', bgColor: 'bg-cyan-100 dark:bg-cyan-950/30' },
    'adr': { textColor: 'text-red-700 dark:text-red-500', bgColor: 'bg-red-100 dark:bg-red-950/30' },
    'foley': { textColor: 'text-emerald-700 dark:text-emerald-500', bgColor: 'bg-emerald-100 dark:bg-emerald-950/30' },
    'music': { textColor: 'text-violet-700 dark:text-violet-500', bgColor: 'bg-violet-100 dark:bg-violet-950/30' },
    'qc': { textColor: 'text-green-700 dark:text-green-500', bgColor: 'bg-green-100 dark:bg-green-950/30' },
    'delivery': { textColor: 'text-indigo-700 dark:text-indigo-500', bgColor: 'bg-indigo-100 dark:bg-indigo-950/30' },
  };

  return teamColorMap[user.workflows[0]] || { textColor: 'text-primary', bgColor: 'bg-primary/10' };
};

// Helper function to render message with color-coded @mentions and #references
const renderMessageContent = (content: string, mentions?: string[], references?: MessageReference[]) => {
  // Reference type colors
  const REF_TYPE_COLORS: Record<string, { text: string; bg: string }> = {
    task: { text: 'text-blue-700 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-950/30' },
    approval: { text: 'text-green-700 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-950/30' },
    deadline: { text: 'text-purple-700 dark:text-purple-400', bg: 'bg-purple-100 dark:bg-purple-950/30' },
    comment: { text: 'text-indigo-700 dark:text-indigo-400', bg: 'bg-indigo-100 dark:bg-indigo-950/30' },
    review: { text: 'text-orange-700 dark:text-orange-400', bg: 'bg-orange-100 dark:bg-orange-950/30' },
    'qc-issue': { text: 'text-red-700 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-950/30' },
  };

  // Build a combined regex that matches @mentions and #reference-titles (multi-word)
  // Sort reference titles by length (longest first) to avoid partial matches
  const refTitles = (references || [])
    .map(r => r.title)
    .sort((a, b) => b.length - a.length);
  const refTitleMap = new Map(
    (references || []).map(r => [r.title.toLowerCase(), r])
  );

  // Build regex parts: #RefTitle patterns (escaped, multi-word) + @mention pattern
  const escapedRefTitles = refTitles.map(t =>
    '#' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  );
  const patterns: string[] = [
    ...escapedRefTitles,
    '@[\\w]+(?:\\s[\\w]+)?', // @First Last
  ];
  const combinedRegex = patterns.length > 0
    ? new RegExp(`(${patterns.join('|')})`, 'gi')
    : null;

  if (!combinedRegex) {
    return <>{content}</>;
  }

  const parts = content.split(combinedRegex);

  return parts.map((part, index) => {
    // Handle @mentions
    if (part.startsWith('@') && mentions && mentions.length > 0) {
      const mentionName = part.replace('@', '').trim();
      const mentionedUser = mockUsers.find(u => u.name === mentionName);
      if (mentionedUser && mentions.includes(mentionedUser.id)) {
        const colors = getUserTeamColor(mentionedUser.id);
        return (
          <span
            key={index}
            className={`${colors.textColor} ${colors.bgColor} font-semibold px-1 py-0.5 rounded`}
          >
            {part}
          </span>
        );
      }
    }
    // Handle #references by title match
    if (part.startsWith('#') && references && references.length > 0) {
      const titleText = part.slice(1); // Remove #
      const ref = refTitleMap.get(titleText.toLowerCase());
      if (ref) {
        const typeColors = REF_TYPE_COLORS[ref.type] || REF_TYPE_COLORS.task;
        return (
          <span
            key={index}
            className={`${typeColors.text} ${typeColors.bg} font-semibold px-1 py-0.5 rounded cursor-pointer`}
            title={`${ref.type}: ${ref.title}${ref.status ? ` (${ref.status})` : ''}`}
          >
            #{ref.title}
          </span>
        );
      }
    }
    return <span key={index}>{part}</span>;
  });
};

// Helper: strip slash-command prefixes from message bubble display for action messages
// e.g. "/comment Linking timeline comment..." → "Linking timeline comment..."
const getDisplayContent = (message: Message): string => {
  const slashPrefixes = ['/comment ', '/task ', '/approval ', '/deadline ', '/action ', '/edit '];
  if (message.type === 'comment-link' || message.type === 'task' || message.type === 'approval' || message.type === 'deadline' || message.type === 'action') {
    for (const prefix of slashPrefixes) {
      if (message.content.startsWith(prefix)) {
        return message.content.slice(prefix.length);
      }
    }
  }
  return message.content;
};

export function ChatWindow({ 
  chat, 
  messages, 
  currentUserId, 
  onSendMessage,
  onOpenSettings,
  onLeaveChat,
  scrollToMessageId,
  onScrollToMessageConsumed
}: ChatWindowProps) {
  const [messageInput, setMessageInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputContainerRef = useRef<HTMLDivElement>(null);
  
  // Autocomplete state
  const [showMentionAutocomplete, setShowMentionAutocomplete] = useState(false);
  const [showSlashAutocomplete, setShowSlashAutocomplete] = useState(false);
  const [showReferenceAutocomplete, setShowReferenceAutocomplete] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [slashQuery, setSlashQuery] = useState('');
  const [referenceQuery, setReferenceQuery] = useState('');
  const [cursorPosition, setCursorPosition] = useState(0);

  // Navigation hook
  const { navigateToTimecode } = useNavigation();

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    // Don't auto-scroll to bottom if we have a pending scroll-to-message target
    if (scrollToMessageId) return;
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Scroll to a specific message and highlight it (deep-link from approval review)
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);

  useEffect(() => {
    if (!scrollToMessageId) return;

    // Wait a tick for DOM to render
    const timer = setTimeout(() => {
      const el = document.querySelector(`[data-message-id="${scrollToMessageId}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedMessageId(scrollToMessageId);

        // Remove highlight after 3 seconds
        setTimeout(() => setHighlightedMessageId(null), 3000);
      }
      onScrollToMessageConsumed?.();
    }, 300);

    return () => clearTimeout(timer);
  }, [scrollToMessageId]);

  // Focus input when chat changes
  useEffect(() => {
    inputRef.current?.focus();
  }, [chat.id]);

  // Handle input change and detect @ and / triggers
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const cursorPos = e.target.selectionStart || 0;
    
    setMessageInput(value);
    setCursorPosition(cursorPos);

    // Get text before cursor
    const textBeforeCursor = value.substring(0, cursorPos);
    
    // Check for @ mention trigger
    const mentionMatch = textBeforeCursor.match(/@(\w*)$/);
    if (mentionMatch) {
      setMentionQuery(mentionMatch[1]);
      setShowMentionAutocomplete(true);
      setShowSlashAutocomplete(false);
      setShowReferenceAutocomplete(false);
    }
    // Check for / slash command trigger (only at start or after space)
    else if (textBeforeCursor.match(/(^|\s)\/(\w*)$/)) {
      const slashMatch = textBeforeCursor.match(/\/(\w*)$/);
      if (slashMatch) {
        setSlashQuery(slashMatch[1]);
        setShowSlashAutocomplete(true);
        setShowMentionAutocomplete(false);
        setShowReferenceAutocomplete(false);
      }
    }
    // Check for # reference trigger (only at start or after space)
    else if (textBeforeCursor.match(/(^|\s)#(\w*)$/)) {
      const referenceMatch = textBeforeCursor.match(/#(\w*)$/);
      if (referenceMatch) {
        setReferenceQuery(referenceMatch[1]);
        setShowReferenceAutocomplete(true);
        setShowMentionAutocomplete(false);
        setShowSlashAutocomplete(false);
      }
    }
    // Hide autocomplete if no trigger
    else {
      setShowMentionAutocomplete(false);
      setShowSlashAutocomplete(false);
      setShowReferenceAutocomplete(false);
    }
  };

  // Handle mention selection
  const handleMentionSelect = (member: ChatMember) => {
    const textBeforeCursor = messageInput.substring(0, cursorPosition);
    const textAfterCursor = messageInput.substring(cursorPosition);
    
    // Replace the @query with @Name
    const beforeMention = textBeforeCursor.replace(/@\w*$/, '');
    const newText = `${beforeMention}@${member.userName} ${textAfterCursor}`;
    
    setMessageInput(newText);
    setShowMentionAutocomplete(false);
    
    // Focus back on input
    setTimeout(() => {
      inputRef.current?.focus();
      const newCursorPos = beforeMention.length + member.userName.length + 2;
      inputRef.current?.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  // Handle slash command selection
  const handleSlashSelect = (command: string) => {
    const textBeforeCursor = messageInput.substring(0, cursorPosition);
    const textAfterCursor = messageInput.substring(cursorPosition);
    
    // Replace /query with /command
    const beforeCommand = textBeforeCursor.replace(/\/\w*$/, '');
    const newText = `${beforeCommand}${command} ${textAfterCursor}`;
    
    setMessageInput(newText);
    setShowSlashAutocomplete(false);
    
    // Focus back on input
    setTimeout(() => {
      inputRef.current?.focus();
      const newCursorPos = beforeCommand.length + command.length + 1;
      inputRef.current?.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  // Handle reference selection
  const handleReferenceSelect = (reference: ReferenceItem) => {
    const textBeforeCursor = messageInput.substring(0, cursorPosition);
    const textAfterCursor = messageInput.substring(cursorPosition);
    
    // Replace #query with #reference
    const beforeReference = textBeforeCursor.replace(/#\w*$/, '');
    const newText = `${beforeReference}#${reference.id} ${textAfterCursor}`;
    
    setMessageInput(newText);
    setShowReferenceAutocomplete(false);
    
    // Focus back on input
    setTimeout(() => {
      inputRef.current?.focus();
      const newCursorPos = beforeReference.length + reference.id.length + 1;
      inputRef.current?.setSelectionRange(newCursorPos, newCursorPos);
    }, 0);
  };

  const handleSend = () => {
    if (!messageInput.trim()) return;
    
    // Extract mentions (simple @username detection)
    const mentions: string[] = [];
    const mentionRegex = /@(\w+)/g;
    let match;
    while ((match = mentionRegex.exec(messageInput)) !== null) {
      const mentionedName = match[1];
      const member = chat.members.find(m => 
        m.userName.toLowerCase().includes(mentionedName.toLowerCase())
      );
      if (member && member.userId !== currentUserId) {
        mentions.push(member.userId);
      }
    }

    // Resolve #id patterns into full reference objects
    const references = resolveReferencesFromText(messageInput);

    onSendMessage(messageInput, mentions.length > 0 ? mentions : undefined, references.length > 0 ? references : undefined);
    setMessageInput('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getChatDisplayName = (): string => {
    if (chat.type === 'direct') {
      const otherMember = chat.members.find(m => m.userId !== currentUserId);
      return otherMember?.userName || 'Unknown User';
    }
    return chat.name;
  };

  const getChatSubtitle = (): string => {
    if (chat.type === 'direct') {
      const otherMember = chat.members.find(m => m.userId !== currentUserId);
      return otherMember?.userRole || '';
    }
    return `${chat.members.length} members`;
  };

  const formatMessageTime = (timestamp: string): string => {
    const date = new Date(timestamp);
    
    if (isToday(date)) {
      return format(date, 'h:mm a');
    } else if (isYesterday(date)) {
      return `Yesterday ${format(date, 'h:mm a')}`;
    } else {
      return format(date, 'MMM d, h:mm a');
    }
  };

  const shouldShowTimestamp = (currentMsg: Message, previousMsg?: Message): boolean => {
    if (!previousMsg) return true;
    
    const currentTime = new Date(currentMsg.createdAt).getTime();
    const previousTime = new Date(previousMsg.createdAt).getTime();
    const timeDiff = currentTime - previousTime;
    
    // Show timestamp if messages are more than 5 minutes apart
    return timeDiff > 5 * 60 * 1000;
  };

  const shouldShowSender = (currentMsg: Message, previousMsg?: Message): boolean => {
    if (!previousMsg) return true;
    return currentMsg.senderId !== previousMsg.senderId || shouldShowTimestamp(currentMsg, previousMsg);
  };

  const currentUserMember = chat.members.find(m => m.userId === currentUserId);
  const isMuted = currentUserMember?.isMuted || false;

  // Pull real reference items from the data store
  const { scheduleTasks: storeTasks, approvals: storeApprovals, comments: storeComments, deliverables, actions: storeActions } = useAppStore('schedule', 'approvals', 'comments', 'deliverables');
  
  // ── Workflow access scoping ─────────────────────────────────────────
  // Team channels → scoped to that single workflow.
  // Cross-team / DM → scoped to the CURRENT USER's workflow memberships.
  // Producers (all workflows) see everything; editors see editing, etc.
  const getAllowedWorkflows = (): Set<string> | null => {
    // Team channel: locked to that workflow
    if (chat.workflowType) {
      return new Set([chat.workflowType]);
    }

    // Cross-team / DM: use the current user's own workflow list
    const currentUser = mockUsers.find(u => u.id === currentUserId);
    if (currentUser?.workflows && currentUser.workflows.length > 0) {
      return new Set(currentUser.workflows);
    }

    // Fallback (no workflows defined, e.g. client user): show all
    return null;
  };

  // Returns true if an item's workflow passes the access filter
  const workflowAllowed = (itemWorkflow?: string): boolean => {
    const allowed = getAllowedWorkflows();
    // No restriction → pass
    if (!allowed) return true;
    // Item has no workflow tag → show it (general / untagged)
    if (!itemWorkflow) return true;
    return allowed.has(itemWorkflow);
  };

  const getReferenceItems = (): ReferenceItem[] => {
    const items: ReferenceItem[] = [];

    // Scope to the chat's deliverable/project for relevance
    const deliverableId = chat.deliverableId;
    const projectId = chat.projectId;

    // Tasks from schedule — scoped to user's accessible workflows
    const relevantTasks = storeTasks.filter(t =>
      !t.isMilestone &&
      (t.deliverableId === deliverableId || t.projectId === projectId) &&
      workflowAllowed(t.workflowType)
    );
    for (const t of relevantTasks.slice(0, 15)) {
      items.push({
        id: t.id,
        type: 'task',
        title: t.title,
        description: t.description,
        status: t.status,
        workflow: t.workflowType,
        dueDate: t.endDate,
      });
    }

    // Milestones / Deadlines from schedule
    const relevantDeadlines = storeTasks.filter(t =>
      t.isMilestone &&
      (t.deliverableId === deliverableId || t.projectId === projectId) &&
      workflowAllowed(t.workflowType)
    );
    for (const d of relevantDeadlines.slice(0, 5)) {
      items.push({
        id: d.id,
        type: 'deadline',
        title: d.title,
        description: d.description,
        dueDate: d.endDate,
        workflow: d.workflowType,
      });
    }

    // Approvals from store
    const relevantApprovals = storeApprovals.filter(a =>
      (a.deliverableId === deliverableId || a.projectId === projectId) &&
      workflowAllowed(a.workflow)
    );
    for (const a of relevantApprovals.slice(0, 5)) {
      items.push({
        id: a.id,
        type: 'approval',
        title: `${a.workflow} — v${a.versionNumber}`,
        description: a.notes || `Submitted by ${a.submittedBy}`,
        status: a.status,
        workflow: a.workflow,
      });
    }

    // Comments from store
    const relevantComments = storeComments.filter(c =>
      c.deliverableId === deliverableId &&
      workflowAllowed(c.workflowType)
    );
    for (const c of relevantComments.slice(0, 10)) {
      items.push({
        id: c.id,
        type: 'comment',
        title: c.message.length > 60 ? c.message.substring(0, 57) + '...' : c.message,
        description: `${c.author} — ${c.workflowType || 'General'}`,
        status: c.resolved ? 'resolved' : 'open',
        timecode: c.timecode,
        workflow: c.workflowType,
      });
    }

    return items;
  };

  // ── Resolve #id patterns into full reference objects ────────────────
  // Also enforces user's workflow access — won't resolve refs outside scope
  const resolveReferencesFromText = (text: string): MessageReference[] => {
    const refPattern = /#([\w-]+)/g;
    const refIds: string[] = [];
    let refMatch;
    while ((refMatch = refPattern.exec(text)) !== null) {
      refIds.push(refMatch[1]);
    }
    if (refIds.length === 0) return [];

    const deliverableId = chat.deliverableId;
    const projectId = chat.projectId;
    const resolved: MessageReference[] = [];
    const seen = new Set<string>();

    for (const refId of refIds) {
      if (seen.has(refId)) continue;
      seen.add(refId);

      // Look up in tasks (with workflow access check)
      const task = storeTasks.find(t =>
        t.id === refId &&
        (t.deliverableId === deliverableId || t.projectId === projectId) &&
        workflowAllowed(t.workflowType)
      );
      if (task) {
        resolved.push({
          id: task.id,
          type: task.isMilestone ? 'deadline' : 'task',
          title: task.title,
          description: task.description,
          status: task.status,
          workflow: task.workflowType as WorkflowType | undefined,
          dueDate: task.endDate,
        });
        continue;
      }

      // Look up in approvals (with workflow access check)
      const approval = storeApprovals.find(a =>
        a.id === refId &&
        (a.deliverableId === deliverableId || a.projectId === projectId) &&
        workflowAllowed(a.workflow)
      );
      if (approval) {
        resolved.push({
          id: approval.id,
          type: 'approval',
          title: `${approval.workflow} — v${approval.versionNumber}`,
          description: approval.notes || `Submitted by ${approval.submittedBy}`,
          status: approval.status,
          workflow: approval.workflow as WorkflowType | undefined,
        });
        continue;
      }

      // Look up in comments (with workflow access check)
      const comment = storeComments.find(c =>
        c.id === refId &&
        c.deliverableId === deliverableId &&
        workflowAllowed(c.workflowType)
      );
      if (comment) {
        resolved.push({
          id: comment.id,
          type: 'comment',
          title: comment.message.length > 60 ? comment.message.substring(0, 57) + '...' : comment.message,
          description: `${comment.author} — ${comment.workflowType || 'General'}`,
          status: comment.resolved ? 'resolved' : 'open',
          timecode: comment.timecode,
          workflow: comment.workflowType as WorkflowType | undefined,
        });
        continue;
      }
    }

    return resolved;
  };

  // Handle jumping to referenced item — open dialog in-place instead of navigating
  const handleJumpToReference = (reference: MessageReference | ReferenceItem) => {
    const refType = reference.type;
    
    if (refType === 'task') {
      // Look up the task in the store
      const storeTask = storeTasks.find(t => t.id === reference.id);
      if (storeTask) {
        setSelectedTaskForDialog(storeTaskToTypesTask(storeTask));
        setTaskDialogOpen(true);
      } else {
        // Build a synthetic task from the reference data
        const syntheticTask: TypesScheduleTask = {
          id: reference.id,
          projectId: chat.projectId || '',
          name: reference.title,
          description: reference.description,
          status: toTypesTaskStatus(reference.status || 'pending'),
          priority: 'medium',
          workflowType: reference.workflow,
          startDate: new Date().toISOString().split('T')[0],
          endDate: reference.dueDate || new Date().toISOString().split('T')[0],
          duration: 1,
          progress: 0,
          assignedTo: [],
          dependencies: [],
          requiresApproval: false,
          createdBy: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setSelectedTaskForDialog(syntheticTask);
        setTaskDialogOpen(true);
      }
    } else if (refType === 'approval') {
      const storeApproval = storeApprovals.find(a => a.id === reference.id);
      if (storeApproval) {
        // V2: Use shared converter — no inline copy
        setSelectedApprovalForDialog(toDialogApproval(storeApproval));
        setApprovalDialogOpen(true);
      } else {
        // Create a synthetic Approval from the reference data
        const syntheticApproval: Approval = {
          id: reference.id,
          projectId: chat.projectId || '',
          title: reference.title,
          description: reference.description,
          type: 'internal',
          status: toTypesApprovalStatus(reference.status || 'pending'),
          requestedBy: '',
          requestedAt: new Date().toISOString(),
          approvers: [],
          requiredApprovals: 0,
          currentApprovals: 0,
          notes: reference.description,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setSelectedApprovalForDialog(syntheticApproval);
        setApprovalDialogOpen(true);
      }
    } else if (refType === 'deadline') {
      // Milestones are stored as tasks with isMilestone flag
      const milestone = storeTasks.find(t => t.id === reference.id && t.isMilestone);
      if (milestone) {
        setSelectedTaskForDialog(storeTaskToTypesTask(milestone));
        setTaskDialogOpen(true);
      } else {
        const syntheticTask: TypesScheduleTask = {
          id: reference.id,
          projectId: chat.projectId || '',
          name: reference.title,
          description: reference.description,
          status: 'not_started',
          priority: 'high',
          workflowType: reference.workflow,
          startDate: reference.dueDate || new Date().toISOString().split('T')[0],
          endDate: reference.dueDate || new Date().toISOString().split('T')[0],
          duration: 1,
          progress: 0,
          assignedTo: [],
          dependencies: [],
          requiresApproval: false,
          createdBy: '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        setSelectedTaskForDialog(syntheticTask);
        setTaskDialogOpen(true);
      }
    } else if (refType === 'comment' && reference.timecode) {
      // For comments with timecodes, jump to the timecode (stays in-place, just scrolls player)
      navigateToTimecode(reference.timecode, chat.workflowType);
    } else {
      // For review, qc-issue, etc. — show a toast with the details
      toast(`${reference.type}: ${reference.title}`);
    }
  };

  // ── Smart Action Card callbacks ─────────────────────────────────────
  const onTaskStatusChange = (messageId: string, newStatus: TaskAction['status']) => {
    const currentUserName = mockUsers.find(u => u.id === currentUserId)?.name || 'User';
    const updated = handleTaskStatusChange(messageId, newStatus, currentUserId, currentUserName);
    if (updated) {
      const statusLabels: Record<string, string> = {
        'pending': 'reset to pending',
        'in-progress': 'started',
        'completed': 'completed',
        'cancelled': 'cancelled',
      };
      toast.success(`Task ${statusLabels[newStatus] || newStatus}`);
    }
  };

  const onApprovalActionRespond = (messageId: string, status: 'approved' | 'rejected' | 'changes-requested', comment?: string) => {
    const currentUserName = mockUsers.find(u => u.id === currentUserId)?.name || 'User';
    const updated = handleApprovalRespond(messageId, currentUserId, currentUserName, status, comment);
    if (updated) {
      const statusLabels: Record<string, string> = {
        approved: 'Approved',
        rejected: 'Rejected',
        'changes-requested': 'Changes requested',
      };
      toast.success(statusLabels[status] || status);
    }
  };

  // ── Jump to timecode from action cards ──────────────────────────────
  const onJumpToTimecode = (timecode: string, _timestamp: number) => {
    navigateToTimecode(timecode, chat.workflowType);
  };

  // ── In-place detail dialog state ───────────────────────────────────
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [selectedTaskForDialog, setSelectedTaskForDialog] = useState<TypesScheduleTask | null>(null);
  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false);
  const [selectedApprovalForDialog, setSelectedApprovalForDialog] = useState<Approval | null>(null);

  const handleOpenTaskDetail = (taskAction: TaskAction) => {
    // Try to find the linked schedule task in the store
    const linkedTask = taskAction.linkedTaskId
      ? storeTasks.find(t => t.id === taskAction.linkedTaskId)
      : null;
    if (linkedTask) {
      setSelectedTaskForDialog(storeTaskToTypesTask(linkedTask));
    } else {
      // Create a synthetic task from the action data
      const syntheticTask: TypesScheduleTask = {
        id: taskAction.linkedTaskId || `msg-task-${Date.now()}`,
        projectId: chat.projectId || '',
        name: taskAction.title,
        description: taskAction.description,
        status: toTypesTaskStatus(taskAction.status),
        priority: (taskAction.priority || 'medium') as TypesTaskPriority,
        workflowType: taskAction.workflowType,
        startDate: new Date().toISOString().split('T')[0],
        endDate: taskAction.dueDate || new Date().toISOString().split('T')[0],
        duration: 1,
        progress: taskAction.status === 'completed' ? 100 : taskAction.status === 'in-progress' ? 50 : 0,
        assignedTo: taskAction.assignedTo,
        dependencies: [],
        requiresApproval: false,
        createdBy: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setSelectedTaskForDialog(syntheticTask);
    }
    setTaskDialogOpen(true);
  };

  const handleOpenApprovalDetail = (approvalAction: ApprovalAction) => {
    // V2: Direct lookup — at most 2 searches via shared helper (linkedApprovalId, then source.messageId)
    const linkedApproval = findApprovalForMessage(
      storeApprovals,
      approvalAction.linkedApprovalId,
      // Find the message that contains this approval action for reverse lookup
      messages.find(m => m.approvalAction?.title === approvalAction.title)?.id,
    );

    if (linkedApproval) {
      // V2: Use shared converter — no inline copy
      setSelectedApprovalForDialog(toDialogApproval(linkedApproval));
      setApprovalDialogOpen(true);
    } else {
      // Create a synthetic Approval from the ApprovalAction data (no StoreApproval exists)
      const syntheticApproval: Approval = {
        id: approvalAction.linkedApprovalId || `msg-approval-${Date.now()}`,
        projectId: chat.projectId || '',
        title: approvalAction.title,
        description: approvalAction.description,
        type: 'internal',
        status: (() => {
          const allApproved = approvalAction.approvers.every(a => a.status === 'approved');
          const anyRejected = approvalAction.approvers.some(a => a.status === 'rejected');
          const anyChanges = approvalAction.approvers.some(a => a.status === 'changes-requested' || a.status === 'changes_requested');
          if (allApproved) return 'approved';
          if (anyRejected) return 'rejected';
          if (anyChanges) return 'changes_requested';
          return 'pending';
        })() as TypesApprovalStatus,
        requestedBy: approvalAction.requestedFromNames?.[0] || '',
        requestedAt: new Date().toISOString(),
        dueDate: approvalAction.dueDate,
        approvers: approvalAction.approvers.map(a => ({
          userId: a.userId,
          userName: a.userName,
          userEmail: '',
          status: toTypesApprovalStatus(a.status),
          respondedAt: a.respondedAt,
          required: true,
        })),
        requiredApprovals: approvalAction.approvers.length,
        currentApprovals: approvalAction.approvers.filter(a => a.status === 'approved').length,
        notes: approvalAction.description,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setSelectedApprovalForDialog(syntheticApproval);
      setApprovalDialogOpen(true);
    }
  };

  const handleOpenDeadlineDetail = (deadlineAction: DeadlineAction) => {
    // Find matching milestone in store
    const milestone = storeTasks.find(t =>
      t.isMilestone && t.title === deadlineAction.title
    );
    if (milestone) {
      setSelectedTaskForDialog(storeTaskToTypesTask(milestone));
      setTaskDialogOpen(true);
    } else {
      // Create synthetic milestone view
      const syntheticTask: TypesScheduleTask = {
        id: `msg-deadline-${Date.now()}`,
        projectId: chat.projectId || '',
        name: deadlineAction.title,
        description: deadlineAction.description,
        status: 'not_started',
        priority: 'high',
        workflowType: deadlineAction.workflowType,
        startDate: deadlineAction.dueDate,
        endDate: deadlineAction.dueDate,
        duration: 1,
        progress: 0,
        assignedTo: deadlineAction.assignedTo,
        dependencies: [],
        requiresApproval: false,
        createdBy: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setSelectedTaskForDialog(syntheticTask);
      setTaskDialogOpen(true);
    }
  };

  // Handle opening comment detail from message action card
  const handleOpenCommentDetail = (commentAction: import('../../types/messaging.types').CommentLinkAction) => {
    // Navigate to the timecode in the timeline player
    onJumpToTimecode(commentAction.timecode, commentAction.timestamp);
  };

  return (
    <div className="flex flex-col min-h-0 flex-1 relative">
      {/* Chat Header */}
      <div className="border-b border-border bg-card px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Chat Avatar */}
            <div className={`
              w-10 h-10 rounded-full overflow-hidden flex items-center justify-center
              ${chat.type === 'direct' ? 'bg-blue-100' : 'bg-purple-100'}
            `}>
              {chat.type === 'direct' ? (
                chat.members.find(m => m.userId !== currentUserId)?.userAvatar ? (
                  <img 
                    src={chat.members.find(m => m.userId !== currentUserId)?.userAvatar} 
                    alt={getChatDisplayName()}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-5 h-5 text-muted-foreground" />
                )
              ) : (
                <Users className="w-5 h-5 text-muted-foreground" />
              )}
            </div>
            
            <div>
              <h2 className="font-semibold">{getChatDisplayName()}</h2>
              <p className="text-sm text-muted-foreground">{getChatSubtitle()}</p>
            </div>
            
            {isMuted && (
              <Badge variant="outline" className="ml-2">
                <BellOff className="w-3 h-3 mr-1" />
                Muted
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => toast('Search in conversation')}>
              <Search className="w-4 h-4" />
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={onOpenSettings}>
                  <Settings className="w-4 h-4 mr-2" />
                  Chat Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => toast(`Viewing ${chat.members.length} members`)}>
                  <Users className="w-4 h-4 mr-2" />
                  View Members
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => toast(isMuted ? 'Notifications unmuted' : 'Notifications muted')}>
                  {isMuted ? (
                    <>
                      <Bell className="w-4 h-4 mr-2" />
                      Unmute Notifications
                    </>
                  ) : (
                    <>
                      <BellOff className="w-4 h-4 mr-2" />
                      Mute Notifications
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="text-destructive"
                  onClick={() => onLeaveChat(chat.id)}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Leave Chat
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-background">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <Users className="w-16 h-16 mb-4 opacity-50" />
            <p className="text-lg font-medium">No messages yet</p>
            <p className="text-sm mt-1">Start the conversation!</p>
          </div>
        ) : (
          <>
            {messages.map((message, index) => {
              const previousMessage = index > 0 ? messages[index - 1] : undefined;
              const showSender = shouldShowSender(message, previousMessage);
              const showTimestamp = shouldShowTimestamp(message, previousMessage);
              const isOwnMessage = message.senderId === currentUserId;
              const isMentioned = message.mentions?.includes(currentUserId);
              const isForwarded = chat.forwardingEnabled && message.chatId !== chat.id;
              // Find which deliverable this forwarded message came from
              // Handle both direct chatId matches and legacy-mapped IDs
              const forwardedFrom = isForwarded
                ? (
                    chat.linkedDeliverableChats?.find(l => l.chatId === message.chatId)?.deliverableName
                    || chat.linkedDeliverableChats?.find(l => LEGACY_CHAT_ID_MAP[l.chatId] === message.chatId)?.deliverableName
                  )
                : undefined;

              return (
                <div key={message.id} data-message-id={message.id}>
                  {/* Timestamp Divider */}
                  {showTimestamp && (
                    <div className="flex items-center justify-center my-4">
                      <div className="text-xs text-muted-foreground bg-card px-3 py-1 rounded-full border border-border">
                        {formatMessageTime(message.createdAt)}
                      </div>
                    </div>
                  )}

                  {/* Message */}
                  <div className={cn(
                    `group/msg flex gap-3 ${isOwnMessage ? 'flex-row-reverse' : ''} relative`,
                    highlightedMessageId === message.id && 'ring-2 ring-primary/60 bg-primary/5 rounded-xl p-2 -m-2 animate-pulse'
                  )}>
                    {/* Avatar (only show if sender changes) */}
                    {!isOwnMessage && showSender ? (
                      <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 bg-accent flex items-center justify-center">
                        {message.senderAvatar ? (
                          <img 
                            src={message.senderAvatar} 
                            alt={message.senderName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-4 h-4 text-muted-foreground" />
                        )}
                      </div>
                    ) : !isOwnMessage ? (
                      <div className="w-8" />
                    ) : null}

                    {/* Message Content */}
                    <div className={`flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'} max-w-[70%]`}>
                      {/* Forwarded indicator */}
                      {isForwarded && forwardedFrom && (
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground mb-0.5 px-3">
                          <GitFork className="w-3 h-3" />
                          <span>from {forwardedFrom}</span>
                        </div>
                      )}
                      {/* Sender Name (only show if sender changes) */}
                      {!isOwnMessage && showSender && (
                        <div className="text-xs font-medium text-muted-foreground mb-1 px-3">
                          {message.senderName}
                        </div>
                      )}

                      {/* Message Bubble */}
                      <div className={`
                        rounded-2xl px-4 py-2
                        ${isOwnMessage 
                          ? 'bg-primary text-primary-foreground rounded-tr-sm' 
                          : isMentioned
                            ? 'bg-yellow-100 dark:bg-yellow-900/20 border-2 border-yellow-500 rounded-tl-sm'
                            : isForwarded
                              ? 'bg-accent/60 border border-dashed border-border rounded-tl-sm'
                              : 'bg-accent rounded-tl-sm'
                        }
                      `}>
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {renderMessageContent(getDisplayContent(message), message.mentions, message.references)}
                        </p>
                      </div>

                      {/* Smart Action Card */}
                      {(message.type === 'task' || message.type === 'approval' || message.type === 'deadline' || message.type === 'comment-link' || message.type === 'action') && (
                        <div className="w-full">
                          <MessageActionCard
                            message={message}
                            currentUserId={currentUserId}
                            onTaskStatusChange={onTaskStatusChange}
                            onApprovalRespond={onApprovalActionRespond}
                            onJumpToTimecode={onJumpToTimecode}
                            onOpenTaskDetail={handleOpenTaskDetail}
                            onOpenApprovalDetail={handleOpenApprovalDetail}
                            onOpenDeadlineDetail={handleOpenDeadlineDetail}
                            onOpenCommentDetail={handleOpenCommentDetail}
                          />
                        </div>
                      )}

                      {/* Reference Card — skip if message already has an action card to avoid duplicate display */}
                      {message.references && message.references.length > 0 && 
                       !(message.type === 'task' || message.type === 'approval' || message.type === 'deadline' || message.type === 'comment-link' || message.type === 'action') && (
                        <div className={cn(
                          "w-full mt-1",
                          message.references.length >= 2 ? "grid grid-cols-2 gap-2" : ""
                        )}>
                          {message.references.map((reference: MessageReference) => (
                            <MessageReferenceCard
                              key={reference.id}
                              reference={reference}
                              compact={message.references!.length >= 2}
                              onJump={handleJumpToReference}
                            />
                          ))}
                        </div>
                      )}

                      {/* Edited indicator */}
                      {message.editedAt && (
                        <span className="text-[10px] text-muted-foreground mt-0.5 px-3 italic">
                          (edited)
                        </span>
                      )}

                      {/* Read Receipts (for own messages) */}
                      {isOwnMessage && message.readBy && message.readBy.length > 1 && (
                        <div className="text-xs text-muted-foreground mt-1 px-3">
                          Read by {message.readBy.length - 1}
                        </div>
                      )}
                    </div>

                    {/* Hover actions — removed: users use /task slash command instead */}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Message Input */}
      <div ref={inputContainerRef} className="border-t border-border bg-card px-6 py-4 relative">
        {/* Autocomplete - positioned above input */}
        {showMentionAutocomplete && (
          <div className="absolute bottom-full left-6 right-6 mb-2">
            <MentionAutocomplete
              query={mentionQuery}
              members={chat.members}
              onSelect={handleMentionSelect}
            />
          </div>
        )}
        {showSlashAutocomplete && (
          <div className="absolute bottom-full left-6 right-6 mb-2">
            <SlashCommandAutocomplete
              query={slashQuery}
              onSelect={handleSlashSelect}
            />
          </div>
        )}
        {showReferenceAutocomplete && (
          <div className="absolute bottom-full left-6 right-6 mb-2">
            <ReferenceAutocomplete
              query={referenceQuery}
              items={getReferenceItems()}
              onSelect={handleReferenceSelect}
            />
          </div>
        )}

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Input
              ref={inputRef}
              type="text"
              placeholder={`Message ${getChatDisplayName()}...`}
              value={messageInput}
              onChange={handleInputChange}
              onKeyPress={handleKeyPress}
              className="resize-none"
            />
            <p className="text-xs text-muted-foreground mt-1 px-1">
              @mention • /task /approval /deadline /comment /action /edit • #reference
            </p>
          </div>
          <Button 
            onClick={handleSend}
            disabled={!messageInput.trim()}
            size="icon"
            className="flex-shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* In-place detail dialogs */}
      {selectedTaskForDialog && (
        <TaskDetailsDialog
          task={selectedTaskForDialog}
          open={taskDialogOpen}
          onOpenChange={setTaskDialogOpen}
        />
      )}
      {selectedApprovalForDialog && (
        <ApprovalDetailsDialog
          approval={selectedApprovalForDialog}
          open={approvalDialogOpen}
          onOpenChange={setApprovalDialogOpen}
          onApprove={(approvalId, reviewerId, reviewerName) => {
            storeActions.respondToApproval(approvalId, 'approved', reviewerId || currentUserId, { reviewerName });
            toast.success('Approval submitted');
          }}
          onReject={(approvalId, reviewerId, reviewerName) => {
            storeActions.respondToApproval(approvalId, 'rejected', reviewerId || currentUserId, { reviewerName });
            toast.error('Approval rejected');
          }}
          onRequestChanges={(approvalId, reviewerId, reviewerName) => {
            storeActions.respondToApproval(approvalId, 'changes_requested', reviewerId || currentUserId, { reviewerName });
            toast('Changes requested');
          }}
        />
      )}
    </div>
  );
}