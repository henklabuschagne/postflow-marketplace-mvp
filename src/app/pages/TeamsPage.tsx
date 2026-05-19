import { useNavigate } from 'react-router';
import { TeamsPage as TeamsPageComponent } from '../components/team/TeamsPage';

export function TeamsPage() {
  const navigate = useNavigate();
  return <TeamsPageComponent onBack={() => navigate('/')} />;
}
