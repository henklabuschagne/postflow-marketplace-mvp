import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { MessageSquare, Plus, Search, GitFork } from 'lucide-react';
import { Chat, Message, MessageReference } from '../../types/messaging.types';
import { generateTeamChatsForDeliverable, getMessagesWithForwarding, saveForwardingPreference, LEGACY_CHAT_ID_MAP } from '../../lib/projectTeamsData';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useAppStore } from '../../hooks/useAppStore';
import { useRBAC } from '../../hooks/useRBAC';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { ChatList } from './ChatList';
import { ChatWindow } from './ChatWindow';
import { NewChatDialog } from './NewChatDialog';
import { ChatSettingsDialog } from './ChatSettingsDialog';
import { SlashCommandConfirmDialog } from './SlashCommandConfirmDialog';
import {
  dispatchSlashCommand,
  parseSlashCommand,
  isEditCommand,
  parseEditCommand,
  editLastMessage,
} from '../../lib/messagingActions';
import type { ParsedSlashCommand, MessageActionResult, SlashCommandContext } from '../../lib/messagingActions';
import { toast } from 'sonner';

interface MessagingHubProps {
  projectId?: string;
  projectName?: string;
  deliverableId?: string;
  deliverableName?: string;
  parentProjectId?: string;
  onBackToProject?: () => void;
  /** Deep-link from approval review: auto-select a chat and scroll to a message */
  deepLink?: { chatId?: string; messageId?: string };
}

export function MessagingHub({ 
  projectId, 
  projectName, 
  deliverableId,
  deliverableName,
  parentProjectId,
  onBackToProject,
  deepLink,
}: MessagingHubProps = {}) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { messages: storeMessages, chats: reactiveStoreChats, actions } = useAppStore('messages');
  const { filterChats, ctx } = useRBAC();
  
  const [chats, setChats] = useState<Chat[]>([]);
  const messages = storeMessages;
  const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
  const selectedChatIdRef = useRef<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChatDialog, setShowNewChatDialog] = useState(false);
  const [showChatSettings, setShowChatSettings] = useState(false);

  // ── Confirmation dialog state ──────────────────────────────────────
  const [pendingCommand, setPendingCommand] = useState<{
    parsed: ParsedSlashCommand;
    preview: MessageActionResult;
    ctx: SlashCommandContext;
  } | null>(null);

  // Keep selectedChatIdRef in sync
  useEffect(() => {
    selectedChatIdRef.current = selectedChat?.id ?? null;
  }, [selectedChat]);

  // Generate team chats + merge with manual chats
  useEffect(() => {
    if (!user) {
      console.warn('[MessagingHub] No user logged in');
      return;
    }

    console.log('[MessagingHub] User:', user.name, user.id, 'Role:', user.role);
    console.log('[MessagingHub] Store chats before filter:', reactiveStoreChats.length);
    if (reactiveStoreChats.length === 0) {
      console.error('[MessagingHub] ERROR: No chats in store! Check if appStore was initialized properly.');
      console.error('[MessagingHub] This indicates that mock data failed to load.');
      console.error('[MessagingHub] Please click "Clear Cache & Reload" button below');
    } else {
      console.log('[MessagingHub] Store chats:', reactiveStoreChats.map(c => ({ 
        id: c.id, 
        name: c.name, 
        projectId: c.projectId,
        category: c.category,
        memberIds: c.members.map(m => m.userId),
        currentUserIsMember: c.members.some(m => m.userId === user.id)
      })));
    }

    // 1. Get manual chats (DMs, custom groups) the user has access to — read from store
    // RBAC: filterChats also grants Admin/Producer visibility into project chats
    let manualChats = filterChats(reactiveStoreChats);
    
    // WORKAROUND: If filterChats returns empty but we have chats in store and user is a member,
    // use the unfiltered list (this can happen during store initialization)
    if (manualChats.length === 0 && reactiveStoreChats.length > 0) {
      console.warn('[MessagingHub] RBAC filterChats returned 0 chats but store has chats. Using direct membership filter as fallback.');
      console.log('[MessagingHub] Checking membership for user:', user.id);
      
      // Debug: Check each chat individually
      reactiveStoreChats.forEach(chat => {
        const isMember = chat.members.some(m => m.userId === user.id);
        console.log(`[MessagingHub] Chat "${chat.name}" (${chat.id}):`, {
          isMember,
          memberCount: chat.members.length,
          memberIds: chat.members.map(m => m.userId),
        });
      });
      
      manualChats = reactiveStoreChats.filter(chat => 
        chat.members.some(m => m.userId === user.id)
      );
      console.log('[MessagingHub] Fallback filter found', manualChats.length, 'chats');
    }
    
    console.log('[MessagingHub] Manual chats after RBAC filter:', manualChats.length);
    if (manualChats.length > 0) {
      console.log('[MessagingHub] Manual chats:', manualChats.map(c => ({ id: c.id, name: c.name })));
    } else if (reactiveStoreChats.length > 0) {
      console.error('[MessagingHub] RBAC filterChats removed ALL chats!');
      console.error('[MessagingHub] User role:', user.role, 'Org:', user.organizationId);
      console.error('[MessagingHub] This indicates an RBAC permission issue');
    }
    
    // 2. Generate team chats for the current deliverable (if we have context)
    let teamChats: Chat[] = [];
    if (deliverableId && deliverableName && parentProjectId) {
      teamChats = generateTeamChatsForDeliverable(
        deliverableId,
        deliverableName,
        parentProjectId,
      ).filter(tc => tc.members.some(m => m.userId === user.id));
      console.log('[MessagingHub] Generated team chats:', teamChats.length);
      if (teamChats.length > 0) {
        console.log('[MessagingHub] Team chats:', teamChats.map(c => ({ id: c.id, name: c.name })));
      }
    } else {
      console.log('[MessagingHub] No deliverable context, skipping team chat generation');
    }

    // Debug: Log if no messages/chats found
    if (messages.length === 0) {
      console.error('[MessagingHub] No messages found in store. This indicates MOCK_DATA_VERSION may not have reloaded properly.');
    } else {
      console.log('[MessagingHub] Messages in store:', messages.length);
    }
    if (manualChats.length === 0 && teamChats.length === 0) {
      console.error('[MessagingHub] No chats available. Manual chats:', manualChats.length, 'Team chats:', teamChats.length);
      console.error('[MessagingHub] This may indicate: 1) User not logged in, 2) localStorage not cleared after MOCK_DATA_VERSION bump, or 3) User not a member of any chat');
      console.error('[MessagingHub] Please try a HARD REFRESH (Ctrl/Cmd + Shift + R) to clear all cache');
    }

    // 3. Helper to enrich a chat with lastMessage + unreadCount from store messages
    const enrichChat = (chat: Chat): Chat => {
      const legacyId = LEGACY_CHAT_ID_MAP[chat.id];
      const chatMessages = messages.filter(
        m => m.chatId === chat.id || (legacyId && m.chatId === legacyId)
      );
      const lastMessage = chatMessages.length > 0 
        ? chatMessages.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0]
        : chat.lastMessage;
      const unreadCount = chatMessages.filter(m => !m.readBy.includes(user.id)).length;
      return { ...chat, lastMessage, unreadCount };
    };

    const enrichedTeamChats = teamChats.map(enrichChat);
    const enrichedManualChats = manualChats.map(enrichChat);

    // 4. Merge: team chats first, then manual chats
    const allChats = [...enrichedTeamChats, ...enrichedManualChats];
    setChats(allChats);

    // Preserve selectedChat across re-renders, or auto-select first chat
    const prevId = selectedChatIdRef.current;
    if (prevId) {
      const found = allChats.find(c => c.id === prevId);
      if (found) {
        setSelectedChat(found);
      } else if (allChats.length > 0) {
        setSelectedChat(allChats[0]);
      }
    } else if (allChats.length > 0) {
      setSelectedChat(allChats[0]);
    }
  }, [user, deliverableId, deliverableName, parentProjectId, messages, reactiveStoreChats]);

  // Check if a user has access to a chat (works for both generated and manual chats)
  const userHasAccessToChat = useCallback((userId: string, chatId: string): boolean => {
    const chat = chats.find(c => c.id === chatId);
    if (!chat) return false;
    return chat.members.some(m => m.userId === userId);
  }, [chats]);

  // Mark messages as read when selecting a chat
  useEffect(() => {
    if (!selectedChat || !user) return;
    if (selectedChat.unreadCount && selectedChat.unreadCount > 0) {
      const updatedChats = chats.map(c => {
        if (c.id === selectedChat.id) {
          return {
            ...c,
            unreadCount: 0,
            members: c.members.map(m => 
              m.userId === user.id 
                ? { ...m, lastReadAt: new Date().toISOString() }
                : m
            ),
          };
        }
        return c;
      });
      setChats(updatedChats);
    }
  }, [selectedChat?.id]);

  // ── Helper: persist chat metadata to appStore (for manual chats) ───
  const persistChatUpdate = useCallback((chatId: string, lastMessage: Message) => {
    // For manual chats stored in appStore, persist the update
    actions.updateChat(chatId, {
      lastMessage,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  // ── Finalize a slash command (after confirmation or for auto-dispatch) ─
  const finalizeSlashCommand = (result: MessageActionResult) => {
    if (!selectedChat) return;
    // Use synchronous addMessage to avoid async delay / stale-closure issues
    actions.addMessage(result.message);

    // Persist chat metadata for manual chats
    persistChatUpdate(selectedChat.id, result.message);

    // Toast for cross-domain side effects
    const typeLabel: Record<string, string> = {
      task: 'Task created and added to schedule',
      approval: 'Approval request sent',
      deadline: 'Deadline added to schedule as milestone',
      'comment-link': 'Comment linked',
      action: 'Multi-action created: task + approval + deadline + comment',
    };
    toast.success(typeLabel[result.message.type] || 'Action sent');
  };

  const handleSendMessage = async (content: string, mentions?: string[], references?: MessageReference[]) => {
    if (!selectedChat || !user) return;
    
    const trimmed = content.trim();
    if (!trimmed) return;

    // ── /edit command: edit the user's last message in-place ──────────
    if (isEditCommand(trimmed)) {
      const newContent = parseEditCommand(trimmed);
      if (newContent) {
        const edited = editLastMessage(selectedChat.id, user.id, newContent);
        if (edited) {
          toast.success('Message edited');
        } else {
          toast.error('No message found to edit');
        }
      }
      return;
    }

    // ── Slash command handling (/task, /approval, /deadline, /comment, /action) ──
    if (trimmed.match(/^\/(task|approval|deadline|comment|action)\s+/i)) {
      const cmdCtx: SlashCommandContext = {
        chat: selectedChat,
        senderId: user.id,
        senderName: user.name,
        senderAvatar: user.avatar,
      };

      const parsed = parseSlashCommand(trimmed, cmdCtx);
      if (parsed) {
        // Determine whether to show confirmation dialog or auto-dispatch.
        // /action always confirms (creates 4 entity types).
        // Other commands confirm only when there are 2+ @mentions or #references.
        const mentionCount = parsed.mentionedUserIds.length;
        const hashRefCount = (trimmed.match(/#\S+/g) || []).length;
        const needsConfirmation = parsed.type === 'action' || (mentionCount + hashRefCount) >= 2;

        if (!needsConfirmation) {
          // Auto-dispatch: create entities and send immediately
          const result = await dispatchSlashCommand(trimmed, cmdCtx);
          if (result) {
            finalizeSlashCommand(result);
          }
          return;
        }

        // Build a preview result WITHOUT dispatching side effects yet
        // We create a dry-run preview message for the confirmation dialog
        const previewMessage: Message = {
          id: `preview-${Date.now()}`,
          chatId: selectedChat.id,
          senderId: user.id,
          senderName: user.name,
          senderAvatar: user.avatar,
          type: parsed.type,
          content: trimmed,
          readBy: [user.id],
          createdAt: new Date().toISOString(),
        };

        // Attach action metadata based on type for the preview
        if (parsed.type === 'task' || parsed.type === 'action') {
          previewMessage.taskAction = {
            title: parsed.title,
            description: `Created from chat by ${user.name}`,
            assignedTo: parsed.mentionedUserIds.length > 0 ? parsed.mentionedUserIds : [user.id],
            assignedToNames: parsed.mentionedUserNames.length > 0 ? parsed.mentionedUserNames : [user.name],
            dueDate: parsed.dueDate,
            priority: parsed.priority,
            status: 'pending',
            linkedToTimecode: parsed.timecode,
            workflowType: parsed.workflowType,
          };
        }

        if (parsed.type === 'approval' || parsed.type === 'action') {
          const reviewerNames = parsed.mentionedUserNames.length > 0
            ? parsed.mentionedUserNames
            : selectedChat.members.filter(m => m.userId !== user.id).slice(0, 2).map(m => m.userName);
          const reviewerIds = parsed.mentionedUserIds.length > 0
            ? parsed.mentionedUserIds
            : selectedChat.members.filter(m => m.userId !== user.id).slice(0, 2).map(m => m.userId);
          
          previewMessage.approvalAction = {
            title: parsed.type === 'action' ? `Approval: ${parsed.title}` : parsed.title,
            description: `Approval requested by ${user.name}`,
            requestedFrom: reviewerIds,
            requestedFromNames: reviewerNames,
            approvers: reviewerIds.map((uid, i) => ({
              userId: uid,
              userName: reviewerNames[i] || 'Reviewer',
              status: 'pending' as const,
            })),
            dueDate: parsed.dueDate,
            linkedToTimecode: parsed.timecode,
            workflowType: parsed.workflowType,
          };
        }

        if (parsed.type === 'deadline' || parsed.type === 'action') {
          previewMessage.deadlineAction = {
            title: parsed.type === 'action' ? `Deadline: ${parsed.title}` : parsed.title,
            description: `Deadline set by ${user.name}`,
            dueDate: parsed.dueDate || new Date(Date.now() + 14 * 86400000).toISOString(),
            workflowType: parsed.workflowType,
            milestone: parsed.title,
            assignedTo: parsed.mentionedUserIds.length > 0 ? parsed.mentionedUserIds : undefined,
            assignedToNames: parsed.mentionedUserNames.length > 0 ? parsed.mentionedUserNames : undefined,
          };
        }

        if (parsed.type === 'comment-link' || parsed.type === 'action') {
          const tc = parsed.timecode || '00:00:00:00';
          const timeInSec = tc.split(':').reduce((acc, part, i) => {
            const n = parseInt(part, 10);
            return acc + n * [3600, 60, 1, 1 / 24][i];
          }, 0);
          previewMessage.commentLinkAction = {
            commentId: `preview-cmt-${Date.now()}`,
            timecode: tc,
            timestamp: timeInSec,
            content: parsed.title,
            workflowType: (parsed.workflowType || 'editing'),
            authorId: user.id,
            authorName: user.name,
          };
        }

        setPendingCommand({
          parsed,
          preview: { message: previewMessage },
          ctx: cmdCtx,
        });
        return;
      }
      // If parse failed, fall through to plain text
    }

    // ── Regular text message ─────────────────────────────────────────
    const newMessage: Message = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      chatId: selectedChat.id,
      senderId: user.id,
      senderName: user.name,
      senderAvatar: user.avatar,
      type: 'text',
      content: trimmed,
      mentions: mentions || [],
      references: references && references.length > 0 ? references : undefined,
      readBy: [user.id],
      createdAt: new Date().toISOString(),
    };

    // Use synchronous addMessage to avoid async delay / stale-closure issues
    actions.addMessage(newMessage);

    // Persist chat metadata for manual chats
    persistChatUpdate(selectedChat.id, newMessage);
  };

  // ── Confirm / Cancel slash command dialog ──────────────────────────
  const handleConfirmCommand = async () => {
    if (!pendingCommand) return;
    const result = await dispatchSlashCommand(pendingCommand.parsed.rawContent, pendingCommand.ctx);
    if (result) {
      finalizeSlashCommand(result);
    }
    setPendingCommand(null);
  };

  const handleCancelCommand = () => {
    setPendingCommand(null);
  };

  // ── Compute messages for the currently selected chat ───────────────
  const currentChatMessages = useMemo(() => {
    if (!selectedChat) return [];

    // For team chats, use forwarding-aware message lookup (includes legacy ID mapping)
    if (selectedChat.category === 'team') {
      return getMessagesWithForwarding(selectedChat, messages);
    }

    // For DMs and groups, simple chatId filter
    return messages
      .filter(msg => msg.chatId === selectedChat.id)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [selectedChat, messages]);

  // ── Chat selection ─────────────────────────────────────────────────
  const handleChatSelect = useCallback((chat: Chat) => {
    setSelectedChat(chat);
  }, []);

  // ── Create new chat ────────────────────────────────────────────────
  const handleCreateChat = useCallback((chat: Chat) => {
    actions.createChat(chat);
    setSelectedChat(chat);
    setShowNewChatDialog(false);
  }, []);

  // ── Leave chat ─────────────────────────────────────────────────────
  const handleLeaveChat = useCallback((chatId: string) => {
    if (!user) return;
    const chat = chats.find(c => c.id === chatId);
    if (!chat) return;
    const updatedMembers = chat.members.filter(m => m.userId !== user.id);
    actions.updateChat(chatId, { members: updatedMembers });
    if (selectedChat?.id === chatId) {
      const remaining = chats.filter(c => c.id !== chatId);
      setSelectedChat(remaining.length > 0 ? remaining[0] : null);
    }
    showToast('Left chat', 'success');
  }, [user, chats, selectedChat]);

  // ── Handle chat settings update ────────────────────────────────────
  const handleChatSettingsUpdate = useCallback((updatedChat: Chat) => {
    actions.updateChat(updatedChat.id, updatedChat);
    setShowChatSettings(false);
  }, []);

  // ── Handle forwarding toggle ───────────────────────────────────────
  const handleForwardingToggle = useCallback((chatId: string, linkedChatId: string, enabled: boolean) => {
    saveForwardingPreference(chatId, linkedChatId, enabled);
    // Force chat rebuild by updating local state
    setChats(prev => prev.map(c => {
      if (c.id === chatId && c.linkedDeliverableChats) {
        return {
          ...c,
          linkedDeliverableChats: c.linkedDeliverableChats.map(link =>
            link.chatId === linkedChatId ? { ...link, enabled } : link
          ),
        };
      }
      return c;
    }));
    toast.success(enabled ? 'Message forwarding enabled' : 'Message forwarding disabled');
  }, []);

  // ── Deep-link: auto-select chat from approval review navigation ────
  const [scrollToMessageId, setScrollToMessageId] = useState<string | undefined>(undefined);
  const deepLinkConsumedRef = useRef(false);

  useEffect(() => {
    if (!deepLink?.chatId || deepLinkConsumedRef.current || chats.length === 0) return;
    const targetChat = chats.find(c => c.id === deepLink.chatId);
    if (targetChat) {
      setSelectedChat(targetChat);
      if (deepLink.messageId) {
        setScrollToMessageId(deepLink.messageId);
      }
      deepLinkConsumedRef.current = true;
    }
  }, [deepLink, chats]);

  // Clear scrollToMessageId after it's been consumed by ChatWindow
  const handleScrollToMessageConsumed = useCallback(() => {
    setScrollToMessageId(undefined);
  }, []);

  // ── Filter chats by search query ───────────────────────────────────
  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return chats;
    const q = searchQuery.toLowerCase();
    return chats.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q) ||
      c.members.some(m => m.userName.toLowerCase().includes(q))
    );
  }, [chats, searchQuery]);

  if (!user) return null;

  // Show helpful message if no chats/messages are available
  if (chats.length === 0 && messages.length === 0) {
    return (
      <div className="flex h-full items-center justify-center bg-background">
        <div className="text-center max-w-lg p-8">
          <MessageSquare className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
          <h3 className="text-xl mb-2">No Messages Available</h3>
          <p className="text-sm text-muted-foreground mb-6">
            {reactiveStoreChats.length === 0 
              ? "The messaging system failed to initialize. This can happen after a data version update when your browser cache is out of sync."
              : "No chats are available for your account. This may indicate a permissions issue."
            }
          </p>
          <div className="space-y-3">
            <Button
              onClick={() => {
                // Clear all localStorage and reload
                console.log('[MessagingHub] Clearing localStorage and reloading...');
                try {
                  localStorage.clear();
                  window.location.reload();
                } catch (e) {
                  console.error('[MessagingHub] Failed to clear localStorage:', e);
                  window.location.reload();
                }
              }}
              variant="default"
              className="w-full"
            >
              Clear Cache & Reload
            </Button>
            <p className="text-xs text-muted-foreground">
              This will clear your browser's cache and reload the page with fresh data.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-background w-full">
      {/* Sidebar: Chat List */}
      <div className="w-80 border-r border-border flex flex-col bg-card">
        {/* Header */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              <h2 className="text-lg">Messages</h2>
            </div>
            <Button 
              size="sm" 
              onClick={() => setShowNewChatDialog(true)}
              title="New message"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              New
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-8"
            />
          </div>
        </div>

        {/* Chat list */}
        <div className="flex-1 overflow-y-auto">
          <ChatList
            chats={filteredChats}
            selectedChatId={selectedChat?.id}
            onSelectChat={handleChatSelect}
            currentUserId={user.id}
          />
        </div>
      </div>

      {/* Main: Chat Window */}
      <div className="flex-1 flex flex-col">
        {selectedChat ? (
          <ChatWindow
            chat={selectedChat}
            messages={currentChatMessages}
            currentUserId={user.id}
            onSendMessage={handleSendMessage}
            onOpenSettings={() => setShowChatSettings(true)}
            onLeaveChat={handleLeaveChat}
            scrollToMessageId={scrollToMessageId}
            onScrollToMessageConsumed={handleScrollToMessageConsumed}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Select a chat to start messaging</p>
            </div>
          </div>
        )}
      </div>

      {/* Dialogs */}
      <NewChatDialog
        open={showNewChatDialog}
        onOpenChange={setShowNewChatDialog}
        currentUserId={user.id}
        onCreate={handleCreateChat}
      />

      {selectedChat && (
        <ChatSettingsDialog
          open={showChatSettings}
          onOpenChange={setShowChatSettings}
          chat={selectedChat}
          currentUserId={user.id}
          onUpdate={handleChatSettingsUpdate}
          onLeave={() => handleLeaveChat(selectedChat.id)}
        />
      )}

      {/* Slash command confirmation dialog */}
      {pendingCommand && (
        <SlashCommandConfirmDialog
          parsed={pendingCommand.parsed}
          previewResult={pendingCommand.preview}
          currentUserId={user.id}
          onConfirm={handleConfirmCommand}
          onCancel={handleCancelCommand}
        />
      )}
    </div>
  );
}