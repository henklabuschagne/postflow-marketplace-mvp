import { Badge } from '../ui/badge';
import { Music } from 'lucide-react';
import { WorkflowComments } from './WorkflowComments';

interface MusicTabProps {
  workflowStatus?: {
    status: string;
    assignedTo: string[];
    progress: number;
    notes: string;
  };
}

export function MusicTab({ workflowStatus }: MusicTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
            <Music className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Music Scoring</h2>
            <p className="text-muted-foreground text-sm">Original score composition</p>
          </div>
        </div>
        {workflowStatus && (
          <Badge variant="secondary" className="px-3 py-1">{workflowStatus.progress}%</Badge>
        )}
      </div>

      {/* Comments */}
      <WorkflowComments workflowName="Music Scoring" />
    </div>
  );
}
