import { ReactNode } from 'react';
import { ThemeProvider } from '../../contexts/ThemeContext';
import { AuthProvider } from '../../contexts/AuthContext';
import { AIProvider } from '../../contexts/AIContext';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AIProvider>
          {children}
        </AIProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}