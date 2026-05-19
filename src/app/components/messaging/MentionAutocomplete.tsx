import React, { useEffect, useRef } from 'react';
import { User } from 'lucide-react';
import { ChatMember } from '../../types/messaging.types';

interface MentionAutocompleteProps {
  members: ChatMember[];
  query: string;
  onSelect: (member: ChatMember) => void;
}

export function MentionAutocomplete({
  members,
  query,
  onSelect,
}: MentionAutocompleteProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = React.useState(0);

  // Filter members based on query
  const filteredMembers = members.filter(
    (member) =>
      member.userName.toLowerCase().includes(query.toLowerCase()) ||
      member.userRole?.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < filteredMembers.length - 1 ? prev + 1 : prev
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === 'Enter' && filteredMembers.length > 0) {
        e.preventDefault();
        onSelect(filteredMembers[selectedIndex]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredMembers, selectedIndex, onSelect]);

  if (filteredMembers.length === 0) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="w-64 bg-popover border border-border rounded-lg shadow-lg overflow-hidden"
    >
      <div className="max-h-64 overflow-y-auto">
        {filteredMembers.map((member, index) => (
          <button
            key={member.userId}
            className={`w-full flex items-center gap-3 px-4 py-2 hover:bg-accent transition-colors ${
              index === selectedIndex ? 'bg-accent' : ''
            }`}
            onClick={() => onSelect(member)}
            onMouseEnter={() => setSelectedIndex(index)}
          >
            {member.userAvatar ? (
              <img
                src={member.userAvatar}
                alt={member.userName}
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                <User className="w-4 h-4 text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 text-left">
              <div className="text-sm font-medium">{member.userName}</div>
              {member.userRole && (
                <div className="text-xs text-muted-foreground">
                  {member.userRole}
                </div>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}