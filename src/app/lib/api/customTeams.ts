/**
 * PostFlow Mock API — Custom Teams Controller
 *
 * .NET equivalent: CustomTeamsController.cs
 *   [ApiController]
 *   [Route("api/[controller]")]
 *   public class CustomTeamsController : ControllerBase
 *
 * Endpoints:
 *   GET    /api/custom-teams                 → getCustomTeams()
 *   POST   /api/custom-teams                 → addCustomTeam(data)
 *   DELETE /api/custom-teams/:id             → removeCustomTeam(id)
 */

import { appStore, type StoreCustomTeam } from '../appStore';
import type { ApiResult } from './types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
} from './config';

// ─── GET /api/custom-teams ─────────────────────────────────────────

export async function getCustomTeams(): Promise<ApiResult<StoreCustomTeam[]>> {
  return apiCall('GET /api/custom-teams', '/custom-teams', () => {
    return successResponse(appStore.customTeams);
  });
}

// ─── POST /api/custom-teams ────────────────────────────────────────

export async function addCustomTeam(team: StoreCustomTeam): Promise<ApiResult<StoreCustomTeam>> {
  return apiCall('POST /api/custom-teams', '/custom-teams', () => {
    appStore.addCustomTeam(team);
    return successResponse(team, 201);
  }, { method: 'POST', body: team });
}

// ─── DELETE /api/custom-teams/:id ──────────────────────────────────

export async function removeCustomTeam(id: string): Promise<ApiResult<{ deleted: boolean }>> {
  return apiCall(`DELETE /api/custom-teams/${id}`, `/custom-teams/${id}`, () => {
    appStore.removeCustomTeam(id);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}

// ─── PUT /api/custom-teams/:id ────────────────────────────────────

export async function updateCustomTeam(id: string, updates: Partial<StoreCustomTeam>): Promise<ApiResult<StoreCustomTeam>> {
  return apiCall(`PUT /api/custom-teams/${id}`, `/custom-teams/${id}`, () => {
    const updated = appStore.updateCustomTeam(id, updates);
    if (!updated) return notFoundResponse('CustomTeam', id);
    return successResponse(updated);
  }, { method: 'PUT', body: updates });
}