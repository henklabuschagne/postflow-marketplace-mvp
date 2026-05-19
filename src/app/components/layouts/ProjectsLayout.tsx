import { useState } from 'react';
import { SidebarProvider } from '../ui/sidebar';
import { GlobalTopBar } from './GlobalTopBar';
import { ProjectsDashboard } from '../dashboard/ProjectsDashboard';
import { NotificationsPage } from '../notifications/NotificationsPage';
import { ActivityFeedPage } from '../activity/ActivityFeedPage';
import { ApprovalsPage } from '../approvals/ApprovalsPage';
import { TeamsPage } from '../team/TeamsPage';
import { SettingsPage } from '../settings/SettingsPage';
import { AnalyticsPage } from '../analytics/AnalyticsPage';
import { OrganizationsPage } from '../admin/OrganizationsPage';
import { AllUsersPage } from '../admin/AllUsersPage';
import { AuditLogsPage } from '../admin/AuditLogsPage';
import { SystemLogsPage } from '../admin/SystemLogsPage';
import { WorkflowTemplatesPage } from '../admin/WorkflowTemplatesPage';
import { TeamColorSettings } from '../admin/TeamColorSettings';
import { PlatformSettingsPage } from '../superadmin/PlatformSettingsPage';
import { SystemFeaturesPage } from '../superadmin/SystemFeaturesPage';
import { PricingConfiguration } from '../superadmin/PricingConfiguration';
import { PlatformAnalyticsDashboard } from '../superadmin/PlatformAnalytics';
import { usePermissions } from '../../hooks/usePermissions';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../lib/utils';
import { MarketplacePage } from '../../pages/MarketplacePage';
import { DiscoveryPage } from '../../pages/DiscoveryPage';
import { TalentNetworkPage } from '../../pages/TalentNetworkPage';
import { DealRoomPage } from '../../pages/DealRoomPage';
import { InvestorDashboardPage } from '../../pages/InvestorDashboardPage';
import {
  Folder,
  Activity,
  CheckCircle2,
  Users,
  BarChart3,
  Settings,
  FileText,
  Building2,
  UsersRound,
  Gauge,
  DollarSign,
  Zap,
  ToggleLeft,
  Globe,
  ShoppingBag,
  Sparkles,
  Users2,
  Handshake,
  TrendingUp,
} from 'lucide-react';

import { CreateProjectDialog } from '../project/CreateProjectDialog';

interface ProjectsLayoutProps {
  onProjectClick: (projectId: string) => void;
  onDeliverableClick?: (projectId: string, deliverableId: string) => void;
  selectedOrgId: string;
  onOrgChange: (orgId: string) => void;
}

type ProjectsView = 'projects' | 'marketplace' | 'discovery' | 'talent' | 'deal-room' | 'investor-dashboard' | 'notifications' | 'activity' | 'storage' | 'approvals' | 'team' | 'settings' | 'billing' | 'analytics' | 'organizations' | 'all-users' | 'profile' | 'search' | 'audit-logs' | 'system-logs' | 'workflow-templates' | 'team-colors' | 'platform-settings' | 'system-features' | 'pricing-configuration' | 'platform-analytics';

interface TabItem {
  id: ProjectsView;
  label: string;
  icon: React.ElementType;
}

type TopLevelTab = ProjectsView | 'platform';

const PLATFORM_VIEWS: ProjectsView[] = ['platform-analytics', 'pricing-configuration', 'platform-settings', 'system-features', 'organizations', 'all-users', 'system-logs', 'audit-logs'];

export function ProjectsLayout({ onProjectClick, onDeliverableClick, selectedOrgId, onOrgChange }: ProjectsLayoutProps) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SuperAdmin';
  const [currentView, setCurrentView] = useState<ProjectsView>(isSuperAdmin ? 'platform-analytics' : 'projects');
  const [showCreateProject, setShowCreateProject] = useState(false);
  const { permissions } = usePermissions();

  // Determine which top-level tab is active
  const activeTopLevel: TopLevelTab = PLATFORM_VIEWS.includes(currentView)
    ? 'platform'
    : currentView;

  // Build primary tabs based on permissions
  const primaryTabs: TabItem[] = [];
  if (!isSuperAdmin) {
    primaryTabs.push({ id: 'projects', label: 'Projects', icon: Folder });
    primaryTabs.push({ id: 'marketplace', label: 'Marketplace', icon: ShoppingBag });
    primaryTabs.push({ id: 'discovery', label: 'Discovery', icon: Sparkles });
    primaryTabs.push({ id: 'talent', label: 'Talent', icon: Users2 });
    primaryTabs.push({ id: 'deal-room', label: 'Deal Room', icon: Handshake });
    primaryTabs.push({ id: 'investor-dashboard', label: 'Investor', icon: TrendingUp });
  }
  if (permissions.canAccessActivity) primaryTabs.push({ id: 'activity', label: 'Activity', icon: Activity });
  if (permissions.canViewApprovals) primaryTabs.push({ id: 'approvals', label: 'Approvals', icon: CheckCircle2 });
  if (permissions.canAccessTeamManagement) primaryTabs.push({ id: 'team', label: 'Team', icon: Users });
  if (permissions.canViewAnalytics) primaryTabs.push({ id: 'analytics', label: 'Analytics', icon: BarChart3 });
  if (permissions.canAccessSettings) primaryTabs.push({ id: 'settings', label: 'Settings', icon: Settings });

  // Admin tab no longer exists — API Tokens, Webhooks, Org Security, and Integrations
  // are now sub-tabs within Settings. Audit Logs is SuperAdmin-only (platform tab).

  // Build platform sub-tabs (SuperAdmin gets everything consolidated here)
  const platformTabs: TabItem[] = [];
  if (permissions.canAccessPlatformSettings) {
    platformTabs.push({ id: 'platform-analytics', label: 'Analytics', icon: Gauge });
    platformTabs.push({ id: 'pricing-configuration', label: 'Pricing', icon: DollarSign });
    platformTabs.push({ id: 'platform-settings', label: 'Settings', icon: Zap });
  }
  if (permissions.canManageSystemFeatures) {
    platformTabs.push({ id: 'system-features', label: 'Features', icon: ToggleLeft });
  }
  // SuperAdmin: consolidate org/user/log management under Platform
  if (isSuperAdmin) {
    if (permissions.canViewOrganization) platformTabs.push({ id: 'organizations', label: 'Organizations', icon: Building2 });
    if (permissions.canManageAllUsers) platformTabs.push({ id: 'all-users', label: 'All Users', icon: UsersRound });
    if (permissions.canViewAuditLogs) platformTabs.push({ id: 'audit-logs', label: 'Audit Logs', icon: FileText });
    if (permissions.canViewSystemLogs) platformTabs.push({ id: 'system-logs', label: 'System Logs', icon: FileText });
  }

  const hasPlatform = platformTabs.length > 0;

  const handleTopLevelClick = (tabId: TopLevelTab) => {
    if (tabId === 'platform') {
      if (platformTabs.length > 0) setCurrentView(platformTabs[0].id);
    } else {
      setCurrentView(tabId);
    }
  };

  const handleNavigateToProject = (projectId: string) => {
    onProjectClick(projectId);
  };

  const handleNavigateToDeliverable = (projectId: string, deliverableId: string) => {
    if (onDeliverableClick) {
      onDeliverableClick(projectId, deliverableId);
    }
  };

  return (
    <SidebarProvider>
      <div className="flex flex-col h-full bg-background">
        {/* Primary Tab Navigation — skip for SuperAdmin (they use platform tabs directly) */}
        {!isSuperAdmin && (
          <div className="border-b border-border bg-card px-6">
            <div className="flex items-center gap-1 -mb-px overflow-x-auto">
              {primaryTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTopLevel === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => handleTopLevelClick(tab.id)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-3 text-sm border-b-2 transition-colors whitespace-nowrap",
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

              {/* Separator before platform */}
              {hasPlatform && (
                <div className="w-px h-5 bg-border mx-2 flex-shrink-0" />
              )}

              {/* Platform parent tab */}
              {hasPlatform && (
                <button
                  onClick={() => handleTopLevelClick('platform')}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3 text-sm border-b-2 transition-colors whitespace-nowrap",
                    activeTopLevel === 'platform'
                      ? "border-primary text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                  )}
                  style={activeTopLevel === 'platform' ? { fontWeight: 500 } : undefined}
                >
                  <Globe className="w-4 h-4" />
                  Platform
                </button>
              )}
            </div>
          </div>
        )}

        {/* Tab Row: For SuperAdmin, platform tabs render as the single nav row; for others, secondary row */}
        {isSuperAdmin ? (
          <div className="border-b border-border bg-card px-6">
            <div className="flex items-center gap-1 -mb-px overflow-x-auto">
              {platformTabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = currentView === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setCurrentView(tab.id)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-3 text-sm border-b-2 transition-colors whitespace-nowrap",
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
        ) : (
          activeTopLevel === 'platform' && hasPlatform && (
            <div className="border-b border-border bg-muted/30 px-6">
              <div className="flex items-center gap-1 -mb-px overflow-x-auto">
                {platformTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = currentView === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setCurrentView(tab.id)}
                      className={cn(
                        "flex items-center gap-2 px-3 py-2.5 text-sm border-b-2 transition-colors whitespace-nowrap",
                        isActive
                          ? "border-primary text-foreground"
                          : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                      )}
                      style={isActive ? { fontWeight: 500 } : undefined}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )
        )}

        {/* Content Area — full width */}
        <main className="flex-1 overflow-auto bg-background">
          {currentView === 'projects' && (
            <ProjectsDashboard
              onProjectSelect={(projectId) => onProjectClick(projectId)}
              onCreateProject={() => setShowCreateProject(true)}
            />
          )}
          {currentView === 'marketplace' && <MarketplacePage />}
          {currentView === 'discovery' && <DiscoveryPage />}
          {currentView === 'talent' && <TalentNetworkPage />}
          {currentView === 'deal-room' && <DealRoomPage />}
          {currentView === 'investor-dashboard' && <InvestorDashboardPage />}
          {currentView === 'activity' && (
            <ActivityFeedPage
              onNavigateToProject={handleNavigateToProject}
              onNavigateToDeliverable={handleNavigateToDeliverable}
            />
          )}
          {currentView === 'approvals' && (
            <ApprovalsPage
              onNavigateToProject={handleNavigateToProject}
              onNavigateToDeliverable={handleNavigateToDeliverable}
            />
          )}
          {currentView === 'team' && <TeamsPage />}
          {currentView === 'settings' && <SettingsPage />}
          {currentView === 'analytics' && (
            <AnalyticsPage
              organizationId={selectedOrgId}
              organizationName="Organization"
            />
          )}
          {currentView === 'organizations' && (
            <OrganizationsPage
              onSelectOrganization={(orgId) => {
                onOrgChange(orgId);
                if (!isSuperAdmin) {
                  setCurrentView('projects');
                }
              }}
            />
          )}
          {currentView === 'all-users' && <AllUsersPage selectedOrgId={selectedOrgId} />}
          {currentView === 'notifications' && (
            <NotificationsPage
              onNavigateToProject={handleNavigateToProject}
              onNavigateToDeliverable={handleNavigateToDeliverable}
            />
          )}
          {currentView === 'audit-logs' && <AuditLogsPage />}
          {currentView === 'system-logs' && <SystemLogsPage />}
          {currentView === 'workflow-templates' && <WorkflowTemplatesPage />}
          {currentView === 'team-colors' && <TeamColorSettings />}
          {currentView === 'platform-settings' && <PlatformSettingsPage />}
          {currentView === 'system-features' && <SystemFeaturesPage />}
          {currentView === 'pricing-configuration' && <PricingConfiguration />}
          {currentView === 'platform-analytics' && <PlatformAnalyticsDashboard />}

          {/* Create Project Dialog */}
          <CreateProjectDialog
            isOpen={showCreateProject}
            onClose={() => setShowCreateProject(false)}
            onCreated={(projectId) => {
              setShowCreateProject(false);
              onProjectClick(projectId);
            }}
          />
        </main>
      </div>
    </SidebarProvider>
  );
}