/**
 * PostFlow Mock API — Version Control Controller
 *
 * .NET equivalent: VersionControlController.cs
 *   [ApiController]
 *   [Route("api/[controller]")]
 *   public class VersionControlController : ControllerBase
 *
 * Endpoints:
 *   GET    /api/version-control/assets                        → getAssets()
 *   GET    /api/version-control/assets/by-deliverable/:id     → getAssetByDeliverable(id)
 *   POST   /api/version-control/assets                        → createAsset(data)
 *   PUT    /api/version-control/assets/:id                    → updateAsset(id, data)
 *   PUT    /api/version-control/assets                        → setAssets(assets)
 */

import { appStore } from '../appStore';
import type { ApiResult } from './types';
import type { Asset as VersionControlAsset } from '../../types/versionControl.types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
} from './config';

// ─── GET /api/version-control/assets ───────────────────────────────

export async function getAssets(): Promise<ApiResult<VersionControlAsset[]>> {
  return apiCall('GET /api/version-control/assets', '/version-control/assets', () => {
    return successResponse(appStore.versionControlAssets);
  });
}

// ─── GET /api/version-control/assets/by-deliverable/:id ────────────

export async function getAssetByDeliverable(deliverableId: string): Promise<ApiResult<VersionControlAsset | null>> {
  return apiCall(`GET /api/version-control/assets/by-deliverable/${deliverableId}`, `/version-control/assets/by-deliverable/${deliverableId}`, () => {
    const asset = appStore.getVersionControlAssetByDeliverable(deliverableId);
    return successResponse(asset || null);
  });
}

// ─── POST /api/version-control/assets ──────────────────────────────

export async function createAsset(asset: VersionControlAsset): Promise<ApiResult<VersionControlAsset>> {
  return apiCall('POST /api/version-control/assets', '/version-control/assets', () => {
    appStore.setVersionControlAssets([...appStore.versionControlAssets, asset]);
    return successResponse(asset, 201);
  }, { method: 'POST', body: asset });
}

// ─── PUT /api/version-control/assets/:id ───────────────────────────

export async function updateAsset(
  id: string,
  updates: Partial<VersionControlAsset>
): Promise<ApiResult<VersionControlAsset>> {
  return apiCall(`PUT /api/version-control/assets/${id}`, `/version-control/assets/${id}`, () => {
    const result = appStore.updateVersionControlAsset(id, updates);
    if (!result) return notFoundResponse('VersionControlAsset', id);
    return successResponse(result);
  }, { method: 'PUT', body: updates });
}

// ─── PUT /api/version-control/assets (bulk) ────────────────────────

export async function setAssets(assets: VersionControlAsset[]): Promise<ApiResult<{ updated: boolean }>> {
  return apiCall('PUT /api/version-control/assets', '/version-control/assets', () => {
    appStore.setVersionControlAssets(assets);
    return successResponse({ updated: true });
  }, { method: 'PUT', body: assets });
}