import { useState } from 'react';
import { type FileVersion } from '../../lib/fileVersionsMockData';
import { VersionComparisonModal } from './VersionComparisonModal';
import { VisualVersionComparison } from './VisualVersionComparison';
import { LinkFilesToVersionDialog } from './LinkFilesToVersionDialog';
import { CreateVersionDialog, type NewVersion } from './CreateVersionDialog';
import { CheckCircle2, Clock, XCircle, FileText, Plus, GitCompare, MoreVertical, MessageSquare, Eye, Link as LinkIcon } from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import type { GoogleDriveFile } from '../../services/googleDriveService';
import { useAppStore } from '../../hooks/useAppStore';
import { useRBAC } from '../../hooks/useRBAC';
import { useAI } from '../../contexts/AIContext';
import { AITranscriptionPanel } from '../ai/AITranscriptionPanel';
import { AIVersionChangelog } from '../ai/AIVersionChangelog';

export function VersionHistory() {
  const { user } = useAuth();
  const { ctx } = useRBAC();
  const { versionFileVersions: versions, deliverables, projects, actions } = useAppStore('fileVersions', 'deliverables', 'projects');
  const { isFeatureEnabled } = useAI();
  const aiTranscriptionEnabled = isFeatureEnabled('subtitle_transcription');
  const aiChangelogEnabled = isFeatureEnabled('version_changelog');

  const [selectedVersions, setSelectedVersions] = useState<FileVersion[]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [showVisualComparison, setShowVisualComparison] = useState(false);
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [linkDialogVersion, setLinkDialogVersion] = useState<FileVersion | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newlyCreatedVersion, setNewlyCreatedVersion] = useState<NewVersion | null>(null);

  // Derive project context from available deliverables/projects
  const currentProjectId = deliverables[0]?.projectId || projects[0]?.id || '';
  const currentProjectName = projects.find(p => p.id === currentProjectId)?.name || 'Project';

  const handleVersionSelect = (version: FileVersion) => {
    if (selectedVersions.find(v => v.id === version.id)) {
      setSelectedVersions(selectedVersions.filter(v => v.id !== version.id));
    } else if (selectedVersions.length < 2) {
      setSelectedVersions([...selectedVersions, version]);
    } else {
      // Replace the first selected version
      setSelectedVersions([selectedVersions[1], version]);
    }
  };

  const handleCompare = () => {
    if (selectedVersions.length === 2) {
      setShowComparison(true);
    }
  };

  const handleVisualCompare = () => {
    if (selectedVersions.length === 2) {
      setShowVisualComparison(true);
    }
  };

  const getStatusColor = (status: FileVersion['status']) => {
    switch (status) {
      case 'approved':
        return 'bg-green-500';
      case 'review':
        return 'bg-yellow-500';
      case 'rejected':
        return 'bg-red-500';
      case 'draft':
        return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: FileVersion['status']) => {
    switch (status) {
      case 'approved':
        return <CheckCircle2 className="w-4 h-4" />;
      case 'review':
        return <Clock className="w-4 h-4" />;
      case 'rejected':
        return <XCircle className="w-4 h-4" />;
      case 'draft':
        return <FileText className="w-4 h-4" />;
    }
  };

  // Handle version creation - Step 1 of the workflow
  const handleVersionCreated = async (newVersion: NewVersion) => {
    if (!user) return;

    // Convert NewVersion to FileVersion for the list
    const newFileVersion: FileVersion = {
      id: newVersion.id,
      versionNumber: newVersion.versionNumber,
      fileName: newVersion.versionName,
      fileSize: '0 MB', // Will be updated when files are linked
      uploadedBy: newVersion.createdBy,
      uploadedAt: newVersion.createdAt,
      status: newVersion.status,
      comments: 0,
      changes: newVersion.description ? [newVersion.description] : [],
      fileUrl: '', // Will be updated when files are linked
    };

    // Add to versions list
    actions.addVersionFileVersion(newFileVersion);
    
    // Store the newly created version for the workflow
    setNewlyCreatedVersion(newVersion);
    
    // Close create dialog
    setShowCreateDialog(false);
    
    // Step 2: Automatically open Link Files dialog
    setLinkDialogVersion(newFileVersion);
    setShowLinkDialog(true);

    // Step 4: Send notifications to team members
    actions.addNotification({
      type: 'version',
      title: 'New version uploaded',
      message: `${newVersion.versionName} has been uploaded`,
      isImportant: false,
      projectId: currentProjectId,
      projectName: currentProjectName,
      relatedUser: { name: user.name },
    });
    actions.addActivity({
      type: 'version-upload',
      title: `${newVersion.versionName} uploaded`,
      description: `${user.name} uploaded ${newVersion.versionName}`,
      userId: user.id,
      userName: user.name,
      projectId: currentProjectId,
      projectName: currentProjectName,
    });
    toast.success(`Version "${newVersion.versionName}" created`);
  };

  // Handle files linked - Step 3 of the workflow
  const handleFilesLinked = async (files: GoogleDriveFile[]) => {
    if (!user || !linkDialogVersion || !newlyCreatedVersion) return;

    // Update the version with file information
    actions.setVersionFileVersions(versions.map(v => {
      if (v.id === linkDialogVersion.id) {
        return {
          ...v,
          fileSize: files.length > 0 ? `${files.length} file(s)` : v.fileSize,
          fileUrl: files.length > 0 ? files[0].webViewLink || '' : v.fileUrl,
        };
      }
      return v;
    }));

    // Send notification about files being linked
    actions.addNotification({
      type: 'version',
      title: 'Files linked to version',
      message: `${files.length} file(s) linked to ${linkDialogVersion.fileName}`,
      isImportant: false,
      projectId: currentProjectId,
      projectName: currentProjectName,
      relatedUser: { name: user.name },
    });
    toast.success(`${files.length} file(s) linked to version`);

    // Close dialog and clear state
    setShowLinkDialog(false);
    setLinkDialogVersion(null);
    setNewlyCreatedVersion(null);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border bg-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold">Version History</h2>
            <p className="text-muted-foreground mt-1">
              {versions.length} versions • Track changes and compare files
            </p>
          </div>
          {ctx.actions.canCreateVersion && (
            <Button
              onClick={() => setShowCreateDialog(true)}
            >
              <Plus className="w-4 h-4 mr-2" />
              Create New Version
            </Button>
          )}
        </div>

        {selectedVersions.length > 0 && (
          <div className="flex items-center gap-3 bg-primary/10 border border-primary/20 rounded-lg p-3">
            <div className="flex-1">
              <p className="text-sm font-medium">
                {selectedVersions.length} version{selectedVersions.length > 1 ? 's' : ''} selected
              </p>
              <p className="text-xs text-muted-foreground">
                {selectedVersions.length === 2
                  ? 'Click Compare to see differences'
                  : 'Select one more version to compare'}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedVersions([])}
            >
              Clear
            </Button>
            {selectedVersions.length === 2 && (
              <Button size="sm" onClick={handleCompare}>
                <GitCompare className="w-4 h-4 mr-2" />
                Compare
              </Button>
            )}
            {selectedVersions.length === 2 && (
              <Button size="sm" onClick={handleVisualCompare}>
                <GitCompare className="w-4 h-4 mr-2" />
                Visual Compare
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Version List */}
      <div className="flex-1 overflow-auto p-6">
        <div className="space-y-3">
          {versions.map((version, index) => {
            const isSelected = selectedVersions.find(v => v.id === version.id);
            const isLatest = index === 0;

            return (
              <Card
                key={version.id}
                className={`p-4 transition-all cursor-pointer ${
                  isSelected ? 'border-primary bg-primary/5' : 'hover:shadow-md'
                }`}
                onClick={() => handleVersionSelect(version)}
              >
                <div className="flex items-start gap-4">
                  {/* Checkbox */}
                  <div
                    className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-1 ${
                      isSelected
                        ? 'bg-primary border-primary'
                        : 'border-muted-foreground'
                    }`}
                  >
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-white" />}
                  </div>

                  {/* Version Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">
                          Version {version.versionNumber}
                        </h3>
                        {isLatest && (
                          <Badge variant="secondary">Latest</Badge>
                        )}
                        <Badge className={`${getStatusColor(version.status)} text-white`}>
                          {getStatusIcon(version.status)}
                          <span className="ml-1 capitalize">{version.status}</span>
                        </Badge>
                      </div>
                      <Button variant="ghost" size="sm" onClick={() => toast(`Version ${version.versionNumber} options`)}>
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </div>

                    <p className="text-sm text-muted-foreground mb-3 truncate">
                      {version.fileName}
                    </p>

                    <div className="grid grid-cols-4 gap-4 mb-3 text-sm">
                      <div>
                        <p className="text-muted-foreground">Uploaded by</p>
                        <p className="font-medium">{version.uploadedBy}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Date</p>
                        <p className="font-medium">
                          {new Date(version.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Size</p>
                        <p className="font-medium">{version.fileSize}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Comments</p>
                        <p className="font-medium flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          {version.comments}
                        </p>
                      </div>
                    </div>

                    {/* Changes */}
                    {version.changes && version.changes.length > 0 && (
                      <div className="bg-muted rounded-lg p-3 mb-3">
                        <p className="text-xs font-semibold mb-2">Changes in this version:</p>
                        <ul className="space-y-1">
                          {version.changes.slice(0, 2).map((change, idx) => (
                            <li key={idx} className="text-xs text-muted-foreground flex items-start gap-2">
                              <span className="text-primary mt-0.5">•</span>
                              <span>{change}</span>
                            </li>
                          ))}
                          {version.changes.length > 2 && (
                            <li className="text-xs text-primary">
                              +{version.changes.length - 2} more changes
                            </li>
                          )}
                        </ul>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 flex-wrap items-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          toast.info(`Viewing Version ${version.versionNumber}`, {
                            description: version.fileName,
                          });
                        }}
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        View
                      </Button>
                      {ctx.actions.canLinkAssets && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setLinkDialogVersion(version);
                            setShowLinkDialog(true);
                          }}
                        >
                          <LinkIcon className="w-4 h-4 mr-2" />
                          Link Files
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          toast.info(`${version.comments} comment(s) on Version ${version.versionNumber}`, {
                            description: 'Comments panel coming soon',
                          });
                        }}
                      >
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Comments ({version.comments})
                      </Button>
                      {/* AI Transcription button */}
                      {aiTranscriptionEnabled && (
                        <div onClick={e => e.stopPropagation()}>
                          <AITranscriptionPanel versionId={version.id} />
                        </div>
                      )}
                      {/* AI Changelog button */}
                      {aiChangelogEnabled && (
                        <div onClick={e => e.stopPropagation()}>
                          <AIVersionChangelog
                            versionId={version.id}
                            previousVersionId={index < versions.length - 1 ? versions[index + 1]?.id : undefined}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Comparison Modal */}
      {showComparison && selectedVersions.length === 2 && (
        <VersionComparisonModal
          onClose={() => setShowComparison(false)}
          initialVersionA={selectedVersions[0]}
          initialVersionB={selectedVersions[1]}
        />
      )}

      {/* Visual Comparison Modal */}
      {showVisualComparison && selectedVersions.length === 2 && (
        <VisualVersionComparison
          onClose={() => setShowVisualComparison(false)}
          versionA={selectedVersions[0]}
          versionB={selectedVersions[1]}
        />
      )}

      {/* Link Files to Version Dialog */}
      {showLinkDialog && (
        <LinkFilesToVersionDialog
          isOpen={showLinkDialog}
          onClose={() => {
            setShowLinkDialog(false);
            setLinkDialogVersion(null);
          }}
          projectId={currentProjectId}
          versionId={linkDialogVersion?.id || versions[0]?.id || 'version-1'}
          versionName={linkDialogVersion?.fileName || versions[0]?.fileName || 'Latest Version'}
          onFilesLinked={handleFilesLinked}
        />
      )}

      {/* Create Version Dialog */}
      {showCreateDialog && (
        <CreateVersionDialog
          isOpen={showCreateDialog}
          onClose={() => setShowCreateDialog(false)}
          projectId={currentProjectId}
          projectName={currentProjectName}
          latestVersionNumber={versions.length > 0 ? Math.max(...versions.map(v => v.versionNumber)) : 0}
          onVersionCreated={handleVersionCreated}
        />
      )}
    </div>
  );
}