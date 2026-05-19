import { Badge } from '../ui/badge';
import { Volume2 } from 'lucide-react';
import { WorkflowComments } from './WorkflowComments';

interface SoundDesignTabProps {
  workflowStatus?: {
    status: string;
    assignedTo: string[];
    progress: number;
    notes: string;
  };
  onTimelineJump?: (timeInSeconds: number) => void;
}

export function SoundDesignTab({ workflowStatus }: SoundDesignTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
            <Volume2 className="w-5 h-5 text-orange-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Sound Design</h2>
            <p className="text-muted-foreground text-sm">Sound effects and audio layers</p>
          </div>
        </div>
        {workflowStatus && (
          <Badge variant="secondary" className="px-3 py-1">⏳ {workflowStatus.progress}%</Badge>
        )}
      </div>

      {/* Comments */}
      <WorkflowComments workflowName="Sound Design" />
    </div>
  );
}
