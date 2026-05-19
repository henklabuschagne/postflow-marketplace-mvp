import React, { Component, type ErrorInfo, type ReactNode } from 'react';

/**
 * RES-008 fix: Global error boundary that catches rendering errors
 * anywhere in the component tree and shows a recovery UI instead
 * of React's default white screen.
 */

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Optional fallback component. Defaults to built-in recovery UI. */
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    // Log to server-side error tracking in production
    // For now, log to console (gated behind dev check for stack traces)
    if (typeof window !== 'undefined') {
      const isDev = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      if (isDev) {
        console.error('[ErrorBoundary] Caught error:', error, errorInfo);
      }
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg-primary)] p-6">
          <div className="max-w-md w-full text-center space-y-6">
            <div className="w-16 h-16 mx-auto rounded-full bg-red-100 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-red-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
                />
              </svg>
            </div>

            <div>
              <h1 className="text-[var(--color-text-primary)]" style={{ fontSize: '1.5rem', fontWeight: 600 }}>
                Something went wrong
              </h1>
              <p className="mt-2 text-[var(--color-text-secondary)]">
                An unexpected error occurred. You can try reloading the page or going back.
              </p>
            </div>

            <div className="flex gap-3 justify-center">
              <button
                onClick={this.handleReset}
                className="px-4 py-2 rounded-lg border border-[var(--color-border)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-secondary)] transition-colors"
              >
                Try Again
              </button>
              <button
                onClick={this.handleReload}
                className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white hover:opacity-90 transition-opacity"
              >
                Reload Page
              </button>
            </div>

            {/* Show error details only in development */}
            {(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && this.state.error && (
              <details className="mt-6 text-left text-xs text-[var(--color-text-tertiary)] bg-[var(--color-bg-secondary)] rounded-lg p-4 max-h-48 overflow-auto">
                <summary className="cursor-pointer mb-2" style={{ fontWeight: 500 }}>Error Details (dev only)</summary>
                <pre className="whitespace-pre-wrap break-words">
                  {this.state.error.toString()}
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
