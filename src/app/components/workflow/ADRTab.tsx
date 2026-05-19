import { Badge } from '../ui/badge';
import { Mic } from 'lucide-react';
import { WorkflowComments } from './WorkflowComments';

interface ADRTabProps {
  workflowStatus?: {
    status: string;
    assignedTo: string[];
    progress: number;
    notes: string;
  };
}

export function ADRTab({ workflowStatus }: ADRTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
            <Mic className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">ADR (Automated Dialogue Replacement)</h2>
            <p className="text-muted-foreground text-sm">Re-recorded dialogue and voice work</p>
          </div>
        </div>
        {workflowStatus && (
          <Badge variant="secondary" className="px-3 py-1">{workflowStatus.progress}%</Badge>
        )}
      </div>

      {/* Comments */}
      <WorkflowComments workflowName="ADR" />
    </div>
  );
}
