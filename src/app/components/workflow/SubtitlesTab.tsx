import { Badge } from '../ui/badge';
import { Subtitles } from 'lucide-react';
import { WorkflowComments } from './WorkflowComments';

interface SubtitlesTabProps {
  workflowStatus?: {
    status: string;
    assignedTo: string[];
    progress: number;
    notes: string;
  };
}

export function SubtitlesTab({ workflowStatus }: SubtitlesTabProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
            <Subtitles className="w-5 h-5 text-cyan-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Subtitles</h2>
            <p className="text-muted-foreground text-sm">Multi-language subtitle creation</p>
          </div>
        </div>
        {workflowStatus && (
          <Badge variant="secondary" className="px-3 py-1">⏳ {workflowStatus.progress}%</Badge>
        )}
      </div>

      {/* Comments */}
      <WorkflowComments workflowName="Subtitles" />
    </div>
  );
}
