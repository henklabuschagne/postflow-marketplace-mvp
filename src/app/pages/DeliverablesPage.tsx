import { useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAppStore } from '../hooks/useAppStore';
import { DeliverablesListView } from '../components/deliverables/DeliverablesListView';
import { CreateDeliverableDialog } from '../components/deliverables/CreateDeliverableDialog';
import type { DeliverableFormData } from '../components/deliverables/CreateDeliverableDialog';
import { toast } from "sonner@2.0.3";
import { useRBAC } from '../hooks/useRBAC';
import { ProjectAccessState } from '../components/project/ProjectAccessState';

export function DeliverablesPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { actions, reads } = useAppStore('projects', 'deliverables');
  const { ctx, hasProjectAccess } = useRBAC();
  const [isCreateDeliverableOpen, setIsCreateDeliverableOpen] = useState(false);

  const currentProject = projectId ? reads.getProjectWithDeliverables(projectId) : null;
  const canAccessCurrentProject = !!projectId && hasProjectAccess(projectId);
  const canCreateDeliverable = ctx.actions.canCreateDeliverable;

  const handleBackToProjects = () => {
    navigate('/app/projects');
  };

  const handleDeliverableClick = (deliverableId: string) => {
    navigate(`/app/projects/${projectId}/deliverables/${deliverableId}`);
  };

  const handleCreateDeliverable = async (data: DeliverableFormData) => {
    if (!currentProject || !canCreateDeliverable) return;
    const result = await actions.createDeliverable(currentProject.id, {
      name: data.name,
      description: data.description,
      thumbnail: data.thumbnail,
      workflows: ['editing'],
      metadata: {
        duration: data.duration,
        fps: data.fps,
        resolution: data.resolution,
        aspectRatio: data.aspectRatio,
        deliveryDate: data.deliveryDate,
        episodeNumber: data.episodeNumber,
        seasonNumber: data.seasonNumber,
      },
      orderIndex: (currentProject.deliverables?.length || 0) + 1,
    });
    if (result.success) {
      toast.success(`${currentProject.deliverableTerminology} "${data.name}" created successfully!`);
    } else {
      toast.error(result.error.message);
    }
  };

  if (!currentProject) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Project not found</div>
      </div>
    );
  }



  if (!canAccessCurrentProject) {
    return (
      <ProjectAccessState
        onBackToProjects={handleBackToProjects}
        description="This production is outside your assigned projects. Ask the project owner to invite you if you should have access."
      />
    );
  }

  return (
    <>
      <DeliverablesListView
        project={currentProject}
        onBackToProjects={handleBackToProjects}
        onDeliverableClick={handleDeliverableClick}
        onCreateDeliverable={canCreateDeliverable ? () => setIsCreateDeliverableOpen(true) : undefined}
        selectedOrgId="org-1"
      />
      {canCreateDeliverable && (
        <CreateDeliverableDialog
        isOpen={isCreateDeliverableOpen}
        onClose={() => setIsCreateDeliverableOpen(false)}
        onSubmit={handleCreateDeliverable}
        project={currentProject}
      />
      )}
    </>
  );
}
