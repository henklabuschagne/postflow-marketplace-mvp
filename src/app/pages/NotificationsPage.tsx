import { useNavigate } from 'react-router';
import { NotificationsPage as NotificationsPageComponent } from '../components/notifications/NotificationsPage';

export function NotificationsPage() {
  const navigate = useNavigate();
  return (
    <NotificationsPageComponent
      onNavigateToProject={(projectId) => navigate(`/app/projects/${projectId}`)}
      onNavigateToDeliverable={(projectId, deliverableId) =>
        navigate(`/app/projects/${projectId}/deliverables/${deliverableId}`)
      }
    />
  );
}
