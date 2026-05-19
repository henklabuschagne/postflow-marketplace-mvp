import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Calendar } from '../ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Badge } from '../ui/badge';
import { CalendarIcon, Send, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ScheduleTask, ScheduleMilestone, ScheduleChangeRequest, TaskPriority } from '../../types/schedule.types';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';

interface ScheduleChangeRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: ScheduleTask;
  milestone?: ScheduleMilestone;
  projectId: string;
  onSubmit: (request: ScheduleChangeRequest) => void;
}

export function ScheduleChangeRequestDialog({ 
  open, 
  onOpenChange, 
  task,
  milestone,
  projectId,
  onSubmit 
}: ScheduleChangeRequestDialogProps) {
  const { user } = useAuth();
  const { showToast } = useToast();
  
  const [requestType, setRequestType] = useState<ScheduleChangeRequest['requestType']>('task_date_change');
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [impact, setImpact] = useState('');

  // Change fields
  const [newStartDate, setNewStartDate] = useState<Date | undefined>(
    task ? new Date(task.startDate) : undefined
  );
  const [newEndDate, setNewEndDate] = useState<Date | undefined>(
    task ? new Date(task.endDate) : undefined
  );
  const [newPriority, setNewPriority] = useState<TaskPriority | undefined>(task?.priority);
  const [newMilestoneDate, setNewMilestoneDate] = useState<Date | undefined>(
    milestone ? new Date(milestone.date) : undefined
  );

  const handleSubmit = () => {
    if (!reason || !user) {
      showToast('Please provide a reason for the change request', 'error');
      return;
    }

    const proposedChanges: ScheduleChangeRequest['proposedChanges'] = [];

    if (task) {
      if (requestType === 'task_date_change') {
        if (newStartDate && newStartDate.toISOString().split('T')[0] !== task.startDate) {
          proposedChanges.push({
            field: 'startDate',
            currentValue: task.startDate,
            proposedValue: newStartDate.toISOString().split('T')[0],
          });
        }
        if (newEndDate && newEndDate.toISOString().split('T')[0] !== task.endDate) {
          proposedChanges.push({
            field: 'endDate',
            currentValue: task.endDate,
            proposedValue: newEndDate.toISOString().split('T')[0],
          });
        }
      } else if (requestType === 'task_priority_change' && newPriority !== task.priority) {
        proposedChanges.push({
          field: 'priority',
          currentValue: task.priority,
          proposedValue: newPriority,
        });
      }
    } else if (milestone && requestType === 'milestone_change') {
      if (newMilestoneDate && newMilestoneDate.toISOString().split('T')[0] !== milestone.date) {
        proposedChanges.push({
          field: 'date',
          currentValue: milestone.date,
          proposedValue: newMilestoneDate.toISOString().split('T')[0],
        });
      }
    }

    if (proposedChanges.length === 0) {
      showToast('No changes detected', 'error');
      return;
    }

    const request: ScheduleChangeRequest = {
      id: `change-request-${Date.now()}`,
      projectId,
      requestedBy: user.id,
      requestType,
      status: 'pending',
      targetType: task ? 'task' : 'milestone',
      targetId: task?.id || milestone?.id || '',
      proposedChanges,
      reason,
      description,
      impact,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSubmit(request);
    showToast('Change request submitted successfully', 'success');
    resetForm();
    onOpenChange(false);
  };

  const resetForm = () => {
    setRequestType('task_date_change');
    setReason('');
    setDescription('');
    setImpact('');
    setNewStartDate(task ? new Date(task.startDate) : undefined);
    setNewEndDate(task ? new Date(task.endDate) : undefined);
    setNewPriority(task?.priority);
    setNewMilestoneDate(milestone ? new Date(milestone.date) : undefined);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="w-5 h-5" />
            Request Schedule Change
          </DialogTitle>
          <DialogDescription>
            Submit a change request that will be reviewed by admins and producers
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Target Info */}
          <div className="p-3 bg-accent/50 rounded-lg border border-border">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-semibold">
                  {task ? 'Task' : 'Milestone'}: {task?.name || milestone?.name}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {task && `Current: ${format(new Date(task.startDate), 'MMM d')} - ${format(new Date(task.endDate), 'MMM d, yyyy')}`}
                  {milestone && `Current Date: ${format(new Date(milestone.date), 'MMM d, yyyy')}`}
                </div>
              </div>
              {task && (
                <Badge variant="outline">{task.priority}</Badge>
              )}
            </div>
          </div>

          {/* Request Type */}
          <div>
            <Label>Change Request Type</Label>
            <Select value={requestType} onValueChange={(v) => setRequestType(v as ScheduleChangeRequest['requestType'])}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {task && (
                  <>
                    <SelectItem value="task_date_change">Change Task Dates</SelectItem>
                    <SelectItem value="task_priority_change">Change Task Priority</SelectItem>
                    <SelectItem value="task_reassign">Request Task Reassignment</SelectItem>
                    <SelectItem value="dependency_change">Modify Dependencies</SelectItem>
                  </>
                )}
                {milestone && (
                  <SelectItem value="milestone_change">Change Milestone Date</SelectItem>
                )}
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Proposed Changes */}
          <div className="space-y-4 p-4 border border-border rounded-lg bg-accent/20">
            <h3 className="font-semibold text-sm">Proposed Changes</h3>

            {task && requestType === 'task_date_change' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>New Start Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {newStartDate ? format(newStartDate, 'MMM d, yyyy') : 'Select date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={newStartDate}
                        onSelect={setNewStartDate}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div>
                  <Label>New End Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {newEndDate ? format(newEndDate, 'MMM d, yyyy') : 'Select date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={newEndDate}
                        onSelect={setNewEndDate}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            )}

            {task && requestType === 'task_priority_change' && (
              <div>
                <Label>New Priority</Label>
                <Select value={newPriority} onValueChange={(v) => setNewPriority(v as TaskPriority)}>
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
            )}

            {milestone && requestType === 'milestone_change' && (
              <div>
                <Label>New Milestone Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {newMilestoneDate ? format(newMilestoneDate, 'MMM d, yyyy') : 'Select date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={newMilestoneDate}
                      onSelect={setNewMilestoneDate}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}

            {(requestType === 'task_reassign' || requestType === 'dependency_change' || requestType === 'other') && (
              <div className="text-sm text-muted-foreground italic">
                Please describe the requested changes in the details section below
              </div>
            )}
          </div>

          {/* Reason */}
          <div>
            <Label>Reason for Change <span className="text-red-500">*</span></Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Team member unavailable, dependency blocking progress"
            />
          </div>

          {/* Description */}
          <div>
            <Label>Detailed Description</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide additional context about why this change is needed..."
              rows={3}
            />
          </div>

          {/* Impact */}
          <div>
            <Label>Impact on Schedule</Label>
            <Textarea
              value={impact}
              onChange={(e) => setImpact(e.target.value)}
              placeholder="How will this change affect other tasks, team members, or milestones?"
              rows={2}
            />
          </div>

          {/* Info Alert */}
          <div className="flex gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-blue-900">Review Process</div>
              <div className="text-blue-700 mt-1">
                Your change request will be sent to all admins and producers on this project. 
                You'll be notified once the request is reviewed and a decision is made.
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!reason}>
            <Send className="w-4 h-4 mr-2" />
            Submit Request
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}