import { useState, useMemo } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import {
  Upload,
  Folder,
  FolderPlus,
  FolderOpen,
  File,
  Image,
  Video,
  Music,
  FileText,
  Tag,
  Grid3x3,
  List as ListIcon,
  Search,
  Layers,
  HardDrive,
  Download,
  Trash2,
  X,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { cn } from '../../lib/utils';
import type { ProjectWithDeliverables } from '../../types/project.types';
import { useAppStore } from '../../hooks/useAppStore';
import { type StoreAssetFolder, type StoreAssetTag, type AssetCategory } from '../../lib/appStore';
import { toast } from 'sonner@2.0.3';

interface ProjectAssetsViewProps {
  project: ProjectWithDeliverables;
}

function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export function ProjectAssetsView({ project }: ProjectAssetsViewProps) {
  const { reads, actions } = useAppStore('assets');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<AssetCategory | 'all'>('all');
  const [selectedDeliverable, setSelectedDeliverable] = useState<string | 'all' | 'project'>('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [isCreateTagOpen, setIsCreateTagOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#3B82F6');

  const folders = useMemo(() => reads.getAssetFoldersByProject(project.id), [project.id, reads]);
  const tags = useMemo(() => reads.getAssetTagsByProject(project.id), [project.id, reads]);

  // Filter folders
  const filteredFolders = useMemo(() => {
    return folders.filter(folder => {
      if (selectedDeliverable === 'project') {
        if (folder.deliverableId !== 'project-level') return false;
      } else if (selectedDeliverable !== 'all') {
        if (folder.deliverableId !== selectedDeliverable) return false;
      }
      if (searchQuery && !folder.name.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      if (selectedCategory !== 'all' && folder.category !== selectedCategory) {
        return false;
      }
      return true;
    });
  }, [folders, selectedDeliverable, searchQuery, selectedCategory]);

  const categoryCounts = useMemo(() => ({
    all: folders.length,
    video: folders.filter(f => f.category === 'video').length,
    audio: folders.filter(f => f.category === 'audio').length,
    image: folders.filter(f => f.category === 'image').length,
    document: folders.filter(f => f.category === 'document').length,
  }), [folders]);

  const getCategoryIcon = (category: AssetCategory) => {
    const iconClass = "w-4 h-4";
    switch (category) {
      case 'video': return <Video className={iconClass} />;
      case 'audio': return <Music className={iconClass} />;
      case 'image': return <Image className={iconClass} />;
      case 'document': return <FileText className={iconClass} />;
      default: return <File className={iconClass} />;
    }
  };

  const toggleTagFilter = (tagId: string) => {
    setSelectedTags(prev =>
      prev.includes(tagId) ? prev.filter(t => t !== tagId) : [...prev, tagId]
    );
  };

  const totalStorage = folders.reduce((sum, f) => sum + f.totalSize, 0);
  const projectStorage = folders.filter(f => f.deliverableId === 'project-level').reduce((sum, f) => sum + f.totalSize, 0);

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    const deliverableId = selectedDeliverable === 'all' || selectedDeliverable === 'project' ? 'project-level' : selectedDeliverable;
    const result = await actions.createAssetFolder({
      projectId: project.id,
      name: newFolderName.trim(),
      parentId: null,
      deliverableId,
      path: `/${newFolderName.trim()}`,
      createdBy: 'current-user',
      assetCount: 0,
      folderCount: 0,
      totalSize: 0,
      category: 'video',
    });
    if (result.success) {
      toast.success(`Folder "${newFolderName.trim()}" created`);
      setNewFolderName('');
      setIsCreateFolderOpen(false);
    } else {
      toast.error(result.error.message);
    }
  };

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return;
    const result = await actions.createAssetTag({
      projectId: project.id,
      name: newTagName.trim(),
      color: newTagColor,
      createdBy: 'current-user',
    });
    if (result.success) {
      toast.success(`Tag "${newTagName.trim()}" created`);
      setNewTagName('');
      setIsCreateTagOpen(false);
    } else {
      toast.error(result.error.message);
    }
  };

  const handleDeleteFolder = async (folder: StoreAssetFolder) => {
    const result = await actions.deleteAssetFolder(folder.id);
    if (result.success) {
      toast.success(`Folder "${folder.name}" deleted`);
    } else {
      toast.error(result.error.message);
    }
  };

  const handleDeleteTag = async (tag: StoreAssetTag) => {
    const result = await actions.deleteAssetTag(tag.id);
    if (result.success) {
      setSelectedTags(prev => prev.filter(t => t !== tag.id));
      toast.success(`Tag "${tag.name}" deleted`);
    } else {
      toast.error(result.error.message);
    }
  };

  const TAG_COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#6B7280', '#14B8A6'];

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <div className="w-80 border-r border-border bg-muted/30 p-4 space-y-6 overflow-y-auto">
        <div className="space-y-2">
          <Button className="w-full" onClick={() => toast('Upload dialog — swap for real API when backend lands')}>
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

        {/* Scope */}
        <div className="space-y-2">
          <h3 className="text-sm text-muted-foreground" style={{ fontWeight: 600 }}>SCOPE</h3>
          <div className="space-y-1">
            <button
              onClick={() => setSelectedDeliverable('all')}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                selectedDeliverable === 'all' ? "bg-primary text-primary-foreground" : "hover:bg-muted"
              )}
            >
              <div className="flex items-center gap-2"><Folder className="w-4 h-4" /><span>All Assets</span></div>
              <Badge variant="secondary" className="ml-auto">{folders.length}</Badge>
            </button>
            <button
              onClick={() => setSelectedDeliverable('project')}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                selectedDeliverable === 'project' ? "bg-primary text-primary-foreground" : "hover:bg-muted"
              )}
            >
              <div className="flex items-center gap-2"><Layers className="w-4 h-4" /><span>Shared (Project)</span></div>
              <Badge variant="secondary" className="ml-auto">{folders.filter(f => f.deliverableId === 'project-level').length}</Badge>
            </button>
            <div className="pt-2 space-y-1">
              <p className="px-3 text-xs text-muted-foreground uppercase" style={{ fontWeight: 500 }}>{project.deliverableTerminologyPlural}</p>
              {project.deliverables?.map((deliverable) => {
                const count = folders.filter(f => f.deliverableId === deliverable.id).length;
                return (
                  <button
                    key={deliverable.id}
                    onClick={() => setSelectedDeliverable(deliverable.id)}
                    className={cn(
                      "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                      selectedDeliverable === deliverable.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                    )}
                  >
                    <span className="truncate">{deliverable.name}</span>
                    <Badge variant="secondary" className="ml-2">{count}</Badge>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-2">
          <h3 className="text-sm text-muted-foreground" style={{ fontWeight: 600 }}>CATEGORIES</h3>
          <div className="space-y-1">
            {(['all', 'video', 'audio', 'image', 'document'] as const).map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                  selectedCategory === category ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                )}
              >
                <div className="flex items-center gap-2">
                  {category !== 'all' && getCategoryIcon(category as AssetCategory)}
                  <span className="capitalize">{category}</span>
                </div>
                <Badge variant="secondary" className="ml-auto">{categoryCounts[category]}</Badge>
              </button>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div className="space-y-2">
          <h3 className="text-sm text-muted-foreground" style={{ fontWeight: 600 }}>TAGS</h3>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <div key={tag.id} className="relative group">
                <Badge
                  variant={selectedTags.includes(tag.id) ? "default" : "outline"}
                  className="cursor-pointer pr-5"
                  style={{
                    backgroundColor: selectedTags.includes(tag.id) ? tag.color : 'transparent',
                    borderColor: tag.color,
                    color: selectedTags.includes(tag.id) ? 'white' : tag.color,
                  }}
                  onClick={() => toggleTagFilter(tag.id)}
                >
                  {tag.name}
                </Badge>
                <button
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => { e.stopPropagation(); handleDeleteTag(tag); }}
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            ))}
            {tags.length === 0 && (
              <p className="text-xs text-muted-foreground">No tags yet</p>
            )}
          </div>
        </div>

        {/* Storage */}
        <div className="space-y-2">
          <h3 className="text-sm text-muted-foreground" style={{ fontWeight: 600 }}>STORAGE</h3>
          <Card className="p-3">
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total Used</span>
                  <span style={{ fontWeight: 500 }}>{formatFileSize(totalStorage)}</span>
                </div>
                <Progress value={Math.min(100, (totalStorage / 100000000000) * 100)} className="h-2" />
                <p className="text-xs text-muted-foreground">{Math.round((totalStorage / 100000000000) * 100)}% of 100 GB used</p>
              </div>
              <div className="pt-2 border-t border-border space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Shared Assets</span>
                  <span style={{ fontWeight: 500 }}>{formatFileSize(projectStorage)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{project.deliverableTerminologyPlural}</span>
                  <span style={{ fontWeight: 500 }}>{formatFileSize(totalStorage - projectStorage)}</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="p-6 border-b border-border space-y-4">
          <div className="flex items-center gap-2 text-sm">
            <HardDrive className="w-4 h-4 text-muted-foreground" />
            <span style={{ fontWeight: 500 }}>
              {selectedDeliverable === 'all' && 'All Assets'}
              {selectedDeliverable === 'project' && 'Shared Project Assets'}
              {selectedDeliverable !== 'all' && selectedDeliverable !== 'project' &&
                project.deliverables?.find(d => d.id === selectedDeliverable)?.name
              }
            </span>
            <span className="text-muted-foreground">•</span>
            <span className="text-muted-foreground">{filteredFolders.length} folders</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search folders and assets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant={viewMode === 'grid' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('grid')}>
                <Grid3x3 className="w-4 h-4" />
              </Button>
              <Button variant={viewMode === 'list' ? 'default' : 'outline'} size="sm" onClick={() => setViewMode('list')}>
                <ListIcon className="w-4 h-4" />
              </Button>
            </div>
            <Button variant="outline" size="sm" onClick={() => toast.success('Assets exported')}>
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {filteredFolders.length === 0 ? (
            <div className="text-center py-12">
              <Folder className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl mb-2" style={{ fontWeight: 600 }}>No folders found</h3>
              <p className="text-muted-foreground mb-6">
                {searchQuery ? 'No folders matching your search' : 'Get started by creating your first folder'}
              </p>
              {!searchQuery && (
                <Button onClick={() => setIsCreateFolderOpen(true)}>
                  <FolderPlus className="w-4 h-4 mr-2" />
                  Create Folder
                </Button>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredFolders.map((folder) => (
                <Card key={folder.id} className="p-6 cursor-pointer hover:bg-muted/50 transition-colors relative group">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                    onClick={(e) => { e.stopPropagation(); handleDeleteFolder(folder); }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                  {folder.deliverableId === 'project-level' && (
                    <Badge className="absolute top-3 left-3 text-xs bg-blue-500/20 text-blue-600 border-blue-300">
                      <Layers className="w-3 h-3 mr-1" />
                      Shared
                    </Badge>
                  )}
                  <div className="flex flex-col items-center text-center">
                    <FolderOpen className="w-16 h-16 text-primary mb-3 group-hover:scale-110 transition-transform" />
                    <p className="truncate w-full mb-1" style={{ fontWeight: 600 }}>{folder.name}</p>
                    <p className="text-sm text-muted-foreground">{folder.assetCount} items</p>
                    <p className="text-xs text-muted-foreground mt-1">{formatFileSize(folder.totalSize)}</p>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredFolders.map((folder) => (
                <Card key={folder.id} className="p-4 cursor-pointer hover:bg-muted/50 transition-colors flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <FolderOpen className="w-10 h-10 text-primary" />
                    <div>
                      <div className="flex items-center gap-2">
                        <p style={{ fontWeight: 600 }}>{folder.name}</p>
                        {folder.deliverableId === 'project-level' && (
                          <Badge variant="outline" className="text-xs bg-blue-500/10 text-blue-600 border-blue-300">
                            <Layers className="w-3 h-3 mr-1" />
                            Shared
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {folder.assetCount} items • {formatFileSize(folder.totalSize)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {folder.deliverableId !== 'project-level' && (
                      <span className="text-sm text-muted-foreground">
                        {project.deliverables?.find(d => d.id === folder.deliverableId)?.name}
                      </span>
                    )}
                    <Badge variant="secondary">{folder.folderCount} subfolders</Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                      onClick={(e) => { e.stopPropagation(); handleDeleteFolder(folder); }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create Folder Dialog */}
      <Dialog open={isCreateFolderOpen} onOpenChange={setIsCreateFolderOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Folder</DialogTitle>
            <DialogDescription>Add a new asset folder to {project.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Folder Name *</Label>
              <Input value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} placeholder="e.g., B-Roll Footage" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateFolderOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateFolder} disabled={!newFolderName.trim()}>
              <FolderPlus className="w-4 h-4 mr-2" />
              Create Folder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Tag Dialog */}
      <Dialog open={isCreateTagOpen} onOpenChange={setIsCreateTagOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Tag</DialogTitle>
            <DialogDescription>Add a new tag for organizing assets</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Tag Name *</Label>
              <Input value={newTagName} onChange={(e) => setNewTagName(e.target.value)} placeholder="e.g., Final, Review" />
            </div>
            <div>
              <Label>Color</Label>
              <div className="flex gap-2 mt-1">
                {TAG_COLORS.map(c => (
                  <button
                    key={c}
                    className={`w-7 h-7 rounded-full border-2 transition-all ${newTagColor === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                    onClick={() => setNewTagColor(c)}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateTagOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateTag} disabled={!newTagName.trim()}>
              <Tag className="w-4 h-4 mr-2" />
              Create Tag
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}