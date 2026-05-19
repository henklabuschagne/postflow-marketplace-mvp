import { useNavigate } from 'react-router';
import { ActivityFeedPage } from '../components/activity/ActivityFeedPage';

export function ActivityPage() {
  const navigate = useNavigate();
  return (
    <ActivityFeedPage
      onNavigateToProject={(projectId) => navigate(`/app/projects/${projectId}`)}
      onNavigateToDeliverable={(projectId, deliverableId) =>
        navigate(`/app/projects/${projectId}/deliverables/${deliverableId}`)
      }
    />
  );
}
