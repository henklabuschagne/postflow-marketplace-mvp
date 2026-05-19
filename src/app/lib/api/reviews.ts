/**
 * PostFlow API — Reviews Controller
 *
 * Phase 15 GAP-005 fix: Creates FE API module for ReviewsController.
 *
 * .NET equivalent: ReviewsController.cs
 *   [Authorize]
 *   [ApiController]
 *   [Route("api/v1/projects/{projectId}/reviews")]
 *
 * Endpoints:
 *   GET    /api/v1/projects/:projectId/reviews              → getReviewSessions()
 *   GET    /api/v1/projects/:projectId/reviews/:id          → getReviewSession(id)
 *   POST   /api/v1/projects/:projectId/reviews              → createReviewSession(data)
 *   PUT    /api/v1/projects/:projectId/reviews/:id          → updateReviewSession(id, data)
 *   DELETE /api/v1/projects/:projectId/reviews/:id          → deleteReviewSession(id)
 *   POST   /api/v1/projects/:projectId/reviews/:id/submit-decision  → submitDecision(id, data)
 *   POST   /api/v1/projects/:projectId/reviews/:id/items/:itemId/feedback → createFeedback(...)
 *   GET    /api/v1/projects/:projectId/reviews/stats        → getReviewStats()
 */

import type { ApiResult } from './types';
import {
  apiCall,
  successResponse,
  notFoundResponse,
  errorResponse,
} from './config';

// ─── Backend DTO shapes (matching /dotnet-backend/DTOs/ReviewDtos.cs) ───

export interface BackendReviewSessionDto {
  id: string;
  projectId: string;
  title: string;
  description: string;
  workflowType: string;
  approvalType: string;
  status: string;
  dueDate?: string | null;
  totalStages: number;
  currentStage: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  createdByUser?: BackendReviewUserDto | null;
  items?: BackendReviewItemDto[] | null;
  approvers?: BackendReviewApproverDto[] | null;
}

export interface BackendReviewItemDto {
  id: string;
  sessionId: string;
  fileId?: string | null;
  versionId?: string | null;
  sequenceOrder: number;
  file?: { id: string; fileName: string; fileType: string } | null;
  feedback?: BackendReviewFeedbackDto[] | null;
}

export interface BackendReviewApproverDto {
  id: string;
  sessionId: string;
  userId: string;
  role: string;
  stageNumber: number;
  status: string;
  decisionDate?: string | null;
  notes?: string | null;
  notifiedAt?: string | null;
  user?: BackendReviewUserDto | null;
}

export interface BackendReviewUserDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string;
}

export interface BackendReviewFeedbackDto {
  id: string;
  reviewItemId: string;
  userId: string;
  feedbackType: string;
  severity: string;
  timecode?: string | null;
  description: string;
  suggestedAction?: string | null;
  isResolved: boolean;
  resolvedBy?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  user?: BackendReviewUserDto | null;
}

export interface BackendReviewStatsDto {
  totalSessions: number;
  byStatus?: Record<string, number>;
  byWorkflowType?: Record<string, number>;
  pendingApprovals: number;
  overdueSessions: number;
}

// ─── FE types (adapted from backend DTOs) ───

export interface ReviewSession {
  id: string;
  projectId: string;
  title: string;
  description: string;
  workflowType: string;
  approvalType: string;
  status: string;
  dueDate?: string | null;
  totalStages: number;
  currentStage: number;
  createdBy: string;
  createdByName?: string;
  createdAt: string;
  updatedAt: string;
  items: ReviewItem[];
  approvers: ReviewApprover[];
}

export interface ReviewItem {
  id: string;
  sessionId: string;
  fileId?: string | null;
  versionId?: string | null;
  sequenceOrder: number;
  fileName?: string;
  feedback: ReviewFeedback[];
}

export interface ReviewApprover {
  id: string;
  sessionId: string;
  userId: string;
  userName?: string;
  role: string;
  stageNumber: number;
  status: string;
  decisionDate?: string | null;
  notes?: string | null;
}

export interface ReviewFeedback {
  id: string;
  reviewItemId: string;
  userId: string;
  userName?: string;
  feedbackType: string;
  severity: string;
  timecode?: string | null;
  description: string;
  suggestedAction?: string | null;
  isResolved: boolean;
  createdAt: string;
}

export interface ReviewStats {
  totalSessions: number;
  byStatus: Record<string, number>;
  byWorkflowType: Record<string, number>;
  pendingApprovals: number;
  overdueSessions: number;
}

// ─── Create / Update payloads ───

export interface CreateReviewSessionPayload {
  title: string;
  description: string;
  workflowType: string;
  dueDate?: string;
  approvalType?: string;
  fileIds?: string[];
  reviewers?: { userId: string; role?: string; stageNumber?: number }[];
}

export interface UpdateReviewSessionPayload {
  title?: string;
  description?: string;
  status?: string;
  dueDate?: string;
}

export interface SubmitReviewDecisionPayload {
  decision: 'approved' | 'changes_requested' | 'rejected';
  notes?: string;
}

export interface CreateReviewFeedbackPayload {
  feedbackType: string;
  severity: string;
  timecode?: string;
  description: string;
  suggestedAction?: string;
}

// ─── Adapters ───

function adaptReviewSession(dto: BackendReviewSessionDto): ReviewSession {
  return {
    id: dto.id,
    projectId: dto.projectId,
    title: dto.title,
    description: dto.description,
    workflowType: dto.workflowType,
    approvalType: dto.approvalType,
    status: dto.status,
    dueDate: dto.dueDate,
    totalStages: dto.totalStages,
    currentStage: dto.currentStage,
    createdBy: dto.createdBy,
    createdByName: dto.createdByUser
      ? `${dto.createdByUser.firstName} ${dto.createdByUser.lastName}`
      : undefined,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    items: (dto.items ?? []).map(adaptReviewItem),
    approvers: (dto.approvers ?? []).map(adaptReviewApprover),
  };
}

function adaptReviewSessions(dtos: BackendReviewSessionDto[]): ReviewSession[] {
  return dtos.map(adaptReviewSession);
}

function adaptReviewItem(dto: BackendReviewItemDto): ReviewItem {
  return {
    id: dto.id,
    sessionId: dto.sessionId,
    fileId: dto.fileId,
    versionId: dto.versionId,
    sequenceOrder: dto.sequenceOrder,
    fileName: dto.file?.fileName,
    feedback: (dto.feedback ?? []).map(adaptReviewFeedback),
  };
}

function adaptReviewApprover(dto: BackendReviewApproverDto): ReviewApprover {
  return {
    id: dto.id,
    sessionId: dto.sessionId,
    userId: dto.userId,
    userName: dto.user
      ? `${dto.user.firstName} ${dto.user.lastName}`
      : undefined,
    role: dto.role,
    stageNumber: dto.stageNumber,
    status: dto.status,
    decisionDate: dto.decisionDate,
    notes: dto.notes,
  };
}

function adaptReviewFeedback(dto: BackendReviewFeedbackDto): ReviewFeedback {
  return {
    id: dto.id,
    reviewItemId: dto.reviewItemId,
    userId: dto.userId,
    userName: dto.user
      ? `${dto.user.firstName} ${dto.user.lastName}`
      : undefined,
    feedbackType: dto.feedbackType,
    severity: dto.severity,
    timecode: dto.timecode,
    description: dto.description,
    suggestedAction: dto.suggestedAction,
    isResolved: dto.isResolved,
    createdAt: dto.createdAt,
  };
}

function adaptReviewStats(dto: BackendReviewStatsDto): ReviewStats {
  return {
    totalSessions: dto.totalSessions,
    byStatus: dto.byStatus ?? {},
    byWorkflowType: dto.byWorkflowType ?? {},
    pendingApprovals: dto.pendingApprovals,
    overdueSessions: dto.overdueSessions,
  };
}

// ─── Mock data ───

const mockReviewSessions: ReviewSession[] = [
  {
    id: 'rev-001',
    projectId: 'proj-1',
    title: 'VFX Final Review',
    description: 'Review final VFX composite shots',
    workflowType: 'video',
    approvalType: 'all',
    status: 'pending',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    totalStages: 2,
    currentStage: 1,
    createdBy: 'user-1',
    createdByName: 'John Smith',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    items: [],
    approvers: [],
  },
];

// ─── API Functions ───

// GET /api/v1/projects/:projectId/reviews
export async function getReviewSessions(
  projectId: string,
  params?: { status?: string }
): Promise<ApiResult<ReviewSession[]>> {
  return apiCall<ReviewSession[], BackendReviewSessionDto[]>(
    `GET /api/v1/projects/${projectId}/reviews`,
    `/projects/${projectId}/reviews`,
    () => {
      let sessions = mockReviewSessions.filter(s => s.projectId === projectId);
      if (params?.status) {
        sessions = sessions.filter(s => s.status === params.status);
      }
      return successResponse(sessions);
    },
    { adapter: adaptReviewSessions, params: params?.status ? { status: params.status } : undefined }
  );
}

// GET /api/v1/projects/:projectId/reviews/:id
export async function getReviewSession(
  projectId: string,
  id: string
): Promise<ApiResult<ReviewSession>> {
  return apiCall<ReviewSession, BackendReviewSessionDto>(
    `GET /api/v1/projects/${projectId}/reviews/${id}`,
    `/projects/${projectId}/reviews/${id}`,
    () => {
      const session = mockReviewSessions.find(s => s.id === id && s.projectId === projectId);
      if (!session) return notFoundResponse('ReviewSession', id);
      return successResponse(session);
    },
    { adapter: adaptReviewSession }
  );
}

// POST /api/v1/projects/:projectId/reviews
export async function createReviewSession(
  projectId: string,
  data: CreateReviewSessionPayload
): Promise<ApiResult<ReviewSession>> {
  if (!data.title?.trim()) {
    return errorResponse('VALIDATION_ERROR', 'Title is required');
  }
  return apiCall<ReviewSession, BackendReviewSessionDto>(
    `POST /api/v1/projects/${projectId}/reviews`,
    `/projects/${projectId}/reviews`,
    () => {
      const session: ReviewSession = {
        id: `rev-${Date.now()}`,
        projectId,
        title: data.title,
        description: data.description,
        workflowType: data.workflowType,
        approvalType: data.approvalType ?? 'all',
        status: 'pending',
        dueDate: data.dueDate ?? null,
        totalStages: 1,
        currentStage: 1,
        createdBy: 'current-user',
        createdByName: 'Current User',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        items: [],
        approvers: [],
      };
      mockReviewSessions.push(session);
      return successResponse(session);
    },
    { method: 'POST', body: data, adapter: adaptReviewSession }
  );
}

// PUT /api/v1/projects/:projectId/reviews/:id
export async function updateReviewSession(
  projectId: string,
  id: string,
  data: UpdateReviewSessionPayload
): Promise<ApiResult<ReviewSession>> {
  return apiCall<ReviewSession, BackendReviewSessionDto>(
    `PUT /api/v1/projects/${projectId}/reviews/${id}`,
    `/projects/${projectId}/reviews/${id}`,
    () => {
      const idx = mockReviewSessions.findIndex(s => s.id === id && s.projectId === projectId);
      if (idx === -1) return notFoundResponse('ReviewSession', id);
      const updated = {
        ...mockReviewSessions[idx],
        ...data,
        updatedAt: new Date().toISOString(),
      };
      mockReviewSessions[idx] = updated;
      return successResponse(updated);
    },
    { method: 'PUT', body: data, adapter: adaptReviewSession }
  );
}

// DELETE /api/v1/projects/:projectId/reviews/:id
export async function deleteReviewSession(
  projectId: string,
  id: string
): Promise<ApiResult<{ deleted: boolean }>> {
  return apiCall(
    `DELETE /api/v1/projects/${projectId}/reviews/${id}`,
    `/projects/${projectId}/reviews/${id}`,
    () => {
      const idx = mockReviewSessions.findIndex(s => s.id === id && s.projectId === projectId);
      if (idx === -1) return notFoundResponse('ReviewSession', id);
      mockReviewSessions.splice(idx, 1);
      return successResponse({ deleted: true });
    },
    { method: 'DELETE' }
  );
}

// POST /api/v1/projects/:projectId/reviews/:id/submit-decision
export async function submitReviewDecision(
  projectId: string,
  id: string,
  data: SubmitReviewDecisionPayload
): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(
    `POST /api/v1/projects/${projectId}/reviews/${id}/submit-decision`,
    `/projects/${projectId}/reviews/${id}/submit-decision`,
    () => {
      const session = mockReviewSessions.find(s => s.id === id && s.projectId === projectId);
      if (!session) return notFoundResponse('ReviewSession', id);
      // Apply decision status mapping
      if (data.decision === 'approved') session.status = 'approved';
      else if (data.decision === 'rejected') session.status = 'rejected';
      else if (data.decision === 'changes_requested') session.status = 'changes_requested';
      session.updatedAt = new Date().toISOString();
      return successResponse({ success: true });
    },
    { method: 'POST', body: data }
  );
}

// POST /api/v1/projects/:projectId/reviews/:id/items/:itemId/feedback
export async function createReviewFeedback(
  projectId: string,
  reviewId: string,
  itemId: string,
  data: CreateReviewFeedbackPayload
): Promise<ApiResult<ReviewFeedback>> {
  return apiCall<ReviewFeedback, BackendReviewFeedbackDto>(
    `POST /api/v1/projects/${projectId}/reviews/${reviewId}/items/${itemId}/feedback`,
    `/projects/${projectId}/reviews/${reviewId}/items/${itemId}/feedback`,
    () => {
      const feedback: ReviewFeedback = {
        id: `fb-${Date.now()}`,
        reviewItemId: itemId,
        userId: 'current-user',
        userName: 'Current User',
        feedbackType: data.feedbackType,
        severity: data.severity,
        timecode: data.timecode ?? null,
        description: data.description,
        suggestedAction: data.suggestedAction ?? null,
        isResolved: false,
        createdAt: new Date().toISOString(),
      };
      return successResponse(feedback);
    },
    { method: 'POST', body: data, adapter: adaptReviewFeedback }
  );
}

// GET /api/v1/projects/:projectId/reviews/stats
export async function getReviewStats(
  projectId: string
): Promise<ApiResult<ReviewStats>> {
  return apiCall<ReviewStats, BackendReviewStatsDto>(
    `GET /api/v1/projects/${projectId}/reviews/stats`,
    `/projects/${projectId}/reviews/stats`,
    () => {
      const sessions = mockReviewSessions.filter(s => s.projectId === projectId);
      const byStatus: Record<string, number> = {};
      const byWorkflowType: Record<string, number> = {};
      for (const s of sessions) {
        byStatus[s.status] = (byStatus[s.status] ?? 0) + 1;
        byWorkflowType[s.workflowType] = (byWorkflowType[s.workflowType] ?? 0) + 1;
      }
      return successResponse({
        totalSessions: sessions.length,
        byStatus,
        byWorkflowType,
        pendingApprovals: sessions.filter(s => s.status === 'pending').length,
        overdueSessions: sessions.filter(s => s.dueDate && new Date(s.dueDate) < new Date()).length,
      });
    },
    { adapter: adaptReviewStats }
  );
}
