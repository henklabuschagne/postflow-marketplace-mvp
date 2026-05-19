/**
 * PostFlow Mock API — Subtitles
 *
 * .NET equivalent: SubtitlesController.cs
 *   [Route("api/v1/projects/{projectId}/files/{fileId}/subtitles")]
 *
 * Endpoints:
 *   GET    .../subtitles/tracks                          → getTracks(projectId, fileId)
 *   GET    .../subtitles/tracks/:trackId                 → getTrack(projectId, fileId, trackId)
 *   POST   .../subtitles/tracks                          → createTrack(projectId, fileId, data)
 *   POST   .../subtitles/tracks/:trackId/cues            → createCue(projectId, fileId, trackId, data)
 *   PUT    .../subtitles/tracks/:trackId/cues/:cueId     → updateCue(...)
 *   DELETE .../subtitles/tracks/:trackId/cues/:cueId     → deleteCue(...)
 *   POST   .../subtitles/transcribe                      → transcribe(projectId, fileId, data)
 *   GET    .../subtitles/export                           → exportSubtitles(projectId, fileId, trackId, format)
 */

import type { ApiResult } from './types';
import { mockApiCall, apiCall, successResponse, notFoundResponse } from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface SubtitleTrack {
  id: string;
  fileId: string;
  language: string;
  label: string;
  isDefault: boolean;
  cueCount: number;
  createdAt: string;
}

export interface SubtitleCue {
  id: string;
  trackId: string;
  startTime: number;
  endTime: number;
  text: string;
  position?: { x: number; y: number };
  style?: Record<string, string>;
}

export interface CreateTrackPayload {
  language: string;
  label: string;
  isDefault?: boolean;
}

export interface CreateCuePayload {
  startTime: number;
  endTime: number;
  text: string;
}

export interface UpdateCuePayload {
  startTime?: number;
  endTime?: number;
  text?: string;
}

export interface TranscriptionRequest {
  language?: string;
  model?: 'standard' | 'enhanced';
  speakerDiarization?: boolean;
}

export interface TranscriptionJob {
  jobId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  trackId?: string;
}

// ─── API Functions ──────────────────────────────────────────────────

const basePath = (pId: string, fId: string) => `api/v1/projects/${pId}/files/${fId}/subtitles`;

export async function getTracks(projectId: string, fileId: string): Promise<ApiResult<SubtitleTrack[]>> {
  return apiCall(`GET /${basePath(projectId, fileId)}/tracks`, `/${basePath(projectId, fileId)}/tracks`, () => successResponse([]));
}

export async function getTrack(projectId: string, fileId: string, trackId: string): Promise<ApiResult<SubtitleTrack>> {
  return apiCall(`GET /${basePath(projectId, fileId)}/tracks/${trackId}`, `/${basePath(projectId, fileId)}/tracks/${trackId}`, () =>
    notFoundResponse('SubtitleTrack', trackId)
  );
}

export async function createTrack(projectId: string, fileId: string, data: CreateTrackPayload): Promise<ApiResult<SubtitleTrack>> {
  return apiCall(`POST /${basePath(projectId, fileId)}/tracks`, `/${basePath(projectId, fileId)}/tracks`, () =>
    successResponse({
      id: 'st-' + Date.now(), fileId, language: data.language,
      label: data.label, isDefault: data.isDefault ?? false, cueCount: 0,
      createdAt: new Date().toISOString(),
    }),
    { method: 'POST', body: data }
  );
}

export async function createCue(projectId: string, fileId: string, trackId: string, data: CreateCuePayload): Promise<ApiResult<SubtitleCue>> {
  return apiCall(`POST /${basePath(projectId, fileId)}/tracks/${trackId}/cues`, `/${basePath(projectId, fileId)}/tracks/${trackId}/cues`, () =>
    successResponse({
      id: 'cue-' + Date.now(), trackId, startTime: data.startTime,
      endTime: data.endTime, text: data.text,
    }),
    { method: 'POST', body: data }
  );
}

export async function updateCue(projectId: string, fileId: string, trackId: string, cueId: string, data: UpdateCuePayload): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(`PUT /${basePath(projectId, fileId)}/tracks/${trackId}/cues/${cueId}`, `/${basePath(projectId, fileId)}/tracks/${trackId}/cues/${cueId}`, () =>
    successResponse({ success: true }),
    { method: 'PUT', body: data }
  );
}

export async function deleteCue(projectId: string, fileId: string, trackId: string, cueId: string): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(`DELETE /${basePath(projectId, fileId)}/tracks/${trackId}/cues/${cueId}`, `/${basePath(projectId, fileId)}/tracks/${trackId}/cues/${cueId}`, () =>
    successResponse({ success: true }),
    { method: 'DELETE' }
  );
}

export async function transcribe(projectId: string, fileId: string, data: TranscriptionRequest): Promise<ApiResult<TranscriptionJob>> {
  return apiCall(`POST /${basePath(projectId, fileId)}/transcribe`, `/${basePath(projectId, fileId)}/transcribe`, () =>
    successResponse({ jobId: 'txn-' + Date.now(), status: 'queued' as const }),
    { method: 'POST', body: data }
  );
}

export async function exportSubtitles(projectId: string, fileId: string, trackId: string, format: string = 'srt'): Promise<ApiResult<{ downloadUrl: string }>> {
  return apiCall(`GET /${basePath(projectId, fileId)}/export?trackId=${trackId}&format=${format}`, `/${basePath(projectId, fileId)}/export`, () =>
    successResponse({ downloadUrl: `#export-${trackId}.${format}` }),
    { params: { trackId, format } }
  );
}