import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Calendar } from '../ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Badge } from '../ui/badge';
import { CalendarIcon, ArrowRight, ArrowLeft, Link2, CheckCircle2, Clock, AlertTriangle, Trash } from 'lucide-react';
import { format } from 'date-fns';
import { ScheduleTask, TaskStatus, TaskPriority } from '../../types/schedule.types';
import { WorkflowType } from '../../types/workflow.types';
import { getWorkflowDisplayName } from '../../lib/permissions';
import { useAuth } from '../../contexts/AuthContext';
import { Separator } from '../ui/separator';

interface CreateTaskDialogProps {
  projectId: string;
  task?: ScheduleTask | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (task: ScheduleTask) => void;
  onDelete?: (taskId: string) => void;
  allTasks?: ScheduleTask[]; // For dependency navigation
  onTaskNavigate?: (taskId: string) => void; // Navigate to another task
}

export function CreateTaskDialog({ projectId, task, open, onOpenChange, onSave, onDelete, allTasks = [], onTaskNavigate }: CreateTaskDialogProps) {
  const { user } = useAuth();
  const [name, setName] = useState(task?.name || '');
  const [description, setDescription] = useState(task?.description || '');
  const [status, setStatus] = useState<TaskStatus>(task?.status || 'not_started');
  const [priority, setPriority] = useState<TaskPriority>(task?.priority || 'medium');
  const [workflowType, setWorkflowType] = useState<WorkflowType | undefined>(task?.workflowType);
  const [startDate, setStartDate] = useState<Date | undefined>(task ? new Date(task.startDate) : undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(task ? new Date(task.endDate) : undefined);
  const [progress, setProgress] = useState(task?.progress || 0);
  const [notes, setNotes] = useState(task?.notes || '');

  const workflows: WorkflowType[] = ['editing', 'color', 'vfx', 'subtitles', 'adr', 'foley', 'sound-design', 'music', 'qc', 'delivery'];
  
  const workflowColors: Record<WorkflowType, string> = {
    'editing': '#3b82f6',
    'color': '#10b981',
    'vfx': '#ec4899',
    'subtitles': '#8b5cf6',
    'adr': '#8b5cf6',
    'foley': '#f59e0b',
    'sound-design': '#f59e0b',
    'music': '#06b6d4',
    'qc': '#ef4444',
    'delivery': '#64748b',
  };

  const handleSave = () => {
    if (!name || !startDate || !endDate) {
      return;
    }

    const duration = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

    const newTask: ScheduleTask = {
      id: task?.id || `task-${Date.now()}`,
      projectId,
      name,
      description,
      status,
      priority,
      workflowType,
      workflowColor: workflowType ? workflowColors[workflowType] : undefined,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      duration,
      progress,
      assignedTo: task?.assignedTo || [],
      assignedTeam: workflowType,
      dependencies: task?.dependencies || [],
      blockedBy: task?.blockedBy || [],
      requiresApproval: task?.requiresApproval || false,
      createdBy: task?.createdBy || user?.id || '',
      createdAt: task?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: status === 'completed' ? new Date().toISOString() : task?.completedAt,
      notes,
      attachments: task?.attachments || [],
    };

    onSave(newTask);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4" />;
      case 'in_progress': return <Clock className="w-4 h-4" />;
      case 'blocked': return <AlertTriangle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  // For dependency tab (when editing existing task)
  const upstreamTasks = task ? task.dependencies.map(dep => {
    return allTasks.find(t => t.id === dep.taskId);
  }).filter(Boolean) as ScheduleTask[] : [];

  const downstreamTasks = task ? allTasks.filter(t => 
    t.dependencies.some(dep => dep.taskId === task.id)
  ) : [];

  const handleNavigateToTask = (taskId: string) => {
    if (onTaskNavigate) {
      onTaskNavigate(taskId);
    }
  };

  const editFormContent = (
    <div className="space-y-4">
      {/* Task Name */}
      <div>
        <Label htmlFor="name">Task Name *</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter task name"
        />
      </div>

      {/* Description */}
      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Enter task description"
          rows={3}
        />
      </div>

      {/* Status and Priority */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="status">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as TaskStatus)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="not_started">Not Started</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="blocked">Blocked</SelectItem>
              <SelectItem value="review">Review</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="priority">Priority</Label>
          <Select value={priority} onValueChange={(v) => setPriority(v as TaskPriority)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Workflow */}
      <div>
        <Label htmlFor="workflow">Workflow</Label>
        <Select value={workflowType} onValueChange={(v) => setWorkflowType(v as WorkflowType)}>
          <SelectTrigger>
            <SelectValue placeholder="Select workflow" />
          </SelectTrigger>
          <SelectContent>
            {workflows.map((workflow) => (
              <SelectItem key={workflow} value={workflow}>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded" style={{ backgroundColor: workflowColors[workflow] }} />
                  {getWorkflowDisplayName(workflow)}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Start Date *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full justify-start">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {startDate ? format(startDate, 'MMM d, yyyy') : 'Pick a date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar mode="single" selected={startDate} onSelect={setStartDate} />
            </PopoverContent>
          </Popover>
        </div>

        <div>
          <Label>End Date *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-full justify-start">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {endDate ? format(endDate, 'MMM d, yyyy') : 'Pick a date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar mode="single" selected={endDate} onSelect={setEndDate} />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Progress */}
      <div>
        <Label htmlFor="progress">Progress: {progress}%</Label>
        <Input
          id="progress"
          type="range"
          min="0"
          max="100"
          value={progress}
          onChange={(e) => setProgress(parseInt(e.target.value))}
          className="w-full"
        />
      </div>

      {/* Notes */}
      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add any additional notes"
          rows={2}
        />
      </div>
    </div>
  );

  const dependencyTabContent = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label>Upstream Tasks</Label>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleNavigateToTask(task?.id || '')}
          disabled={!task}
        >
          <Link2 className="w-4 h-4 mr-2" />
          View Task
        </Button>
      </div>
      <div className="space-y-2">
        {upstreamTasks.map((upstreamTask) => (
          <div key={upstreamTask.id} className="flex items-center gap-2">
            <Badge
              className="cursor-pointer"
              onClick={() => handleNavigateToTask(upstreamTask.id)}
            >
              {upstreamTask.name}
            </Badge>
            <Badge
              className="cursor-pointer"
              onClick={() => handleNavigateToTask(upstreamTask.id)}
            >
              {getStatusIcon(upstreamTask.status)}
            </Badge>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <Label>Downstream Tasks</Label>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleNavigateToTask(task?.id || '')}
          disabled={!task}
        >
          <Link2 className="w-4 h-4 mr-2" />
          View Task
        </Button>
      </div>
      <div className="space-y-2">
        {downstreamTasks.map((downstreamTask) => (
          <div key={downstreamTask.id} className="flex items-center gap-2">
            <Badge
              className="cursor-pointer"
              onClick={() => handleNavigateToTask(downstreamTask.id)}
            >
              {downstreamTask.name}
            </Badge>
            <Badge
              className="cursor-pointer"
              onClick={() => handleNavigateToTask(downstreamTask.id)}
            >
              {getStatusIcon(downstreamTask.status)}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{task ? 'Edit Task' : 'Create New Task'}</DialogTitle>
          <DialogDescription>
            {task ? 'Update task details and settings' : 'Add a new task to the project schedule'}
          </DialogDescription>
        </DialogHeader>

        {task ? (
          <Tabs defaultValue="edit" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="edit">Edit</TabsTrigger>
              <TabsTrigger value="dependencies">
                Dependencies
                {(upstreamTasks.length > 0 || downstreamTasks.length > 0) && (
                  <Badge variant="secondary" className="ml-2">
                    {upstreamTasks.length + downstreamTasks.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="edit" className="mt-4">
              {editFormContent}
            </TabsContent>
            <TabsContent value="dependencies" className="mt-4">
              {/* Upstream Dependencies */}
              {upstreamTasks.length > 0 ? (
                <div className="space-y-4 mb-6">
                  <div className="flex items-center gap-2">
                    <ArrowLeft className="w-4 h-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold">Upstream Dependencies</h3>
                    <Badge variant="secondary">{upstreamTasks.length}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    Tasks that must be completed before this task can start
                  </p>
                  <div className="space-y-2">
                    {upstreamTasks.map((depTask) => {
                      const dependency = task.dependencies.find(d => d.taskId === depTask.id);
                      return (
                        <div
                          key={depTask.id}
                          className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex-1 min-w-0 mr-4">
                            <div className="flex items-center gap-2 mb-1">
                              <div
                                className="w-3 h-3 rounded"
                                style={{ backgroundColor: depTask.workflowColor }}
                              />
                              <span className="text-sm font-medium truncate">{depTask.name}</span>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                {getStatusIcon(depTask.status)}
                                <span className="capitalize">{depTask.status.replace('_', ' ')}</span>
                              </div>
                              <span>•</span>
                              <span>{format(new Date(depTask.endDate), 'MMM d, yyyy')}</span>
                              {dependency && (
                                <>
                                  <span>•</span>
                                  <Badge variant="outline" className="text-[10px] px-1 py-0">
                                    {dependency.type.replace(/_/g, '-')}
                                  </Badge>
                                </>
                              )}
                            </div>
                          </div>
                          {onTaskNavigate && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleNavigateToTask(depTask.id)}
                              className="shrink-0"
                            >
                              <ArrowRight className="w-4 h-4 mr-1" />
                              View
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <ArrowLeft className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No upstream dependencies</p>
                </div>
              )}

              {upstreamTasks.length > 0 && downstreamTasks.length > 0 && <Separator className="my-4" />}

              {/* Downstream Dependencies */}
              {downstreamTasks.length > 0 ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <ArrowRight className="w-4 h-4 text-muted-foreground" />
                    <h3 className="text-sm font-semibold">Downstream Dependencies</h3>
                    <Badge variant="secondary">{downstreamTasks.length}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">
                    Tasks that are waiting for this task to be completed
                  </p>
                  <div className="space-y-2">
                    {downstreamTasks.map((depTask) => {
                      const dependency = depTask.dependencies.find(d => d.taskId === task.id);
                      return (
                        <div
                          key={depTask.id}
                          className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex-1 min-w-0 mr-4">
                            <div className="flex items-center gap-2 mb-1">
                              <div
                                className="w-3 h-3 rounded"
                                style={{ backgroundColor: depTask.workflowColor }}
                              />
                              <span className="text-sm font-medium truncate">{depTask.name}</span>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1">
                                {getStatusIcon(depTask.status)}
                                <span className="capitalize">{depTask.status.replace('_', ' ')}</span>
                              </div>
                              <span>•</span>
                              <span>{format(new Date(depTask.startDate), 'MMM d, yyyy')}</span>
                              {dependency && (
                                <>
                                  <span>•</span>
                                  <Badge variant="outline" className="text-[10px] px-1 py-0">
                                    {dependency.type.replace(/_/g, '-')}
                                  </Badge>
                                </>
                              )}
                            </div>
                          </div>
                          {onTaskNavigate && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleNavigateToTask(depTask.id)}
                              className="shrink-0"
                            >
                              <ArrowRight className="w-4 h-4 mr-1" />
                              View
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : upstreamTasks.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Link2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="text-sm font-medium">No Dependencies</p>
                  <p className="text-xs mt-1">This task has no upstream or downstream dependencies</p>
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <ArrowRight className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No downstream dependencies</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          editFormContent
        )}

        <DialogFooter>
          {task && onDelete && (
            <Button variant="destructive" onClick={() => { onDelete(task.id); onOpenChange(false); }} className="mr-auto">
              <Trash className="w-4 h-4 mr-2" />
              Delete Task
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!name || !startDate || !endDate}>
            {task ? 'Save Changes' : 'Create Task'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}