// Initialize cross-domain bridge callbacks (approval->schedule, etc.)
import './lib/bridgeInit';
import { RouterProvider } from 'react-router';
import { router } from './routes.tsx';
import { AppShell } from './components/layouts/AppShell';
import { ToastProvider } from './contexts/ToastContext';
import { Toaster } from './components/ui/sonner';
import { ErrorBoundary } from './components/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AppShell>
          <RouterProvider router={router} />
          <Toaster position="bottom-right" richColors closeButton />
        </AppShell>
      </ToastProvider>
    </ErrorBoundary>
  );
}