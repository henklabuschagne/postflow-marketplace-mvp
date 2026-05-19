import { ReactNode } from 'react';

export interface ProjectContentLayoutProps {
  children: ReactNode;
  /** Set to true for full-width content (workspace, canvas) */
  fullWidth?: boolean;
  /** Custom padding (default: p-6) */
  padding?: string;
  /** Custom max-width (default: max-w-7xl) */
  maxWidth?: string;
}

/**
 * ProjectContentLayout - Consistent wrapper for project detail tab content
 * 
 * ⚠️ IMPORTANT: This layout provides a CONSISTENT WRAPPER for all tab content
 * within a project/deliverable view (Workspace, Dashboard, Schedule, etc.)
 * 
 * Purpose:
 * - Ensures all tabs have the same height/padding when switching
 * - Prevents layout shifts when navigating between tabs
 * - Only the CONTENT changes, not the wrapper
 * 
 * Structure:
 * - Fixed height: calc(100vh - TopBar height)
 * - Scrollable content area
 * - Consistent padding and max-width
 * - Optional full-width mode for workspace/canvas
 * 
 * Usage in ProjectDetailLayout:
 * 
 * <TopBar title={...} /> 
 * <ProjectContentLayout>
 *   {currentView === 'dashboard' && <DashboardContent />}
 *   {currentView === 'schedule' && <ScheduleContent />}
 * </ProjectContentLayout>
 * 
 * For full-width content (workspace):
 * 
 * <ProjectContentLayout fullWidth>
 *   <WorkspaceContent />
 * </ProjectContentLayout>
 */
export function ProjectContentLayout({
  children,
  fullWidth = false,
  padding = 'p-6',
  maxWidth = 'w-full',
}: ProjectContentLayoutProps) {
  return (
    <div className="flex-1 min-h-0 w-full overflow-auto bg-background">
      {fullWidth ? (
        // Full-width mode: use custom padding (default p-0 for split panels)
        <div className={`h-full w-full ${padding}`}>
          {children}
        </div>
      ) : (
        // Standard mode: constrained width with padding
        <div className={`${maxWidth} mx-auto h-full ${padding}`}>
          {children}
        </div>
      )}
    </div>
  );
}