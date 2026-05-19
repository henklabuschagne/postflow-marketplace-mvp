/**
 * PostFlow Mock API — Comments Controller
 *
 * .NET equivalent: CommentsController.cs
 *   [ApiController]
 *   [Route("api/v1/projects/{projectId}/files/{fileId}/comments")]
 *   public class CommentsController : ControllerBase
 *
 * EXG-001 fix: All real-mode paths now use project-and-file-scoped routes
 * matching BE CommentsController. Functions accept optional projectId/fileId
 * params for real-mode routing; mock mode ignores them.
 *
 * Endpoints:
 *   GET    /api/v1/projects/:pid/files/:fid/comments         → getComments()
 *   POST   /api/v1/projects/:pid/files/:fid/comments         → addComment(data)
 *   POST   /api/v1/projects/:pid/files/:fid/comments/:id/replies → addReply(id, data)
 *   POST   /api/v1/projects/:pid/files/:fid/comments/:id/like    → toggleLike(id)
 *   POST   /api/v1/projects/:pid/files/:fid/comments/:id/dislike → toggleDislike(id)
 *   POST   /api/v1/projects/:pid/files/:fid/comments/:id/resolve → resolveComment(id)
 *   PUT    /api/v1/projects/:pid/files/:fid/comments/:id/visibility → updateVisibility()
 *   PUT    /api/v1/projects/:pid/files/:fid/comments/:id/priority   → updatePriority()
 *   PUT    /api/v1/projects/:pid/files/:fid/comments/:id/status     → updateStatus()
 *   DELETE /api/v1/projects/:pid/files/:fid/comments/:id            → deleteComment()
 */

import { appStore, type StoreComment } from '../appStore';
import type { CommentGroup, CommentHeatmapBucket, CommentCarryForwardResult, DuplicateCommentGroup } from '../../types/comment.types';
import type { ApiResult } from './types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
  validationErrorResponse,
} from './config';
import {
  adaptComment, adaptComments, adaptCommentToBackend,
  type BackendCommentDto,
} from './adapters';

// ─── Payload Types ──────────────────────────────────────────────────

export interface AddCommentPayload {
  author: string;
  role: string;
  message: string;
  timecode?: string;
  timeInSeconds?: number;
  avatar?: string;
  isPoll?: boolean;
  pollOptions?: { id: string; text: string; votes: number; votedBy: string[] }[];
  workflowType?: string;
  mentions?: string[];
  deliverableId?: string;
  annotation?: StoreComment['annotation'];
  commentType?: StoreComment['commentType'];
  visibility?: StoreComment['visibility'];
  department?: string;
  priority?: StoreComment['priority'];
  authorId?: string;
  versionId?: string;
  feedbackGateStatus?: StoreComment['feedbackGateStatus'];
}

export interface AddReplyPayload {
  author: string;
  role: string;
  message: string;
  avatar?: string;
  mentions?: string[];
}

// ─── Scoped Path Helper ────────────────────────────────────────────
// EXG-001 fix: Builds the correct project-and-file-scoped path for real mode.
// Falls back to flat '/comments' paths only when IDs are not available.

interface CommentScope {
  projectId?: string;
  fileId?: string;
}

function commentBasePath(scope?: CommentScope): string {
  if (scope?.projectId && scope?.fileId) {
    return `/projects/${scope.projectId}/files/${scope.fileId}/comments`;
  }
  // Fallback for cross-project queries (mock mode or future BE flat endpoints)
  return '/comments';
}

// ─── GET /api/comments ──────────────────────────────────────────────

export async function getComments(filters?: {
  workflowType?: string;
  deliverableId?: string;
  projectId?: string;
  fileId?: string;
}): Promise<ApiResult<StoreComment[]>> {
  const realPath = commentBasePath(filters);
  return apiCall<StoreComment[], BackendCommentDto[]>('GET /api/comments', realPath, () => {
    let comments: StoreComment[];

    if (filters?.deliverableId) {
      comments = appStore.getCommentsByDeliverable(filters.deliverableId);
    } else if (filters?.workflowType) {
      comments = appStore.getCommentsByWorkflow(filters.workflowType);
    } else {
      comments = appStore.comments;
    }

    return successResponse(comments);
  }, { method: 'GET', params: filters, adapter: adaptComments });
}

// ─── POST /api/comments ─────────────────────────────────────────────

export async function addComment(data: AddCommentPayload, scope?: CommentScope): Promise<ApiResult<StoreComment>> {
  const realPath = commentBasePath(scope);
  return apiCall('POST /api/comments', realPath, () => {
    const errors: Record<string, string[]> = {};
    if (!data.message?.trim()) errors.message = ['Message is required'];
    if (!data.author?.trim()) errors.author = ['Author is required'];
    if (Object.keys(errors).length > 0) return validationErrorResponse(errors);

    const comment = appStore.addComment({
      ...data,
      timestamp: new Date().toISOString(),
      likes: 0,
      dislikes: 0,
      likedBy: [],
      dislikedBy: [],
    });

    return successResponse(comment, 201);
  }, { method: 'POST', body: adaptCommentToBackend(data as Partial<StoreComment>) });
}

// ─── POST /api/comments/:id/replies ─────────────────────────────────

export async function addReply(
  commentId: string,
  data: AddReplyPayload,
  scope?: CommentScope
): Promise<ApiResult<StoreComment>> {
  const realPath = `${commentBasePath(scope)}/${commentId}/replies`;
  return apiCall(`POST /api/comments/${commentId}/replies`, realPath, () => {
    const errors: Record<string, string[]> = {};
    if (!data.message?.trim()) errors.message = ['Message is required'];
    if (!data.author?.trim()) errors.author = ['Author is required'];
    if (Object.keys(errors).length > 0) return validationErrorResponse(errors);

    const reply = appStore.addReply(commentId, {
      ...data,
      timestamp: new Date().toISOString(),
      likes: 0,
      dislikes: 0,
      likedBy: [],
      dislikedBy: [],
    });

    if (!reply) return notFoundResponse('Comment', commentId);
    return successResponse(reply, 201);
  }, { method: 'POST', body: adaptCommentToBackend(data as Partial<StoreComment>) });
}

// ─── POST /api/comments/:id/like ────────────────────────────────────

export async function toggleLike(
  commentId: string,
  userName: string,
  isReply?: boolean,
  parentId?: string,
  scope?: CommentScope
): Promise<ApiResult<{ toggled: boolean }>> {
  const realPath = `${commentBasePath(scope)}/${commentId}/like`;
  return apiCall(`POST /api/comments/${commentId}/like`, realPath, () => {
    appStore.toggleCommentLike(commentId, userName, isReply, parentId);
    return successResponse({ toggled: true });
  }, { method: 'POST', body: { userName, isReply, parentId } });
}

// ─── POST /api/comments/:id/dislike ─────────────────────────────────

export async function toggleDislike(
  commentId: string,
  userName: string,
  isReply?: boolean,
  parentId?: string,
  scope?: CommentScope
): Promise<ApiResult<{ toggled: boolean }>> {
  const realPath = `${commentBasePath(scope)}/${commentId}/dislike`;
  return apiCall(`POST /api/comments/${commentId}/dislike`, realPath, () => {
    appStore.toggleCommentDislike(commentId, userName, isReply, parentId);
    return successResponse({ toggled: true });
  }, { method: 'POST', body: { userName, isReply, parentId } });
}

// ─── POST /api/comments/:id/resolve ─────────────────────────────────

export async function resolveComment(
  commentId: string,
  scope?: CommentScope
): Promise<ApiResult<{ resolved: boolean }>> {
  const realPath = `${commentBasePath(scope)}/${commentId}/resolve`;
  return apiCall(`POST /api/comments/${commentId}/resolve`, realPath, () => {
    appStore.resolveComment(commentId);
    return successResponse({ resolved: true });
  }, { method: 'POST' });
}

// ─── PUT /api/comments/:id/visibility ───────────────────────────────

export async function updateVisibility(
  commentId: string,
  visibility: 'public' | 'internal' | 'department',
  department?: string,
  scope?: CommentScope
): Promise<ApiResult<{ updated: boolean }>> {
  const realPath = `${commentBasePath(scope)}/${commentId}/visibility`;
  return apiCall(`PUT /api/comments/${commentId}/visibility`, realPath, () => {
    const ok = appStore.updateCommentVisibility(commentId, visibility, department);
    if (!ok) return notFoundResponse('Comment', commentId);
    return successResponse({ updated: true });
  }, { method: 'PUT', body: { visibility, department } });
}

// ─── PUT /api/comments/:id/priority ─────────────────────────────────

export async function updatePriority(
  commentId: string,
  priority: 'low' | 'medium' | 'high' | 'critical',
  scope?: CommentScope
): Promise<ApiResult<{ updated: boolean }>> {
  const realPath = `${commentBasePath(scope)}/${commentId}/priority`;
  return apiCall(`PUT /api/comments/${commentId}/priority`, realPath, () => {
    const ok = appStore.updateCommentPriority(commentId, priority);
    if (!ok) return notFoundResponse('Comment', commentId);
    return successResponse({ updated: true });
  }, { method: 'PUT', body: { priority } });
}

// ─── PUT /api/comments/:id/status ───────────────────────────────────

export async function updateStatus(
  commentId: string,
  status: 'open' | 'in-progress' | 'resolved' | 'ignored',
  resolvedBy?: string,
  scope?: CommentScope
): Promise<ApiResult<{ updated: boolean }>> {
  const realPath = `${commentBasePath(scope)}/${commentId}/status`;
  return apiCall(`PUT /api/comments/${commentId}/status`, realPath, () => {
    const ok = appStore.updateCommentStatus(commentId, status, resolvedBy);
    if (!ok) return notFoundResponse('Comment', commentId);
    return successResponse({ updated: true });
  }, { method: 'PUT', body: { status, resolvedBy } });
}

// ─── DELETE /api/comments/:id ──────────────────────────────────────

export async function deleteComment(
  commentId: string,
  scope?: CommentScope
): Promise<ApiResult<{ deleted: boolean }>> {
  const realPath = `${commentBasePath(scope)}/${commentId}`;
  return apiCall(`DELETE /api/comments/${commentId}`, realPath, () => {
    const result = appStore.deleteComment(commentId);
    if (!result) return notFoundResponse('Comment', commentId);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}