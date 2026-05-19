import React, { useState, useMemo } from 'react';
import { Users, User, Hash, Lock, Circle, ChevronDown, ChevronRight, Shield, GitFork } from 'lucide-react';
import { Chat, ChatCategory } from '../../types/messaging.types';
import { Badge } from '../ui/badge';
import { formatDistanceToNow } from 'date-fns';

interface ChatListProps {
  chats: Chat[];
  selectedChatId?: string;
  onSelectChat: (chat: Chat) => void;
  currentUserId: string;
}

// Workflow team colors matching the app's team color system
const WORKFLOW_COLORS: Record<string, string> = {
  editing: 'bg-blue-500',
  color: 'bg-purple-500',
  vfx: 'bg-pink-500',
  'sound-design': 'bg-orange-500',
  subtitles: 'bg-cyan-500',
  adr: 'bg-red-500',
  foley: 'bg-emerald-500',
  music: 'bg-violet-500',
  qc: 'bg-green-500',
  delivery: 'bg-indigo-500',
};

function SectionHeader({
  label,
  count,
  unreadCount,
  isOpen,
  onToggle,
}: {
  label: string;
  count: number;
  unreadCount: number;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between px-4 py-2 hover:bg-accent/50 transition-colors sticky top-0 bg-card z-10 border-b border-border"
    >
      <div className="flex items-center gap-2">
        {isOpen ? (
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
        )}
        <span className="text-xs text-muted-foreground uppercase tracking-wider">{label}</span>
        <span className="text-xs text-muted-foreground">({count})</span>
      </div>
      {unreadCount > 0 && (
        <Badge className="h-5 min-w-5 px-1.5 text-xs bg-primary text-primary-foreground">
          {unreadCount > 99 ? '99+' : unreadCount}
        </Badge>
      )}
    </button>
  );
}

function ChatItem({
  chat,
  isSelected,
  currentUserId,
}: {
  chat: Chat;
  isSelected: boolean;
  currentUserId: string;
}) {
  const hasUnread = (chat.unreadCount || 0) > 0;
  const currentUserMember = chat.members.find(m => m.userId === currentUserId);
  const isMuted = currentUserMember?.isMuted || false;
  const isTeam = chat.category === 'team';
  const isDirect = chat.type === 'direct';

  const displayName = isDirect
    ? chat.members.find(m => m.userId !== currentUserId)?.userName || 'Unknown User'
    : chat.name;

  const avatar = (() => {
    if (isDirect) {
      const otherMember = chat.members.find(m => m.userId !== currentUserId);
      if (otherMember?.userAvatar) {
        return (
          <img
            src={otherMember.userAvatar}
            alt={otherMember.userName}
            className="w-full h-full object-cover"
          />
        );
      }
      return <User className="w-5 h-5 text-muted-foreground" />;
    }
    if (chat.avatar) {
      return (
        <img src={chat.avatar} alt={chat.name} className="w-full h-full object-cover" />
      );
    }
    // Team chats get a colored dot for their workflow
    if (isTeam && chat.workflowType) {
      const color = WORKFLOW_COLORS[chat.workflowType] || 'bg-gray-500';
      return (
        <div className="w-full h-full flex items-center justify-center">
          <div className={`w-4 h-4 rounded-full ${color}`} />
        </div>
      );
    }
    return <Users className="w-5 h-5 text-muted-foreground" />;
  })();

  const avatarBg = isDirect
    ? 'bg-blue-100 dark:bg-blue-900/30'
    : isTeam
      ? 'bg-muted'
      : 'bg-purple-100 dark:bg-purple-900/30';

  const formatLastMessageTime = (timestamp: string): string => {
    try {
      return formatDistanceToNow(new Date(timestamp), { addSuffix: true });
    } catch {
      return '';
    }
  };

  const truncateMessage = (content: string, maxLength: number = 50): string => {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  };

  return (
    <div
      className={`
        w-full px-4 py-3 flex items-start gap-3 hover:bg-accent transition-colors text-left cursor-pointer
        ${isSelected ? 'bg-accent' : ''}
        ${hasUnread && !isSelected ? 'bg-accent/30' : ''}
      `}
    >
      {/* Avatar */}
      <div className="relative flex-shrink-0">
        <div
          className={`w-10 h-10 rounded-full overflow-hidden flex items-center justify-center ${avatarBg}`}
        >
          {avatar}
        </div>
        {hasUnread && (
          <div className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary rounded-full flex items-center justify-center">
            <span className="text-[10px] text-primary-foreground">
              {chat.unreadCount! > 9 ? '9+' : chat.unreadCount}
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {isTeam && (
              <Hash className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
            )}
            <span
              className={`text-sm truncate ${hasUnread ? 'text-foreground' : 'text-foreground'}`}
              style={{ fontWeight: hasUnread ? 600 : 500 }}
            >
              {displayName}
            </span>
            {isMuted && <Lock className="w-3 h-3 text-muted-foreground flex-shrink-0" />}
          </div>
          {chat.lastMessage && (
            <span className="text-[11px] text-muted-foreground flex-shrink-0 ml-2">
              {formatLastMessageTime(chat.lastMessage.createdAt)}
            </span>
          )}
        </div>

        {/* Subtitle: member count for groups, role for DMs */}
        {!isDirect && (
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-xs text-muted-foreground">
              {chat.members.length} members
            </span>
            {isTeam && chat.deliverableName && (
              <>
                <span className="text-xs text-muted-foreground">·</span>
                <span className="text-xs text-muted-foreground truncate">
                  {chat.deliverableName}
                </span>
              </>
            )}
          </div>
        )}

        {/* Last message preview */}
        {chat.lastMessage ? (
          <p
            className={`text-xs truncate ${hasUnread ? 'text-foreground' : 'text-muted-foreground'}`}
            style={hasUnread ? { fontWeight: 500 } : undefined}
          >
            {chat.lastMessage.senderId === currentUserId && (
              <span className="text-muted-foreground">You: </span>
            )}
            {truncateMessage(chat.lastMessage.content)}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground italic">No messages yet</p>
        )}

        {/* Workflow badge for team chats */}
        {isTeam && chat.workflowType && (
          <div className="mt-1 flex items-center gap-1.5">
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 capitalize">
              {chat.workflowType.replace('-', ' ')}
            </Badge>
            {chat.forwardingEnabled && (
              <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                <GitFork className="w-3 h-3" />
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ChatList({ chats, selectedChatId, onSelectChat, currentUserId }: ChatListProps) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    team: true,
    group: true,
    direct: true,
  });

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Categorize chats
  const categorized = useMemo(() => {
    const team: Chat[] = [];
    const group: Chat[] = [];
    const direct: Chat[] = [];

    for (const chat of chats) {
      const cat = chat.category || (chat.type === 'direct' ? 'direct' : chat.workflowType ? 'team' : 'group');
      if (cat === 'team') team.push(chat);
      else if (cat === 'direct') direct.push(chat);
      else group.push(chat);
    }

    return { team, group, direct };
  }, [chats]);

  const sectionUnread = (list: Chat[]) => list.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  if (chats.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 text-center text-muted-foreground">
        <Users className="w-12 h-12 mb-3 opacity-50" />
        <p className="text-sm">No conversations yet</p>
        <p className="text-xs mt-1">Start a new chat to get started</p>
      </div>
    );
  }

  const sections: { key: string; label: string; chats: Chat[] }[] = [
    { key: 'team', label: 'Team Chats', chats: categorized.team },
    { key: 'group', label: 'Groups', chats: categorized.group },
    { key: 'direct', label: 'Direct Messages', chats: categorized.direct },
  ];

  return (
    <div className="flex flex-col">
      {sections.map(({ key, label, chats: sectionChats }) => {
        if (sectionChats.length === 0) return null;
        const isOpen = openSections[key] ?? true;

        return (
          <div key={key}>
            <SectionHeader
              label={label}
              count={sectionChats.length}
              unreadCount={sectionUnread(sectionChats)}
              isOpen={isOpen}
              onToggle={() => toggleSection(key)}
            />
            {isOpen && (
              <div className="divide-y divide-border/50">
                {sectionChats.map(chat => (
                  <div key={chat.id} onClick={() => onSelectChat(chat)}>
                    <ChatItem
                      chat={chat}
                      isSelected={chat.id === selectedChatId}
                      currentUserId={currentUserId}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}