import { useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getUIPermissions, UIPermissions } from '../lib/permissions';

/**
 * Hook to access user permissions throughout the application
 */
export function usePermissions() {
  const { user } = useAuth();
  
  const permissions = useMemo(() => {
    return getUIPermissions(user);
  }, [user]);
  
  return {
    permissions,
    role: user?.role || null,
    user
  };
}