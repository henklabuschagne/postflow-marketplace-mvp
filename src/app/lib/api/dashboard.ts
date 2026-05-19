/**
 * PostFlow API — Dashboard Module
 *
 * .NET equivalent: DashboardController.cs
 *   [ApiController]
 *   [Route("api/v1")]
 *   public class DashboardController : ControllerBase
 *
 * Endpoints:
 *   GET  /api/v1/projects/:projectId/dashboard/stats  → getProjectStats(projectId)
 *   GET  /api/v1/dashboard/owner                       → getOwnerDashboard()
 *   GET  /api/v1/dashboard/recent-activity             → getRecentActivity(projectId?)
 */

import type { ApiResult } from './types';
import {
  apiCall,
  successResponse,
} from './config';
import {
  adaptDashboardStats, adaptOwnerDashboard,
  type BackendDashboardStatsDto, type BackendOwnerDashboardDto,
} from './adapters';

// ─── Types ──────────────────────────────────────────────────────────

export interface DashboardStats {
  projectId: string;
  totalDeliverables: number;
  completedDeliverables: number;
  totalShots: number;
  completedShots: number;
  totalFiles: number;
  totalComments: number;
  activeMembers: number;
  overallProgress: number;
  overdueItems: number;
  upcomingDeadlines: number;
}

export interface OwnerDashboard {
  totalProjects: number;
  activeProjects: number;
  totalMembers: number;
  storageUsedBytes: number;
  subscriptionPlan: string;
  trialDaysRemaining?: number;
  recentProjects: Array<{
    id: string;
    title: string;
    status: string;
    progress: number;
    updatedAt: string;
  }>;
  teamActivity: Array<{
    userId: string;
    userName: string;
    lastActive: string;
    actionsToday: number;
  }>;
}

export interface RecentActivity {
  id: string;
  type: string;
  title: string;
  description: string;
  userId: string;
  userName: string;
  projectId?: string;
  projectName?: string;
  entityType?: string;
  entityId?: string;
  createdAt: string;
}

// ─── GET /projects/:projectId/dashboard/stats ───────────────────────

export async function getProjectStats(
  projectId: string
): Promise<ApiResult<DashboardStats>> {
  return apiCall<DashboardStats, BackendDashboardStatsDto>(
    `GET /api/v1/projects/${projectId}/dashboard/stats`,
    `/projects/${projectId}/dashboard/stats`,
    () => successResponse({
      projectId,
      totalDeliverables: 0,
      completedDeliverables: 0,
      totalShots: 0,
      completedShots: 0,
      totalFiles: 0,
      totalComments: 0,
      activeMembers: 0,
      overallProgress: 0,
      overdueItems: 0,
      upcomingDeadlines: 0,
    }),
    { adapter: (raw) => adaptDashboardStats(raw, projectId) }
  );
}

// ─── GET /dashboard/owner ───────────────────────────────────────────

export async function getOwnerDashboard(): Promise<ApiResult<OwnerDashboard>> {
  return apiCall<OwnerDashboard, BackendOwnerDashboardDto>(
    'GET /api/v1/dashboard/owner',
    '/dashboard/owner',
    () => successResponse({
      totalProjects: 0,
      activeProjects: 0,
      totalMembers: 0,
      storageUsedBytes: 0,
      subscriptionPlan: 'free',
      recentProjects: [],
      teamActivity: [],
    }),
    { adapter: adaptOwnerDashboard }
  );
}

// ─── GET /dashboard/recent-activity ─────────────────────────────────

export async function getRecentActivity(
  projectId?: string
): Promise<ApiResult<RecentActivity[]>> {
  return apiCall(
    'GET /api/v1/dashboard/recent-activity',
    '/dashboard/recent-activity',
    () => successResponse([]),
    { method: 'GET', params: projectId ? { projectId } : undefined }
  );
}