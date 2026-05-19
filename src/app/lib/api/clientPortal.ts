/**
 * PostFlow Mock API — Client Portal
 *
 * .NET equivalent: ClientPortalController.cs
 *   [Route("api/v1/client-portal")]
 *
 * Endpoints:
 *   GET    /api/v1/client-portal/:token/project     → getPortalProject(token)
 *   GET    /api/v1/client-portal/:token/files        → getPortalFiles(token)
 *   POST   /api/v1/client-portal/:token/feedback     → submitFeedback(token, data)
 *   POST   /api/v1/client-portal/projects/:projectId/generate-link → generateLink(projectId, data)
 */

import { mockApiCall, apiCall, successResponse } from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface PortalProject {
  id: string;
  name: string;
  description?: string;
  status: string;
  thumbnail?: string;
  deliverables: PortalDeliverable[];
}

export interface PortalDeliverable {
  id: string;
  name: string;
  status: string;
  latestVersionUrl?: string;
  thumbnailUrl?: string;
}

export interface PortalFile {
  id: string;
  name: string;
  type: string;
  size: number;
  url: string;
  thumbnailUrl?: string;
}

export interface SubmitFeedbackPayload {
  content: string;
  deliverableId?: string;
  timestamp?: number;
  rating?: number;
}

export interface GenerateLinkPayload {
  deliverableIds?: string[];
  expiresInDays?: number;
  password?: string;
  permissions?: { canComment: boolean; canDownload: boolean };
}

export interface GeneratedLink {
  token: string;
  url: string;
  expiresAt: string;
}

// ─── API Functions ──────────────────────────────────────────────────

export async function getPortalProject(token: string): Promise<ApiResult<PortalProject>> {
  return apiCall(`GET /api/v1/client-portal/${token}/project`, `/client-portal/${token}/project`, () =>
    successResponse({
      id: 'proj-1',
      name: 'Project Alpha — Client Review',
      status: 'in_review',
      deliverables: [
        { id: 'del-1', name: 'Episode 1 - Final Cut', status: 'pending_review' },
        { id: 'del-2', name: 'Episode 2 - Rough Cut', status: 'in_progress' },
      ],
    })
  );
}

export async function getPortalFiles(token: string): Promise<ApiResult<PortalFile[]>> {
  return apiCall(`GET /api/v1/client-portal/${token}/files`, `/client-portal/${token}/files`, () =>
    successResponse([
      { id: 'f-1', name: 'EP01_FinalCut_v3.mp4', type: 'video', size: 2147483648, url: '#' },
      { id: 'f-2', name: 'EP02_RoughCut_v1.mp4', type: 'video', size: 1073741824, url: '#' },
    ])
  );
}

export async function submitFeedback(token: string, data: SubmitFeedbackPayload): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(`POST /api/v1/client-portal/${token}/feedback`, `/client-portal/${token}/feedback`, () =>
    successResponse({ success: true })
  , { method: 'POST', body: data });
}

export async function generateLink(projectId: string, data: GenerateLinkPayload): Promise<ApiResult<GeneratedLink>> {
  return apiCall(`POST /api/v1/client-portal/projects/${projectId}/generate-link`, `/client-portal/projects/${projectId}/generate-link`, () =>
    successResponse({
      token: 'cl-' + Math.random().toString(36).substring(2, 12),
      url: `https://app.postflow.io/review/cl-abc123`,
      expiresAt: new Date(Date.now() + (data.expiresInDays ?? 7) * 86400000).toISOString(),
    })
  , { method: 'POST', body: data });
}