import { useState, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { 
  Upload, 
  X, 
  File, 
  CheckCircle, 
  AlertCircle,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import type { AssetTag, AssetUpload, AssetSource } from '../../types/asset.types';
import { getCategoryFromFilename, formatFileSize } from '../../types/asset.types';
import { toast } from 'sonner';

interface AssetUploadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  folderId: string | null;
  deliverableId: string;
  availableTags: AssetTag[];
}

export function AssetUploadDialog({ 
  isOpen, 
  onClose, 
  folderId, 
  deliverableId, 
  availableTags 
}: AssetUploadDialogProps) {
  const [uploads, setUploads] = useState<AssetUpload[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadSource, setUploadSource] = useState<'internal' | 'external'>('internal');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = Array.from(e.dataTransfer.files);
    handleFiles(files);
  }, [folderId, selectedTags]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files);
      handleFiles(files);
    }
  }, [folderId, selectedTags]);

  const handleFiles = (files: File[]) => {
    const newUploads: AssetUpload[] = files.map((file) => ({
      id: `upload-${Date.now()}-${Math.random()}`,
      file,
      progress: 0,
      status: 'pending',
      folderId,
      tags: [...selectedTags],
    }));

    setUploads(prev => [...prev, ...newUploads]);

    // Simulate upload progress
    newUploads.forEach((upload) => {
      simulateUpload(upload.id);
    });
  };

  const simulateUpload = (uploadId: string) => {
    setUploads(prev => prev.map(u => 
      u.id === uploadId ? { ...u, status: 'uploading' as const } : u
    ));

    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15;
      
      if (progress >= 100) {
        clearInterval(interval);
        setUploads(prev => prev.map(u => 
          u.id === uploadId 
            ? { ...u, progress: 100, status: 'complete' as const } 
            : u
        ));
      } else {
        setUploads(prev => prev.map(u => 
          u.id === uploadId ? { ...u, progress: Math.min(progress, 99) } : u
        ));
      }
    }, 200);
  };

  const removeUpload = (uploadId: string) => {
    setUploads(prev => prev.filter(u => u.id !== uploadId));
  };

  const toggleTag = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId) ? prev.filter(t => t !== tagId) : [...prev, tagId]
    );
  };

  const handleFinish = () => {
    const completedCount = uploads.filter(u => u.status === 'complete').length;
    toast.success(`${completedCount} asset${completedCount !== 1 ? 's' : ''} uploaded successfully`);
    setUploads([]);
    setSelectedTags([]);
    onClose();
  };

  const allComplete = uploads.length > 0 && uploads.every(u => u.status === 'complete');
  const hasUploads = uploads.length > 0;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Upload Assets
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 flex-1 overflow-y-auto">
          {/* Upload Source */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Upload To</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setUploadSource('internal')}
                className={cn(
                  "p-4 border-2 rounded-lg transition-all",
                  uploadSource === 'internal'
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                )}
              >
                <HardDrive className="w-6 h-6 mx-auto mb-2" />
                <p className="font-medium text-sm">Internal Storage</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Premium features: transcoding, CDN, preview
                </p>
              </button>

              <button
                onClick={() => setUploadSource('external')}
                className={cn(
                  "p-4 border-2 rounded-lg transition-all",
                  uploadSource === 'external'
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50"
                )}
              >
                <Cloud className="w-6 h-6 mx-auto mb-2" />
                <p className="font-medium text-sm">External Storage</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Link from Frame.io, Google Drive, Dropbox
                </p>
              </button>
            </div>
          </div>

          {/* Tag Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Tags (Optional)</label>
            <div className="flex flex-wrap gap-2">
              {availableTags.map((tag) => (
                <Badge
                  key={tag.id}
                  variant={selectedTags.includes(tag.id) ? "default" : "outline"}
                  className="cursor-pointer"
                  style={{
                    backgroundColor: selectedTags.includes(tag.id) ? tag.color : 'transparent',
                    borderColor: tag.color,
                    color: selectedTags.includes(tag.id) ? 'white' : tag.color,
                  }}
                  onClick={() => toggleTag(tag.id)}
                >
                  {tag.name}
                </Badge>
              ))}
            </div>
          </div>

          {/* Drop Zone */}
          {uploadSource === 'internal' && (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                "border-2 border-dashed rounded-lg p-12 text-center transition-colors",
                isDragging 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:border-primary/50"
              )}
            >
              <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-lg font-medium mb-2">
                Drop files here or click to browse
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                Supports all video, audio, image, and document formats
              </p>
              <input
                type="file"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                id="file-input"
              />
              <Button asChild variant="outline">
                <label htmlFor="file-input" className="cursor-pointer">
                  Choose Files
                </label>
              </Button>
            </div>
          )}

          {/* External Storage Link */}
          {uploadSource === 'external' && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Connect your external storage to link assets
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" className="justify-start" onClick={() => toast('Connecting to Frame.io...')}>
                  <img 
                    src="https://logo.clearbit.com/frame.io" 
                    alt="Frame.io" 
                    className="w-4 h-4 mr-2"
                  />
                  Frame.io
                </Button>
                <Button variant="outline" className="justify-start" onClick={() => toast('Connecting to Google Drive...')}>
                  <img 
                    src="https://logo.clearbit.com/google.com" 
                    alt="Google Drive" 
                    className="w-4 h-4 mr-2"
                  />
                  Google Drive
                </Button>
                <Button variant="outline" className="justify-start" onClick={() => toast('Connecting to Dropbox...')}>
                  <img 
                    src="https://logo.clearbit.com/dropbox.com" 
                    alt="Dropbox" 
                    className="w-4 h-4 mr-2"
                  />
                  Dropbox
                </Button>
                <Button variant="outline" className="justify-start" onClick={() => toast('Connecting to Box...')}>
                  <img 
                    src="https://logo.clearbit.com/box.com" 
                    alt="Box" 
                    className="w-4 h-4 mr-2"
                  />
                  Box
                </Button>
              </div>
            </div>
          )}

          {/* Upload List */}
          {hasUploads && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">
                  Uploading {uploads.length} file{uploads.length !== 1 ? 's' : ''}
                </h3>
                {allComplete && (
                  <Badge variant="default" className="bg-green-500">
                    <CheckCircle className="w-3 h-3 mr-1" />
                    All Complete
                  </Badge>
                )}
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {uploads.map((upload) => (
                  <div
                    key={upload.id}
                    className="p-3 border border-border rounded-lg"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-1">
                        {upload.status === 'complete' ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : upload.status === 'error' ? (
                          <AlertCircle className="w-5 h-5 text-destructive" />
                        ) : (
                          <File className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {upload.file.name}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-xs">
                                {getCategoryFromFilename(upload.file.name)}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {formatFileSize(upload.file.size)}
                              </span>
                            </div>
                            {upload.tags.length > 0 && (
                              <div className="flex gap-1 mt-2">
                                {upload.tags.map(tagId => {
                                  const tag = availableTags.find(t => t.id === tagId);
                                  return tag ? (
                                    <Badge
                                      key={tagId}
                                      className="text-xs"
                                      style={{ backgroundColor: tag.color }}
                                    >
                                      {tag.name}
                                    </Badge>
                                  ) : null;
                                })}
                              </div>
                            )}
                          </div>

                          {upload.status !== 'complete' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeUpload(upload.id)}
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          )}
                        </div>

                        {upload.status === 'uploading' && (
                          <div className="mt-2 space-y-1">
                            <Progress value={upload.progress} className="h-1" />
                            <p className="text-xs text-muted-foreground">
                              {Math.round(upload.progress)}%
                            </p>
                          </div>
                        )}

                        {upload.status === 'error' && (
                          <p className="text-xs text-destructive mt-1">
                            {upload.error || 'Upload failed'}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          {allComplete && (
            <Button onClick={handleFinish}>
              Done
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}