/**
 * PostFlow Mock API — File Versions Controller
 *
 * Phase 15 GAP-008 fix: Real paths now use project-scoped routes matching
 * BE FilesController at [Route("api/v1/projects/{projectId}/files")].
 *
 * .NET equivalent: FilesController.cs
 *   [Authorize]
 *   [ApiController]
 *   [Route("api/v1/projects/{projectId}/files")]
 *
 * Endpoints (real paths when projectId is provided):
 *   GET    /api/v1/projects/:projectId/files/:fileId/versions  → getVersionFileVersions()
 *   POST   /api/v1/projects/:projectId/files/:fileId/versions  → addVersionFileVersion()
 *   PUT    /api/v1/projects/:projectId/files/:fileId/versions  → setVersionFileVersions()
 *
 * NOTE: Mock endpoints still use /file-versions for backward compat.
 */

import { appStore } from '../appStore';
import type { ApiResult } from './types';
import type { FileVersion as VersionFileVersion } from '../fileVersionsMockData';
import {
  mockApiCall,
  apiCall,
  successResponse,
} from './config';

// ─── GET /api/file-versions ────────────────────────────────────────

export async function getVersionFileVersions(projectId?: string, fileId?: string): Promise<ApiResult<VersionFileVersion[]>> {
  // Phase 15 GAP-008 fix: project-scoped real path when params available
  const realPath = (projectId && fileId)
    ? `/projects/${projectId}/files/${fileId}/versions`
    : '/file-versions';
  return apiCall('GET /api/file-versions', realPath, () => {
    return successResponse(appStore.versionFileVersions);
  });
}

// ─── POST /api/file-versions ───────────────────────────────────────

export async function addVersionFileVersion(version: VersionFileVersion, projectId?: string, fileId?: string): Promise<ApiResult<VersionFileVersion>> {
  const realPath = (projectId && fileId)
    ? `/projects/${projectId}/files/${fileId}/versions`
    : '/file-versions';
  return apiCall('POST /api/file-versions', realPath, () => {
    appStore.addVersionFileVersion(version);
    return successResponse(version, 201);
  }, { method: 'POST', body: version });
}

// ─── PUT /api/file-versions ────────────────────────────────────────

export async function setVersionFileVersions(versions: VersionFileVersion[], projectId?: string, fileId?: string): Promise<ApiResult<{ updated: boolean }>> {
  const realPath = (projectId && fileId)
    ? `/projects/${projectId}/files/${fileId}/versions`
    : '/file-versions';
  return apiCall('PUT /api/file-versions', realPath, () => {
    appStore.setVersionFileVersions(versions);
    return successResponse({ updated: true });
  }, { method: 'PUT', body: versions });
}