/**
 * PostFlow Mock API — Timeline
 *
 * .NET equivalent: TimelineController.cs
 *   [Route("api/v1/projects/{projectId}/timeline")]
 *
 * Endpoints:
 *   POST   .../timeline/conform   → conformTimeline(projectId, data)
 *   POST   .../timeline/export    → exportTimeline(projectId, data)
 */

import { mockApiCall, apiCall, successResponse } from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface ConformTimelinePayload {
  sourceEdlUrl: string;
  targetVersion?: string;
  options?: {
    matchBy?: 'timecode' | 'filename' | 'reel';
    autoRelink?: boolean;
  };
}

export interface ConformResult {
  jobId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  matchedClips: number;
  unmatchedClips: number;
  warnings: string[];
}

export interface ExportTimelinePayload {
  format: 'edl' | 'xml' | 'aaf' | 'otio';
  versionId?: string;
  options?: {
    includeMarkers?: boolean;
    includeComments?: boolean;
    frameRate?: number;
  };
}

export interface ExportTimelineResult {
  jobId: string;
  status: 'queued' | 'processing' | 'completed';
  downloadUrl?: string;
}

// ─── API Functions ──────────────────────────────────────────────────

export async function conformTimeline(projectId: string, data: ConformTimelinePayload): Promise<ApiResult<ConformResult>> {
  return apiCall(`POST /api/v1/projects/${projectId}/timeline/conform`, `/projects/${projectId}/timeline/conform`, () =>
    successResponse({
      jobId: 'conform-' + Date.now(),
      status: 'queued' as const,
      matchedClips: 0,
      unmatchedClips: 0,
      warnings: [],
    })
  , { method: 'POST', body: data });
}

export async function exportTimeline(projectId: string, data: ExportTimelinePayload): Promise<ApiResult<ExportTimelineResult>> {
  return apiCall(`POST /api/v1/projects/${projectId}/timeline/export`, `/projects/${projectId}/timeline/export`, () =>
    successResponse({
      jobId: 'tl-export-' + Date.now(),
      status: 'queued' as const,
    })
  , { method: 'POST', body: data });
}