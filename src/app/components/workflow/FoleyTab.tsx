import { Badge } from '../ui/badge';
import { Footprints } from 'lucide-react';
import { WorkflowComments } from './WorkflowComments';

interface FoleyTabProps {
  workflowStatus?: {
    status: string;
    assignedTo: string[];
    progress: number;
    notes: string;
  };
}

export function FoleyTab({ workflowStatus }: FoleyTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
            <Footprints className="w-5 h-5 text-emerald-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Foley</h2>
            <p className="text-muted-foreground text-sm">Custom sound effects recording</p>
          </div>
        </div>
        {workflowStatus && (
          <Badge variant="secondary" className="px-3 py-1">{workflowStatus.progress}%</Badge>
        )}
      </div>

      {/* Comments */}
      <WorkflowComments workflowName="Foley" />
    </div>
  );
}
