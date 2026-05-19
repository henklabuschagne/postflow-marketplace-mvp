import { Badge } from '../ui/badge';
import { Sparkles } from 'lucide-react';
import { WorkflowComments } from './WorkflowComments';

interface VFXTabProps {
  workflowStatus?: {
    status: string;
    assignedTo: string[];
    progress: number;
    notes: string;
    lastUpdated: string;
  };
}

export function VFXTab({ workflowStatus }: VFXTabProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-pink-500/20 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-pink-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">VFX</h2>
            <p className="text-muted-foreground text-sm">Visual effects and compositing</p>
          </div>
        </div>
        {workflowStatus && (
          <Badge variant={workflowStatus.status === 'approved' ? 'default' : 'secondary'} className="px-3 py-1">
            {workflowStatus.status === 'in-progress' ? '⏳ In Progress' : workflowStatus.status}
          </Badge>
        )}
      </div>

      {/* Comments */}
      <WorkflowComments workflowName="VFX" />
    </div>
  );
}
