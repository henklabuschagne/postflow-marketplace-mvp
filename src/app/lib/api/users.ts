/**
 * PostFlow API — Users Module
 *
 * .NET equivalent: UsersController.cs
 *   [Authorize]
 *   [ApiController]
 *   [Route("api/v1/users")]
 *   public class UsersController : ControllerBase
 *
 * Endpoints:
 *   GET  /api/v1/users/me  → getCurrentUser()
 *   PUT  /api/v1/users/me  → updateCurrentUser(data)
 */

import type { ApiResult } from './types';
import {
  apiCall,
  successResponse,
  validationErrorResponse,
} from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  globalRole: string;
  companyId?: string;
  companyName?: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUserPayload {
  fullName?: string;
  avatarUrl?: string;
  phone?: string;
  timezone?: string;
  language?: string;
}

// ─── GET /users/me ──────────────────────────────────────────────────

export async function getCurrentUser(): Promise<ApiResult<CurrentUser>> {
  return apiCall(
    'GET /api/v1/users/me',
    '/users/me',
    () => successResponse({
      id: 'current-user',
      email: 'user@postflow.io',
      fullName: 'Current User',
      globalRole: 'member',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
  );
}

// ─── PUT /users/me ──────────────────────────────────────────────────

export async function updateCurrentUser(
  data: UpdateUserPayload
): Promise<ApiResult<CurrentUser>> {
  return apiCall(
    'PUT /api/v1/users/me',
    '/users/me',
    () => {
      if (data.fullName !== undefined && !data.fullName.trim()) {
        return validationErrorResponse({ fullName: ['Name cannot be empty'] });
      }
      return successResponse({
        id: 'current-user',
        email: 'user@postflow.io',
        fullName: data.fullName || 'Current User',
        avatarUrl: data.avatarUrl,
        globalRole: 'member',
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    },
    { method: 'PUT', body: data }
  );
}
