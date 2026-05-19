/**
 * PostFlow Mock API — Media Processing
 *
 * .NET equivalent: MediaController.cs
 *   [Route("api/v1/media")]
 *
 * Endpoints:
 *   POST   /api/v1/media/analyze              → analyzeMedia(data)
 *   POST   /api/v1/media/generate-thumbnail   → generateThumbnail(data)
 *   POST   /api/v1/media/generate-proxy       → generateProxy(data)
 */

import type { ApiResult } from './types';
import { mockApiCall, apiCall, successResponse } from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface AnalyzeMediaPayload {
  fileId: string;
  analysisType?: 'full' | 'quick' | 'audio_only';
}

export interface MediaAnalysis {
  fileId: string;
  duration: number;
  resolution: string;
  frameRate: number;
  codec: string;
  bitrate: number;
  audioChannels: number;
  audioSampleRate: number;
  colorSpace?: string;
  hdr?: boolean;
}

export interface GenerateThumbnailPayload {
  fileId: string;
  timecode?: number;
  width?: number;
  height?: number;
}

export interface GenerateProxyPayload {
  fileId: string;
  quality?: 'low' | 'medium' | 'high';
}

export interface JobResponse {
  jobId: string;
  status: 'queued' | 'processing' | 'completed';
  resultUrl?: string;
}

// ─── API Functions ──────────────────────────────────────────────────

export async function analyzeMedia(data: AnalyzeMediaPayload): Promise<ApiResult<MediaAnalysis>> {
  return apiCall('POST /api/v1/media/analyze', '/media/analyze', () =>
    successResponse({
      fileId: data.fileId,
      duration: 3600, resolution: '3840x2160', frameRate: 23.976,
      codec: 'H.264', bitrate: 50000000, audioChannels: 6,
      audioSampleRate: 48000, colorSpace: 'Rec.709', hdr: false,
    })
  , { method: 'POST', body: data });
}

export async function generateThumbnail(data: GenerateThumbnailPayload): Promise<ApiResult<JobResponse>> {
  return apiCall('POST /api/v1/media/generate-thumbnail', '/media/generate-thumbnail', () =>
    successResponse({ jobId: 'thumb-' + Date.now(), status: 'queued' as const })
  , { method: 'POST', body: data });
}

export async function generateProxy(data: GenerateProxyPayload): Promise<ApiResult<JobResponse>> {
  return apiCall('POST /api/v1/media/generate-proxy', '/media/generate-proxy', () =>
    successResponse({ jobId: 'proxy-' + Date.now(), status: 'queued' as const })
  , { method: 'POST', body: data });
}