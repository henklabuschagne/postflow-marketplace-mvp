import React from 'react';
import { cn } from '../ui/utils';

type PageShellProps = {
  children: React.ReactNode;
  className?: string;
  surface?: 'app' | 'public' | 'flush';
};

/**
 * Standard page wrapper for PostFlow.
 *
 * Keeps pages full-width within their routed container, prevents accidental
 * horizontal page scroll, and gives grid/flex children a safe min-width: 0
 * context so cards, tables, filters and tab bars shrink instead of pushing the
 * viewport wider than the parent.
 */
export function PageShell({ children, className, surface = 'app' }: PageShellProps) {
  return (
    <div
      className={cn(
        'pf-page-shell w-full max-w-none min-w-0 overflow-x-hidden',
        surface === 'app' && 'p-4 sm:p-6 lg:p-8 xl:p-10 space-y-8',
        surface === 'public' && 'px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8',
        surface === 'flush' && 'space-y-0',
        className
      )}
    >
      {children}
    </div>
  );
}

type ContentRailProps = {
  children: React.ReactNode;
  className?: string;
  size?: 'full' | 'reading';
};

/**
 * Optional inner rail. Default is full width; use reading for text-heavy spec or
 * profile copy blocks only. Product pages should generally stay full width.
 */
export function ContentRail({ children, className, size = 'full' }: ContentRailProps) {
  return (
    <div
      className={cn(
        'w-full min-w-0',
        size === 'reading' && 'max-w-5xl mx-auto',
        className
      )}
    >
      {children}
    </div>
  );
}
