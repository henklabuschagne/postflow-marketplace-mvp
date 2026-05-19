import { Film, Tv, Music, Loader2 } from 'lucide-react';
import { toast } from "sonner@2.0.3";
import { useAppStore } from '../../hooks/useAppStore';
import { useAuth } from '../../contexts/AuthContext';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { ImageUpload } from '../ui/image-upload';
import { publishProductionToMarketplace } from '../../lib/newProductionMarketplaceBridgeService';

interface CreateProjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (projectId: string) => void;
}

export function CreateProjectDialog({ isOpen, onClose, onCreated }: CreateProjectDialogProps) {
  const { actions } = useAppStore('projects');
  const { user } = useAuth();
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'movie' as 'movie' | 'tv' | 'music',
    deliverableTerminology: 'Deliverable',
    deliverableTerminologyPlural: 'Deliverables',
    thumbnail: undefined as string | undefined,
    createStarterDeliverable: true,
    publishToMarketplace: true,
    marketplaceRoleTitle: 'Editor',
    marketplaceCompensationMode: 'hybrid' as 'fixed' | 'deferred' | 'rev-share' | 'hybrid',
    marketplaceCompensationDetail: 'Hybrid cash + participation points to be finalised in Deal Room',
    marketplaceLocation: 'Remote / South Africa',
    marketplaceProductionWindow: 'To be confirmed during production setup',
  });

  const projectTypes = [
    { value: 'movie', label: 'Film / Feature', icon: Film, terminology: 'Deliverable', plural: 'Deliverables' },
    { value: 'tv', label: 'TV / Series', icon: Tv, terminology: 'Episode', plural: 'Episodes' },
    { value: 'music', label: 'Music / Visual Album', icon: Music, terminology: 'Track', plural: 'Tracks' },
  ];

  const getDefaultMarketplaceRole = (type: typeof formData.type) => {
    if (type === 'tv') return 'Assistant Editor';
    if (type === 'music') return 'Music Video Editor';
    return 'Editor';
  };

  const handleTypeChange = (type: string) => {
    const config = projectTypes.find(t => t.value === type);
    setFormData(prev => ({
      ...prev,
      type: type as typeof formData.type,
      deliverableTerminology: config?.terminology || 'Deliverable',
      deliverableTerminologyPlural: config?.plural || 'Deliverables',
      marketplaceRoleTitle: getDefaultMarketplaceRole(type as typeof formData.type),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setIsCreating(true);

    const organizationId = user?.organizationId?.trim();
    if (!organizationId) {
      toast.error('Cannot create production', {
        description: 'The signed-in mock user does not have a tenant/organization ID.',
      });
      setIsCreating(false);
      return;
    }

    const result = await actions.createProject({
      name: formData.name.trim(),
      type: formData.type,
      description: formData.description.trim(),
      organizationId,
      deliverableTerminology: formData.deliverableTerminology,
      deliverableTerminologyPlural: formData.deliverableTerminologyPlural,
      thumbnail: formData.thumbnail,
      metadata: {
        productionCompany: (user as any)?.orgName || user?.name || 'Mock Production Company',
        clientName: (user as any)?.orgName || undefined,
      },
    });

    if (result.success) {
      let starterDeliverableName = '';
      if (formData.createStarterDeliverable) {
        starterDeliverableName = formData.type === 'tv'
          ? 'Pilot Episode'
          : formData.type === 'music'
          ? 'Opening Track'
          : 'Assembly Cut';

        const starterResult = await actions.createDeliverable(result.data.id, {
          name: starterDeliverableName,
          description: `Starter ${formData.deliverableTerminology.toLowerCase()} for ${result.data.name}. Use this to test versions, reviews, approvals, assets, and participation context in mock mode.`,
          workflows: formData.type === 'music'
            ? ['editing', 'color-grading', 'music', 'qc', 'delivery']
            : ['editing', 'color-grading', 'vfx', 'sound-design', 'qc', 'delivery'],
          orderIndex: 1,
          metadata: {
            fps: 24,
            resolution: '4K',
            aspectRatio: '16:9',
            deliveryDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString(),
          },
        });

        if (!starterResult.success) {
          toast.warning('Production created, but starter deliverable was not added', {
            description: starterResult.error.message,
          });
        }
      }

      let marketplaceListingTitle = '';
      if (formData.publishToMarketplace) {
        const listing = publishProductionToMarketplace({
          project: result.data,
          user,
          roleTitle: formData.marketplaceRoleTitle,
          compensationMode: formData.marketplaceCompensationMode,
          compensationDetail: formData.marketplaceCompensationDetail,
          location: formData.marketplaceLocation,
          productionWindow: formData.marketplaceProductionWindow,
        });
        marketplaceListingTitle = listing.title;
      }

      // Create notification via hook action
      await actions.addNotification({
        type: 'system',
        title: 'Production created',
        message: formData.createStarterDeliverable && starterDeliverableName
          ? `"${formData.name}" has been created with a starter ${formData.deliverableTerminology.toLowerCase()}: ${starterDeliverableName}`
          : `"${formData.name}" has been created`,
        isImportant: false,
        projectId: result.data.id,
        projectName: result.data.name,
      });

      toast.success(`Production "${formData.name}" created`, {
        description: [
          formData.createStarterDeliverable && starterDeliverableName
            ? `Starter ${formData.deliverableTerminology.toLowerCase()} added for mock MVP testing.`
            : 'The production workspace is ready.',
          marketplaceListingTitle ? 'Marketplace listing published for talent applications.' : '',
        ].filter(Boolean).join(' '),
      });
      setIsCreating(false);
      resetForm();
      onCreated(result.data.id);
    } else {
      toast.error(result.error.message);
      setIsCreating(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      type: 'movie',
      deliverableTerminology: 'Deliverable',
      deliverableTerminologyPlural: 'Deliverables',
      thumbnail: undefined,
      createStarterDeliverable: true,
      publishToMarketplace: true,
      marketplaceRoleTitle: 'Editor',
      marketplaceCompensationMode: 'hybrid',
      marketplaceCompensationDetail: 'Hybrid cash + participation points to be finalised in Deal Room',
      marketplaceLocation: 'Remote / South Africa',
      marketplaceProductionWindow: 'To be confirmed during production setup',
    });
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Production</DialogTitle>
          <DialogDescription>
            Set up a production workspace that can hold deliverables, team assignments, reviews, and participation context.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Production Type */}
          <div className="space-y-2">
            <Label>Production Type</Label>
            <div className="grid grid-cols-3 gap-2">
              {projectTypes.map(pt => {
                const Icon = pt.icon;
                const isSelected = formData.type === pt.value;
                return (
                  <button
                    key={pt.value}
                    type="button"
                    onClick={() => handleTypeChange(pt.value)}
                    className={`p-3 rounded-lg border-2 text-center transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <Icon className={`w-5 h-5 mx-auto mb-1.5 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                    <div className="text-xs font-medium">{pt.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor="project-name">Production Name</Label>
            <Input
              id="project-name"
              value={formData.name}
              onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
              placeholder="e.g., Dark Waters Season 2"
              autoFocus
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="project-desc">Description</Label>
            <Textarea
              id="project-desc"
              value={formData.description}
              onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Brief description of the project..."
              rows={3}
            />
          </div>

          {/* Thumbnail */}
          <ImageUpload
            value={formData.thumbnail}
            onChange={(url) => setFormData(prev => ({ ...prev, thumbnail: url }))}
            label="Production Thumbnail"
          />

          <div className="rounded-lg border border-border/60 bg-muted/30 p-3 space-y-3">
            <div>
              <p className="text-sm font-semibold">Mock tenant context</p>
              <p className="text-xs text-muted-foreground">
                This production will be created under <span className="font-medium text-foreground">{user?.organizationId || 'unknown tenant'}</span>, so signup-created Admin accounts can access their own productions in mock mode.
              </p>
            </div>
            <label className="flex items-start gap-3 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={formData.createStarterDeliverable}
                onChange={e => setFormData(prev => ({ ...prev, createStarterDeliverable: e.target.checked }))}
                className="mt-1 h-4 w-4 rounded border-border"
              />
              <span>
                <span className="font-medium block">Create starter {formData.deliverableTerminology.toLowerCase()}</span>
                <span className="text-xs text-muted-foreground">
                  Adds one mock {formData.deliverableTerminology.toLowerCase()} so the new production can immediately test versions, reviews, approvals, assets, and participation context.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-3 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={formData.publishToMarketplace}
                onChange={e => setFormData(prev => ({ ...prev, publishToMarketplace: e.target.checked }))}
                className="mt-1 h-4 w-4 rounded border-border"
              />
              <span>
                <span className="font-medium block">Publish marketplace listing</span>
                <span className="text-xs text-muted-foreground">
                  Adds this production to the public Marketplace with an open role. Applications can then flow into the producer review queue and staff back into this production in mock mode.
                </span>
              </span>
            </label>

            {formData.publishToMarketplace && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/60">
                <div className="space-y-2">
                  <Label htmlFor="market-role">First open role</Label>
                  <Input
                    id="market-role"
                    value={formData.marketplaceRoleTitle}
                    onChange={e => setFormData(prev => ({ ...prev, marketplaceRoleTitle: e.target.value }))}
                    placeholder="Editor, Colorist, VFX Artist..."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="market-comp-mode">Compensation model</Label>
                  <select
                    id="market-comp-mode"
                    value={formData.marketplaceCompensationMode}
                    onChange={e => setFormData(prev => ({ ...prev, marketplaceCompensationMode: e.target.value as typeof formData.marketplaceCompensationMode }))}
                    className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="fixed">Cash / fixed fee</option>
                    <option value="deferred">Deferred</option>
                    <option value="rev-share">Participation points</option>
                    <option value="hybrid">Hybrid cash + points</option>
                  </select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="market-comp-detail">Marketplace terms summary</Label>
                  <Input
                    id="market-comp-detail"
                    value={formData.marketplaceCompensationDetail}
                    onChange={e => setFormData(prev => ({ ...prev, marketplaceCompensationDetail: e.target.value }))}
                    placeholder="e.g. R8k + 24 participation points"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="market-location">Location</Label>
                  <Input
                    id="market-location"
                    value={formData.marketplaceLocation}
                    onChange={e => setFormData(prev => ({ ...prev, marketplaceLocation: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="market-window">Production window</Label>
                  <Input
                    id="market-window"
                    value={formData.marketplaceProductionWindow}
                    onChange={e => setFormData(prev => ({ ...prev, marketplaceProductionWindow: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Terminology */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="term-singular">Deliverable Term (singular)</Label>
              <Input
                id="term-singular"
                value={formData.deliverableTerminology}
                onChange={e => setFormData(prev => ({ ...prev, deliverableTerminology: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="term-plural">Deliverable Term (plural)</Label>
              <Input
                id="term-plural"
                value={formData.deliverableTerminologyPlural}
                onChange={e => setFormData(prev => ({ ...prev, deliverableTerminologyPlural: e.target.value }))}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!formData.name.trim() || isCreating}>
              {isCreating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Create Production
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}