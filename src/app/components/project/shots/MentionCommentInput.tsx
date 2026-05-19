/**
 * MentionCommentInput — Textarea with @mention autocomplete and timecode insertion.
 * Used in ShotDetailPanel's Comments tab.
 *
 * Triggers:
 *   @  → shows team member autocomplete dropdown
 *   TC button → inserts a timecode placeholder at cursor
 */

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Send, Clock, AtSign, User } from 'lucide-react';
import { Button } from '../../ui/button';

// ─── Types ───────────────────────────────────────────────────────────

export interface MentionableMember {
  id: string;
  name: string;
  role: string;
  avatar?: string;
  color?: string;
}

interface MentionCommentInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  members: MentionableMember[];
  submitLabel?: string;
  compact?: boolean;
  /** Frame range for timecode insertion context */
  frameStart?: number;
  frameEnd?: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────

function framesToTimecode(frame: number, fps: number = 24): string {
  const totalSeconds = frame / fps;
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  const f = frame % fps;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
}

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function nameToHue(name: string): number {
  return name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
}

// ─── Component ───────────────────────────────────────────────────────

export function MentionCommentInput({
  value,
  onChange,
  onSubmit,
  placeholder = 'Add a comment...',
  members,
  submitLabel = 'Comment',
  compact = false,
  frameStart,
  frameEnd,
}: MentionCommentInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Mention autocomplete state
  const [showMentions, setShowMentions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionIndex, setMentionIndex] = useState(0);
  const [mentionTriggerPos, setMentionTriggerPos] = useState<number>(-1);
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  // Filtered members
  const filteredMembers = useMemo(() => {
    if (!mentionQuery) return members.slice(0, 8);
    const q = mentionQuery.toLowerCase();
    return members
      .filter(m => m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q))
      .slice(0, 8);
  }, [members, mentionQuery]);

  // Reset selection when query changes
  useEffect(() => {
    setMentionIndex(0);
  }, [mentionQuery]);

  // ── Detect @ trigger ──────────────────────────────────

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    onChange(newValue);

    const cursorPos = e.target.selectionStart;
    const textBeforeCursor = newValue.slice(0, cursorPos);

    // Check for @ mention trigger
    const mentionMatch = textBeforeCursor.match(/@(\w*)$/);
    if (mentionMatch) {
      setMentionQuery(mentionMatch[1]);
      setMentionTriggerPos(cursorPos - mentionMatch[0].length);
      setShowMentions(true);

      // Position dropdown relative to textarea
      if (textareaRef.current) {
        const ta = textareaRef.current;
        const rect = ta.getBoundingClientRect();
        // Approximate character position — place dropdown below textarea
        setDropdownPosition({
          top: rect.height + 4,
          left: 0,
        });
      }
    } else {
      setShowMentions(false);
    }
  }, [onChange]);

  // ── Select mention ────────────────────────────────────

  const selectMention = useCallback((member: MentionableMember) => {
    const before = value.slice(0, mentionTriggerPos);
    const after = value.slice(textareaRef.current?.selectionStart ?? value.length);
    const newValue = `${before}@${member.name} ${after}`;
    onChange(newValue);
    setShowMentions(false);
    setMentionQuery('');

    // Restore focus and cursor
    requestAnimationFrame(() => {
      if (textareaRef.current) {
        const newCursorPos = before.length + member.name.length + 2; // @ + name + space
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
      }
    });
  }, [value, mentionTriggerPos, onChange]);

  // ── Keyboard navigation ───────────────────────────────

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (showMentions && filteredMembers.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIndex(prev => Math.min(prev + 1, filteredMembers.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIndex(prev => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        selectMention(filteredMembers[mentionIndex]);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setShowMentions(false);
      }
      return;
    }

    // Submit on Cmd/Ctrl+Enter
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onSubmit();
    }
  }, [showMentions, filteredMembers, mentionIndex, selectMention, onSubmit]);

  // ── Insert timecode ───────────────────────────────────

  const insertTimecode = useCallback(() => {
    if (!textareaRef.current) return;
    const ta = textareaRef.current;
    const cursorPos = ta.selectionStart;
    // Use mid-frame of the shot as default timecode
    const midFrame = frameStart !== undefined && frameEnd !== undefined
      ? Math.floor((frameStart + frameEnd) / 2)
      : 0;
    const tc = framesToTimecode(midFrame);
    const before = value.slice(0, cursorPos);
    const after = value.slice(cursorPos);
    const newValue = `${before}[TC:${tc}] ${after}`;
    onChange(newValue);
    requestAnimationFrame(() => {
      const newPos = before.length + tc.length + 6; // [TC:...] + space
      ta.focus();
      ta.setSelectionRange(newPos, newPos);
    });
  }, [value, onChange, frameStart, frameEnd]);

  // ── Close dropdown on outside click ───────────────────

  useEffect(() => {
    if (!showMentions) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
          textareaRef.current && !textareaRef.current.contains(e.target as Node)) {
        setShowMentions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showMentions]);

  // ── Render ────────────────────────────────────────────

  return (
    <div className="relative border rounded-lg bg-muted/20">
      <div className="p-3 space-y-2">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={`w-full text-sm bg-transparent resize-none outline-none placeholder:text-muted-foreground ${
            compact ? 'min-h-[40px]' : 'min-h-[60px]'
          }`}
          rows={compact ? 1 : 2}
        />
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              title="Insert @mention"
              onClick={() => {
                if (textareaRef.current) {
                  const cursorPos = textareaRef.current.selectionStart;
                  const before = value.slice(0, cursorPos);
                  const after = value.slice(cursorPos);
                  const newValue = `${before}@${after}`;
                  onChange(newValue);
                  requestAnimationFrame(() => {
                    textareaRef.current?.focus();
                    const newPos = cursorPos + 1;
                    textareaRef.current?.setSelectionRange(newPos, newPos);
                    // Trigger mention detection
                    setMentionQuery('');
                    setMentionTriggerPos(cursorPos);
                    setShowMentions(true);
                    if (textareaRef.current) {
                      setDropdownPosition({
                        top: textareaRef.current.getBoundingClientRect().height + 4,
                        left: 0,
                      });
                    }
                  });
                }
              }}
            >
              <AtSign className="w-3.5 h-3.5 text-muted-foreground" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              title="Insert timecode"
              onClick={insertTimecode}
            >
              <Clock className="w-3.5 h-3.5 text-muted-foreground" />
            </Button>
            <span className="text-[9px] text-muted-foreground ml-1">
              @ to mention &middot; {compact ? '' : 'Ctrl+Enter to send'}
            </span>
          </div>
          <Button
            size="sm"
            className="h-7 text-xs"
            disabled={!value.trim()}
            onClick={onSubmit}
          >
            <Send className="w-3 h-3 mr-1" />
            {submitLabel}
          </Button>
        </div>
      </div>

      {/* Mention autocomplete dropdown */}
      {showMentions && filteredMembers.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute z-50 w-full max-w-[280px] bg-popover border border-border rounded-lg shadow-lg overflow-hidden"
          style={{ top: dropdownPosition.top, left: dropdownPosition.left }}
        >
          <div className="px-3 py-1.5 text-[10px] text-muted-foreground border-b border-border bg-muted/30">
            Team members {mentionQuery && `matching "${mentionQuery}"`}
          </div>
          <div className="max-h-48 overflow-y-auto">
            {filteredMembers.map((member, i) => {
              const hue = member.color ? undefined : nameToHue(member.name);
              return (
                <button
                  key={member.id}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                    i === mentionIndex ? 'bg-accent' : 'hover:bg-accent/50'
                  }`}
                  onClick={() => selectMention(member)}
                  onMouseEnter={() => setMentionIndex(i)}
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[9px] text-white shrink-0"
                    style={{
                      backgroundColor: member.color || `hsl(${hue}, 55%, 50%)`,
                      fontWeight: 600,
                    }}
                  >
                    {member.avatar || getInitials(member.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate" style={{ fontWeight: 500 }}>{member.name}</div>
                    <div className="text-[10px] text-muted-foreground truncate">{member.role}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
