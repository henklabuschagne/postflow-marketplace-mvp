/**
 * Version Control Types for PostFlow
 * Handles asset versioning, branching, and comment/marker persistence
 */

export type AssetType = 'video' | 'audio' | 'subtitles' | 'combined';

export type VersionStatus = 'draft' | 'in-review' | 'approved' | 'archived';

export type VersionBranchType = 
  | 'editors-cut' 
  | 'producers-cut' 
  | 'directors-cut'
  | 'client-cut' 
  | 'final-cut'
  | 'custom';

export type StorageProvider = 'frame-io' | 'dropbox' | 'google-drive';

/**
 * Asset File - Reference to external storage
 */
export interface AssetFile {
  id: string;
  name: string;
  type: AssetType;
  size: number; // in bytes
  duration?: number; // in seconds (for video/audio)
  resolution?: string; // for video (e.g., "1920x1080")
  frameRate?: number; // for video (e.g., 24, 30)
  sampleRate?: number; // for audio (e.g., 48000)
  codec?: string;
  storageProvider: StorageProvider;
  storageUrl: string; // External URL to Frame.io, Dropbox, etc.
  storageFileId: string; // ID in the external storage system
  uploadedBy: string;
  uploadedAt: string;
}

/**
 * Asset Version - Specific version of an asset
 */
export interface AssetVersion {
  id: string;
  assetId: string; // Parent asset ID
  versionNumber: string; // e.g., "1.0", "2.1", "3.0"
  name: string; // e.g., "Editor's Cut v1", "Producer's Cut - Final"
  description?: string;
  branchType: VersionBranchType;
  status: VersionStatus;
  
  // Files associated with this version
  files: AssetFile[];
  
  // Version lineage
  parentVersionId?: string; // Version this branched from
  childVersionIds: string[]; // Versions that branched from this
  
  // Metadata
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  
  // Workflow tracking
  workflowStages: VersionWorkflowStage[];
  
  // Comments and markers
  totalComments: number;
  resolvedComments: number;
  totalMarkers: number;
  
  // Changes from parent
  changesSummary?: string;
  significantChanges?: VersionChange[];
}

/**
 * Version Workflow Stage - Track progress through workflows
 */
export interface VersionWorkflowStage {
  workflow: string; // 'editing', 'color', 'vfx', etc.
  status: 'pending' | 'in-progress' | 'completed' | 'approved';
  assignedTo?: string[];
  startedAt?: string;
  completedAt?: string;
  notes?: string;
}

/**
 * Version Change - Significant changes between versions
 */
export interface VersionChange {
  id: string;
  type: 'edit' | 'addition' | 'deletion' | 'modification';
  description: string;
  timecode?: string;
  workflow: string;
  changedBy: string;
  changedAt: string;
}

/**
 * Timeline Change Region — a span on the timeline where a change occurred
 * Used for visual side-by-side comparison
 */
export interface TimelineChangeRegion {
  id: string;
  type: 'edit' | 'addition' | 'deletion' | 'modification';
  workflow: string;
  description: string;
  /** Start position as a fraction of total duration (0–1) */
  startPosition: number;
  /** End position as a fraction of total duration (0–1) */
  endPosition: number;
  /** Human-readable timecodes */
  startTimecode: string;
  endTimecode: string;
  /** Which version side — 'a' means only in version A, 'b' only in B, 'both' means modified in both */
  side: 'a' | 'b' | 'both';
  changedBy: string;
  changedByName: string;
}

/**
 * Master Asset - Container for all versions
 */
export interface Asset {
  id: string;
  projectId: string;
  deliverableId: string;
  name: string;
  description?: string;
  type: 'sequence' | 'scene' | 'episode' | 'film';
  
  // All versions of this asset
  versions: AssetVersion[];
  currentVersionId: string; // Active version
  
  // Metadata
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  
  // Statistics
  totalVersions: number;
  totalComments: number;
  lastActivity: string;
}

/**
 * Version Comment - Comment tied to a specific version
 */
export interface VersionComment {
  id: string;
  assetId: string;
  versionId: string;
  parentCommentId?: string; // For threaded comments
  
  // Comment content
  content: string;
  timecode?: string;
  frame?: number;
  
  // Drawing/annotation data
  annotation?: {
    type: 'point' | 'rectangle' | 'arrow' | 'freehand';
    coordinates: number[];
    color: string;
  };
  
  // Metadata
  createdBy: string;
  createdByName: string;
  createdByAvatar?: string;
  createdAt: string;
  updatedAt?: string;
  
  // Status
  status: 'open' | 'resolved' | 'archived';
  resolvedBy?: string;
  resolvedAt?: string;
  
  // Workflow context
  workflow?: string;
  priority?: 'low' | 'medium' | 'high' | 'critical';
  
  // Version migration
  migratedFromVersionId?: string; // If comment was copied from another version
  migratedToVersionIds?: string[]; // If comment was copied to other versions
  isRelevantToCurrentVersion: boolean; // If comment still applies after version changes
}

/**
 * Timeline Marker - Visual marker on timeline
 */
export interface TimelineMarker {
  id: string;
  assetId: string;
  versionId: string;
  
  // Marker details
  name: string;
  description?: string;
  timecode: string;
  frame: number;
  color: string;
  
  // Marker type
  type: 'edit-point' | 'vfx-shot' | 'color-grade' | 'audio-cue' | 'chapter' | 'custom';
  workflow?: string;
  
  // Metadata
  createdBy: string;
  createdAt: string;
  
  // Version migration
  persistAcrossVersions: boolean; // If true, marker should carry to new versions
  migratedFromVersionId?: string;
}

/**
 * Version Comparison Result
 */
export interface VersionComparison {
  versionA: AssetVersion;
  versionB: AssetVersion;
  
  // File differences
  filesAdded: AssetFile[];
  filesRemoved: AssetFile[];
  filesModified: AssetFile[];
  
  // Comment differences
  commentsAdded: number;
  commentsResolved: number;
  commentsCarriedOver: number;
  
  // Marker differences
  markersAdded: TimelineMarker[];
  markersRemoved: TimelineMarker[];
  
  // Workflow differences
  workflowProgress: {
    workflow: string;
    statusA: string;
    statusB: string;
    changed: boolean;
  }[];
  
  // Timeline changes
  durationChange?: number; // in seconds
  significantEdits: VersionChange[];
}

/**
 * Version Migration Options
 */
export interface VersionMigrationOptions {
  // What to carry over to new version
  copyComments: boolean;
  copyUnresolvedCommentsOnly: boolean;
  copyMarkers: boolean;
  copyMarkersWithPersistFlag: boolean;
  
  // Timecode handling
  timecodeShiftEnabled: boolean;
  timecodeShiftAmount?: number; // in frames
  
  // Workflow handling
  resetWorkflowStages: boolean;
  carryWorkflowProgress: boolean;
}

/**
 * Version Branch Tree Node - For visualization
 */
export interface VersionTreeNode {
  version: AssetVersion;
  children: VersionTreeNode[];
  level: number;
  isActive: boolean;
  branchColor: string;
}