import React, { useState, useEffect } from 'react';
import { SidebarProvider } from '../ui/sidebar';
import { Monitor, Activity, Calendar, MessageSquare, GitBranch, FolderOpen, Film, Package, ArrowLeft, ShieldCheck, Eye, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { cn } from '../../lib/utils';
import { GlobalTopBar } from './GlobalTopBar';
import { ProjectContentLayout } from './ProjectContentLayout';
import { ProjectWorkspaceStreamlined } from '../workspace/ProjectWorkspaceStreamlined';
import { UnifiedDashboard } from '../dashboard/UnifiedDashboard';
import { ScheduleManager } from '../schedule/ScheduleManager';
import { MessagingHub } from '../messaging/MessagingHub';
import { VersionControlView } from '../version-control/VersionControlView';
import { AssetManagementView } from '../assets/AssetManagementView';
import { ShotManagement } from '../project/shots/ShotManagement';
import { DeliveryTrackingView } from '../delivery/DeliveryTrackingView';
import { CommandPalette } from '../search/CommandPalette';
import type { Deliverable } from '../../types/project.types';
import type { ProjectWithDeliverables } from '../../types/project.types';
import { useRBAC } from '../../hooks/useRBAC';
import { navigationService } from '../../lib/navigationService';
import type { NavigationTarget } from '../../lib/navigationService';
import { getClientReviewCoreStateForDeliverable, type ClientReviewCoreState } from '../../lib/clientReviewStateService';

interface ProjectDetailLayoutProps {
  projectId: string;
  parentProject: ProjectWithDeliverables;
  onBackToProjects: () => void;
  onBackToDeliverables: () => void;
}

type ProjectView = 'workspace' | 'dashboard' | 'schedule' | 'messages' | 'versions' | 'assets' | 'shots' | 'delivery';

interface TabItem {
  id: ProjectView;
  label: string;
  icon: React.ElementType;
}

const DEFAULT_VIEW: ProjectView = 'workspace';

function getRememberTabPreference(): boolean {
  try {
    const val = localStorage.getItem('postflow-remember-deliverable-tab');
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

function getLastTab(deliverableId: string): ProjectView {
  try {
    if (!getRememberTabPreference()) return DEFAULT_VIEW;
    const stored = localStorage.getItem(`postflow-deliverable-tab-${deliverableId}`);
    if (stored && ['workspace', 'dashboard', 'schedule', 'messages', 'versions', 'assets', 'shots', 'delivery'].includes(stored)) {
      return stored as ProjectView;
    }
  } catch {}
  return DEFAULT_VIEW;
}

function saveLastTab(deliverableId: string, tab: ProjectView) {
  try {
    localStorage.setItem(`postflow-deliverable-tab-${deliverableId}`, tab);
  } catch {}
}

export function ProjectDetailLayout({ projectId, parentProject, onBackToProjects, onBackToDeliverables }: ProjectDetailLayoutProps) {
  // Find deliverable synchronously from parent project — no loading needed
  const deliverable = parentProject.deliverables?.find(d => d.id === projectId) ?? null;

  const { ctx } = useRBAC();

  const [clientReviewCoreState, setClientReviewCoreState] = useState<ClientReviewCoreState | undefined>(() =>
    getClientReviewCoreStateForDeliverable(projectId)
  );
  const [currentView, setCurrentView] = useState<ProjectView>(() => getLastTab(projectId));
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [workspaceWorkflowTab, setWorkspaceWorkflowTab] = useState<string | undefined>(undefined);
  // Deep-link into a specific chat + message (set by approval review navigation)
  const [messagingDeepLink, setMessagingDeepLink] = useState<{ chatId?: string; messageId?: string } | undefined>(undefined);

  // Reflect client review bridge state in the deliverable header without mutating
  // the project/deliverable/version engines.
  useEffect(() => {
    const refreshClientReviewState = () => {
      setClientReviewCoreState(getClientReviewCoreStateForDeliverable(projectId));
    };

    refreshClientReviewState();
    window.addEventListener('postflow:client-review-state-changed', refreshClientReviewState);
    window.addEventListener('storage', refreshClientReviewState);
    return () => {
      window.removeEventListener('postflow:client-review-state-changed', refreshClientReviewState);
      window.removeEventListener('storage', refreshClientReviewState);
    };
  }, [projectId]);

  // When projectId changes, restore last tab — or override if a deep-link navigation is pending
  useEffect(() => {
    // Check for approval review navigation hint (set by ApprovalsPage Review button)
    try {
      const approvalNav = localStorage.getItem('postflow-approval-review-target');
      if (approvalNav) {
        const { deliverableId, targetView, workflowTab, chatId, messageId, timestamp } = JSON.parse(approvalNav);
        localStorage.removeItem('postflow-approval-review-target');
        if (deliverableId === projectId && Date.now() - timestamp < 30000) {
          const view = (targetView as ProjectView) || 'workspace';
          setCurrentView(view);
          saveLastTab(projectId, view);
          if (view === 'workspace' && workflowTab) {
            setWorkspaceWorkflowTab(workflowTab);
          } else {
            setWorkspaceWorkflowTab(undefined);
          }
          // If navigating to messages, pass along chatId + messageId for deep-link
          if (view === 'messages' && (chatId || messageId)) {
            setMessagingDeepLink({ chatId, messageId });
          } else {
            setMessagingDeepLink(undefined);
          }
          return;
        }
      }
    } catch { /* ignore */ }

    // Check for schedule focus task
    try {
      const raw = localStorage.getItem('postflow-schedule-focus-task');
      if (raw) {
        const { deliverableId, timestamp } = JSON.parse(raw);
        if (deliverableId === projectId && Date.now() - timestamp < 30000) {
          setCurrentView('schedule');
          saveLastTab(projectId, 'schedule');
          setWorkspaceWorkflowTab(undefined);
          return;
        }
      }
    } catch { /* ignore */ }
    setCurrentView(getLastTab(projectId));
    setWorkspaceWorkflowTab(undefined);
  }, [projectId]);

  // Persist tab selection
  const handleTabChange = (tab: ProjectView) => {
    setCurrentView(tab);
    saveLastTab(projectId, tab);
    // Clear workflow tab override when manually switching tabs
    if (tab !== 'workspace') {
      setWorkspaceWorkflowTab(undefined);
    }
  };

  // Cross-view sync: switch to workspace with a specific workflow tab selected
  const handleSwitchToWorkspace = (workflowTab?: string) => {
    setWorkspaceWorkflowTab(workflowTab);
    setCurrentView('workspace');
    saveLastTab(projectId, 'workspace');
  };

  // Cross-view sync: switch to schedule tab
  const handleSwitchToSchedule = () => {
    setCurrentView('schedule');
    saveLastTab(projectId, 'schedule');
  };

  // Cross-view sync: switch to messages tab
  const handleSwitchToMessages = () => {
    setCurrentView('messages');
    saveLastTab(projectId, 'messages');
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCommandPalette(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // ── Subscribe to NavigationService events for cross-view navigation ──
  useEffect(() => {
    const VALID_VIEWS: ProjectView[] = ['workspace', 'dashboard', 'schedule', 'messages', 'versions', 'assets', 'shots', 'delivery'];

    const unsub = navigationService.subscribe((target: NavigationTarget) => {
      const targetView = VALID_VIEWS.includes(target.view as ProjectView)
        ? (target.view as ProjectView)
        : 'workspace';

      // Switch to the correct tab
      if (targetView === 'workspace' && target.workflowTab) {
        setWorkspaceWorkflowTab(target.workflowTab);
      }
      setCurrentView(targetView);
      saveLastTab(projectId, targetView);

      // Store highlight target for the receiving component
      if (target.itemId) {
        try {
          // Store for schedule (tasks/deadlines)
          if (target.itemType === 'task' || target.itemType === 'deadline') {
            localStorage.setItem('postflow-schedule-focus-task', JSON.stringify({
              taskId: target.itemId,
              deliverableId: projectId,
              timestamp: Date.now(),
            }));
          }
          // Store for dashboard (approvals)
          if (target.itemType === 'approval') {
            localStorage.setItem('postflow-dashboard-focus-approval', JSON.stringify({
              approvalId: target.itemId,
              deliverableId: projectId,
              timestamp: Date.now(),
            }));
          }
          // Store for workspace (comments) — consumed by WorkflowComments
          if (target.itemType === 'comment' || target.itemType === 'review') {
            localStorage.setItem('postflow-workspace-focus-comment', JSON.stringify({
              commentId: target.itemId,
              deliverableId: projectId,
              workflowTab: target.workflowTab,
              timecode: target.timecode,
              timestamp: Date.now(),
            }));
          }
        } catch { /* ignore */ }
      }

      // Attempt DOM highlight after the tab renders
      if (target.itemId) {
        navigationService.highlightItem(target.itemId, target.highlightDuration || 3000);
      }
    });

    return unsub;
  }, [projectId]);

  const allTabs: TabItem[] = [
    { id: 'workspace', label: 'Workspace', icon: Monitor },
    { id: 'versions', label: 'Versions', icon: GitBranch },
    { id: 'assets', label: 'Assets', icon: FolderOpen },
    { id: 'shots', label: 'Shots', icon: Film },
    { id: 'delivery', label: 'Delivery', icon: Package },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'dashboard', label: 'Dashboard', icon: Activity },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
  ];

  // Filter tabs based on user role permissions
  const visibleTabIds = new Set<string>(ctx.visibleProjectTabs);
  const tabs = allTabs.filter(t => visibleTabIds.has(t.id));

  // If current view is no longer visible, fall back to first available tab
  if (tabs.length > 0 && !visibleTabIds.has(currentView)) {
    // Use effect would cause a flash — just override the render value
    const fallback = tabs[0].id;
    if (currentView !== fallback) {
      // Schedule a state update for next render
      setTimeout(() => setCurrentView(fallback), 0);
    }
  }

  if (!deliverable) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8 text-center">
          <h3 className="text-xl mb-2" style={{ fontWeight: 600 }}>Deliverable not found</h3>
          <Button onClick={onBackToProjects}>Back</Button>
        </Card>
      </div>
    );
  }

  const isReadOnly = ctx.isReadOnly || (!ctx.isOrgAdmin && !ctx.isTeamMember);

  return (
    <SidebarProvider>
      <div className="pf-page-shell flex flex-col h-full w-full max-w-full min-w-0 bg-background overflow-x-hidden">
        {/* Deliverable context header */}
        <div className="border-b border-border bg-card px-4 sm:px-6 py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between min-w-0">
            <div className="flex items-start gap-3 min-w-0">
              <Button variant="ghost" size="sm" onClick={onBackToDeliverables} className="shrink-0 mt-0.5">
                <ArrowLeft className="w-4 h-4 mr-2" />
                {parentProject.deliverableTerminologyPlural || 'Deliverables'}
              </Button>
              <div className="min-w-0">
                <div className="text-xs text-muted-foreground mb-1 truncate">
                  {parentProject.name} · {parentProject.deliverableTerminology || 'Deliverable'} workspace
                </div>
                <h1 className="text-xl sm:text-2xl font-semibold truncate">{deliverable.name}</h1>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <Badge variant="secondary" className="capitalize">{deliverable.status}</Badge>
                  {clientReviewCoreState && (
                    <Badge variant="outline" className={`gap-1 ${clientReviewCoreState.badgeClassName}`}>
                      {clientReviewCoreState.status === 'approved' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : clientReviewCoreState.status === 'changes-requested' ? (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                      {clientReviewCoreState.syncLabel}
                    </Badge>
                  )}
                  {deliverable.workflows?.slice(0, 4).map((workflow) => (
                    <Badge key={workflow} variant="outline" className="capitalize">{workflow}</Badge>
                  ))}
                  <Badge variant="outline" className="gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {ctx.isOrgAdmin ? 'Project manager' : ctx.isTeamMember ? 'Contributor' : 'Shared access'}
                  </Badge>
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

          {clientReviewCoreState && (
            <Card className="mt-4 border-amber-500/20 bg-amber-500/5 p-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-semibold flex items-center gap-2">
                    {clientReviewCoreState.status === 'approved' ? (
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                    ) : clientReviewCoreState.status === 'changes-requested' ? (
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                    ) : (
                      <Eye className="w-4 h-4 text-amber-600" />
                    )}
                    Client review synced to workspace
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {clientReviewCoreState.syncDescription}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Badge variant="outline" className="bg-background text-xs">
                    {clientReviewCoreState.commentCount} comment{clientReviewCoreState.commentCount === 1 ? '' : 's'}
                  </Badge>
                  <Badge variant="outline" className="bg-background text-xs">
                    {clientReviewCoreState.downloads} download{clientReviewCoreState.downloads === 1 ? '' : 's'}
                  </Badge>
                  <Badge variant="outline" className="bg-background text-xs">
                    Updated {clientReviewCoreState.updatedAt.toLocaleDateString()}
                  </Badge>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Tabs bar */}
        <div className="border-b border-border bg-card px-4 sm:px-6 pf-local-x-scroll">
          {/* Tab Navigation */}
          <div className="flex items-center gap-1 -mb-px">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = currentView === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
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
        {currentView === 'workspace' && (
          <ProjectContentLayout fullWidth padding="p-0" maxWidth="w-full">
            <ProjectWorkspaceStreamlined projectId={deliverable.id} projectName={deliverable.name} initialWorkflowTab={workspaceWorkflowTab} />
          </ProjectContentLayout>
        )}
        {currentView === 'dashboard' && (
          <ProjectContentLayout fullWidth padding="p-0" maxWidth="w-full">
            <UnifiedDashboard projectId={deliverable.id} projectName={deliverable.name} parentProjectId={parentProject.id} onSwitchToWorkspace={handleSwitchToWorkspace} onSwitchToSchedule={handleSwitchToSchedule} onSwitchToMessages={handleSwitchToMessages} />
          </ProjectContentLayout>
        )}
        {currentView === 'schedule' && (
          <ProjectContentLayout fullWidth padding="p-0" maxWidth="w-full">
            <ScheduleManager projectId={deliverable.id} projectName={deliverable.name} isDeliverableView={true} />
          </ProjectContentLayout>
        )}
        {currentView === 'messages' && (
          <ProjectContentLayout fullWidth padding="p-0" maxWidth="w-full">
            <MessagingHub 
              projectId={deliverable.id} 
              projectName={deliverable.name}
              deliverableId={deliverable.id}
              deliverableName={deliverable.name}
              parentProjectId={parentProject.id}
              deepLink={messagingDeepLink}
            />
          </ProjectContentLayout>
        )}
        {currentView === 'versions' && (
          <ProjectContentLayout fullWidth padding="p-0" maxWidth="w-full">
            <VersionControlView deliverableId={deliverable.id} deliverableName={deliverable.name} />
          </ProjectContentLayout>
        )}
        {currentView === 'assets' && (
          <ProjectContentLayout fullWidth padding="p-0" maxWidth="w-full">
            <AssetManagementView deliverableId={deliverable.id} deliverableName={deliverable.name} />
          </ProjectContentLayout>
        )}
        {currentView === 'shots' && (
          <ProjectContentLayout fullWidth padding="p-0" maxWidth="w-full">
            <ShotManagement projectId={parentProject.id} projectName={parentProject.name} />
          </ProjectContentLayout>
        )}
        {currentView === 'delivery' && (
          <ProjectContentLayout fullWidth padding="p-0" maxWidth="w-full">
            <div className="p-4 sm:p-6 min-w-0">
              <DeliveryTrackingView projectId={parentProject.id} deliverableId={deliverable.id} />
            </div>
          </ProjectContentLayout>
        )}

        {/* Command Palette */}
        <CommandPalette
          isOpen={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
        />
      </div>
    </SidebarProvider>
  );
}