/**
 * PostFlow Mock API — User Availability Controller
 *
 * .NET equivalent: UserAvailabilityController.cs
 *   [ApiController]
 *   [Route("api/[controller]")]
 *   public class UserAvailabilityController : ControllerBase
 *
 * Endpoints:
 *   GET    /api/user-availability            → getUserAvailability()
 *   POST   /api/user-availability            → addUserAvailability(data)
 *   DELETE /api/user-availability/:id        → removeUserAvailability(id)
 */

import { appStore } from '../appStore';
import type { ApiResult } from './types';
import type { UserAvailability } from '../../types/schedule.types';
import {
  mockApiCall,
  apiCall,
  successResponse,
} from './config';

// ─── GET /api/user-availability ────────────────────────────────────

export async function getUserAvailability(): Promise<ApiResult<UserAvailability[]>> {
  return apiCall('GET /api/user-availability', '/user-availability', () => {
    return successResponse(appStore.userAvailability);
  });
}

// ─── POST /api/user-availability ───────────────────────────────────

export async function addUserAvailability(availability: UserAvailability): Promise<ApiResult<UserAvailability>> {
  return apiCall('POST /api/user-availability', '/user-availability', () => {
    appStore.addUserAvailability(availability);
    return successResponse(availability, 201);
  }, { method: 'POST', body: availability });
}

// ─── DELETE /api/user-availability/:id ─────────────────────────────

export async function removeUserAvailability(id: string): Promise<ApiResult<{ deleted: boolean }>> {
  return apiCall(`DELETE /api/user-availability/${id}`, `/user-availability/${id}`, () => {
    appStore.removeUserAvailability(id);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}