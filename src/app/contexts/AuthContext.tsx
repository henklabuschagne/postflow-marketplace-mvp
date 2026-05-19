import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../lib/mockData';
import { mockAuthService } from '../lib/mockServices';
import { toast } from "sonner@2.0.3";
import { appStore } from '../lib/appStore';
import { setAccessToken, clearTokens } from '../lib/api/config';
import { DemoProfileUpdate, saveProfileOverride } from '../lib/demoAuthPersistence';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  register: (data: any) => Promise<User>;
  updateProfile: (updates: DemoProfileUpdate) => Promise<User>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const savedUser = localStorage.getItem('postflow_user');
        if (savedUser) {
          const parsedUser = JSON.parse(savedUser);
          setUser(parsedUser);
        }
      } catch (error) {
        console.error('Failed to load user from localStorage:', error);
        localStorage.removeItem('postflow_user');
      } finally {
        setIsLoading(false);
      }
    };
    checkAuth();
  }, []);

  // Sync current user to appStore so bridge callbacks can access user info.
  useEffect(() => {
    if (user) {
      appStore.setCurrentUser(user.name, user.id);
    }
  }, [user]);

  const persistAuthenticatedUser = (nextUser: User, token: string) => {
    localStorage.setItem('postflow_user', JSON.stringify(nextUser));
    setAccessToken(token);
    setUser(nextUser);
    appStore.setCurrentUser(nextUser.name, nextUser.id);
  };

  const login = async (email: string, password: string): Promise<User> => {
    setIsLoading(true);
    try {
      localStorage.removeItem('postflow_user');
      clearTokens();
      setUser(null);

      const { user: loggedInUser, token } = await mockAuthService.login(email, password);
      persistAuthenticatedUser(loggedInUser, token);
      await new Promise(resolve => setTimeout(resolve, 50));
      return loggedInUser;
    } catch (error) {
      console.error('Login failed:', error);
      toast.error('Login failed', {
        description: error instanceof Error ? error.message : 'Please check your mock account credentials.',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await mockAuthService.logout();
      setUser(null);
      localStorage.removeItem('postflow_user');
      clearTokens();
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: any): Promise<User> => {
    setIsLoading(true);
    try {
      const { user: registeredUser, token } = await mockAuthService.register(data);
      persistAuthenticatedUser(registeredUser, token);
      return registeredUser;
    } catch (error) {
      console.error('Registration failed:', error);
      toast.error('Registration failed', {
        description: error instanceof Error ? error.message : 'Please try again.',
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (updates: DemoProfileUpdate): Promise<User> => {
    if (!user) {
      throw new Error('No authenticated user to update.');
    }

    const updatedUser = saveProfileOverride(user, updates);
    localStorage.setItem('postflow_user', JSON.stringify(updatedUser));
    setUser(updatedUser);
    appStore.setCurrentUser(updatedUser.name, updatedUser.id);
    toast.success('Profile updated', {
      description: 'Your mock profile changes were saved locally for this browser.',
    });
    return updatedUser;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        register,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    return {
      user: null,
      isAuthenticated: false,
      isLoading: true,
      login: async () => { throw new Error('AuthProvider not ready'); },
      logout: async () => {},
      register: async () => { throw new Error('AuthProvider not ready'); },
      updateProfile: async () => { throw new Error('AuthProvider not ready'); },
    } as AuthContextType;
  }
  return context;
}
