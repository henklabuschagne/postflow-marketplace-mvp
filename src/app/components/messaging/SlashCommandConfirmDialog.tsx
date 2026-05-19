import React from 'react';
import { X, Send, CheckSquare, CheckCircle2, Calendar, MessageSquare, Zap } from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { MessageActionCard } from './MessageActionCard';
import type { MessageActionResult } from '../../lib/messagingActions';
import type { ParsedSlashCommand } from '../../lib/messagingActions';

interface SlashCommandConfirmDialogProps {
  parsed: ParsedSlashCommand;
  previewResult: MessageActionResult;
  currentUserId: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const TYPE_META: Record<string, { icon: React.ElementType; label: string; color: string; bg: string }> = {
  task: { icon: CheckSquare, label: 'Create Task', color: 'text-blue-600', bg: 'bg-blue-500/10' },
  approval: { icon: CheckCircle2, label: 'Request Approval', color: 'text-green-600', bg: 'bg-green-500/10' },
  deadline: { icon: Calendar, label: 'Set Deadline', color: 'text-purple-600', bg: 'bg-purple-500/10' },
  'comment-link': { icon: MessageSquare, label: 'Link Comment', color: 'text-indigo-600', bg: 'bg-indigo-500/10' },
  action: { icon: Zap, label: 'Multi-Action', color: 'text-amber-600', bg: 'bg-amber-500/10' },
};

export function SlashCommandConfirmDialog({
  parsed,
  previewResult,
  currentUserId,
  onConfirm,
  onCancel,
}: SlashCommandConfirmDialogProps) {
  const meta = TYPE_META[parsed.type] || TYPE_META.task;
  const Icon = meta.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${meta.bg}`}>
              <Icon className={`size-5 ${meta.color}`} />
            </div>
            <div>
              <h3 className="text-foreground" style={{ fontWeight: 600 }}>
                {meta.label}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Review before sending
              </p>
            </div>
          </div>
          <button
            onClick={onCancel}
            className="p-1.5 rounded-md hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Summary Info */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground" style={{ fontWeight: 500 }}>Title:</span>
              <span className="text-foreground">{parsed.title}</span>
            </div>

            {parsed.mentionedUserNames.length > 0 && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground" style={{ fontWeight: 500 }}>
                  {parsed.type === 'approval' ? 'Reviewers:' : 'Assigned to:'}
                </span>
                <div className="flex gap-1 flex-wrap">
                  {parsed.mentionedUserNames.map(name => (
                    <Badge key={name} variant="secondary" className="text-xs">{name}</Badge>
                  ))}
                </div>
              </div>
            )}

            {parsed.dueDate && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground" style={{ fontWeight: 500 }}>Due:</span>
                <span className="text-foreground">
                  {new Date(parsed.dueDate).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
            )}

            {parsed.priority && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground" style={{ fontWeight: 500 }}>Priority:</span>
                <Badge
                  variant={parsed.priority === 'critical' ? 'destructive' : parsed.priority === 'high' ? 'default' : 'secondary'}
                >
                  {parsed.priority}
                </Badge>
              </div>
            )}

            {parsed.timecode && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground" style={{ fontWeight: 500 }}>Timecode:</span>
                <code className="bg-muted px-1.5 py-0.5 rounded text-xs">{parsed.timecode}</code>
              </div>
            )}

            {parsed.workflowType && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground" style={{ fontWeight: 500 }}>Workflow:</span>
                <Badge variant="outline">{parsed.workflowType.replace('-', ' ')}</Badge>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-border" />

          {/* Preview Label */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground uppercase tracking-wider" style={{ fontWeight: 600 }}>
              Message Preview
            </span>
            {parsed.type === 'action' && (
              <Badge variant="outline" className="text-[10px]">4 actions</Badge>
            )}
          </div>

          {/* Action Card Preview */}
          <div className="bg-muted/30 rounded-lg p-3 border border-border/50">
            <MessageActionCard
              message={previewResult.message}
              currentUserId={currentUserId}
            />
          </div>

          {/* Cross-domain effects notice */}
          <div className="bg-blue-500/5 border border-blue-500/20 rounded-lg p-3">
            <p className="text-xs text-blue-700 dark:text-blue-400" style={{ fontWeight: 500 }}>
              This will also:
            </p>
            <ul className="text-xs text-blue-600/80 dark:text-blue-400/80 mt-1 space-y-0.5 list-disc list-inside">
              {(parsed.type === 'task' || parsed.type === 'action') && (
                <li>Create a schedule task</li>
              )}
              {(parsed.type === 'approval' || parsed.type === 'action') && (
                <li>Create an approval request</li>
              )}
              {(parsed.type === 'deadline' || parsed.type === 'action') && (
                <li>Add a milestone to the schedule</li>
              )}
              <li>Add to the activity log</li>
              {parsed.mentionedUserIds.length > 0 && (
                <li>Send notifications to mentioned users</li>
              )}
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-border bg-muted/20">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={onConfirm}>
            <Send className="size-4 mr-2" />
            Send
          </Button>
        </div>
      </div>
    </div>
  );
}
