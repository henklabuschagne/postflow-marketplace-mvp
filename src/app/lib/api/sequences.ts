/**
 * Phase 1: Sequences API Module
 *
 * REST mapping:
 *   GET    /api/episodes/:episodeId/sequences
 *   POST   /api/episodes/:episodeId/sequences
 *   PUT    /api/sequences/:id
 *   DELETE /api/sequences/:id
 */

import { mockApiCall, apiCall, errorResponse } from './config';
import type { ApiResult } from './types';
import type { Sequence, CreateSequenceRequest, UpdateSequenceRequest } from '../../types/production.types';
import {
  adaptSequences, adaptSequence,
  type BackendSequenceDto,
} from './adapters';

// GET /api/episodes/:episodeId/sequences
export async function getSequencesByEpisode(episodeId: string): Promise<ApiResult<Sequence[]>> {
  return apiCall<Sequence[], BackendSequenceDto[]>(`GET /api/episodes/${episodeId}/sequences`, `/episodes/${episodeId}/sequences`, () => {
    return appStore.getSequencesByEpisode(episodeId);
  }, { adapter: adaptSequences });
}

// POST /api/episodes/:episodeId/sequences
export async function createSequence(data: CreateSequenceRequest): Promise<ApiResult<Sequence>> {
  if (!data.name.trim()) {
    return errorResponse('VALIDATION_ERROR', 'Sequence name is required');
  }
  return apiCall<Sequence, BackendSequenceDto>(`POST /api/episodes/${data.episodeId}/sequences`, `/episodes/${data.episodeId}/sequences`, () => {
    return appStore.addSequence(data);
  }, { method: 'POST', body: data, adapter: adaptSequence });
}

// PUT /api/sequences/:id
export async function updateSequence(id: string, data: UpdateSequenceRequest): Promise<ApiResult<Sequence>> {
  return apiCall<Sequence, BackendSequenceDto>(`PUT /api/sequences/${id}`, `/sequences/${id}`, () => {
    const result = appStore.updateSequence(id, data);
    if (!result) throw new Error(`Sequence ${id} not found`);
    return result;
  }, { method: 'PUT', body: data, adapter: adaptSequence });
}

// DELETE /api/sequences/:id
export async function deleteSequence(id: string): Promise<ApiResult<boolean>> {
  return apiCall(`DELETE /api/sequences/${id}`, `/sequences/${id}`, () => {
    const result = appStore.deleteSequence(id);
    if (!result) throw new Error(`Sequence ${id} not found`);
    return result;
  }, { method: 'DELETE' });
}