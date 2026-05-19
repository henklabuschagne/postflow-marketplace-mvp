import { useState, useMemo } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { Progress } from '../ui/progress';
import { 
  Search, 
  ChevronDown, 
  ChevronUp,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Flag,
  Calendar as CalendarIcon,
  User,
  ArrowRight,
  CalendarOff,
  ListChecks,
  Video,
  CheckSquare
} from 'lucide-react';
import { ScheduleTask, ScheduleMilestone, UserAvailability, TaskStatus, TaskPriority, ActionItem, ReviewSession } from '../../types/schedule.types';
import { Approval } from '../../types/approval.types';
import { format } from 'date-fns';
import { getWorkflowDisplayName } from '../../lib/permissions';
import type { RichScheduleTask } from '../../lib/schedule/converters';

// ─── Source badge config (mirrors approval source awareness) ──
const SOURCE_BADGE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  chat: { label: 'Chat', color: '#3b82f6', bg: 'bg-blue-100 text-blue-700' },
  approval: { label: 'Approval', color: '#8b5cf6', bg: 'bg-purple-100 text-purple-700' },
  review: { label: 'Review', color: '#f59e0b', bg: 'bg-amber-100 text-amber-700' },
  ai: { label: 'AI', color: '#ec4899', bg: 'bg-pink-100 text-pink-700' },
  qc: { label: 'QC', color: '#ef4444', bg: 'bg-red-100 text-red-700' },
  workflow: { label: 'Workflow', color: '#10b981', bg: 'bg-emerald-100 text-emerald-700' },
  manual: { label: 'Manual', color: '#6b7280', bg: 'bg-gray-100 text-gray-600' },
};

function TaskSourceBadge({ task }: { task: ScheduleTask }) {
  const sourceType = (task as RichScheduleTask)._sourceType || 'manual';
  if (sourceType === 'manual') return null; // Don't show badge for manual tasks (default)
  const cfg = SOURCE_BADGE_CONFIG[sourceType] || SOURCE_BADGE_CONFIG.manual;
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] ${cfg.bg}`} style={{ fontWeight: 600 }}>
      {cfg.label}
    </span>
  );
}

/** Parse "YYYY-MM-DD" as local midnight (avoids UTC-shift). */
function parseLocalDate(dateStr: string | undefined | null): Date {
  if (!dateStr) return new Date(NaN);
  const [y, m, d] = dateStr.split('-').map(Number);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return new Date(NaN);
  return new Date(y, m - 1, d);
}

/** Safely format a date, returning a fallback string for invalid dates. */
function safeFormat(date: Date, fmt: string, fallback = '—'): string {
  if (!date || isNaN(date.getTime())) return fallback;
  return format(date, fmt);
}

type SortField = 'name' | 'status' | 'priority' | 'startDate' | 'endDate' | 'progress';
type SortDirection = 'asc' | 'desc';

interface ListViewProps {
  tasks: ScheduleTask[];
  milestones: ScheduleMilestone[];
  actionItems?: ActionItem[];
  reviewSessions?: ReviewSession[];
  approvals?: Approval[];
  availability?: UserAvailability[];
  onTaskClick: (task: ScheduleTask) => void;
  onMilestoneClick: (milestone: ScheduleMilestone) => void;
}

export function ListView({ 
  tasks, 
  milestones, 
  actionItems = [],
  reviewSessions = [],
  approvals = [],
  availability = [],
  onTaskClick, 
  onMilestoneClick 
}: ListViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('startDate');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'all'>('all');
  const [filterPriority, setFilterPriority] = useState<TaskPriority | 'all'>('all');
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortDirection === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />;
  };

  const getStatusColor = (status: TaskStatus) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'in_progress': return 'bg-blue-500';
      case 'blocked': return 'bg-red-500';
      case 'review': return 'bg-yellow-500';
      case 'not_started': return 'bg-gray-400';
      default: return 'bg-gray-400';
    }
  };

  const getStatusIcon = (status: TaskStatus) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-blue-600" />;
      case 'blocked': return <AlertTriangle className="w-4 h-4 text-red-600" />;
      default: return <Clock className="w-4 h-4 text-gray-600" />;
    }
  };

  const getPriorityColor = (priority: TaskPriority) => {
    switch (priority) {
      case 'critical': return 'bg-red-600';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-blue-500';
      default: return 'bg-gray-400';
    }
  };

  // Filter and sort
  const filteredAndSortedTasks = useMemo(() => {
    let filtered = tasks.filter(task => {
      const matchesSearch = task.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           task.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = filterStatus === 'all' || task.status === filterStatus;
      const matchesPriority = filterPriority === 'all' || task.priority === filterPriority;
      return matchesSearch && matchesStatus && matchesPriority;
    });

    filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'name': comparison = a.name.localeCompare(b.name); break;
        case 'status': comparison = a.status.localeCompare(b.status); break;
        case 'priority': {
          const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
          comparison = priorityOrder[a.priority] - priorityOrder[b.priority]; break;
        }
        case 'startDate': comparison = parseLocalDate(a.startDate).getTime() - parseLocalDate(b.startDate).getTime(); break;
        case 'endDate': comparison = parseLocalDate(a.endDate).getTime() - parseLocalDate(b.endDate).getTime(); break;
        case 'progress': comparison = a.progress - b.progress; break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [tasks, searchQuery, sortField, sortDirection, filterStatus, filterPriority]);

  // Group by workflow team
  const workflowOrder = ['editing', 'vfx', 'color', 'sound-design', 'adr', 'music', 'subtitles', 'qc', 'delivery'];

  const groupedByWorkflow = useMemo(() => {
    const groups: Record<string, { color: string; name: string; tasks: ScheduleTask[] }> = {};

    filteredAndSortedTasks.forEach(task => {
      const wf = task.workflowType || 'other';
      if (!groups[wf]) {
        groups[wf] = {
          color: task.workflowColor || '#6b7280',
          name: getWorkflowDisplayName(wf),
          tasks: [],
        };
      }
      groups[wf].tasks.push(task);
    });

    // Sort groups by workflow order
    const sorted: [string, typeof groups[string]][] = Object.entries(groups).sort(([a], [b]) => {
      const aIdx = workflowOrder.indexOf(a);
      const bIdx = workflowOrder.indexOf(b);
      return (aIdx === -1 ? 999 : aIdx) - (bIdx === -1 ? 999 : bIdx);
    });

    return sorted;
  }, [filteredAndSortedTasks]);

  const upcomingMilestones = milestones
    .filter(m => !m.completed)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 3);

  const toggleGroup = (key: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Filters and Search */}
      <div className="border-b border-border bg-card p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as TaskStatus | 'all')}
            className="px-3 py-2 border border-border rounded-md bg-background text-sm"
          >
            <option value="all">All Status</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="blocked">Blocked</option>
            <option value="review">Review</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value as TaskPriority | 'all')}
            className="px-3 py-2 border border-border rounded-md bg-background text-sm"
          >
            <option value="all">All Priority</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        {/* Upcoming Milestones */}
        {upcomingMilestones.length > 0 && (
          <div className="mt-4 p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Flag className="w-4 h-4 text-orange-600" />
              <span className="text-sm font-semibold text-orange-900">Upcoming Milestones</span>
            </div>
            <div className="flex gap-2 flex-wrap">
              {upcomingMilestones.map(milestone => (
                <button
                  key={milestone.id}
                  onClick={() => onMilestoneClick(milestone)}
                  className="px-3 py-1 bg-white border border-orange-300 rounded-md text-xs hover:bg-orange-100 transition-colors"
                >
                  {milestone.name} · {safeFormat(parseLocalDate(milestone.date), 'MMM d')}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Task List */}
      <div className="flex-1 overflow-auto">
        <div className="min-w-full">
          {/* Table Header */}
          <div className="sticky top-0 bg-card border-b border-border z-10">
            <div className="grid grid-cols-12 gap-4 px-6 py-3 text-xs font-semibold text-muted-foreground">
              <button 
                onClick={() => handleSort('name')}
                className="col-span-3 flex items-center gap-1 hover:text-foreground transition-colors text-left"
              >
                Task Name {getSortIcon('name')}
              </button>
              <button 
                onClick={() => handleSort('status')}
                className="col-span-2 flex items-center gap-1 hover:text-foreground transition-colors text-left"
              >
                Status {getSortIcon('status')}
              </button>
              <button 
                onClick={() => handleSort('priority')}
                className="col-span-1 flex items-center gap-1 hover:text-foreground transition-colors text-left"
              >
                Priority {getSortIcon('priority')}
              </button>
              <button 
                onClick={() => handleSort('startDate')}
                className="col-span-2 flex items-center gap-1 hover:text-foreground transition-colors text-left"
              >
                Start {getSortIcon('startDate')}
              </button>
              <button 
                onClick={() => handleSort('endDate')}
                className="col-span-2 flex items-center gap-1 hover:text-foreground transition-colors text-left"
              >
                End {getSortIcon('endDate')}
              </button>
              <button 
                onClick={() => handleSort('progress')}
                className="col-span-2 flex items-center gap-1 hover:text-foreground transition-colors text-left"
              >
                Progress {getSortIcon('progress')}
              </button>
            </div>
          </div>

          {/* Grouped Task Rows */}
          {filteredAndSortedTasks.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <p>No tasks found</p>
              <p className="text-sm mt-1">Try adjusting your filters or search query</p>
            </div>
          ) : (
            groupedByWorkflow.map(([workflowKey, group]) => {
              const isCollapsed = collapsedGroups.has(workflowKey);
              const completedCount = group.tasks.filter(t => t.status === 'completed').length;
              const groupProgress = group.tasks.length > 0
                ? Math.round(group.tasks.reduce((sum, t) => sum + t.progress, 0) / group.tasks.length)
                : 0;

              return (
                <div key={workflowKey}>
                  {/* Team Group Header */}
                  <button
                    onClick={() => toggleGroup(workflowKey)}
                    className="w-full flex items-center gap-3 px-6 py-2.5 bg-muted/40 border-b border-border hover:bg-muted/60 transition-colors text-left"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                    <div
                      className="w-3 h-3 rounded flex-shrink-0"
                      style={{ backgroundColor: group.color }}
                    />
                    <span className="text-sm" style={{ fontWeight: 600 }}>{group.name}</span>
                    <Badge variant="secondary" className="text-xs">
                      {group.tasks.length} task{group.tasks.length !== 1 ? 's' : ''}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {completedCount}/{group.tasks.length} completed
                    </span>
                    <div className="ml-auto flex items-center gap-2">
                      <Progress value={groupProgress} className="w-20 h-1.5" />
                      <span className="text-xs text-muted-foreground w-8 text-right">{groupProgress}%</span>
                    </div>
                  </button>

                  {/* Task Rows */}
                  {!isCollapsed && (
                    <div className="divide-y divide-border">
                      {group.tasks.map(task => (
                        <button
                          key={task.id}
                          onClick={() => onTaskClick(task)}
                          className="w-full grid grid-cols-12 gap-4 px-6 py-4 hover:bg-accent/50 transition-colors text-left"
                        >
                          {/* Task Name */}
                          <div className="col-span-3 flex items-center gap-2">
                            <div
                              className="w-1 h-8 rounded-full flex-shrink-0"
                              style={{ backgroundColor: task.workflowColor || group.color }}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="font-medium truncate">{task.name}</div>
                              {task.description && (
                                <div className="text-xs text-muted-foreground truncate">{task.description}</div>
                              )}
                              <TaskSourceBadge task={task} />
                            </div>
                          </div>

                          {/* Status */}
                          <div className="col-span-2 flex items-center gap-2">
                            {getStatusIcon(task.status)}
                            <span className="text-sm capitalize">{task.status.replace('_', ' ')}</span>
                          </div>

                          {/* Priority */}
                          <div className="col-span-1 flex items-center">
                            <Badge 
                              className={`${getPriorityColor(task.priority)} text-white text-xs`}
                            >
                              {task.priority}
                            </Badge>
                          </div>

                          {/* Start Date */}
                          <div className="col-span-2 flex items-center text-sm">
                            {safeFormat(parseLocalDate(task.startDate), 'MMM d')}
                          </div>

                          {/* End Date */}
                          <div className="col-span-2 flex items-center text-sm">
                            {safeFormat(parseLocalDate(task.endDate), 'MMM d')}
                          </div>

                          {/* Progress */}
                          <div className="col-span-2 flex items-center gap-2">
                            <Progress value={task.progress} className="flex-1 h-2" />
                            <span className="text-xs text-muted-foreground w-10 text-right">
                              {task.progress}%
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Summary Footer */}
      <div className="border-t border-border bg-card px-6 py-3">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div>
            Showing {filteredAndSortedTasks.length} of {tasks.length} tasks
            {availability.length > 0 && (
              <span className="ml-4 flex items-center gap-2">
                <CalendarOff className="w-4 h-4" />
                {availability.length} availability setting(s)
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded ${getStatusColor('completed')}`} />
              <span>{tasks.filter(t => t.status === 'completed').length} Completed</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded ${getStatusColor('in_progress')}`} />
              <span>{tasks.filter(t => t.status === 'in_progress').length} In Progress</span>
            </div>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded ${getStatusColor('blocked')}`} />
              <span>{tasks.filter(t => t.status === 'blocked').length} Blocked</span>
            </div>
          </div>
        </div>
        
        {/* Availability List */}
        {availability.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border">
            <div className="flex items-center gap-2 mb-2">
              <CalendarOff className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-semibold">Team Availability</span>
            </div>
            <div className="flex gap-2 flex-wrap">
              {availability.map(avail => (
                <div
                  key={avail.id}
                  className={`px-3 py-1 rounded-md text-xs border ${
                    avail.type === 'offline' 
                      ? 'bg-gray-100 border-gray-300' 
                      : 'bg-yellow-50 border-yellow-300'
                  }`}
                >
                  <span className="font-medium">{avail.reason}</span>
                  <span className="mx-1">·</span>
                  <span>{safeFormat(parseLocalDate(avail.startDate), 'MMM d')} - {safeFormat(parseLocalDate(avail.endDate), 'MMM d')}</span>
                  {avail.type === 'partial' && (
                    <>
                      <span className="mx-1">·</span>
                      <span>{avail.hoursAvailable}h/day</span>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}