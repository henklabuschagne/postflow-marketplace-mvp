/**
 * PostFlow Mock API — Usage Limits
 *
 * .NET equivalent: UsageController.cs
 *   [Route("api/v1/usage")]
 *
 * Endpoints:
 *   GET    /api/v1/usage/check              → checkUsageLimits()
 *   GET    /api/v1/usage/can-create-project → canCreateProject()
 *   GET    /api/v1/usage/can-add-user       → canAddUser()
 *   POST   /api/v1/usage/refresh            → refreshUsageStats()
 */

import { mockApiCall, apiCall, successResponse } from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface UsageLimits {
  projects: { current: number; limit: number; remaining: number };
  users: { current: number; limit: number; remaining: number };
  storage: { currentGb: number; limitGb: number; remainingGb: number };
  bandwidth: { currentGb: number; limitGb: number; remainingGb: number };
  tier: string;
}

export interface CanPerformAction {
  allowed: boolean;
  reason?: string;
  currentCount: number;
  limit: number;
  upgradeUrl?: string;
}

// ─── API Functions ──────────────────────────────────────────────────

export async function checkUsageLimits(): Promise<ApiResult<UsageLimits>> {
  return apiCall('GET /api/v1/usage/check', '/v1/usage/check', () =>
    successResponse({
      projects: { current: 12, limit: 25, remaining: 13 },
      users: { current: 8, limit: 15, remaining: 7 },
      storage: { currentGb: 245, limitGb: 500, remainingGb: 255 },
      bandwidth: { currentGb: 82, limitGb: 1000, remainingGb: 918 },
      tier: 'professional',
    })
  );
}

export async function canCreateProject(): Promise<ApiResult<CanPerformAction>> {
  return apiCall('GET /api/v1/usage/can-create-project', '/v1/usage/can-create-project', () =>
    successResponse({ allowed: true, currentCount: 12, limit: 25 })
  );
}

export async function canAddUser(): Promise<ApiResult<CanPerformAction>> {
  return apiCall('GET /api/v1/usage/can-add-user', '/v1/usage/can-add-user', () =>
    successResponse({ allowed: true, currentCount: 8, limit: 15 })
  );
}

export async function refreshUsageStats(): Promise<ApiResult<UsageLimits>> {
  return apiCall('POST /api/v1/usage/refresh', '/v1/usage/refresh', () =>
    successResponse({
      projects: { current: 12, limit: 25, remaining: 13 },
      users: { current: 8, limit: 15, remaining: 7 },
      storage: { currentGb: 245, limitGb: 500, remainingGb: 255 },
      bandwidth: { currentGb: 82, limitGb: 1000, remainingGb: 918 },
      tier: 'professional',
    }),
    { method: 'POST' }
  );
}