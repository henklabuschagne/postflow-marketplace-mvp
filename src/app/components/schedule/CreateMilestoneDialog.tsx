import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Calendar } from '../ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { ScheduleMilestone } from '../../types/schedule.types';
import { WorkflowType } from '../../types/workflow.types';
import { getWorkflowDisplayName } from '../../lib/permissions';
import { useAuth } from '../../contexts/AuthContext';
import { Trash } from 'lucide-react';

interface CreateMilestoneDialogProps {
  projectId: string;
  milestone?: ScheduleMilestone | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (milestone: ScheduleMilestone) => void;
  onDelete?: (milestoneId: string) => void;
}

export function CreateMilestoneDialog({ projectId, milestone, open, onOpenChange, onSave, onDelete }: CreateMilestoneDialogProps) {
  const { user } = useAuth();
  const [name, setName] = useState(milestone?.name || '');
  const [description, setDescription] = useState(milestone?.description || '');
  const [date, setDate] = useState<Date | undefined>(milestone ? new Date(milestone.date) : undefined);
  const [workflowType, setWorkflowType] = useState<WorkflowType | undefined>(milestone?.workflowType);
  const [completed, setCompleted] = useState(milestone?.completed || false);

  const workflows: WorkflowType[] = ['editing', 'color', 'vfx', 'subtitles', 'adr', 'foley', 'sound-design', 'music', 'qc', 'delivery'];

  const handleSave = () => {
    if (!name || !date) {
      return;
    }

    const newMilestone: ScheduleMilestone = {
      id: milestone?.id || `milestone-${Date.now()}`,
      projectId,
      name,
      description,
      date: date.toISOString().split('T')[0],
      completed,
      completedAt: completed ? new Date().toISOString() : milestone?.completedAt,
      taskIds: milestone?.taskIds || [],
      workflowType,
      createdBy: milestone?.createdBy || user?.id || '',
      createdAt: milestone?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSave(newMilestone);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{milestone ? 'Edit Milestone' : 'Create New Milestone'}</DialogTitle>
          <DialogDescription>
            {milestone ? 'Update milestone details' : 'Add a new milestone to track key project deliverables'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Milestone Name */}
          <div>
            <Label htmlFor="name">Milestone Name *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter milestone name"
            />
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter milestone description"
              rows={3}
            />
          </div>

          {/* Date */}
          <div>
            <Label>Date *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, 'MMM d, yyyy') : 'Pick a date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar mode="single" selected={date} onSelect={setDate} />
              </PopoverContent>
            </Popover>
          </div>

          {/* Workflow */}
          <div>
            <Label htmlFor="workflow">Related Workflow</Label>
            <Select value={workflowType} onValueChange={(v) => setWorkflowType(v as WorkflowType)}>
              <SelectTrigger>
                <SelectValue placeholder="Select workflow (optional)" />
              </SelectTrigger>
              <SelectContent>
                {workflows.map((workflow) => (
                  <SelectItem key={workflow} value={workflow}>
                    {getWorkflowDisplayName(workflow)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Completed Status */}
          {milestone && (
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="completed"
                checked={completed}
                onChange={(e) => setCompleted(e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="completed" className="cursor-pointer">Mark as completed</Label>
            </div>
          )}
        </div>

        <DialogFooter>
          {milestone && onDelete && (
            <Button variant="destructive" onClick={() => { onDelete(milestone.id); onOpenChange(false); }} className="mr-auto">
              <Trash className="w-4 h-4 mr-2" />
              Delete Milestone
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!name || !date}>
            {milestone ? 'Save Changes' : 'Create Milestone'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}