import { useMemo, useRef, useEffect } from 'react';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { 
  Calendar, 
  CheckCircle2, 
  Circle, 
  Clock, 
  AlertTriangle,
  Users,
  Link2,
  Flag,
  ChevronRight,
  ChevronDown,
  CalendarOff,
  ListChecks,
  Video,
  CheckSquare
} from 'lucide-react';
import { ScheduleTask, ScheduleMilestone, UserAvailability, ActionItem, ReviewSession } from '../../types/schedule.types';
import { Approval } from '../../types/approval.types';
import { format, differenceInDays, addDays, startOfMonth, endOfMonth, eachDayOfInterval, isWeekend } from 'date-fns';
import { getWorkflowDisplayName } from '../../lib/permissions';
import { useState } from 'react';

/** Parse "YYYY-MM-DD" as local midnight (avoids UTC-shift that `new Date(str)` introduces). */
function parseLocalDate(dateStr: string | undefined | null): Date {
  if (!dateStr || typeof dateStr !== 'string') return new Date();
  const parts = dateStr.split('-').map(Number);
  if (parts.length < 3 || parts.some(isNaN)) return new Date();
  const [y, m, d] = parts;
  return new Date(y, m - 1, d);
}

// ─── Task position info for dependency arrow calculations ──
interface TaskPosition {
  id: string;
  left: number;
  width: number;
  top: number;
  height: number;
  workflow: string;
}

interface GanttChartViewProps {
  tasks: ScheduleTask[];
  milestones: ScheduleMilestone[];
  actionItems?: ActionItem[];
  reviewSessions?: ReviewSession[];
  approvals?: Approval[];
  availability?: UserAvailability[];
  startDate?: Date;
  endDate?: Date;
  zoomLevel?: 'day' | 'week' | 'month';
  showDependencies?: boolean;
  showMilestones?: boolean;
  onTaskClick?: (task: ScheduleTask) => void;
  onMilestoneClick?: (milestone: ScheduleMilestone) => void;
  onActionItemClick?: (actionItem: ActionItem) => void;
  onReviewSessionClick?: (session: ReviewSession) => void;
  onApprovalClick?: (approval: Approval) => void;
}

export function GanttChartView({
  tasks,
  milestones,
  actionItems = [],
  reviewSessions = [],
  approvals = [],
  availability,
  startDate: propStartDate,
  endDate: propEndDate,
  zoomLevel = 'week',
  showDependencies = true,
  showMilestones = true,
  onTaskClick,
  onMilestoneClick,
  onActionItemClick,
  onReviewSessionClick,
  onApprovalClick,
}: GanttChartViewProps) {
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const taskRefs = useRef<Map<string, { element: HTMLElement; workflow: string }>>(new Map());
  const chartContainerRef = useRef<HTMLDivElement>(null);

  // Calculate date range
  const { startDate, endDate, totalDays } = useMemo(() => {
    if (propStartDate && propEndDate) {
      return {
        startDate: propStartDate,
        endDate: propEndDate,
        totalDays: differenceInDays(propEndDate, propStartDate),
      };
    }

    // Handle empty tasks array — show current month as fallback
    if (tasks.length === 0) {
      const now = new Date();
      const fallbackStart = startOfMonth(now);
      const fallbackEnd = endOfMonth(now);
      return {
        startDate: fallbackStart,
        endDate: fallbackEnd,
        totalDays: Math.max(1, differenceInDays(fallbackEnd, fallbackStart)),
      };
    }

    // Calculate from tasks
    const dates = tasks.map(t => parseLocalDate(t.startDate));
    const endDates = tasks.map(t => parseLocalDate(t.endDate));
    const start = new Date(Math.min(...dates.map(d => d.getTime())));
    const end = new Date(Math.max(...endDates.map(d => d.getTime())));
    
    return {
      startDate: startOfMonth(start),
      endDate: endOfMonth(end),
      totalDays: Math.max(1, differenceInDays(endOfMonth(end), startOfMonth(start))),
    };
  }, [tasks, propStartDate, propEndDate]);

  // Generate timeline headers
  const timelineHeaders = useMemo(() => {
    const headers: { label: string; date: Date; isWeekend: boolean }[] = [];
    const days = eachDayOfInterval({ start: startDate, end: endDate });
    
    days.forEach(day => {
      if (zoomLevel === 'day') {
        headers.push({
          label: format(day, 'MMM d'),
          date: day,
          isWeekend: isWeekend(day),
        });
      } else if (zoomLevel === 'week' && day.getDay() === 1) { // Monday
        headers.push({
          label: format(day, 'MMM d'),
          date: day,
          isWeekend: false,
        });
      } else if (zoomLevel === 'month' && day.getDate() === 1) {
        headers.push({
          label: format(day, 'MMM yyyy'),
          date: day,
          isWeekend: false,
        });
      }
    });
    
    return headers;
  }, [startDate, endDate, zoomLevel]);

  // Group tasks by workflow
  const groupedTasks = useMemo(() => {
    const groups: Record<string, ScheduleTask[]> = {};
    
    tasks.forEach(task => {
      const workflow = task.workflowType || 'other';
      if (!groups[workflow]) {
        groups[workflow] = [];
      }
      groups[workflow].push(task);
    });
    
    return groups;
  }, [tasks]);

  // Calculate task position and width
  const getTaskPosition = (task: ScheduleTask) => {
    const taskStart = parseLocalDate(task.startDate);
    const taskEnd = parseLocalDate(task.endDate);
    const daysFromStart = differenceInDays(taskStart, startDate);
    const taskDuration = differenceInDays(taskEnd, taskStart) + 1;
    
    const left = (daysFromStart / totalDays) * 100;
    const width = (taskDuration / totalDays) * 100;
    
    return { left: `${left}%`, width: `${width}%` };
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'in_progress': return 'bg-blue-500';
      case 'blocked': return 'bg-red-500';
      case 'review': return 'bg-yellow-500';
      default: return 'bg-gray-400';
    }
  };

  // Get status icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-3 h-3" />;
      case 'in_progress': return <Clock className="w-3 h-3" />;
      case 'blocked': return <AlertTriangle className="w-3 h-3" />;
      default: return <Circle className="w-3 h-3" />;
    }
  };

  const toggleGroup = (workflow: string) => {
    const newCollapsed = new Set(collapsedGroups);
    if (newCollapsed.has(workflow)) {
      newCollapsed.delete(workflow);
    } else {
      newCollapsed.add(workflow);
    }
    setCollapsedGroups(newCollapsed);
  };

  useEffect(() => {
    const currentRef = chartContainerRef.current;
    if (!currentRef) return;

    const drawDependencies = () => {
      const ctx = currentRef.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, currentRef.width, currentRef.height);

      const taskPositions: TaskPosition[] = [];
      taskRefs.current.forEach(({ element, workflow }, taskId) => {
        const rect = element.getBoundingClientRect();
        const containerRect = currentRef.getBoundingClientRect();
        const left = rect.left - containerRect.left;
        const width = rect.width;
        const top = rect.top - containerRect.top;
        const height = rect.height;
        taskPositions.push({ id: taskId, left, width, top, height, workflow });
      });

      taskPositions.forEach(task => {
        const taskElement = taskRefs.current.get(task.id)?.element;
        if (!taskElement) return;

        task.dependencies.forEach(depId => {
          const depElement = taskRefs.current.get(depId)?.element;
          if (!depElement) return;

          const depRect = depElement.getBoundingClientRect();
          const containerRect = currentRef.getBoundingClientRect();
          const depLeft = depRect.left - containerRect.left;
          const depWidth = depRect.width;
          const depTop = depRect.top - containerRect.top;
          const depHeight = depRect.height;

          const depCenterX = depLeft + depWidth / 2;
          const depCenterY = depTop + depHeight / 2;
          const taskCenterX = task.left + task.width / 2;
          const taskCenterY = task.top + task.height / 2;

          ctx.beginPath();
          ctx.moveTo(depCenterX, depCenterY);
          ctx.lineTo(taskCenterX, taskCenterY);
          ctx.strokeStyle = task.workflow === 'other' ? '#64748b' : task.workflow;
          ctx.lineWidth = 2;
          ctx.stroke();
        });
      });
    };

    drawDependencies();

    return () => {
      const ctx = currentRef.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, currentRef.width, currentRef.height);
    };
  }, [collapsedGroups, taskRefs, chartContainerRef]);

  return (
    <TooltipProvider>
      <div className="flex flex-col h-full">
        {/* Gantt Header */}
        <div className="flex border-b border-border">
          {/* Task list header */}
          <div className="w-80 border-r border-border bg-muted/30 p-3 flex-shrink-0">
            <div className="font-semibold">Task</div>
          </div>
          
          {/* Timeline header */}
          <div className="flex-1 overflow-x-auto">
            <div className="flex min-w-max">
              {timelineHeaders.map((header, idx) => (
                <div
                  key={idx}
                  className={`flex-1 min-w-[60px] p-2 text-center text-xs font-medium border-r border-border ${
                    header.isWeekend ? 'bg-muted/20' : 'bg-muted/30'
                  }`}
                >
                  {header.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Gantt Body */}
        <div className="flex-1 overflow-y-auto">
          {Object.entries(groupedTasks).map(([workflow, workflowTasks]) => {
            const isCollapsed = collapsedGroups.has(workflow);
            const workflowColor = workflowTasks[0]?.workflowColor || '#64748b';
            
            return (
              <div key={workflow} className="border-b border-border">
                {/* Workflow Group Header */}
                <div 
                  className="flex cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => toggleGroup(workflow)}
                >
                  <div className="w-80 border-r border-border p-3 flex items-center gap-2 flex-shrink-0">
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    )}
                    <div
                      className="w-3 h-3 rounded"
                      style={{ backgroundColor: workflowColor }}
                    />
                    <span className="font-semibold">{getWorkflowDisplayName(workflow)}</span>
                    <Badge variant="secondary" className="ml-auto">{workflowTasks.length}</Badge>
                  </div>
                  <div className="flex-1 relative overflow-x-auto">
                    <div className="absolute inset-0 min-w-max">
                      {timelineHeaders.map((_, idx) => (
                        <div
                          key={idx}
                          className={`absolute top-0 bottom-0 border-r border-border ${
                            isWeekend(addDays(startDate, idx * (zoomLevel === 'day' ? 1 : zoomLevel === 'week' ? 7 : 30)))
                              ? 'bg-muted/10'
                              : ''
                          }`}
                          style={{
                            left: `${(idx / timelineHeaders.length) * 100}%`,
                            width: `${(1 / timelineHeaders.length) * 100}%`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Workflow Tasks */}
                {!isCollapsed && workflowTasks.map((task) => (
                  <div key={task.id} className="flex hover:bg-muted/20 transition-colors">
                    {/* Task info */}
                    <div className="w-80 border-r border-border p-3 flex items-center gap-2 flex-shrink-0">
                      <div className="ml-6 flex items-center gap-2 flex-1 min-w-0">
                        {getStatusIcon(task.status)}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => onTaskClick?.(task)}
                              className="text-sm truncate hover:text-primary text-left"
                            >
                              {task.name}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="space-y-1">
                              <div className="font-semibold">{task.name}</div>
                              {task.description && (
                                <div className="text-xs text-muted-foreground">{task.description}</div>
                              )}
                              <div className="text-xs">
                                {format(new Date(task.startDate), 'MMM d')} - {format(new Date(task.endDate), 'MMM d, yyyy')}
                              </div>
                              {task.assignedTo && task.assignedTo.length > 0 && (
                                <div className="flex items-center gap-1 text-xs">
                                  <Users className="w-3 h-3" />
                                  {task.assignedTo.length} assigned
                                </div>
                              )}
                              {task.dependencies.length > 0 && (
                                <div className="flex items-center gap-1 text-xs">
                                  <Link2 className="w-3 h-3" />
                                  {task.dependencies.length} dependencies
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
                        
                        {task.blockedBy && task.blockedBy.length > 0 && (
                          <Tooltip>
                            <TooltipTrigger>
                              <AlertTriangle className="w-3 h-3 text-red-500" />
                            </TooltipTrigger>
                            <TooltipContent>Blocked by {task.blockedBy.length} task(s)</TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </div>

                    {/* Timeline bar */}
                    <div className="flex-1 relative overflow-x-auto">
                      <div className="absolute inset-0 min-w-max">
                        {/* Grid lines */}
                        {timelineHeaders.map((_, idx) => (
                          <div
                            key={idx}
                            className={`absolute top-0 bottom-0 border-r border-border ${
                              isWeekend(addDays(startDate, idx * (zoomLevel === 'day' ? 1 : zoomLevel === 'week' ? 7 : 30)))
                                ? 'bg-muted/10'
                                : ''
                            }`}
                            style={{
                              left: `${(idx / timelineHeaders.length) * 100}%`,
                              width: `${(1 / timelineHeaders.length) * 100}%`,
                            }}
                          />
                        ))}

                        {/* Task bar */}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              data-task-id={task.id}
                              data-workflow={workflow}
                              onClick={() => onTaskClick?.(task)}
                              className="absolute top-1/2 -translate-y-1/2 h-6 rounded hover:opacity-80 transition-opacity"
                              style={{
                                ...getTaskPosition(task),
                                backgroundColor: workflowColor,
                                opacity: task.status === 'completed' ? 0.6 : 1,
                              }}
                            >
                              {/* Progress bar */}
                              {task.progress > 0 && (
                                <div
                                  className="absolute inset-0 bg-white/20 rounded"
                                  style={{ width: `${task.progress}%` }}
                                />
                              )}
                              
                              {/* Task label (only show if wide enough) */}
                              <div className="absolute inset-0 flex items-center px-2 text-xs text-white font-medium truncate">
                                {task.name}
                              </div>
                              
                              {/* Dependency indicators */}
                              {showDependencies && task.dependencies.length > 0 && (
                                <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white border-2" style={{ borderColor: workflowColor }} />
                              )}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="space-y-1">
                              <div className="font-semibold">{task.name}</div>
                              <div className="text-xs">Progress: {task.progress}%</div>
                              <div className="text-xs">Duration: {task.duration} days</div>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}

          {/* Milestones */}
          {showMilestones && milestones.length > 0 && (
            <div className="border-b border-border">
              <div className="flex">
                <div className="w-80 border-r border-border p-3 flex items-center gap-2 flex-shrink-0">
                  <Flag className="w-4 h-4 text-muted-foreground" />
                  <span className="font-semibold">Milestones</span>
                  <Badge variant="secondary" className="ml-auto">{milestones.length}</Badge>
                </div>
                <div className="flex-1 relative overflow-x-auto">
                  <div className="absolute inset-0 min-w-max">
                    {timelineHeaders.map((_, idx) => (
                      <div
                        key={idx}
                        className="absolute top-0 bottom-0 border-r border-border"
                        style={{
                          left: `${(idx / timelineHeaders.length) * 100}%`,
                          width: `${(1 / timelineHeaders.length) * 100}%`,
                        }}
                      />
                    ))}
                    
                    {/* Milestone markers */}
                    {milestones.map((milestone) => {
                      const milestoneDate = parseLocalDate(milestone.date);
                      const daysFromStart = differenceInDays(milestoneDate, startDate);
                      const left = (daysFromStart / totalDays) * 100;
                      const workflowColor = milestone.workflowType 
                        ? tasks.find(t => t.workflowType === milestone.workflowType)?.workflowColor || '#64748b'
                        : '#64748b';
                      
                      return (
                        <Tooltip key={milestone.id}>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => onMilestoneClick?.(milestone)}
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 hover:scale-110 transition-transform"
                              style={{ left: `${left}%` }}
                            >
                              <div className="relative">
                                <Flag
                                  className={`w-5 h-5 ${milestone.completed ? 'fill-current' : ''}`}
                                  style={{ color: workflowColor }}
                                />
                              </div>
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="space-y-1">
                              <div className="font-semibold">{milestone.name}</div>
                              <div className="text-xs">{format(milestoneDate, 'MMM d, yyyy')}</div>
                              {milestone.description && (
                                <div className="text-xs text-muted-foreground">{milestone.description}</div>
                              )}
                              <div className="text-xs">
                                {milestone.completed ? '✓ Completed' : 'Pending'}
                              </div>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* User Availability */}
          {availability && availability.length > 0 && (
            <div className="border-b border-border">
              <div className="flex">
                <div className="w-80 border-r border-border p-3 flex items-center gap-2 flex-shrink-0">
                  <CalendarOff className="w-4 h-4 text-muted-foreground" />
                  <span className="font-semibold">Team Availability</span>
                  <Badge variant="secondary" className="ml-auto">{availability.length}</Badge>
                </div>
                <div className="flex-1 relative overflow-x-auto">
                  <div className="absolute inset-0 min-w-max">
                    {timelineHeaders.map((_, idx) => (
                      <div
                        key={idx}
                        className="absolute top-0 bottom-0 border-r border-border"
                        style={{
                          left: `${(idx / timelineHeaders.length) * 100}%`,
                          width: `${(1 / timelineHeaders.length) * 100}%`,
                        }}
                      />
                    ))}
                    
                    {/* Availability bars */}
                    {availability.map((avail) => {
                      const availStart = parseLocalDate(avail.startDate);
                      const availEnd = parseLocalDate(avail.endDate);
                      const daysFromStart = differenceInDays(availStart, startDate);
                      const duration = differenceInDays(availEnd, availStart) + 1;
                      const left = (daysFromStart / totalDays) * 100;
                      const width = (duration / totalDays) * 100;
                      
                      return (
                        <Tooltip key={avail.id}>
                          <TooltipTrigger asChild>
                            <div
                              className={`absolute top-1/2 -translate-y-1/2 h-6 rounded border-2 ${
                                avail.type === 'offline' 
                                  ? 'bg-gray-500/30 border-gray-500' 
                                  : 'bg-yellow-500/30 border-yellow-500'
                              }`}
                              style={{
                                left: `${left}%`,
                                width: `${width}%`,
                              }}
                            >
                              <div className="absolute inset-0 flex items-center px-2 text-xs font-medium truncate">
                                {avail.reason}
                              </div>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="space-y-1">
                              <div className="font-semibold">{avail.reason}</div>
                              <div className="text-xs">
                                {format(availStart, 'MMM d')} - {format(availEnd, 'MMM d, yyyy')}
                              </div>
                              <div className="text-xs">
                                {avail.type === 'offline' 
                                  ? 'Completely Offline' 
                                  : `Partial: ${avail.hoursAvailable}h/day`}
                              </div>
                              {avail.description && (
                                <div className="text-xs text-muted-foreground">{avail.description}</div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Review Sessions */}
          {reviewSessions && reviewSessions.length > 0 && (
            <div className="border-b border-border">
              <div className="flex">
                <div className="w-80 border-r border-border p-3 flex items-center gap-2 flex-shrink-0">
                  <Video className="w-4 h-4 text-purple-500" />
                  <span className="font-semibold">Review Sessions</span>
                  <Badge variant="secondary" className="ml-auto">{reviewSessions.length}</Badge>
                </div>
                <div className="flex-1 relative overflow-x-auto min-h-[40px]">
                  <div className="absolute inset-0 min-w-max">
                    {timelineHeaders.map((_, idx) => (
                      <div
                        key={idx}
                        className="absolute top-0 bottom-0 border-r border-border"
                        style={{
                          left: `${(idx / timelineHeaders.length) * 100}%`,
                          width: `${(1 / timelineHeaders.length) * 100}%`,
                        }}
                      />
                    ))}
                    
                    {/* Review session markers */}
                    {reviewSessions.map((session) => {
                      const sessionDate = session.scheduledDate ? new Date(session.scheduledDate) : null;
                      if (!sessionDate || isNaN(sessionDate.getTime())) return null;
                      const daysFromStart = differenceInDays(sessionDate, startDate);
                      const left = (daysFromStart / totalDays) * 100;
                      
                      return (
                        <Tooltip key={session.id}>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => onReviewSessionClick?.(session)}
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 hover:scale-110 transition-transform"
                              style={{ left: `${left}%` }}
                            >
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                session.status === 'completed' ? 'bg-green-500' :
                                session.status === 'scheduled' ? 'bg-purple-500' :
                                'bg-gray-400'
                              }`}>
                                <Video className="w-4 h-4 text-white" />
                              </div>
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="space-y-1">
                              <div className="font-semibold">{session.title}</div>
                              <div className="text-xs">
                                {format(sessionDate, 'MMM d, yyyy')} at {session.scheduledTime}
                              </div>
                              <div className="text-xs">Duration: {session.duration} min</div>
                              <div className="text-xs">Type: {session.type}</div>
                              <div className="text-xs capitalize">Status: {session.status}</div>
                              {session.participants && (
                                <div className="text-xs">{session.participants.length} participants</div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Approvals */}
          {approvals && approvals.length > 0 && (
            <div className="border-b border-border">
              <div className="flex">
                <div className="w-80 border-r border-border p-3 flex items-center gap-2 flex-shrink-0">
                  <CheckSquare className="w-4 h-4 text-blue-500" />
                  <span className="font-semibold">Approvals</span>
                  <Badge variant="secondary" className="ml-auto">{approvals.length}</Badge>
                </div>
                <div className="flex-1 relative overflow-x-auto min-h-[40px]">
                  <div className="absolute inset-0 min-w-max">
                    {timelineHeaders.map((_, idx) => (
                      <div
                        key={idx}
                        className="absolute top-0 bottom-0 border-r border-border"
                        style={{
                          left: `${(idx / timelineHeaders.length) * 100}%`,
                          width: `${(1 / timelineHeaders.length) * 100}%`,
                        }}
                      />
                    ))}
                    
                    {/* Approval markers */}
                    {approvals.map((approval) => {
                      const dueDate = approval.dueDate ? new Date(approval.dueDate) : null;
                      if (!dueDate || isNaN(dueDate.getTime())) return null;
                      const daysFromStart = differenceInDays(dueDate, startDate);
                      const left = (daysFromStart / totalDays) * 100;
                      
                      return (
                        <Tooltip key={approval.id}>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => onApprovalClick?.(approval)}
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 hover:scale-110 transition-transform"
                              style={{ left: `${left}%` }}
                            >
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                approval.status === 'approved' ? 'bg-green-500' :
                                approval.status === 'rejected' ? 'bg-red-500' :
                                approval.status === 'changes_requested' ? 'bg-orange-500' :
                                'bg-blue-500'
                              }`}>
                                <CheckSquare className="w-4 h-4 text-white" />
                              </div>
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="space-y-1">
                              <div className="font-semibold">{approval.title}</div>
                              <div className="text-xs">Due: {format(dueDate, 'MMM d, yyyy')}</div>
                              <div className="text-xs capitalize">Status: {approval.status.replace('_', ' ')}</div>
                              <div className="text-xs">
                                Approvals: {approval.currentApprovals}/{approval.requiredApprovals}
                              </div>
                              {approval.type && (
                                <div className="text-xs capitalize">Type: {approval.type.replace('_', ' ')}</div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Items with dates */}
          {actionItems && actionItems.filter(a => a.dueDate).length > 0 && (
            <div className="border-b border-border">
              <div className="flex">
                <div className="w-80 border-r border-border p-3 flex items-center gap-2 flex-shrink-0">
                  <ListChecks className="w-4 h-4 text-orange-500" />
                  <span className="font-semibold">Action Items</span>
                  <Badge variant="secondary" className="ml-auto">
                    {actionItems.filter(a => a.dueDate).length}
                  </Badge>
                </div>
                <div className="flex-1 relative overflow-x-auto min-h-[40px]">
                  <div className="absolute inset-0 min-w-max">
                    {timelineHeaders.map((_, idx) => (
                      <div
                        key={idx}
                        className="absolute top-0 bottom-0 border-r border-border"
                        style={{
                          left: `${(idx / timelineHeaders.length) * 100}%`,
                          width: `${(1 / timelineHeaders.length) * 100}%`,
                        }}
                      />
                    ))}
                    
                    {/* Action item markers */}
                    {actionItems.filter(a => a.dueDate).map((item) => {
                      const dueDate = item.dueDate ? new Date(item.dueDate) : null;
                      if (!dueDate || isNaN(dueDate.getTime())) return null;
                      const daysFromStart = differenceInDays(dueDate, startDate);
                      const left = (daysFromStart / totalDays) * 100;
                      
                      return (
                        <Tooltip key={item.id}>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => onActionItemClick?.(item)}
                              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 hover:scale-110 transition-transform"
                              style={{ left: `${left}%` }}
                            >
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                item.status === 'completed' ? 'bg-green-500' :
                                item.status === 'in_progress' ? 'bg-blue-500' :
                                item.priority === 'critical' ? 'bg-red-500' :
                                item.priority === 'high' ? 'bg-orange-500' :
                                'bg-gray-400'
                              }`}>
                                <ListChecks className="w-4 h-4 text-white" />
                              </div>
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <div className="space-y-1">
                              <div className="font-semibold">{item.title}</div>
                              <div className="text-xs">Due: {format(dueDate, 'MMM d, yyyy')}</div>
                              <div className="text-xs capitalize">Priority: {item.priority}</div>
                              <div className="text-xs capitalize">Status: {item.status.replace('_', ' ')}</div>
                              {item.workflowType && (
                                <div className="text-xs">Workflow: {getWorkflowDisplayName(item.workflowType)}</div>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
}