/**
 * PostFlow Mock API — File Comparison
 *
 * .NET equivalent: FileComparisonController.cs
 *   [Route("api/v1/file-comparison")]
 *
 * Endpoints:
 *   GET    /api/v1/file-comparison/:fileId             → getComparisons(fileId)
 *   GET    /api/v1/file-comparison/detail/:comparisonId → getComparison(comparisonId)
 *   POST   /api/v1/file-comparison/compare              → compareVersions(data)
 *   DELETE /api/v1/file-comparison/:comparisonId        → deleteComparison(comparisonId)
 *   POST   /api/v1/file-comparison/visual-diff           → getVisualDiff(data)
 */

import { mockApiCall, apiCall, successResponse, notFoundResponse } from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface FileComparison {
  id: string;
  fileId: string;
  versionA: string;
  versionB: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  diffSummary?: { added: number; removed: number; changed: number };
  createdAt: string;
}

export interface CompareVersionsPayload {
  fileId: string;
  versionAId: string;
  versionBId: string;
}

export interface ComparisonDiff {
  comparisonId: string;
  differences: Array<{ type: string; timecode?: number; description: string }>;
  similarity: number;
}

export interface VisualDiffPayload {
  fileId: string;
  versionAId: string;
  versionBId: string;
  timecode: number;
}

export interface VisualDiffResponse {
  diffImageUrl: string;
  differencePercentage: number;
  regions: Array<{ x: number; y: number; width: number; height: number }>;
}

// ─── API Functions ──────────────────────────────────────────────────

export async function getComparisons(fileId: string): Promise<ApiResult<FileComparison[]>> {
  return apiCall(`GET /api/v1/file-comparison/${fileId}`, `/v1/file-comparison/${fileId}`, () => successResponse([]));
}

export async function getComparison(comparisonId: string): Promise<ApiResult<FileComparison>> {
  return apiCall(`GET /api/v1/file-comparison/detail/${comparisonId}`, `/v1/file-comparison/detail/${comparisonId}`, () =>
    notFoundResponse('Comparison', comparisonId)
  );
}

export async function compareVersions(data: CompareVersionsPayload): Promise<ApiResult<ComparisonDiff>> {
  return apiCall('POST /api/v1/file-comparison/compare', '/v1/file-comparison/compare', () =>
    successResponse({
      comparisonId: 'cmp-' + Date.now(),
      differences: [],
      similarity: 0.95,
    }),
    { method: 'POST', body: data }
  );
}

export async function deleteComparison(comparisonId: string): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(`DELETE /api/v1/file-comparison/${comparisonId}`, `/v1/file-comparison/${comparisonId}`, () =>
    successResponse({ success: true }),
    { method: 'DELETE' }
  );
}

export async function getVisualDiff(data: VisualDiffPayload): Promise<ApiResult<VisualDiffResponse>> {
  return apiCall('POST /api/v1/file-comparison/visual-diff', '/v1/file-comparison/visual-diff', () =>
    successResponse({
      diffImageUrl: '',
      differencePercentage: 2.3,
      regions: [],
    }),
    { method: 'POST', body: data }
  );
}