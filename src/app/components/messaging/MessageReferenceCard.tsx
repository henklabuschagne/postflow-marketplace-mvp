import React, { useState } from 'react';
import {
  CheckSquare,
  CheckCircle2,
  Calendar,
  MessageSquare,
  FileText,
  AlertCircle,
  Eye,
  Play,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { cn } from '../../lib/utils';
import { ReferenceItem, ReferenceType } from './ReferenceAutocomplete';

interface MessageReferenceCardProps {
  reference: {
    id: string;
    type: ReferenceType;
    title: string;
    description?: string;
    status?: string;
    timecode?: string;
    thumbnailUrl?: string;
    workflow?: string;
    dueDate?: string;
  };
  compact?: boolean;
  onJump: (reference: ReferenceItem) => void;
}

const REFERENCE_ICONS: Record<ReferenceType, React.ElementType> = {
  task: CheckSquare,
  approval: CheckCircle2,
  deadline: Calendar,
  comment: MessageSquare,
  review: FileText,
  'qc-issue': AlertCircle,
};

// ── Consistent type badge colors (matching MessageActionCard) ────────
const TYPE_BADGE_STYLES: Record<ReferenceType, string> = {
  task: 'bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  approval: 'bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-400 border-teal-200 dark:border-teal-800',
  deadline: 'bg-purple-50 dark:bg-purple-950/30 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800',
  comment: 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800',
  review: 'bg-orange-50 dark:bg-orange-950/30 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-800',
  'qc-issue': 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800',
};

const CARD_BORDER_COLORS: Record<ReferenceType, string> = {
  task: 'border-l-blue-500',
  approval: 'border-l-teal-500',
  deadline: 'border-l-purple-500',
  comment: 'border-l-indigo-500',
  review: 'border-l-orange-500',
  'qc-issue': 'border-l-red-500',
};

const ICON_BG: Record<ReferenceType, string> = {
  task: 'bg-blue-500/10',
  approval: 'bg-teal-500/10',
  deadline: 'bg-purple-500/10',
  comment: 'bg-indigo-500/10',
  review: 'bg-orange-500/10',
  'qc-issue': 'bg-red-500/10',
};

const ICON_COLORS: Record<ReferenceType, string> = {
  task: 'text-blue-600',
  approval: 'text-teal-600',
  deadline: 'text-purple-600',
  comment: 'text-indigo-600',
  review: 'text-orange-600',
  'qc-issue': 'text-red-600',
};

// Status badge styles (same as MessageActionCard)
const STATUS_STYLES: Record<string, string> = {
  'completed': 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400 border-green-200 dark:border-green-800',
  'in-progress': 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  'in_progress': 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  'pending': 'bg-gray-100 text-gray-600 dark:bg-gray-800/40 dark:text-gray-400 border-gray-200 dark:border-gray-700',
  'not-started': 'bg-gray-100 text-gray-600 dark:bg-gray-800/40 dark:text-gray-400 border-gray-200 dark:border-gray-700',
  'open': 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  'resolved': 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400 border-green-200 dark:border-green-800',
  'approved': 'bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400 border-green-200 dark:border-green-800',
  'rejected': 'bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400 border-red-200 dark:border-red-800',
  'blocked': 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-400 border-orange-200 dark:border-orange-800',
};

// Contextual button labels
const JUMP_LABELS: Record<ReferenceType, string> = {
  task: 'View Task',
  approval: 'View Approval',
  deadline: 'View Deadline',
  comment: 'Jump to Comment',
  review: 'View Review',
  'qc-issue': 'View QC Issue',
};

const JUMP_ICONS: Record<ReferenceType, React.ElementType> = {
  task: Eye,
  approval: Eye,
  deadline: Eye,
  comment: Play,
  review: Eye,
  'qc-issue': Eye,
};

export function MessageReferenceCard({ reference, compact = false, onJump }: MessageReferenceCardProps) {
  const Icon = REFERENCE_ICONS[reference.type];
  const iconColor = ICON_COLORS[reference.type];
  const hasThumbnail = !!reference.thumbnailUrl && !!reference.timecode;
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const jumpLabel = JUMP_LABELS[reference.type] || 'View';
  const JumpIcon = JUMP_ICONS[reference.type] || Eye;

  // Reference has a video thumbnail — show a richer card
  if (hasThumbnail && !imgError) {
    return (
      <div
        className={cn(
          'border rounded-lg overflow-hidden mt-2 max-w-md cursor-pointer group border-l-[3px]',
          CARD_BORDER_COLORS[reference.type],
          'bg-card',
        )}
        onClick={() => onJump(reference)}
      >
        {/* Thumbnail with timecode overlay */}
        <div className="relative w-full aspect-video bg-black">
          <img
            src={reference.thumbnailUrl}
            alt={reference.title}
            className={cn(
              'w-full h-full object-cover transition-opacity duration-300',
              imgLoaded ? 'opacity-100' : 'opacity-0',
            )}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgError(true)}
          />

          {/* Loading placeholder */}
          {!imgLoaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-muted">
              <Play className="w-8 h-8 text-muted-foreground animate-pulse" />
            </div>
          )}

          {/* Dark gradient overlay at bottom */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

          {/* Play button overlay */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
              <Play className="w-5 h-5 text-gray-900 ml-0.5" />
            </div>
          </div>

          {/* Timecode badge — bottom-left */}
          <div className="absolute bottom-2 left-2 flex items-center gap-1.5">
            <div className="bg-black/80 backdrop-blur-sm text-white text-xs font-mono px-2 py-1 rounded flex items-center gap-1.5">
              <Play className="w-3 h-3" />
              {reference.timecode}
            </div>
          </div>

          {/* Type badge — top-right */}
          <div className="absolute top-2 right-2">
            <div className="flex items-center gap-1 text-xs px-2 py-1 rounded backdrop-blur-sm bg-black/50 text-white">
              <Icon className="w-3 h-3" />
              <span className="capitalize">{reference.type.replace('-', ' ')}</span>
            </div>
          </div>
        </div>

        {/* Info section below thumbnail */}
        <div className="p-3">
          <div className="flex items-center gap-1.5 flex-wrap mb-1">
            <Badge variant="outline" className={cn("text-[10px] px-1.5", TYPE_BADGE_STYLES[reference.type])}>
              {reference.type.replace('-', ' ')}
            </Badge>
            {reference.status && (
              <Badge variant="outline" className={cn("text-[10px] px-1.5 capitalize", STATUS_STYLES[reference.status] || STATUS_STYLES.pending)}>
                {reference.status.replace('-', ' ')}
              </Badge>
            )}
          </div>
          <h4 className="text-sm truncate mt-0.5" style={{ fontWeight: 500 }}>{reference.title}</h4>

          {reference.description && (
            <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
              {reference.description}
            </p>
          )}

          <div className="flex items-center gap-x-3 mt-1.5 text-xs text-muted-foreground">
            {reference.workflow && (
              <span className="capitalize">{reference.workflow.replace('-', ' ')}</span>
            )}
            {reference.dueDate && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {new Date(reference.dueDate + 'T12:00:00').toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 border-t border-border/50 mt-2 pt-2">
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs px-2.5"
              onClick={(e) => {
                e.stopPropagation();
                onJump(reference);
              }}
            >
              <JumpIcon className="w-3 h-3 mr-1" />
              {jumpLabel}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ── Standard card (no thumbnail) — consistent template ─────────────
  return (
    <div className={cn(
      "border rounded-lg bg-card border-l-[3px] max-w-md",
      CARD_BORDER_COLORS[reference.type],
      compact ? "p-2 mt-0" : "p-3 mt-2",
    )}>
      <div className={cn("flex items-start", compact ? "gap-2" : "gap-3")}>
        <div className={cn("rounded-lg shrink-0", compact ? "p-1.5" : "p-2", ICON_BG[reference.type])}>
          <Icon className={cn(compact ? "w-3.5 h-3.5" : "w-4 h-4", iconColor)} />
        </div>

        <div className="flex-1 min-w-0">
          {/* Header: type badge + status badge */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge variant="outline" className={cn("text-[10px] px-1.5 capitalize", TYPE_BADGE_STYLES[reference.type], compact && "text-[9px] px-1")}>
              {reference.type.replace('-', ' ')}
            </Badge>
            {reference.status && (
              <Badge variant="outline" className={cn("text-[10px] px-1.5 capitalize", STATUS_STYLES[reference.status] || STATUS_STYLES.pending, compact && "text-[9px] px-1")}>
                {reference.status.replace('-', ' ')}
              </Badge>
            )}
          </div>

          {/* Title */}
          <h4 className={cn("mt-1", compact ? "text-xs truncate" : "text-sm")} style={{ fontWeight: 500 }}>{reference.title}</h4>

          {/* Description */}
          {reference.description && !compact && (
            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
              {reference.description}
            </p>
          )}

          {/* Metadata */}
          <div className={cn("flex items-center gap-x-3 text-xs text-muted-foreground", compact ? "mt-1" : "mt-1.5")}>
            {reference.workflow && (
              <span className="capitalize">{reference.workflow.replace('-', ' ')}</span>
            )}
            {reference.timecode && !compact && (
              <span className="font-mono flex items-center gap-1">
                <Play className="w-3 h-3" />
                {reference.timecode}
              </span>
            )}
            {reference.dueDate && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {new Date(reference.dueDate + 'T12:00:00').toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric'
                })}
              </span>
            )}
          </div>

          {/* Button row */}
          <div className={cn("flex items-center gap-1.5 border-t border-border/50", compact ? "mt-1.5 pt-1.5" : "mt-2 pt-2")}>
            <Button
              size="sm"
              variant="outline"
              className={cn("h-7 text-xs px-2.5", compact && "h-6 text-[10px] px-2")}
              onClick={() => onJump(reference)}
            >
              <JumpIcon className={cn(compact ? "w-2.5 h-2.5 mr-0.5" : "w-3 h-3 mr-1")} />
              {compact ? reference.type.replace('-', ' ') : jumpLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
