/**
 * Unified Version Types for PostFlow
 *
 * Phase 0 — Schema Unification
 * Replaces three fragmented version models:
 *   - WorkspaceFileVersion  (lib/projectWorkspaceMockData.ts)
 *   - VersionFileVersion    (lib/fileVersionsMockData.ts)
 *   - AssetVersion           (types/versionControl.types.ts)
 *
 * Every version in the system uses this single type.
 * The VersionControl Asset container is replaced by computed views
 * (versions grouped by deliverableId).
 */

// ─── Re-export supporting types that remain unchanged ──────────────

export type { VersionWorkflowStage, VersionChange, TimelineChangeRegion } from './versionControl.types';

// ─── Core Types ────────────────────────────────────────────────────

export type VersionStatus = 'draft' | 'in-review' | 'approved' | 'rejected' | 'archived' | 'outdated';

export type VersionBranchType =
  | 'main'
  | 'editors-cut'
  | 'directors-cut'
  | 'producers-cut'
  | 'client-cut'
  | 'custom';

export type ProcessingStatus = 'uploaded' | 'processing' | 'ready' | 'failed';

export type StorageProvider = 'google-drive' | 'dropbox' | 'frame-io' | 's3' | 'local';

// ─── Unified Version ───────────────────────────────────────────────

export interface UnifiedVersion {
  id: string;
  deliverableId: string;
  projectId: string;

  // ── Core version info ──
  versionNumber: number;
  name: string;                      // display name e.g. "Director's Cut v3"
  description?: string;

  // ── File info ──
  fileName: string;
  fileSize: string;                  // human-readable e.g. "24.5 GB"
  fileUrl?: string;                  // playback / download URL
  thumbnailUrl?: string;

  // ── Technical metadata ──
  duration?: string;                 // human-readable e.g. "05:20:15"
  resolution?: string;               // e.g. "4096x2160"
  frameRate?: number;                 // e.g. 23.976
  codec?: string;                     // e.g. "ProRes 422 HQ"
  bitrate?: string;                   // e.g. "880 Mbps"
  checksum?: string;                  // SHA256 for deduplication + approval binding

  // ── Storage ──
  storageProvider?: StorageProvider;
  storagePath?: string;
  storageFileId?: string;

  // ── Processing pipeline (models backend state) ──
  processingStatus: ProcessingStatus;
  proxyPath?: string;
  thumbnailPaths?: string[];
  waveformData?: string;

  // ── Status ──
  status: VersionStatus;
  isCurrentVersion: boolean;         // active/latest version flag

  // ── Branching / lineage ──
  branchType: VersionBranchType;
  parentVersionId?: string;
  childVersionIds: string[];

  // ── Locking (Phase 5 prep) ──
  isLocked?: boolean;
  lockedBy?: string;
  lockedAt?: string;

  // ── Workflow context ──
  workflowType?: string;
  workflowStages?: import('./versionControl.types').VersionWorkflowStage[];

  // ── Authorship ──
  createdBy: string;
  createdByName?: string;
  createdAt: string;
  updatedAt?: string;
  approvedBy?: string;
  approvedAt?: string;

  // ── Change tracking ──
  changesSummary?: string;
  changes?: string[];                 // list of changes from previous version

  // ── Stats (denormalized for display) ──
  totalComments: number;
  resolvedComments: number;
  totalMarkers: number;

  // ── Notes ──
  notes?: string;
}

// ─── Computed Asset View ───────────────────────────────────────────
// Replaces the Asset container type. Built by grouping UnifiedVersion[]
// by deliverableId. Used by VersionControlView and tree visualization.

export interface VersionAssetView {
  deliverableId: string;
  projectId: string;
  name: string;                       // deliverable name
  description?: string;
  type: 'sequence' | 'scene' | 'episode' | 'film';

  versions: UnifiedVersion[];
  currentVersionId: string;

  createdBy: string;
  createdAt: string;
  updatedAt: string;

  totalVersions: number;
  totalComments: number;
  lastActivity: string;
}

// ─── Helper: Build VersionAssetView from versions + deliverable ───

export function buildAssetView(
  deliverableId: string,
  projectId: string,
  deliverableName: string,
  versions: UnifiedVersion[],
  assetType: 'sequence' | 'scene' | 'episode' | 'film' = 'episode',
): VersionAssetView {
  const deliverableVersions = versions.filter(v => v.deliverableId === deliverableId);
  const currentVersion = deliverableVersions.find(v => v.isCurrentVersion)
    || deliverableVersions[0];
  const latestUpdated = deliverableVersions.reduce(
    (latest, v) => (v.updatedAt || v.createdAt) > latest ? (v.updatedAt || v.createdAt) : latest,
    '',
  );

  return {
    deliverableId,
    projectId,
    name: deliverableName,
    type: assetType,
    versions: deliverableVersions,
    currentVersionId: currentVersion?.id || '',
    createdBy: currentVersion?.createdBy || '',
    createdAt: deliverableVersions[deliverableVersions.length - 1]?.createdAt || new Date().toISOString(),
    updatedAt: latestUpdated || new Date().toISOString(),
    totalVersions: deliverableVersions.length,
    totalComments: deliverableVersions.reduce((sum, v) => sum + v.totalComments, 0),
    lastActivity: latestUpdated || new Date().toISOString(),
  };
}

// ─── Request types for CRUD ────────────────────────────────────────

export interface CreateVersionRequest {
  deliverableId: string;
  projectId: string;
  name: string;
  description?: string;
  fileName: string;
  fileSize: string;
  fileUrl?: string;
  storageProvider?: StorageProvider;
  storagePath?: string;
  branchType?: VersionBranchType;
  parentVersionId?: string;
  workflowType?: string;
  notes?: string;
  // Technical metadata (optional on create — filled by processing pipeline)
  duration?: string;
  resolution?: string;
  frameRate?: number;
  codec?: string;
  bitrate?: string;
}

export interface UpdateVersionRequest {
  name?: string;
  description?: string;
  status?: VersionStatus;
  isCurrentVersion?: boolean;
  notes?: string;
  processingStatus?: ProcessingStatus;
  approvedBy?: string;
  approvedAt?: string;
  isLocked?: boolean;
  lockedBy?: string;
  lockedAt?: string;
  changesSummary?: string;
  changes?: string[];
}