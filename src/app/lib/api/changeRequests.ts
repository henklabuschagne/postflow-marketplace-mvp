/**
 * PostFlow Mock API — Change Requests Controller
 *
 * .NET equivalent: ChangeRequestsController.cs
 *   [ApiController]
 *   [Route("api/[controller]")]
 *   public class ChangeRequestsController : ControllerBase
 *
 * Endpoints:
 *   GET    /api/change-requests              → getChangeRequests()
 *   POST   /api/change-requests              → addChangeRequest(data)
 *   PUT    /api/change-requests/:id/status   → updateChangeRequestStatus(id, status, reviewedBy)
 */

import { appStore } from '../appStore';
import type { ApiResult } from './types';
import type { ScheduleChangeRequest } from '../../types/schedule.types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
} from './config';

// ─── GET /api/change-requests ──────────────────────────────────────

export async function getChangeRequests(): Promise<ApiResult<ScheduleChangeRequest[]>> {
  return apiCall('GET /api/change-requests', '/change-requests', () => {
    return successResponse(appStore.changeRequests);
  });
}

// ─── POST /api/change-requests ─────────────────────────────────────

export async function addChangeRequest(request: ScheduleChangeRequest): Promise<ApiResult<ScheduleChangeRequest>> {
  return apiCall('POST /api/change-requests', '/change-requests', () => {
    appStore.addChangeRequest(request);
    return successResponse(request, 201);
  }, { method: 'POST', body: request });
}

// ─── PUT /api/change-requests/:id/status ───────────────────────────

export async function updateChangeRequestStatus(
  id: string,
  status: 'approved' | 'rejected',
  reviewedBy: string
): Promise<ApiResult<ScheduleChangeRequest>> {
  return apiCall(`PUT /api/change-requests/${id}/status`, `/change-requests/${id}/status`, () => {
    const updated = appStore.updateChangeRequestStatus(id, status, reviewedBy);
    if (!updated) return notFoundResponse('ChangeRequest', id);
    return successResponse(updated);
  }, { method: 'PUT', body: { status, reviewedBy } });
}