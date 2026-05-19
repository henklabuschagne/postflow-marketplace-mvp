import { ElementType, ReactNode, useEffect, useMemo, useState } from 'react';
import { SidebarProvider } from '../ui/sidebar';
import { cn } from '../../lib/utils';
import {
  Film,
  HandCoins,
  BarChart3,
  Calendar,
  FolderOpen,
  Users,
  Settings as SettingsIcon,
  ArrowLeft,
  ShieldCheck,
  Eye,
} from 'lucide-react';
import { CommandPalette } from '../search/CommandPalette';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import type { ProjectWithDeliverables } from '../../types/project.types';
import { useRBAC } from '../../hooks/useRBAC';

export type ProjectLevelView =
  | 'deliverables'
  | 'overview'
  | 'participation'
  | 'schedule'
  | 'assets'
  | 'team'
  | 'settings';

interface TabItem {
  id: ProjectLevelView;
  label: string;
  icon: ElementType;
}

interface ProjectLevelLayoutProps {
  project: ProjectWithDeliverables;
  onBackToProjects: () => void;
  selectedOrgId: string;
  children: {
    deliverables: ReactNode;
    overview: ReactNode;
    participation: ReactNode;
    schedule: ReactNode;
    assets: ReactNode;
    team: ReactNode;
    settings: ReactNode;
  };
}

function getProjectStageLabel(status?: string) {
  if (!status) return 'Production workspace';
  return status.replace(/-/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase());
}

export function ProjectLevelLayout({
  project,
  onBackToProjects,
  selectedOrgId,
  children,
}: ProjectLevelLayoutProps) {
  const [currentView, setCurrentView] = useState<ProjectLevelView>('deliverables');
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const { user, ctx } = useRBAC();

  const tabs: TabItem[] = useMemo(() => {
    const baseTabs: TabItem[] = [
      { id: 'deliverables', label: project.deliverableTerminologyPlural || 'Deliverables', icon: Film },
      { id: 'overview', label: 'Overview', icon: BarChart3 },
    ];

    // Participation data is commercially sensitive. Admin/Producer see the full register;
    // talent sees scoped own-record data in the tab component. Viewer/client access stays hidden by default.
    if (ctx.isOrgAdmin || ctx.isTeamMember) {
      baseTabs.push({ id: 'participation', label: 'Participation Points', icon: HandCoins });
    }

    // Schedule and assets are safe to show to active production contributors, but mutation controls
    // inside those views remain separately permission-gated by action permissions.
    if (ctx.isOrgAdmin || ctx.isTeamMember) {
      baseTabs.push(
        { id: 'schedule', label: 'Schedule', icon: Calendar },
        { id: 'assets', label: 'Assets', icon: FolderOpen },
      );
    }

    // Team is a project-owner/producer space for now. Keeping it hidden from talent/viewers avoids
    // exposing invite/remove affordances while preserving the existing team component.
    if (ctx.isOrgAdmin) {
      baseTabs.push({ id: 'team', label: 'Team', icon: Users });
    }

    // Settings contains tenant-owner and destructive controls. Keep it tenant-admin only.
    if (user?.role === 'Admin') {
      baseTabs.push({ id: 'settings', label: 'Settings', icon: SettingsIcon });
    }

    return baseTabs;
  }, [ctx.isOrgAdmin, ctx.isTeamMember, project.deliverableTerminologyPlural, user?.role]);

  useEffect(() => {
    if (!tabs.some((tab) => tab.id === currentView)) {
      setCurrentView(tabs[0]?.id ?? 'deliverables');
    }
  }, [currentView, tabs]);

  const isReadOnly = ctx.isReadOnly || (!ctx.isOrgAdmin && !ctx.isTeamMember);

  return (
    <SidebarProvider>
      <div className="flex flex-col h-full bg-background w-full max-w-full min-w-0 overflow-x-hidden">
        {/* Project context header */}
        <div className="border-b border-border bg-card px-4 sm:px-6 py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between min-w-0">
            <div className="flex items-start gap-3 min-w-0">
              <Button variant="ghost" size="sm" onClick={onBackToProjects} className="shrink-0 mt-0.5">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Projects
              </Button>
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground mb-1">
                  Production workspace
                </div>
                <h1 className="text-xl sm:text-2xl font-semibold truncate">{project.name}</h1>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <Badge variant="secondary">{getProjectStageLabel(project.status)}</Badge>
                  <Badge variant="outline">{project.deliverables?.length || 0} {project.deliverableTerminologyPlural || 'Deliverables'}</Badge>
                  {user?.role && (
                    <Badge variant="outline" className="gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {user.role}
                    </Badge>
                  )}
                  {isReadOnly && (
                    <Badge variant="outline" className="gap-1 text-muted-foreground">
                      <Eye className="w-3.5 h-3.5" />
                      Read-only access
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-border bg-card px-4 sm:px-6 pf-local-x-scroll">
          <div className="flex items-center gap-1 -mb-px">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentView === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setCurrentView(tab.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3 text-sm border-b-2 transition-colors whitespace-nowrap flex-shrink-0",
                    isActive
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                  )}
                  style={isActive ? { fontWeight: 500 } : undefined}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto bg-background w-full min-w-0">
          {currentView === 'deliverables' && <div className="w-full">{children.deliverables}</div>}
          {currentView === 'overview' && <div className="w-full">{children.overview}</div>}
          {currentView === 'participation' && <div className="w-full">{children.participation}</div>}
          {currentView === 'schedule' && <div className="w-full">{children.schedule}</div>}
          {currentView === 'assets' && <div className="w-full">{children.assets}</div>}
          {currentView === 'team' && <div className="w-full">{children.team}</div>}
          {currentView === 'settings' && <div className="w-full">{children.settings}</div>}
        </div>

        {/* Command Palette */}
        <CommandPalette
          isOpen={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
        />
      </div>
    </SidebarProvider>
  );
}
