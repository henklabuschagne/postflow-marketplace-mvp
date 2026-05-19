/**
 * PostFlow Mock API — Share Links & Client Review (Phase 7)
 *
 * Manages secure share link lifecycle: creation, access validation,
 * analytics tracking, and client review sessions.
 *
 * Real backend equivalent: ShareLinksController.cs
 */

import { mockApiCall, apiCall, successResponse, errorResponse } from './config';
import type { ApiResult } from './types';
import type {
  ShareLink,
  ShareLinkAnalytics,
  ClientReviewSession,
  CreateShareLinkRequest,
  UpdateShareLinkRequest,
} from '../../types/shareLink.types';

// ─── Share Link CRUD ─────────────────────────────────────────────────

/** POST /api/share-links */
export async function createShareLink(
  request: CreateShareLinkRequest,
  createdBy: string
): Promise<ApiResult<ShareLink>> {
  return apiCall('POST /api/share-links', '/share-links', () => {
    if (!request.versionId) {
      return errorResponse('VALIDATION_ERROR', 'versionId is required', 422);
    }
    const link = appStore.createShareLink(request, createdBy);
    return successResponse(link, 201);
  }, { method: 'POST', body: { ...request, createdBy } });
}

/** PATCH /api/share-links/:linkId */
export async function updateShareLink(
  request: UpdateShareLinkRequest
): Promise<ApiResult<ShareLink>> {
  return apiCall(`PATCH /api/share-links/${request.linkId}`, `/share-links/${request.linkId}`, () => {
    const updated = appStore.updateShareLink(request);
    if (!updated) {
      return errorResponse('NOT_FOUND', `Share link '${request.linkId}' not found`, 404);
    }
    return successResponse(updated);
  }, { method: 'PATCH', body: request });
}

/** DELETE /api/share-links/:linkId (revoke) */
export async function revokeShareLink(
  linkId: string
): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(`DELETE /api/share-links/${linkId}`, `/share-links/${linkId}`, () => {
    const revoked = appStore.revokeShareLink(linkId);
    if (!revoked) {
      return errorResponse('NOT_FOUND', `Share link '${linkId}' not found`, 404);
    }
    return successResponse({ success: true });
  }, { method: 'DELETE' });
}

// ─── Queries ─────────────────────────────────────────────────────────

/** GET /api/share-links?versionId=... */
export async function getShareLinksForVersion(
  versionId: string
): Promise<ApiResult<ShareLink[]>> {
  return apiCall(`GET /api/share-links?versionId=${versionId}`, '/share-links', () => {
    return successResponse(appStore.getShareLinksForVersion(versionId));
  }, { params: { versionId } });
}

/** GET /api/share-links?projectId=... */
export async function getShareLinksForProject(
  projectId: string
): Promise<ApiResult<ShareLink[]>> {
  return apiCall(`GET /api/share-links?projectId=${projectId}`, '/share-links', () => {
    return successResponse(appStore.getShareLinksForProject(projectId));
  }, { params: { projectId } });
}

/** GET /api/share-links/:linkId */
export async function getShareLink(
  linkId: string
): Promise<ApiResult<ShareLink>> {
  return apiCall(`GET /api/share-links/${linkId}`, `/share-links/${linkId}`, () => {
    const link = appStore.getShareLinkById(linkId);
    if (!link) {
      return errorResponse('NOT_FOUND', `Share link '${linkId}' not found`, 404);
    }
    return successResponse(link);
  });
}

// ─── Access Validation ───────────────────────────────────────────────

/** POST /api/share-links/validate */
export async function validateShareAccess(
  token: string,
  password?: string,
  email?: string
): Promise<ApiResult<{ isValid: boolean; error?: string; link?: ShareLink }>> {
  return apiCall('POST /api/share-links/validate', '/share-links/validate', () => {
    const result = appStore.validateShareAccess(token, password, email);
    return successResponse(result);
  }, { method: 'POST', body: { token, password, email } });
}

// ─── Access Tracking ─────────────────────────────────────────────────

/** POST /api/share-links/:linkId/track */
export async function trackShareLinkAccess(
  linkId: string,
  action: 'view' | 'comment' | 'download',
  userEmail?: string
): Promise<ApiResult<{ tracked: boolean }>> {
  return apiCall(`POST /api/share-links/${linkId}/track`, `/share-links/${linkId}/track`, () => {
    appStore.trackShareLinkAccess(linkId, action, userEmail);
    return successResponse({ tracked: true });
  }, { method: 'POST', body: { action, userEmail } });
}

// ─── Analytics ───────────────────────────────────────────────────────

/** GET /api/share-links/:linkId/analytics */
export async function getShareLinkAnalytics(
  linkId: string
): Promise<ApiResult<ShareLinkAnalytics>> {
  return apiCall(`GET /api/share-links/${linkId}/analytics`, `/share-links/${linkId}/analytics`, () => {
    const link = appStore.getShareLinkById(linkId);
    if (!link) {
      return errorResponse('NOT_FOUND', `Share link '${linkId}' not found`, 404);
    }
    return successResponse(appStore.getShareLinkAnalytics(linkId));
  });
}

// ─── Client Review Sessions ──────────────────────────────────────────

/** POST /api/share-links/:linkId/sessions */
export async function upsertClientReviewSession(
  shareLinkId: string,
  reviewerName: string,
  reviewerEmail?: string,
  update?: Partial<Pick<ClientReviewSession, 'decision' | 'decisionNote' | 'commentCount' | 'watchedFull' | 'maxWatchedSeconds'>>
): Promise<ApiResult<ClientReviewSession>> {
  return apiCall(`POST /api/share-links/${shareLinkId}/sessions`, `/share-links/${shareLinkId}/sessions`, () => {
    const link = appStore.getShareLinkById(shareLinkId);
    if (!link) {
      return errorResponse('NOT_FOUND', `Share link '${shareLinkId}' not found`, 404);
    }
    const session = appStore.upsertClientReviewSession(shareLinkId, reviewerName, reviewerEmail, update);
    return successResponse(session);
  }, { method: 'POST', body: { reviewerName, reviewerEmail, ...update } });
}

/** GET /api/share-links/:linkId/sessions */
export async function getReviewSessions(
  shareLinkId: string
): Promise<ApiResult<ClientReviewSession[]>> {
  return apiCall(`GET /api/share-links/${shareLinkId}/sessions`, `/share-links/${shareLinkId}/sessions`, () => {
    return successResponse(appStore.getReviewSessionsForLink(shareLinkId));
  });
}

// ─── QR Code ─────────────────────────────────────────────────────────

/** GET /api/share-links/:linkId/qr — returns a QR code image URL */
export async function generateQRCode(
  linkUrl: string
): Promise<ApiResult<{ qrCodeUrl: string }>> {
  return apiCall('GET /api/share-links/qr', '/share-links/qr', () => {
    // In production, generate server-side. For mock, use a public API.
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(linkUrl)}`;
    return successResponse({ qrCodeUrl });
  }, { params: { url: linkUrl } });
}