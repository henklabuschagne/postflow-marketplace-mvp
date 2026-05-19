import { useMemo, useState } from 'react';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { 
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Flag,
  Users,
  CalendarOff,
  ListChecks,
  Video,
  CheckSquare
} from 'lucide-react';
import { ScheduleTask, ScheduleMilestone, UserAvailability, ActionItem, ReviewSession } from '../../types/schedule.types';
import { Approval } from '../../types/approval.types';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  isSameMonth,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  isToday
} from 'date-fns';
import { getWorkflowDisplayName } from '../../lib/permissions';

interface CalendarViewProps {
  tasks: ScheduleTask[];
  milestones: ScheduleMilestone[];
  actionItems?: ActionItem[];
  reviewSessions?: ReviewSession[];
  approvals?: Approval[];
  availability?: UserAvailability[];
  onTaskClick?: (task: ScheduleTask) => void;
  onMilestoneClick?: (milestone: ScheduleMilestone) => void;
  onActionItemClick?: (actionItem: ActionItem) => void;
  onReviewSessionClick?: (session: ReviewSession) => void;
  onApprovalClick?: (approval: Approval) => void;
}

export function CalendarView({
  tasks,
  milestones,
  actionItems = [],
  reviewSessions = [],
  approvals = [],
  availability,
  onTaskClick,
  onMilestoneClick,
  onActionItemClick,
  onReviewSessionClick,
  onApprovalClick,
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  
  // Get tasks and milestones for a specific day
  const getItemsForDay = (date: Date) => {
    // Use string comparison (yyyy-MM-dd) to avoid UTC vs local timezone mismatches.
    // Date strings from tasks (e.g. "2026-03-01") are date-only, but new Date("2026-03-01")
    // parses as UTC midnight, which can land on the wrong local day.
    const dayStr = format(date, 'yyyy-MM-dd');

    const dayTasks = tasks.filter(task => {
      return dayStr >= task.startDate && dayStr <= task.endDate;
    });
    
    const dayMilestones = milestones.filter(milestone => {
      return milestone.date === dayStr;
    });
    
    const dayAvailability = availability?.filter(avail => {
      return dayStr >= avail.startDate && dayStr <= avail.endDate;
    }) || [];
    
    const dayReviewSessions = reviewSessions?.filter(session => {
      const sessionStr = format(new Date(session.scheduledDate), 'yyyy-MM-dd');
      return sessionStr === dayStr;
    }) || [];
    
    const dayApprovals = approvals?.filter(approval => {
      const approvalStr = format(new Date(approval.dueDate), 'yyyy-MM-dd');
      return approvalStr === dayStr;
    }) || [];
    
    const dayActionItems = actionItems?.filter(item => {
      if (!item.dueDate) return false;
      const itemStr = format(new Date(item.dueDate), 'yyyy-MM-dd');
      return itemStr === dayStr;
    }) || [];
    
    return { dayTasks, dayMilestones, dayAvailability, dayReviewSessions, dayApprovals, dayActionItems };
  };

  const goToPreviousMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
  };

  const goToNextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'in_progress': return 'bg-blue-500';
      case 'blocked': return 'bg-red-500';
      case 'review': return 'bg-yellow-500';
      default: return 'bg-gray-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-3 h-3" />;
      case 'in_progress': return <Clock className="w-3 h-3" />;
      case 'blocked': return <AlertTriangle className="w-3 h-3" />;
      default: return null;
    }
  };

  return (
    <TooltipProvider>
      <div className="flex flex-col h-full">
        {/* Calendar Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold">{format(currentDate, 'MMMM yyyy')}</h2>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToToday}>
              Today
            </Button>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" onClick={goToPreviousMonth}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={goToNextMonth}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Calendar Grid */}
        <div className="flex-1 overflow-auto p-4">
          <div className="grid grid-cols-7 gap-1 h-full">
            {/* Day headers */}
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="text-center font-semibold text-sm text-muted-foreground py-2">
                {day}
              </div>
            ))}

            {/* Calendar days */}
            {days.map((day, idx) => {
              const { dayTasks, dayMilestones, dayAvailability, dayReviewSessions, dayApprovals, dayActionItems } = getItemsForDay(day);
              const isCurrentMonth = isSameMonth(day, currentDate);
              const isTodayDate = isToday(day);
              const hasOfflineAvailability = dayAvailability.some(a => a.type === 'offline');
              const hasPartialAvailability = dayAvailability.some(a => a.type === 'partial');
              
              return (
                <Card
                  key={idx}
                  className={`min-h-[120px] p-2 relative ${
                    !isCurrentMonth ? 'opacity-40' : ''
                  } ${
                    isTodayDate ? 'ring-2 ring-primary' : ''
                  } ${
                    hasOfflineAvailability ? 'bg-gray-100' : hasPartialAvailability ? 'bg-yellow-50' : ''
                  }`}
                >
                  {/* Availability indicator */}
                  {dayAvailability.length > 0 && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="absolute top-1 right-1">
                          <CalendarOff className={`w-3 h-3 ${
                            hasOfflineAvailability ? 'text-gray-600' : 'text-yellow-600'
                          }`} />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className="space-y-1">
                          {dayAvailability.map((avail, i) => (
                            <div key={i} className="text-xs">
                              <div className="font-semibold">{avail.reason}</div>
                              <div>{avail.type === 'offline' ? 'Offline' : `Partial: ${avail.hoursAvailable}h`}</div>
                            </div>
                          ))}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  )}

                  {/* Day number */}
                  <div className={`text-sm font-semibold mb-2 ${
                    isTodayDate ? 'text-primary' : 'text-muted-foreground'
                  }`}>
                    {format(day, 'd')}
                  </div>

                  {/* Milestones */}
                  {dayMilestones.map(milestone => {
                    const workflowColor = milestone.workflowType 
                      ? tasks.find(t => t.workflowType === milestone.workflowType)?.workflowColor || '#64748b'
                      : '#64748b';
                    
                    return (
                      <Tooltip key={milestone.id}>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => onMilestoneClick?.(milestone)}
                            className="w-full mb-1 p-1 rounded text-left flex items-center gap-1 hover:bg-muted/50 transition-colors"
                          >
                            <Flag
                              className={`w-3 h-3 flex-shrink-0 ${milestone.completed ? 'fill-current' : ''}`}
                              style={{ color: workflowColor }}
                            />
                            <span className="text-xs truncate font-medium">
                              {milestone.name}
                            </span>
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <div className="space-y-1">
                            <div className="font-semibold">{milestone.name}</div>
                            <div className="text-xs">{format(new Date(milestone.date), 'MMM d, yyyy')}</div>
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

                  {/* Review Sessions */}
                  {dayReviewSessions.map(session => (
                    <Tooltip key={session.id}>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => onReviewSessionClick?.(session)}
                          className="w-full mb-1 p-1 rounded text-left flex items-center gap-1 hover:bg-muted/50 transition-colors bg-purple-100 border border-purple-300"
                        >
                          <Video className="w-3 h-3 flex-shrink-0 text-purple-600" />
                          <span className="text-xs truncate font-medium text-purple-900">
                            {session.title}
                          </span>
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className="space-y-1">
                          <div className="font-semibold">{session.title}</div>
                          <div className="text-xs">{session.scheduledTime} ({session.duration} min)</div>
                          <div className="text-xs capitalize">Status: {session.status}</div>
                          <div className="text-xs">Type: {session.type}</div>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  ))}

                  {/* Approvals */}
                  {dayApprovals.map(approval => (
                    <Tooltip key={approval.id}>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => onApprovalClick?.(approval)}
                          className="w-full mb-1 p-1 rounded text-left flex items-center gap-1 hover:bg-muted/50 transition-colors bg-blue-100 border border-blue-300"
                        >
                          <CheckSquare className="w-3 h-3 flex-shrink-0 text-blue-600" />
                          <span className="text-xs truncate font-medium text-blue-900">
                            {approval.title}
                          </span>
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className="space-y-1">
                          <div className="font-semibold">{approval.title}</div>
                          <div className="text-xs capitalize">Status: {approval.status.replace('_', ' ')}</div>
                          <div className="text-xs">
                            Approvals: {approval.currentApprovals}/{approval.requiredApprovals}
                          </div>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  ))}

                  {/* Action Items */}
                  {dayActionItems.map(item => (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => onActionItemClick?.(item)}
                          className="w-full mb-1 p-1 rounded text-left flex items-center gap-1 hover:bg-muted/50 transition-colors bg-orange-100 border border-orange-300"
                        >
                          <ListChecks className="w-3 h-3 flex-shrink-0 text-orange-600" />
                          <span className="text-xs truncate font-medium text-orange-900">
                            {item.title}
                          </span>
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className="space-y-1">
                          <div className="font-semibold">{item.title}</div>
                          <div className="text-xs capitalize">Priority: {item.priority}</div>
                          <div className="text-xs capitalize">Status: {item.status.replace('_', ' ')}</div>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  ))}

                  {/* Tasks */}
                  <div className="space-y-1">
                    {dayTasks.slice(0, 3).map(task => (
                      <Tooltip key={task.id}>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => onTaskClick?.(task)}
                            className="w-full p-1 rounded text-left hover:bg-muted/50 transition-colors"
                            style={{
                              borderLeft: `3px solid ${task.workflowColor}`,
                            }}
                          >
                            <div className="flex items-center gap-1">
                              {getStatusIcon(task.status)}
                              <span className="text-xs truncate flex-1">
                                {task.name}
                              </span>
                            </div>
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
                            <div className="flex items-center gap-2 text-xs">
                              <Badge variant="secondary" className="text-xs">
                                {task.status.replace('_', ' ')}
                              </Badge>
                              <span>Progress: {task.progress}%</span>
                            </div>
                            {task.assignedTo && task.assignedTo.length > 0 && (
                              <div className="flex items-center gap-1 text-xs">
                                <Users className="w-3 h-3" />
                                {task.assignedTo.length} assigned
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
                    ))}
                    
                    {/* Show overflow indicator */}
                    {dayTasks.length > 3 && (
                      <div className="text-xs text-muted-foreground text-center pt-1">
                        +{dayTasks.length - 3} more
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Legend */}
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
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <span>Blocked</span>
            </div>
            <div className="flex items-center gap-2">
              <Flag className="w-4 h-4 text-muted-foreground" />
              <span>Milestone</span>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}