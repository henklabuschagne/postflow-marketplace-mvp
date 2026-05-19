export type AssetCategory = 
  | 'video'
  | 'audio'
  | 'image'
  | 'document'
  | 'subtitle'
  | 'project-file'
  | 'reference'
  | 'other';

export type AssetSource = 
  | 'internal'      // PostFlow internal storage
  | 'google-drive'
  | 'dropbox'
  | 'frame-io'
  | 'box'
  | 'onedrive';

export interface AssetTag {
  id: string;
  name: string;
  color: string;
  createdBy: string;
  createdAt: string;
}

export interface AssetFolder {
  id: string;
  name: string;
  parentId: string | null;  // null for root folders
  deliverableId: string;
  path: string;             // e.g., "/Footage/B-Roll"
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  
  // Counts
  assetCount: number;
  folderCount: number;
  totalSize: number;        // bytes
}

export interface Asset {
  id: string;
  name: string;
  folderId: string | null;  // null for root-level assets
  deliverableId: string;
  
  // File info
  filename: string;
  fileExtension: string;
  fileSize: number;          // bytes
  mimeType: string;
  
  // Categorization
  category: AssetCategory;   // Auto-detected from file type
  tags: string[];            // Tag IDs
  
  // Storage
  source: AssetSource;
  sourceFileId?: string;     // ID in external storage system
  sourcePath?: string;       // Path in external storage
  internalPath?: string;     // Path in PostFlow storage
  thumbnailUrl?: string;
  
  // Metadata
  uploadedBy: string;
  uploadedAt: string;
  lastModified: string;
  version: number;
  
  // Media-specific metadata
  duration?: number;         // For video/audio (seconds)
  dimensions?: {
    width: number;
    height: number;
  };
  frameRate?: number;        // For video
  codec?: string;
  bitrate?: number;
  
  // Workflow
  status: 'uploading' | 'processing' | 'ready' | 'error';
  isArchived: boolean;
  
  // Collaboration
  description?: string;
  notes?: string;
  linkedVersions?: string[]; // Version IDs this asset is used in
}

export interface AssetUpload {
  id: string;
  file: File;
  progress: number;          // 0-100
  status: 'pending' | 'uploading' | 'processing' | 'complete' | 'error';
  error?: string;
  folderId: string | null;
  tags: string[];
}

export interface AssetFilterOptions {
  categories?: AssetCategory[];
  tags?: string[];
  sources?: AssetSource[];
  uploadedBy?: string[];
  dateRange?: {
    start: string;
    end: string;
  };
  searchQuery?: string;
  folderId?: string | null;  // null means root, undefined means all
  includeArchived?: boolean;
}

export interface AssetStats {
  totalAssets: number;
  totalSize: number;
  byCategory: Record<AssetCategory, number>;
  bySource: Record<AssetSource, number>;
  recentUploads: number;     // Last 7 days
}

// File type to category mapping
export const FILE_TYPE_CATEGORIES: Record<string, AssetCategory> = {
  // Video
  'mp4': 'video',
  'mov': 'video',
  'avi': 'video',
  'mkv': 'video',
  'webm': 'video',
  'flv': 'video',
  'wmv': 'video',
  'mxf': 'video',
  'prores': 'video',
  
  // Audio
  'mp3': 'audio',
  'wav': 'audio',
  'aac': 'audio',
  'flac': 'audio',
  'ogg': 'audio',
  'm4a': 'audio',
  'aiff': 'audio',
  'wma': 'audio',
  
  // Images
  'jpg': 'image',
  'jpeg': 'image',
  'png': 'image',
  'gif': 'image',
  'bmp': 'image',
  'tiff': 'image',
  'tif': 'image',
  'svg': 'image',
  'webp': 'image',
  'psd': 'image',
  'ai': 'image',
  
  // Documents
  'pdf': 'document',
  'doc': 'document',
  'docx': 'document',
  'txt': 'document',
  'rtf': 'document',
  'xls': 'document',
  'xlsx': 'document',
  'ppt': 'document',
  'pptx': 'document',
  
  // Subtitles
  'srt': 'subtitle',
  'vtt': 'subtitle',
  'ass': 'subtitle',
  'ssa': 'subtitle',
  'sub': 'subtitle',
  
  // Project Files
  'prproj': 'project-file',
  'aep': 'project-file',
  'fcp': 'project-file',
  'drp': 'project-file',
  'blend': 'project-file',
  'ptx': 'project-file',
  'sesx': 'project-file',
};

export function getCategoryFromFilename(filename: string): AssetCategory {
  const extension = filename.split('.').pop()?.toLowerCase();
  if (!extension) return 'other';
  return FILE_TYPE_CATEGORIES[extension] || 'other';
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}
