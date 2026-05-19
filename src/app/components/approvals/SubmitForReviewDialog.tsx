import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Checkbox } from '../ui/checkbox';
import { ScrollArea } from '../ui/scroll-area';
import { Send, Users, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAppStore } from '../../hooks/useAppStore';
import { toast } from 'sonner@2.0.3';
import type { ApprovalPriority, ApprovalSourceContext } from '../../lib/appStore';

interface SubmitForReviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pre-filled version info */
  versionName: string;
  versionNumber: number;
  /** Context */
  projectId: string;
  projectName: string;
  deliverableId: string;
  deliverableName: string;
  /** Pre-fill a workflow (optional) */
  workflow?: string;
  workflowColor?: string;
  /** Source context for tracking */
  source?: ApprovalSourceContext;
  /** Callback after successful submission */
  onSubmitted?: () => void;
}

const PRIORITY_OPTIONS: { value: ApprovalPriority; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: 'text-gray-500' },
  { value: 'medium', label: 'Medium', color: 'text-blue-500' },
  { value: 'high', label: 'High', color: 'text-orange-500' },
  { value: 'urgent', label: 'Urgent', color: 'text-red-500' },
];

export function SubmitForReviewDialog({
  open,
  onOpenChange,
  versionName,
  versionNumber,
  projectId,
  projectName,
  deliverableId,
  deliverableName,
  workflow = 'Review',
  workflowColor = '#6366f1',
  source,
  onSubmitted,
}: SubmitForReviewDialogProps) {
  const { user } = useAuth();
  const { teamMembers, actions } = useAppStore('team');

  const [selectedReviewers, setSelectedReviewers] = useState<string[]>([]);
  const [priority, setPriority] = useState<ApprovalPriority>('medium');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Get project team members as potential reviewers (exclude current user)
  const availableReviewers = useMemo(() => {
    const projectTeam = teamMembers.filter(m =>
      m.projectId === projectId && m.name !== user?.name
    );
    // If no project-scoped team, use all team members
    if (projectTeam.length === 0) {
      return teamMembers.filter(m => m.name !== user?.name);
    }
    return projectTeam;
  }, [teamMembers, projectId, user?.name]);

  const toggleReviewer = (name: string) => {
    setSelectedReviewers(prev =>
      prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]
    );
  };

  const handleSubmit = async () => {
    if (selectedReviewers.length === 0) {
      toast.error('Please select at least one reviewer');
      return;
    }

    setSubmitting(true);
    try {
      const result = await actions.submitForReview({
        projectId,
        projectName,
        deliverableId,
        deliverableName,
        versionName,
        versionNumber,
        workflow,
        workflowColor,
        submittedBy: user?.name || 'You',
        submittedAvatar: user?.avatar || '',
        reviewerNames: selectedReviewers,
        priority,
        notes: notes.trim() || undefined,
        source: source || { type: 'workspace' },
      });

      if (result.success) {
        toast.success('Submitted for review', {
          description: `${versionName} sent to ${selectedReviewers.length} reviewer${selectedReviewers.length > 1 ? 's' : ''}`,
        });
        // Reset form
        setSelectedReviewers([]);
        setPriority('medium');
        setNotes('');
        onOpenChange(false);
        onSubmitted?.();
      } else {
        toast.error(result.error.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="w-5 h-5" />
            Submit for Review
          </DialogTitle>
          <DialogDescription>
            Send <span className="font-medium text-foreground">{versionName}</span> for{' '}
            <span className="font-medium text-foreground">{deliverableName}</span> to reviewers for approval.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Version & Workflow Info */}
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="text-xs">v{versionNumber}</Badge>
            <Badge
              variant="outline"
              className="text-xs"
              style={{ borderColor: workflowColor, color: workflowColor, backgroundColor: `${workflowColor}10` }}
            >
              {workflow}
            </Badge>
            <span className="text-sm text-muted-foreground">in {projectName}</span>
          </div>

          {/* Priority */}
          <div className="space-y-1.5">
            <Label>Priority</Label>
            <Select value={priority} onValueChange={(v) => setPriority(v as ApprovalPriority)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_OPTIONS.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>
                    <span className={opt.color}>{opt.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Reviewer Selection */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Reviewers ({selectedReviewers.length} selected)
            </Label>
            {availableReviewers.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 border rounded-md bg-muted/30">
                <AlertCircle className="w-4 h-4" />
                No team members available. Add team members to this project first.
              </div>
            ) : (
              <ScrollArea className="h-[180px] border rounded-md p-2">
                <div className="space-y-1">
                  {availableReviewers.map(member => (
                    <label
                      key={member.id || member.name}
                      className={`flex items-center gap-3 p-2 rounded-md cursor-pointer transition-colors
                        ${selectedReviewers.includes(member.name) ? 'bg-primary/10 ring-1 ring-primary/20' : 'hover:bg-accent/50'}`}
                    >
                      <Checkbox
                        checked={selectedReviewers.includes(member.name)}
                        onCheckedChange={() => toggleReviewer(member.name)}
                      />
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        {member.avatar ? (
                          <img src={member.avatar} alt="" className="w-6 h-6 rounded-full" />
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs">
                            {member.name.charAt(0)}
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm truncate">{member.name}</p>
                          {member.role && (
                            <p className="text-xs text-muted-foreground truncate">{member.role}</p>
                          )}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label>Notes (optional)</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any specific feedback you're looking for..."
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || selectedReviewers.length === 0}
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Send className="w-4 h-4 mr-2" />
            )}
            Submit for Review
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
