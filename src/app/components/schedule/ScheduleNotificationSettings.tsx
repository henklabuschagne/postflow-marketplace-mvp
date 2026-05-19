import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Separator } from '../ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';
import { Bell, CheckCircle2, Calendar, AlertTriangle, Flag, Edit, Trash } from 'lucide-react';
import { ScheduleNotificationPreferences } from '../../types/schedule.types';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';

interface ScheduleNotificationSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ScheduleNotificationSettings({ open, onOpenChange }: ScheduleNotificationSettingsProps) {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<ScheduleNotificationPreferences>({
    userId: user?.id || '',
    taskAssigned: true,
    taskDeadlineChanged: true,
    taskStatusChanged: false,
    taskCompleted: true,
    taskBlocked: true,
    dependencyResolved: true,
    milestoneApproaching: true,
    milestoneCompleted: true,
    scheduleUpdated: false,
    deadlineReminderDays: [7, 3, 1],
    dailyDigest: false,
    digestTime: '09:00',
  });

  const handleToggle = (key: keyof ScheduleNotificationPreferences) => {
    setPreferences({
      ...preferences,
      [key]: !preferences[key],
    });
  };

  const handleSave = () => {
    toast.success('Schedule notification preferences saved');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5" />
            Schedule Notification Settings
          </DialogTitle>
          <DialogDescription>
            Customize when and how you receive schedule-related notifications
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div>
            <h3 className="text-sm font-semibold mb-4">Task Notifications</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
                    Task Assigned
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Notify me when I'm assigned to a new task
                  </p>
                </div>
                <Switch
                  checked={preferences.taskAssigned}
                  onCheckedChange={() => handleToggle('taskAssigned')}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    Deadline Changed
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Notify me when task deadlines are modified
                  </p>
                </div>
                <Switch
                  checked={preferences.taskDeadlineChanged}
                  onCheckedChange={() => handleToggle('taskDeadlineChanged')}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Edit className="w-4 h-4 text-muted-foreground" />
                    Status Changed
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Notify me when task status changes
                  </p>
                </div>
                <Switch
                  checked={preferences.taskStatusChanged}
                  onCheckedChange={() => handleToggle('taskStatusChanged')}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                    Task Completed
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Notify me when tasks I'm involved with are completed
                  </p>
                </div>
                <Switch
                  checked={preferences.taskCompleted}
                  onCheckedChange={() => handleToggle('taskCompleted')}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    Task Blocked
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Notify me when tasks are blocked by dependencies
                  </p>
                </div>
                <Switch
                  checked={preferences.taskBlocked}
                  onCheckedChange={() => handleToggle('taskBlocked')}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    Dependency Resolved
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Notify me when blocking dependencies are resolved
                  </p>
                </div>
                <Switch
                  checked={preferences.dependencyResolved}
                  onCheckedChange={() => handleToggle('dependencyResolved')}
                />
              </div>
            </div>
          </div>

          <Separator />

          <div>
            <h3 className="text-sm font-semibold mb-4">Milestone Notifications</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Flag className="w-4 h-4 text-orange-600" />
                    Milestone Approaching
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Notify me when milestones are approaching
                  </p>
                </div>
                <Switch
                  checked={preferences.milestoneApproaching}
                  onCheckedChange={() => handleToggle('milestoneApproaching')}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Flag className="w-4 h-4 text-green-600 fill-current" />
                    Milestone Completed
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Notify me when milestones are completed
                  </p>
                </div>
                <Switch
                  checked={preferences.milestoneCompleted}
                  onCheckedChange={() => handleToggle('milestoneCompleted')}
                />
              </div>
            </div>
          </div>

          <Separator />

          <div>
            <h3 className="text-sm font-semibold mb-4">Schedule Updates</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Schedule Updated</Label>
                  <p className="text-sm text-muted-foreground">
                    Notify me when the project schedule is modified
                  </p>
                </div>
                <Switch
                  checked={preferences.scheduleUpdated}
                  onCheckedChange={() => handleToggle('scheduleUpdated')}
                />
              </div>
            </div>
          </div>

          <Separator />

          <div>
            <h3 className="text-sm font-semibold mb-4">Deadline Reminders</h3>
            <div className="space-y-3">
              <Label>Remind me before deadlines</Label>
              <div className="flex flex-wrap gap-2">
                {[7, 5, 3, 2, 1].map((days) => {
                  const isSelected = preferences.deadlineReminderDays.includes(days);
                  return (
                    <Badge
                      key={days}
                      variant={isSelected ? 'default' : 'outline'}
                      className="cursor-pointer"
                      onClick={() => {
                        const newDays = isSelected
                          ? preferences.deadlineReminderDays.filter((d) => d !== days)
                          : [...preferences.deadlineReminderDays, days].sort((a, b) => b - a);
                        setPreferences({ ...preferences, deadlineReminderDays: newDays });
                      }}
                    >
                      {days} {days === 1 ? 'day' : 'days'}
                    </Badge>
                  );
                })}
              </div>
            </div>
          </div>

          <Separator />

          <div>
            <h3 className="text-sm font-semibold mb-4">Daily Digest</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Enable Daily Digest</Label>
                  <p className="text-sm text-muted-foreground">
                    Receive a daily summary of schedule updates
                  </p>
                </div>
                <Switch
                  checked={preferences.dailyDigest}
                  onCheckedChange={() => handleToggle('dailyDigest')}
                />
              </div>

              {preferences.dailyDigest && (
                <div>
                  <Label>Delivery Time</Label>
                  <Select
                    value={preferences.digestTime}
                    onValueChange={(v) => setPreferences({ ...preferences, digestTime: v })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="08:00">8:00 AM</SelectItem>
                      <SelectItem value="09:00">9:00 AM</SelectItem>
                      <SelectItem value="10:00">10:00 AM</SelectItem>
                      <SelectItem value="17:00">5:00 PM</SelectItem>
                      <SelectItem value="18:00">6:00 PM</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Save Preferences</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}