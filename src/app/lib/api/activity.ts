/**
 * PostFlow Mock API — Activity Controller
 *
 * .NET equivalent: ActivitiesController.cs
 *   [ApiController]
 *   [Route("api/v1/projects/{projectId}/activities")]
 *   public class ActivitiesController : ControllerBase
 *
 * EXG-004 fix: Real-mode paths now use project-scoped routes matching BE.
 * Cross-project queries use projectId query param on a default project path.
 *
 * Endpoints:
 *   GET  /api/v1/projects/:projectId/activities      → getActivity(), getActivityByProject(projectId)
 *   GET  /api/v1/projects/:projectId/activities      → getActivityByDeliverable(delId) (with deliverableId param)
 *   POST /api/v1/projects/:projectId/activities      → addActivity(data)
 */

import { appStore, type ActivityEntry } from '../appStore';
import type { ApiResult } from './types';
import {
  mockApiCall,
  apiCall,
  successResponse,
} from './config';

// ─── GET /api/activity ──────────────────────────────────────────────
// EXG-004 fix: Use project-scoped path when projectId is available

export async function getActivity(filters?: {
  type?: ActivityEntry['type'];
  limit?: number;
  projectId?: string;
}): Promise<ApiResult<ActivityEntry[]>> {
  // EXG-004 fix: Route to project-scoped endpoint when projectId available
  const realPath = filters?.projectId
    ? `/projects/${filters.projectId}/activities`
    : '/activities';
  return apiCall('GET /api/activity', realPath, () => {
    let activity = [...appStore.activity];

    if (filters?.type) {
      activity = activity.filter(a => a.type === filters.type);
    }
    if (filters?.limit) {
      activity = activity.slice(0, filters.limit);
    }

    return successResponse(activity);
  }, { method: 'GET', params: filters });
}

// ─── GET /api/projects/:projectId/activity ──────────────────────────
// Real backend: GET /api/v1/projects/:projectId/activities (plural)

export async function getActivityByProject(
  projectId: string
): Promise<ApiResult<ActivityEntry[]>> {
  return apiCall(`GET /api/projects/${projectId}/activity`, `/projects/${projectId}/activities`, () => {
    return successResponse(appStore.getActivityByProject(projectId));
  });
}

// ─── GET /api/deliverables/:delId/activity ──────────────────────────
// Real backend: GET /api/v1/deliverables/:delId/activities (plural)

export async function getActivityByDeliverable(
  deliverableId: string
): Promise<ApiResult<ActivityEntry[]>> {
  return apiCall(`GET /api/deliverables/${deliverableId}/activity`, `/deliverables/${deliverableId}/activities`, () => {
    return successResponse(appStore.getActivityByDeliverable(deliverableId));
  });
}

// ─── POST /api/activity ─────────────────────────────────────────────
// Real backend: POST /api/v1/projects/:projectId/activities (project-scoped)

export interface CreateActivityPayload {
  type: ActivityEntry['type'];
  title: string;
  description: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  projectId?: string;
  projectName?: string;
  deliverableId?: string;
  deliverableName?: string;
  metadata?: Record<string, unknown>;
}

export async function addActivity(
  data: CreateActivityPayload
): Promise<ApiResult<ActivityEntry>> {
  // Real path is project-scoped; fall back to global if no projectId
  const realPath = data.projectId
    ? `/projects/${data.projectId}/activities`
    : '/activities';

  return apiCall('POST /api/activity', realPath, () => {
    const entry = appStore.addActivity(data);
    return successResponse(entry, 201);
  }, { method: 'POST', body: data });
}