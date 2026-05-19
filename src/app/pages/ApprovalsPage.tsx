import { useNavigate } from 'react-router';
import { ApprovalsPage as ApprovalsPageComponent } from '../components/approvals/ApprovalsPage';

export function ApprovalsPage() {
  const navigate = useNavigate();
  return (
    <ApprovalsPageComponent
      onNavigateToProject={(projectId) => navigate(`/app/projects/${projectId}`)}
      onNavigateToDeliverable={(projectId, deliverableId) =>
        navigate(`/app/projects/${projectId}/deliverables/${deliverableId}`)
      }
    />
  );
}
