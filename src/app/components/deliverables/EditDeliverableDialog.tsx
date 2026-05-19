import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { ImageUpload } from '../ui/image-upload';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '../../hooks/useAppStore';
import type { Deliverable, Project } from '../../types/project.types';

interface EditDeliverableDialogProps {
  isOpen: boolean;
  onClose: () => void;
  deliverable: Deliverable;
  project: Project;
}

export function EditDeliverableDialog({
  isOpen,
  onClose,
  deliverable,
  project,
}: EditDeliverableDialogProps) {
  const { actions } = useAppStore('deliverables');
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: deliverable.name,
    description: deliverable.description || '',
    thumbnail: deliverable.thumbnail,
    episodeNumber: deliverable.metadata?.episodeNumber || '',
    seasonNumber: deliverable.metadata?.seasonNumber || '',
    duration: deliverable.metadata?.duration,
    fps: deliverable.metadata?.fps,
    resolution: deliverable.metadata?.resolution || '',
    aspectRatio: deliverable.metadata?.aspectRatio || '',
    deliveryDate: deliverable.metadata?.deliveryDate
      ? deliverable.metadata.deliveryDate.split('T')[0]
      : '',
  });

  // Reset form when deliverable changes
  useEffect(() => {
    setFormData({
      name: deliverable.name,
      description: deliverable.description || '',
      thumbnail: deliverable.thumbnail,
      episodeNumber: deliverable.metadata?.episodeNumber || '',
      seasonNumber: deliverable.metadata?.seasonNumber || '',
      duration: deliverable.metadata?.duration,
      fps: deliverable.metadata?.fps,
      resolution: deliverable.metadata?.resolution || '',
      aspectRatio: deliverable.metadata?.aspectRatio || '',
      deliveryDate: deliverable.metadata?.deliveryDate
        ? deliverable.metadata.deliveryDate.split('T')[0]
        : '',
    });
  }, [deliverable]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setSaving(true);
    const result = await actions.updateDeliverable(deliverable.id, {
      name: formData.name.trim(),
      description: formData.description.trim() || undefined,
      thumbnail: formData.thumbnail,
      metadata: {
        duration: formData.duration,
        fps: formData.fps,
        resolution: formData.resolution || undefined,
        aspectRatio: formData.aspectRatio || undefined,
        deliveryDate: formData.deliveryDate || undefined,
        episodeNumber: formData.episodeNumber || undefined,
        seasonNumber: formData.seasonNumber || undefined,
      },
    });
    setSaving(false);

    if (result.success) {
      toast.success(`${project.deliverableTerminology} updated successfully`);
      actions.addActivity({
        type: 'status-change',
        title: `${project.deliverableTerminology} "${result.data.name}" updated`,
        description: `${project.deliverableTerminology} details were edited`,
        userId: 'current-user',
        userName: 'You',
        projectId: project.id,
        projectName: project.name,
        deliverableId: deliverable.id,
        deliverableName: result.data.name,
      });
      onClose();
    } else {
      toast.error(result.error.message);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit {project.deliverableTerminology}</DialogTitle>
          <DialogDescription>
            Update the details for "{deliverable.name}"
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-medium">Basic Information</h3>

            {/* Thumbnail */}
            <ImageUpload
              value={formData.thumbnail}
              onChange={(url) => setFormData(prev => ({ ...prev, thumbnail: url }))}
              label={`${project.deliverableTerminology} Thumbnail`}
            />

            <div>
              <Label htmlFor="edit-del-name">
                {project.deliverableTerminology} Name *
              </Label>
              <Input
                id="edit-del-name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Name"
                required
              />
            </div>

            <div>
              <Label htmlFor="edit-del-desc">Description</Label>
              <Textarea
                id="edit-del-desc"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Brief description..."
                rows={3}
              />
            </div>
          </div>

          {/* Episode/Track Metadata */}
          {(project.type === 'tv' || project.type === 'music') && (
            <div className="space-y-4">
              <h3 className="font-medium">
                {project.type === 'tv' ? 'Episode Information' : 'Track Information'}
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {project.type === 'tv' && (
                  <>
                    <div>
                      <Label htmlFor="edit-season">Season Number</Label>
                      <Input
                        id="edit-season"
                        value={formData.seasonNumber}
                        onChange={(e) => setFormData(prev => ({ ...prev, seasonNumber: e.target.value }))}
                        placeholder="e.g., 1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="edit-episode">Episode Number</Label>
                      <Input
                        id="edit-episode"
                        value={formData.episodeNumber}
                        onChange={(e) => setFormData(prev => ({ ...prev, episodeNumber: e.target.value }))}
                        placeholder="e.g., 1"
                      />
                    </div>
                  </>
                )}
                {project.type === 'music' && (
                  <div>
                    <Label htmlFor="edit-track">Track Number</Label>
                    <Input
                      id="edit-track"
                      value={formData.episodeNumber}
                      onChange={(e) => setFormData(prev => ({ ...prev, episodeNumber: e.target.value }))}
                      placeholder="e.g., 1"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Technical Specifications */}
          <div className="space-y-4">
            <h3 className="font-medium">Technical Specifications</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-duration">Duration (minutes)</Label>
                <Input
                  id="edit-duration"
                  type="number"
                  value={formData.duration ?? ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, duration: e.target.value ? Number(e.target.value) : undefined }))}
                  placeholder="e.g., 60"
                  min="0"
                  step="0.1"
                />
              </div>
              <div>
                <Label htmlFor="edit-fps">Frame Rate (FPS)</Label>
                <Input
                  id="edit-fps"
                  type="number"
                  value={formData.fps ?? ''}
                  onChange={(e) => setFormData(prev => ({ ...prev, fps: e.target.value ? Number(e.target.value) : undefined }))}
                  placeholder="e.g., 24"
                  min="0"
                  step="0.01"
                />
              </div>
              <div>
                <Label htmlFor="edit-resolution">Resolution</Label>
                <Input
                  id="edit-resolution"
                  value={formData.resolution}
                  onChange={(e) => setFormData(prev => ({ ...prev, resolution: e.target.value }))}
                  placeholder="e.g., 4K, 1080p"
                />
              </div>
              <div>
                <Label htmlFor="edit-aspect">Aspect Ratio</Label>
                <Input
                  id="edit-aspect"
                  value={formData.aspectRatio}
                  onChange={(e) => setFormData(prev => ({ ...prev, aspectRatio: e.target.value }))}
                  placeholder="e.g., 16:9, 2.39:1"
                />
              </div>
            </div>
          </div>

          {/* Delivery */}
          <div className="space-y-4">
            <h3 className="font-medium">Delivery</h3>
            <div>
              <Label htmlFor="edit-delivery-date">Target Delivery Date</Label>
              <Input
                id="edit-delivery-date"
                type="date"
                value={formData.deliveryDate}
                onChange={(e) => setFormData(prev => ({ ...prev, deliveryDate: e.target.value }))}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!formData.name.trim() || saving}>
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}