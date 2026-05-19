/**
 * PostFlow Mock API — Collaboration
 *
 * .NET equivalent: CollaborationController.cs
 *   [Route("api/v1/projects/{projectId}/collaboration")]
 *
 * Endpoints:
 *   GET    .../collaboration/sessions                          → getSessions(projectId)
 *   POST   .../collaboration/sessions                          → createSession(projectId, data)
 *   GET    .../collaboration/presence                           → getPresence(projectId)
 *   PUT    .../collaboration/presence                           → updatePresence(projectId, data)
 *   POST   .../collaboration/sessions/:sessionId/annotations   → createAnnotation(projectId, sessionId, data)
 */

import { mockApiCall, apiCall, successResponse } from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface CollaborationSession {
  id: string;
  projectId: string;
  name: string;
  fileId?: string;
  createdBy: string;
  participants: string[];
  isActive: boolean;
  createdAt: string;
}

export interface UserPresence {
  userId: string;
  userName: string;
  avatar?: string;
  status: 'online' | 'idle' | 'viewing' | 'editing';
  currentFile?: string;
  currentTimecode?: number;
  lastSeenAt: string;
}

export interface CreateSessionPayload {
  name: string;
  fileId?: string;
  participants?: string[];
}

export interface UpdatePresencePayload {
  status: string;
  currentFile?: string;
  currentTimecode?: number;
}

export interface CreateAnnotationPayload {
  type: 'drawing' | 'text' | 'arrow' | 'shape';
  timecode: number;
  data: Record<string, unknown>;
  content?: string;
}

// ─── API Functions ──────────────────────────────────────────────────

export async function getSessions(projectId: string): Promise<ApiResult<CollaborationSession[]>> {
  return apiCall(`GET /api/v1/projects/${projectId}/collaboration/sessions`, `/v1/projects/${projectId}/collaboration/sessions`, () =>
    successResponse([
      {
        id: 'cs-1', projectId, name: 'Color Review Session',
        createdBy: 'user-1', participants: ['user-1', 'user-2'],
        isActive: true, createdAt: new Date().toISOString(),
      },
    ])
  );
}

export async function createSession(projectId: string, data: CreateSessionPayload): Promise<ApiResult<CollaborationSession>> {
  return apiCall(`POST /api/v1/projects/${projectId}/collaboration/sessions`, `/v1/projects/${projectId}/collaboration/sessions`, () =>
    successResponse({
      id: 'cs-' + Date.now(), projectId, name: data.name,
      createdBy: 'current-user', participants: data.participants ?? [],
      isActive: true, createdAt: new Date().toISOString(),
    }),
    { method: 'POST', body: data }
  );
}

export async function getPresence(projectId: string): Promise<ApiResult<UserPresence[]>> {
  return apiCall(`GET /api/v1/projects/${projectId}/collaboration/presence`, `/v1/projects/${projectId}/collaboration/presence`, () =>
    successResponse([
      { userId: 'user-1', userName: 'Alex Rivera', status: 'editing' as const, lastSeenAt: new Date().toISOString() },
      { userId: 'user-2', userName: 'Jordan Lee', status: 'viewing' as const, lastSeenAt: new Date().toISOString() },
    ])
  );
}

export async function updatePresence(projectId: string, data: UpdatePresencePayload): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(`PUT /api/v1/projects/${projectId}/collaboration/presence`, `/v1/projects/${projectId}/collaboration/presence`, () =>
    successResponse({ success: true }),
    { method: 'PUT', body: data }
  );
}

export async function createAnnotation(projectId: string, sessionId: string, data: CreateAnnotationPayload): Promise<ApiResult<{ id: string }>> {
  return apiCall(`POST /api/v1/projects/${projectId}/collaboration/sessions/${sessionId}/annotations`, `/v1/projects/${projectId}/collaboration/sessions/${sessionId}/annotations`, () =>
    successResponse({ id: 'ann-' + Date.now() }),
    { method: 'POST', body: data }
  );
}