/**
 * Phase 1: Episodes API Module
 *
 * REST mapping:
 *   GET    /api/projects/:projectId/episodes
 *   POST   /api/projects/:projectId/episodes
 *   PUT    /api/episodes/:id
 *   DELETE /api/episodes/:id
 */

import { mockApiCall, apiCall, errorResponse } from './config';
import type { ApiResult } from './types';
import type { Episode, CreateEpisodeRequest, UpdateEpisodeRequest } from '../../types/production.types';
import {
  adaptEpisodes, adaptEpisode,
  type BackendEpisodeDto,
} from './adapters';

// GET /api/projects/:projectId/episodes
export async function getEpisodesByProject(projectId: string): Promise<ApiResult<Episode[]>> {
  return apiCall<Episode[], BackendEpisodeDto[]>(`GET /api/projects/${projectId}/episodes`, `/projects/${projectId}/episodes`, () => {
    return appStore.getEpisodesByProject(projectId);
  }, { adapter: adaptEpisodes });
}

// POST /api/projects/:projectId/episodes
export async function createEpisode(data: CreateEpisodeRequest): Promise<ApiResult<Episode>> {
  if (!data.name.trim()) {
    return errorResponse('VALIDATION_ERROR', 'Episode name is required');
  }
  if (data.episodeNumber < 1) {
    return errorResponse('VALIDATION_ERROR', 'Episode number must be positive');
  }
  return apiCall<Episode, BackendEpisodeDto>(`POST /api/projects/${data.projectId}/episodes`, `/projects/${data.projectId}/episodes`, () => {
    return appStore.addEpisode(data);
  }, { method: 'POST', body: data, adapter: adaptEpisode });
}

// PUT /api/episodes/:id
export async function updateEpisode(id: string, data: UpdateEpisodeRequest): Promise<ApiResult<Episode>> {
  return apiCall<Episode, BackendEpisodeDto>(`PUT /api/episodes/${id}`, `/episodes/${id}`, () => {
    const result = appStore.updateEpisode(id, data);
    if (!result) throw new Error(`Episode ${id} not found`);
    return result;
  }, { method: 'PUT', body: data, adapter: adaptEpisode });
}

// DELETE /api/episodes/:id
export async function deleteEpisode(id: string): Promise<ApiResult<boolean>> {
  return apiCall(`DELETE /api/episodes/${id}`, `/episodes/${id}`, () => {
    const result = appStore.deleteEpisode(id);
    if (!result) throw new Error(`Episode ${id} not found`);
    return result;
  }, { method: 'DELETE' });
}