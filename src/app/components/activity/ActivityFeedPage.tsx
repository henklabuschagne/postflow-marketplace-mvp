import { useState } from 'react';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  Activity, FileText, MessageSquare, UserPlus, CheckCircle2, Upload, Clock,
  ChevronDown, ChevronRight, Search, Filter, FileVideo, Palette, Music,
  Volume2, Sparkles, Film, Eye, Clapperboard, ExternalLink
} from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';
import { useRBAC } from '../../hooks/useRBAC';
import { RoleEmptyState } from '../common/RoleEmptyState';
import { getClientReviewActivityItems } from '../../lib/clientReviewStateService';
import { getParticipationAwardActivityItems } from '../../lib/participationAwardStateService';

type ActivityType = 'comment' | 'upload' | 'approval' | 'version' | 'status' | 'team' | 'review';

interface ActivityItem {
  id: string;
  type: ActivityType;
  user: string;
  avatar: string;
  action: string;
  detail?: string;
  projectId: string;
  projectName: string;
  deliverableId?: string;
  deliverableName?: string;
  workflow?: string;
  workflowColor?: string;
  timestamp: Date;
}

interface ActivityFeedPageProps {
  onNavigateToProject?: (projectId: string) => void;
  onNavigateToDeliverable?: (projectId: string, deliverableId: string) => void;
}

// No more hardcoded mock data — all activity comes from the store

export function ActivityFeedPage({ onNavigateToProject, onNavigateToDeliverable }: ActivityFeedPageProps = {}) {
  const { activity: storeActivity } = useAppStore('activity');
  const { filterActivity, hasProjectAccess } = useRBAC();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<ActivityType | 'all'>('all');
  const [collapsedProjects, setCollapsedProjects] = useState<Set<string>>(new Set());
  const [collapsedDeliverables, setCollapsedDeliverables] = useState<Set<string>>(new Set());

  // Scope activity to what the current user should see (mimics backend authorization)
  const scopedActivity = filterActivity(storeActivity);

  // Map store activity entries into the local ActivityItem shape.
  // Client review bridge activity is merged read-only from localStorage so the client portal can feed the internal MVP view without changing the activity engine.
  const storeActivityItems: ActivityItem[] = scopedActivity
    .filter(a => a.projectId) // only show entries with a project context
    .map(a => ({
      id: a.id,
      type: (a.type === 'version-upload' ? 'upload' : a.type === 'approval-decision' ? 'approval' : a.type === 'deliverable-created' ? 'status' : a.type === 'project-created' ? 'status' : a.type === 'team-change' ? 'team' : a.type === 'status-change' ? 'status' : a.type) as ActivityType,
      user: a.userName,
      avatar: a.userName.split(' ').map(n => n[0]).join('').slice(0, 2),
      action: a.title,
      detail: a.description,
      projectId: a.projectId!,
      projectName: a.projectName || '',
      deliverableId: a.deliverableId,
      deliverableName: a.deliverableName,
      workflow: a.metadata?.workflow,
      workflowColor: a.metadata?.workflowColor,
      timestamp: a.timestamp,
    }));

  const clientReviewActivityItems: ActivityItem[] = getClientReviewActivityItems()
    .filter(item => hasProjectAccess(item.projectId));
  const participationAwardActivityItems: ActivityItem[] = getParticipationAwardActivityItems()
    .filter(item => hasProjectAccess(item.projectId));

  const allActivity: ActivityItem[] = [...storeActivityItems, ...clientReviewActivityItems, ...participationAwardActivityItems];

  const filteredActivity = allActivity.filter((item) => {
    const matchesSearch =
      item.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.deliverableName?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    const matchesType = typeFilter === 'all' || item.type === typeFilter;
    return matchesSearch && matchesType;
  });

  // Group by project, then by deliverable
  const groupedByProject = filteredActivity.reduce<Record<string, { projectName: string; items: ActivityItem[] }>>((acc, item) => {
    if (!acc[item.projectId]) {
      acc[item.projectId] = { projectName: item.projectName, items: [] };
    }
    acc[item.projectId].items.push(item);
    return acc;
  }, {});

  const toggleProject = (projectId: string) => {
    setCollapsedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };

  const toggleDeliverable = (key: string) => {
    setCollapsedDeliverables((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const getIcon = (type: ActivityType) => {
    switch (type) {
      case 'comment': return <MessageSquare className="w-4 h-4" />;
      case 'upload': return <Upload className="w-4 h-4" />;
      case 'approval': return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case 'version': return <FileVideo className="w-4 h-4 text-blue-600" />;
      case 'status': return <Activity className="w-4 h-4 text-orange-600" />;
      case 'team': return <UserPlus className="w-4 h-4 text-purple-600" />;
      case 'review': return <Eye className="w-4 h-4 text-amber-600" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getIconBg = (type: ActivityType) => {
    switch (type) {
      case 'comment': return 'bg-blue-500/10';
      case 'upload': return 'bg-green-500/10';
      case 'approval': return 'bg-green-500/10';
      case 'version': return 'bg-blue-500/10';
      case 'status': return 'bg-orange-500/10';
      case 'team': return 'bg-purple-500/10';
      case 'review': return 'bg-amber-500/10';
      default: return 'bg-muted';
    }
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  const typeFilters: { id: ActivityType | 'all'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'comment', label: 'Comments' },
    { id: 'upload', label: 'Uploads' },
    { id: 'version', label: 'Versions' },
    { id: 'approval', label: 'Approvals' },
    { id: 'review', label: 'Reviews' },
    { id: 'status', label: 'Status' },
    { id: 'team', label: 'Team' },
  ];

  const projectEntries = Object.entries(groupedByProject).sort(
    (a, b) => Math.max(...b[1].items.map((i) => i.timestamp.getTime())) - Math.max(...a[1].items.map((i) => i.timestamp.getTime()))
  );

  return (
    <div className="pf-page-shell bg-background p-4 sm:p-6 w-full max-w-full overflow-x-hidden">
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-0 sm:min-w-[200px] max-w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search activity..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-1 flex-wrap">
            {typeFilters.map((f) => (
              <Button
                key={f.id}
                variant={typeFilter === f.id ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setTypeFilter(f.id)}
              >
                {f.label}
              </Button>
            ))}
          </div>
          <div className="ml-auto text-sm text-muted-foreground">
            {filteredActivity.length} activities across {projectEntries.length} projects
          </div>
        </div>

        {/* Grouped Activity */}
        <div className="space-y-3">
          {projectEntries.map(([projectId, { projectName, items }]) => {
            const isProjectCollapsed = collapsedProjects.has(projectId);

            // Group by deliverable within project
            const byDeliverable: Record<string, { name: string; items: ActivityItem[] }> = {};
            const projectLevel: ActivityItem[] = [];
            items.forEach((item) => {
              if (item.deliverableId && item.deliverableName) {
                if (!byDeliverable[item.deliverableId]) {
                  byDeliverable[item.deliverableId] = { name: item.deliverableName, items: [] };
                }
                byDeliverable[item.deliverableId].items.push(item);
              } else {
                projectLevel.push(item);
              }
            });

            const latestTime = Math.max(...items.map((i) => i.timestamp.getTime()));

            return (
              <Card key={projectId} className="overflow-hidden">
                {/* Project Header */}
                <div className="flex items-center">
                  <button
                    onClick={() => toggleProject(projectId)}
                    className="flex-1 flex items-center gap-3 px-5 py-3.5 hover:bg-muted/50 transition-colors"
                  >
                    {isProjectCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    )}
                    <Film className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <span className="font-semibold">{projectName}</span>
                    <Badge variant="secondary" className="text-xs">{items.length}</Badge>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {formatTimestamp(new Date(latestTime))}
                    </span>
                  </button>
                  {onNavigateToProject && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mr-2 text-muted-foreground hover:text-foreground"
                      onClick={() => onNavigateToProject(projectId)}
                      title="Go to project"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>

                {!isProjectCollapsed && (
                  <div className="border-t border-border">
                    {/* Project-level items (no deliverable) */}
                    {projectLevel.map((item) => (
                      <ActivityRow key={item.id} item={item} getIcon={getIcon} getIconBg={getIconBg} formatTimestamp={formatTimestamp} />
                    ))}

                    {/* Deliverable groups */}
                    {Object.entries(byDeliverable)
                      .sort((a, b) => Math.max(...b[1].items.map((i) => i.timestamp.getTime())) - Math.max(...a[1].items.map((i) => i.timestamp.getTime())))
                      .map(([delId, { name, items: delItems }]) => {
                        const delKey = `${projectId}-${delId}`;
                        const isDelCollapsed = collapsedDeliverables.has(delKey);

                        return (
                          <div key={delId}>
                            <div className="flex items-center border-t border-border/50">
                              <button
                                onClick={() => toggleDeliverable(delKey)}
                                className="flex-1 flex items-center gap-2.5 px-5 py-2.5 pl-10 hover:bg-muted/30 transition-colors"
                              >
                                {isDelCollapsed ? (
                                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                                )}
                                <Clapperboard className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                                <span className="text-sm font-medium">{name}</span>
                                {delItems[0]?.workflow && (
                                  <Badge
                                    variant="outline"
                                    className="text-xs"
                                    style={{
                                      borderColor: delItems[0].workflowColor,
                                      color: delItems[0].workflowColor,
                                      backgroundColor: `${delItems[0].workflowColor}10`,
                                    }}
                                  >
                                    {delItems[0].workflow}
                                  </Badge>
                                )}
                                <span className="text-xs text-muted-foreground ml-auto">
                                  {delItems.length} {delItems.length === 1 ? 'activity' : 'activities'}
                                </span>
                              </button>
                              {onNavigateToDeliverable && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="mr-2 text-muted-foreground hover:text-foreground"
                                  onClick={() => onNavigateToDeliverable(projectId, delId)}
                                  title="Go to deliverable"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                </Button>
                              )}
                            </div>
                            {!isDelCollapsed &&
                              delItems.map((item) => (
                                <ActivityRow
                                  key={item.id}
                                  item={item}
                                  getIcon={getIcon}
                                  getIconBg={getIconBg}
                                  formatTimestamp={formatTimestamp}
                                  indent
                                  onNavigate={onNavigateToDeliverable ? () => onNavigateToDeliverable(item.projectId, item.deliverableId!) : undefined}
                                />
                              ))}
                          </div>
                        );
                      })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        {filteredActivity.length === 0 && (
          <RoleEmptyState
            icon={Activity}
            title={searchQuery ? 'No matching activity found' : 'No production activity yet'}
            description={
              searchQuery
                ? 'Try clearing your search or filters. Activity is also scoped to projects and deliverables your role can access.'
                : 'Project updates, version activity, comments, approvals, uploads, and team changes will appear here when work starts.'
            }
            guidance="This feed is intentionally role-scoped so talent, viewers, clients, producers, and admins do not see unrelated project history."
            secondaryAction={searchQuery ? { label: 'Clear Search', onClick: () => setSearchQuery('') } : undefined}
          />
        )}
      </div>
    </div>
  );
}

function ActivityRow({
  item,
  getIcon,
  getIconBg,
  formatTimestamp,
  indent,
  onNavigate,
}: {
  item: ActivityItem;
  getIcon: (type: ActivityType) => JSX.Element;
  getIconBg: (type: ActivityType) => string;
  formatTimestamp: (d: Date) => string;
  indent?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <div
      className={`flex items-start gap-3 px-5 py-3 hover:bg-muted/20 transition-colors border-t border-border/30 ${indent ? 'pl-16' : 'pl-10'} ${onNavigate ? 'cursor-pointer' : ''}`}
      onClick={onNavigate}
    >
      <div className={`w-8 h-8 rounded-full ${getIconBg(item.type)} flex items-center justify-center flex-shrink-0 mt-0.5`}>
        {getIcon(item.type)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm">
          <span className="font-medium">{item.user}</span>{' '}
          <span className="text-muted-foreground">{item.action}</span>
        </p>
        {item.detail && (
          <p className="text-xs text-muted-foreground mt-1 line-clamp-2 italic">"{item.detail}"</p>
        )}
      </div>
      <span className="text-xs text-muted-foreground flex-shrink-0 mt-0.5">
        {formatTimestamp(item.timestamp)}
      </span>
    </div>
  );
}