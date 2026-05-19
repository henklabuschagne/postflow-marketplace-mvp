import { Badge } from '../ui/badge';
import { Palette } from 'lucide-react';
import { WorkflowComments } from './WorkflowComments';

interface ColorGradingTabProps {
  workflowStatus?: {
    status: string;
    assignedTo: string[];
    progress: number;
    notes: string;
    lastUpdated: string;
  };
}

export function ColorGradingTab({ workflowStatus }: ColorGradingTabProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
            <Palette className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Color Grading</h2>
            <p className="text-muted-foreground text-sm">Color correction and grading</p>
          </div>
        </div>
        {workflowStatus && (
          <Badge variant={workflowStatus.status === 'approved' ? 'default' : 'secondary'} className="px-3 py-1">
            {workflowStatus.status === 'approved' ? '✓ Approved' : workflowStatus.status}
          </Badge>
        )}
      </div>

      {/* Comments */}
      <WorkflowComments workflowName="Color Grading" />
    </div>
  );
}
