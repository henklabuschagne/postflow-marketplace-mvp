import { useState, useMemo, useCallback } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Progress } from '../ui/progress';
import { Separator } from '../ui/separator';
import { Slider } from '../ui/slider';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import {
  Calendar as CalendarIcon,
  GanttChart,
  Plus,
  Flag,
  Search,
  Download,
  Target,
  CheckCircle2,
  Circle,
  AlertCircle,
  Clock,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Layers,
  Users,
  Link2,
  FileText,
  Pencil,
  X,
  AlertTriangle,
  Save,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { ScheduleTemplate, ScheduleStats } from '../layouts/content-templates/ScheduleTemplate';
import { cn } from '../../lib/utils';
import type { ProjectWithDeliverables } from '../../types/project.types';
import type { WorkflowType } from '../../types/workflow.types';
import { getTeamColor } from '../../lib/teamColors';
import { useAppStore } from '../../hooks/useAppStore';
import type { ScheduleTask } from '../../lib/appStore';
import { getWorkflowDisplayName } from '../../lib/permissions';
import { toast } from 'sonner@2.0.3';
import {
  format,
  differenceInDays,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  isSameMonth,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  isToday as isDateToday,
} from 'date-fns';

type ViewMode = 'gantt' | 'calendar' | 'list';
type TaskStatus = 'not-started' | 'in-progress' | 'completed' | 'overdue' | 'blocked' | 'review' | 'cancelled';
type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

interface ProjectScheduleTask {
  id: string;
  title: string;
  description?: string;
  deliverableId: string | 'project-level';
  startDate: string;
  endDate: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo?: string[];
  dependencies?: string[];
  progress: number;
  isProjectMilestone: boolean;
  workflowType?: WorkflowType;
  workflowColor?: string;
  notes?: string;
  requiresApproval?: boolean;
  duration?: number;
  sourceTaskId?: string;
}

interface ProjectScheduleViewProps {
  project: ProjectWithDeliverables;
}

// Convert store ScheduleTask to our ProjectScheduleTask shape
function storeTaskToProjectTask(t: ScheduleTask): ProjectScheduleTask {
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    deliverableId: t.deliverableId || 'project-level',
    startDate: t.startDate,
    endDate: t.endDate,
    status: t.status,
    priority: t.priority,
    assignedTo: t.assignedTo,
    progress: t.progress,
    isProjectMilestone: t.isMilestone,
    workflowType: t.workflowType as WorkflowType | undefined,
    workflowColor: t.workflowColor || (t.workflowType ? getTeamColor(t.workflowType as WorkflowType).color : '#6b7280'),
    notes: t.notes,
  };
}

// Shared helpers
function getStatusIcon(status: TaskStatus, size: 'sm' | 'md' = 'md') {
  const cls = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4';
  switch (status) {
    case 'completed': return <CheckCircle2 className={`${cls} text-green-600`} />;
    case 'in-progress': return <Clock className={`${cls} text-blue-600`} />;
    case 'overdue': return <AlertCircle className={`${cls} text-red-600`} />;
    case 'blocked': return <AlertTriangle className={`${cls} text-orange-600`} />;
    default: return <Circle className={`${cls} text-muted-foreground`} />;
  }
}

function getStatusBadgeClass(status: TaskStatus) {
  switch (status) {
    case 'completed': return 'bg-green-100 text-green-700 border-green-200';
    case 'in-progress': return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'overdue': return 'bg-red-100 text-red-700 border-red-200';
    case 'blocked': return 'bg-orange-100 text-orange-700 border-orange-200';
    default: return 'bg-muted text-muted-foreground';
  }
}

function getPriorityColor(priority: TaskPriority) {
  switch (priority) {
    case 'critical': return 'bg-red-600';
    case 'high': return 'bg-orange-500';
    case 'medium': return 'bg-yellow-500';
    case 'low': return 'bg-blue-500';
  }
}

function getTaskColor(task: ProjectScheduleTask) {
  if (task.workflowColor) return task.workflowColor;
  if (task.workflowType) return getTeamColor(task.workflowType).color;
  return '#64748b';
}

function getTaskTeamInfo(task: ProjectScheduleTask) {
  if (task.isProjectMilestone) {
    return { color: '#3b82f6', lightColor: '#dbeafe', name: 'Milestone' };
  }
  if (task.workflowType) {
    const tc = getTeamColor(task.workflowType);
    return { color: tc.color, lightColor: tc.lightColor, name: tc.name };
  }
  return { color: task.workflowColor || '#6b7280', lightColor: '#e2e8f0', name: 'General' };
}

// ——— MAIN COMPONENT ———
export function ProjectScheduleView({ project }: ProjectScheduleViewProps) {
  const { reads, actions } = useAppStore('schedule');
  const [viewMode, setViewMode] = useState<ViewMode>('gantt');
  const [selectedDeliverable, setSelectedDeliverable] = useState<string>('all');
  const [showProjectMilestones, setShowProjectMilestones] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTask, setSelectedTask] = useState<ProjectScheduleTask | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Read all schedule data from store for this project
  const storeTasks = reads.getScheduleByProject(project.id);
  const allStoreTasks = useMemo(() => storeTasks.map(storeTaskToProjectTask), [storeTasks]);

  const isSingleDeliverable = selectedDeliverable !== 'all';
  const selectedDeliverableName = isSingleDeliverable
    ? project.deliverables.find(d => d.id === selectedDeliverable)?.name || ''
    : '';

  // When a single deliverable is selected, filter to that deliverable
  const allTasks = useMemo(() => {
    if (!isSingleDeliverable) return allStoreTasks;
    return allStoreTasks.filter(t => t.deliverableId === selectedDeliverable);
  }, [isSingleDeliverable, selectedDeliverable, allStoreTasks]);

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return allTasks.filter(task => {
      if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      if (task.isProjectMilestone) {
        return showProjectMilestones && !isSingleDeliverable;
      }
      if (isSingleDeliverable) {
        return task.deliverableId === selectedDeliverable;
      }
      return true;
    });
  }, [allTasks, searchQuery, showProjectMilestones, isSingleDeliverable, selectedDeliverable]);

  // Stats
  const stats: ScheduleStats = useMemo(() => ({
    totalTasks: filteredTasks.length,
    completedTasks: filteredTasks.filter(t => t.status === 'completed').length,
    inProgressTasks: filteredTasks.filter(t => t.status === 'in-progress').length,
    notStartedTasks: filteredTasks.filter(t => t.status === 'not-started').length,
    overdueTasks: filteredTasks.filter(t => t.status === 'overdue').length,
    health: filteredTasks.some(t => t.status === 'overdue') ? 'delayed' :
      filteredTasks.some(t => t.status === 'blocked') ? 'at-risk' : 'on-track',
  }), [filteredTasks]);

  // Group tasks
  const taskGroups = useMemo(() => {
    const groups: Record<string, { name: string; color: string; tasks: ProjectScheduleTask[] }> = {};

    if (isSingleDeliverable) {
      // Group by workflow
      const workflowOrder = ['editing', 'vfx', 'color', 'sound-design', 'adr', 'music', 'subtitles', 'qc', 'delivery'];
      const byWorkflow: Record<string, ProjectScheduleTask[]> = {};
      filteredTasks.forEach(t => {
        const wf = t.workflowType || 'general';
        if (!byWorkflow[wf]) byWorkflow[wf] = [];
        byWorkflow[wf].push(t);
      });
      const sortedKeys = Object.keys(byWorkflow).sort((a, b) => {
        const aIdx = workflowOrder.indexOf(a);
        const bIdx = workflowOrder.indexOf(b);
        return (aIdx === -1 ? 999 : aIdx) - (bIdx === -1 ? 999 : bIdx);
      });
      sortedKeys.forEach(wf => {
        const tc = getTeamColor(wf as WorkflowType);
        groups[wf] = { name: tc.name, color: tc.color, tasks: byWorkflow[wf] };
      });
    } else {
      // Group by deliverable
      const projectTasks = filteredTasks.filter(t => t.isProjectMilestone);
      if (projectTasks.length > 0) {
        groups['project-level'] = { name: 'Project Milestones', color: '#3b82f6', tasks: projectTasks };
      }
      project.deliverables.forEach(d => {
        const dTasks = filteredTasks.filter(t => t.deliverableId === d.id);
        if (dTasks.length > 0) {
          groups[d.id] = { name: d.name, color: '#64748b', tasks: dTasks };
        }
      });
    }
    return groups;
  }, [filteredTasks, project.deliverables, isSingleDeliverable]);

  const handleTaskClick = useCallback((task: ProjectScheduleTask) => {
    setSelectedTask(task);
    setIsEditing(false);
  }, []);

  // Toolbar
  const toolbar = (
    <>
      <div className="relative w-56">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Search tasks..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 h-9"
        />
      </div>
      <div className="h-4 w-px bg-border mx-1" />
      <Select value={selectedDeliverable} onValueChange={setSelectedDeliverable}>
        <SelectTrigger className="w-[200px] h-9">
          <div className="flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-muted-foreground" />
            <SelectValue />
          </div>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All {project.deliverableTerminologyPlural}</SelectItem>
          {project.deliverables.map(d => (
            <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {!isSingleDeliverable && (
        <Button
          variant={showProjectMilestones ? 'default' : 'outline'}
          size="sm"
          onClick={() => setShowProjectMilestones(!showProjectMilestones)}
        >
          <Target className="w-4 h-4 mr-2" />
          Milestones
        </Button>
      )}
      <div className="h-4 w-px bg-border mx-1" />
      <Button variant="outline" size="sm" onClick={async () => {
        const result = await actions.createScheduleTask({
          projectId: project.id,
          title: 'New Milestone',
          startDate: format(new Date(), 'yyyy-MM-dd'),
          endDate: format(new Date(), 'yyyy-MM-dd'),
          status: 'not-started',
          priority: 'high',
          progress: 0,
          isMilestone: true,
          workflowType: 'delivery',
          workflowColor: getTeamColor('delivery').color,
        });
        if (result.success) toast.success('Milestone created');
        else toast.error(result.error.message);
      }}>
        <Flag className="w-4 h-4 mr-2" />
        Add Milestone
      </Button>
      <Button size="sm" onClick={async () => {
        const delId = isSingleDeliverable ? selectedDeliverable : undefined;
        const result = await actions.createScheduleTask({
          projectId: project.id,
          deliverableId: delId,
          title: 'New Task',
          startDate: format(new Date(), 'yyyy-MM-dd'),
          endDate: format(new Date(Date.now() + 7 * 86400000), 'yyyy-MM-dd'),
          status: 'not-started',
          priority: 'medium',
          progress: 0,
          isMilestone: false,
        });
        if (result.success) toast.success('Task created');
        else toast.error(result.error.message);
      }}>
        <Plus className="w-4 h-4 mr-2" />
        Add Task
      </Button>
      <Button variant="outline" size="sm" onClick={() => toast.success('Schedule exported')}>
        <Download className="w-4 h-4 mr-2" />
        Export
      </Button>
    </>
  );

  // Breadcrumb
  const breadcrumb = isSingleDeliverable ? (
    <div className="flex items-center gap-2 text-sm text-muted-foreground px-4 py-3 border-b border-border bg-muted/20">
      <button onClick={() => setSelectedDeliverable('all')} className="hover:text-foreground transition-colors">
        All {project.deliverableTerminologyPlural}
      </button>
      <ChevronRight className="w-3.5 h-3.5" />
      <span className="text-foreground" style={{ fontWeight: 500 }}>{selectedDeliverableName}</span>
      <Badge variant="outline" className="text-xs ml-1">
        {filteredTasks.length} tasks from schedule
      </Badge>
    </div>
  ) : null;

  return (
    <TooltipProvider>
      <ScheduleTemplate
        stats={stats}
        showStats={true}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        toolbar={toolbar}
        ganttContent={
          <div className="flex flex-col h-full">
            {breadcrumb}
            <GanttContent
              taskGroups={taskGroups}
              filteredTasks={filteredTasks}
              isSingleDeliverable={isSingleDeliverable}
              project={project}
              onTaskClick={handleTaskClick}
            />
          </div>
        }
        calendarContent={
          <div className="flex flex-col h-full">
            {breadcrumb}
            <CalendarContent
              tasks={filteredTasks}
              project={project}
              isSingleDeliverable={isSingleDeliverable}
              onTaskClick={handleTaskClick}
            />
          </div>
        }
        listContent={
          <div className="flex flex-col h-full">
            {breadcrumb}
            <ListContent
              taskGroups={taskGroups}
              filteredTasks={filteredTasks}
              project={project}
              isSingleDeliverable={isSingleDeliverable}
              onTaskClick={handleTaskClick}
            />
          </div>
        }
      />

      {/* Task Detail / Edit Dialog */}
      {selectedTask && (
        <TaskDetailDialog
          task={selectedTask}
          open={!!selectedTask}
          onOpenChange={(open) => { if (!open) { setSelectedTask(null); setIsEditing(false); } }}
          isEditing={isEditing}
          onToggleEdit={() => setIsEditing(!isEditing)}
          project={project}
          isSingleDeliverable={isSingleDeliverable}
        />
      )}
    </TooltipProvider>
  );
}

// ==============================
// GANTT VIEW — matches deliverable GanttChartView
// ==============================
function GanttContent({ taskGroups, filteredTasks, isSingleDeliverable, project, onTaskClick }: {
  taskGroups: Record<string, { name: string; color: string; tasks: ProjectScheduleTask[] }>;
  filteredTasks: ProjectScheduleTask[];
  isSingleDeliverable: boolean;
  project: ProjectWithDeliverables;
  onTaskClick: (task: ProjectScheduleTask) => void;
}) {
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  // Calculate global date range across all tasks
  const { globalStart, globalEnd, totalDays } = useMemo(() => {
    if (filteredTasks.length === 0) {
      const now = new Date();
      return { globalStart: startOfMonth(now), globalEnd: endOfMonth(now), totalDays: 30 };
    }
    const starts = filteredTasks.map(t => new Date(t.startDate).getTime());
    const ends = filteredTasks.map(t => new Date(t.endDate).getTime());
    const s = startOfMonth(new Date(Math.min(...starts)));
    const e = endOfMonth(new Date(Math.max(...ends)));
    return { globalStart: s, globalEnd: e, totalDays: Math.max(1, differenceInDays(e, s)) };
  }, [filteredTasks]);

  // Generate week-level headers
  const timelineHeaders = useMemo(() => {
    const headers: { label: string; date: Date }[] = [];
    const days = eachDayOfInterval({ start: globalStart, end: globalEnd });
    days.forEach(day => {
      if (day.getDay() === 1) { // Monday
        headers.push({ label: format(day, 'MMM d'), date: day });
      }
    });
    if (headers.length === 0) {
      headers.push({ label: format(globalStart, 'MMM d'), date: globalStart });
    }
    return headers;
  }, [globalStart, globalEnd]);

  const getBarPosition = (task: ProjectScheduleTask) => {
    const taskStart = new Date(task.startDate);
    const taskEnd = new Date(task.endDate);
    const daysFromStart = differenceInDays(taskStart, globalStart);
    const taskDuration = Math.max(1, differenceInDays(taskEnd, taskStart) + 1);
    const left = (daysFromStart / totalDays) * 100;
    const width = (taskDuration / totalDays) * 100;
    return { left: `${Math.max(0, left)}%`, width: `${Math.min(100, width)}%` };
  };

  const toggleGroup = (key: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (filteredTasks.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="flex-1 overflow-auto">
      {/* Gantt Header */}
      <div className="flex border-b border-border sticky top-0 z-10 bg-card">
        <div className="w-80 border-r border-border bg-muted/30 p-3 flex-shrink-0">
          <span className="text-sm" style={{ fontWeight: 600 }}>Task</span>
        </div>
        <div className="flex-1 overflow-x-auto">
          <div className="flex min-w-max">
            {timelineHeaders.map((header, idx) => (
              <div
                key={idx}
                className="flex-1 min-w-[60px] p-2 text-center text-xs border-r border-border bg-muted/30"
                style={{ fontWeight: 500 }}
              >
                {header.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Gantt Body */}
      {Object.entries(taskGroups).map(([groupKey, group]) => {
        const isExpanded = !collapsedGroups.has(groupKey);
        const groupColor = group.color;
        const isProjectMilestoneGroup = groupKey === 'project-level';

        return (
          <div key={groupKey} className="border-b border-border">
            {/* Group Header */}
            <div
              className="flex cursor-pointer hover:bg-muted/30 transition-colors"
              onClick={() => toggleGroup(groupKey)}
            >
              <div className="w-80 border-r border-border p-3 flex items-center gap-2 flex-shrink-0">
                <ChevronDown className={cn("w-4 h-4 text-muted-foreground transition-transform", !isExpanded && "-rotate-90")} />
                {isProjectMilestoneGroup ? (
                  <Flag className="w-4 h-4" style={{ color: groupColor }} />
                ) : (
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: groupColor }} />
                )}
                <span className="text-sm" style={{ fontWeight: 600 }}>{group.name}</span>
                <Badge variant="secondary" className="ml-auto text-xs">{group.tasks.length}</Badge>
              </div>
              <div className="flex-1 relative overflow-x-auto">
                <div className="absolute inset-0 min-w-max">
                  {timelineHeaders.map((_, idx) => (
                    <div
                      key={idx}
                      className="absolute top-0 bottom-0 border-r border-border"
                      style={{ left: `${(idx / timelineHeaders.length) * 100}%`, width: `${(1 / timelineHeaders.length) * 100}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Group Tasks */}
            {isExpanded && group.tasks.map((task) => {
              const taskColor = getTaskColor(task);
              const barPos = getBarPosition(task);
              const isMilestone = task.startDate === task.endDate;

              return (
                <div key={task.id} className="flex hover:bg-muted/20 transition-colors">
                  {/* Task info cell */}
                  <div className="w-80 border-r border-border p-3 flex items-center gap-2 flex-shrink-0">
                    <div className="ml-6 flex items-center gap-2 flex-1 min-w-0">
                      {getStatusIcon(task.status, 'sm')}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => onTaskClick(task)}
                            className="text-sm truncate hover:text-primary text-left"
                          >
                            {task.title}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                          <div className="space-y-1">
                            <div style={{ fontWeight: 600 }}>{task.title}</div>
                            {task.description && (
                              <div className="text-xs text-muted-foreground max-w-64">{task.description}</div>
                            )}
                            <div className="text-xs">
                              {format(new Date(task.startDate), 'MMM d')} – {format(new Date(task.endDate), 'MMM d, yyyy')}
                            </div>
                            {!isSingleDeliverable && !task.isProjectMilestone && (
                              <div className="text-xs text-muted-foreground">
                                {project.deliverables.find(d => d.id === task.deliverableId)?.name}
                              </div>
                            )}
                            {task.assignedTo && task.assignedTo.length > 0 && (
                              <div className="flex items-center gap-1 text-xs">
                                <Users className="w-3 h-3" />
                                {task.assignedTo.length} assigned
                              </div>
                            )}
                          </div>
                        </TooltipContent>
                      </Tooltip>
                      {task.requiresApproval && (
                        <Tooltip>
                          <TooltipTrigger>
                            <CheckCircle2 className="w-3 h-3 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent>Requires approval</TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </div>

                  {/* Timeline bar area */}
                  <div className="flex-1 relative overflow-x-auto">
                    <div className="absolute inset-0 min-w-max">
                      {/* Grid lines */}
                      {timelineHeaders.map((_, idx) => (
                        <div
                          key={idx}
                          className="absolute top-0 bottom-0 border-r border-border"
                          style={{ left: `${(idx / timelineHeaders.length) * 100}%`, width: `${(1 / timelineHeaders.length) * 100}%` }}
                        />
                      ))}

                      {/* Task bar or milestone diamond */}
                      {isMilestone ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => onTaskClick(task)}
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 hover:scale-110 transition-transform"
                              style={{ left: barPos.left }}
                            >
                              <Flag className="w-5 h-5" style={{ color: taskColor }} />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div style={{ fontWeight: 600 }}>{task.title}</div>
                            <div className="text-xs">{format(new Date(task.startDate), 'MMM d, yyyy')}</div>
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => onTaskClick(task)}
                              className="absolute top-1/2 -translate-y-1/2 h-6 rounded hover:opacity-80 transition-opacity"
                              style={{
                                ...barPos,
                                backgroundColor: taskColor,
                                opacity: task.status === 'completed' ? 0.6 : 1,
                              }}
                            >
                              {/* Progress overlay */}
                              {task.progress > 0 && (
                                <div
                                  className="absolute inset-0 bg-white/20 rounded"
                                  style={{ width: `${task.progress}%` }}
                                />
                              )}
                              {/* Task label */}
                              <div className="absolute inset-0 flex items-center px-2 text-xs text-white truncate" style={{ fontWeight: 500 }}>
                                {task.title}
                              </div>
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="space-y-1">
                              <div style={{ fontWeight: 600 }}>{task.title}</div>
                              <div className="text-xs">Progress: {task.progress}%</div>
                              <div className="text-xs">Duration: {task.duration || differenceInDays(new Date(task.endDate), new Date(task.startDate)) + 1} days</div>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// ==============================
// CALENDAR VIEW — matches deliverable CalendarView
// ==============================
function CalendarContent({ tasks, project, isSingleDeliverable, onTaskClick }: {
  tasks: ProjectScheduleTask[];
  project: ProjectWithDeliverables;
  isSingleDeliverable: boolean;
  onTaskClick: (task: ProjectScheduleTask) => void;
}) {
  const [currentDate, setCurrentDate] = useState(() => new Date(2026, 2, 1));

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const getItemsForDay = (date: Date) => {
    return tasks.filter(task => {
      const taskStart = new Date(task.startDate);
      const taskEnd = new Date(task.endDate);
      return date >= taskStart && date <= taskEnd;
    });
  };

  return (
    <div className="flex flex-col flex-1 overflow-auto">
      {/* Calendar Header — matches deliverable CalendarView */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-muted-foreground" />
          <h2 className="text-lg" style={{ fontWeight: 600 }}>{format(currentDate, 'MMMM yyyy')}</h2>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>
            Today
          </Button>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="flex-1 overflow-auto p-4">
        <div className="grid grid-cols-7 gap-1">
          {/* Day headers */}
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-sm text-muted-foreground py-2" style={{ fontWeight: 600 }}>
              {day}
            </div>
          ))}

          {/* Day cells — Card per day, matching deliverable CalendarView */}
          {days.map((day, idx) => {
            const dayTasks = getItemsForDay(day);
            const isCurrentMonth = isSameMonth(day, currentDate);
            const isTodayDate = isDateToday(day);

            // Separate milestones and regular tasks
            const milestones = dayTasks.filter(t => t.isProjectMilestone || t.startDate === t.endDate);
            const regularTasks = dayTasks.filter(t => !t.isProjectMilestone && t.startDate !== t.endDate);

            return (
              <Card
                key={idx}
                className={cn(
                  "min-h-[120px] p-2 relative",
                  !isCurrentMonth && "opacity-40",
                  isTodayDate && "ring-2 ring-primary",
                )}
              >
                {/* Day number */}
                <div className={cn(
                  "text-sm mb-2",
                  isTodayDate ? "text-primary" : "text-muted-foreground",
                )} style={{ fontWeight: 600 }}>
                  {format(day, 'd')}
                </div>

                {/* Milestones */}
                {milestones.map(task => (
                  <Tooltip key={task.id}>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => onTaskClick(task)}
                        className="w-full mb-1 p-1 rounded text-left flex items-center gap-1 hover:bg-muted/50 transition-colors"
                      >
                        <Flag
                          className="w-3 h-3 flex-shrink-0"
                          style={{ color: getTaskColor(task) }}
                        />
                        <span className="text-xs truncate" style={{ fontWeight: 500 }}>
                          {task.title}
                        </span>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <div className="space-y-1">
                        <div style={{ fontWeight: 600 }}>{task.title}</div>
                        <div className="text-xs">{format(new Date(task.startDate), 'MMM d, yyyy')}</div>
                        {task.description && (
                          <div className="text-xs text-muted-foreground">{task.description}</div>
                        )}
                      </div>
                    </TooltipContent>
                  </Tooltip>
                ))}

                {/* Tasks — left border colored pill matching deliverable CalendarView */}
                <div className="space-y-1">
                  {regularTasks.slice(0, 3).map(task => {
                    const taskColor = getTaskColor(task);
                    return (
                      <Tooltip key={task.id}>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => onTaskClick(task)}
                            className="w-full p-1 rounded text-left hover:bg-muted/50 transition-colors"
                            style={{ borderLeft: `3px solid ${taskColor}` }}
                          >
                            <div className="flex items-center gap-1">
                              {getStatusIcon(task.status, 'sm')}
                              <span className="text-xs truncate flex-1">{task.title}</span>
                            </div>
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <div className="space-y-1">
                            <div style={{ fontWeight: 600 }}>{task.title}</div>
                            {task.description && (
                              <div className="text-xs text-muted-foreground">{task.description}</div>
                            )}
                            <div className="text-xs">
                              {format(new Date(task.startDate), 'MMM d')} – {format(new Date(task.endDate), 'MMM d, yyyy')}
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              <Badge variant="secondary" className="text-xs">
                                {task.status.replace('-', ' ')}
                              </Badge>
                              <span>Progress: {task.progress}%</span>
                            </div>
                            {!isSingleDeliverable && !task.isProjectMilestone && (
                              <div className="text-xs text-muted-foreground">
                                {project.deliverables.find(d => d.id === task.deliverableId)?.name}
                              </div>
                            )}
                            {task.workflowType && (
                              <div className="text-xs">
                                Workflow: {getWorkflowDisplayName(task.workflowType)}
                              </div>
                            )}
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                  {regularTasks.length > 3 && (
                    <div className="text-xs text-muted-foreground text-center pt-1">
                      +{regularTasks.length - 3} more
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Legend — matches deliverable CalendarView */}
      <div className="border-t border-border p-4 bg-muted/20">
        <div className="flex flex-wrap gap-4 text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-500" />
            <span>Completed</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-500" />
            <span>In Progress</span>
          </div>
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500" />
            <span>Overdue</span>
          </div>
          <div className="flex items-center gap-2">
            <Flag className="w-4 h-4 text-muted-foreground" />
            <span>Milestone</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==============================
// LIST VIEW — grouped by team (and episode for project-level)
// ==============================
type SortField = 'name' | 'status' | 'priority' | 'startDate' | 'endDate' | 'progress';
type SortDirection = 'asc' | 'desc';

interface ListGroup {
  key: string;
  name: string;
  color: string;
  tasks: ProjectScheduleTask[];
  subGroups?: { key: string; name: string; color: string; tasks: ProjectScheduleTask[] }[];
}

function ListContent({ taskGroups, filteredTasks, project, isSingleDeliverable, onTaskClick }: {
  taskGroups: Record<string, { name: string; color: string; tasks: ProjectScheduleTask[] }>;
  filteredTasks: ProjectScheduleTask[];
  project: ProjectWithDeliverables;
  isSingleDeliverable: boolean;
  onTaskClick: (task: ProjectScheduleTask) => void;
}) {
  const [sortField, setSortField] = useState<SortField>('startDate');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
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
    return sortDirection === 'asc'
      ? <ChevronDown className="w-3.5 h-3.5 rotate-180" />
      : <ChevronDown className="w-3.5 h-3.5" />;
  };

  const sortTasks = useCallback((tasks: ProjectScheduleTask[]) => {
    const sorted = [...tasks];
    sorted.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name': cmp = a.title.localeCompare(b.title); break;
        case 'status': cmp = a.status.localeCompare(b.status); break;
        case 'priority': {
          const order = { critical: 0, high: 1, medium: 2, low: 3 };
          cmp = order[a.priority] - order[b.priority]; break;
        }
        case 'startDate': cmp = new Date(a.startDate).getTime() - new Date(b.startDate).getTime(); break;
        case 'endDate': cmp = new Date(a.endDate).getTime() - new Date(b.endDate).getTime(); break;
        case 'progress': cmp = a.progress - b.progress; break;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
    return sorted;
  }, [sortField, sortDirection]);

  const workflowOrder = ['editing', 'vfx', 'color', 'sound-design', 'adr', 'music', 'subtitles', 'qc', 'delivery'];

  // Build grouped structure
  // Single deliverable: group by team
  // All: group by episode, then by team within each episode
  const listGroups: ListGroup[] = useMemo(() => {
    if (isSingleDeliverable) {
      // Group by workflow team
      const byWorkflow: Record<string, ProjectScheduleTask[]> = {};
      filteredTasks.forEach(t => {
        const wf = t.workflowType || 'general';
        if (!byWorkflow[wf]) byWorkflow[wf] = [];
        byWorkflow[wf].push(t);
      });
      return Object.entries(byWorkflow)
        .sort(([a], [b]) => {
          const aIdx = workflowOrder.indexOf(a);
          const bIdx = workflowOrder.indexOf(b);
          return (aIdx === -1 ? 999 : aIdx) - (bIdx === -1 ? 999 : bIdx);
        })
        .map(([wf, tasks]) => {
          const tc = getTeamColor(wf as WorkflowType);
          return { key: wf, name: tc.name, color: tc.color, tasks: sortTasks(tasks) };
        });
    } else {
      // Group by episode, then by team within each
      const groups: ListGroup[] = [];

      // Project milestones first
      const projectTasks = filteredTasks.filter(t => t.isProjectMilestone);
      if (projectTasks.length > 0) {
        groups.push({ key: 'project-level', name: 'Project Milestones', color: '#3b82f6', tasks: sortTasks(projectTasks) });
      }

      // Per-deliverable groups with team sub-groups
      project.deliverables.forEach(d => {
        const dTasks = filteredTasks.filter(t => t.deliverableId === d.id);
        if (dTasks.length === 0) return;

        // Sub-group by workflow
        const byWorkflow: Record<string, ProjectScheduleTask[]> = {};
        dTasks.forEach(t => {
          const wf = t.workflowType || 'general';
          if (!byWorkflow[wf]) byWorkflow[wf] = [];
          byWorkflow[wf].push(t);
        });

        const subGroups = Object.entries(byWorkflow)
          .sort(([a], [b]) => {
            const aIdx = workflowOrder.indexOf(a);
            const bIdx = workflowOrder.indexOf(b);
            return (aIdx === -1 ? 999 : aIdx) - (bIdx === -1 ? 999 : bIdx);
          })
          .map(([wf, tasks]) => {
            const tc = getTeamColor(wf as WorkflowType);
            return { key: `${d.id}-${wf}`, name: tc.name, color: tc.color, tasks: sortTasks(tasks) };
          });

        groups.push({ key: d.id, name: d.name, color: '#64748b', tasks: sortTasks(dTasks), subGroups });
      });

      return groups;
    }
  }, [filteredTasks, isSingleDeliverable, project.deliverables, sortTasks]);

  const toggleGroup = (key: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (filteredTasks.length === 0) {
    return <EmptyState />;
  }

  const renderTaskRow = (task: ProjectScheduleTask, indentLevel: number = 0) => {
    const taskColor = getTaskColor(task);
    return (
      <button
        key={task.id}
        onClick={() => onTaskClick(task)}
        className="w-full grid grid-cols-12 gap-4 px-6 py-3.5 hover:bg-accent/50 transition-colors text-left"
        style={{ paddingLeft: `${1.5 + indentLevel * 1.25}rem` }}
      >
        {/* Task Name */}
        <div className="col-span-4 flex items-center gap-2">
          <div
            className="w-1 h-8 rounded-full flex-shrink-0"
            style={{ backgroundColor: taskColor }}
          />
          <div className="min-w-0 flex-1">
            <div className="truncate" style={{ fontWeight: 500 }}>{task.title}</div>
            {task.description && (
              <div className="text-xs text-muted-foreground truncate">{task.description}</div>
            )}
          </div>
          {task.isProjectMilestone && (
            <Flag className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
          )}
        </div>

        {/* Status */}
        <div className="col-span-2 flex items-center gap-2">
          {getStatusIcon(task.status)}
          <span className="text-sm capitalize">{task.status.replace('-', ' ')}</span>
        </div>

        {/* Priority */}
        <div className="col-span-1 flex items-center">
          <Badge className={`${getPriorityColor(task.priority)} text-white text-xs`}>
            {task.priority}
          </Badge>
        </div>

        {/* Start Date */}
        <div className="col-span-1 flex items-center text-sm">
          {format(new Date(task.startDate), 'MMM d')}
        </div>

        {/* End Date */}
        <div className="col-span-1 flex items-center text-sm">
          {format(new Date(task.endDate), 'MMM d')}
        </div>

        {/* Progress */}
        <div className="col-span-3 flex items-center gap-2">
          <Progress value={task.progress} className="flex-1 h-2" />
          <span className="text-xs text-muted-foreground w-10 text-right">
            {task.progress}%
          </span>
        </div>
      </button>
    );
  };

  const renderGroupHeader = (
    key: string, name: string, color: string, taskCount: number, progress: number,
    isTopLevel: boolean, isProjectMilestone: boolean = false,
  ) => {
    const isCollapsed = collapsedGroups.has(key);
    return (
      <button
        key={`header-${key}`}
        onClick={() => toggleGroup(key)}
        className={cn(
          "w-full flex items-center gap-3 px-6 py-2.5 border-b border-border hover:bg-muted/60 transition-colors text-left",
          isTopLevel ? "bg-muted/50" : "bg-muted/25 pl-9",
        )}
      >
        {isCollapsed ? (
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
        {isProjectMilestone ? (
          <Flag className="w-4 h-4" style={{ color }} />
        ) : (
          <div className="w-3 h-3 rounded flex-shrink-0" style={{ backgroundColor: color }} />
        )}
        <span className="text-sm" style={{ fontWeight: 600 }}>{name}</span>
        <Badge variant="secondary" className="text-xs">
          {taskCount} task{taskCount !== 1 ? 's' : ''}
        </Badge>
        <div className="ml-auto flex items-center gap-2">
          <Progress value={progress} className="w-20 h-1.5" />
          <span className="text-xs text-muted-foreground w-8 text-right">{progress}%</span>
        </div>
      </button>
    );
  };

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Table Header */}
      <div className="sticky top-0 bg-card border-b border-border z-10">
        <div className="grid grid-cols-12 gap-4 px-6 py-3 text-xs text-muted-foreground" style={{ fontWeight: 600 }}>
          <button
            onClick={() => handleSort('name')}
            className="col-span-4 flex items-center gap-1 hover:text-foreground transition-colors text-left"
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
            className="col-span-1 flex items-center gap-1 hover:text-foreground transition-colors text-left"
          >
            Start {getSortIcon('startDate')}
          </button>
          <button
            onClick={() => handleSort('endDate')}
            className="col-span-1 flex items-center gap-1 hover:text-foreground transition-colors text-left"
          >
            End {getSortIcon('endDate')}
          </button>
          <button
            onClick={() => handleSort('progress')}
            className="col-span-3 flex items-center gap-1 hover:text-foreground transition-colors text-left"
          >
            Progress {getSortIcon('progress')}
          </button>
        </div>
      </div>

      {/* Grouped Task Rows */}
      <div className="flex-1 overflow-auto">
        {listGroups.map(group => {
          const isGroupCollapsed = collapsedGroups.has(group.key);
          const groupProgress = group.tasks.length > 0
            ? Math.round(group.tasks.reduce((sum, t) => sum + t.progress, 0) / group.tasks.length)
            : 0;
          const isProjectMilestone = group.key === 'project-level';

          return (
            <div key={group.key}>
              {/* Top-level group header */}
              {renderGroupHeader(group.key, group.name, group.color, group.tasks.length, groupProgress, true, isProjectMilestone)}

              {!isGroupCollapsed && (
                <>
                  {/* If there are sub-groups (episode → team), render them */}
                  {group.subGroups && group.subGroups.length > 0 ? (
                    group.subGroups.map(sub => {
                      const isSubCollapsed = collapsedGroups.has(sub.key);
                      const subProgress = sub.tasks.length > 0
                        ? Math.round(sub.tasks.reduce((sum, t) => sum + t.progress, 0) / sub.tasks.length)
                        : 0;
                      return (
                        <div key={sub.key}>
                          {renderGroupHeader(sub.key, sub.name, sub.color, sub.tasks.length, subProgress, false)}
                          {!isSubCollapsed && (
                            <div className="divide-y divide-border">
                              {sub.tasks.map(task => renderTaskRow(task, 2))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    /* No sub-groups (single deliverable view or project milestones) */
                    <div className="divide-y divide-border">
                      {group.tasks.map(task => renderTaskRow(task, 1))}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Summary Footer */}
      <div className="border-t border-border bg-card px-6 py-3">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div>Showing {filteredTasks.length} tasks</div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-green-500" />
              <span>{filteredTasks.filter(t => t.status === 'completed').length} Completed</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-blue-500" />
              <span>{filteredTasks.filter(t => t.status === 'in-progress').length} In Progress</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-red-500" />
              <span>{filteredTasks.filter(t => t.status === 'overdue').length} Overdue</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==============================
// EMPTY STATE
// ==============================
function EmptyState() {
  return (
    <div className="flex-1 flex items-center justify-center p-12">
      <div className="text-center">
        <GanttChart className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
        <h3 className="text-lg mb-2" style={{ fontWeight: 600 }}>No tasks found</h3>
        <p className="text-sm text-muted-foreground">Try adjusting your filters or search query</p>
      </div>
    </div>
  );
}

// ==============================
// TASK DETAIL / EDIT DIALOG
// ==============================
function TaskDetailDialog({ task, open, onOpenChange, isEditing, onToggleEdit, project, isSingleDeliverable }: {
  task: ProjectScheduleTask;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEditing: boolean;
  onToggleEdit: () => void;
  project: ProjectWithDeliverables;
  isSingleDeliverable: boolean;
}) {
  const { actions } = useAppStore('schedule');
  const tc = getTaskTeamInfo(task);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(task.description || '');
  const [editStatus, setEditStatus] = useState(task.status);
  const [editPriority, setEditPriority] = useState(task.priority);
  const [editProgress, setEditProgress] = useState(task.progress);
  const [editNotes, setEditNotes] = useState(task.notes || '');

  const deliverableName = task.isProjectMilestone
    ? 'Project Milestone'
    : project.deliverables.find(d => d.id === task.deliverableId)?.name || 'Unknown';

  const durationDays = task.duration || Math.max(1, Math.ceil(
    (new Date(task.endDate).getTime() - new Date(task.startDate).getTime()) / (1000 * 60 * 60 * 24)
  ));

  const handleSave = async () => {
    const result = await actions.updateScheduleTask(task.id, {
      title: editTitle,
      description: editDescription || undefined,
      status: editStatus,
      priority: editPriority,
      progress: editProgress,
      notes: editNotes || undefined,
    });
    if (result.success) {
      toast.success(`Task "${editTitle}" updated successfully`);
      onOpenChange(false);
    } else {
      toast.error(result.error.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-3">
              <div className="w-4 h-4 rounded" style={{ backgroundColor: tc.color }} />
              {isEditing ? (
                <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="text-lg h-8" />
              ) : (
                task.title
              )}
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={onToggleEdit} className="shrink-0">
              {isEditing ? <X className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
              <span className="ml-1.5">{isEditing ? 'Cancel' : 'Edit'}</span>
            </Button>
          </div>
          <DialogDescription>{deliverableName} · {tc.name}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* Status & Priority */}
          <div className="flex items-center gap-3 flex-wrap">
            {isEditing ? (
              <>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Status</Label>
                  <Select value={editStatus} onValueChange={(v) => setEditStatus(v as TaskStatus)}>
                    <SelectTrigger className="w-36 h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="not-started">Not Started</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="overdue">Overdue</SelectItem>
                      <SelectItem value="blocked">Blocked</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Priority</Label>
                  <Select value={editPriority} onValueChange={(v) => setEditPriority(v as TaskPriority)}>
                    <SelectTrigger className="w-28 h-8"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            ) : (
              <>
                <Badge variant="outline" className={cn("capitalize", getStatusBadgeClass(task.status))}>
                  {getStatusIcon(task.status, 'sm')}
                  <span className="ml-1">{task.status.replace('-', ' ')}</span>
                </Badge>
                <Badge variant="outline" className={cn("capitalize", `text-${task.priority === 'critical' ? 'red' : task.priority === 'high' ? 'orange' : task.priority === 'medium' ? 'yellow' : 'blue'}-600`)}>
                  {task.priority} priority
                </Badge>
                {task.isProjectMilestone && (
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-300">
                    <Flag className="w-3 h-3 mr-1" />Milestone
                  </Badge>
                )}
                {task.requiresApproval && (
                  <Badge variant="outline">
                    <CheckCircle2 className="w-3 h-3 mr-1" />Requires Approval
                  </Badge>
                )}
              </>
            )}
          </div>

          {/* Description */}
          <div>
            <Label className="text-sm mb-1.5 block" style={{ fontWeight: 600 }}>Description</Label>
            {isEditing ? (
              <Textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} placeholder="Add a description..." rows={3} />
            ) : (
              <p className="text-sm text-muted-foreground">{task.description || 'No description provided.'}</p>
            )}
          </div>

          {/* Progress */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-sm" style={{ fontWeight: 600 }}>Progress</Label>
              <span className="text-sm text-muted-foreground">{isEditing ? editProgress : task.progress}%</span>
            </div>
            {isEditing ? (
              <Slider value={[editProgress]} onValueChange={(v) => setEditProgress(v[0])} min={0} max={100} step={5} className="w-full" />
            ) : (
              <Progress value={task.progress} className="h-2" />
            )}
          </div>

          <Separator />

          {/* Timeline */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                <CalendarIcon className="w-3.5 h-3.5" />Start Date
              </div>
              <p className="text-sm" style={{ fontWeight: 500 }}>
                {format(new Date(task.startDate), 'MMM d, yyyy')}
              </p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                <CalendarIcon className="w-3.5 h-3.5" />End Date
              </div>
              <p className="text-sm" style={{ fontWeight: 500 }}>
                {format(new Date(task.endDate), 'MMM d, yyyy')}
              </p>
            </div>
            <div>
              <div className="text-xs text-muted-foreground mb-1">Duration</div>
              <p className="text-sm" style={{ fontWeight: 500 }}>{durationDays} day{durationDays !== 1 ? 's' : ''}</p>
            </div>
          </div>

          {/* Workflow */}
          {task.workflowType && (
            <>
              <Separator />
              <div>
                <Label className="text-sm mb-1.5 block" style={{ fontWeight: 600 }}>Workflow</Label>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: tc.color }} />
                  <span className="text-sm">{getWorkflowDisplayName(task.workflowType)}</span>
                </div>
              </div>
            </>
          )}

          {/* Assigned */}
          {task.assignedTo && task.assignedTo.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-sm mb-1.5" style={{ fontWeight: 600 }}>
                <Users className="w-4 h-4" />Assigned To
              </div>
              <p className="text-sm text-muted-foreground">
                {task.assignedTo.length} team member{task.assignedTo.length !== 1 ? 's' : ''}
              </p>
            </div>
          )}

          {/* Dependencies */}
          {task.dependencies && task.dependencies.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 text-sm mb-1.5" style={{ fontWeight: 600 }}>
                <Link2 className="w-4 h-4" />Dependencies
              </div>
              <div className="space-y-1.5">
                {task.dependencies.map((dep, i) => (
                  <div key={i} className="text-sm p-2 bg-muted rounded flex items-center justify-between">
                    <span className="text-muted-foreground">Task: {dep}</span>
                    <Badge variant="outline" className="text-xs">Finish to Start</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes */}
          <Separator />
          <div>
            <div className="flex items-center gap-1.5 text-sm mb-1.5" style={{ fontWeight: 600 }}>
              <FileText className="w-4 h-4" />Notes
            </div>
            {isEditing ? (
              <Textarea value={editNotes} onChange={(e) => setEditNotes(e.target.value)} placeholder="Add notes..." rows={2} />
            ) : (
              <p className="text-sm text-muted-foreground p-3 bg-muted rounded">{task.notes || 'No notes.'}</p>
            )}
          </div>
        </div>

        {isEditing && (
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={onToggleEdit}>Cancel</Button>
            <Button onClick={handleSave}>
              <Save className="w-4 h-4 mr-2" />Save Changes
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
