/**
 * PostFlow Mock API — Analytics (Phase 6)
 *
 * Computed analytics endpoints backed by appStore aggregation methods.
 * All data is derived from existing store domains (projects, deliverables,
 * approvals, versions, comments, teams).
 *
 * Real backend equivalent: AnalyticsController.cs
 */

import { appStore } from '../appStore';
import { mockApiCall, apiCall, successResponse, errorResponse } from './config';
import type { ApiResult } from './types';
import type {
  ProjectAnalyticsMetric,
  OrgAnalytics,
  TeamAnalytics,
  WorkflowAnalytics,
} from '../../types/analytics.types';

// ─── Project Analytics ───────────────────────────────────────────────

/** GET /api/analytics/projects/:projectId */
export async function getProjectAnalytics(
  projectId: string
): Promise<ApiResult<ProjectAnalyticsMetric>> {
  return apiCall(`GET /api/analytics/projects/${projectId}`, `/analytics/projects/${projectId}`, () => {
    const project = appStore.projects.find(p => p.id === projectId);
    if (!project) {
      return errorResponse('NOT_FOUND', `Project '${projectId}' not found`, 404);
    }
    return successResponse(appStore.getProjectAnalyticsMetric(projectId));
  });
}

// ─── Organization Analytics ──────────────────────────────────────────

/** GET /api/analytics/org/:orgId */
export async function getOrgAnalytics(
  orgId: string
): Promise<ApiResult<OrgAnalytics>> {
  return apiCall(`GET /api/analytics/org/${orgId}`, `/analytics/org/${orgId}`, () => {
    return successResponse(appStore.getOrgAnalytics(orgId));
  });
}

// ─── Team Analytics ──────────────────────────────────────────────────

/** GET /api/analytics/teams/:projectId */
export async function getTeamAnalytics(
  projectId: string
): Promise<ApiResult<TeamAnalytics>> {
  return apiCall(`GET /api/analytics/teams/${projectId}`, `/analytics/teams/${projectId}`, () => {
    const project = appStore.projects.find(p => p.id === projectId);
    if (!project) {
      return errorResponse('NOT_FOUND', `Project '${projectId}' not found`, 404);
    }
    return successResponse(appStore.getTeamAnalytics(projectId));
  });
}

// ─── Workflow Analytics ──────────────────────────────────────────────

/** GET /api/analytics/workflows/:deliverableId */
export async function getWorkflowAnalytics(
  deliverableId: string
): Promise<ApiResult<WorkflowAnalytics[]>> {
  return apiCall(`GET /api/analytics/workflows/${deliverableId}`, `/analytics/workflows/${deliverableId}`, () => {
    const deliverable = appStore.deliverables.find(d => d.id === deliverableId);
    if (!deliverable) {
      return errorResponse('NOT_FOUND', `Deliverable '${deliverableId}' not found`, 404);
    }
    return successResponse(appStore.getWorkflowAnalytics(deliverableId));
  });
}

// ─── All Projects Analytics (for org dashboard) ─────────────────────

/** GET /api/analytics/projects?orgId=... */
export async function getAllProjectAnalytics(
  orgId: string
): Promise<ApiResult<ProjectAnalyticsMetric[]>> {
  return apiCall(`GET /api/analytics/projects?orgId=${orgId}`, '/analytics/projects', () => {
    const projects = appStore.getProjectsByOrg(orgId);
    const metrics = projects.map(p => appStore.getProjectAnalyticsMetric(p.id));
    return successResponse(metrics);
  }, { params: { orgId } });
}