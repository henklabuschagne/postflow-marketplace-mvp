
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../../contexts/AuthContext';
import { DevApiPanel } from '../admin/DevApiPanel';
import { AIChatAssistant } from '../ai/AIChatAssistant';
import { useAI } from '../../contexts/AIContext';
import { GlobalTopBar } from './GlobalTopBar';
import { MockMvpQaPanel } from '../admin/MockMvpQaPanel';

function AIChatAssistantGate() {
  const { isFeatureEnabled } = useAI();
  if (!isFeatureEnabled('chat_assistant')) return null;
  return <AIChatAssistant />;
}

export function ProtectedLayout() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const location = useLocation();
  const isClientReviewRoute = location.pathname.startsWith('/app/review');
  const showDevAdminPanels = import.meta.env.DEV && !isClientReviewRoute && ['SuperAdmin', 'Admin'].includes(user?.role ?? '');

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground animate-pulse">Loading PostFlow...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Save current location to redirect back after login
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="flex h-screen w-full min-w-0 max-w-full bg-background overflow-hidden flex-col pf-no-document-x-scroll">
      {!isClientReviewRoute && <GlobalTopBar />}
      <main className="flex-1 min-h-0 min-w-0 w-full max-w-full overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-muted flex flex-col">
        <Outlet />
      </main>
      
      {/* Dev/API and MVP QA Panels -- development only and limited to platform/tenant admins. */}
      {showDevAdminPanels && <DevApiPanel />}
      {showDevAdminPanels && <MockMvpQaPanel />}
      
      {/* AI Chat Assistant -- only when AI is connected and chat_assistant is enabled */}
      <AIChatAssistantGate />
    </div>
  );
}
