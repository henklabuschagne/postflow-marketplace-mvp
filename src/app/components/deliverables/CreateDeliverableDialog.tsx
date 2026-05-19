import { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { ImageUpload } from '../ui/image-upload';
import { Badge } from '../ui/badge';
import { Project, Deliverable } from '../../types/project.types';
import { useAppStore } from '../../hooks/useAppStore';

interface CreateDeliverableDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: DeliverableFormData) => void;
  project: Project;
}

export interface DeliverableFormData {
  name: string;
  description: string;
  thumbnail?: string;
  episodeNumber?: string;
  seasonNumber?: string;
  duration?: number;
  fps?: number;
  resolution?: string;
  aspectRatio?: string;
  deliveryDate?: string;
}

/** Pad a number to 2 digits: 1 → "01", 12 → "12" */
function pad2(n: number): string {
  return n.toString().padStart(2, '0');
}

/** Generate the standard episode name: S01E03 */
function formatEpisodeName(season: string, episode: string): string {
  const s = parseInt(season, 10);
  const e = parseInt(episode, 10);
  if (isNaN(s) || isNaN(e)) return '';
  return `S${pad2(s)}E${pad2(e)}`;
}

export function CreateDeliverableDialog({
  isOpen,
  onClose,
  onSubmit,
  project,
}: CreateDeliverableDialogProps) {
  const { reads } = useAppStore('deliverables');

  // Get existing deliverables to infer season/episode numbers
  const existingDeliverables = useMemo(() => {
    return reads.getDeliverablesByProject(project.id);
  }, [project.id, reads]);

  // Compute next season + episode from existing deliverables
  const { nextSeason, nextEpisode } = useMemo(() => {
    if (project.type !== 'tv' || existingDeliverables.length === 0) {
      // Default: season 1, episode 1 if no existing deliverables
      const defaultSeason = project.metadata?.season
        ? project.metadata.season.replace(/\D/g, '') || '1'
        : '1';
      return { nextSeason: defaultSeason, nextEpisode: '1' };
    }

    // Parse all season/episode numbers from existing deliverables
    let maxSeason = 1;
    let maxEpisodeInMaxSeason = 0;

    existingDeliverables.forEach((d: Deliverable) => {
      const sNum = parseInt(d.metadata?.seasonNumber || '0', 10);
      const eNum = parseInt(d.metadata?.episodeNumber || '0', 10);
      if (sNum > maxSeason) {
        maxSeason = sNum;
        maxEpisodeInMaxSeason = eNum;
      } else if (sNum === maxSeason && eNum > maxEpisodeInMaxSeason) {
        maxEpisodeInMaxSeason = eNum;
      }
    });

    // Also try parsing from deliverable names (e.g., S1E04)
    existingDeliverables.forEach((d: Deliverable) => {
      const match = d.name.match(/S(\d+)E(\d+)/i);
      if (match) {
        const sNum = parseInt(match[1], 10);
        const eNum = parseInt(match[2], 10);
        if (sNum > maxSeason) {
          maxSeason = sNum;
          maxEpisodeInMaxSeason = eNum;
        } else if (sNum === maxSeason && eNum > maxEpisodeInMaxSeason) {
          maxEpisodeInMaxSeason = eNum;
        }
      }
    });

    return {
      nextSeason: maxSeason.toString(),
      nextEpisode: (maxEpisodeInMaxSeason + 1).toString(),
    };
  }, [existingDeliverables, project.type, project.metadata]);

  // Compute next track number for music
  const nextTrackNumber = useMemo(() => {
    if (project.type !== 'music') return '1';
    let maxTrack = 0;
    existingDeliverables.forEach((d: Deliverable) => {
      const tNum = parseInt(d.metadata?.episodeNumber || '0', 10);
      if (tNum > maxTrack) maxTrack = tNum;
      // Also parse from name
      const match = d.name.match(/Track\s+(\d+)/i);
      if (match) {
        const n = parseInt(match[1], 10);
        if (n > maxTrack) maxTrack = n;
      }
    });
    return (maxTrack + 1).toString();
  }, [existingDeliverables, project.type]);

  const [formData, setFormData] = useState<DeliverableFormData>({
    name: '',
    description: '',
    thumbnail: undefined,
    episodeNumber: '',
    seasonNumber: '',
    duration: undefined,
    fps: 24,
    resolution: '4K',
    aspectRatio: '16:9',
    deliveryDate: '',
  });

  const [nameManuallyEdited, setNameManuallyEdited] = useState(false);

  // Auto-populate season/episode when dialog opens
  useEffect(() => {
    if (isOpen) {
      setNameManuallyEdited(false);
      if (project.type === 'tv') {
        const autoName = formatEpisodeName(nextSeason, nextEpisode);
        setFormData(prev => ({
          ...prev,
          seasonNumber: nextSeason,
          episodeNumber: nextEpisode,
          name: autoName ? `${autoName}: ` : '',
        }));
      } else if (project.type === 'music') {
        setFormData(prev => ({
          ...prev,
          episodeNumber: nextTrackNumber,
          name: `Track ${pad2(parseInt(nextTrackNumber, 10))}: `,
        }));
      } else {
        setFormData(prev => ({ ...prev, name: '' }));
      }
    }
  }, [isOpen, nextSeason, nextEpisode, nextTrackNumber, project.type]);

  // Auto-update name when season/episode changes (unless manually edited)
  const handleSeasonChange = (value: string) => {
    const newData = { ...formData, seasonNumber: value };
    if (!nameManuallyEdited && project.type === 'tv') {
      const autoName = formatEpisodeName(value, formData.episodeNumber || '1');
      if (autoName) {
        // Preserve any subtitle after the colon
        const colonIdx = formData.name.indexOf(':');
        const subtitle = colonIdx >= 0 ? formData.name.slice(colonIdx) : ': ';
        newData.name = `${autoName}${subtitle}`;
      }
    }
    setFormData(newData);
  };

  const handleEpisodeChange = (value: string) => {
    const newData = { ...formData, episodeNumber: value };
    if (!nameManuallyEdited && project.type === 'tv') {
      const autoName = formatEpisodeName(formData.seasonNumber || '1', value);
      if (autoName) {
        const colonIdx = formData.name.indexOf(':');
        const subtitle = colonIdx >= 0 ? formData.name.slice(colonIdx) : ': ';
        newData.name = `${autoName}${subtitle}`;
      }
    } else if (!nameManuallyEdited && project.type === 'music') {
      const n = parseInt(value, 10);
      if (!isNaN(n)) {
        const colonIdx = formData.name.indexOf(':');
        const subtitle = colonIdx >= 0 ? formData.name.slice(colonIdx) : ': ';
        newData.name = `Track ${pad2(n)}${subtitle}`;
      }
    }
    setFormData(newData);
  };

  const handleNameChange = (value: string) => {
    setNameManuallyEdited(true);
    setFormData({ ...formData, name: value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
    handleClose();
  };

  const handleClose = () => {
    setFormData({
      name: '',
      description: '',
      thumbnail: undefined,
      episodeNumber: '',
      seasonNumber: '',
      duration: undefined,
      fps: 24,
      resolution: '4K',
      aspectRatio: '16:9',
      deliveryDate: '',
    });
    setNameManuallyEdited(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New {project.deliverableTerminology}</DialogTitle>
          <DialogDescription>
            Add a new {project.deliverableTerminology.toLowerCase()} to {project.name}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Episode/Track Metadata (for TV and Music) — moved ABOVE name for autocomplete flow */}
          {(project.type === 'tv' || project.type === 'music') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">
                  {project.type === 'tv' ? 'Episode Information' : 'Track Information'}
                </h3>
                {project.type === 'tv' && existingDeliverables.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    Auto-filled from {existingDeliverables.length} existing {project.deliverableTerminologyPlural.toLowerCase()}
                  </Badge>
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                {project.type === 'tv' && (
                  <>
                    <div>
                      <Label htmlFor="seasonNumber">Season Number</Label>
                      <Input
                        id="seasonNumber"
                        type="number"
                        min="1"
                        value={formData.seasonNumber}
                        onChange={(e) => handleSeasonChange(e.target.value)}
                        placeholder="e.g., 1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="episodeNumber">Episode Number</Label>
                      <Input
                        id="episodeNumber"
                        type="number"
                        min="1"
                        value={formData.episodeNumber}
                        onChange={(e) => handleEpisodeChange(e.target.value)}
                        placeholder="e.g., 1"
                      />
                    </div>
                  </>
                )}
                {project.type === 'music' && (
                  <div>
                    <Label htmlFor="episodeNumber">Track Number</Label>
                    <Input
                      id="episodeNumber"
                      type="number"
                      min="1"
                      value={formData.episodeNumber}
                      onChange={(e) => handleEpisodeChange(e.target.value)}
                      placeholder="e.g., 1"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="font-medium">Basic Information</h3>
            
            <div>
              <Label htmlFor="name">
                {project.deliverableTerminology} Name *
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder={`e.g., ${project.type === 'tv' ? 'S01E01: Pilot' : project.type === 'movie' ? 'Theatrical Cut' : 'Track 01: Opening'}`}
                required
              />
              {(project.type === 'tv' || project.type === 'music') && !nameManuallyEdited && (
                <p className="text-xs text-muted-foreground mt-1">
                  Auto-generated from {project.type === 'tv' ? 'season/episode' : 'track'} number. Edit freely to customize.
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of this deliverable..."
                rows={3}
              />
            </div>

            {/* Thumbnail */}
            <ImageUpload
              value={formData.thumbnail}
              onChange={(url) => setFormData({ ...formData, thumbnail: url })}
              label={`${project.deliverableTerminology} Thumbnail`}
            />
          </div>

          {/* Technical Specifications */}
          <div className="space-y-4">
            <h3 className="font-medium">Technical Specifications</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="duration">Duration (minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  value={formData.duration || ''}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value ? Number(e.target.value) : undefined })}
                  placeholder="e.g., 60"
                  min="0"
                  step="0.1"
                />
              </div>

              <div>
                <Label htmlFor="fps">Frame Rate (FPS)</Label>
                <Input
                  id="fps"
                  type="number"
                  value={formData.fps || ''}
                  onChange={(e) => setFormData({ ...formData, fps: e.target.value ? Number(e.target.value) : undefined })}
                  placeholder="e.g., 24"
                  min="0"
                  step="0.01"
                />
              </div>

              <div>
                <Label htmlFor="resolution">Resolution</Label>
                <Input
                  id="resolution"
                  value={formData.resolution}
                  onChange={(e) => setFormData({ ...formData, resolution: e.target.value })}
                  placeholder="e.g., 4K, 1080p"
                />
              </div>

              <div>
                <Label htmlFor="aspectRatio">Aspect Ratio</Label>
                <Input
                  id="aspectRatio"
                  value={formData.aspectRatio}
                  onChange={(e) => setFormData({ ...formData, aspectRatio: e.target.value })}
                  placeholder="e.g., 16:9, 2.39:1"
                />
              </div>
            </div>
          </div>

          {/* Delivery Information */}
          <div className="space-y-4">
            <h3 className="font-medium">Delivery</h3>
            
            <div>
              <Label htmlFor="deliveryDate">Target Delivery Date</Label>
              <Input
                id="deliveryDate"
                type="date"
                value={formData.deliveryDate}
                onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!formData.name.trim()}>
              Create {project.deliverableTerminology}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
