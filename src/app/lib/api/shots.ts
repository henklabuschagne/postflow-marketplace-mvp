/**
 * Phase 1: Shots API Module
 *
 * Phase 15 GAP-001/003 fix: All paths now use project-scoped routes
 * matching BE ShotsController at [Route("api/v1/projects/{projectId}/shots")].
 *
 * REST mapping:
 *   GET    /api/v1/projects/:projectId/shots                → getShotsByProject(), getShotsBySequence()
 *   GET    /api/v1/projects/:projectId/shots/progress       → getShotProgress()
 *   GET    /api/v1/projects/:projectId/shots/stats          → (via dashboard)
 *   POST   /api/v1/projects/:projectId/shots                → createShot()
 *   POST   /api/v1/projects/:projectId/shots/bulk           → bulkCreateShots()
 *   PUT    /api/v1/projects/:projectId/shots/:id            → updateShot()
 *   PUT    /api/v1/projects/:projectId/shots/bulk-status    → bulkUpdateShotStatus()
 *   DELETE /api/v1/projects/:projectId/shots/:id            → deleteShot()
 *   POST   /api/v1/projects/:projectId/shots/import-csv     → importShotsFromCSV()
 */

import { mockApiCall, apiCall, errorResponse } from './config';
import type { ApiResult } from './types';
import type {
  Shot, ShotProgress,
  CreateShotRequest, UpdateShotRequest,
  BulkCreateShotsRequest, BulkUpdateShotStatusRequest,
  ShotImportResult, ShotCSVRow,
  ShotDepartment, ShotPriority,
} from '../../types/production.types';
import {
  adaptShots, adaptShot, adaptShotToBackend,
  type BackendShotDto,
} from './adapters';

// GET /api/v1/projects/:projectId/shots?sequence=:sequenceId
export async function getShotsBySequence(sequenceId: string, projectId?: string): Promise<ApiResult<Shot[]>> {
  // Phase 15 GAP-001 fix: Use project-scoped path with sequence filter param.
  // Falls back to sequenceId-based mock lookup when projectId is not provided.
  const pid = projectId ?? 'default';
  return apiCall<Shot[], BackendShotDto[]>(
    `GET /api/v1/projects/${pid}/shots?sequence=${sequenceId}`,
    `/projects/${pid}/shots`,
    () => {
      return appStore.getShotsBySequence(sequenceId);
    },
    { adapter: (dtos) => adaptShots(dtos, { sequenceId }), params: { sequence: sequenceId } }
  );
}

// GET /api/v1/projects/:projectId/shots
export async function getShotsByProject(projectId: string): Promise<ApiResult<Shot[]>> {
  return apiCall<Shot[], BackendShotDto[]>(`GET /api/v1/projects/${projectId}/shots`, `/projects/${projectId}/shots`, () => {
    return appStore.getShotsByProject(projectId);
  }, { adapter: adaptShots });
}

// GET /api/v1/projects/:projectId/shots/progress
export async function getShotProgress(projectId: string): Promise<ApiResult<ShotProgress>> {
  return apiCall(`GET /api/v1/projects/${projectId}/shots/progress`, `/projects/${projectId}/shots/progress`, () => {
    return appStore.getShotProgress(projectId);
  });
}

// POST /api/v1/projects/:projectId/shots
export async function createShot(data: CreateShotRequest): Promise<ApiResult<Shot>> {
  if (!data.shotCode.trim()) {
    return errorResponse('VALIDATION_ERROR', 'Shot code is required');
  }
  if (data.frameEnd <= data.frameStart) {
    return errorResponse('VALIDATION_ERROR', 'Frame end must be greater than frame start');
  }
  // Phase 15 GAP-001 fix: Use project-scoped path
  return apiCall<Shot, BackendShotDto>(`POST /api/v1/projects/${data.projectId}/shots`, `/projects/${data.projectId}/shots`, () => {
    return appStore.addShot(data);
  }, { method: 'POST', body: adaptShotToBackend(data as Partial<Shot>), adapter: adaptShot });
}

// POST /api/v1/projects/:projectId/shots/bulk
export async function bulkCreateShots(data: BulkCreateShotsRequest): Promise<ApiResult<Shot[]>> {
  if (data.shots.length === 0) {
    return errorResponse('VALIDATION_ERROR', 'At least one shot is required');
  }
  // Phase 15 GAP-001 fix: Use project-scoped path
  const projectId = data.projectId ?? data.shots[0]?.projectId ?? 'default';
  return apiCall<Shot[], BackendShotDto[]>(`POST /api/v1/projects/${projectId}/shots/bulk`, `/projects/${projectId}/shots/bulk`, () => {
    return appStore.bulkCreateShots(data);
  }, { method: 'POST', body: data, adapter: adaptShots });
}

// PUT /api/v1/projects/:projectId/shots/:id
export async function updateShot(id: string, data: UpdateShotRequest, projectId?: string): Promise<ApiResult<Shot>> {
  // Phase 15 GAP-003 fix: Use project-scoped path
  const pid = projectId ?? (data as any).projectId ?? 'default';
  return apiCall<Shot, BackendShotDto>(`PUT /api/v1/projects/${pid}/shots/${id}`, `/projects/${pid}/shots/${id}`, () => {
    const result = appStore.updateShot(id, data);
    if (!result) throw new Error(`Shot ${id} not found`);
    return result;
  }, { method: 'PUT', body: adaptShotToBackend(data as Partial<Shot>), adapter: adaptShot });
}

// PUT /api/v1/projects/:projectId/shots/bulk-status
export async function bulkUpdateShotStatus(data: BulkUpdateShotStatusRequest, projectId?: string): Promise<ApiResult<number>> {
  if (data.shotIds.length === 0) {
    return errorResponse('VALIDATION_ERROR', 'At least one shot ID is required');
  }
  // Phase 15 GAP-003 fix: Use project-scoped path
  const pid = projectId ?? (data as any).projectId ?? 'default';
  return apiCall(`PUT /api/v1/projects/${pid}/shots/bulk-status`, `/projects/${pid}/shots/bulk-status`, () => {
    return appStore.bulkUpdateShotStatus(data);
  }, { method: 'PUT', body: data });
}

// DELETE /api/v1/projects/:projectId/shots/:id
export async function deleteShot(id: string, projectId?: string): Promise<ApiResult<boolean>> {
  // Phase 15 GAP-003 fix: Use project-scoped path
  const pid = projectId ?? 'default';
  return apiCall(`DELETE /api/v1/projects/${pid}/shots/${id}`, `/projects/${pid}/shots/${id}`, () => {
    const result = appStore.deleteShot(id);
    if (!result) throw new Error(`Shot ${id} not found`);
    return result;
  }, { method: 'DELETE' });
}

// POST /api/v1/projects/:projectId/shots/import-csv
export async function importShotsFromCSV(
  sequenceId: string,
  episodeId: string | undefined,
  projectId: string,
  rows: ShotCSVRow[],
): Promise<ApiResult<ShotImportResult>> {
  // Phase 15 GAP-001 fix: Use project-scoped path
  return apiCall(`POST /api/v1/projects/${projectId}/shots/import-csv`, `/projects/${projectId}/shots/import-csv`, () => {
    const result: ShotImportResult = { created: 0, skipped: 0, errors: [] };
    const validDepts = ['editorial', 'vfx', 'color', 'sound', 'music', 'graphics', 'subtitles', 'qc', 'other'];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row.shotCode.trim()) {
        result.errors.push({ row: i + 1, shotCode: row.shotCode, error: 'Shot code is required' });
        continue;
      }
      const frameStart = parseInt(row.frameStart, 10);
      const frameEnd = parseInt(row.frameEnd, 10);
      if (isNaN(frameStart) || isNaN(frameEnd) || frameEnd <= frameStart) {
        result.errors.push({ row: i + 1, shotCode: row.shotCode, error: 'Invalid frame range' });
        continue;
      }
      const dept = row.department.toLowerCase();
      if (!validDepts.includes(dept)) {
        result.errors.push({ row: i + 1, shotCode: row.shotCode, error: `Invalid department: ${row.department}` });
        continue;
      }
      // Check for duplicate shot code within the sequence
      const existing = appStore.getShotsBySequence(sequenceId);
      if (existing.some(s => s.shotCode === row.shotCode)) {
        result.skipped++;
        continue;
      }
      appStore.addShot({
        sequenceId,
        episodeId,
        projectId,
        shotCode: row.shotCode,
        frameStart,
        frameEnd,
        department: dept as ShotDepartment,
        priority: (row.priority?.toLowerCase() as ShotPriority) || 'medium',
        description: row.description,
        assignedTo: row.assignedTo ? row.assignedTo.split(',').map(s => s.trim()) : [],
      });
      result.created++;
    }
    return result;
  }, { method: 'POST', body: { sequenceId, episodeId, projectId, rows } });
}