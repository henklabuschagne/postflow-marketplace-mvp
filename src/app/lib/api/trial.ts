/**
 * PostFlow Mock API — Trial Management (SuperAdmin)
 *
 * .NET equivalent: TrialController.cs
 *   [Route("api/v1/trial")]
 *
 * Endpoints:
 *   GET    /api/v1/trial/expiring            → getExpiringTrials()
 *   GET    /api/v1/trial/expired             → getExpiredTrials()
 *   POST   /api/v1/trial/send-notifications  → sendTrialNotifications()
 *   POST   /api/v1/trial/process-expired     → processExpiredTrials()
 *   POST   /api/v1/trial/extend              → extendTrial(data)
 */

import type { ApiResult } from './types';
import { mockApiCall, apiCall, successResponse } from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface TrialCompany {
  companyId: string;
  companyName: string;
  trialStartDate: string;
  trialEndDate: string;
  daysRemaining: number;
  usersCount: number;
  projectsCount: number;
  isActive: boolean;
}

export interface ExtendTrialPayload {
  companyId: string;
  additionalDays: number;
  reason?: string;
}

// ─── Mock Data ──────────────────────────────────────────────────────

const mockExpiring: TrialCompany[] = [
  { companyId: 'c-1', companyName: 'Indie Films Co', trialStartDate: '2026-02-15', trialEndDate: '2026-03-15', daysRemaining: 5, usersCount: 3, projectsCount: 2, isActive: true },
  { companyId: 'c-2', companyName: 'Vortex Media', trialStartDate: '2026-02-20', trialEndDate: '2026-03-20', daysRemaining: 10, usersCount: 5, projectsCount: 4, isActive: true },
];

// ─── API Functions ──────────────────────────────────────────────────

export async function getExpiringTrials(): Promise<ApiResult<TrialCompany[]>> {
  return apiCall('GET /api/v1/trial/expiring', '/v1/trial/expiring', () => successResponse(mockExpiring));
}

export async function getExpiredTrials(): Promise<ApiResult<TrialCompany[]>> {
  return apiCall('GET /api/v1/trial/expired', '/v1/trial/expired', () =>
    successResponse([
      { companyId: 'c-3', companyName: 'Old Studio LLC', trialStartDate: '2026-01-01', trialEndDate: '2026-01-31', daysRemaining: 0, usersCount: 2, projectsCount: 1, isActive: false },
    ])
  );
}

export async function sendTrialNotifications(): Promise<ApiResult<{ sent: number }>> {
  return apiCall('POST /api/v1/trial/send-notifications', '/v1/trial/send-notifications', () => successResponse({ sent: 2 }), { method: 'POST' });
}

export async function processExpiredTrials(): Promise<ApiResult<{ processed: number }>> {
  return apiCall('POST /api/v1/trial/process-expired', '/v1/trial/process-expired', () => successResponse({ processed: 1 }), { method: 'POST' });
}

export async function extendTrial(data: ExtendTrialPayload): Promise<ApiResult<{ newEndDate: string }>> {
  return apiCall('POST /api/v1/trial/extend', '/v1/trial/extend', () =>
    successResponse({ newEndDate: new Date(Date.now() + data.additionalDays * 86400000).toISOString() }),
    { method: 'POST', body: data }
  );
}