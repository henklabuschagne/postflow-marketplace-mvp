/**
 * PostFlow Mock API — Assets Controller
 *
 * .NET equivalent: AssetsController.cs
 *   [ApiController]
 *   [Route("api/v1/projects/{projectId}/assets")]
 *   public class AssetsController : ControllerBase
 *
 * EXG-005 fix: Real-mode paths now use project-scoped routes matching BE.
 * Functions that have a projectId in their data/filters use it to build
 * the correct scoped path. Mock mode continues to work unchanged.
 *
 * Endpoints:
 *   GET    /api/v1/projects/:projectId/assets/folders   → getAssetFolders()
 *   POST   /api/v1/projects/:projectId/assets/folders   → createAssetFolder(data)
 *   PUT    /api/v1/projects/:projectId/assets/folders/:id → updateAssetFolder(id, data)
 *   DELETE /api/v1/projects/:projectId/assets/folders/:id → deleteAssetFolder(id)
 *   GET    /api/v1/projects/:projectId/assets/tags      → getAssetTags()
 *   POST   /api/v1/projects/:projectId/assets/tags      → createAssetTag(data)
 *   PUT    /api/v1/projects/:projectId/assets/tags/:id  → updateAssetTag(id, data)
 *   DELETE /api/v1/projects/:projectId/assets/tags/:id  → deleteAssetTag(id)
 */

import { appStore, type StoreAssetFolder, type StoreAssetTag, type AssetCategory } from '../appStore';
import type { ApiResult } from './types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
  validationErrorResponse,
} from './config';

// ─── Asset Path Helper ─────────────────────────────────────────────
// EXG-005 fix: Builds project-scoped asset paths for real mode.

function assetBasePath(projectId?: string): string {
  if (projectId) return `/projects/${projectId}/assets`;
  return '/assets';
}

// ─── GET /api/assets/folders ────────────────────────────────────────

export async function getAssetFolders(filters?: {
  projectId?: string;
  category?: AssetCategory;
}): Promise<ApiResult<StoreAssetFolder[]>> {
  const realPath = `${assetBasePath(filters?.projectId)}/folders`;
  return apiCall('GET /api/assets/folders', realPath, () => {
    let folders = [...appStore.assetFolders];

    if (filters?.projectId) {
      folders = folders.filter(f => f.projectId === filters.projectId);
    }
    if (filters?.category) {
      folders = folders.filter(f => f.category === filters.category);
    }

    return successResponse(folders);
  }, { method: 'GET', params: filters });
}

// ─── POST /api/assets/folders ───────────────────────────────────────

export interface CreateAssetFolderPayload {
  projectId: string;
  name: string;
  parentId: string | null;
  deliverableId: string;
  path: string;
  createdBy: string;
  assetCount: number;
  folderCount: number;
  totalSize: number;
  category?: AssetCategory;
}

export async function createAssetFolder(
  data: CreateAssetFolderPayload
): Promise<ApiResult<StoreAssetFolder>> {
  const realPath = `${assetBasePath(data.projectId)}/folders`;
  return apiCall('POST /api/assets/folders', realPath, () => {
    const errors: Record<string, string[]> = {};
    if (!data.name?.trim()) errors.name = ['Folder name is required'];
    if (!data.projectId) errors.projectId = ['Project is required'];
    if (Object.keys(errors).length > 0) return validationErrorResponse(errors);

    const folder = appStore.createAssetFolder(data);
    return successResponse(folder, 201);
  }, { method: 'POST', body: data });
}

// ─── PUT /api/assets/folders/:id ────────────────────────────────────

export interface UpdateAssetFolderPayload {
  name?: string;
  parentId?: string | null;
  category?: AssetCategory;
  assetCount?: number;
  folderCount?: number;
  totalSize?: number;
}

export async function updateAssetFolder(
  id: string,
  data: UpdateAssetFolderPayload,
  projectId?: string
): Promise<ApiResult<StoreAssetFolder>> {
  const realPath = `${assetBasePath(projectId)}/folders/${id}`;
  return apiCall(`PUT /api/assets/folders/${id}`, realPath, () => {
    const updated = appStore.updateAssetFolder(id, data);
    if (!updated) return notFoundResponse('AssetFolder', id);
    return successResponse(updated);
  }, { method: 'PUT', body: data });
}

// ─── DELETE /api/assets/folders/:id ─────────────────────────────────

export async function deleteAssetFolder(
  id: string,
  projectId?: string
): Promise<ApiResult<{ deleted: boolean }>> {
  const realPath = `${assetBasePath(projectId)}/folders/${id}`;
  return apiCall(`DELETE /api/assets/folders/${id}`, realPath, () => {
    const result = appStore.deleteAssetFolder(id);
    if (!result) return notFoundResponse('AssetFolder', id);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}

// ─── GET /api/assets/tags ───────────────────────────────────────────

export async function getAssetTags(filters?: {
  projectId?: string;
}): Promise<ApiResult<StoreAssetTag[]>> {
  const realPath = `${assetBasePath(filters?.projectId)}/tags`;
  return apiCall('GET /api/assets/tags', realPath, () => {
    let tags = [...appStore.assetTags];

    if (filters?.projectId) {
      tags = tags.filter(t => t.projectId === filters.projectId);
    }

    return successResponse(tags);
  }, { method: 'GET', params: filters });
}

// ─── POST /api/assets/tags ──────────────────────────────────────────

export interface CreateAssetTagPayload {
  projectId: string;
  name: string;
  color: string;
  createdBy: string;
}

export async function createAssetTag(
  data: CreateAssetTagPayload
): Promise<ApiResult<StoreAssetTag>> {
  const realPath = `${assetBasePath(data.projectId)}/tags`;
  return apiCall('POST /api/assets/tags', realPath, () => {
    const errors: Record<string, string[]> = {};
    if (!data.name?.trim()) errors.name = ['Tag name is required'];
    if (!data.projectId) errors.projectId = ['Project is required'];
    if (Object.keys(errors).length > 0) return validationErrorResponse(errors);

    const tag = appStore.createAssetTag(data);
    return successResponse(tag, 201);
  }, { method: 'POST', body: data });
}

// ─── DELETE /api/assets/tags/:id ────────────────────────────────────

export async function deleteAssetTag(
  id: string,
  projectId?: string
): Promise<ApiResult<{ deleted: boolean }>> {
  const realPath = `${assetBasePath(projectId)}/tags/${id}`;
  return apiCall(`DELETE /api/assets/tags/${id}`, realPath, () => {
    const result = appStore.deleteAssetTag(id);
    if (!result) return notFoundResponse('AssetTag', id);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}

// ─── PUT /api/assets/tags/:id ──────────────────────────────────────

export interface UpdateAssetTagPayload {
  name?: string;
  color?: string;
}

export async function updateAssetTag(
  id: string,
  data: UpdateAssetTagPayload,
  projectId?: string
): Promise<ApiResult<StoreAssetTag>> {
  const realPath = `${assetBasePath(projectId)}/tags/${id}`;
  return apiCall(`PUT /api/assets/tags/${id}`, realPath, () => {
    const updated = appStore.updateAssetTag(id, data);
    if (!updated) return notFoundResponse('AssetTag', id);
    return successResponse(updated);
  }, { method: 'PUT', body: data });
}

// ─── GET /api/assets/storage ────────────────────────────────────────

import type {
  StorageAsset,
  AssetTag,
  AssetLinkage,
  LinkAssetRequest,
} from '../../types/storage.types';
import {
  getStorageAssets as getStorageAssetsLocal,
  getAssetTags as getAssetTagsLocal,
  linkAssetsToVersion as linkAssetsToVersionLocal,
  createTag as createTagLocal,
  getLinkedAssetsForVersion as getLinkedAssetsForVersionLocal,
  getStorageConnections as getStorageConnectionsLocal,
} from '../utils/storageService';

/** Get all storage assets (bridged from storageService) */
export async function getStorageAssets(): Promise<ApiResult<StorageAsset[]>> {
  return apiCall('GET /api/assets/storage', '/assets/storage', () => {
    return successResponse(getStorageAssetsLocal());
  });
}

/** Get asset tags from storageService (bridged) */
export async function getStorageTags(): Promise<ApiResult<AssetTag[]>> {
  return apiCall('GET /api/assets/storage-tags', '/assets/storage-tags', () => {
    return successResponse(getAssetTagsLocal());
  });
}

/** Link assets to a version */
export async function linkAssetsToVersion(
  request: LinkAssetRequest,
  linkedBy: string
): Promise<ApiResult<AssetLinkage[]>> {
  return apiCall('POST /api/assets/link-to-version', '/assets/link-to-version', () => {
    const linkages = linkAssetsToVersionLocal(request, linkedBy);
    return successResponse(linkages, 201);
  }, { method: 'POST', body: { ...request, linkedBy } });
}

/** Create a storage tag (bridged from storageService) */
export async function createStorageTag(
  name: string,
  color: string,
  description?: string,
  projectId?: string
): Promise<ApiResult<AssetTag>> {
  return apiCall('POST /api/assets/storage-tags', '/assets/storage-tags', () => {
    const tag = createTagLocal(name, color, description, projectId);
    return successResponse(tag, 201);
  }, { method: 'POST', body: { name, color, description, projectId } });
}

/** Get assets linked to a specific version */
export async function getLinkedAssetsForVersion(
  versionId: string
): Promise<ApiResult<StorageAsset[]>> {
  return apiCall(`GET /api/assets/linked/${versionId}`, `/assets/linked/${versionId}`, () => {
    return successResponse(getLinkedAssetsForVersionLocal(versionId));
  });
}

/** Get storage connections (providers) — bridged from storageService */
export async function getStorageConnectionsList(): Promise<ApiResult<any[]>> {
  return apiCall('GET /api/assets/connections', '/assets/connections', () => {
    return successResponse(getStorageConnectionsLocal());
  });
}