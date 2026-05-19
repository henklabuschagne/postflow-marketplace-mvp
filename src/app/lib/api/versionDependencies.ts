/**
 * Version Dependencies API Module — Phase 2
 *
 * Mock API layer for version dependency graph operations.
 * Mirrors the function signatures that a real .NET backend would expose.
 *
 * REST mapping:
 *   POST   /api/version-dependencies
 *   DELETE /api/version-dependencies/:id
 *   PATCH  /api/version-dependencies/:id/dismiss
 *   GET    /api/version-dependencies/graph?deliverableId=xxx
 *   GET    /api/version-dependencies/check/:versionId
 *   GET    /api/version-dependencies/impact/:versionId
 *   POST   /api/version-dependencies/invalidate/:versionId
 *   GET    /api/version-dependencies/rebuild-order?deliverableId=xxx
 */

import { mockApiCall, apiCall, errorResponse, successResponse } from './config';
import type { ApiResult } from './types';
import type {
  VersionDependency,
  VersionDependencyGraph,
  InvalidationResult,
  ImpactPreview,
  CreateDependencyRequest,
} from '../../types/dependency.types';

// ─── API Functions ─────────────────────────────────────────────────

/**
 * Add a new dependency edge between two versions.
 * POST /api/version-dependencies
 */
export async function addDependency(
  data: CreateDependencyRequest
): Promise<ApiResult<VersionDependency>> {
  // Validate: prevent self-dependency
  if (data.versionId === data.dependsOnVersionId) {
    return errorResponse('VALIDATION_ERROR', 'A version cannot depend on itself', 400);
  }

  // Validate: prevent duplicate active dependency
  const existing = appStore.getDependenciesForVersion(data.versionId);
  if (existing.some(d => d.dependsOnVersionId === data.dependsOnVersionId)) {
    return errorResponse('CONFLICT', 'This dependency already exists', 409);
  }

  return apiCall('POST /api/version-dependencies', '/version-dependencies', () => {
    return appStore.addDependency(data);
  }, { method: 'POST', body: data });
}

/**
 * Remove a dependency edge.
 * DELETE /api/version-dependencies/:id
 */
export async function removeDependency(id: string): Promise<ApiResult<void>> {
  return apiCall(`DELETE /api/version-dependencies/${id}`, `/version-dependencies/${id}`, () => {
    const removed = appStore.removeDependency(id);
    if (!removed) throw new Error(`Dependency ${id} not found`);
    return successResponse(undefined as void);
  }, { method: 'DELETE' });
}

/**
 * Dismiss (deactivate) a dependency without deleting it.
 * PATCH /api/version-dependencies/:id/dismiss
 */
export async function dismissDependency(id: string): Promise<ApiResult<void>> {
  return apiCall(`PATCH /api/version-dependencies/${id}/dismiss`, `/version-dependencies/${id}/dismiss`, () => {
    const dismissed = appStore.dismissDependency(id);
    if (!dismissed) throw new Error(`Dependency ${id} not found`);
    return successResponse(undefined as void);
  }, { method: 'PATCH' });
}

/**
 * Get the full dependency graph for a deliverable.
 * GET /api/version-dependencies/graph?deliverableId=xxx
 */
export async function getDependencyGraph(
  deliverableId?: string
): Promise<ApiResult<VersionDependencyGraph>> {
  return apiCall('GET /api/version-dependencies/graph', '/version-dependencies/graph', () => {
    return appStore.buildDependencyGraph(deliverableId);
  }, { params: deliverableId ? { deliverableId } : undefined });
}

/**
 * Check if a version has outdated dependencies.
 * GET /api/version-dependencies/check/:versionId
 */
export async function checkForOutdatedDependencies(
  versionId: string
): Promise<ApiResult<{ isOutdated: boolean; outdatedDependencies: VersionDependency[] }>> {
  return apiCall(`GET /api/version-dependencies/check/${versionId}`, `/version-dependencies/check/${versionId}`, () => {
    const deps = appStore.getDependenciesForVersion(versionId);
    // Check both real unified versions and synthetic graph-demo versions
    const graph = appStore.buildDependencyGraph();
    const outdatedDeps = deps.filter(d => {
      // Check real versions first
      const v = appStore.getVersion(d.dependsOnVersionId);
      if (v) return v.status === 'outdated';
      // Fall back to graph nodes (covers synthetic DEP_GRAPH_VERSIONS)
      const node = graph.nodes.find(n => n.versionId === d.dependsOnVersionId);
      return node?.isOutdated ?? false;
    });
    return {
      isOutdated: outdatedDeps.length > 0,
      outdatedDependencies: outdatedDeps,
    };
  });
}

/**
 * Get an impact preview — what would be invalidated if a new version is uploaded.
 * GET /api/version-dependencies/impact/:versionId
 */
export async function getImpactPreview(
  versionId: string
): Promise<ApiResult<ImpactPreview>> {
  return apiCall(`GET /api/version-dependencies/impact/${versionId}`, `/version-dependencies/impact/${versionId}`, () => {
    return appStore.getImpactPreview(versionId);
  });
}

/**
 * Trigger cascading invalidation for a version.
 * POST /api/version-dependencies/invalidate/:versionId
 */
export async function markDependentsOutdated(
  versionId: string
): Promise<ApiResult<InvalidationResult>> {
  return apiCall(`POST /api/version-dependencies/invalidate/${versionId}`, `/version-dependencies/invalidate/${versionId}`, () => {
    return appStore.markDependentsOutdated(versionId);
  }, { method: 'POST' });
}

/**
 * Get the suggested rebuild order for outdated versions.
 * GET /api/version-dependencies/rebuild-order?deliverableId=xxx
 */
export async function getSuggestedRebuildOrder(
  deliverableId?: string
): Promise<ApiResult<string[]>> {
  return apiCall('GET /api/version-dependencies/rebuild-order', '/version-dependencies/rebuild-order', () => {
    return appStore.getSuggestedRebuildOrder(deliverableId);
  }, { params: deliverableId ? { deliverableId } : undefined });
}