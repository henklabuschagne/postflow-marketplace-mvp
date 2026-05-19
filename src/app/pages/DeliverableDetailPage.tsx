import { useParams, useNavigate } from 'react-router';
import { useAppStore } from '../hooks/useAppStore';
import { ProjectDetailLayout } from '../components/layouts/ProjectDetailLayout';
import { useRBAC } from '../hooks/useRBAC';
import { ProjectAccessState } from '../components/project/ProjectAccessState';

export function DeliverableDetailPage() {
  const { projectId, deliverableId } = useParams<{
    projectId: string;
    deliverableId: string;
  }>();
  const navigate = useNavigate();
  const { reads } = useAppStore('projects', 'deliverables');
  const { hasProjectAccess } = useRBAC();

  const currentProject = projectId ? reads.getProjectWithDeliverables(projectId) : null;
  const canAccessCurrentProject = !!projectId && hasProjectAccess(projectId);

  const handleBackToProjects = () => {
    navigate('/app/projects');
  };

  const handleBackToDeliverables = () => {
    navigate(`/app/projects/${projectId}`);
  };

  if (!currentProject || !deliverableId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Deliverable not found</div>
      </div>
    );
  }



  if (!canAccessCurrentProject) {
    return (
      <ProjectAccessState
        onBackToProjects={handleBackToProjects}
        description="This deliverable belongs to a production that is not assigned to your profile. Ask the project owner to invite you if you should have access."
      />
    );
  }

  return (
    <ProjectDetailLayout
      projectId={deliverableId}
      parentProject={currentProject}
      onBackToProjects={handleBackToProjects}
      onBackToDeliverables={handleBackToDeliverables}
    />
  );
}
