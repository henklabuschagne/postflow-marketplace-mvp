import { Dialog, DialogContent } from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  X,
  Download,
  ExternalLink,
  Calendar,
  User,
  HardDrive,
  Film,
  Image as ImageIcon,
  Music,
  FileText,
  Tag,
  Edit2,
} from 'lucide-react';
import type { Asset, AssetTag } from '../../types/asset.types';
import { formatFileSize, formatDuration } from '../../types/asset.types';
import { toast } from 'sonner';

interface AssetPreviewDialogProps {
  asset: Asset;
  onClose: () => void;
  tags: AssetTag[];
}

export function AssetPreviewDialog({ asset, onClose, tags }: AssetPreviewDialogProps) {
  const assetTags = tags.filter(t => asset.tags.includes(t.id));

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden p-0">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div className="flex-1 min-w-0 mr-4">
              <h2 className="text-xl font-bold truncate">{asset.name}</h2>
              <p className="text-sm text-muted-foreground">{asset.filename}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => toast.success(`Downloading ${asset.name}`)}>
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
              {asset.source !== 'internal' && (
                <Button variant="outline" size="sm" onClick={() => toast(`Opening ${asset.name} in ${asset.source}`)}>
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Open in {asset.source}
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
              {/* Preview */}
              <div className="lg:col-span-2 space-y-4">
                <div className="aspect-video bg-muted rounded-lg overflow-hidden flex items-center justify-center">
                  {asset.thumbnailUrl ? (
                    asset.category === 'video' ? (
                      <video
                        src={asset.thumbnailUrl}
                        controls
                        className="w-full h-full object-contain"
                      />
                    ) : asset.category === 'image' ? (
                      <img
                        src={asset.thumbnailUrl}
                        alt={asset.name}
                        className="w-full h-full object-contain"
                      />
                    ) : asset.category === 'audio' ? (
                      <div className="w-full p-8">
                        <audio src={asset.thumbnailUrl} controls className="w-full" />
                      </div>
                    ) : (
                      <FileText className="w-24 h-24 text-muted-foreground" />
                    )
                  ) : (
                    <div className="text-center">
                      {asset.category === 'video' && <Film className="w-24 h-24 text-muted-foreground mx-auto mb-4" />}
                      {asset.category === 'audio' && <Music className="w-24 h-24 text-muted-foreground mx-auto mb-4" />}
                      {asset.category === 'image' && <ImageIcon className="w-24 h-24 text-muted-foreground mx-auto mb-4" />}
                      {!['video', 'audio', 'image'].includes(asset.category) && <FileText className="w-24 h-24 text-muted-foreground mx-auto mb-4" />}
                      <p className="text-sm text-muted-foreground">Preview not available</p>
                    </div>
                  )}
                </div>

                {/* Description */}
                {asset.description && (
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <h3 className="font-semibold text-sm mb-2">Description</h3>
                    <p className="text-sm text-muted-foreground">{asset.description}</p>
                  </div>
                )}

                {/* Notes */}
                {asset.notes && (
                  <div className="p-4 bg-muted/30 rounded-lg">
                    <h3 className="font-semibold text-sm mb-2">Notes</h3>
                    <p className="text-sm text-muted-foreground">{asset.notes}</p>
                  </div>
                )}
              </div>

              {/* Details Sidebar */}
              <div className="space-y-6">
                {/* File Info */}
                <div>
                  <h3 className="font-semibold mb-3">File Information</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-start gap-2">
                      <HardDrive className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-muted-foreground">Size</p>
                        <p className="font-medium">{formatFileSize(asset.fileSize)}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <FileText className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-muted-foreground">Type</p>
                        <p className="font-medium capitalize">{asset.category}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <Calendar className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-muted-foreground">Uploaded</p>
                        <p className="font-medium">
                          {new Date(asset.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <User className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-muted-foreground">Uploaded by</p>
                        <p className="font-medium">{asset.uploadedBy}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Media Metadata */}
                {(asset.duration || asset.dimensions || asset.frameRate || asset.codec) && (
                  <div>
                    <h3 className="font-semibold mb-3">Media Details</h3>
                    <div className="space-y-3 text-sm">
                      {asset.duration && (
                        <div>
                          <p className="text-muted-foreground">Duration</p>
                          <p className="font-medium">{formatDuration(asset.duration)}</p>
                        </div>
                      )}

                      {asset.dimensions && (
                        <div>
                          <p className="text-muted-foreground">Dimensions</p>
                          <p className="font-medium">
                            {asset.dimensions.width} × {asset.dimensions.height}
                          </p>
                        </div>
                      )}

                      {asset.frameRate && (
                        <div>
                          <p className="text-muted-foreground">Frame Rate</p>
                          <p className="font-medium">{asset.frameRate} fps</p>
                        </div>
                      )}

                      {asset.codec && (
                        <div>
                          <p className="text-muted-foreground">Codec</p>
                          <p className="font-medium">{asset.codec}</p>
                        </div>
                      )}

                      {asset.bitrate && (
                        <div>
                          <p className="text-muted-foreground">Bitrate</p>
                          <p className="font-medium">
                            {(asset.bitrate / 1000000).toFixed(1)} Mbps
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Tags */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold flex items-center gap-2">
                      <Tag className="w-4 h-4" />
                      Tags
                    </h3>
                    <Button variant="ghost" size="sm" onClick={() => toast.info('Edit Tags', { description: 'Use the asset detail view to manage tags.' })}>
                      <Edit2 className="w-3 h-3" />
                    </Button>
                  </div>
                  {assetTags.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {assetTags.map((tag) => (
                        <Badge
                          key={tag.id}
                          style={{ backgroundColor: tag.color }}
                          className="text-white"
                        >
                          {tag.name}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No tags</p>
                  )}
                </div>

                {/* Storage Source */}
                <div>
                  <h3 className="font-semibold mb-3">Storage</h3>
                  <div className="p-3 bg-muted/30 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      {asset.source === 'internal' ? (
                        <>
                          <HardDrive className="w-4 h-4" />
                          <span className="font-medium">Internal Storage</span>
                        </>
                      ) : (
                        <>
                          <ExternalLink className="w-4 h-4" />
                          <span className="font-medium capitalize">{asset.source}</span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {asset.source === 'internal' 
                        ? 'Stored in PostFlow with transcoding & CDN'
                        : 'Linked from external storage'}
                    </p>
                  </div>
                </div>

                {/* Version */}
                <div>
                  <h3 className="font-semibold mb-3">Version</h3>
                  <Badge variant="outline" className="text-sm">
                    v{asset.version}
                  </Badge>
                </div>

                {/* Linked Versions */}
                {asset.linkedVersions && asset.linkedVersions.length > 0 && (
                  <div>
                    <h3 className="font-semibold mb-3">Used In</h3>
                    <div className="space-y-2">
                      {asset.linkedVersions.map((versionId) => (
                        <div key={versionId} className="p-2 bg-muted/30 rounded text-sm">
                          Version {versionId}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}