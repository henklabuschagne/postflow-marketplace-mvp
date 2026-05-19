import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Textarea } from '../ui/textarea';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { 
  ListChecks, 
  Calendar, 
  User, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Save,
  ExternalLink
} from 'lucide-react';
import { ActionItem, ActionItemStatus, ActionItemPriority } from '../../types/schedule.types';
import { format } from 'date-fns';
import { cn } from '../../lib/utils';
import { appStore } from '../../lib/appStore';
import { getWorkflowDisplayName } from '../../lib/permissions';

interface ActionItemDetailsDialogProps {
  actionItem: ActionItem | null;
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  onUpdate?: (updatedItem: Partial<ActionItem>) => void;
}

export function ActionItemDetailsDialog({
  actionItem,
  isOpen,
  onClose,
  projectId,
  onUpdate
}: ActionItemDetailsDialogProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const [editedDescription, setEditedDescription] = useState('');
  const [editedStatus, setEditedStatus] = useState<ActionItemStatus>('pending');
  const [editedPriority, setEditedPriority] = useState<ActionItemPriority>('medium');
  const [editedDueDate, setEditedDueDate] = useState('');

  useEffect(() => {
    if (actionItem) {
      setEditedTitle(actionItem.title);
      setEditedDescription(actionItem.description || '');
      setEditedStatus(actionItem.status);
      setEditedPriority(actionItem.priority);
      setEditedDueDate(actionItem.dueDate || '');
    }
  }, [actionItem]);

  if (!actionItem) return null;

  const handleSave = () => {
    const updates: Partial<ActionItem> = {
      title: editedTitle,
      description: editedDescription,
      status: editedStatus,
      priority: editedPriority,
      dueDate: editedDueDate,
    };

    if (editedStatus === 'completed' && actionItem.status !== 'completed') {
      updates.completedAt = new Date().toISOString();
    }

    onUpdate?.(updates);
    setIsEditing(false);
  };

  const handleStatusChange = (newStatus: ActionItemStatus) => {
    const updates: Partial<ActionItem> = {
      status: newStatus,
    };

    if (newStatus === 'completed' && actionItem.status !== 'completed') {
      updates.completedAt = new Date().toISOString();
    }

    onUpdate?.(updates);
  };

  const getStatusColor = (status: ActionItemStatus) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700 border-green-200';
      case 'in-progress': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'blocked': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getPriorityColor = (priority: ActionItemPriority) => {
    switch (priority) {
      case 'critical': return 'bg-red-600 text-white';
      case 'high': return 'bg-orange-500 text-white';
      case 'medium': return 'bg-yellow-500 text-white';
      case 'low': return 'bg-blue-500 text-white';
      default: return 'bg-gray-400 text-white';
    }
  };

  const getSourceLabel = (source: string) => {
    switch (source) {
      case 'review': return { label: 'Review', color: 'bg-purple-100 text-purple-700' };
      case 'approval': return { label: 'Approval', color: 'bg-blue-100 text-blue-700' };
      case 'comment': return { label: 'Comment', color: 'bg-indigo-100 text-indigo-700' };
      case 'qc': return { label: 'QC', color: 'bg-red-100 text-red-700' };
      default: return { label: 'Manual', color: 'bg-gray-100 text-gray-600' };
    }
  };

  const sourceInfo = getSourceLabel(actionItem.source);

  // Get user names from appStore
  const users = appStore.users || [];
  const currentUser = users.find(u => u.id === appStore.currentUserId);
  const creator = users.find(u => u.id === actionItem.createdBy);
  const assignedUsers = users.filter(u => (actionItem.assignedTo || []).includes(u.id));

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-orange-500/10 shrink-0">
              <ListChecks className="w-5 h-5 text-orange-600" />
            </div>
            <div className="flex-1 min-w-0 pr-6">
              {isEditing ? (
                <Input
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  className="text-lg font-semibold mb-2"
                />
              ) : (
                <DialogTitle className="text-lg">{actionItem.title}</DialogTitle>
              )}
              <div className="flex items-center gap-2 flex-wrap mt-2">
                <Badge variant="outline" className={sourceInfo.color}>
                  {sourceInfo.label}
                </Badge>
                {actionItem.workflowType && (
                  <Badge variant="outline">
                    {getWorkflowDisplayName(actionItem.workflowType)}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Status and Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium mb-2 block">Status</Label>
              {isEditing ? (
                <select
                  value={editedStatus}
                  onChange={(e) => setEditedStatus(e.target.value as ActionItemStatus)}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background"
                >
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="blocked">Blocked</option>
                  <option value="completed">Completed</option>
                </select>
              ) : (
                <Badge className={cn('text-sm', getStatusColor(actionItem.status))}>
                  {actionItem.status === 'in-progress' ? 'In Progress' : actionItem.status.charAt(0).toUpperCase() + actionItem.status.slice(1)}
                </Badge>
              )}
            </div>
            <div>
              <Label className="text-sm font-medium mb-2 block">Priority</Label>
              {isEditing ? (
                <select
                  value={editedPriority}
                  onChange={(e) => setEditedPriority(e.target.value as ActionItemPriority)}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              ) : (
                <Badge className={cn('text-sm', getPriorityColor(actionItem.priority))}>
                  {actionItem.priority.charAt(0).toUpperCase() + actionItem.priority.slice(1)}
                </Badge>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Description</Label>
            {isEditing ? (
              <Textarea
                value={editedDescription}
                onChange={(e) => setEditedDescription(e.target.value)}
                placeholder="Add a description..."
                rows={4}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                {actionItem.description || 'No description provided'}
              </p>
            )}
          </div>

          {/* Due Date */}
          {(actionItem.dueDate || isEditing) && (
            <div>
              <Label className="text-sm font-medium mb-2 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Due Date
              </Label>
              {isEditing ? (
                <Input
                  type="date"
                  value={editedDueDate}
                  onChange={(e) => setEditedDueDate(e.target.value)}
                />
              ) : actionItem.dueDate ? (
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">
                    {format(new Date(actionItem.dueDate), 'MMMM d, yyyy')}
                  </span>
                  {new Date(actionItem.dueDate) < new Date() && actionItem.status !== 'completed' && (
                    <Badge variant="destructive" className="text-xs">Overdue</Badge>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Assigned Users */}
          <div>
            <Label className="text-sm font-medium mb-2 flex items-center gap-2">
              <User className="w-4 h-4" />
              Assigned To
            </Label>
            <div className="flex flex-wrap gap-2">
              {assignedUsers.map(user => (
                <Badge key={user.id} variant="secondary">
                  {user.name}
                </Badge>
              ))}
            </div>
          </div>

          {/* Creator */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Created By</Label>
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm">{creator?.name || 'Unknown'}</span>
              <span className="text-xs text-muted-foreground">
                on {format(new Date(actionItem.createdAt), 'MMM d, yyyy')}
              </span>
            </div>
          </div>

          {/* Completion Info */}
          {actionItem.completedAt && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="text-sm font-medium text-green-900">
                  Completed on {format(new Date(actionItem.completedAt), 'MMMM d, yyyy')}
                </span>
              </div>
            </div>
          )}

          {/* Linked Items */}
          {(actionItem.taskId || actionItem.approvalId || actionItem.commentId) && (
            <div className="p-3 bg-muted/50 rounded-lg">
              <Label className="text-sm font-medium mb-2 block">Linked Items</Label>
              <div className="space-y-2">
                {actionItem.taskId && (
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    <span>Task: {actionItem.taskId}</span>
                    <Button variant="ghost" size="sm" className="h-6 px-2 ml-auto">
                      <ExternalLink className="w-3 h-3" />
                    </Button>
                  </div>
                )}
                {actionItem.approvalId && (
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-purple-600" />
                    <span>Approval: {actionItem.approvalId}</span>
                    <Button variant="ghost" size="sm" className="h-6 px-2 ml-auto">
                      <ExternalLink className="w-3 h-3" />
                    </Button>
                  </div>
                )}
                {actionItem.commentId && (
                  <div className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                    <span>Comment: {actionItem.commentId}</span>
                    <Button variant="ghost" size="sm" className="h-6 px-2 ml-auto">
                      <ExternalLink className="w-3 h-3" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-6 pt-4 border-t">
          {isEditing ? (
            <>
              <Button onClick={handleSave} className="flex-1">
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </Button>
              <Button variant="outline" onClick={() => setIsEditing(false)} className="flex-1">
                Cancel
              </Button>
            </>
          ) : (
            <>
              {actionItem.status !== 'completed' && (
                <>
                  {actionItem.status === 'pending' && (
                    <Button
                      onClick={() => handleStatusChange('in-progress')}
                      className="flex-1"
                    >
                      <Clock className="w-4 h-4 mr-2" />
                      Start
                    </Button>
                  )}
                  {actionItem.status === 'in-progress' && (
                    <Button
                      onClick={() => handleStatusChange('completed')}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Complete
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() => setIsEditing(true)}
                    className="flex-1"
                  >
                    Edit Details
                  </Button>
                </>
              )}
              {actionItem.status === 'completed' && (
                <Button
                  variant="outline"
                  onClick={() => handleStatusChange('in-progress')}
                  className="flex-1"
                >
                  Reopen
                </Button>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}