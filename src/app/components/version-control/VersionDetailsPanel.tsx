import React, { useState } from 'react';
import { 
  X, 
  Calendar, 
  User, 
  FileVideo, 
  Clock, 
  MessageSquare, 
  Bookmark, 
  CheckCircle, 
  AlertCircle,
  Download,
  Share2,
  ExternalLink,
  Link as LinkIcon,
  Plus,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { Separator } from '../ui/separator';
import { ScrollArea } from '../ui/scroll-area';
import { ShareLinkDialog } from '../share/ShareLinkDialog';
import { LinkAssetsDialog } from '../storage/LinkAssetsDialog';
import { getLinkedAssetsForVersion } from '../../lib/api/assets';
import { isApiSuccess } from '../../lib/api/types';
import { formatDistanceToNow, format } from 'date-fns';
import { toast } from 'sonner';
import type { Asset, AssetVersion } from '../../types/versionControl.types';
import { useAppStore } from '../../hooks/useAppStore';
import { OutdatedBanner } from './dependencies/OutdatedBanner';
import { DependencyEditor } from './dependencies/DependencyEditor';

interface VersionDetailsPanelProps {
  version?: AssetVersion;
  asset?: Asset;
  versionId?: string;
  assetId?: string;
  onClose: () => void;
}

// Mock data - In production, these would come from API
import { mockUsers } from '../../lib/mockData';

interface VersionComment {
  id: string;
  versionId: string;
  content: string;
  timecode?: string;
  createdByName: string;
  createdByAvatar?: string;
  status: 'open' | 'resolved';
  priority?: 'low' | 'medium' | 'high';
}

interface VersionMarker {
  id: string;
  versionId: string;
  name: string;
  description?: string;
  timecode: string;
  color: string;
  type: string;
  workflow?: string;
  persistAcrossVersions?: boolean;
}

// Mock comments
const mockComments: VersionComment[] = [
  {
    id: 'comment-1',
    versionId: 'v1',
    content: 'Audio levels need adjustment in this section',
    timecode: '00:02:15:00',
    createdByName: 'Sarah Director',
    status: 'open',
    priority: 'high',
  },
  {
    id: 'comment-2',
    versionId: 'v1',
    content: 'Color grading looks great here!',
    timecode: '00:05:30:12',
    createdByName: 'Mike Editor',
    status: 'resolved',
  },
  {
    id: 'comment-3',
    versionId: 'v2',
    content: 'VFX shot needs one more pass',
    timecode: '00:08:45:20',
    createdByName: 'Emma Colorist',
    status: 'open',
    priority: 'medium',
  },
];

// Mock markers
const mockMarkers: VersionMarker[] = [
  {
    id: 'marker-1',
    versionId: 'v1',
    name: 'Scene Change',
    description: 'Transition to next scene',
    timecode: '00:01:30:00',
    color: '#3b82f6',
    type: 'Editorial',
    workflow: 'editing',
  },
  {
    id: 'marker-2',
    versionId: 'v1',
    name: 'Color Note',
    description: 'Warm up this shot',
    timecode: '00:03:15:10',
    color: '#f59e0b',
    type: 'Color',
    workflow: 'color',
    persistAcrossVersions: true,
  },
  {
    id: 'marker-3',
    versionId: 'v2',
    name: 'VFX Placeholder',
    timecode: '00:08:00:00',
    color: '#8b5cf6',
    type: 'VFX',
    workflow: 'vfx',
  },
];

function getCommentsForVersion(versionId: string): VersionComment[] {
  return mockComments.filter(c => c.versionId === versionId);
}

function getMarkersForVersion(versionId: string): VersionMarker[] {
  return mockMarkers.filter(m => m.versionId === versionId);
}

export function VersionDetailsPanel({ version: versionProp, asset: assetProp, versionId, assetId, onClose }: VersionDetailsPanelProps) {
  const { versionControlAssets } = useAppStore('versionControlAssets');

  // Resolve asset and version from store if IDs provided, otherwise use props
  const asset = assetProp ?? (assetId ? versionControlAssets.find(a => a.id === assetId) : undefined);
  const version = versionProp ?? (asset && versionId ? asset.versions.find(v => v.id === versionId) : undefined);

  const [activeTab, setActiveTab] = useState<'overview' | 'comments' | 'markers'>('overview');
  const [showShareDialog, setShowShareDialog] = useState(false);
  const [showLinkAssetsDialog, setShowLinkAssetsDialog] = useState(false);
  const [linkedAssets, setLinkedAssets] = useState<string[]>([]);

  const comments = getCommentsForVersion(version?.id || '');
  const markers = getMarkersForVersion(version?.id || '');
  const creator = mockUsers.find(u => u.id === version?.createdBy);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status: AssetVersion['status']) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
      case 'in-review':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'approved':
        return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'archived':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400';
    }
  };

  const loadLinkedAssets = async () => {
    const result = await getLinkedAssetsForVersion(version?.id || '');
    if (isApiSuccess(result)) {
      setLinkedAssets(result.data);
    }
  };

  return (
    <div className="flex flex-col h-full bg-card">
      {/* Header */}
      <div className="border-b border-border p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h2 className="font-semibold text-lg mb-1">{version?.name}</h2>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                v{version?.versionNumber}
              </Badge>
              <Badge className={getStatusColor(version?.status || 'draft')}>
                {version?.status}
              </Badge>
              {version?.id === asset?.currentVersionId && (
                <Badge className="bg-primary text-primary-foreground text-xs">
                  Current
                </Badge>
              )}
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-4">
          <button
            onClick={() => setActiveTab('overview')}
            className={`
              flex-1 px-3 py-2 text-sm font-medium rounded transition-colors
              ${activeTab === 'overview' 
                ? 'bg-primary text-primary-foreground' 
                : 'hover:bg-accent'
              }
            `}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('comments')}
            className={`
              flex-1 px-3 py-2 text-sm font-medium rounded transition-colors
              ${activeTab === 'comments' 
                ? 'bg-primary text-primary-foreground' 
                : 'hover:bg-accent'
              }
            `}
          >
            Comments ({comments.length})
          </button>
          <button
            onClick={() => setActiveTab('markers')}
            className={`
              flex-1 px-3 py-2 text-sm font-medium rounded transition-colors
              ${activeTab === 'markers' 
                ? 'bg-primary text-primary-foreground' 
                : 'hover:bg-accent'
              }
            `}
          >
            Markers ({markers.length})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === 'overview' && (
          <>
            {/* Phase 2: Outdated dependency banner */}
            {version?.id && (
              <OutdatedBanner versionId={version.id} compact />
            )}

            {/* Description */}
            {version?.description && (
              <div>
                <h3 className="text-sm font-medium mb-2">Description</h3>
                <p className="text-sm text-muted-foreground">{version.description}</p>
              </div>
            )}

            {/* Metadata */}
            <div>
              <h3 className="text-sm font-medium mb-2">Information</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Created by:</span>
                  <span className="font-medium">{creator?.name || 'Unknown'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Created:</span>
                  <span>{format(new Date(version?.createdAt || ''), 'MMM d, yyyy h:mm a')}</span>
                </div>
                {version?.approvedBy && version?.approvedAt && (
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-muted-foreground">Approved:</span>
                    <span>{format(new Date(version.approvedAt), 'MMM d, yyyy')}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Files */}
            <div>
              <h3 className="text-sm font-medium mb-2">Files ({version?.files.length || 0})</h3>
              <div className="space-y-2">
                {version?.files.map(file => (
                  <Card key={file.id} className="p-3">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-start gap-2 flex-1">
                        <FileVideo className="w-4 h-4 text-muted-foreground mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{file.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {file.type} • {formatFileSize(file.size)}
                          </p>
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" className="flex-shrink-0" onClick={() => toast(`Opening ${file.name} in ${file.storageProvider}`)}>
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                    {file.duration && (
                      <p className="text-xs text-muted-foreground">
                        Duration: {formatDuration(file.duration)}
                      </p>
                    )}
                    {file.resolution && (
                      <p className="text-xs text-muted-foreground">
                        Resolution: {file.resolution}
                        {file.frameRate && ` @ ${file.frameRate}fps`}
                      </p>
                    )}
                    <Badge variant="outline" className="text-xs mt-2">
                      {file.storageProvider}
                    </Badge>
                  </Card>
                ))}
              </div>
            </div>

            {/* Workflow Stages */}
            <div>
              <h3 className="text-sm font-medium mb-2">Workflow Progress</h3>
              <div className="space-y-2">
                {version?.workflowStages.map(stage => (
                  <div 
                    key={stage.workflow}
                    className="flex items-center justify-between p-2 bg-accent/30 rounded"
                  >
                    <span className="text-sm capitalize">{stage.workflow}</span>
                    <Badge 
                      variant="outline"
                      className={`text-xs ${
                        stage.status === 'completed' 
                          ? 'border-green-500 text-green-700 dark:text-green-400' 
                          : stage.status === 'in-progress'
                            ? 'border-blue-500 text-blue-700 dark:text-blue-400'
                            : ''
                      }`}
                    >
                      {stage.status}
                      {stage.status === 'completed' && (
                        <CheckCircle className="w-3 h-3 ml-1" />
                      )}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Changes Summary */}
            {version?.changesSummary && (
              <div>
                <h3 className="text-sm font-medium mb-2">Changes Summary</h3>
                <p className="text-sm text-muted-foreground bg-accent/30 p-3 rounded">
                  {version.changesSummary}
                </p>
              </div>
            )}

            {/* Significant Changes */}
            {version?.significantChanges && version.significantChanges.length > 0 && (
              <div>
                <h3 className="text-sm font-medium mb-2">
                  Significant Changes ({version.significantChanges.length})
                </h3>
                <div className="space-y-2">
                  {version.significantChanges.map(change => (
                    <Card key={change.id} className="p-3">
                      <div className="flex items-start gap-2">
                        <Badge 
                          variant="outline"
                          className={`text-xs ${
                            change.type === 'addition' ? 'border-green-500 text-green-700' : ''
                          } ${
                            change.type === 'deletion' ? 'border-red-500 text-red-700' : ''
                          }`}
                        >
                          {change.type}
                        </Badge>
                        <div className="flex-1">
                          <p className="text-sm">{change.description}</p>
                          {change.timecode && (
                            <p className="text-xs text-muted-foreground mt-1">
                              @ {change.timecode}
                            </p>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Phase 2: Dependencies editor */}
            {version?.id && (
              <div>
                <Separator className="my-2" />
                <DependencyEditor
                  versionId={version.id}
                  deliverableId={asset?.deliverableId}
                />
              </div>
            )}
          </>
        )}

        {activeTab === 'comments' && (
          <div className="space-y-3">
            {comments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No comments yet</p>
              </div>
            ) : (
              comments.map(comment => (
                <Card key={comment.id} className="p-3">
                  <div className="flex items-start gap-2 mb-2">
                    {comment.createdByAvatar ? (
                      <img 
                        src={comment.createdByAvatar}
                        alt={comment.createdByName}
                        className="w-8 h-8 rounded-full"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium">{comment.createdByName}</span>
                        <Badge 
                          variant="outline"
                          className={`text-xs ${
                            comment.status === 'resolved' 
                              ? 'border-green-500 text-green-700' 
                              : 'border-blue-500 text-blue-700'
                          }`}
                        >
                          {comment.status}
                        </Badge>
                        {comment.priority && (
                          <Badge variant="outline" className="text-xs">
                            {comment.priority}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{comment.content}</p>
                      {comment.timecode && (
                        <p className="text-xs text-muted-foreground">
                          @ {comment.timecode}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {activeTab === 'markers' && (
          <div className="space-y-3">
            {markers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Bookmark className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No markers yet</p>
              </div>
            ) : (
              markers.map(marker => (
                <Card key={marker.id} className="p-3">
                  <div className="flex items-start gap-2">
                    <div 
                      className="w-3 h-3 rounded-full mt-1"
                      style={{ backgroundColor: marker.color }}
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium">{marker.name}</span>
                        {marker.persistAcrossVersions && (
                          <Badge variant="outline" className="text-xs">
                            Persistent
                          </Badge>
                        )}
                      </div>
                      {marker.description && (
                        <p className="text-sm text-muted-foreground mb-2">
                          {marker.description}
                        </p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>@ {marker.timecode}</span>
                        <Badge variant="outline" className="text-xs">
                          {marker.type}
                        </Badge>
                        {marker.workflow && (
                          <span className="capitalize">{marker.workflow}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="border-t border-border p-4 space-y-2">
        <Button className="w-full" onClick={() => setShowShareDialog(true)}>
          <Share2 className="w-4 h-4 mr-2" />
          Share Version
        </Button>
        <Button variant="outline" className="w-full" onClick={() => {
          toast.success(`Downloading ${version?.files.length || 0} file(s)`, {
            description: `${version?.name} — v${version?.versionNumber}`,
          });
        }}>
          <Download className="w-4 h-4 mr-2" />
          Download Files
        </Button>
        <Button className="w-full" onClick={() => setShowLinkAssetsDialog(true)}>
          <LinkIcon className="w-4 h-4 mr-2" />
          Link Assets
        </Button>
      </div>

      {/* Share Dialog */}
      <ShareLinkDialog
        isOpen={showShareDialog}
        onClose={() => setShowShareDialog(false)}
        versionId={version?.id || ''}
        versionName={version?.name || ''}
        projectId={asset?.id || ''}
        projectName={asset?.name || ''}
      />

      {/* Link Assets Dialog */}
      <LinkAssetsDialog
        isOpen={showLinkAssetsDialog}
        onClose={() => setShowLinkAssetsDialog(false)}
        versionId={version?.id || ''}
        versionName={version?.name || ''}
        existingAssetIds={linkedAssets}
        onLinked={loadLinkedAssets}
      />
    </div>
  );
}