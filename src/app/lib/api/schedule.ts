/**
 * PostFlow Mock API — Schedule Controller
 *
 * .NET equivalent: ScheduleController.cs
 *   [ApiController]
 *   [Route("api/[controller]")]
 *   public class ScheduleController : ControllerBase
 *
 * Endpoints:
 *   GET    /api/schedule                            → getScheduleTasks()
 *   GET    /api/projects/:projectId/schedule        → getScheduleByProject(projectId)
 *   GET    /api/deliverables/:delId/schedule        → getScheduleByDeliverable(delId)
 *   GET    /api/projects/:projectId/milestones      → getMilestonesByProject(projectId)
 *   POST   /api/schedule                            → createScheduleTask(data)
 *   PUT    /api/schedule/:id                        → updateScheduleTask(id, data)
 *   DELETE /api/schedule/:id                        → deleteScheduleTask(id)
 *   POST   /api/schedule/approvals                  → addScheduleApproval(data)
 *   POST   /api/schedule/action-items               → addActionItem(data)
 *   GET    /api/schedule/summary?projectId=...      → getScheduleSummary(projectId)
 *   GET    /api/schedule/conflicts?projectId=...    → getScheduleConflicts(projectId)
 *   POST   /api/schedule/critical-path?projectId=.. → calculateCriticalPath(projectId)
 */

import { appStore, type ScheduleTask, type ScheduleTaskStatus, type ScheduleTaskPriority, type ScheduleTaskSource } from '../appStore';
import type { Approval as ScheduleApprovalType } from '../../types/approval.types';
import type { ActionItem, ScheduleSummary, ScheduleConflict, ScheduleMilestone } from '../../types/schedule.types';
import type { ApiResult } from './types';
import {
  apiCall,
  successResponse,
  notFoundResponse,
  validationErrorResponse,
} from './config';
import {
  adaptScheduleTasks, adaptScheduleTask, adaptScheduleTaskToBackend,
  adaptScheduleSummary, adaptScheduleConflicts,
  type BackendScheduleTaskDto, type BackendScheduleSummaryDto, type BackendScheduleConflictDto,
} from './adapters';

// ─── GET /api/schedule ──────────────────────────────────────────────

export async function getScheduleTasks(filters?: {
  projectId?: string;
  deliverableId?: string;
  status?: ScheduleTaskStatus;
  priority?: ScheduleTaskPriority;
  isMilestone?: boolean;
  sourceType?: ScheduleTaskSource;
}): Promise<ApiResult<ScheduleTask[]>> {
  return apiCall<ScheduleTask[], BackendScheduleTaskDto[]>('GET /api/schedule', '/schedule', () => {
    let tasks = [...appStore.scheduleTasks];

    if (filters?.projectId) {
      tasks = tasks.filter(t => t.projectId === filters.projectId);
    }
    if (filters?.deliverableId) {
      tasks = tasks.filter(t => t.deliverableId === filters.deliverableId);
    }
    if (filters?.status) {
      tasks = tasks.filter(t => t.status === filters.status);
    }
    if (filters?.priority) {
      tasks = tasks.filter(t => t.priority === filters.priority);
    }
    if (filters?.isMilestone !== undefined) {
      tasks = tasks.filter(t => t.isMilestone === filters.isMilestone);
    }
    if (filters?.sourceType) {
      tasks = tasks.filter(t => (t.sourceType || 'manual') === filters.sourceType);
    }

    return successResponse(tasks);
  }, { method: 'GET', params: filters, adapter: adaptScheduleTasks });
}

// ─── GET /api/projects/:projectId/schedule ──────────────────────────

export async function getScheduleByProject(
  projectId: string
): Promise<ApiResult<ScheduleTask[]>> {
  return apiCall(`GET /api/projects/${projectId}/schedule`, `/projects/${projectId}/schedule`, () => {
    return successResponse(appStore.getScheduleByProject(projectId));
  });
}

// ─── GET /api/deliverables/:delId/schedule ──────────────────────────

export async function getScheduleByDeliverable(
  deliverableId: string
): Promise<ApiResult<ScheduleTask[]>> {
  return apiCall(`GET /api/deliverables/${deliverableId}/schedule`, `/deliverables/${deliverableId}/schedule`, () => {
    return successResponse(appStore.getScheduleByDeliverable(deliverableId));
  });
}

// ─── GET /api/projects/:projectId/milestones ────────────────────────

export async function getMilestonesByProject(
  projectId: string
): Promise<ApiResult<ScheduleTask[]>> {
  return apiCall(`GET /api/projects/${projectId}/milestones`, `/projects/${projectId}/milestones`, () => {
    return successResponse(appStore.getMilestonesByProject(projectId));
  });
}

// ─── POST /api/schedule ─────────────────────────────────────────────

export interface CreateScheduleTaskPayload {
  projectId: string;
  deliverableId?: string;
  title: string;
  description?: string;
  startDate: string;
  endDate: string;
  status: ScheduleTaskStatus;
  priority: ScheduleTaskPriority;
  assignedTo?: string[];
  progress: number;
  workflowType?: string;
  workflowColor?: string;
  isMilestone: boolean;
  notes?: string;
  // Phase 5: Source tracking
  sourceType?: ScheduleTaskSource;
  sourceMetadata?: Record<string, string>;
  // Polymorphic entity attachment
  entityType?: 'deliverable' | 'shot' | 'sequence' | 'asset' | 'version';
  entityId?: string;
  department?: string;
}

export async function createScheduleTask(
  data: CreateScheduleTaskPayload
): Promise<ApiResult<ScheduleTask>> {
  return apiCall<ScheduleTask, BackendScheduleTaskDto>('POST /api/schedule', '/schedule', () => {
    const errors: Record<string, string[]> = {};
    if (!data.title?.trim()) errors.title = ['Title is required'];
    if (!data.projectId) errors.projectId = ['Project is required'];
    if (!data.startDate) errors.startDate = ['Start date is required'];
    if (!data.endDate) errors.endDate = ['End date is required'];
    if (Object.keys(errors).length > 0) return validationErrorResponse(errors);

    const task = appStore.createScheduleTask(data);
    return successResponse(task, 201);
  }, { method: 'POST', body: adaptScheduleTaskToBackend(data as Partial<ScheduleTask>), adapter: adaptScheduleTask });
}

// ─── PUT /api/schedule/:id ──────────────────────────────────────────

export interface UpdateScheduleTaskPayload {
  title?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  status?: ScheduleTaskStatus;
  priority?: ScheduleTaskPriority;
  assignedTo?: string[];
  progress?: number;
  workflowType?: string;
  workflowColor?: string;
  isMilestone?: boolean;
  notes?: string;
  // Phase 5: Source tracking
  sourceType?: ScheduleTaskSource;
  sourceMetadata?: Record<string, string>;
  // Polymorphic entity attachment
  entityType?: 'deliverable' | 'shot' | 'sequence' | 'asset' | 'version';
  entityId?: string;
  department?: string;
}

export async function updateScheduleTask(
  id: string,
  data: UpdateScheduleTaskPayload
): Promise<ApiResult<ScheduleTask>> {
  return apiCall<ScheduleTask, BackendScheduleTaskDto>(`PUT /api/schedule/${id}`, `/schedule/${id}`, () => {
    const updated = appStore.updateScheduleTask(id, data);
    if (!updated) return notFoundResponse('ScheduleTask', id);
    return successResponse(updated);
  }, { method: 'PUT', body: adaptScheduleTaskToBackend(data as Partial<ScheduleTask>), adapter: adaptScheduleTask });
}

// ─── DELETE /api/schedule/:id ───────────────────────────────────────

export async function deleteScheduleTask(
  id: string
): Promise<ApiResult<{ deleted: boolean }>> {
  return apiCall(`DELETE /api/schedule/${id}`, `/schedule/${id}`, () => {
    const result = appStore.deleteScheduleTask(id);
    if (!result) return notFoundResponse('ScheduleTask', id);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}

// ─── POST /api/schedule/approvals ───────────────────────────────────

export async function addScheduleApproval(
  data: ScheduleApprovalType
): Promise<ApiResult<ScheduleApprovalType>> {
  return apiCall('POST /api/schedule/approvals', '/schedule/approvals', () => {
    appStore.addScheduleApproval(data);
    return successResponse(data, 201);
  }, { method: 'POST', body: data });
}

// ─── POST /api/schedule/action-items ────────────────────────────────

export async function addActionItem(
  data: ActionItem
): Promise<ApiResult<ActionItem>> {
  return apiCall('POST /api/schedule/action-items', '/schedule/action-items', () => {
    appStore.addActionItem(data);
    return successResponse(data, 201);
  }, { method: 'POST', body: data });
}

// ─── Schedule Summary / Conflicts / Critical Path ───────────────────
// These 3 endpoints exist on ScheduleController but were previously
// computed client-side only. Now wired to BE for real-mode parity.

// ─── GET /api/schedule/summary ──────────────────────────────────────

export async function getScheduleSummary(
  projectId: string
): Promise<ApiResult<ScheduleSummary>> {
  return apiCall<ScheduleSummary, BackendScheduleSummaryDto>(
    `GET /api/schedule/summary?projectId=${projectId}`,
    '/schedule/summary',
    () => {
      const tasks = appStore.getScheduleByProject(projectId);
      const completed = tasks.filter(t => t.status === 'completed');
      const inProgress = tasks.filter(t => t.status === 'in_progress');
      const blocked = tasks.filter(t => t.status === 'blocked');
      const overdue = tasks.filter(t =>
        t.status !== 'completed' && new Date(t.endDate) < new Date()
      );
      const milestones = tasks.filter(t => t.isMilestone);

      const upcoming = tasks
        .filter(t => t.status !== 'completed' && new Date(t.endDate) >= new Date())
        .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())
        .slice(0, 5);

      // Simple critical path: non-completed tasks sorted by latest end date
      const criticalPath = tasks
        .filter(t => t.status !== 'completed')
        .sort((a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime())
        .map(t => t.id);

      const latestEndDate = tasks
        .filter(t => t.status !== 'completed')
        .sort((a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime())[0]
        ?.endDate || new Date().toISOString();

      // Determine health based on overdue ratio
      const overdueRatio = tasks.length > 0 ? overdue.length / tasks.length : 0;
      const health: 'on-track' | 'at-risk' | 'delayed' =
        overdueRatio > 0.3 ? 'delayed' : overdueRatio > 0.1 ? 'at-risk' : 'on-track';

      return successResponse<ScheduleSummary>({
        projectId,
        totalTasks: tasks.length,
        completedTasks: completed.length,
        inProgressTasks: inProgress.length,
        blockedTasks: blocked.length,
        overdueTasks: overdue.length,
        upcomingDeadlines: upcoming as any, // ScheduleTask[] — appStore shape
        criticalPath,
        estimatedCompletionDate: latestEndDate,
        milestones: milestones.map(m => ({
          id: m.id,
          projectId: m.projectId,
          name: m.title || m.name || '',
          date: m.endDate,
          completed: m.status === 'completed',
          completedAt: m.completedAt,
          taskIds: [],
          createdBy: m.createdBy || '',
          createdAt: m.createdAt,
          updatedAt: m.updatedAt,
        })) as ScheduleMilestone[],
        health,
      });
    },
    { method: 'GET', params: { projectId }, adapter: adaptScheduleSummary }
  );
}

// ─── GET /api/schedule/conflicts ────────────────────────────────────

export async function getScheduleConflicts(
  projectId: string
): Promise<ApiResult<ScheduleConflict[]>> {
  return apiCall<ScheduleConflict[], BackendScheduleConflictDto[]>(
    `GET /api/schedule/conflicts?projectId=${projectId}`,
    '/schedule/conflicts',
    () => {
      // Mock: detect simple date overlaps among tasks assigned to the same person
      const tasks = appStore.getScheduleByProject(projectId);
      const conflicts: ScheduleConflict[] = [];

      for (let i = 0; i < tasks.length; i++) {
        for (let j = i + 1; j < tasks.length; j++) {
          const a = tasks[i], b = tasks[j];
          if (
            a.assignedTo?.some(u => b.assignedTo?.includes(u)) &&
            new Date(a.startDate) < new Date(b.endDate) &&
            new Date(b.startDate) < new Date(a.endDate)
          ) {
            conflicts.push({
              id: `conflict-${i}-${j}`,
              type: 'resource_overload',
              severity: 'warning',
              description: `"${a.title}" overlaps with "${b.title}"`,
              affectedTasks: [a.id, b.id],
              suggestion: 'Consider adjusting dates or reassigning one task',
            });
          }
        }
      }

      return successResponse(conflicts);
    },
    { method: 'GET', params: { projectId }, adapter: adaptScheduleConflicts }
  );
}

// ─── POST /api/schedule/critical-path ───────────────────────────────

export async function calculateCriticalPath(
  projectId: string
): Promise<ApiResult<string[]>> {
  return apiCall(
    `POST /api/schedule/critical-path?projectId=${projectId}`,
    '/schedule/critical-path',
    () => {
      // Mock: return task IDs sorted by end date (simplified critical path)
      const tasks = appStore.getScheduleByProject(projectId)
        .filter(t => t.status !== 'completed')
        .sort((a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime());
      return successResponse(tasks.map(t => t.id));
    },
    { method: 'POST', params: { projectId } }
  );
}