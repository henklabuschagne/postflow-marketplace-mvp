import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Calendar } from '../ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Badge } from '../ui/badge';
import { CalendarIcon, Plus, Trash, CalendarOff } from 'lucide-react';
import { format } from 'date-fns';
import { UserAvailability } from '../../types/schedule.types';

interface UserAvailabilityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  projectId: string;
  availability?: UserAvailability[];
  onSave: (availability: UserAvailability) => void;
  onDelete?: (availabilityId: string) => void;
}

export function UserAvailabilityDialog({ 
  open, 
  onOpenChange, 
  userId, 
  projectId,
  availability = [],
  onSave,
  onDelete 
}: UserAvailabilityDialogProps) {
  const [type, setType] = useState<'offline' | 'partial'>('offline');
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [hoursAvailable, setHoursAvailable] = useState<number>(4);

  const handleSave = () => {
    if (!startDate || !endDate || !reason) {
      return;
    }

    const newAvailability: UserAvailability = {
      id: `availability-${Date.now()}`,
      userId,
      projectId,
      type,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      reason,
      description,
      hoursAvailable: type === 'partial' ? hoursAvailable : undefined,
      recurring: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSave(newAvailability);
    resetForm();
  };

  const resetForm = () => {
    setType('offline');
    setStartDate(undefined);
    setEndDate(undefined);
    setReason('');
    setDescription('');
    setHoursAvailable(4);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarOff className="w-5 h-5" />
            Manage Availability
          </DialogTitle>
          <DialogDescription>
            Set your offline days and partial availability to help the team manage dependencies
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Current Availability */}
          {availability.length > 0 && (
            <div>
              <Label className="mb-2 block">Current Availability Settings</Label>
              <div className="space-y-2">
                {availability.map(avail => (
                  <div key={avail.id} className="flex items-center justify-between p-3 border border-border rounded-lg bg-accent/30">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={avail.type === 'offline' ? 'destructive' : 'secondary'}>
                          {avail.type === 'offline' ? 'Offline' : `Partial (${avail.hoursAvailable}h/day)`}
                        </Badge>
                        <span className="font-medium">{avail.reason}</span>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {format(new Date(avail.startDate), 'MMM d, yyyy')} - {format(new Date(avail.endDate), 'MMM d, yyyy')}
                      </div>
                      {avail.description && (
                        <div className="text-xs text-muted-foreground mt-1">{avail.description}</div>
                      )}
                    </div>
                    {onDelete && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(avail.id)}
                      >
                        <Trash className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Add New Availability */}
          <div className="space-y-4 pt-4 border-t border-border">
            <h3 className="font-semibold">Add New Availability Setting</h3>

            {/* Type Selection */}
            <div>
              <Label>Availability Type</Label>
              <div className="flex gap-2 mt-2">
                <Button
                  type="button"
                  variant={type === 'offline' ? 'default' : 'outline'}
                  onClick={() => setType('offline')}
                  className="flex-1"
                >
                  Completely Offline
                </Button>
                <Button
                  type="button"
                  variant={type === 'partial' ? 'default' : 'outline'}
                  onClick={() => setType('partial')}
                  className="flex-1"
                >
                  Partial Availability
                </Button>
              </div>
            </div>

            {/* Hours Available (for partial) */}
            {type === 'partial' && (
              <div>
                <Label>Hours Available Per Day</Label>
                <Input
                  type="number"
                  min={1}
                  max={12}
                  value={hoursAvailable}
                  onChange={(e) => setHoursAvailable(parseInt(e.target.value) || 4)}
                  placeholder="4"
                />
              </div>
            )}

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Start Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {startDate ? format(startDate, 'MMM d, yyyy') : 'Select date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={startDate}
                      onSelect={setStartDate}
                      disabled={(date) => date < new Date()}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div>
                <Label>End Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {endDate ? format(endDate, 'MMM d, yyyy') : 'Select date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={endDate}
                      onSelect={setEndDate}
                      disabled={(date) => date < (startDate || new Date())}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Reason */}
            <div>
              <Label>Reason</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Vacation, Personal Time Off, Working on another project"
              />
            </div>

            {/* Description */}
            <div>
              <Label>Additional Details (Optional)</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Any additional information the team should know..."
                rows={2}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button 
            onClick={handleSave}
            disabled={!startDate || !endDate || !reason}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Availability Setting
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
