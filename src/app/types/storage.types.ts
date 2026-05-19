export type StorageProvider = 'frame.io' | 'dropbox' | 'google-drive' | 'local';

export interface StorageConnection {
  id: string;
  provider: StorageProvider;
  accountName: string;
  accountEmail: string;
  isConnected: boolean;
  connectedAt: Date;
  lastSyncedAt?: Date;
  accessToken?: string;
}

export interface StorageAsset {
  id: string;
  name: string;
  type: 'video' | 'audio' | 'image' | 'document' | 'other';
  size: number;
  path: string;
  url: string;
  provider: StorageProvider;
  mimeType: string;
  
  // Media properties
  duration?: number;
  resolution?: string;
  frameRate?: number;
  codec?: string;
  bitrate?: number;
  
  // Metadata
  createdAt: Date;
  modifiedAt: Date;
  uploadedBy?: string;
  
  // Thumbnails
  thumbnailUrl?: string;
  previewUrl?: string;
  
  // Version linking
  linkedVersions: string[];
  tags: string[];
  
  // Storage specific
  storageId: string; // ID in the external storage system
  parentFolderId?: string;
  isFolder: boolean;
  
  // Sync status
  syncStatus: 'synced' | 'pending' | 'error';
  lastSyncedAt?: Date;
}

export interface AssetTag {
  id: string;
  name: string;
  color: string;
  description?: string;
  createdBy: string;
  createdAt: Date;
  usageCount: number;
  workflow?: string;
}

export interface AssetLinkage {
  id: string;
  versionId: string;
  assetId: string;
  linkType: 'primary' | 'reference' | 'proxy' | 'source';
  linkedBy: string;
  linkedAt: Date;
  notes?: string;
  timecodeIn?: string;
  timecodeOut?: string;
}

export interface StorageFolder {
  id: string;
  name: string;
  path: string;
  provider: StorageProvider;
  parentId?: string;
  assets: StorageAsset[];
  subfolders: StorageFolder[];
  createdAt: Date;
  modifiedAt: Date;
}

export interface UploadProgress {
  assetId: string;
  fileName: string;
  progress: number;
  status: 'pending' | 'uploading' | 'processing' | 'complete' | 'error';
  error?: string;
  bytesUploaded: number;
  totalBytes: number;
}

export interface LinkAssetRequest {
  versionId: string;
  assetIds: string[];
  linkType: 'primary' | 'reference' | 'proxy' | 'source';
  tags?: string[];
  notes?: string;
}

export interface BulkTagRequest {
  assetIds: string[];
  tags: string[];
  action: 'add' | 'remove' | 'replace';
}

export interface StorageSearchFilters {
  query?: string;
  provider?: StorageProvider[];
  type?: string[];
  tags?: string[];
  linkedToVersion?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  sizeRange?: {
    min: number;
    max: number;
  };
  hasLinkedVersions?: boolean;
}

export interface StorageStats {
  totalAssets: number;
  totalSize: number;
  assetsByType: Record<string, number>;
  assetsByProvider: Record<StorageProvider, number>;
  linkedAssets: number;
  unlinkedAssets: number;
  recentUploads: number;
}
