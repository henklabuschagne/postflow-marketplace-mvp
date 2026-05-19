/**
 * EpisodesList — Collapsible episodes with sequence counts and shot progress.
 * Phase 1.5: UI Component
 */

import { useState, useMemo } from 'react';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Progress } from '../../ui/progress';
import {
  ChevronDown,
  ChevronRight,
  Film,
  Layers,
  Plus,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import { SequencesList } from './SequencesList';
import type { Episode, Sequence, Shot } from '../../../types/production.types';

interface EpisodesListProps {
  episodes: Episode[];
  sequences: Sequence[];
  shots: Shot[];
  selectedSequenceId: string | null;
  onSelectSequence: (id: string) => void;
  onAddSequence?: (episodeId: string) => void;
}

const STATUS_BADGE: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; label: string }> = {
  'not-started': { variant: 'secondary', label: 'Not Started' },
  'in-progress': { variant: 'default',   label: 'In Progress' },
  'in-review':   { variant: 'outline',   label: 'In Review' },
  'approved':    { variant: 'default',   label: 'Approved' },
  'locked':      { variant: 'destructive', label: 'Locked' },
  'delivered':   { variant: 'default',   label: 'Delivered' },
};

export function EpisodesList({
  episodes,
  sequences,
  shots,
  selectedSequenceId,
  onSelectSequence,
  onAddSequence,
}: EpisodesListProps) {
  // Default: first episode expanded
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() =>
    new Set(episodes.length > 0 ? [episodes[0].id] : [])
  );

  const toggle = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const sorted = useMemo(() => [...episodes].sort((a, b) => a.orderIndex - b.orderIndex), [episodes]);

  return (
    <div className="space-y-1">
      {sorted.map(ep => {
        const expanded = expandedIds.has(ep.id);
        const epSequences = sequences.filter(s => s.episodeId === ep.id).sort((a, b) => a.orderIndex - b.orderIndex);
        const epShots = shots.filter(s => s.episodeId === ep.id);
        const approved = epShots.filter(s => s.status === 'approved' || s.status === 'final').length;
        const pct = epShots.length > 0 ? Math.round((approved / epShots.length) * 100) : 0;
        const badge = STATUS_BADGE[ep.status] || STATUS_BADGE['not-started'];

        return (
          <div key={ep.id} className="border rounded-lg overflow-hidden">
            {/* Episode header */}
            <button
              onClick={() => toggle(ep.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-muted/30 transition-colors",
                expanded && "bg-muted/20"
              )}
            >
              {expanded ? (
                <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              )}
              <Film className="w-4 h-4 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm truncate" style={{ fontWeight: 500 }}>{ep.name}</span>
                  <Badge variant={badge.variant} className="text-[10px]">{badge.label}</Badge>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground mt-0.5">
                  <span>{epSequences.length} sequence{epSequences.length !== 1 ? 's' : ''}</span>
                  <span>{epShots.length} shot{epShots.length !== 1 ? 's' : ''}</span>
                  <span>{pct}% complete</span>
                </div>
              </div>
              <div className="w-24 shrink-0">
                <Progress value={pct} className="h-1.5" />
              </div>
            </button>

            {/* Sequences within episode */}
            {expanded && (
              <div className="border-t bg-muted/5 px-4 py-3">
                <SequencesList
                  sequences={epSequences}
                  shots={epShots}
                  selectedSequenceId={selectedSequenceId}
                  onSelectSequence={onSelectSequence}
                />
                {onAddSequence && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 text-xs text-muted-foreground"
                    onClick={(e) => { e.stopPropagation(); onAddSequence(ep.id); }}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Add Sequence
                  </Button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {episodes.length === 0 && (
        <div className="text-center text-sm text-muted-foreground py-8">
          No episodes found for this project.
        </div>
      )}
    </div>
  );
}
