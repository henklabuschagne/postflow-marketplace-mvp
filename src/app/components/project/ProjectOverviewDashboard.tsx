import { useMemo } from 'react';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import {
  Calendar,
  CalendarClock,
  Users,
  FolderOpen,
  Target,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Film,
  Music,
  Package,
  BarChart3,
  Milestone,
  FileText,
  UserPlus,
} from 'lucide-react';
import type { ProjectWithDeliverables } from '../../types/project.types';
import { useAppStore } from '../../hooks/useAppStore';
import {
  ProductionLifecycleStrip,
  ProjectCommercialModelCard,
  ProjectParticipationMiniCard,
} from '../participation/ParticipationModelCards';

interface ProjectOverviewDashboardProps {
  project: ProjectWithDeliverables;
}

/** Format a Date relative to now */
function formatRelativeTime(date: Date): string {
  const now = Date.now();
  const diffMs = now - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

function getActivityIcon(type: string) {
  switch (type) {
    case 'version-upload': return <TrendingUp className="w-4 h-4 text-blue-600" />;
    case 'approval-decision': return <CheckCircle2 className="w-4 h-4 text-green-600" />;
    case 'status-change': return <AlertCircle className="w-4 h-4 text-yellow-600" />;
    case 'comment': return <FileText className="w-4 h-4 text-purple-600" />;
    case 'deliverable-created': return <Package className="w-4 h-4 text-blue-600" />;
    case 'project-created': return <Film className="w-4 h-4 text-indigo-600" />;
    case 'team-change': return <UserPlus className="w-4 h-4 text-orange-600" />;
    case 'team': return <Users className="w-4 h-4 text-orange-600" />;
    default: return <Clock className="w-4 h-4 text-muted-foreground" />;
  }
}

function getActivityBg(type: string) {
  switch (type) {
    case 'version-upload': return 'bg-blue-500/10';
    case 'approval-decision': return 'bg-green-500/10';
    case 'status-change': return 'bg-yellow-500/10';
    case 'comment': return 'bg-purple-500/10';
    case 'deliverable-created': return 'bg-blue-500/10';
    case 'project-created': return 'bg-indigo-500/10';
    case 'team-change': case 'team': return 'bg-orange-500/10';
    default: return 'bg-muted';
  }
}

export function ProjectOverviewDashboard({
  project,
}: ProjectOverviewDashboardProps) {
  const { reads } = useAppStore('activity', 'schedule', 'team', 'approvals');

  // Calculate statistics from deliverables
  const totalDeliverables = project.deliverables?.length || 0;
  const completedDeliverables = project.deliverables?.filter(d => d.status === 'delivered' || d.status === 'final').length || 0;
  const inReviewDeliverables = project.deliverables?.filter(d => d.status === 'review').length || 0;
  const activeDeliverables = project.deliverables?.filter(d => d.status === 'active').length || 0;

  const completionPercentage = totalDeliverables > 0 
    ? Math.round((completedDeliverables / totalDeliverables) * 100)
    : 0;

  // Real activity from store, filtered to this project
  const projectActivity = useMemo(() => {
    return reads.getActivityByProject(project.id).slice(0, 6);
  }, [project.id, reads]);

  // Real milestones from store schedule
  const milestones = useMemo(() => {
    return reads.getScheduleByProject(project.id)
      .filter(t => t.isMilestone)
      .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())
      .slice(0, 5);
  }, [project.id, reads]);

  // Team count
  const teamMembers = useMemo(() => reads.getTeamByProject(project.id), [project.id, reads]);

  // Pending approvals for this project
  const pendingApprovals = useMemo(() => {
    return reads.getApprovalsByProject(project.id).filter(a => a.status === 'pending');
  }, [project.id, reads]);

  // Overdue tasks across all deliverables in this project
  const overdueTasks = useMemo(() => {
    const allTasks = reads.getScheduleByProject(project.id);
    const now = Date.now();
    return allTasks
      .filter(t => !t.isMilestone && t.status !== 'completed' && new Date(t.endDate).getTime() < now)
      .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime());
  }, [project.id, reads]);

  // Get project type icon
  const getProjectTypeIcon = () => {
    switch (project.type) {
      case 'tv': return <Film className="w-5 h-5" />;
      case 'movie': return <Film className="w-5 h-5" />;
      case 'music': return <Music className="w-5 h-5" />;
      default: return <Package className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-6 p-6 w-full">
      {/* Header Stats */}
      <div className={`grid grid-cols-1 md:grid-cols-2 ${overdueTasks.length > 0 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'} gap-4`}>
        {/* Total Deliverables */}
        <Card className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total {project.deliverableTerminologyPlural}</p>
              <p className="text-3xl mt-1" style={{ fontWeight: 700 }}>{totalDeliverables}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Package className="w-5 h-5 text-blue-600" />
            </div>
          </div>
        </Card>

        {/* Completed */}
        <Card className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Completed</p>
              <p className="text-3xl mt-1" style={{ fontWeight: 700 }}>{completedDeliverables}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            </div>
          </div>
          <div className="mt-2">
            <Progress value={completionPercentage} className="h-1.5" />
            <p className="text-xs text-muted-foreground mt-1">{completionPercentage}% complete</p>
          </div>
        </Card>

        {/* In Progress */}
        <Card className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">In Progress</p>
              <p className="text-3xl mt-1" style={{ fontWeight: 700 }}>{activeDeliverables}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
          </div>
        </Card>

        {/* In Review */}
        <Card className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">In Review</p>
              <p className="text-3xl mt-1" style={{ fontWeight: 700 }}>{inReviewDeliverables}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-purple-600" />
            </div>
          </div>
        </Card>

        {/* Pending Approvals */}
        <Card className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Pending Approvals</p>
              <p className="text-3xl mt-1" style={{ fontWeight: 700 }}>{pendingApprovals.length}</p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
              <Target className="w-5 h-5 text-orange-600" />
            </div>
          </div>
        </Card>

        {/* Overdue Tasks */}
        {overdueTasks.length > 0 && (
          <Card className="p-4 border-orange-200 bg-orange-50/50">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Overdue Tasks</p>
                <p className="text-3xl mt-1 text-orange-600" style={{ fontWeight: 700 }}>{overdueTasks.length}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-orange-600" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">needs attention</p>
          </Card>
        )}
      </div>

      {/* Production Model & Participation Clarity - read-only UI, no engine changes */}
      <ProductionLifecycleStrip project={project} />
      <ProjectCommercialModelCard project={project} />

      {/* Overdue Tasks Summary */}
      {overdueTasks.length > 0 && (
        <Card className="p-6 border-orange-200 bg-orange-50/30">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg flex items-center gap-2" style={{ fontWeight: 600 }}>
              <AlertTriangle className="w-5 h-5 text-orange-600" />
              Overdue Tasks
            </h3>
            <Badge variant="secondary" className="bg-orange-100 text-orange-700 border-orange-200">
              {overdueTasks.length} overdue
            </Badge>
          </div>
          <div className="space-y-2">
            {overdueTasks.slice(0, 6).map((task) => {
              const daysOverdue = Math.ceil((Date.now() - new Date(task.endDate).getTime()) / 86400000);
              const assignee = task.assignedTo?.[0];
              const tm = assignee ? teamMembers.find(m => m.id === assignee || m.name === assignee) : null;
              const deliverable = project.deliverables?.find(d => d.id === task.deliverableId);
              return (
                <div key={task.id} className="flex items-center justify-between p-3 bg-white rounded-lg border border-orange-100">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${daysOverdue > 3 ? 'bg-red-500' : 'bg-orange-500'}`} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm truncate" style={{ fontWeight: 500 }}>{task.title}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {deliverable && (
                          <span className="text-xs text-muted-foreground truncate">{deliverable.name}</span>
                        )}
                        {task.workflowType && (
                          <Badge variant="outline" className="text-xs px-1.5 py-0">{task.workflowType}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0 ml-3">
                    {tm && (
                      <div className="flex items-center gap-1.5">
                        <div
                          className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs"
                          style={{ backgroundColor: tm.color || '#6b7280', fontWeight: 600 }}
                        >
                          {tm.avatar || tm.name.split(' ').map(n => n[0]).join('')}
                        </div>
                        <span className="text-xs text-muted-foreground">{tm.name.split(' ')[0]}</span>
                      </div>
                    )}
                    <Badge
                      variant="outline"
                      className={`text-xs ${daysOverdue > 3 ? 'text-red-600 border-red-300' : 'text-orange-600 border-orange-300'}`}
                    >
                      <CalendarClock className="w-3 h-3 mr-1" />
                      {daysOverdue}d overdue
                    </Badge>
                  </div>
                </div>
              );
            })}
            {overdueTasks.length > 6 && (
              <p className="text-xs text-muted-foreground text-center pt-1">
                +{overdueTasks.length - 6} more overdue tasks
              </p>
            )}
          </div>
        </Card>
      )}

      {/* Project Info & Team Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Project Information */}
        <Card className="p-6 lg:col-span-2">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="text-lg flex items-center gap-2" style={{ fontWeight: 600 }}>
                {getProjectTypeIcon()}
                Project Information
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {project.description || 'No description available'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground">Project Type</p>
              <p className="capitalize" style={{ fontWeight: 500 }}>{project.type}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Status</p>
              <Badge variant="outline" className="capitalize">{project.status}</Badge>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Client</p>
              <p style={{ fontWeight: 500 }}>{project.metadata?.clientName || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Created</p>
              <p style={{ fontWeight: 500 }}>{new Date(project.createdAt).toLocaleDateString()}</p>
            </div>
            {project.metadata?.productionCompany && (
              <div>
                <p className="text-xs text-muted-foreground">Production Company</p>
                <p style={{ fontWeight: 500 }}>{project.metadata.productionCompany}</p>
              </div>
            )}
            {project.metadata?.totalDuration && (
              <div>
                <p className="text-xs text-muted-foreground">Total Duration</p>
                <p style={{ fontWeight: 500 }}>{project.metadata.totalDuration} min</p>
              </div>
            )}
          </div>
        </Card>

        {/* Team Summary */}
        <Card className="p-6">
          <h3 className="text-lg mb-4 flex items-center gap-2" style={{ fontWeight: 600 }}>
            <Users className="w-5 h-5" />
            Team ({teamMembers.length})
          </h3>
          {teamMembers.length > 0 ? (
            <div className="space-y-3">
              {teamMembers.slice(0, 5).map((member) => (
                <div key={member.id} className="flex items-center gap-3">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs"
                    style={{ backgroundColor: member.color || '#6b7280', fontWeight: 600 }}
                  >
                    {member.avatar || member.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate" style={{ fontWeight: 500 }}>{member.name}</p>
                    <p className="text-xs text-muted-foreground">{member.role}</p>
                  </div>
                  <Badge variant="outline" className="text-xs">{member.status}</Badge>
                </div>
              ))}
              {teamMembers.length > 5 && (
                <p className="text-xs text-muted-foreground text-center pt-1">
                  +{teamMembers.length - 5} more members
                </p>
              )}
            </div>
          ) : (
            <div className="text-center py-4 text-muted-foreground">
              <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No team members yet</p>
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ProjectParticipationMiniCard project={project} />
        <Card className="p-5 lg:col-span-2 border-border/60">
          <h3 className="text-lg mb-2 flex items-center gap-2" style={{ fontWeight: 700 }}>
            <Target className="w-5 h-5 text-indigo-600" />
            Production model note
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            This summary is intentionally read-only. It explains how project work, approvals, and participation points fit together without changing the existing project, deliverable, schedule, version, or approval engines.
          </p>
        </Card>
      </div>

      {/* Milestones & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Upcoming Milestones */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg flex items-center gap-2" style={{ fontWeight: 600 }}>
              <Milestone className="w-5 h-5" />
              Milestones
            </h3>
            <Badge variant="secondary">{milestones.length}</Badge>
          </div>

          {milestones.length > 0 ? (
            <div className="space-y-3">
              {milestones.map((milestone) => {
                const daysUntil = Math.ceil(
                  (new Date(milestone.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                );
                const isPast = daysUntil < 0;
                return (
                  <div key={milestone.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${milestone.status === 'completed' ? 'bg-green-500' : isPast ? 'bg-red-500' : 'bg-blue-500'}`} />
                      <div>
                        <p className="text-sm" style={{ fontWeight: 500 }}>{milestone.title}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {new Date(milestone.endDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-xs ${milestone.status === 'completed' ? 'text-green-600 border-green-300' : isPast ? 'text-red-600 border-red-300' : ''}`}
                    >
                      {milestone.status === 'completed' ? 'Done' : isPast ? `${Math.abs(daysUntil)}d overdue` : `${daysUntil}d`}
                    </Badge>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Target className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No milestones set</p>
              <p className="text-xs mt-1">Add milestones in the Schedule tab</p>
            </div>
          )}
        </Card>

        {/* Recent Activity — from store */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg flex items-center gap-2" style={{ fontWeight: 600 }}>
              <TrendingUp className="w-5 h-5" />
              Recent Activity
            </h3>
            <Badge variant="secondary">{projectActivity.length}</Badge>
          </div>

          {projectActivity.length > 0 ? (
            <div className="space-y-3">
              {projectActivity.map((act) => (
                <div key={act.id} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${getActivityBg(act.type)}`}>
                    {getActivityIcon(act.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm" style={{ fontWeight: 500 }}>{act.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {act.userName} · {formatRelativeTime(act.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No activity yet</p>
            </div>
          )}
        </Card>
      </div>

      {/* Deliverables Progress Chart */}
      <Card className="p-6">
        <h3 className="text-lg mb-4 flex items-center gap-2" style={{ fontWeight: 600 }}>
          <BarChart3 className="w-5 h-5" />
          {project.deliverableTerminologyPlural} Progress Overview
        </h3>
        
        <div className="space-y-3">
          {project.deliverables?.slice(0, 5).map((deliverable) => {
            const workflowCount = deliverable.workflows?.length || 0;
            const totalWorkflows = 10;
            const progressPercentage = (workflowCount / totalWorkflows) * 100;

            return (
              <div key={deliverable.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm" style={{ fontWeight: 500 }}>{deliverable.name}</span>
                    <Badge variant="outline" className="text-xs capitalize">
                      {deliverable.status}
                    </Badge>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {workflowCount}/{totalWorkflows} workflows
                  </span>
                </div>
                <Progress value={progressPercentage} className="h-2" />
              </div>
            );
          })}
        </div>

        {(!project.deliverables || project.deliverables.length === 0) && (
          <div className="text-center py-8 text-muted-foreground">
            <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No {project.deliverableTerminologyPlural.toLowerCase()} yet</p>
          </div>
        )}
      </Card>
    </div>
  );
}
