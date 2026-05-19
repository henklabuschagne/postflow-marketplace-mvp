import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Alert, AlertDescription } from '../ui/alert';
import { Info, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';

interface CreateVersionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
  latestVersionNumber: number;
  onVersionCreated: (version: NewVersion) => void;
}

export interface NewVersion {
  id: string;
  versionNumber: number;
  versionName: string;
  description: string;
  status: 'draft' | 'review' | 'approved' | 'rejected';
  createdBy: string;
  createdAt: string;
  workflow: string;
}

export function CreateVersionDialog({
  isOpen,
  onClose,
  projectId,
  projectName,
  latestVersionNumber,
  onVersionCreated,
}: CreateVersionDialogProps) {
  const { user } = useAuth();
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    versionNumber: latestVersionNumber + 1,
    versionName: '',
    description: '',
    status: 'draft' as const,
    workflow: 'editing',
  });

  // Remove debug log
  const workflows = [
    { value: 'editing', label: 'Editing', color: '#3B82F6' },
    { value: 'color-grading', label: 'Color Grading', color: '#8B5CF6' },
    { value: 'vfx', label: 'VFX', color: '#10B981' },
    { value: 'sound-design', label: 'Sound Design', color: '#F59E0B' },
    { value: 'music-scoring', label: 'Music Scoring', color: '#EC4899' },
    { value: 'subtitles', label: 'Subtitles', color: '#06B6D4' },
    { value: 'adr', label: 'ADR', color: '#EF4444' },
    { value: 'foley', label: 'Foley', color: '#84CC16' },
    { value: 'qc', label: 'QC', color: '#6366F1' },
    { value: 'delivery', label: 'Delivery', color: '#14B8A6' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.versionName.trim()) {
      toast.error('Version name is required');
      return;
    }

    setIsCreating(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));

      const newVersion: NewVersion = {
        id: `version-${Date.now()}`,
        versionNumber: formData.versionNumber,
        versionName: formData.versionName,
        description: formData.description,
        status: formData.status,
        createdBy: user?.name || 'Unknown',
        createdAt: new Date().toISOString(),
        workflow: formData.workflow,
      };

      toast.success('Version created successfully', {
        description: `Version ${formData.versionNumber}: ${formData.versionName}`,
      });

      onVersionCreated(newVersion);
    } catch (error) {
      console.error('Failed to create version:', error);
      toast.error('Failed to create version');
    } finally {
      setIsCreating(false);
    }
  };

  const handleClose = () => {
    if (!isCreating) {
      setFormData({
        versionNumber: latestVersionNumber + 1,
        versionName: '',
        description: '',
        status: 'draft',
        workflow: 'editing',
      });
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create New Version</DialogTitle>
          <DialogDescription>
            Create a new version for {projectName}. After creating the version, you'll be able to link files from Google Drive.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-6 py-4">
            {/* Version Number */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="versionNumber" className="text-right">
                Version Number
              </Label>
              <div className="col-span-3">
                <Input
                  id="versionNumber"
                  type="number"
                  min="1"
                  value={formData.versionNumber}
                  onChange={(e) => setFormData({ ...formData, versionNumber: parseInt(e.target.value) })}
                  disabled={isCreating}
                />
              </div>
            </div>

            {/* Version Name */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="versionName" className="text-right">
                Version Name *
              </Label>
              <div className="col-span-3">
                <Input
                  id="versionName"
                  placeholder="e.g., Final Cut v5, Color Grade Pass 2"
                  value={formData.versionName}
                  onChange={(e) => setFormData({ ...formData, versionName: e.target.value })}
                  disabled={isCreating}
                  required
                />
              </div>
            </div>

            {/* Workflow */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="workflow" className="text-right">
                Workflow
              </Label>
              <div className="col-span-3">
                <Select
                  value={formData.workflow}
                  onValueChange={(value) => setFormData({ ...formData, workflow: value })}
                  disabled={isCreating}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {workflows.map((workflow) => (
                      <SelectItem key={workflow.value} value={workflow.value}>
                        <div className="flex items-center gap-2">
                          <div
                            className="w-3 h-3 rounded-full"
                            style={{ backgroundColor: workflow.color }}
                          />
                          {workflow.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Status */}
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="status" className="text-right">
                Status
              </Label>
              <div className="col-span-3">
                <Select
                  value={formData.status}
                  onValueChange={(value: any) => setFormData({ ...formData, status: value })}
                  disabled={isCreating}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="review">In Review</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Description */}
            <div className="grid grid-cols-4 items-start gap-4">
              <Label htmlFor="description" className="text-right pt-2">
                Description
              </Label>
              <div className="col-span-3">
                <Textarea
                  id="description"
                  placeholder="Describe the changes in this version..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  disabled={isCreating}
                  rows={4}
                />
              </div>
            </div>

            {/* Info Alert */}
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                After creating this version, you'll be prompted to link files from Google Drive. 
                Team members will be notified about the new version based on the selected workflow.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isCreating}>
              {isCreating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Version
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}