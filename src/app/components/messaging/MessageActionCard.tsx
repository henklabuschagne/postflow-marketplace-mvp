import React from 'react';
import { Message, TaskAction, ApprovalAction, DeadlineAction, CommentLinkAction } from '../../types/messaging.types';
import { CheckCircle2, Circle, Clock, AlertCircle, CheckCheck, XCircle, MessageSquare, Calendar, Play, Zap, Eye } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';

interface MessageActionCardProps {
  message: Message;
  currentUserId: string;
  compact?: boolean;
  onTaskStatusChange?: (messageId: string, newStatus: TaskAction['status']) => void;
  onApprovalRespond?: (messageId: string, status: 'approved' | 'rejected' | 'changes-requested', comment?: string) => void;
  onJumpToTimecode?: (timecode: string, timestamp: number) => void;
  onOpenTaskDetail?: (taskAction: TaskAction) => void;
  onOpenApprovalDetail?: (approvalAction: ApprovalAction) => void;
  onOpenDeadlineDetail?: (deadlineAction: DeadlineAction) => void;
  onOpenCommentDetail?: (commentAction: CommentLinkAction) => void;
}

// ── Shared status badge component ────────────────────────────────────
function StatusBadge({ status, compact }: { status: string; compact: boolean }) {
  const statusStyles: Record<string, string> = {
    'completed': 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400 border-green-200 dark:border-green-800',
    'in-progress': 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200 dark:border-blue-800',
    'pending': 'bg-gray-100 text-gray-600 dark:bg-gray-800/40 dark:text-gray-400 border-gray-200 dark:border-gray-700',
    'not-started': 'bg-gray-100 text-gray-600 dark:bg-gray-800/40 dark:text-gray-400 border-gray-200 dark:border-gray-700',
    'cancelled': 'bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400 border-red-200 dark:border-red-800',
    'blocked': 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400 border-orange-200 dark:border-orange-800',
    'approved': 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400 border-green-200 dark:border-green-800',
    'rejected': 'bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400 border-red-200 dark:border-red-800',
    'changes-requested': 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/40 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800',
  };

  const label = status.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('-');

  return (
    <Badge
      variant="outline"
      className={cn(
        "shrink-0 text-[10px] px-1.5 capitalize",
        statusStyles[status] || statusStyles['pending'],
        compact && "text-[9px] px-1"
      )}
    >
      {label}
    </Badge>
  );
}

// ── Type badge colors ────────────────────────────────────────────────
const TYPE_BADGE_STYLES: Record<string, string> = {
  task: 'bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  approval: 'bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 border-teal-200 dark:border-teal-800',
  deadline: 'bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800',
  comment: 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800',
};

// ── Card border accent colors ────────────────────────────────────────
const CARD_BORDER_COLORS: Record<string, string> = {
  task: 'border-l-blue-500',
  approval: 'border-l-teal-500',
  deadline: 'border-l-purple-500',
  comment: 'border-l-indigo-500',
};

// ── Icon background colors ──────────────────────────────────────────
const ICON_BG: Record<string, string> = {
  task: 'bg-blue-500/10',
  'task-completed': 'bg-green-500/10',
  'task-in-progress': 'bg-blue-500/10',
  approval: 'bg-teal-500/10',
  deadline: 'bg-purple-500/10',
  'deadline-urgent': 'bg-yellow-500/10',
  'deadline-past': 'bg-red-500/10',
  comment: 'bg-indigo-500/10',
};

export function MessageActionCard({ 
  message, 
  currentUserId,
  compact = false,
  onTaskStatusChange,
  onApprovalRespond,
  onJumpToTimecode,
  onOpenTaskDetail,
  onOpenApprovalDetail,
  onOpenDeadlineDetail,
  onOpenCommentDetail,
}: MessageActionCardProps) {
  // For 'action' type, render ALL present action cards
  if (message.type === 'action') {
    const actionCards = [
      message.taskAction && 'task',
      message.approvalAction && 'approval',
      message.deadlineAction && 'deadline',
      message.commentLinkAction && 'comment-link',
    ].filter(Boolean) as string[];
    const cardCount = actionCards.length;

    return (
      <div className="mt-2">
        {/* Multi-action header */}
        <div className="flex items-center gap-2 px-1 mb-2">
          <div className="p-1.5 rounded-md bg-amber-500/10">
            <Zap className="size-4 text-amber-600" />
          </div>
          <span className="text-xs text-amber-700 dark:text-amber-400" style={{ fontWeight: 600 }}>
            Multi-Action Item
          </span>
          <span className="text-xs text-muted-foreground">
            ({cardCount} actions)
          </span>
        </div>
        {/* Responsive grid: 2 columns when ≥2 cards, single column on very small widths */}
        <div className={cn(
          "grid gap-2",
          cardCount >= 2 ? "grid-cols-2" : "grid-cols-1"
        )}>
          {message.taskAction && (
            <MessageActionCard
              message={{ ...message, type: 'task' }}
              currentUserId={currentUserId}
              compact={cardCount >= 2}
              onTaskStatusChange={onTaskStatusChange}
              onApprovalRespond={onApprovalRespond}
              onJumpToTimecode={onJumpToTimecode}
              onOpenTaskDetail={onOpenTaskDetail}
            />
          )}
          {message.approvalAction && (
            <MessageActionCard
              message={{ ...message, type: 'approval' }}
              currentUserId={currentUserId}
              compact={cardCount >= 2}
              onTaskStatusChange={onTaskStatusChange}
              onApprovalRespond={onApprovalRespond}
              onJumpToTimecode={onJumpToTimecode}
              onOpenApprovalDetail={onOpenApprovalDetail}
            />
          )}
          {message.deadlineAction && (
            <MessageActionCard
              message={{ ...message, type: 'deadline' }}
              currentUserId={currentUserId}
              compact={cardCount >= 2}
              onTaskStatusChange={onTaskStatusChange}
              onApprovalRespond={onApprovalRespond}
              onJumpToTimecode={onJumpToTimecode}
              onOpenDeadlineDetail={onOpenDeadlineDetail}
            />
          )}
          {message.commentLinkAction && (
            <MessageActionCard
              message={{ ...message, type: 'comment-link' }}
              currentUserId={currentUserId}
              compact={cardCount >= 2}
              onTaskStatusChange={onTaskStatusChange}
              onApprovalRespond={onApprovalRespond}
              onJumpToTimecode={onJumpToTimecode}
              onOpenCommentDetail={onOpenCommentDetail}
            />
          )}
        </div>
      </div>
    );
  }

  // ── Task Card ──────────────────────────────────────────────────────
  if (message.type === 'task' && message.taskAction) {
    const task = message.taskAction;
    const isAssigned = task.assignedTo.includes(currentUserId);
    const isPastDue = task.dueDate && new Date(task.dueDate) < new Date();

    const iconBgKey = task.status === 'completed' ? 'task-completed' : task.status === 'in-progress' ? 'task-in-progress' : 'task';

    return (
      <div className={cn(
        "border rounded-lg bg-card border-l-[3px]",
        CARD_BORDER_COLORS.task,
        compact ? "p-3 mt-0" : "p-4 mt-2",
        task.status === 'completed' && "opacity-75",
        isPastDue && task.status !== 'completed' && "border-red-500/50 border-l-red-500"
      )}>
        {/* Row 1: Icon + Type Badge + Status + Title + Priority */}
        <div className={cn("flex items-start gap-2", compact ? "mb-2" : "gap-3 mb-3")}>
          <div className={cn("rounded-lg shrink-0", compact ? "p-1.5" : "p-2", ICON_BG[iconBgKey])}>
            {task.status === 'completed' ? (
              <CheckCircle2 className={cn(compact ? "size-4" : "size-5", "text-green-600")} />
            ) : task.status === 'in-progress' ? (
              <Circle className={cn(compact ? "size-4" : "size-5", "text-blue-600")} />
            ) : (
              <Circle className={cn(compact ? "size-4" : "size-5", "text-gray-500")} />
            )}
          </div>

          <div className="flex-1 min-w-0">
            {/* Header: badges + title */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge variant="outline" className={cn("shrink-0 text-[10px] px-1.5", TYPE_BADGE_STYLES.task)}>
                Task
              </Badge>
              <StatusBadge status={task.status} compact={compact} />
              {task.priority && (
                <Badge variant={
                  task.priority === 'critical' ? 'destructive' :
                  task.priority === 'high' ? 'default' :
                  'secondary'
                } className="shrink-0 text-[10px] px-1.5">
                  {task.priority}
                </Badge>
              )}
            </div>
            <h4 className={cn("text-foreground mt-1", compact ? "text-sm truncate" : "")} style={{ fontWeight: 500 }}>{task.title}</h4>
            {task.description && !compact && (
              <p className="text-sm text-muted-foreground mt-0.5">{task.description}</p>
            )}

            {/* Row 2: Metadata */}
            <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", compact ? "mt-1.5" : "mt-2")}>
              {task.workflowType && (
                <span className="capitalize">{task.workflowType.replace('-', ' ')}</span>
              )}
              {task.dueDate && (
                <span className={cn(
                  "flex items-center gap-1",
                  isPastDue && task.status !== 'completed' && "text-red-600"
                )}>
                  <Calendar className="size-3" />
                  {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              )}
              {!compact && (
                <span>{task.assignedToNames.join(', ')}</span>
              )}
              {task.linkedToTimecode && (
                <button
                  onClick={() => onJumpToTimecode?.(task.linkedToTimecode!, 0)}
                  className="flex items-center gap-1 text-blue-600 hover:underline"
                >
                  <Play className="size-3" />
                  <span>{task.linkedToTimecode}</span>
                </button>
              )}
            </div>

            {task.status === 'completed' && task.completedBy && !compact && (
              <div className="flex items-center gap-1 mt-2 text-xs text-green-600">
                <CheckCircle2 className="size-3" />
                <span>Completed {task.completedAt && `on ${new Date(task.completedAt).toLocaleDateString()}`}</span>
              </div>
            )}

            {/* Row 3: Buttons — always same layout */}
            <div className={cn("flex flex-wrap items-center gap-1.5 border-t border-border/50", compact ? "mt-2 pt-2" : "mt-3 pt-3")}>
              {isAssigned && task.status !== 'completed' && (
                <>
                  {task.status === 'pending' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className={cn("h-7 text-xs px-2.5")}
                      onClick={() => onTaskStatusChange?.(message.id, 'in-progress')}
                    >
                      <Play className="size-3 mr-1" />
                      Start
                    </Button>
                  )}
                  {task.status === 'in-progress' && (
                    <Button
                      size="sm"
                      className={cn("h-7 text-xs px-2.5")}
                      onClick={() => onTaskStatusChange?.(message.id, 'completed')}
                    >
                      <CheckCircle2 className="size-3 mr-1" />
                      Complete
                    </Button>
                  )}
                </>
              )}
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs px-2.5"
                onClick={() => onOpenTaskDetail?.(task)}
              >
                <Eye className="size-3 mr-1" />
                {compact ? 'View' : 'View Task'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Approval Card ──────────────────────────────────────────────────
  if (message.type === 'approval' && message.approvalAction) {
    const approval = message.approvalAction;
    const currentUserApproval = approval.approvers.find(a => a.userId === currentUserId);
    const isPending = currentUserApproval && currentUserApproval.status === 'pending';
    const hasAnyPending = approval.approvers.some(a => a.status === 'pending');
    const approvedCount = approval.approvers.filter(a => a.status === 'approved').length;
    const totalApprovers = approval.approvers.length;
    const overallStatus = approvedCount === totalApprovers ? 'approved' :
      approval.approvers.some(a => a.status === 'rejected') ? 'rejected' :
      approval.approvers.some(a => a.status === 'changes-requested') ? 'changes-requested' : 'pending';

    return (
      <div className={cn(
        "border rounded-lg bg-card border-l-[3px]",
        CARD_BORDER_COLORS.approval,
        compact ? "p-3 mt-0" : "p-4 mt-2"
      )}>
        <div className={cn("flex items-start gap-2", compact ? "mb-2" : "gap-3 mb-3")}>
          <div className={cn("rounded-lg shrink-0", compact ? "p-1.5" : "p-2", ICON_BG.approval)}>
            <CheckCheck className={cn(compact ? "size-4" : "size-5", "text-teal-600")} />
          </div>

          <div className="flex-1 min-w-0">
            {/* Header: badges + title */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge variant="outline" className={cn("shrink-0 text-[10px] px-1.5", TYPE_BADGE_STYLES.approval)}>
                Approval
              </Badge>
              <StatusBadge status={overallStatus} compact={compact} />
              <Badge variant="secondary" className={cn("text-[10px] px-1.5")}>
                {approvedCount}/{totalApprovers}
              </Badge>
            </div>
            <h4 className={cn("text-foreground mt-1", compact ? "text-sm truncate" : "")} style={{ fontWeight: 500 }}>{approval.title}</h4>
            {approval.description && !compact && (
              <p className="text-sm text-muted-foreground mt-0.5">{approval.description}</p>
            )}

            {/* Metadata */}
            <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", compact ? "mt-1.5" : "mt-2")}>
              {approval.workflowType && (
                <span className="capitalize">{approval.workflowType.replace('-', ' ')}</span>
              )}
              {approval.dueDate && (
                <span className="flex items-center gap-1">
                  <Calendar className="size-3" />
                  {new Date(approval.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              )}
              {!compact && approval.requestedFromNames && (
                <span>{approval.requestedFromNames.join(', ')}</span>
              )}
              {approval.linkedToTimecode && !compact && (
                <button
                  onClick={() => onJumpToTimecode?.(approval.linkedToTimecode!, 0)}
                  className="flex items-center gap-1 text-blue-600 hover:underline"
                >
                  <Play className="size-3" />
                  <span>{approval.linkedToTimecode}</span>
                </button>
              )}
            </div>

            {/* Approvers Status */}
            {compact ? (
              <div className="flex items-center gap-1.5 mt-2">
                {approval.approvers.map(approver => (
                  <div key={approver.userId} className="flex items-center gap-1" title={`${approver.userName}: ${approver.status}`}>
                    <div className={cn(
                      "size-2 rounded-full",
                      approver.status === 'approved' ? "bg-green-500" :
                      approver.status === 'rejected' ? "bg-red-500" :
                      approver.status === 'changes-requested' ? "bg-yellow-500" :
                      "bg-gray-400"
                    )} />
                    <span className="text-xs text-muted-foreground">{approver.userName.split(' ')[0]}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-2 space-y-1.5">
                {approval.approvers.map(approver => (
                  <div key={approver.userId} className="flex items-center justify-between text-sm p-2 rounded bg-muted/30">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        "size-2 rounded-full",
                        approver.status === 'approved' ? "bg-green-500" :
                        approver.status === 'rejected' ? "bg-red-500" :
                        approver.status === 'changes-requested' ? "bg-yellow-500" :
                        "bg-gray-400"
                      )} />
                      <span className="font-medium">{approver.userName}</span>
                      {approver.status === 'approved' && <CheckCircle2 className="size-4 text-green-600" />}
                      {approver.status === 'rejected' && <XCircle className="size-4 text-red-600" />}
                      {approver.status === 'changes-requested' && <AlertCircle className="size-4 text-yellow-600" />}
                      {approver.status === 'pending' && <Clock className="size-4 text-gray-400" />}
                    </div>
                    <span className="text-xs text-muted-foreground capitalize">{approver.status.replace('-', ' ')}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Buttons */}
            <div className={cn("flex flex-wrap items-center gap-1.5 border-t border-border/50", compact ? "mt-2 pt-2" : "mt-3 pt-3")}>
              {hasAnyPending && (
                <>
                  <Button
                    size="sm"
                    onClick={() => onApprovalRespond?.(message.id, 'approved')}
                    className="h-7 text-xs px-2.5 bg-green-600 hover:bg-green-700"
                  >
                    <CheckCircle2 className="size-3 mr-1" />
                    Approve
                  </Button>
                  {!compact && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs px-2.5"
                      onClick={() => onApprovalRespond?.(message.id, 'changes-requested')}
                    >
                      <AlertCircle className="size-3 mr-1" />
                      Changes
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onApprovalRespond?.(message.id, 'rejected')}
                    className="h-7 text-xs px-2.5 border-red-500/50 text-red-600 hover:bg-red-50"
                  >
                    <XCircle className="size-3 mr-1" />
                    Reject
                  </Button>
                </>
              )}
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs px-2.5"
                onClick={() => onOpenApprovalDetail?.(approval)}
              >
                <Eye className="size-3 mr-1" />
                {compact ? 'View' : 'View Approval'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Deadline Card ──────────────────────────────────────────────────
  if (message.type === 'deadline' && message.deadlineAction) {
    const deadline = message.deadlineAction;
    const daysUntil = Math.ceil((new Date(deadline.dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    const isUrgent = daysUntil <= 7 && daysUntil >= 0;
    const isPast = daysUntil < 0;
    const deadlineStatus = isPast ? 'blocked' : 'not-started';

    const iconBgKey = isPast ? 'deadline-past' : isUrgent ? 'deadline-urgent' : 'deadline';

    return (
      <div className={cn(
        "border rounded-lg bg-card border-l-[3px]",
        CARD_BORDER_COLORS.deadline,
        compact ? "p-3 mt-0" : "p-4 mt-2",
        isUrgent && "border-l-yellow-500",
        isPast && "border-l-red-500"
      )}>
        <div className={cn("flex items-start gap-2", compact ? "" : "gap-3")}>
          <div className={cn("rounded-lg shrink-0", compact ? "p-1.5" : "p-2", ICON_BG[iconBgKey])}>
            <Calendar className={cn(
              compact ? "size-4" : "size-5",
              isPast ? "text-red-600" :
              isUrgent ? "text-yellow-600" :
              "text-purple-600"
            )} />
          </div>

          <div className="flex-1 min-w-0">
            {/* Header: badges + title */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge variant="outline" className={cn("shrink-0 text-[10px] px-1.5", TYPE_BADGE_STYLES.deadline)}>
                Deadline
              </Badge>
              <StatusBadge status={deadlineStatus} compact={compact} />
              {deadline.milestone && !compact && (
                <Badge variant="secondary" className="text-[10px] px-1.5">{deadline.milestone}</Badge>
              )}
            </div>
            <h4 className={cn("text-foreground mt-1", compact ? "text-sm truncate" : "")} style={{ fontWeight: 500 }}>{deadline.title}</h4>
            {deadline.description && !compact && (
              <p className="text-sm text-muted-foreground mt-0.5">{deadline.description}</p>
            )}

            {/* Metadata */}
            <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", compact ? "mt-1.5" : "mt-2")}>
              {deadline.workflowType && (
                <span className="capitalize">{deadline.workflowType.replace('-', ' ')}</span>
              )}
              <span className={cn(
                "flex items-center gap-1",
                isPast ? "text-red-600" : isUrgent ? "text-yellow-600" : ""
              )}>
                <Calendar className="size-3" />
                {new Date(deadline.dueDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  ...(compact ? {} : { year: 'numeric' })
                })}
                {!compact && !isPast && daysUntil >= 0 && (
                  <span className="ml-0.5">({daysUntil}d)</span>
                )}
                {isPast && <span className="ml-0.5">(OVERDUE)</span>}
              </span>
              {deadline.assignedToNames && deadline.assignedToNames.length > 0 && !compact && (
                <span>{deadline.assignedToNames.join(', ')}</span>
              )}
            </div>

            {/* Buttons */}
            <div className={cn("flex flex-wrap items-center gap-1.5 border-t border-border/50", compact ? "mt-2 pt-2" : "mt-3 pt-3")}>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs px-2.5"
                onClick={() => onOpenDeadlineDetail?.(deadline)}
              >
                <Eye className="size-3 mr-1" />
                {compact ? 'View' : 'View Deadline'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Comment Link Card ──────────────────────────────────────────────
  if (message.type === 'comment-link' && message.commentLinkAction) {
    const comment = message.commentLinkAction;

    return (
      <div className={cn(
        "border rounded-lg bg-card border-l-[3px]",
        CARD_BORDER_COLORS.comment,
        compact ? "p-3 mt-0" : "p-4 mt-2"
      )}>
        <div className={cn("flex items-start gap-2", compact ? "" : "gap-3")}>
          <div className={cn("rounded-lg shrink-0", compact ? "p-1.5" : "p-2", ICON_BG.comment)}>
            <MessageSquare className={cn(compact ? "size-4" : "size-5", "text-indigo-600")} />
          </div>

          <div className="flex-1 min-w-0">
            {/* Header: badges + title */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge variant="outline" className={cn("shrink-0 text-[10px] px-1.5", TYPE_BADGE_STYLES.comment)}>
                Comment
              </Badge>
              {!compact && comment.workflowType && (
                <Badge variant="secondary" className="text-[10px] px-1.5 capitalize">
                  {comment.workflowType.replace('-', ' ')}
                </Badge>
              )}
            </div>
            <h4 className={cn("text-foreground mt-1", compact ? "text-sm truncate" : "")} style={{ fontWeight: 500 }}>
              {comment.authorName}'s Comment
            </h4>

            {/* Quote block */}
            <div className={cn(
              "rounded border-l-[3px] border-indigo-400",
              compact ? "p-2 mt-1.5 bg-indigo-50/50 dark:bg-indigo-950/20" : "p-3 mt-2 bg-indigo-50/50 dark:bg-indigo-950/20"
            )}>
              <p className={cn("text-foreground italic", compact ? "text-xs line-clamp-2" : "text-sm")}>
                "{comment.content}"
              </p>
              <div className={cn("flex items-center justify-between", compact ? "mt-1" : "mt-1.5")}>
                <span className="text-xs text-muted-foreground">
                  — {comment.authorName}
                </span>
                <button
                  onClick={() => onJumpToTimecode?.(comment.timecode, comment.timestamp)}
                  className="flex items-center gap-1 text-xs text-blue-600 hover:underline"
                >
                  <Play className="size-3" />
                  <span>{comment.timecode}</span>
                </button>
              </div>
            </div>

            {/* Buttons */}
            <div className={cn("flex flex-wrap items-center gap-1.5 border-t border-border/50", compact ? "mt-2 pt-2" : "mt-3 pt-3")}>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs px-2.5"
                onClick={() => onJumpToTimecode?.(comment.timecode, comment.timestamp)}
              >
                <Play className="size-3 mr-1" />
                {compact ? 'Jump' : 'Jump to Timecode'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}