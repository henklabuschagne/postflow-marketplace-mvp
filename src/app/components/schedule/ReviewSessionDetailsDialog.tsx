import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Textarea } from '../ui/textarea';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { 
  Video, 
  Calendar, 
  User, 
  Clock, 
  CheckCircle2,
  Users,
  Save,
  Play,
  XCircle
} from 'lucide-react';
import { ReviewSession, ReviewParticipant } from '../../types/schedule.types';
import { format } from 'date-fns';
import { cn } from '../../lib/utils';
import { appStore } from '../../lib/appStore';

interface ReviewSessionDetailsDialogProps {
  session: ReviewSession | null;
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  onUpdate?: (updatedSession: Partial<ReviewSession>) => void;
}

export function ReviewSessionDetailsDialog({
  session,
  isOpen,
  onClose,
  projectId,
  onUpdate
}: ReviewSessionDetailsDialogProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const [editedDescription, setEditedDescription] = useState('');
  const [editedStatus, setEditedStatus] = useState<ReviewSession['status']>('scheduled');
  const [editedDate, setEditedDate] = useState('');
  const [editedTime, setEditedTime] = useState('');
  const [editedDuration, setEditedDuration] = useState('');

  useEffect(() => {
    if (session) {
      setEditedTitle(session.title);
      setEditedDescription(session.description || '');
      setEditedStatus(session.status);
      setEditedDate(session.scheduledDate);
      setEditedTime(session.scheduledTime || '');
      setEditedDuration(session.duration?.toString() || '');
    }
  }, [session]);

  if (!session) return null;

  const handleSave = () => {
    const updates: Partial<ReviewSession> = {
      title: editedTitle,
      description: editedDescription,
      status: editedStatus,
      scheduledDate: editedDate,
      scheduledTime: editedTime,
      duration: editedDuration ? parseInt(editedDuration) : undefined,
    };

    if (editedStatus === 'completed' && session.status !== 'completed') {
      updates.completedAt = new Date().toISOString();
    }

    onUpdate?.(updates);
    setIsEditing(false);
  };

  const handleStatusChange = (newStatus: ReviewSession['status']) => {
    const updates: Partial<ReviewSession> = {
      status: newStatus,
    };

    if (newStatus === 'completed' && session.status !== 'completed') {
      updates.completedAt = new Date().toISOString();
    }

    onUpdate?.(updates);
  };

  const getStatusColor = (status: ReviewSession['status']) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-700 border-green-200';
      case 'in_progress': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'cancelled': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-purple-100 text-purple-700 border-purple-200';
    }
  };

  const getTypeColor = (type: ReviewSession['type']) => {
    switch (type) {
      case 'client': return 'bg-blue-600 text-white';
      case 'stakeholder': return 'bg-purple-600 text-white';
      default: return 'bg-gray-600 text-white';
    }
  };

  const getParticipantStatusIcon = (status: ReviewParticipant['status']) => {
    switch (status) {
      case 'accepted': return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case 'declined': return <XCircle className="w-4 h-4 text-red-600" />;
      case 'tentative': return <Clock className="w-4 h-4 text-yellow-600" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  // Get user names from appStore
  const users = appStore.users || [];
  const organizer = users.find(u => u.id === session.organizer);
  const requiredUsers = users.filter(u => session.requiredParticipants?.includes(u.id));

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-purple-500/10 shrink-0">
              <Video className="w-5 h-5 text-purple-600" />
            </div>
            <div className="flex-1 min-w-0 pr-6">
              {isEditing ? (
                <Input
                  value={editedTitle}
                  onChange={(e) => setEditedTitle(e.target.value)}
                  className="text-lg font-semibold mb-2"
                />
              ) : (
                <DialogTitle className="text-lg">{session.title || session.name}</DialogTitle>
              )}
              <div className="flex items-center gap-2 flex-wrap mt-2">
                <Badge className={getTypeColor(session.type)}>
                  {session.type.charAt(0).toUpperCase() + session.type.slice(1)} Review
                </Badge>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* Status */}
          <div>
            <Label className="text-sm font-medium mb-2 block">Status</Label>
            {isEditing ? (
              <select
                value={editedStatus}
                onChange={(e) => setEditedStatus(e.target.value as ReviewSession['status'])}
                className="w-full px-3 py-2 border border-border rounded-md bg-background"
              >
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            ) : (
              <Badge className={cn('text-sm', getStatusColor(session.status))}>
                {session.status === 'in_progress' ? 'In Progress' : session.status.charAt(0).toUpperCase() + session.status.slice(1)}
              </Badge>
            )}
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
                {session.description || 'No description provided'}
              </p>
            )}
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-3 sm:col-span-1">
              <Label className="text-sm font-medium mb-2 flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Date
              </Label>
              {isEditing ? (
                <Input
                  type="date"
                  value={editedDate}
                  onChange={(e) => setEditedDate(e.target.value)}
                />
              ) : (
                <div className="text-sm">
                  {format(new Date(session.scheduledDate), 'MMMM d, yyyy')}
                </div>
              )}
            </div>
            <div className="col-span-3 sm:col-span-1">
              <Label className="text-sm font-medium mb-2 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Time
              </Label>
              {isEditing ? (
                <Input
                  type="time"
                  value={editedTime}
                  onChange={(e) => setEditedTime(e.target.value)}
                />
              ) : session.scheduledTime ? (
                <div className="text-sm">{session.scheduledTime}</div>
              ) : (
                <div className="text-sm text-muted-foreground">Not set</div>
              )}
            </div>
            <div className="col-span-3 sm:col-span-1">
              <Label className="text-sm font-medium mb-2 block">Duration</Label>
              {isEditing ? (
                <Input
                  type="number"
                  value={editedDuration}
                  onChange={(e) => setEditedDuration(e.target.value)}
                  placeholder="Minutes"
                />
              ) : session.duration ? (
                <div className="text-sm">{session.duration} minutes</div>
              ) : (
                <div className="text-sm text-muted-foreground">Not set</div>
              )}
            </div>
          </div>

          {/* Organizer */}
          <div>
            <Label className="text-sm font-medium mb-2 flex items-center gap-2">
              <User className="w-4 h-4" />
              Organizer
            </Label>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{organizer?.name || 'Unknown'}</Badge>
            </div>
          </div>

          {/* Participants */}
          {session.participants && session.participants.length > 0 && (
            <div>
              <Label className="text-sm font-medium mb-2 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Participants ({session.participants.length})
              </Label>
              <div className="space-y-2">
                {session.participants.map((participant, index) => {
                  const user = users.find(u => u.id === participant.userId);
                  const isRequired = session.requiredParticipants?.includes(participant.userId);
                  
                  return (
                    <div
                      key={participant.userId || index}
                      className="flex items-center justify-between p-2 rounded bg-muted/30"
                    >
                      <div className="flex items-center gap-2">
                        {getParticipantStatusIcon(participant.status)}
                        <span className="text-sm font-medium">
                          {user?.name || participant.userId}
                        </span>
                        {isRequired && (
                          <Badge variant="outline" className="text-xs">Required</Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground capitalize">
                        {(participant.status || 'pending').replace('_', ' ')}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Required Participants (if no participants array) */}
          {(!session.participants || session.participants.length === 0) && requiredUsers.length > 0 && (
            <div>
              <Label className="text-sm font-medium mb-2 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Required Participants
              </Label>
              <div className="flex flex-wrap gap-2">
                {requiredUsers.map(user => (
                  <Badge key={user.id} variant="secondary">
                    {user.name}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Deliverables */}
          {session.deliverables && session.deliverables.length > 0 && (
            <div>
              <Label className="text-sm font-medium mb-2 block">Deliverables</Label>
              <div className="space-y-2">
                {session.deliverables.map((deliverable, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 p-2 rounded bg-muted/30 text-sm"
                  >
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    <span>{deliverable.name}</span>
                    {deliverable.version && (
                      <Badge variant="outline" className="text-xs">v{deliverable.version}</Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recording */}
          {session.recordingUrl && (
            <div>
              <Label className="text-sm font-medium mb-2 block">Recording</Label>
              <Button variant="outline" className="w-full" asChild>
                <a href={session.recordingUrl} target="_blank" rel="noopener noreferrer">
                  <Play className="w-4 h-4 mr-2" />
                  View Recording
                </a>
              </Button>
            </div>
          )}

          {/* Notes */}
          {session.notes && (
            <div>
              <Label className="text-sm font-medium mb-2 block">Notes</Label>
              <div className="p-3 bg-muted/50 rounded-lg text-sm">
                {session.notes}
              </div>
            </div>
          )}

          {/* Completion Info */}
          {session.completedAt && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="text-sm font-medium text-green-900">
                  Completed on {format(new Date(session.completedAt), 'MMMM d, yyyy')}
                </span>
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
              {session.status !== 'completed' && session.status !== 'cancelled' && (
                <>
                  {session.status === 'scheduled' && (
                    <Button
                      onClick={() => handleStatusChange('in_progress')}
                      className="flex-1"
                    >
                      <Play className="w-4 h-4 mr-2" />
                      Start Session
                    </Button>
                  )}
                  {session.status === 'in_progress' && (
                    <Button
                      onClick={() => handleStatusChange('completed')}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Complete Session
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
              {session.status === 'completed' && (
                <Button
                  variant="outline"
                  onClick={() => handleStatusChange('scheduled')}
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