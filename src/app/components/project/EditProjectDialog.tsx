import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { ImageUpload } from '../ui/image-upload';
import { Loader2, Save } from 'lucide-react';
import { toast } from "sonner@2.0.3";
import { useAppStore } from '../../hooks/useAppStore';
import type { Project } from '../../types/project.types';

interface EditProjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
}

export function EditProjectDialog({ isOpen, onClose, project }: EditProjectDialogProps) {
  const { actions } = useAppStore('projects');
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: project.name,
    description: project.description || '',
    thumbnail: project.thumbnail,
    deliverableTerminology: project.deliverableTerminology,
    deliverableTerminologyPlural: project.deliverableTerminologyPlural,
    clientName: project.metadata?.clientName || '',
    productionCompany: project.metadata?.productionCompany || '',
    season: project.metadata?.season || '',
  });

  // Reset form when project changes
  useEffect(() => {
    setFormData({
      name: project.name,
      description: project.description || '',
      thumbnail: project.thumbnail,
      deliverableTerminology: project.deliverableTerminology,
      deliverableTerminologyPlural: project.deliverableTerminologyPlural,
      clientName: project.metadata?.clientName || '',
      productionCompany: project.metadata?.productionCompany || '',
      season: project.metadata?.season || '',
    });
  }, [project]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setSaving(true);
    const result = await actions.updateProject(project.id, {
      name: formData.name.trim(),
      description: formData.description.trim() || undefined,
      thumbnail: formData.thumbnail,
      deliverableTerminology: formData.deliverableTerminology,
      deliverableTerminologyPlural: formData.deliverableTerminologyPlural,
      metadata: {
        ...project.metadata,
        clientName: formData.clientName.trim() || undefined,
        productionCompany: formData.productionCompany.trim() || undefined,
        season: formData.season.trim() || undefined,
      },
    });
    setSaving(false);

    if (result.success) {
      toast.success('Project updated successfully');
      actions.addActivity({
        type: 'status-change',
        title: `Project "${result.data.name}" updated`,
        description: 'Project details were edited',
        userId: 'current-user',
        userName: 'You',
        projectId: project.id,
        projectName: result.data.name,
      });
      onClose();
    } else {
      toast.error(result.error.message);
    }
  };

  const hasChanges =
    formData.name !== project.name ||
    formData.description !== (project.description || '') ||
    formData.thumbnail !== project.thumbnail ||
    formData.deliverableTerminology !== project.deliverableTerminology ||
    formData.deliverableTerminologyPlural !== project.deliverableTerminologyPlural ||
    formData.clientName !== (project.metadata?.clientName || '') ||
    formData.productionCompany !== (project.metadata?.productionCompany || '') ||
    formData.season !== (project.metadata?.season || '');

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Project</DialogTitle>
          <DialogDescription>
            Update the details for "{project.name}"
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Thumbnail */}
          <ImageUpload
            value={formData.thumbnail}
            onChange={(url) => setFormData(prev => ({ ...prev, thumbnail: url }))}
            label="Project Thumbnail"
          />

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="edit-project-name">Project Name *</Label>
            <Input
              id="edit-project-name"
              value={formData.name}
              onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="Project name"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="edit-project-desc">Description</Label>
            <Textarea
              id="edit-project-desc"
              value={formData.description}
              onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Brief description..."
              rows={3}
            />
          </div>

          {/* Metadata */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Project Metadata</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="edit-client">Client</Label>
                <Input
                  id="edit-client"
                  value={formData.clientName}
                  onChange={e => setFormData(prev => ({ ...prev, clientName: e.target.value }))}
                  placeholder="e.g., Apex Studios"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-company">Production Company</Label>
                <Input
                  id="edit-company"
                  value={formData.productionCompany}
                  onChange={e => setFormData(prev => ({ ...prev, productionCompany: e.target.value }))}
                  placeholder="e.g., PostFlow Productions"
                />
              </div>
            </div>
            {project.type === 'tv' && (
              <div className="space-y-2">
                <Label htmlFor="edit-season">Season</Label>
                <Input
                  id="edit-season"
                  value={formData.season}
                  onChange={e => setFormData(prev => ({ ...prev, season: e.target.value }))}
                  placeholder="e.g., Season 1"
                />
              </div>
            )}
          </div>

          {/* Terminology */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Deliverable Terminology</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="edit-term-singular">Singular</Label>
                <Input
                  id="edit-term-singular"
                  value={formData.deliverableTerminology}
                  onChange={e => setFormData(prev => ({ ...prev, deliverableTerminology: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-term-plural">Plural</Label>
                <Input
                  id="edit-term-plural"
                  value={formData.deliverableTerminologyPlural}
                  onChange={e => setFormData(prev => ({ ...prev, deliverableTerminologyPlural: e.target.value }))}
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!formData.name.trim() || saving || !hasChanges}>
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}