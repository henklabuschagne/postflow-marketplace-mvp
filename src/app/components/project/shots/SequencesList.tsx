/**
 * SequencesList — List of sequences within an episode, with shot counts.
 * Phase 1.5: UI Component
 */

import { Badge } from '../../ui/badge';
import { Layers } from 'lucide-react';
import { cn } from '../../../lib/utils';
import type { Sequence, Shot } from '../../../types/production.types';

interface SequencesListProps {
  sequences: Sequence[];
  shots: Shot[];
  selectedSequenceId: string | null;
  onSelectSequence: (id: string) => void;
}

export function SequencesList({ sequences, shots, selectedSequenceId, onSelectSequence }: SequencesListProps) {
  if (sequences.length === 0) {
    return (
      <div className="text-xs text-muted-foreground py-3 text-center">
        No sequences in this episode.
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {sequences.map(seq => {
        const seqShots = shots.filter(s => s.sequenceId === seq.id);
        const approved = seqShots.filter(s => s.status === 'approved' || s.status === 'final').length;
        const isSelected = seq.id === selectedSequenceId;

        return (
          <button
            key={seq.id}
            onClick={() => onSelectSequence(seq.id)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 rounded-md text-left text-sm transition-colors",
              isSelected
                ? "bg-primary/10 text-primary"
                : "hover:bg-muted/50 text-foreground"
            )}
          >
            <Layers className={cn("w-3.5 h-3.5 shrink-0", isSelected ? "text-primary" : "text-muted-foreground")} />
            <span className="flex-1 truncate" style={isSelected ? { fontWeight: 500 } : undefined}>
              {seq.name}
            </span>
            <Badge variant="secondary" className="text-[10px] shrink-0">
              {approved}/{seqShots.length}
            </Badge>
          </button>
        );
      })}
    </div>
  );
}
