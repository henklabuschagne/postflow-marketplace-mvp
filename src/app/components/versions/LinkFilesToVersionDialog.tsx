import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Alert, AlertDescription } from '../ui/alert';
import { X, CheckCircle2, Loader2, FileVideo, FileAudio, Info } from 'lucide-react';
import { GoogleDriveFileBrowser } from '../player/GoogleDriveFileBrowser';
import { googleDriveService, type GoogleDriveFile, type GoogleDriveFileForSelection } from '../../services/googleDriveService';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';

interface LinkFilesToVersionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  versionId: string;
  versionName: string;
  onFilesLinked?: (files: GoogleDriveFile[]) => void;
}

export function LinkFilesToVersionDialog({
  isOpen,
  onClose,
  projectId,
  versionId,
  versionName,
  onFilesLinked,
}: LinkFilesToVersionDialogProps) {
  const { user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [selectedFiles, setSelectedFiles] = useState<GoogleDriveFileForSelection[]>([]);
  const [isLinking, setIsLinking] = useState(false);

  useEffect(() => {
    if (isOpen && user) {
      checkConnection();
    }
  }, [isOpen, user]);

  const checkConnection = async () => {
    if (!user) return;

    setIsChecking(true);
    try {
      const connected = await googleDriveService.isConnected(user.id);
      setIsConnected(connected);
    } catch (error) {
      console.error('Failed to check connection:', error);
    } finally {
      setIsChecking(false);
    }
  };

  const handleConnect = async () => {
    if (!user) {
      toast.error('Please log in to connect Google Drive');
      return;
    }

    try {
      await googleDriveService.connect(user.id);
      // The OAuth flow will redirect
    } catch (error) {
      console.error('Failed to connect:', error);
      toast.error('Failed to start connection');
    }
  };

  const handleFileSelect = (file: GoogleDriveFileForSelection) => {
    setSelectedFiles((prev) => {
      const exists = prev.find((f) => f.fileId === file.fileId);
      if (exists) {
        return prev.filter((f) => f.fileId !== file.fileId);
      }
      return [...prev, file];
    });
  };

  const handleLinkFiles = async () => {
    if (!user || selectedFiles.length === 0) return;

    setIsLinking(true);
    try {
      const linkedFiles: GoogleDriveFile[] = [];

      for (const file of selectedFiles) {
        const linkedFile = await googleDriveService.linkFile({
          projectId: parseInt(projectId),
          versionId: parseInt(versionId),
          googleDriveFileId: file.fileId,
          userId: user.id,
        });
        linkedFiles.push(linkedFile);
      }

      toast.success('Files linked successfully', {
        description: `${linkedFiles.length} file(s) linked to ${versionName}`,
      });

      if (onFilesLinked) {
        onFilesLinked(linkedFiles);
      }

      setSelectedFiles([]);
      onClose();
    } catch (error) {
      console.error('Failed to link files:', error);
      toast.error('Failed to link files', {
        description: 'Please try again or contact support',
      });
    } finally {
      setIsLinking(false);
    }
  };

  const handleRemoveFile = (fileId: string) => {
    setSelectedFiles((prev) => prev.filter((f) => f.fileId !== fileId));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Link Files to {versionName}</DialogTitle>
          <DialogDescription>
            Select video or audio files from Google Drive to link to this version
          </DialogDescription>
        </DialogHeader>

        {isChecking ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : !isConnected ? (
          <div className="py-12">
            <Alert>
              <Info className="w-4 h-4" />
              <AlertDescription>
                You need to connect your Google Drive account first to browse and link files.
              </AlertDescription>
            </Alert>
            <div className="flex justify-center mt-6">
              <Button onClick={handleConnect} size="lg">
                Connect Google Drive
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Selected Files Preview */}
            {selectedFiles.length > 0 && (
              <div className="border border-border rounded-lg p-4 bg-card">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-medium">
                    Selected Files ({selectedFiles.length})
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedFiles([])}
                  >
                    Clear All
                  </Button>
                </div>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {selectedFiles.map((file) => {
                    const Icon = file.fileType === 'video' ? FileVideo : FileAudio;
                    return (
                      <div
                        key={file.fileId}
                        className="flex items-center justify-between gap-2 p-2 rounded bg-accent/50"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <Icon className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
                          <span className="text-sm truncate">{file.fileName}</span>
                          {file.duration && (
                            <Badge variant="outline" className="text-xs">
                              {Math.floor(file.duration / 60)}:
                              {(file.duration % 60).toString().padStart(2, '0')}
                            </Badge>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveFile(file.fileId)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* File Browser */}
            <div className="flex-1 min-h-0 border border-border rounded-lg overflow-hidden">
              <GoogleDriveFileBrowser
                onFileSelect={handleFileSelect}
                selectedFileIds={selectedFiles.map((f) => f.fileId)}
                multiSelect={true}
              />
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground">
                {selectedFiles.length > 0
                  ? `${selectedFiles.length} file(s) selected`
                  : 'Select files from Google Drive'}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" onClick={onClose} disabled={isLinking}>
                  Cancel
                </Button>
                <Button
                  onClick={handleLinkFiles}
                  disabled={selectedFiles.length === 0 || isLinking}
                >
                  {isLinking ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Linking...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 mr-2" />
                      Link {selectedFiles.length} File{selectedFiles.length !== 1 ? 's' : ''}
                    </>
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}