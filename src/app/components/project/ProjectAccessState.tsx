import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Lock, ArrowLeft, FolderX } from 'lucide-react';

interface ProjectAccessStateProps {
  title?: string;
  description?: string;
  onBackToProjects: () => void;
}

export function ProjectAccessState({
  title = 'No access to this project',
  description = 'This project is not assigned to your profile, or your access has not been enabled for this workspace.',
  onBackToProjects,
}: ProjectAccessStateProps) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-background p-6">
      <Card className="max-w-lg w-full p-8 text-center space-y-5">
        <div className="mx-auto w-14 h-14 rounded-full bg-muted flex items-center justify-center">
          <Lock className="w-7 h-7 text-muted-foreground" />
        </div>
        <div className="space-y-2">
          <div className="flex justify-center">
            <Badge variant="outline" className="gap-1">
              <FolderX className="w-3.5 h-3.5" />
              Project access required
            </Badge>
          </div>
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
        </div>
        <Button onClick={onBackToProjects} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back to my projects
        </Button>
      </Card>
    </div>
  );
}
