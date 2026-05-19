/**
 * PostFlow Mock API — Export Jobs
 *
 * Phase 8: Export job CRUD routed through the store.
 * Replaces direct use of `/lib/utils/exportService.ts` in UI components.
 */

import { appStore } from '../appStore';
import type { ExportJob, ExportOptions, ExportItem } from '../../types/export.types';
import type { ApiResult } from './types';
import { mockApiCall, apiCall, successResponse, errorResponse, notFoundResponse } from './config';

// ── Create Export Job ─────────────────────────────────────────────

export async function createExportJob(
  projectId: string,
  items: ExportItem[],
  options: ExportOptions,
  createdBy: string,
  deliverableId?: string,
): Promise<ApiResult<ExportJob>> {
  return apiCall('POST /api/exports', '/exports', () => {
    if (!items || items.length === 0) {
      return errorResponse('VALIDATION_ERROR', 'No items provided for export', 422);
    }
    const job = appStore.createExportJob(projectId, items, options, createdBy, deliverableId);
    return successResponse(job, 201);
  }, { method: 'POST', body: { projectId, items, options, createdBy, deliverableId } });
}

// ── Get Export History ─────────────────────────────────────────────

export async function getExportJobs(projectId?: string): Promise<ApiResult<ExportJob[]>> {
  return apiCall('GET /api/exports', '/exports', () => {
    return successResponse(appStore.getExportJobs(projectId));
  }, { params: projectId ? { projectId } : undefined });
}

// ── Get Single Export Job ─────────────────────────────────────────

export async function getExportJob(jobId: string): Promise<ApiResult<ExportJob>> {
  return apiCall(`GET /api/exports/${jobId}`, `/exports/${jobId}`, () => {
    const job = appStore.getExportJob(jobId);
    if (!job) return notFoundResponse('ExportJob', jobId);
    return successResponse(job);
  });
}

// ── Delete Export Job ─────────────────────────────────────────────

export async function deleteExportJob(jobId: string): Promise<ApiResult<{ deleted: boolean }>> {
  return apiCall(`DELETE /api/exports/${jobId}`, `/exports/${jobId}`, () => {
    const deleted = appStore.deleteExportJob(jobId);
    if (!deleted) return notFoundResponse('ExportJob', jobId);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}