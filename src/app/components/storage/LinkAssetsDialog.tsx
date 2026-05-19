import { useState, useEffect, useMemo } from 'react';
import {
  Link as LinkIcon,
  Search,
  Filter,
  Tag,
  Check,
  X,
  FileVideo,
  FileAudio,
  FileImage,
  File,
  Cloud,
  Plus,
  Loader2,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { Checkbox } from '../ui/checkbox';
import { ScrollArea } from '../ui/scroll-area';
import { Separator } from '../ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { toast } from 'sonner';
import { 
  getStorageAssets, 
  getStorageTags as getAssetTags, 
  linkAssetsToVersion,
  createStorageTag as createTag,
  getStorageConnectionsList as getStorageConnections,
} from '../../lib/api/assets';
import { isApiSuccess } from '../../lib/api/types';
import { StorageConnectionDialog } from './StorageConnectionDialog';
import type { StorageAsset, AssetTag, StorageProvider } from '../../types/storage.types';

interface LinkAssetsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  versionId: string;
  versionName: string;
  existingAssetIds?: string[];
  onLinked?: (assetIds: string[]) => void;
}

type LinkType = 'primary' | 'reference' | 'proxy' | 'source';

const FILE_TYPE_ICONS = {
  video: FileVideo,
  audio: FileAudio,
  image: FileImage,
  document: File,
  other: File,
};

const PROVIDER_COLORS = {
  'frame.io': 'bg-blue-500',
  'dropbox': 'bg-blue-600',
  'google-drive': 'bg-green-500',
  'local': 'bg-gray-500',
};

export function LinkAssetsDialog({
  isOpen,
  onClose,
  versionId,
  versionName,
  existingAssetIds = [],
  onLinked,
}: LinkAssetsDialogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [linkType, setLinkType] = useState<LinkType>('primary');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [isLinking, setIsLinking] = useState(false);
  const [showNewTag, setShowNewTag] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#3b82f6');
  const [selectedProviders, setSelectedProviders] = useState<StorageProvider[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [showConnectionDialog, setShowConnectionDialog] = useState(false);

  const [allAssets, setAllAssets] = useState<StorageAsset[]>([]);
  const [allTags, setAllTags] = useState<AssetTag[]>([]);
  const [hasConnections, setHasConnections] = useState(false);

  // Load data via API
  useEffect(() => {
    if (!isOpen) return;
    (async () => {
      const [assetsRes, tagsRes, connsRes] = await Promise.all([
        getStorageAssets(),
        getAssetTags(),
        getStorageConnections(),
      ]);
      if (isApiSuccess(assetsRes)) setAllAssets(assetsRes.data);
      if (isApiSuccess(tagsRes)) setAllTags(tagsRes.data);
      if (isApiSuccess(connsRes)) setHasConnections(connsRes.data.some((c: any) => c.isConnected));
    })();
  }, [isOpen]);

  // Filter assets
  const filteredAssets = useMemo(() => {
    let assets = allAssets.filter(a => !existingAssetIds.includes(a.id));

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      assets = assets.filter(a =>
        a.name.toLowerCase().includes(query) ||
        a.tags.some(t => t.toLowerCase().includes(query))
      );
    }

    if (selectedProviders.length > 0) {
      assets = assets.filter(a => selectedProviders.includes(a.provider));
    }

    if (selectedTypes.length > 0) {
      assets = assets.filter(a => selectedTypes.includes(a.type));
    }

    return assets;
  }, [allAssets, existingAssetIds, searchQuery, selectedProviders, selectedTypes]);

  const handleToggleAsset = (assetId: string) => {
    setSelectedAssetIds(prev =>
      prev.includes(assetId)
        ? prev.filter(id => id !== assetId)
        : [...prev, assetId]
    );
  };

  const handleToggleTag = (tagName: string) => {
    setSelectedTags(prev =>
      prev.includes(tagName)
        ? prev.filter(t => t !== tagName)
        : [...prev, tagName]
    );
  };

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;

    const result = await createTag(newTagName, newTagColor);
    if (isApiSuccess(result)) {
      const tag = result.data;
      setSelectedTags([...selectedTags, tag.name]);
      setAllTags(prev => [...prev, tag]);
      setNewTagName('');
      setNewTagColor('#3b82f6');
      setShowNewTag(false);

      toast.success('Tag created', {
        description: `"${tag.name}" is ready to use`,
      });
    }
  };

  const handleLinkAssets = async () => {
    if (selectedAssetIds.length === 0) {
      toast.error('No assets selected');
      return;
    }

    setIsLinking(true);

    try {
      const result = await linkAssetsToVersion(
        {
          versionId,
          assetIds: selectedAssetIds,
          linkType,
          tags: selectedTags.length > 0 ? selectedTags : undefined,
          notes: notes || undefined,
        },
        'Current User'
      );

      if (!isApiSuccess(result)) {
        throw new Error(result.error?.message || 'Failed to link assets');
      }

      toast.success('Assets linked successfully!', {
        description: `${selectedAssetIds.length} asset${selectedAssetIds.length > 1 ? 's' : ''} linked to ${versionName}`,
      });

      if (onLinked) {
        onLinked(selectedAssetIds);
      }

      handleClose();
    } catch (error) {
      toast.error('Failed to link assets', {
        description: error instanceof Error ? error.message : 'Unknown error',
      });
    } finally {
      setIsLinking(false);
    }
  };

  const handleClose = () => {
    setSearchQuery('');
    setSelectedAssetIds([]);
    setLinkType('primary');
    setSelectedTags([]);
    setNotes('');
    setSelectedProviders([]);
    setSelectedTypes([]);
    onClose();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  if (!hasConnections && isOpen) {
    return (
      <>
        <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Cloud className="w-5 h-5" />
                Connect Storage First
              </DialogTitle>
              <DialogDescription>
                Connect to Frame.io, Dropbox, or Google Drive to link assets to versions
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <Card className="p-8 text-center">
                <Cloud className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                <h3 className="font-semibold mb-2">No Storage Connected</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Link your external storage to manage assets and version control
                </p>
                <Button onClick={() => setShowConnectionDialog(true)} className="gap-2">
                  <Plus className="w-4 h-4" />
                  Connect Storage
                </Button>
              </Card>
            </div>
          </DialogContent>
        </Dialog>

        <StorageConnectionDialog
          isOpen={showConnectionDialog}
          onClose={() => {
            setShowConnectionDialog(false);
            handleClose();
          }}
        />
      </>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LinkIcon className="w-5 h-5" />
            Link Assets to {versionName}
          </DialogTitle>
          <DialogDescription>
            Select files from your connected storage to link with this version
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden flex flex-col">
          <Tabs defaultValue="browse" className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="w-full">
              <TabsTrigger value="browse" className="flex-1">
                Browse Assets ({filteredAssets.length})
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex-1">
                Link Settings
              </TabsTrigger>
            </TabsList>

            {/* Browse Tab */}
            <TabsContent value="browse" className="flex-1 flex flex-col overflow-hidden mt-4 space-y-4">
              {/* Search and Filters */}
              <div className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search assets by name or tags..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>

                {/* Quick Filters */}
                <div className="flex gap-2 flex-wrap">
                  {(['video', 'audio', 'image'] as const).map(type => (
                    <Button
                      key={type}
                      variant={selectedTypes.includes(type) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setSelectedTypes(prev =>
                          prev.includes(type)
                            ? prev.filter(t => t !== type)
                            : [...prev, type]
                        );
                      }}
                    >
                      {type}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Assets Grid */}
              <ScrollArea className="flex-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pr-4">
                  {filteredAssets.map(asset => {
                    const IconComponent = FILE_TYPE_ICONS[asset.type] || File;
                    const isSelected = selectedAssetIds.includes(asset.id);

                    return (
                      <Card
                        key={asset.id}
                        className={`p-3 cursor-pointer transition-all hover:shadow-md ${
                          isSelected ? 'border-primary bg-primary/5' : ''
                        }`}
                        onClick={() => handleToggleAsset(asset.id)}
                      >
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => handleToggleAsset(asset.id)}
                            onClick={(e) => e.stopPropagation()}
                          />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start gap-2 mb-2">
                              <IconComponent className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-sm truncate">{asset.name}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge
                                    variant="outline"
                                    className={`text-xs ${PROVIDER_COLORS[asset.provider]} text-white border-0`}
                                  >
                                    {asset.provider}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">
                                    {formatFileSize(asset.size)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Asset Details */}
                            {(asset.resolution || asset.duration) && (
                              <div className="text-xs text-muted-foreground mb-2">
                                {asset.resolution && <span>{asset.resolution}</span>}
                                {asset.resolution && asset.duration && <span> • </span>}
                                {asset.duration && <span>{Math.floor(asset.duration / 60)}:{(asset.duration % 60).toString().padStart(2, '0')}</span>}
                              </div>
                            )}

                            {/* Tags */}
                            {asset.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {asset.tags.map(tag => (
                                  <Badge key={tag} variant="secondary" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>

                {filteredAssets.length === 0 && (
                  <div className="text-center py-12">
                    <FileVideo className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                    <h3 className="font-semibold mb-2">No assets found</h3>
                    <p className="text-sm text-muted-foreground">
                      {searchQuery ? 'Try adjusting your search' : 'Connect storage providers to see assets'}
                    </p>
                  </div>
                )}
              </ScrollArea>

              {/* Selection Summary */}
              {selectedAssetIds.length > 0 && (
                <Card className="p-3 bg-primary/10">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">
                      {selectedAssetIds.length} asset{selectedAssetIds.length > 1 ? 's' : ''} selected
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedAssetIds([])}
                    >
                      Clear
                    </Button>
                  </div>
                </Card>
              )}
            </TabsContent>

            {/* Settings Tab */}
            <TabsContent value="settings" className="flex-1 overflow-auto mt-4 space-y-4">
              {/* Link Type */}
              <div className="space-y-3">
                <Label>Link Type</Label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'primary' as LinkType, label: 'Primary', desc: 'Main asset for this version' },
                    { value: 'reference' as LinkType, label: 'Reference', desc: 'Reference material' },
                    { value: 'proxy' as LinkType, label: 'Proxy', desc: 'Low-res preview' },
                    { value: 'source' as LinkType, label: 'Source', desc: 'Original source file' },
                  ].map(type => (
                    <Card
                      key={type.value}
                      className={`p-3 cursor-pointer transition-all ${
                        linkType === type.value ? 'border-primary bg-primary/5' : ''
                      }`}
                      onClick={() => setLinkType(type.value)}
                    >
                      <div className="flex items-start gap-2">
                        <Checkbox
                          checked={linkType === type.value}
                          onCheckedChange={() => setLinkType(type.value)}
                        />
                        <div>
                          <div className="font-medium text-sm">{type.label}</div>
                          <div className="text-xs text-muted-foreground">{type.desc}</div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Tags */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>Add Tags (Optional)</Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowNewTag(!showNewTag)}
                    className="gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    New Tag
                  </Button>
                </div>

                {showNewTag && (
                  <Card className="p-3 space-y-3">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Tag name"
                        value={newTagName}
                        onChange={(e) => setNewTagName(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleCreateTag()}
                      />
                      <Input
                        type="color"
                        value={newTagColor}
                        onChange={(e) => setNewTagColor(e.target.value)}
                        className="w-20"
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={handleCreateTag} className="flex-1">
                        Create
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setShowNewTag(false);
                          setNewTagName('');
                        }}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                    </div>
                  </Card>
                )}

                <div className="flex flex-wrap gap-2">
                  {allTags.map(tag => (
                    <Badge
                      key={tag.id}
                      variant={selectedTags.includes(tag.name) ? 'default' : 'outline'}
                      className="cursor-pointer gap-1"
                      style={
                        selectedTags.includes(tag.name)
                          ? { backgroundColor: tag.color, borderColor: tag.color }
                          : {}
                      }
                      onClick={() => handleToggleTag(tag.name)}
                    >
                      <Tag className="w-3 h-3" />
                      {tag.name}
                    </Badge>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Notes */}
              <div className="space-y-3">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Add any notes about these assets..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                />
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer Actions */}
        <div className="border-t pt-4 flex gap-2">
          <Button variant="outline" onClick={handleClose} className="flex-1" disabled={isLinking}>
            Cancel
          </Button>
          <Button
            onClick={handleLinkAssets}
            disabled={selectedAssetIds.length === 0 || isLinking}
            className="flex-1 gap-2"
          >
            {isLinking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Linking...
              </>
            ) : (
              <>
                <LinkIcon className="w-4 h-4" />
                Link {selectedAssetIds.length || ''} Asset{selectedAssetIds.length !== 1 ? 's' : ''}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}