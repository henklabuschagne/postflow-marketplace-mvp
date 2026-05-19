/**
 * PostFlow Mock API — Feature Flags Controller
 *
 * .NET equivalent: AdminController.cs (feature-flags sub-routes)
 *   [Authorize(Roles = "super_admin")]
 *   [ApiController]
 *   [Route("api/v1/admin")]
 *
 * Endpoints:
 *   GET    /api/v1/admin/feature-flags                → getFeatureFlags()
 *   PATCH  /api/v1/admin/feature-flags/:key/toggle    → toggleFeatureFlag(key)
 *
 * NOTE: For non-admin consumers, use the tenant-scoped
 * FeatureFlagsController at GET /api/v1/feature-flags.
 */

import { appStore, type StoreFeatureFlag } from '../appStore';
import type { ApiResult } from './types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
} from './config';

// ─── GET /api/v1/admin/feature-flags ────────────────────────────────
// SuperAdmin: full flag list with metadata

export async function getFeatureFlags(): Promise<ApiResult<StoreFeatureFlag[]>> {
  return apiCall('GET /api/v1/admin/feature-flags', '/admin/feature-flags', () => {
    return successResponse(appStore.featureFlags);
  });
}

// ─── PATCH /api/v1/admin/feature-flags/:key/toggle ──────────────────

export async function toggleFeatureFlag(id: string): Promise<ApiResult<StoreFeatureFlag>> {
  return apiCall(`PATCH /api/v1/admin/feature-flags/${id}/toggle`, `/admin/feature-flags/${id}/toggle`, () => {
    const result = appStore.toggleFeatureFlag(id);
    if (!result) return notFoundResponse('FeatureFlag', id);
    return successResponse(result);
  }, { method: 'PATCH' });
}

// ─── GET /api/v1/feature-flags ──────────────────────────────────────
// Tenant-scoped: returns only {key, enabled} for the current company

export async function getActiveFlags(): Promise<ApiResult<Array<{ key: string; enabled: boolean }>>> {
  return apiCall('GET /api/v1/feature-flags', '/feature-flags', () => {
    const active = appStore.featureFlags
      .filter(f => f.enabled)
      .map(f => ({ key: f.id, enabled: f.enabled }));
    return successResponse(active);
  });
}