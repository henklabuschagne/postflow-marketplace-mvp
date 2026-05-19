/**
 * PostFlow API — Search Controller
 *
 * Phase 15 GAP-007 fix: Creates FE API module for SearchController.
 *
 * .NET equivalent: SearchController.cs
 *   [Authorize]
 *   [ApiController]
 *   [Route("api/v1/search")]
 *
 * Endpoints:
 *   GET /api/v1/search?query=&entityTypes=&projectId=&limit=  → globalSearch()
 */

import type { ApiResult } from './types';
import {
  apiCall,
  successResponse,
} from './config';

// ─── Types ───

export interface SearchResult {
  id: string;
  entityType: string;   // 'project', 'shot', 'deliverable', 'file', 'comment', 'user'
  title: string;
  description?: string;
  projectId?: string;
  projectName?: string;
  matchField: string;
  matchSnippet: string;
  createdAt: string;
  updatedAt: string;
  relevanceScore: number;
}

export interface SearchParams {
  query: string;
  entityTypes?: string[];
  projectId?: string;
  limit?: number;
}

// ─── API Functions ───

// GET /api/v1/search
export async function globalSearch(
  params: SearchParams
): Promise<ApiResult<SearchResult[]>> {
  const queryParams: Record<string, string> = {
    query: params.query,
  };
  if (params.projectId) queryParams.projectId = params.projectId;
  if (params.limit) queryParams.limit = String(params.limit);
  // entityTypes[] handled as repeated query params by backend
  // For mock, pass as comma-separated
  if (params.entityTypes?.length) {
    queryParams.entityTypes = params.entityTypes.join(',');
  }

  return apiCall<SearchResult[]>(
    `GET /api/v1/search?query=${params.query}`,
    '/search',
    () => {
      // Mock: return empty results for now (search is server-side in production)
      return successResponse<SearchResult[]>([]);
    },
    { params: queryParams }
  );
}
