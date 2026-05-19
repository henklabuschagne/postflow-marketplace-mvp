/**
 * WorkflowAdvanceDialog — offers to advance a workflow pipeline status
 * when a related schedule task is marked as completed.
 *
 * Bi-directional schedule → workflow bridge integration.
 */

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { ArrowRight, CheckCircle2, GitBranch, X } from 'lucide-react';
import type { WorkflowAdvanceSuggestion } from '../../lib/workflowBridge';

interface WorkflowAdvanceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suggestion: WorkflowAdvanceSuggestion;
  taskTitle: string;
  onConfirm: () => void;
  onDismiss: () => void;
}

const STATUS_COLORS: Record<string, string> = {
  'not-started': 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  'in-progress': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  'review': 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  'approved': 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  'blocked': 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
};

const STATUS_LABELS: Record<string, string> = {
  'not-started': 'Not Started',
  'in-progress': 'In Progress',
  'review': 'In Review',
  'approved': 'Approved',
  'blocked': 'Blocked',
};

export function WorkflowAdvanceDialog({
  open,
  onOpenChange,
  suggestion,
  taskTitle,
  onConfirm,
  onDismiss,
}: WorkflowAdvanceDialogProps) {
  const [isAdvancing, setIsAdvancing] = useState(false);

  const handleConfirm = async () => {
    setIsAdvancing(true);
    // Small delay to show feedback
    await new Promise(r => setTimeout(r, 300));
    onConfirm();
    setIsAdvancing(false);
    onOpenChange(false);
  };

  const handleDismiss = () => {
    onDismiss();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            </div>
            <DialogTitle>Task Completed</DialogTitle>
          </div>
          <DialogDescription>
            <span className="font-medium text-foreground">&ldquo;{taskTitle}&rdquo;</span> has been
            marked as completed. Would you like to advance the associated workflow?
          </DialogDescription>
        </DialogHeader>

        <div className="my-4 p-4 rounded-lg border border-border bg-muted/30">
          <div className="flex items-center gap-2 mb-3">
            <GitBranch className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Workflow Pipeline</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 text-center">
              <p className="text-xs text-muted-foreground mb-1">
                {suggestion.workflowName}
              </p>
              <Badge
                className={`${STATUS_COLORS[suggestion.currentStatus] || ''} border-0`}
              >
                {STATUS_LABELS[suggestion.currentStatus] || suggestion.currentStatus}
              </Badge>
            </div>

            <ArrowRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />

            <div className="flex-1 text-center">
              <p className="text-xs text-muted-foreground mb-1">Advance to</p>
              <Badge
                className={`${STATUS_COLORS[suggestion.suggestedStatus] || ''} border-0 ring-2 ring-primary/30`}
              >
                {suggestion.suggestedStatusLabel}
              </Badge>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" size="sm" onClick={handleDismiss}>
            <X className="w-4 h-4 mr-1" />
            Skip
          </Button>
          <Button size="sm" onClick={handleConfirm} disabled={isAdvancing}>
            {isAdvancing ? (
              'Advancing...'
            ) : (
              <>
                <ArrowRight className="w-4 h-4 mr-1" />
                Advance Workflow
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
