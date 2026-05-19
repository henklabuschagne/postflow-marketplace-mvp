import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import {
  Upload,
  Folder,
  FolderPlus,
  File,
  Image,
  Video,
  Music,
  FileText,
  Grid3x3,
  List,
  Search,
  Filter,
  Tag,
  Download,
  Trash2,
  MoreVertical,
  ChevronRight,
  FolderOpen,
  Plus,
  X,
  Edit2,
  Archive,
  ExternalLink,
  CloudOff,
  HardDrive,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { cn } from '../../lib/utils';
import type { Asset, AssetFolder, AssetTag, AssetCategory, AssetSource } from '../../types/asset.types';
import { formatFileSize, formatDuration, getCategoryFromFilename } from '../../types/asset.types';
import { CreateFolderDialog } from './CreateFolderDialog';
import { CreateTagDialog } from './CreateTagDialog';
import { AssetUploadDialog } from './AssetUploadDialog';
import { AssetPreviewDialog } from './AssetPreviewDialog';
import { toast } from 'sonner';

interface AssetManagementViewProps {
  deliverableId: string;
  deliverableName: string;
}

export function AssetManagementView({ deliverableId, deliverableName }: AssetManagementViewProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<AssetCategory | 'all'>('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [selectedAssets, setSelectedAssets] = useState<string[]>([]);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [isCreateTagOpen, setIsCreateTagOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);

  // Mock data - would come from API
  const [folders, setFolders] = useState<AssetFolder[]>([
    {
      id: 'folder-1',
      name: 'Footage',
      parentId: null,
      deliverableId,
      path: '/Footage',
      createdBy: 'user-1',
      createdAt: '2026-03-01',
      updatedAt: '2026-03-01',
      assetCount: 24,
      folderCount: 3,
      totalSize: 45678901234,
    },
    {
      id: 'folder-2',
      name: 'B-Roll',
      parentId: 'folder-1',
      deliverableId,
      path: '/Footage/B-Roll',
      createdBy: 'user-1',
      createdAt: '2026-03-01',
      updatedAt: '2026-03-01',
      assetCount: 12,
      folderCount: 0,
      totalSize: 12345678901,
    },
    {
      id: 'folder-3',
      name: 'Audio',
      parentId: null,
      deliverableId,
      path: '/Audio',
      createdBy: 'user-1',
      createdAt: '2026-03-01',
      updatedAt: '2026-03-01',
      assetCount: 18,
      folderCount: 2,
      totalSize: 3456789012,
    },
    {
      id: 'folder-4',
      name: 'Music',
      parentId: 'folder-3',
      deliverableId,
      path: '/Audio/Music',
      createdBy: 'user-1',
      createdAt: '2026-03-01',
      updatedAt: '2026-03-01',
      assetCount: 8,
      folderCount: 0,
      totalSize: 1234567890,
    },
    {
      id: 'folder-5',
      name: 'Graphics',
      parentId: null,
      deliverableId,
      path: '/Graphics',
      createdBy: 'user-1',
      createdAt: '2026-03-01',
      updatedAt: '2026-03-01',
      assetCount: 36,
      folderCount: 0,
      totalSize: 987654321,
    },
  ]);

  const [tags, setTags] = useState<AssetTag[]>([
    { id: 'tag-1', name: 'Final', color: '#10b981', createdBy: 'user-1', createdAt: '2026-03-01' },
    { id: 'tag-2', name: 'Review', color: '#f59e0b', createdBy: 'user-1', createdAt: '2026-03-01' },
    { id: 'tag-3', name: 'Archive', color: '#6b7280', createdBy: 'user-1', createdAt: '2026-03-01' },
    { id: 'tag-4', name: 'VFX', color: '#8b5cf6', createdBy: 'user-1', createdAt: '2026-03-01' },
    { id: 'tag-5', name: 'Color', color: '#ec4899', createdBy: 'user-1', createdAt: '2026-03-01' },
    { id: 'tag-6', name: 'Sound Mix', color: '#3b82f6', createdBy: 'user-1', createdAt: '2026-03-01' },
  ]);

  const [assets, setAssets] = useState<Asset[]>([
    {
      id: 'asset-1',
      name: 'Main_Scene_01_v3',
      folderId: 'folder-2',
      deliverableId,
      filename: 'Main_Scene_01_v3.mp4',
      fileExtension: 'mp4',
      fileSize: 1234567890,
      mimeType: 'video/mp4',
      category: 'video',
      tags: ['tag-1', 'tag-5'],
      source: 'frame-io',
      sourceFileId: 'frame-123',
      thumbnailUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=400',
      uploadedBy: 'user-1',
      uploadedAt: '2026-03-02',
      lastModified: '2026-03-02',
      version: 3,
      duration: 245.5,
      dimensions: { width: 3840, height: 2160 },
      frameRate: 24,
      codec: 'H.264',
      bitrate: 50000000,
      status: 'ready',
      isArchived: false,
      description: 'Main scene footage with color correction applied',
    },
    {
      id: 'asset-2',
      name: 'Background_Music_Theme',
      folderId: 'folder-4',
      deliverableId,
      filename: 'Background_Music_Theme.wav',
      fileExtension: 'wav',
      fileSize: 45678901,
      mimeType: 'audio/wav',
      category: 'audio',
      tags: ['tag-6'],
      source: 'internal',
      internalPath: '/storage/audio/background.wav',
      uploadedBy: 'user-2',
      uploadedAt: '2026-03-03',
      lastModified: '2026-03-03',
      version: 1,
      duration: 180,
      codec: 'PCM',
      bitrate: 1411200,
      status: 'ready',
      isArchived: false,
    },
    {
      id: 'asset-3',
      name: 'Title_Card_Design',
      folderId: 'folder-5',
      deliverableId,
      filename: 'Title_Card_Design.psd',
      fileExtension: 'psd',
      fileSize: 23456789,
      mimeType: 'image/vnd.adobe.photoshop',
      category: 'image',
      tags: ['tag-4'],
      source: 'google-drive',
      sourceFileId: 'gdrive-456',
      thumbnailUrl: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=400',
      uploadedBy: 'user-3',
      uploadedAt: '2026-03-01',
      lastModified: '2026-03-01',
      version: 1,
      dimensions: { width: 1920, height: 1080 },
      status: 'ready',
      isArchived: false,
    },
    {
      id: 'asset-4',
      name: 'Subtitle_EN',
      folderId: null,
      deliverableId,
      filename: 'Subtitle_EN.srt',
      fileExtension: 'srt',
      fileSize: 12345,
      mimeType: 'text/srt',
      category: 'subtitle',
      tags: ['tag-1'],
      source: 'internal',
      internalPath: '/storage/subtitles/en.srt',
      uploadedBy: 'user-4',
      uploadedAt: '2026-03-04',
      lastModified: '2026-03-04',
      version: 2,
      status: 'ready',
      isArchived: false,
    },
  ]);

  // Get current folder path for breadcrumbs
  const getFolderPath = (folderId: string | null): AssetFolder[] => {
    if (!folderId) return [];
    
    const path: AssetFolder[] = [];
    let currentId: string | null = folderId;
    
    while (currentId) {
      const folder = folders.find(f => f.id === currentId);
      if (!folder) break;
      path.unshift(folder);
      currentId = folder.parentId;
    }
    
    return path;
  };

  // Filter folders and assets
  const currentFolderPath = getFolderPath(currentFolder);
  const visibleFolders = folders.filter(f => f.parentId === currentFolder);
  const visibleAssets = assets.filter(asset => {
    if (asset.folderId !== currentFolder) return false;
    if (selectedCategory !== 'all' && asset.category !== selectedCategory) return false;
    if (selectedTags.length > 0 && !selectedTags.some(tag => asset.tags.includes(tag))) return false;
    if (searchQuery && !asset.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  // Category counts
  const categoryCounts: Record<AssetCategory | 'all', number> = {
    all: assets.length,
    video: assets.filter(a => a.category === 'video').length,
    audio: assets.filter(a => a.category === 'audio').length,
    image: assets.filter(a => a.category === 'image').length,
    document: assets.filter(a => a.category === 'document').length,
    subtitle: assets.filter(a => a.category === 'subtitle').length,
    'project-file': assets.filter(a => a.category === 'project-file').length,
    reference: assets.filter(a => a.category === 'reference').length,
    other: assets.filter(a => a.category === 'other').length,
  };

  const getCategoryIcon = (category: AssetCategory) => {
    const iconClass = "w-4 h-4";
    switch (category) {
      case 'video': return <Video className={iconClass} />;
      case 'audio': return <Music className={iconClass} />;
      case 'image': return <Image className={iconClass} />;
      case 'document': return <FileText className={iconClass} />;
      case 'subtitle': return <FileText className={iconClass} />;
      case 'project-file': return <File className={iconClass} />;
      default: return <File className={iconClass} />;
    }
  };

  const getSourceIcon = (source: AssetSource) => {
    const iconClass = "w-3 h-3";
    switch (source) {
      case 'internal': return <HardDrive className={iconClass} />;
      default: return <ExternalLink className={iconClass} />;
    }
  };

  const handleCreateFolder = (name: string) => {
    const newFolder: AssetFolder = {
      id: `folder-${Date.now()}`,
      name,
      parentId: currentFolder,
      deliverableId,
      path: currentFolder ? `${currentFolderPath[currentFolderPath.length - 1]?.path}/${name}` : `/${name}`,
      createdBy: 'current-user',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      assetCount: 0,
      folderCount: 0,
      totalSize: 0,
    };
    setFolders([...folders, newFolder]);
    toast.success(`Folder "${name}" created`);
  };

  const handleCreateTag = (name: string, color: string) => {
    const newTag: AssetTag = {
      id: `tag-${Date.now()}`,
      name,
      color,
      createdBy: 'current-user',
      createdAt: new Date().toISOString(),
    };
    setTags([...tags, newTag]);
    toast.success(`Tag "${name}" created`);
  };

  const handleDeleteAsset = (assetId: string) => {
    setAssets(assets.filter(a => a.id !== assetId));
    toast.success('Asset deleted');
  };

  const toggleTagFilter = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId) ? prev.filter(t => t !== tagId) : [...prev, tagId]
    );
  };

  const selectAsset = (assetId: string) => {
    setSelectedAssets(prev =>
      prev.includes(assetId) ? prev.filter(id => id !== assetId) : [...prev, assetId]
    );
  };

  return (
    <div className="flex h-full w-full">
      {/* Sidebar */}
      <div className="w-80 border-r border-border bg-muted/30 p-4 space-y-6 overflow-y-auto">
        {/* Actions */}
        <div className="space-y-2">
          <Button onClick={() => setIsUploadOpen(true)} className="w-full">
            <Upload className="w-4 h-4 mr-2" />
            Upload Assets
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsCreateFolderOpen(true)}>
              <FolderPlus className="w-4 h-4 mr-2" />
              New Folder
            </Button>
            <Button variant="outline" size="sm" onClick={() => setIsCreateTagOpen(true)}>
              <Tag className="w-4 h-4 mr-2" />
              New Tag
            </Button>
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">CATEGORIES</h3>
          <div className="space-y-1">
            {(['all', 'video', 'audio', 'image', 'document', 'subtitle', 'project-file'] as const).map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                  selectedCategory === category
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted"
                )}
              >
                <div className="flex items-center gap-2">
                  {category !== 'all' && getCategoryIcon(category as AssetCategory)}
                  <span className="capitalize">{category === 'project-file' ? 'Project Files' : category}</span>
                </div>
                <Badge variant="secondary" className="ml-auto">
                  {categoryCounts[category]}
                </Badge>
              </button>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">TAGS</h3>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Badge
                key={tag.id}
                variant={selectedTags.includes(tag.id) ? "default" : "outline"}
                className="cursor-pointer"
                style={{
                  backgroundColor: selectedTags.includes(tag.id) ? tag.color : 'transparent',
                  borderColor: tag.color,
                  color: selectedTags.includes(tag.id) ? 'white' : tag.color,
                }}
                onClick={() => toggleTagFilter(tag.id)}
              >
                {tag.name}
              </Badge>
            ))}
          </div>
        </div>

        {/* Storage Stats */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">STORAGE</h3>
          <Card className="p-3">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Used</span>
                <span className="font-medium">{formatFileSize(45678901234)}</span>
              </div>
              <Progress value={65} className="h-2" />
              <p className="text-xs text-muted-foreground">65% of 70 GB used</p>
            </div>
          </Card>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-border space-y-4">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-sm">
            <button
              onClick={() => setCurrentFolder(null)}
              className={cn(
                "hover:text-primary transition-colors",
                !currentFolder && "font-semibold"
              )}
            >
              Assets
            </button>
            {currentFolderPath.map((folder) => (
              <div key={folder.id} className="flex items-center gap-2">
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
                <button
                  onClick={() => setCurrentFolder(folder.id)}
                  className={cn(
                    "hover:text-primary transition-colors",
                    currentFolder === folder.id && "font-semibold"
                  )}
                >
                  {folder.name}
                </button>
              </div>
            ))}
          </div>

          {/* Search and View Controls */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search assets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                <Grid3x3 className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
            {selectedAssets.length > 0 && (
              <Button variant="outline" size="sm" onClick={() => toast.success(`Downloading ${selectedAssets.length} asset(s)`)}>
                <Download className="w-4 h-4 mr-2" />
                Download ({selectedAssets.length})
              </Button>
            )}
          </div>

          {/* Active Filters */}
          {(selectedTags.length > 0 || selectedCategory !== 'all') && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm text-muted-foreground">Filters:</span>
              {selectedCategory !== 'all' && (
                <Badge variant="secondary" className="gap-1">
                  {selectedCategory}
                  <X
                    className="w-3 h-3 cursor-pointer"
                    onClick={() => setSelectedCategory('all')}
                  />
                </Badge>
              )}
              {selectedTags.map(tagId => {
                const tag = tags.find(t => t.id === tagId);
                return tag ? (
                  <Badge key={tagId} style={{ backgroundColor: tag.color }} className="gap-1 text-white">
                    {tag.name}
                    <X
                      className="w-3 h-3 cursor-pointer"
                      onClick={() => toggleTagFilter(tagId)}
                    />
                  </Badge>
                ) : null;
              })}
            </div>
          )}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6">
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {/* Folders */}
              {visibleFolders.map((folder) => (
                <Card
                  key={folder.id}
                  className="p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setCurrentFolder(folder.id)}
                >
                  <div className="flex flex-col items-center text-center">
                    <FolderOpen className="w-12 h-12 text-primary mb-2" />
                    <p className="font-medium text-sm truncate w-full">{folder.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {folder.assetCount} items · {formatFileSize(folder.totalSize)}
                    </p>
                  </div>
                </Card>
              ))}

              {/* Assets */}
              {visibleAssets.map((asset) => (
                <Card
                  key={asset.id}
                  className={cn(
                    "group relative overflow-hidden cursor-pointer transition-all",
                    selectedAssets.includes(asset.id) && "ring-2 ring-primary"
                  )}
                  onClick={() => setPreviewAsset(asset)}
                >
                  {/* Thumbnail */}
                  <div className="aspect-square bg-muted flex items-center justify-center relative">
                    {asset.thumbnailUrl ? (
                      <img
                        src={asset.thumbnailUrl}
                        alt={asset.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      getCategoryIcon(asset.category)
                    )}
                    
                    {/* Overlay on hover */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          selectAsset(asset.id);
                        }}
                      >
                        Select
                      </Button>
                    </div>

                    {/* Source indicator */}
                    <div className="absolute top-2 left-2">
                      <Badge variant="secondary" className="text-xs gap-1">
                        {getSourceIcon(asset.source)}
                        {asset.source === 'internal' ? 'Internal' : 'External'}
                      </Badge>
                    </div>

                    {/* Duration for video/audio */}
                    {asset.duration && (
                      <Badge className="absolute bottom-2 right-2 text-xs">
                        {formatDuration(asset.duration)}
                      </Badge>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-3">
                    <p className="font-medium text-sm truncate">{asset.name}</p>
                    <p className="text-xs text-muted-foreground">{formatFileSize(asset.fileSize)}</p>
                    
                    {/* Tags */}
                    {asset.tags.length > 0 && (
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {asset.tags.slice(0, 2).map(tagId => {
                          const tag = tags.find(t => t.id === tagId);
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
                        {asset.tags.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{asset.tags.length - 2}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions menu */}
                  <div className="absolute top-2 right-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="secondary" size="sm" className="opacity-0 group-hover:opacity-100">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => toast.success(`Downloading ${asset.name}`)}>
                          <Download className="w-4 h-4 mr-2" />
                          Download
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toast(`Editing ${asset.name}`)}>
                          <Edit2 className="w-4 h-4 mr-2" />
                          Edit Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toast.success(`${asset.name} archived`)}>
                          <Archive className="w-4 h-4 mr-2" />
                          Archive
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteAsset(asset.id);
                          }}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            /* List View */
            <div className="space-y-2">
              {/* Folders */}
              {visibleFolders.map((folder) => (
                <Card
                  key={folder.id}
                  className="p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setCurrentFolder(folder.id)}
                >
                  <div className="flex items-center gap-3">
                    <FolderOpen className="w-8 h-8 text-primary flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{folder.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {folder.assetCount} items · {formatFileSize(folder.totalSize)}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                  </div>
                </Card>
              ))}

              {/* Assets */}
              {visibleAssets.map((asset) => (
                <Card
                  key={asset.id}
                  className={cn(
                    "p-4 cursor-pointer hover:bg-muted/50 transition-colors group",
                    selectedAssets.includes(asset.id) && "ring-2 ring-primary"
                  )}
                  onClick={() => setPreviewAsset(asset)}
                >
                  <div className="flex items-center gap-4">
                    {/* Thumbnail */}
                    <div className="w-16 h-16 bg-muted rounded flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {asset.thumbnailUrl ? (
                        <img
                          src={asset.thumbnailUrl}
                          alt={asset.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        getCategoryIcon(asset.category)
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{asset.name}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-sm text-muted-foreground">{formatFileSize(asset.fileSize)}</span>
                        {asset.duration && (
                          <>
                            <span className="text-muted-foreground">•</span>
                            <span className="text-sm text-muted-foreground">{formatDuration(asset.duration)}</span>
                          </>
                        )}
                        {asset.dimensions && (
                          <>
                            <span className="text-muted-foreground">•</span>
                            <span className="text-sm text-muted-foreground">
                              {asset.dimensions.width} × {asset.dimensions.height}
                            </span>
                          </>
                        )}
                        <Badge variant="outline" className="text-xs gap-1">
                          {getSourceIcon(asset.source)}
                          {asset.source === 'internal' ? 'Internal' : asset.source}
                        </Badge>
                      </div>
                      {/* Tags */}
                      {asset.tags.length > 0 && (
                        <div className="flex gap-1 mt-2">
                          {asset.tags.map(tagId => {
                            const tag = tags.find(t => t.id === tagId);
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

                    {/* Actions */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" size="sm">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => toast.success(`Downloading ${asset.name}`)}>
                          <Download className="w-4 h-4 mr-2" />
                          Download
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toast(`Editing ${asset.name}`)}>
                          <Edit2 className="w-4 h-4 mr-2" />
                          Edit Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => toast.success(`${asset.name} archived`)}>
                          <Archive className="w-4 h-4 mr-2" />
                          Archive
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteAsset(asset.id);
                          }}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Empty State */}
          {visibleFolders.length === 0 && visibleAssets.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <Folder className="w-16 h-16 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No assets found</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {searchQuery || selectedTags.length > 0 || selectedCategory !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Upload assets to get started'}
              </p>
              <Button onClick={() => setIsUploadOpen(true)}>
                <Upload className="w-4 h-4 mr-2" />
                Upload Assets
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Dialogs */}
      <CreateFolderDialog
        isOpen={isCreateFolderOpen}
        onClose={() => setIsCreateFolderOpen(false)}
        onSubmit={handleCreateFolder}
        currentPath={currentFolderPath.map(f => f.name).join(' / ') || 'Root'}
      />

      <CreateTagDialog
        isOpen={isCreateTagOpen}
        onClose={() => setIsCreateTagOpen(false)}
        onSubmit={handleCreateTag}
      />

      <AssetUploadDialog
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        folderId={currentFolder}
        deliverableId={deliverableId}
        availableTags={tags}
      />

      {previewAsset && (
        <AssetPreviewDialog
          asset={previewAsset}
          onClose={() => setPreviewAsset(null)}
          tags={tags}
        />
      )}
    </div>
  );
}