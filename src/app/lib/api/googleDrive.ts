/**
 * PostFlow Mock API — Google Drive Integration
 *
 * .NET equivalent: GoogleDriveController.cs
 *   [Route("api/v1/google-drive")]
 *
 * Endpoints:
 *   GET    /api/v1/google-drive/auth/url       → getAuthUrl()
 *   GET    /api/v1/google-drive/auth/status    → getConnectionStatus()
 *   GET    /api/v1/google-drive/browse          → browseFiles(folderId?)
 *   POST   /api/v1/google-drive/link            → linkFile(data)
 *   GET    /api/v1/google-drive/stream/:fileId  → streamFile(fileId) [returns URL]
 *   GET    /api/v1/google-drive/file/:fileId    → getFileInfo(fileId)
 */

import { mockApiCall, apiCall, successResponse, notFoundResponse } from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface GoogleDriveFile {
  fileId: string;
  externalFileId: string;
  fileName: string;
  fileType: string;
  mimeType?: string;
  fileSize?: number;
  duration?: number;
  thumbnailUrl?: string;
  webViewLink?: string;
  streamingUrl?: string;
  createdDate: string;
}

export interface GoogleDriveBrowseFile {
  fileId: string;
  fileName: string;
  fileType: string;
  mimeType?: string;
  fileSize?: number;
  duration?: number;
  thumbnailUrl?: string;
  isFolder: boolean;
  createdDate: string;
}

export interface LinkFilePayload {
  projectId: string;
  versionId: string;
  googleDriveFileId: string;
}

// ─── API Functions ──────────────────────────────────────────────────

export async function getAuthUrl(): Promise<ApiResult<{ authUrl: string }>> {
  return apiCall('GET /api/v1/google-drive/auth/url', '/google-drive/auth/url', () =>
    successResponse({ authUrl: 'https://accounts.google.com/o/oauth2/v2/auth?client_id=PLACEHOLDER' })
  );
}

export async function getConnectionStatus(): Promise<ApiResult<{ isConnected: boolean }>> {
  return apiCall('GET /api/v1/google-drive/auth/status', '/google-drive/auth/status', () =>
    successResponse({ isConnected: false })
  );
}

export async function browseFiles(folderId?: string): Promise<ApiResult<GoogleDriveBrowseFile[]>> {
  return apiCall('GET /api/v1/google-drive/browse', '/google-drive/browse', () => successResponse([]), { params: folderId ? { folderId } : undefined });
}

export async function linkFile(data: LinkFilePayload): Promise<ApiResult<GoogleDriveFile>> {
  return apiCall('POST /api/v1/google-drive/link', '/google-drive/link', () =>
    successResponse({
      fileId: 'gf-' + Date.now(),
      externalFileId: data.googleDriveFileId,
      fileName: `gdrive-${data.googleDriveFileId}`,
      fileType: 'video',
      streamingUrl: `/api/v1/google-drive/stream/gf-${Date.now()}`,
      createdDate: new Date().toISOString(),
    })
  , { method: 'POST', body: data });
}

export async function getFileInfo(fileId: string): Promise<ApiResult<GoogleDriveFile>> {
  return apiCall(`GET /api/v1/google-drive/file/${fileId}`, `/google-drive/file/${fileId}`, () =>
    notFoundResponse('GoogleDriveFile', fileId)
  );
}