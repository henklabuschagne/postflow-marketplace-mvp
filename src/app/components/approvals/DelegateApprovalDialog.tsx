import React, { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { ScrollArea } from '../ui/scroll-area';
import { ArrowRightLeft, Loader2, Users, AlertCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useAppStore } from '../../hooks/useAppStore';
import { toast } from 'sonner@2.0.3';
import type { StoreApproval } from '../../lib/appStore';

interface DelegateApprovalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  approval: StoreApproval;
  /** The reviewer who is delegating (defaults to current user) */
  fromReviewerName?: string;
}

export function DelegateApprovalDialog({
  open,
  onOpenChange,
  approval,
  fromReviewerName,
}: DelegateApprovalDialogProps) {
  const { user } = useAuth();
  const { teamMembers, actions } = useAppStore('team');

  const delegator = fromReviewerName || user?.name || '';
  const [selectedDelegate, setSelectedDelegate] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Exclude: current reviewers on this approval + the delegator
  const existingReviewerNames = useMemo(
    () => new Set(approval.reviewers.map(r => r.name)),
    [approval.reviewers]
  );

  const availableDelegates = useMemo(() => {
    return teamMembers.filter(m =>
      m.name !== delegator && !existingReviewerNames.has(m.name)
    );
  }, [teamMembers, delegator, existingReviewerNames]);

  const handleDelegate = async () => {
    if (!selectedDelegate) {
      toast.error('Please select someone to delegate to');
      return;
    }

    setSubmitting(true);
    try {
      const result = await actions.delegateApproval(
        approval.id,
        delegator,
        selectedDelegate,
        notes.trim() || undefined
      );

      if (result.success) {
        toast.success('Approval delegated', {
          description: `Review of ${approval.version} delegated to ${selectedDelegate}`,
        });
        setSelectedDelegate(null);
        setNotes('');
        onOpenChange(false);
      } else {
        toast.error(result.error.message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="w-5 h-5" />
            Delegate Review
          </DialogTitle>
          <DialogDescription>
            Transfer your review responsibility for{' '}
            <span className="font-medium text-foreground">{approval.version}</span> to another team member.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* From */}
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">From:</span>
            <span className="font-medium">{delegator}</span>
          </div>

          {/* To — select a delegate */}
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Delegate to
            </Label>
            {availableDelegates.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 border rounded-md bg-muted/30">
                <AlertCircle className="w-4 h-4" />
                No available team members to delegate to.
              </div>
            ) : (
              <ScrollArea className="h-[200px] border rounded-md p-2">
                <div className="space-y-1">
                  {availableDelegates.map(member => (
                    <button
                      key={member.id || member.name}
                      type="button"
                      className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-colors
                        ${selectedDelegate === member.name
                          ? 'bg-primary/10 ring-1 ring-primary/30'
                          : 'hover:bg-accent/50'
                        }`}
                      onClick={() => setSelectedDelegate(member.name)}
                    >
                      {member.avatar ? (
                        <img src={member.avatar} alt="" className="w-7 h-7 rounded-full" />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs">
                          {member.name.charAt(0)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm truncate">{member.name}</p>
                        {member.role && (
                          <p className="text-xs text-muted-foreground truncate">{member.role}</p>
                        )}
                      </div>
                      {selectedDelegate === member.name && (
                        <div className="w-2 h-2 rounded-full bg-primary" />
                      )}
                    </button>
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
              placeholder="Why are you delegating this review?"
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handleDelegate}
            disabled={submitting || !selectedDelegate}
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <ArrowRightLeft className="w-4 h-4 mr-2" />
            )}
            Delegate
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
