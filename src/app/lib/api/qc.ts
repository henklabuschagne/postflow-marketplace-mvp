/**
 * PostFlow API — QC (Quality Control) Module
 *
 * .NET equivalent: QCController.cs
 *   [ApiController]
 *   [Route("api/v1/projects/{projectId}/qc")]
 *   public class QCController : ControllerBase
 *
 * Endpoints:
 *   GET    /api/v1/projects/:projectId/qc/sessions            → getSessions(projectId, status?)
 *   GET    /api/v1/projects/:projectId/qc/sessions/:id        → getSession(projectId, id)
 *   POST   /api/v1/projects/:projectId/qc/sessions            → createSession(projectId, data)
 *   PUT    /api/v1/projects/:projectId/qc/sessions/:id/checklist/:itemId → updateChecklistItem(...)
 *   POST   /api/v1/projects/:projectId/qc/sessions/:id/issues → createIssue(projectId, sessionId, data)
 *   POST   /api/v1/projects/:projectId/qc/sessions/:id/reopen → reopenSession(projectId, sessionId) [SM-005]
 *   GET    /api/v1/projects/:projectId/qc/templates           → getTemplates(projectId)
 *   POST   /api/v1/projects/:projectId/qc/templates           → createTemplate(projectId, data)
 *   GET    /api/v1/projects/:projectId/qc/stats               → getStats(projectId)
 */

import type { ApiResult } from './types';
import {
  apiCall,
  successResponse,
  notFoundResponse,
  validationErrorResponse,
} from './config';
import {
  adaptQCSessions, adaptQCSession, adaptQCSessionToBackend,
  type BackendQCSessionDto,
} from './adapters';

// ─── Types ──────────────────────────────────────────────────────────

export interface QCChecklistItemInput {
  itemName: string;
  itemCategory: string;
  checkType?: string;
  expectedValue?: string;
}

export interface QCTemplateInput {
  itemName: string;
  category: string;
  checkType?: string;
  expectedValue?: string;
}

export interface QCTemplate {
  id: string;
  projectId: string;
  name: string;
  category: string;
  description?: string;
  checklistItems: QCTemplateInput[];
  createdAt: string;
}

export interface QCSession {
  id: string;
  projectId: string;
  templateId?: string;
  shotId?: string;
  deliverableId?: string;
  name: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'passed' | 'failed' | 'blocked';
  qcType: string;
  priority: string;
  assignedTo?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  creator?: { id: string; email: string; fullName: string; avatarUrl?: string };
  assignedUser?: { id: string; email: string; fullName: string; avatarUrl?: string };
  template?: QCTemplate;
  checklistItems?: QCChecklistItem[];
  issues?: QCIssue[];
}

export interface QCChecklistItem {
  id: string;
  sessionId: string;
  itemName: string;
  itemCategory: string;
  status: 'pending' | 'passed' | 'failed' | 'skipped';
  notes?: string;
  checkedBy?: string;
  checkedAt?: string;
  frameNumber?: number;
  screenshotUrl?: string;
  assignedTo?: string;
}

export interface QCIssue {
  id: string;
  sessionId: string;
  issueType: string;
  severity: 'critical' | 'major' | 'minor' | 'cosmetic';
  title: string;
  description?: string;
  status: 'open' | 'in_progress' | 'resolved' | 'wont_fix';
  timecode?: string;
  frameNumber?: number;
  screenshotUrl?: string;
  reportedBy: string;
  assignedTo?: string;
  resolvedBy?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface QCStats {
  totalSessions: number;
  byStatus?: Record<string, number>;
  byType?: Record<string, number>;
  issues?: {
    total: number;
    open: number;
    resolved: number;
    bySeverity?: Record<string, number>;
  };
}

export interface CreateQCSessionPayload {
  name: string;
  description?: string;
  templateId?: string;
  shotId?: string;
  deliverableId?: string;
  qcType?: string;
  priority?: string;
  assignedTo?: string;
}

export interface CreateQCIssuePayload {
  issueType: string;
  severity: 'critical' | 'major' | 'minor' | 'cosmetic';
  title: string;
  description?: string;
  timecode?: string;
  frameNumber?: number;
  screenshotUrl?: string;
  assignedTo?: string;
}

export interface UpdateChecklistItemPayload {
  status: 'pending' | 'passed' | 'failed' | 'skipped';
  notes?: string;
  frameNumber?: number;
  screenshotUrl?: string;
}

export interface CreateQCTemplatePayload {
  name: string;
  category: string;
  description?: string;
  checklistItems: QCTemplateInput[];
}

// ─── GET /projects/:projectId/qc/sessions ───────────────────────────

export async function getSessions(
  projectId: string,
  status?: string
): Promise<ApiResult<QCSession[]>> {
  return apiCall<QCSession[], BackendQCSessionDto[]>(
    `GET /api/v1/projects/${projectId}/qc/sessions`,
    `/projects/${projectId}/qc/sessions`,
    () => successResponse([]),
    { method: 'GET', params: status ? { status } : undefined, adapter: adaptQCSessions }
  );
}

// ─── GET /projects/:projectId/qc/sessions/:id ──────────────────────

export async function getSession(
  projectId: string,
  sessionId: string
): Promise<ApiResult<QCSession>> {
  return apiCall<QCSession, BackendQCSessionDto>(
    `GET /api/v1/projects/${projectId}/qc/sessions/${sessionId}`,
    `/projects/${projectId}/qc/sessions/${sessionId}`,
    () => notFoundResponse('QCSession', sessionId),
    { adapter: adaptQCSession }
  );
}

// ─── POST /projects/:projectId/qc/sessions ──────────────────────────

export async function createSession(
  projectId: string,
  data: CreateQCSessionPayload
): Promise<ApiResult<QCSession>> {
  return apiCall(
    `POST /api/v1/projects/${projectId}/qc/sessions`,
    `/projects/${projectId}/qc/sessions`,
    () => {
      if (!data.name?.trim()) return validationErrorResponse({ name: ['Name is required'] });
      return successResponse({
        id: crypto.randomUUID(),
        projectId,
        name: data.name,
        status: 'pending' as const,
        qcType: data.qcType || 'standard',
        priority: data.priority || 'normal',
        createdBy: 'current-user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...data,
      }, 201);
    },
    // EXG-007 fix: Use adaptQCSessionToBackend for mutation body
    { method: 'POST', body: adaptQCSessionToBackend(data as Partial<QCSession>) }
  );
}

// ─── PUT /projects/:projectId/qc/sessions/:id/checklist/:itemId ─────

export async function updateChecklistItem(
  projectId: string,
  sessionId: string,
  itemId: string,
  data: UpdateChecklistItemPayload
): Promise<ApiResult<QCChecklistItem>> {
  return apiCall(
    `PUT /api/v1/projects/${projectId}/qc/sessions/${sessionId}/checklist/${itemId}`,
    `/projects/${projectId}/qc/sessions/${sessionId}/checklist/${itemId}`,
    () => successResponse({
      id: itemId,
      sessionId,
      itemName: '',
      itemCategory: '',
      ...data,
    }),
    { method: 'PUT', body: data }
  );
}

// ─── POST /projects/:projectId/qc/sessions/:id/issues ──────────────

export async function createIssue(
  projectId: string,
  sessionId: string,
  data: CreateQCIssuePayload
): Promise<ApiResult<QCIssue>> {
  return apiCall(
    `POST /api/v1/projects/${projectId}/qc/sessions/${sessionId}/issues`,
    `/projects/${projectId}/qc/sessions/${sessionId}/issues`,
    () => {
      if (!data.title?.trim()) return validationErrorResponse({ title: ['Title is required'] });
      return successResponse({
        id: crypto.randomUUID(),
        sessionId,
        status: 'open' as const,
        reportedBy: 'current-user',
        createdAt: new Date().toISOString(),
        ...data,
      }, 201);
    },
    { method: 'POST', body: data }
  );
}

// ─── POST /projects/:projectId/qc/sessions/:id/reopen ───────────────

/**
 * SM-005 fix: Re-open a terminal (passed/failed) QC session.
 * Returns the session to in_progress status so checklist items can be modified.
 */
export async function reopenSession(
  projectId: string,
  sessionId: string
): Promise<ApiResult<{ message: string; previousStatus: string; newStatus: string }>> {
  return apiCall(
    `POST /api/v1/projects/${projectId}/qc/sessions/${sessionId}/reopen`,
    `/projects/${projectId}/qc/sessions/${sessionId}/reopen`,
    () => successResponse({ message: 'QC session re-opened', previousStatus: 'passed', newStatus: 'in_progress' }),
    { method: 'POST' }
  );
}

// ─── GET /projects/:projectId/qc/templates ──────────────────────────

export async function getTemplates(projectId: string): Promise<ApiResult<QCTemplate[]>> {
  return apiCall(
    `GET /api/v1/projects/${projectId}/qc/templates`,
    `/projects/${projectId}/qc/templates`,
    () => successResponse([])
  );
}

// ─── POST /projects/:projectId/qc/templates ─────────────────────────

export async function createTemplate(
  projectId: string,
  data: CreateQCTemplatePayload
): Promise<ApiResult<QCTemplate>> {
  return apiCall(
    `POST /api/v1/projects/${projectId}/qc/templates`,
    `/projects/${projectId}/qc/templates`,
    () => {
      if (!data.name?.trim()) return validationErrorResponse({ name: ['Name is required'] });
      return successResponse({
        id: crypto.randomUUID(),
        projectId,
        createdAt: new Date().toISOString(),
        ...data,
      }, 201);
    },
    { method: 'POST', body: data }
  );
}

// ─── GET /projects/:projectId/qc/stats ──────────────────────────────

export async function getStats(projectId: string): Promise<ApiResult<QCStats>> {
  return apiCall(
    `GET /api/v1/projects/${projectId}/qc/stats`,
    `/projects/${projectId}/qc/stats`,
    () => successResponse({
      totalSessions: 0,
      byStatus: {},
      byType: {},
      issues: { total: 0, open: 0, resolved: 0, bySeverity: {} },
    })
  );
}