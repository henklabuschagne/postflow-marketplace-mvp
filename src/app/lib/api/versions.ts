/**
 * Phase 0: Unified Versions API Module
 *
 * Provides async CRUD for UnifiedVersion entities.
 * Function signatures mirror future REST endpoints:
 *   POST   /api/versions
 *   GET    /api/versions/:id
 *   PUT    /api/versions/:id
 *   DELETE /api/versions/:id
 *   GET    /api/deliverables/:deliverableId/versions
 *   GET    /api/projects/:projectId/versions
 */

import { appStore } from '../appStore';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
  validationErrorResponse,
} from './config';
import type { ApiResult } from './types';
import type { UnifiedVersion, CreateVersionRequest, UpdateVersionRequest } from '../../types/version.types';

// POST /api/versions
export async function createVersion(
  data: CreateVersionRequest
): Promise<ApiResult<UnifiedVersion>> {
  if (!data.deliverableId) {
    return validationErrorResponse({ deliverableId: ['Deliverable ID is required'] }) as unknown as ApiResult<UnifiedVersion>;
  }
  if (!data.fileName?.trim()) {
    return validationErrorResponse({ fileName: ['File name is required'] }) as unknown as ApiResult<UnifiedVersion>;
  }
  return apiCall('POST /api/versions', '/versions', () => {
    return successResponse(appStore.addVersion(data), 201);
  }, { method: 'POST', body: data });
}

// GET /api/versions/:id
export async function getVersion(
  versionId: string
): Promise<ApiResult<UnifiedVersion>> {
  return apiCall(`GET /api/versions/${versionId}`, `/versions/${versionId}`, () => {
    const version = appStore.getVersion(versionId);
    if (!version) return notFoundResponse('Version', versionId) as unknown as ApiResult<UnifiedVersion>;
    return successResponse(version);
  });
}

// PUT /api/versions/:id
export async function updateVersion(
  versionId: string,
  data: UpdateVersionRequest
): Promise<ApiResult<UnifiedVersion>> {
  return apiCall(`PUT /api/versions/${versionId}`, `/versions/${versionId}`, () => {
    const result = appStore.updateVersion(versionId, data);
    if (!result) return notFoundResponse('Version', versionId) as unknown as ApiResult<UnifiedVersion>;
    return successResponse(result);
  }, { method: 'PUT', body: data });
}

// DELETE /api/versions/:id
export async function deleteVersion(
  versionId: string
): Promise<ApiResult<{ deleted: boolean }>> {
  return apiCall(`DELETE /api/versions/${versionId}`, `/versions/${versionId}`, () => {
    const result = appStore.deleteVersion(versionId);
    if (!result) return notFoundResponse('Version', versionId) as unknown as ApiResult<{ deleted: boolean }>;
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}

// GET /api/deliverables/:deliverableId/versions
export async function getVersionsByDeliverable(
  deliverableId: string
): Promise<ApiResult<UnifiedVersion[]>> {
  return apiCall(`GET /api/deliverables/${deliverableId}/versions`, `/deliverables/${deliverableId}/versions`, () => {
    return successResponse(appStore.getVersionsByDeliverable(deliverableId));
  });
}

// GET /api/projects/:projectId/versions
export async function getVersionsByProject(
  projectId: string
): Promise<ApiResult<UnifiedVersion[]>> {
  return apiCall(`GET /api/projects/${projectId}/versions`, `/projects/${projectId}/versions`, () => {
    return successResponse(appStore.getVersionsByProject(projectId));
  });
}