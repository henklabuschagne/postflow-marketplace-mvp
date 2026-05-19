/**
 * Phase 0 — Adapters for migrating old type shapes to unified types.
 *
 * These functions convert the three legacy version models and three legacy
 * comment models into UnifiedVersion and UnifiedComment respectively.
 * They run once at appStore initialization to convert existing mock data.
 *
 * They also provide backward-compat converters so components can be
 * migrated to the unified types incrementally.
 */

import type { UnifiedVersion, VersionAssetView } from '../types/version.types';
import type { UnifiedComment, CommentAnnotation } from '../types/comment.types';
import type { FileVersion as WorkspaceFileVersion, TimelineComment as WorkspaceTimelineComment } from './projectWorkspaceMockData';
import type { FileVersion as VersionFileVersion } from './fileVersionsMockData';
import type { Asset as VCAsset, AssetVersion } from '../types/versionControl.types';
import type { StoreComment } from './appStore';

// ═══════════════════════════════════════════════════════════════════
// VERSION ADAPTERS — Forward (legacy → unified)
// ═══════════════════════════════════════════════════════════════════

/**
 * Convert a WorkspaceFileVersion (projectWorkspaceMockData) to UnifiedVersion.
 * These are simple file-list entries with storage info.
 */
export function workspaceFileVersionToUnified(
  v: WorkspaceFileVersion,
  deliverableId: string,
  projectId: string,
): UnifiedVersion {
  return {
    id: v.id,
    deliverableId,
    projectId,
    versionNumber: v.versionNumber,
    name: `v${v.versionNumber}`,
    fileName: v.fileName,
    fileSize: v.fileSize,
    duration: v.duration,
    resolution: v.resolution,
    codec: v.codec,
    storageProvider: v.storageProvider === 'local' ? 'local' : v.storageProvider,
    storagePath: v.storagePath,
    processingStatus: 'ready',
    status: v.isCurrentVersion ? 'approved' : 'archived',
    isCurrentVersion: v.isCurrentVersion,
    branchType: 'main',
    parentVersionId: undefined,
    childVersionIds: [],
    createdBy: v.uploadedBy,
    createdByName: v.uploadedBy,
    createdAt: v.uploadedAt,
    notes: v.notes,
    totalComments: 0,
    resolvedComments: 0,
    totalMarkers: 0,
  };
}

/**
 * Convert a VersionFileVersion (fileVersionsMockData) to UnifiedVersion.
 * These have status, comments count, and change lists.
 *
 * BUG-1 FIX: `isCurrentVersion` defaults to false. The caller (initUnifiedVersions)
 * determines which version is current after converting the full batch.
 */
export function versionFileVersionToUnified(
  v: VersionFileVersion,
  deliverableId: string,
  projectId: string,
): UnifiedVersion {
  const statusMap: Record<string, UnifiedVersion['status']> = {
    draft: 'draft',
    review: 'in-review',
    approved: 'approved',
    rejected: 'rejected',
  };

  return {
    id: v.id,
    deliverableId,
    projectId,
    versionNumber: v.versionNumber,
    name: `v${v.versionNumber}`,
    fileName: v.fileName,
    fileSize: v.fileSize,
    fileUrl: v.fileUrl,
    thumbnailUrl: v.thumbnailUrl,
    duration: v.duration,
    resolution: v.resolution,
    codec: v.codec,
    bitrate: v.bitrate,
    processingStatus: 'ready',
    status: statusMap[v.status] || 'draft',
    isCurrentVersion: false, // BUG-1 FIX: set by caller after batch conversion
    branchType: 'main',
    parentVersionId: undefined,
    childVersionIds: [],
    changes: v.changes,
    createdBy: v.uploadedBy,
    createdByName: v.uploadedBy,
    createdAt: v.uploadedAt,
    totalComments: v.comments || 0,
    resolvedComments: 0,
    totalMarkers: 0,
  };
}

/**
 * Convert an AssetVersion (versionControl.types.ts) to UnifiedVersion.
 * These are the richest model with branching, workflow stages, etc.
 */
export function assetVersionToUnified(
  av: AssetVersion,
  deliverableId: string,
  projectId: string,
): UnifiedVersion {
  const statusMap: Record<string, UnifiedVersion['status']> = {
    draft: 'draft',
    'in-review': 'in-review',
    approved: 'approved',
    archived: 'archived',
  };

  const branchMap: Record<string, UnifiedVersion['branchType']> = {
    'editors-cut': 'editors-cut',
    'producers-cut': 'producers-cut',
    'directors-cut': 'directors-cut',
    'client-cut': 'client-cut',
    'final-cut': 'main',
    custom: 'custom',
  };

  const primaryFile = av.files?.[0];

  return {
    id: av.id,
    deliverableId,
    projectId,
    versionNumber: parseFloat(av.versionNumber) || 1,
    name: av.name,
    description: av.description,
    fileName: primaryFile?.name || av.name,
    fileSize: primaryFile ? `${(primaryFile.size / (1024 * 1024 * 1024)).toFixed(1)} GB` : '0 B',
    fileUrl: primaryFile?.storageUrl,
    duration: primaryFile?.duration ? `${Math.floor(primaryFile.duration / 3600)}:${String(Math.floor((primaryFile.duration % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(primaryFile.duration % 60)).padStart(2, '0')}` : undefined,
    resolution: primaryFile?.resolution,
    frameRate: primaryFile?.frameRate,
    codec: primaryFile?.codec,
    storageProvider: primaryFile?.storageProvider as UnifiedVersion['storageProvider'],
    storagePath: primaryFile?.storageUrl,
    storageFileId: primaryFile?.storageFileId,
    processingStatus: 'ready',
    status: statusMap[av.status] || 'draft',
    isCurrentVersion: false, // will be set by parent Asset.currentVersionId
    branchType: branchMap[av.branchType] || 'main',
    parentVersionId: av.parentVersionId,
    childVersionIds: av.childVersionIds || [],
    workflowStages: av.workflowStages,
    createdBy: av.createdBy,
    createdByName: av.createdBy,
    createdAt: av.createdAt,
    updatedAt: av.updatedAt,
    approvedBy: av.approvedBy,
    approvedAt: av.approvedAt,
    changesSummary: av.changesSummary,
    changes: av.significantChanges?.map(c => c.description),
    totalComments: av.totalComments || 0,
    resolvedComments: av.resolvedComments || 0,
    totalMarkers: av.totalMarkers || 0,
  };
}

/**
 * Convert an entire Asset container + its AssetVersions to UnifiedVersion[].
 */
export function assetToUnifiedVersions(asset: VCAsset): UnifiedVersion[] {
  return asset.versions.map(av => {
    const uv = assetVersionToUnified(av, asset.deliverableId, asset.projectId);
    uv.isCurrentVersion = av.id === asset.currentVersionId;
    return uv;
  });
}

// ═══════════════════════════════════════════════════════════════════
// VERSION ADAPTERS — Backward (unified → legacy shapes)
// ═══════════════════════════════════════════════════════════════════

/**
 * Convert UnifiedVersion back to WorkspaceFileVersion shape.
 * Used by the backward-compat `get workspaceFileVersions()` getter.
 */
export function unifiedToWorkspaceFileVersion(v: UnifiedVersion): WorkspaceFileVersion {
  return {
    id: v.id,
    versionNumber: v.versionNumber,
    fileName: v.fileName,
    fileSize: v.fileSize,
    duration: v.duration,
    resolution: v.resolution,
    codec: v.codec,
    uploadedBy: v.createdBy,
    uploadedAt: v.createdAt,
    storageProvider: (v.storageProvider || 'local') as WorkspaceFileVersion['storageProvider'],
    storagePath: v.storagePath || '',
    notes: v.notes,
    isCurrentVersion: v.isCurrentVersion,
  };
}

/**
 * Convert UnifiedVersion back to VersionFileVersion shape.
 * Used by the backward-compat `get versionFileVersions()` getter.
 */
export function unifiedToVersionFileVersion(v: UnifiedVersion): VersionFileVersion {
  const statusMap: Record<string, VersionFileVersion['status']> = {
    draft: 'draft',
    'in-review': 'review',
    approved: 'approved',
    rejected: 'rejected',
    archived: 'draft',
    outdated: 'draft',
  };

  return {
    id: v.id,
    versionNumber: v.versionNumber,
    fileName: v.fileName,
    fileSize: v.fileSize,
    duration: v.duration,
    uploadedBy: v.createdBy,
    uploadedAt: v.createdAt,
    status: statusMap[v.status] || 'draft',
    comments: v.totalComments,
    changes: v.changes,
    thumbnailUrl: v.thumbnailUrl,
    fileUrl: v.fileUrl || '',
    resolution: v.resolution,
    codec: v.codec,
    bitrate: v.bitrate,
  };
}

/**
 * Convert UnifiedVersion back to the Asset container shape for
 * VersionControlView backward compat during incremental migration.
 */
export function unifiedVersionsToAsset(
  deliverableId: string,
  versions: UnifiedVersion[],
  assetName: string,
  projectId: string,
): VCAsset {
  const deliverableVersions = versions.filter(v => v.deliverableId === deliverableId);
  const currentVersion = deliverableVersions.find(v => v.isCurrentVersion) || deliverableVersions[0];

  return {
    id: `asset-${deliverableId}`,
    projectId,
    deliverableId,
    name: assetName,
    type: 'episode',
    versions: deliverableVersions.map(unifiedToAssetVersion),
    currentVersionId: currentVersion?.id || '',
    createdBy: currentVersion?.createdBy || '',
    createdAt: deliverableVersions[deliverableVersions.length - 1]?.createdAt || new Date().toISOString(),
    updatedAt: currentVersion?.updatedAt || currentVersion?.createdAt || new Date().toISOString(),
    totalVersions: deliverableVersions.length,
    totalComments: deliverableVersions.reduce((s, v) => s + v.totalComments, 0),
    lastActivity: currentVersion?.updatedAt || currentVersion?.createdAt || new Date().toISOString(),
  };
}

function unifiedToAssetVersion(v: UnifiedVersion): AssetVersion {
  const statusMap: Record<string, AssetVersion['status']> = {
    draft: 'draft',
    'in-review': 'in-review',
    approved: 'approved',
    archived: 'archived',
    rejected: 'archived',
    outdated: 'archived',
  };

  const branchMap: Record<string, AssetVersion['branchType']> = {
    main: 'final-cut',
    'editors-cut': 'editors-cut',
    'directors-cut': 'directors-cut',
    'producers-cut': 'producers-cut',
    'client-cut': 'client-cut',
    custom: 'custom',
  };

  // BUG-3 FIX: Map unsupported storage providers to safe fallback
  const safeStorageProvider = (provider?: string): 'frame-io' | 'dropbox' | 'google-drive' => {
    if (provider === 'frame-io' || provider === 'dropbox' || provider === 'google-drive') {
      return provider;
    }
    return 'google-drive'; // fallback for 's3', 'local', undefined
  };

  return {
    id: v.id,
    assetId: `asset-${v.deliverableId}`,
    versionNumber: String(v.versionNumber),
    name: v.name,
    description: v.description,
    branchType: branchMap[v.branchType] || 'final-cut',
    status: statusMap[v.status] || 'draft',
    files: v.fileUrl ? [{
      id: `file-${v.id}`,
      name: v.fileName,
      type: 'video',
      size: parseFileSize(v.fileSize),
      duration: parseDuration(v.duration),
      resolution: v.resolution,
      frameRate: v.frameRate,
      codec: v.codec,
      storageProvider: safeStorageProvider(v.storageProvider),
      storageUrl: v.fileUrl || '',
      storageFileId: v.storageFileId || v.id,
      uploadedBy: v.createdBy,
      uploadedAt: v.createdAt,
    }] : [],
    parentVersionId: v.parentVersionId,
    childVersionIds: v.childVersionIds || [],
    createdBy: v.createdBy,
    createdAt: v.createdAt,
    updatedAt: v.updatedAt || v.createdAt,
    approvedBy: v.approvedBy,
    approvedAt: v.approvedAt,
    workflowStages: v.workflowStages || [],
    totalComments: v.totalComments,
    resolvedComments: v.resolvedComments,
    totalMarkers: v.totalMarkers,
    changesSummary: v.changesSummary,
    significantChanges: v.changes?.map((c, i) => ({
      id: `change-${v.id}-${i}`,
      type: 'modification' as const,
      description: c,
      workflow: v.workflowType || 'editing',
      changedBy: v.createdBy,
      changedAt: v.createdAt,
    })),
  };
}

function parseFileSize(sizeStr: string): number {
  const match = sizeStr.match(/([\d.]+)\s*(GB|MB|KB|B)/i);
  if (!match) return 0;
  const num = parseFloat(match[1]);
  const unit = match[2].toUpperCase();
  if (unit === 'GB') return num * 1024 * 1024 * 1024;
  if (unit === 'MB') return num * 1024 * 1024;
  if (unit === 'KB') return num * 1024;
  return num;
}

function parseDuration(durStr?: string): number | undefined {
  if (!durStr) return undefined;
  const parts = durStr.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return undefined;
}

// ═══════════════════════════════════════════════════════════════════
// COMMENT ADAPTERS — Forward (legacy → unified)
// ═══════════════════════════════════════════════════════════════════

/**
 * Convert a StoreComment to UnifiedComment.
 * StoreComment uses 'message' for content and 'role' for authorRole.
 */
export function storeCommentToUnified(c: StoreComment): UnifiedComment {
  const hasTimecode = !!c.timecode || c.timeInSeconds !== undefined;
  const hasAnnotation = !!c.annotation;

  return {
    id: c.id,
    deliverableId: c.deliverableId,
    versionId: c.versionId,
    parentId: c.parentId,
    authorId: c.authorId,
    author: c.author,
    authorRole: c.role,
    authorAvatar: c.avatar,
    content: c.message,
    commentType: c.commentType || (hasAnnotation ? 'annotation' : hasTimecode ? 'timeline' : 'general'),
    timecode: c.timecode,
    timeInSeconds: c.timeInSeconds,
    annotation: c.annotation,
    workflowType: c.workflowType,
    visibility: c.visibility || 'public',
    department: c.department,
    resolved: c.resolved,
    status: c.status || (c.resolved ? 'resolved' : 'open'),
    likes: c.likes,
    dislikes: c.dislikes,
    likedBy: c.likedBy,
    dislikedBy: c.dislikedBy,
    seenBy: c.seenBy,
    mentions: c.mentions,
    isPoll: c.isPoll,
    pollOptions: c.pollOptions,
    priority: c.priority,
    attachments: c.attachments,
    timestamp: c.timestamp,
    createdAt: c.createdAt || c.timestamp,
    replies: c.replies?.map(r => storeCommentToUnified(r)),
  };
}

/**
 * Convert a workspace TimelineComment to StoreComment shape.
 * Used during init to merge timeline comments into the unified comments array.
 */
export function timelineCommentToStoreComment(
  c: WorkspaceTimelineComment,
): StoreComment {
  return {
    id: c.id,
    author: c.userName,
    role: '',
    message: c.content,
    timestamp: c.createdAt,
    timecode: c.timecode,
    timeInSeconds: c.timeInSeconds,
    avatar: c.userAvatar,
    resolved: c.resolved,
    likes: 0,
    dislikes: 0,
    likedBy: [],
    dislikedBy: [],
    seenBy: [],
    workflowType: c.workflow,
    commentType: 'timeline',
    visibility: 'public',
    status: c.resolved ? 'resolved' : 'open',
    createdAt: c.createdAt,
    replies: c.replies?.map(r => ({
      id: r.id,
      author: r.userName,
      role: '',
      message: r.content,
      timestamp: r.createdAt,
      avatar: r.userAvatar,
      likes: 0,
      dislikes: 0,
      parentId: c.id,
      commentType: 'timeline' as const,
      visibility: 'public' as const,
      status: 'open' as const,
      createdAt: r.createdAt,
    })),
  };
}

/**
 * Convert a workspace TimelineComment to UnifiedComment.
 */
export function workspaceTimelineCommentToUnified(
  c: WorkspaceTimelineComment,
): UnifiedComment {
  return {
    id: c.id,
    author: c.userName,
    authorAvatar: c.userAvatar,
    content: c.content,
    commentType: 'timeline',
    timecode: c.timecode,
    timeInSeconds: c.timeInSeconds,
    workflowType: c.workflow,
    visibility: 'public',
    resolved: c.resolved,
    status: c.resolved ? 'resolved' : 'open',
    likes: 0,
    dislikes: 0,
    timestamp: c.createdAt,
    createdAt: c.createdAt,
    replies: c.replies?.map(r => ({
      id: r.id,
      author: r.userName,
      authorAvatar: r.userAvatar,
      content: r.content,
      commentType: 'timeline' as const,
      visibility: 'public' as const,
      status: 'open' as const,
      likes: 0,
      dislikes: 0,
      timestamp: r.createdAt,
      createdAt: r.createdAt,
    })),
  };
}

// ═══════════════════════════════════════════════════════════════════
// COMMENT ADAPTERS — Backward (unified → legacy shapes)
// ═══════════════════════════════════════════════════════════════════

/**
 * Convert StoreComment back to workspace TimelineComment shape.
 * Used by backward-compat `get timelineComments()` getter.
 */
export function storeCommentToTimelineComment(c: StoreComment): WorkspaceTimelineComment {
  return {
    id: c.id,
    timecode: c.timecode || '',
    timeInSeconds: c.timeInSeconds || 0,
    userName: c.author,
    userAvatar: c.avatar || '',
    content: c.message,
    createdAt: c.createdAt || c.timestamp,
    workflow: c.workflowType,
    resolved: c.resolved || false,
    replies: (c.replies || []).map(r => ({
      id: r.id,
      userName: r.author,
      userAvatar: r.avatar || '',
      content: r.message,
      createdAt: r.createdAt || r.timestamp,
    })),
  };
}

/**
 * Convert UnifiedComment back to StoreComment shape for backward compat.
 */
export function unifiedToStoreComment(c: UnifiedComment): StoreComment {
  return {
    id: c.id,
    deliverableId: c.deliverableId,
    versionId: c.versionId,
    author: c.author,
    role: c.authorRole || '',
    message: c.content,
    timestamp: c.timestamp,
    timecode: c.timecode,
    timeInSeconds: c.timeInSeconds,
    avatar: c.authorAvatar,
    resolved: c.resolved,
    likes: c.likes,
    dislikes: c.dislikes,
    likedBy: c.likedBy,
    dislikedBy: c.dislikedBy,
    seenBy: c.seenBy,
    isPoll: c.isPoll,
    pollOptions: c.pollOptions,
    workflowType: c.workflowType,
    mentions: c.mentions,
    parentId: c.parentId,
    annotation: c.annotation,
    commentType: c.commentType,
    visibility: c.visibility,
    department: c.department,
    status: c.status,
    priority: c.priority,
    authorId: c.authorId,
    attachments: c.attachments,
    createdAt: c.createdAt,
    replies: c.replies?.map(r => unifiedToStoreComment(r)),
  };
}

/**
 * Convert UnifiedComment back to workspace TimelineComment shape.
 */
export function unifiedToWorkspaceTimelineComment(c: UnifiedComment): WorkspaceTimelineComment {
  return {
    id: c.id,
    timecode: c.timecode || '',
    timeInSeconds: c.timeInSeconds || 0,
    userName: c.author,
    userAvatar: c.authorAvatar || '',
    content: c.content,
    createdAt: c.createdAt || c.timestamp,
    workflow: c.workflowType,
    resolved: c.resolved || false,
    replies: (c.replies || []).map(r => ({
      id: r.id,
      userName: r.author,
      userAvatar: r.authorAvatar || '',
      content: r.content,
      createdAt: r.createdAt || r.timestamp,
    })),
  };
}
