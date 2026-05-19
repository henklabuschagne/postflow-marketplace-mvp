import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';
import { Separator } from '../ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Users, 
  Link2, 
  Calendar,
  FileText,
  Flag,
  ArrowRight,
  ArrowLeft
} from 'lucide-react';
import { ScheduleTask } from '../../types/schedule.types';
import type { RichScheduleTask } from '../../lib/schedule/converters';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { getWorkflowDisplayName } from '../../lib/permissions';

// ─── Source display config ──
const SOURCE_CONFIG: Record<string, { label: string; color: string; bg: string; description: string }> = {
  chat: { label: 'Chat', color: '#3b82f6', bg: 'bg-blue-50 border-blue-200 text-blue-800', description: 'Created from a chat slash command' },
  approval: { label: 'Approval', color: '#8b5cf6', bg: 'bg-purple-50 border-purple-200 text-purple-800', description: 'Created from an approval workflow' },
  review: { label: 'Review', color: '#f59e0b', bg: 'bg-amber-50 border-amber-200 text-amber-800', description: 'Created from a review session' },
  ai: { label: 'AI', color: '#ec4899', bg: 'bg-pink-50 border-pink-200 text-pink-800', description: 'Created by AI analysis' },
  qc: { label: 'QC', color: '#ef4444', bg: 'bg-red-50 border-red-200 text-red-800', description: 'Created from QC findings' },
  workflow: { label: 'Workflow', color: '#10b981', bg: 'bg-emerald-50 border-emerald-200 text-emerald-800', description: 'Created from a workflow transition' },
  manual: { label: 'Manual', color: '#6b7280', bg: 'bg-gray-50 border-gray-200 text-gray-700', description: 'Manually created' },
};

interface TaskDetailsDialogProps {
  task: ScheduleTask;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  allTasks?: ScheduleTask[]; // For dependency navigation
  onTaskNavigate?: (taskId: string) => void; // Navigate to another task
}

export function TaskDetailsDialog({ task, open, onOpenChange, allTasks = [], onTaskNavigate }: TaskDetailsDialogProps) {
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
      case 'completed': return <CheckCircle2 className="w-4 h-4" />;
      case 'in_progress': return <Clock className="w-4 h-4" />;
      case 'blocked': return <AlertTriangle className="w-4 h-4" />;
      default: return <Clock className="w-4 h-4" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  // Find upstream dependencies (tasks this task depends on)
  const upstreamTasks = task.dependencies.map(dep => {
    return allTasks.find(t => t.id === dep.taskId);
  }).filter(Boolean) as ScheduleTask[];

  // Find downstream dependencies (tasks that depend on this task)
  const downstreamTasks = allTasks.filter(t => 
    t.dependencies.some(dep => dep.taskId === task.id)
  );

  const handleNavigateToTask = (taskId: string) => {
    if (onTaskNavigate) {
      onTaskNavigate(taskId);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div
              className="w-4 h-4 rounded"
              style={{ backgroundColor: task.workflowColor }}
            />
            {task.name}
          </DialogTitle>
          <DialogDescription>
            View detailed information about this task
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="details" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="dependencies">
              Dependencies
              {(upstreamTasks.length > 0 || downstreamTasks.length > 0) && (
                <Badge variant="secondary" className="ml-2">
                  {upstreamTasks.length + downstreamTasks.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-6 mt-4">
            {/* Status and Priority */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {getStatusIcon(task.status)}
                <Badge variant="outline" className={getStatusColor(task.status)}>
                  {task.status.replace('_', ' ')}
                </Badge>
              </div>
              <Badge variant="outline" className={getPriorityColor(task.priority)}>
                {task.priority} priority
              </Badge>
              {task.requiresApproval && (
                <Badge variant="outline">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Requires Approval
                </Badge>
              )}
            </div>

            {/* Source Tracking */}
            {(() => {
              const sourceType = (task as RichScheduleTask)._sourceType || 'manual';
              const sourceMetadata = (task as RichScheduleTask)._sourceMetadata;
              const cfg = SOURCE_CONFIG[sourceType] || SOURCE_CONFIG.manual;
              if (sourceType === 'manual') return null;
              return (
                <div className={`p-3 rounded-md border ${cfg.bg}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cfg.color }} />
                    <span className="text-sm" style={{ fontWeight: 600 }}>Source: {cfg.label}</span>
                  </div>
                  <p className="text-xs opacity-80">{cfg.description}</p>
                  {sourceMetadata && Object.keys(sourceMetadata).length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {Object.entries(sourceMetadata).map(([key, value]) => (
                        <span key={key} className="text-[10px] bg-white/60 px-2 py-0.5 rounded">
                          {key}: {value}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Description */}
            {task.description && (
              <div>
                <h3 className="text-sm font-semibold mb-2">Description</h3>
                <p className="text-sm text-muted-foreground">{task.description}</p>
              </div>
            )}

            {/* Progress */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-semibold">Progress</h3>
                <span className="text-sm text-muted-foreground">{task.progress}%</span>
              </div>
              <Progress value={task.progress} className="h-2" />
            </div>

            <Separator />

            {/* Timeline */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <Calendar className="w-4 h-4" />
                  Start Date
                </div>
                <div className="text-sm font-medium">
                  {format(new Date(task.startDate), 'MMM d, yyyy')}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                  <Calendar className="w-4 h-4" />
                  End Date
                </div>
                <div className="text-sm font-medium">
                  {format(new Date(task.endDate), 'MMM d, yyyy')}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground mb-1">Duration</div>
                <div className="text-sm font-medium">{task.duration} days</div>
              </div>
              {task.completedAt && (
                <div>
                  <div className="text-sm text-muted-foreground mb-1">Completed</div>
                  <div className="text-sm font-medium">
                    {format(new Date(task.completedAt), 'MMM d, yyyy')}
                  </div>
                </div>
              )}
            </div>

            <Separator />

            {/* Workflow */}
            {task.workflowType && (
              <div>
                <h3 className="text-sm font-semibold mb-2">Workflow</h3>
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded"
                    style={{ backgroundColor: task.workflowColor }}
                  />
                  <span className="text-sm">{getWorkflowDisplayName(task.workflowType)}</span>
                </div>
              </div>
            )}

            {/* Assignment */}
            {task.assignedTo && task.assignedTo.length > 0 && (
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold mb-2">
                  <Users className="w-4 h-4" />
                  Assigned To
                </div>
                <div className="text-sm text-muted-foreground">
                  {task.assignedTo.length} team member{task.assignedTo.length !== 1 ? 's' : ''}
                </div>
              </div>
            )}

            {/* Blocked By */}
            {task.blockedBy && task.blockedBy.length > 0 && (
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold mb-2 text-red-600">
                  <AlertTriangle className="w-4 h-4" />
                  Blocked By
                </div>
                <div className="text-sm p-2 bg-red-50 border border-red-200 rounded">
                  This task is blocked by {task.blockedBy.length} incomplete task(s)
                </div>
              </div>
            )}

            {/* Notes */}
            {task.notes && (
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold mb-2">
                  <FileText className="w-4 h-4" />
                  Notes
                </div>
                <div className="text-sm text-muted-foreground p-3 bg-muted rounded">
                  {task.notes}
                </div>
              </div>
            )}

            {/* Attachments */}
            {task.attachments && task.attachments.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold mb-2">Attachments</h3>
                <div className="space-y-2">
                  {task.attachments.map((attachment) => (
                    <div key={attachment.id} className="flex items-center justify-between p-2 bg-muted rounded">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">{attachment.name}</span>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => toast(`Opening ${attachment.name}`)}>View</Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <Separator />

            {/* Metadata */}
            <div className="text-xs text-muted-foreground space-y-1">
              <div>Created: {format(new Date(task.createdAt), 'MMM d, yyyy h:mm a')}</div>
              <div>Last updated: {format(new Date(task.updatedAt), 'MMM d, yyyy h:mm a')}</div>
            </div>
          </TabsContent>

          <TabsContent value="dependencies" className="space-y-6 mt-4">
            {/* Upstream Dependencies (tasks this task depends on) */}
            {upstreamTasks.length > 0 ? (
              <div>
                <div className="flex items-center gap-2 mb-3">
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
                                {dependency.lag && dependency.lag !== 0 && (
                                  <>
                                    <span>•</span>
                                    <span>Lag: {dependency.lag}d</span>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                          {depTask.workflowType && (
                            <div className="text-xs text-muted-foreground mt-1">
                              {getWorkflowDisplayName(depTask.workflowType)}
                            </div>
                          )}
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
              <div className="text-center py-8 text-muted-foreground">
                <ArrowLeft className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No upstream dependencies</p>
                <p className="text-xs mt-1">This task doesn't depend on any other tasks</p>
              </div>
            )}

            {/* Separator */}
            {upstreamTasks.length > 0 && downstreamTasks.length > 0 && <Separator />}

            {/* Downstream Dependencies (tasks that depend on this task) */}
            {downstreamTasks.length > 0 ? (
              <div>
                <div className="flex items-center gap-2 mb-3">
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
                                {dependency.lag && dependency.lag !== 0 && (
                                  <>
                                    <span>•</span>
                                    <span>Lag: {dependency.lag}d</span>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                          {depTask.workflowType && (
                            <div className="text-xs text-muted-foreground mt-1">
                              {getWorkflowDisplayName(depTask.workflowType)}
                            </div>
                          )}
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
            ) : upstreamTasks.length === 0 ? null : ( // Don't show "no downstream" if we already showed "no upstream"
              <div className="text-center py-8 text-muted-foreground">
                <ArrowRight className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No downstream dependencies</p>
                <p className="text-xs mt-1">No other tasks depend on this task</p>
              </div>
            )}

            {/* Summary */}
            {upstreamTasks.length === 0 && downstreamTasks.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <Link2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p className="text-sm font-medium">No Dependencies</p>
                <p className="text-xs mt-1">This task has no upstream or downstream dependencies</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}