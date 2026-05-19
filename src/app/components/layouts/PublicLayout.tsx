
import React from 'react';
import { Link, Outlet } from 'react-router';
import { PublicTopBar } from './PublicTopBar';

export function PublicLayout() {
  return (
    <div className="min-h-screen w-full min-w-0 max-w-full overflow-x-hidden bg-background flex flex-col font-sans antialiased text-foreground">
      <PublicTopBar />
      <main className="flex-1 min-w-0 w-full max-w-full overflow-x-hidden pt-16">
        <Outlet />
      </main>
      <footer className="border-t border-border/40 py-12 bg-muted/20">
        <div className="w-full min-w-0 px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <div className="flex items-center justify-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <span className="text-white text-sm font-bold">P</span>
            </div>
            <span className="text-xl font-bold tracking-tight">PostFlow</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © 2026 PostFlow Inc. Professional post-production marketplace and management.
          </p>
          <div className="flex flex-wrap justify-center gap-6 text-xs text-muted-foreground">
            <span title="Terms page is not published yet." className="cursor-not-allowed opacity-70">Terms pending</span>
            <span title="Privacy page is not published yet." className="cursor-not-allowed opacity-70">Privacy pending</span>
            <Link to="/signup" className="hover:text-foreground">Contact / Get Started</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
