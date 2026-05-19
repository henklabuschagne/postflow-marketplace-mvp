import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../../contexts/AuthContext';
import { getDefaultAuthenticatedRoute, isRoleAllowed } from '../../lib/roleRouting';

interface RoleRouteProps {
  allowedRoles: readonly string[];
  children: ReactNode;
}

export function RoleRoute({ allowedRoles, children }: RoleRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-full flex items-center justify-center bg-background">
        <div className="text-muted-foreground animate-pulse">Checking access...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isRoleAllowed(user?.role, allowedRoles)) {
    return <Navigate to={getDefaultAuthenticatedRoute(user?.role)} replace />;
  }

  return <>{children}</>;
}
