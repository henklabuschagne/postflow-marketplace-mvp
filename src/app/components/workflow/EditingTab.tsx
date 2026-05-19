import { Badge } from '../ui/badge';
import { Scissors } from 'lucide-react';
import { WorkflowComments } from './WorkflowComments';

interface EditingTabProps {
  workflowStatus?: {
    status: string;
    assignedTo: string[];
    progress: number;
    notes: string;
    lastUpdated: string;
  };
}

export function EditingTab({ workflowStatus }: EditingTabProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
            <Scissors className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Editing</h2>
            <p className="text-muted-foreground text-sm">Picture cut and assembly</p>
          </div>
        </div>
        {workflowStatus && (
          <Badge variant={workflowStatus.status === 'approved' ? 'default' : 'secondary'} className="px-3 py-1">
            {workflowStatus.status === 'approved' ? '✓ Approved' : workflowStatus.status}
          </Badge>
        )}
      </div>

      {/* Comments */}
      <WorkflowComments workflowName="Editing" />
    </div>
  );
}
