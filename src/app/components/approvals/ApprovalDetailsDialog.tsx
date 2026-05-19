import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { CheckCircle2, XCircle, AlertCircle, Clock, User, Calendar, MessageSquare } from 'lucide-react';
import { Approval } from '../../types/approval.types';
import { cn } from '../../lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';

interface ApprovalDetailsDialogProps {
  approval: Approval | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** V2 callbacks pass (approvalId, reviewerId, reviewerName) — consumers should prefer reviewerId */
  onApprove?: (approvalId: string, reviewerId?: string, reviewerName?: string) => void;
  onReject?: (approvalId: string, reviewerId?: string, reviewerName?: string) => void;
  onRequestChanges?: (approvalId: string, reviewerId?: string, reviewerName?: string) => void;
  /** If true, hides the action buttons regardless of pending state (e.g. viewer role) */
  readOnly?: boolean;
}

export function ApprovalDetailsDialog({
  approval,
  open,
  onOpenChange,
  onApprove,
  onReject,
  onRequestChanges,
  readOnly = false,
}: ApprovalDetailsDialogProps) {
  const { user } = useAuth();
  const { permissions } = usePermissions();
  const userName = user?.name || '';
  const userId = user?.id || '';

  if (!approval) return null;

  // Safety check for approvers array
  const approvers = approval.approvers || [];
  
  // V2: match by userId first, fall back to userName for legacy data
  const currentUserReview = approvers.find(r => r.userId === userId) || approvers.find(r => r.userName === userName);
  const canReview = currentUserReview && currentUserReview.status === 'pending';
  const hasReviewed = currentUserReview && currentUserReview.status !== 'pending';
  const hasAnyPending = approvers.some(r => r.status === 'pending');

  // RBAC: only users with approval permission (Admin/Producer/Client) OR
  // the specific reviewer assigned can act. If readOnly is explicitly set, honour it.
  const canAct = !readOnly && (permissions.canApproveContent || !!canReview);

  const approvedCount = approvers.filter(r => r.status === 'approved').length;
  const rejectedCount = approvers.filter(r => r.status === 'rejected').length;
  const changesRequestedCount = approvers.filter(r => r.status === 'changes_requested').length;
  const pendingCount = approvers.filter(r => r.status === 'pending').length;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-500';
      case 'rejected': return 'bg-red-500';
      case 'changes_requested': return 'bg-yellow-500';
      case 'pending': return 'bg-gray-400';
      default: return 'bg-gray-400';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case 'rejected': return <XCircle className="w-4 h-4 text-red-600" />;
      case 'changes_requested': return <AlertCircle className="w-4 h-4 text-yellow-600" />;
      case 'pending': return <Clock className="w-4 h-4 text-gray-400" />;
      default: return null;
    }
  };

  // Determine the effective reviewer for the store action.
  // V2: resolve both userId and userName for the callback.
  const effectiveReviewer = canReview
    ? currentUserReview
    : approvers.find(r => r.status === 'pending');
  const effectiveReviewerId = effectiveReviewer?.userId || userId;
  const effectiveReviewerName = effectiveReviewer?.userName || userName;

  const handleApprove = () => {
    if (onApprove) {
      onApprove(approval.id, effectiveReviewerId, effectiveReviewerName);
      onOpenChange(false);
    }
  };

  const handleReject = () => {
    if (onReject) {
      onReject(approval.id, effectiveReviewerId, effectiveReviewerName);
      onOpenChange(false);
    }
  };

  const handleRequestChanges = () => {
    if (onRequestChanges) {
      onRequestChanges(approval.id, effectiveReviewerId, effectiveReviewerName);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <DialogTitle className="text-xl">{approval.title}</DialogTitle>
              <DialogDescription className="mt-1">
                {approval.description || 'Review and provide feedback for this submission'}
              </DialogDescription>
            </div>
            <Badge variant={approval.status === 'approved' ? 'default' : approval.status === 'rejected' ? 'destructive' : 'secondary'} className="capitalize">
              {(approval.status || 'pending').replace('_', ' ')}
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Main Info */}
          <div className="space-y-4">
            {approval.fileVersion && (
              <div>
                <h3 className="text-sm font-semibold mb-1">Version</h3>
                <p className="text-base font-medium">{approval.fileVersion}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-semibold mb-1">Type</h3>
                <Badge variant="outline" className="capitalize">{(approval.type || 'internal').replace('_', ' ')}</Badge>
              </div>
              <div>
                <h3 className="text-sm font-semibold mb-1">Required Approvals</h3>
                <Badge variant="secondary">
                  {approval.currentApprovals}/{approval.requiredApprovals}
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="text-sm font-semibold mb-1 flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  Requested By
                </h3>
                <p className="text-sm text-muted-foreground">{approval.requestedBy}</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Requested Date
                </h3>
                <p className="text-sm text-muted-foreground">
                  {new Date(approval.requestedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              </div>
            </div>

            {approval.dueDate && (
              <div>
                <h3 className="text-sm font-semibold mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Due Date
                </h3>
                <p className="text-sm text-muted-foreground">
                  {new Date(approval.dueDate).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </p>
              </div>
            )}

            {approval.notes && (
              <div>
                <h3 className="text-sm font-semibold mb-1">Notes</h3>
                <p className="text-sm text-muted-foreground">{approval.notes}</p>
              </div>
            )}
          </div>

          {/* Approvers Status */}
          <div>
            <h3 className="text-sm font-semibold mb-3">Approvers ({approvedCount}/{approvers.length})</h3>
            
            {/* Summary */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              <div className="text-center p-2 rounded-lg bg-green-50 border border-green-200">
                <div className="text-lg font-semibold text-green-600">{approvedCount}</div>
                <div className="text-xs text-green-600">Approved</div>
              </div>
              <div className="text-center p-2 rounded-lg bg-yellow-50 border border-yellow-200">
                <div className="text-lg font-semibold text-yellow-600">{changesRequestedCount}</div>
                <div className="text-xs text-yellow-600">Changes</div>
              </div>
              <div className="text-center p-2 rounded-lg bg-red-50 border border-red-200">
                <div className="text-lg font-semibold text-red-600">{rejectedCount}</div>
                <div className="text-xs text-red-600">Rejected</div>
              </div>
              <div className="text-center p-2 rounded-lg bg-gray-50 border border-gray-200">
                <div className="text-lg font-semibold text-gray-600">{pendingCount}</div>
                <div className="text-xs text-gray-600">Pending</div>
              </div>
            </div>

            {/* Approver List */}
            <div className="space-y-2">
              {approvers.map(approver => {
                const isCurrentUser = approver.userId === userId || approver.userName === userName;
                return (
                  <div
                    key={approver.userId}
                    className={cn(
                      "flex items-center justify-between p-3 rounded-lg border",
                      isCurrentUser ? "bg-primary/5 border-primary/20" : "bg-muted/30"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <div className={cn("size-2 rounded-full", getStatusColor(approver.status))} />
                      <span className="text-sm font-medium">{approver.userName}</span>
                      {approver.required && (
                        <Badge variant="outline" className="text-xs">Required</Badge>
                      )}
                      {isCurrentUser && (
                        <Badge variant="outline" className="text-xs">You</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(approver.status)}
                      <span className="text-xs text-muted-foreground capitalize">
                        {(approver.status || 'pending').replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Your Review Status */}
          {hasReviewed && currentUserReview && (
            <div className={cn(
              "p-4 rounded-lg border",
              currentUserReview.status === 'approved' ? "bg-green-50 border-green-200" :
              currentUserReview.status === 'rejected' ? "bg-red-50 border-red-200" :
              "bg-yellow-50 border-yellow-200"
            )}>
              <div className="flex items-center gap-2 mb-1">
                {getStatusIcon(currentUserReview.status)}
                <span className="text-sm font-semibold">
                  You {currentUserReview.status === 'changes_requested' ? 'requested changes for' : currentUserReview.status} this
                </span>
              </div>
              {currentUserReview.decision?.comment && (
                <p className="text-sm text-muted-foreground mt-2">{currentUserReview.decision.comment}</p>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t">
          <div className="flex items-center gap-2">
            {hasAnyPending && canAct && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReject}
                  className="border-red-500/50 text-red-600 hover:bg-red-50"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Reject
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRequestChanges}
                >
                  <AlertCircle className="w-4 h-4 mr-2" />
                  Request Changes
                </Button>
                <Button
                  size="sm"
                  onClick={handleApprove}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Approve
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}