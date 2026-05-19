import { useState, useEffect } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Checkbox } from '../ui/checkbox';
import { 
  FileVideo, 
  FileAudio, 
  FolderOpen, 
  ChevronRight,
  Search,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Link as LinkIcon
} from 'lucide-react';
import { googleDriveService, type GoogleDriveBrowseFile, type GoogleDriveFileForSelection } from '../../services/googleDriveService';

interface GoogleDriveFileBrowserProps {
  // Old API (for backward compatibility)
  projectId?: number;
  versionId?: number;
  userId?: number;
  onFileLinkSuccessful?: (file: any) => void;
  
  // New API (for multi-select mode)
  onFileSelect?: (file: GoogleDriveFileForSelection) => void;
  selectedFileIds?: string[];
  multiSelect?: boolean;
}

export function GoogleDriveFileBrowser({
  projectId,
  versionId,
  userId,
  onFileLinkSuccessful,
  onFileSelect,
  selectedFileIds = [],
  multiSelect = false,
}: GoogleDriveFileBrowserProps) {
  const [files, setFiles] = useState<GoogleDriveBrowseFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [linkingFileId, setLinkingFileId] = useState<string | null>(null);
  const [successFileId, setSuccessFileId] = useState<string | null>(null);

  useEffect(() => {
    if (userId) {
      loadFiles();
    }
  }, [userId]);

  const loadFiles = async (folderId?: string) => {
    if (!userId) return;
    
    setIsLoading(true);
    setError(null);
    try {
      const driveFiles = await googleDriveService.browseFiles(userId, folderId);
      setFiles(driveFiles);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load files');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLinkFile = async (file: GoogleDriveBrowseFile) => {
    if (!projectId || !versionId || !userId) return;
    
    setLinkingFileId(file.fileId);
    setError(null);
    try {
      const linkedFile = await googleDriveService.linkFile({
        projectId,
        versionId,
        googleDriveFileId: file.fileId,
        userId,
      });
      
      setSuccessFileId(file.fileId);
      setTimeout(() => setSuccessFileId(null), 3000);
      if (onFileLinkSuccessful) {
        onFileLinkSuccessful(linkedFile);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to link file');
    } finally {
      setLinkingFileId(null);
    }
  };

  const handleFileClick = (file: GoogleDriveBrowseFile) => {
    if (multiSelect && onFileSelect) {
      // Convert browse file to selection format (excluding folders)
      if (file.isFolder) return;
      
      const driveFile: GoogleDriveFileForSelection = {
        fileId: file.fileId,
        fileName: file.fileName,
        fileType: file.fileType as 'video' | 'audio' | 'image' | 'other', // Type cast to exclude 'folder'
        mimeType: file.mimeType || '',
        fileSize: file.fileSize || undefined,
        duration: file.duration || undefined,
        thumbnailUrl: file.thumbnailUrl || undefined,
        webViewLink: file.webViewLink || undefined,
        streamingUrl: file.streamingUrl,
        createdDate: file.createdDate || new Date().toISOString(),
      };
      onFileSelect(driveFile);
    }
  };

  const isFileSelected = (fileId: string) => {
    return selectedFileIds.includes(fileId);
  };

  const getFileIcon = (file: GoogleDriveBrowseFile) => {
    if (file.isFolder) return <FolderOpen className="w-5 h-5 text-yellow-600" />;
    if (file.fileType === 'video') return <FileVideo className="w-5 h-5 text-blue-600" />;
    if (file.fileType === 'audio') return <FileAudio className="w-5 h-5 text-purple-600" />;
    return <FileVideo className="w-5 h-5 text-gray-600" />;
  };

  const filteredFiles = files.filter(file =>
    file.fileName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const videoAndAudioFiles = filteredFiles.filter(
    file => file.fileType === 'video' || file.fileType === 'audio'
  );

  return (
    <Card className="p-6">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold">Browse Google Drive</h3>
            <Badge variant="outline" className="ml-2 text-xs">
              {videoAndAudioFiles.length} files
            </Badge>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-600 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {/* Files List */}
        <div className="border rounded-lg divide-y max-h-[500px] overflow-y-auto">
          {isLoading ? (
            <div className="p-12 text-center">
              <Loader2 className="w-8 h-8 mx-auto text-muted-foreground animate-spin mb-2" />
              <p className="text-sm text-muted-foreground">Loading files...</p>
            </div>
          ) : videoAndAudioFiles.length === 0 ? (
            <div className="p-12 text-center">
              <FileVideo className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-semibold mb-2">No Video or Audio Files Found</h3>
              <p className="text-sm text-muted-foreground">
                {searchQuery 
                  ? 'Try a different search term'
                  : 'Upload video or audio files to your Google Drive first'}
              </p>
            </div>
          ) : (
            videoAndAudioFiles.map((file) => (
              <div
                key={file.fileId}
                className="p-4 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {/* File Icon */}
                  <div className="flex-shrink-0">
                    {getFileIcon(file)}
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{file.fileName}</div>
                    <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="text-xs">
                        {file.fileType.toUpperCase()}
                      </Badge>
                      {file.fileSize && (
                        <span>{googleDriveService.formatFileSize(file.fileSize)}</span>
                      )}
                      {file.duration && (
                        <span>• {googleDriveService.formatDuration(file.duration)}</span>
                      )}
                    </div>
                  </div>

                  {/* Action Button */}
                  <div className="flex-shrink-0">
                    {multiSelect ? (
                      <Checkbox
                        checked={isFileSelected(file.fileId)}
                        onCheckedChange={() => handleFileClick(file)}
                      />
                    ) : successFileId === file.fileId ? (
                      <div className="flex items-center gap-2 text-green-600 text-sm">
                        <CheckCircle2 className="w-4 h-4" />
                        Linked!
                      </div>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => handleLinkFile(file)}
                        disabled={linkingFileId !== null}
                      >
                        {linkingFileId === file.fileId ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Linking...
                          </>
                        ) : (
                          <>
                            <LinkIcon className="w-4 h-4 mr-2" />
                            Link File
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Helper Text */}
        <div className="bg-muted/50 p-4 rounded-lg text-sm">
          <div className="font-medium mb-2">💡 Tip:</div>
          <p className="text-muted-foreground">
            Click "Link File" on any video or audio file to add it to your project. 
            The file will remain in Google Drive and stream directly when you play it.
          </p>
        </div>
      </div>
    </Card>
  );
}