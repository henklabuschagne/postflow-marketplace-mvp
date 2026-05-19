import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  FileVideo, 
  GitBranch, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Download,
  Upload,
  FileText,
  MessageSquare,
  Bookmark,
  Eye,
  GitCommit,
  TrendingUp,
  ChevronRight,
  ChevronDown,
  Lock,
  Link as LinkIcon,
  Send,
} from 'lucide-react';
import { Asset, AssetVersion, type VersionStatus } from '../../types/versionControl.types';
import { useAppStore } from '../../hooks/useAppStore';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { VersionTreeVisualization } from './VersionTreeVisualization';
import { VersionComparisonView } from './VersionComparisonView';
import { VersionDetailsPanel } from './VersionDetailsPanel';
import { CreateVersionDialog, type NewVersion } from '../versions/CreateVersionDialog';
import { LinkFilesToVersionDialog } from '../versions/LinkFilesToVersionDialog';
import { useAuth } from '../../contexts/AuthContext';
import type { GoogleDriveFile } from '../../services/googleDriveService';
import { formatDistanceToNow, format } from 'date-fns';
import { toast } from 'sonner';
import { useRBAC } from '../../hooks/useRBAC';
import { DependencyGraphView } from './dependencies/DependencyGraphView';
import { onVersionUploaded } from '../../lib/workflowBridge';
import { VersionLockBanner } from '../approvals/VersionLockBanner';
import { WorkflowLockBanner } from '../approvals/WorkflowLockBanner';
import { CommentCarryForwardDialog } from '../comments/CommentCarryForwardDialog';
import { SubmitForReviewDialog } from '../approvals/SubmitForReviewDialog';

interface VersionControlViewProps {
  assetId?: string;
  deliverableId: string;
  deliverableName?: string;
}

type ViewMode = 'list' | 'tree' | 'comparison' | 'dependencies';

export function VersionControlView({ assetId, deliverableId, deliverableName }: VersionControlViewProps) {
  const { user } = useAuth();
  const { ctx } = useRBAC();
  const { versionControlAssets, workflowLocks, versions: unifiedVersions, shareLinks, actions, reads } = useAppStore('versionControlAssets', 'workflowLocks', 'versions', 'shareLinks');

  // Phase 5: Workflow locks and locked versions for this deliverable
  const deliverableWorkflowLocks = useMemo(
    () => workflowLocks.filter(l => l.deliverableId === deliverableId && l.isActive),
    [workflowLocks, deliverableId]
  );
  const lockedUnifiedVersions = useMemo(
    () => unifiedVersions.filter(v => v.deliverableId === deliverableId && v.isLocked),
    [unifiedVersions, deliverableId]
  );
  
  // Look up the asset for this deliverable from the store
  const defaultAsset = assetId 
    ? versionControlAssets.find(a => a.id === assetId)
    : reads.getVersionControlAssetByDeliverable(deliverableId);
    
  const [selectedAsset, setSelectedAssetLocal] = useState<Asset | undefined>(defaultAsset);
  const [selectedVersionId, setSelectedVersionId] = useState<string | undefined>(
    selectedAsset?.currentVersionId
  );
  const [viewMode, setViewMode] = useState<ViewMode>('tree');
  const [expandedVersions, setExpandedVersions] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  
  // Create version workflow state
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [newlyCreatedVersion, setNewlyCreatedVersion] = useState<NewVersion | null>(null);
  const [linkDialogVersionId, setLinkDialogVersionId] = useState<string | null>(null);

  // Phase 4 deferred: Comment carry-forward after version creation
  const [carryForwardState, setCarryForwardState] = useState<{
    fromVersionId: string;
    toVersionId: string;
    fromVersionName: string;
    toVersionName: string;
  } | null>(null);
  // Pending carry-forward info — activated after the link files dialog closes
  const pendingCarryForwardRef = useRef<typeof carryForwardState>(null);

  // Submit for Review dialog state
  const [reviewDialogVersion, setReviewDialogVersion] = useState<{
    name: string; number: number; workflow?: string;
  } | null>(null);

  // Derive project context
  const projectId = selectedAsset?.projectId || deliverableId;
  const projectName = deliverableName || 'Project';

  // Sync selectedAsset when store hydrates or deliverableId changes
  useEffect(() => {
    if (!selectedAsset && defaultAsset) {
      setSelectedAssetLocal(defaultAsset);
      setSelectedVersionId(defaultAsset.currentVersionId);
    }
  }, [defaultAsset]);

  // If no asset exists for this deliverable, auto-create a placeholder
  useEffect(() => {
    if (!selectedAsset && !defaultAsset && deliverableId) {
      const now = new Date().toISOString();
      const newAsset: Asset = {
        id: `asset-${deliverableId}`,
        projectId: '',
        deliverableId,
        name: deliverableName || 'Untitled Deliverable',
        description: '',
        type: 'episode',
        currentVersionId: '',
        versions: [],
        createdBy: user?.id || '',
        createdAt: now,
        updatedAt: now,
        totalVersions: 0,
        totalComments: 0,
        lastActivity: now,
      };
      actions.createVersionControlAsset(newAsset);
      setSelectedAssetLocal(newAsset);
    }
  }, [selectedAsset, defaultAsset, deliverableId, deliverableName]);

  const selectedVersion = useMemo(() => {
    return selectedAsset?.versions.find(v => v.id === selectedVersionId);
  }, [selectedAsset, selectedVersionId]);

  // Filter versions by search
  const filteredVersions = useMemo(() => {
    if (!selectedAsset) return [];
    if (!searchQuery.trim()) return selectedAsset.versions;

    const query = searchQuery.toLowerCase();
    return selectedAsset.versions.filter(v =>
      v.name.toLowerCase().includes(query) ||
      v.versionNumber.toLowerCase().includes(query) ||
      v.description?.toLowerCase().includes(query) ||
      v.branchType.toLowerCase().includes(query)
    );
  }, [selectedAsset, searchQuery]);

  // Sort versions by creation date (newest first)
  const sortedVersions = useMemo(() => {
    return [...filteredVersions].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [filteredVersions]);

  const toggleVersionExpanded = (versionId: string) => {
    const newExpanded = new Set(expandedVersions);
    if (newExpanded.has(versionId)) {
      newExpanded.delete(versionId);
    } else {
      newExpanded.add(versionId);
    }
    setExpandedVersions(newExpanded);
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
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getBranchTypeColor = (branchType: AssetVersion['branchType']) => {
    switch (branchType) {
      case 'editors-cut':
        return 'bg-blue-500';
      case 'producers-cut':
        return 'bg-purple-500';
      case 'directors-cut':
        return 'bg-pink-500';
      case 'client-cut':
        return 'bg-orange-500';
      case 'final-cut':
        return 'bg-green-500';
      default:
        return 'bg-gray-500';
    }
  };

  const formatBranchType = (branchType: string) => {
    return branchType
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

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

  // Handle version creation - Step 1 of the workflow
  const handleVersionCreated = async (newVersion: NewVersion) => {
    if (!user || !selectedAsset) return;

    // Create new AssetVersion from NewVersion
    const newAssetVersion: AssetVersion = {
      id: newVersion.id,
      assetId: selectedAsset.id,
      versionNumber: `v${newVersion.versionNumber}`,
      name: newVersion.versionName,
      description: newVersion.description,
      createdAt: newVersion.createdAt,
      createdBy: user.id,
      updatedAt: newVersion.createdAt,
      status: toVersionStatus(newVersion.status),
      branchType: 'editors-cut',
      parentVersionId: selectedAsset.currentVersionId,
      childVersionIds: [],
      files: [],
      totalComments: 0,
      resolvedComments: 0,
      totalMarkers: 0,
      workflowStages: [],
      significantChanges: [],
    };

    // Add to asset versions
    setSelectedAsset(prev => prev ? {
      ...prev,
      versions: [newAssetVersion, ...prev.versions],
      totalVersions: prev.totalVersions + 1,
    } : prev);

    // Store for linking workflow
    setNewlyCreatedVersion(newVersion);
    setLinkDialogVersionId(newVersion.id);

    // Close create dialog
    setShowCreateDialog(false);

    // Step 2: Auto-open link files dialog
    setShowLinkDialog(true);

    // Step 4: Send notifications via the store
    actions.addNotification({
      type: 'version',
      title: 'New version uploaded',
      message: `${newVersion.versionName} has been uploaded for ${deliverableName || 'deliverable'}`,
      isImportant: false,
      projectId: deliverableId,
      deliverableId: deliverableId,
      deliverableName: deliverableName,
      relatedUser: { name: user.name },
    });
    actions.addActivity({
      type: 'version-upload',
      title: `${newVersion.versionName} uploaded`,
      description: `${user.name} uploaded ${newVersion.versionName} for ${deliverableName || 'deliverable'}`,
      userId: user.id,
      userName: user.name,
      projectId: deliverableId,
      deliverableId: deliverableId,
      deliverableName: deliverableName,
    });
    toast.success(`Version "${newVersion.versionName}" created`);

    // Phase 2: Trigger dependency cascade if this version supersedes a previous one
    const previousVersionId = selectedAsset.currentVersionId || undefined;
    onVersionUploaded(
      newVersion.id,
      previousVersionId,
      deliverableId,
      newVersion.workflow || 'editing',
      deliverableName || selectedAsset.name,
      user.name,
      selectedAsset.projectId || undefined
    );

    // Phase 4 deferred: Set up comment carry-forward state
    if (previousVersionId) {
      pendingCarryForwardRef.current = {
        fromVersionId: previousVersionId,
        toVersionId: newVersion.id,
        fromVersionName: selectedAsset.versions.find(v => v.id === previousVersionId)?.name || 'Previous Version',
        toVersionName: newVersion.versionName,
      };
    }
  };

  // Handle files linked - Step 3 of the workflow
  const handleFilesLinked = async (files: GoogleDriveFile[]) => {
    if (!user || !linkDialogVersionId || !newlyCreatedVersion) return;

    // Update the version with files
    setSelectedAsset(prev => prev ? {
      ...prev,
      versions: prev.versions.map(v => {
        if (v.id === linkDialogVersionId) {
          return {
            ...v,
            files: files.map(f => ({
              id: f.id,
              name: f.name,
              type: f.mimeType,
              size: parseInt(f.size) || 0,
              storageProvider: 'Google Drive',
              url: f.webViewLink || '',
            })),
          };
        }
        return v;
      }),
    } : prev);

    // Send notification via the store
    actions.addNotification({
      type: 'version',
      title: 'Files linked to version',
      message: `${files.length} file(s) linked to ${newlyCreatedVersion.versionName}`,
      isImportant: false,
      projectId: deliverableId,
      deliverableId: deliverableId,
      deliverableName: deliverableName,
      relatedUser: { name: user.name },
    });
    toast.success(`${files.length} file(s) linked to version`);

    // Close the link dialog before showing carry-forward
    setShowLinkDialog(false);
    setLinkDialogVersionId(null);
    setNewlyCreatedVersion(null);

    // Phase 4 deferred: Activate comment carry-forward if pending
    if (pendingCarryForwardRef.current) {
      setCarryForwardState(pendingCarryForwardRef.current);
      pendingCarryForwardRef.current = null;
    }
  };

  // Wrap setter to persist changes to the store
  const setSelectedAsset = (updater: Asset | undefined | ((prev: Asset | undefined) => Asset | undefined)) => {
    setSelectedAssetLocal(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next && next.id) {
        actions.updateVersionControlAsset(next.id, next);
      }
      return next;
    });
  };

  if (!selectedAsset) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-muted-foreground">Asset not found</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background w-full">
      {/* Header */}
      <div className="border-b border-border bg-card px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted-foreground">
              {selectedAsset.totalVersions} versions • {selectedAsset.totalComments} total comments • 
              Last updated {formatDistanceToNow(new Date(selectedAsset.lastActivity), { addSuffix: true })}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {ctx.actions.canCreateVersion && (
              <Button 
                variant="outline"
                onClick={() => {
                  setShowCreateDialog(true);
                }}
              >
                <Upload className="w-4 h-4 mr-2" />
                New Version
              </Button>
            )}
            <Button variant="outline" onClick={() => toast.success('Export initiated')}>
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* View Mode Tabs */}
        <div className="flex items-center gap-2 mt-4">
          <Button
            variant={viewMode === 'tree' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('tree')}
          >
            <GitBranch className="w-4 h-4 mr-2" />
            Version Tree
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
          >
            <FileText className="w-4 h-4 mr-2" />
            List View
          </Button>
          <Button
            variant={viewMode === 'comparison' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('comparison')}
          >
            <TrendingUp className="w-4 h-4 mr-2" />
            Compare
          </Button>
          <Button
            variant={viewMode === 'dependencies' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('dependencies')}
          >
            <GitCommit className="w-4 h-4 mr-2" />
            Dependencies
          </Button>

          <div className="flex-1" />

          {/* Search */}
          <Input
            type="text"
            placeholder="Search versions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-64"
          />
        </div>
      </div>

      {/* Phase 5: Lock Banners */}
      {(deliverableWorkflowLocks.length > 0 || lockedUnifiedVersions.length > 0) && (
        <div className="px-6 py-3 space-y-2 border-b border-border bg-card">
          {deliverableWorkflowLocks.map(lock => (
            <WorkflowLockBanner
              key={lock.id}
              lock={lock}
              canUnlock={ctx.isOrgAdmin}
              onUnlock={async () => {
                await actions.unlockWorkflow(deliverableId, lock.workflowType);
                toast.success('Workflow unlocked');
              }}
            />
          ))}
          {lockedUnifiedVersions.map(v => (
            <VersionLockBanner
              key={v.id}
              version={v}
              canUnlock={ctx.isOrgAdmin}
              onUnlock={async () => {
                await actions.unlockVersion(v.id);
                toast.success('Version unlocked');
              }}
            />
          ))}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-hidden flex">
        {viewMode === 'comparison' ? (
          /* Comparison takes full width — no side panel, owns its own version selection */
          <VersionComparisonView
            asset={selectedAsset}
          />
        ) : (
          <>
            {/* Main Content Area */}
            <div className="flex-1 overflow-y-auto p-6">
              {viewMode === 'list' && (
                <div className="space-y-4">
                  {sortedVersions.map(version => {
                    const isExpanded = expandedVersions.has(version.id);
                    const isSelected = version.id === selectedVersionId;
                    const isCurrent = version.id === selectedAsset.currentVersionId;

                    return (
                      <Card 
                        key={version.id}
                        className={`p-4 cursor-pointer transition-all ${
                          isSelected 
                            ? 'ring-2 ring-primary bg-accent/50' 
                            : 'hover:bg-accent/30'
                        }`}
                        onClick={() => setSelectedVersionId(version.id)}
                      >
                        <div className="flex items-start gap-4">
                          {/* Branch Indicator */}
                          <div className="flex flex-col items-center">
                            <div className={`w-3 h-3 rounded-full ${getBranchTypeColor(version.branchType)}`} />
                            {version.childVersionIds.length > 0 && (
                              <div className="w-0.5 h-12 bg-border mt-2" />
                            )}
                          </div>

                          {/* Version Info */}
                          <div className="flex-1">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <h3 className="font-semibold text-lg">{version.name}</h3>
                                  <Badge variant="outline" className="text-xs">
                                    v{version.versionNumber}
                                  </Badge>
                                  <Badge className={getStatusColor(version.status)}>
                                    {version.status}
                                  </Badge>
                                  {isCurrent && (
                                    <Badge className="bg-primary text-primary-foreground">
                                      <Eye className="w-3 h-3 mr-1" />
                                      Current
                                    </Badge>
                                  )}
                                  {/* Phase 7: Share link indicator */}
                                  {(() => {
                                    const shareLinkCount = reads.getShareLinksForVersion(version.id).length;
                                    return shareLinkCount > 0 ? (
                                      <Badge variant="outline" className="gap-1 text-blue-600 border-blue-300 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-800">
                                        <LinkIcon className="w-3 h-3" />
                                        {shareLinkCount} shared
                                      </Badge>
                                    ) : null;
                                  })()}
                                </div>

                                {version.description && (
                                  <p className="text-sm text-muted-foreground mb-3">
                                    {version.description}
                                  </p>
                                )}

                                {/* Metadata Row */}
                                <div className="flex items-center gap-6 text-sm text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <GitCommit className="w-4 h-4" />
                                    {formatBranchType(version.branchType)}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Clock className="w-4 h-4" />
                                    {format(new Date(version.createdAt), 'MMM d, yyyy')}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <MessageSquare className="w-4 h-4" />
                                    {version.totalComments} comments ({version.resolvedComments} resolved)
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Bookmark className="w-4 h-4" />
                                    {version.totalMarkers} markers
                                  </div>
                                </div>

                                {/* Workflow Progress */}
                                <div className="mt-3 flex items-center gap-2 flex-wrap">
                                  {version.workflowStages.map(stage => (
                                    <Badge 
                                      key={stage.workflow}
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      {stage.workflow}: {stage.status}
                                      {stage.status === 'completed' && (
                                        <CheckCircle className="w-3 h-3 ml-1 text-green-500" />
                                      )}
                                      {stage.status === 'in-progress' && (
                                        <Clock className="w-3 h-3 ml-1 text-blue-500" />
                                      )}
                                    </Badge>
                                  ))}
                                </div>

                                {/* Expand/Collapse Details */}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="mt-3"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleVersionExpanded(version.id);
                                  }}
                                >
                                  {isExpanded ? (
                                    <>
                                      <ChevronDown className="w-4 h-4 mr-1" />
                                      Hide Details
                                    </>
                                  ) : (
                                    <>
                                      <ChevronRight className="w-4 h-4 mr-1" />
                                      Show Details
                                    </>
                                  )}
                                </Button>

                                {/* Expanded Details */}
                                {isExpanded && (
                                  <div className="mt-4 space-y-4 border-t border-border pt-4">
                                    {/* Files */}
                                    <div>
                                      <h4 className="font-medium mb-2">Files ({version.files.length})</h4>
                                      <div className="space-y-2">
                                        {version.files.map(file => (
                                          <div 
                                            key={file.id}
                                            className="flex items-center justify-between p-2 bg-accent/50 rounded"
                                          >
                                            <div className="flex items-center gap-2">
                                              <FileVideo className="w-4 h-4 text-muted-foreground" />
                                              <div>
                                                <p className="text-sm font-medium">{file.name}</p>
                                                <p className="text-xs text-muted-foreground">
                                                  {file.type} • {formatFileSize(file.size)}
                                                  {file.duration && ` • ${formatDuration(file.duration)}`}
                                                  {file.resolution && ` • ${file.resolution}`}
                                                </p>
                                              </div>
                                            </div>
                                            <Badge variant="outline" className="text-xs">
                                              {file.storageProvider}
                                            </Badge>
                                          </div>
                                        ))}
                                      </div>
                                    </div>

                                    {/* Significant Changes */}
                                    {version.significantChanges && version.significantChanges.length > 0 && (
                                      <div>
                                        <h4 className="font-medium mb-2">
                                          Significant Changes ({version.significantChanges.length})
                                        </h4>
                                        <div className="space-y-2">
                                          {version.significantChanges.map(change => (
                                            <div 
                                              key={change.id}
                                              className="flex items-start gap-2 p-2 bg-accent/50 rounded text-sm"
                                            >
                                              <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5" />
                                              <div className="flex-1">
                                                <p className="font-medium">{change.description}</p>
                                                {change.timecode && (
                                                  <p className="text-xs text-muted-foreground">
                                                    @ {change.timecode} • {change.workflow}
                                                  </p>
                                                )}
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Actions */}
                              <div className="flex flex-col gap-2 ml-4">
                                {version.status !== 'approved' && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setReviewDialogVersion({
                                        name: version.name,
                                        number: parseInt(version.versionNumber) || 1,
                                        workflow: version.workflowStages[0]?.workflow,
                                      });
                                    }}
                                  >
                                    <Send className="w-3.5 h-3.5 mr-1.5" />
                                    Submit for Review
                                  </Button>
                                )}
                                {!isCurrent && (
                                  <Button size="sm" variant="ghost" onClick={() => toast.success('Version set as current')}>
                                    Set as Current
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}

              {viewMode === 'tree' && (
                <VersionTreeVisualization
                  asset={selectedAsset}
                  selectedVersionId={selectedVersionId}
                  onVersionSelect={setSelectedVersionId}
                />
              )}

              {viewMode === 'dependencies' && (
                <DependencyGraphView
                  deliverableId={deliverableId}
                />
              )}
            </div>

            {/* Side Panel */}
            {selectedVersion && (
              <div className="w-96 border-l border-border overflow-y-auto">
                <VersionDetailsPanel
                  version={selectedVersion}
                  asset={selectedAsset}
                  onClose={() => setSelectedVersionId(undefined)}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Version Dialog */}
      {showCreateDialog && selectedAsset && (
        <CreateVersionDialog
          isOpen={showCreateDialog}
          onClose={() => setShowCreateDialog(false)}
          projectId={deliverableId}
          projectName={deliverableName || selectedAsset.name}
          latestVersionNumber={selectedAsset.totalVersions}
          onVersionCreated={handleVersionCreated}
        />
      )}

      {/* Link Files Dialog */}
      {showLinkDialog && linkDialogVersionId && (
        <LinkFilesToVersionDialog
          isOpen={showLinkDialog}
          onClose={() => {
            setShowLinkDialog(false);
            setLinkDialogVersionId(null);
            setNewlyCreatedVersion(null);
            // Phase 4 deferred: Activate carry-forward if pending (user skipped linking)
            if (pendingCarryForwardRef.current) {
              setCarryForwardState(pendingCarryForwardRef.current);
              pendingCarryForwardRef.current = null;
            }
          }}
          projectId={deliverableId}
          versionId={linkDialogVersionId}
          versionName={newlyCreatedVersion?.versionName || 'New Version'}
          onFilesLinked={handleFilesLinked}
        />
      )}

      {/* Comment Carry-Forward Dialog */}
      {carryForwardState && (
        <CommentCarryForwardDialog
          fromVersionId={carryForwardState.fromVersionId}
          toVersionId={carryForwardState.toVersionId}
          fromVersionName={carryForwardState.fromVersionName}
          toVersionName={carryForwardState.toVersionName}
          onClose={() => setCarryForwardState(null)}
          onComplete={(count) => {
            if (count > 0) {
              toast.success(`${count} comment(s) carried forward to ${carryForwardState.toVersionName}`);
            }
            setCarryForwardState(null);
          }}
        />
      )}

      {/* Submit for Review Dialog */}
      {reviewDialogVersion && (
        <SubmitForReviewDialog
          open={!!reviewDialogVersion}
          onOpenChange={(open) => { if (!open) setReviewDialogVersion(null); }}
          versionName={reviewDialogVersion.name}
          versionNumber={reviewDialogVersion.number}
          projectId={projectId}
          projectName={projectName}
          deliverableId={deliverableId}
          deliverableName={deliverableName || 'Deliverable'}
          workflow={reviewDialogVersion.workflow}
          source={{ type: 'workspace' }}
        />
      )}
    </div>
  );
}

/** Map CreateVersionDialog statuses → versionControl.types VersionStatus */
const toVersionStatus = (s: string): VersionStatus => {
  const map: Record<string, VersionStatus> = {
    draft: 'draft',
    review: 'in-review',
    approved: 'approved',
    rejected: 'archived',   // closest equivalent
  };
  return map[s] ?? 'draft';
};