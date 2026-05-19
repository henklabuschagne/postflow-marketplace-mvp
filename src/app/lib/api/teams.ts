/**
 * PostFlow Mock API — Teams Controller
 *
 * .NET equivalent: TeamsController.cs
 *   [ApiController]
 *   [Route("api/v1/projects/{projectId}/teams")]
 *   public class TeamsController : ControllerBase
 *
 * EXG-003 fix: Real-mode paths now use project-scoped routes matching BE.
 *
 * Endpoints:
 *   GET    /api/v1/projects/:projectId/teams           → getTeamMembers()
 *   GET    /api/v1/projects/:projectId/teams            → getTeamByProject(projectId)
 *   POST   /api/v1/projects/:projectId/teams           → addTeamMember(data)
 *   PUT    /api/v1/projects/:projectId/teams/:id       → updateTeamMember(id, data)
 *   DELETE /api/v1/projects/:projectId/teams/:id       → removeTeamMember(id)
 *   POST   /api/v1/projects/:projectId/teams/invitations → createInvitation(data)
 *   DELETE /api/v1/projects/:projectId/teams/invitations/:id → removeInvitation(id)
 */

import { appStore, type TeamMember } from '../appStore';
import type { PendingInvitation } from '../teamManagementMockData';
import type { ApiResult } from './types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
  validationErrorResponse,
} from './config';

// ─── GET /api/teams ─────────────────────────────────────────────────
// EXG-003 fix: Use project-scoped path when projectId is provided

export async function getTeamMembers(filters?: {
  projectId?: string;
  role?: string;
  status?: 'active' | 'inactive';
}): Promise<ApiResult<TeamMember[]>> {
  const realPath = filters?.projectId ? `/projects/${filters.projectId}/teams` : '/teams';
  return apiCall('GET /api/teams', realPath, () => {
    let members = [...appStore.teamMembers];

    if (filters?.projectId) {
      members = members.filter(m => m.projectId === filters.projectId);
    }
    if (filters?.role) {
      members = members.filter(m => m.role === filters.role);
    }
    if (filters?.status) {
      members = members.filter(m => m.status === filters.status);
    }

    return successResponse(members);
  }, { method: 'GET', params: filters });
}

// ─── GET /api/projects/:projectId/team ──────────────────────────────

export async function getTeamByProject(
  projectId: string
): Promise<ApiResult<TeamMember[]>> {
  return apiCall(`GET /api/projects/${projectId}/team`, `/projects/${projectId}/team`, () => {
    return successResponse(appStore.getTeamByProject(projectId));
  });
}

// ─── POST /api/teams ────────────────────────────────────────────────
// EXG-003 fix: Use project-scoped path

export interface AddTeamMemberPayload {
  projectId: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
  workflows: string[];
  color?: string;
}

export async function addTeamMember(
  data: AddTeamMemberPayload
): Promise<ApiResult<TeamMember>> {
  // EXG-003 fix: Use project-scoped path
  const realPath = data.projectId ? `/projects/${data.projectId}/teams` : '/teams';
  return apiCall('POST /api/teams', realPath, () => {
    const errors: Record<string, string[]> = {};
    if (!data.name?.trim()) errors.name = ['Name is required'];
    if (!data.email?.trim()) errors.email = ['Email is required'];
    if (!data.projectId) errors.projectId = ['Project is required'];
    if (!data.role) errors.role = ['Role is required'];
    if (Object.keys(errors).length > 0) return validationErrorResponse(errors);

    const member = appStore.addTeamMember(data);
    return successResponse(member, 201);
  }, { method: 'POST', body: data });
}

// ─── PUT /api/teams/:id ─────────────────────────────────────────────
// EXG-003 fix: Use project-scoped path

export interface UpdateTeamMemberPayload {
  name?: string;
  email?: string;
  role?: string;
  workflows?: string[];
  color?: string;
  status?: 'active' | 'inactive';
}

export async function updateTeamMember(
  id: string,
  data: UpdateTeamMemberPayload,
  projectId?: string
): Promise<ApiResult<TeamMember>> {
  // EXG-003 fix: Use project-scoped path
  const realPath = projectId ? `/projects/${projectId}/teams/${id}` : `/teams/${id}`;
  return apiCall(`PUT /api/teams/${id}`, realPath, () => {
    const updated = appStore.updateTeamMember(id, data);
    if (!updated) return notFoundResponse('TeamMember', id);
    return successResponse(updated);
  }, { method: 'PUT', body: data });
}

// ─── DELETE /api/teams/:id ──────────────────────────────────────────
// EXG-003 fix: Use project-scoped path

export async function removeTeamMember(
  id: string,
  projectId?: string
): Promise<ApiResult<{ removed: boolean }>> {
  // EXG-003 fix: Use project-scoped path
  const realPath = projectId ? `/projects/${projectId}/teams/${id}` : `/teams/${id}`;
  return apiCall(`DELETE /api/teams/${id}`, realPath, () => {
    const result = appStore.removeTeamMember(id);
    if (!result) return notFoundResponse('TeamMember', id);
    return successResponse({ removed: true });
  }, { method: 'DELETE' });
}

// ─── POST /api/teams/invitations ───────────────────────────────────
// EXG-003 fix: Use project-scoped path

export interface CreateInvitationPayload {
  email: string;
  role: string;
  workflows: string[];
  invitedBy: string;
}

export async function createInvitation(
  data: CreateInvitationPayload,
  projectId?: string
): Promise<ApiResult<PendingInvitation>> {
  // EXG-003 fix: Use project-scoped path
  const realPath = projectId ? `/projects/${projectId}/teams/invitations` : '/teams/invitations';
  return apiCall('POST /api/teams/invitations', realPath, () => {
    const errors: Record<string, string[]> = {};
    if (!data.email?.trim()) errors.email = ['Email is required'];
    if (!data.role?.trim()) errors.role = ['Role is required'];
    if (Object.keys(errors).length > 0) return validationErrorResponse(errors);

    const invitation: PendingInvitation = {
      id: `inv-${Date.now()}`,
      email: data.email.trim(),
      role: data.role,
      workflows: data.workflows || [],
      invitedBy: data.invitedBy,
      invitedDate: new Date().toISOString().split('T')[0],
      expiresDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    };
    appStore.addInvitation(invitation);
    return successResponse(invitation, 201);
  }, { method: 'POST', body: data });
}

// ─── DELETE /api/teams/invitations/:id ─────────────────────────────

export async function removeInvitation(id: string): Promise<ApiResult<{ deleted: boolean }>> {
  return apiCall(`DELETE /api/teams/invitations/${id}`, `/teams/invitations/${id}`, () => {
    appStore.removeInvitation(id);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}