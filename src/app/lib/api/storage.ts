/**
 * PostFlow Mock API — Storage Browser
 *
 * .NET equivalent: StorageController.cs
 *   [Route("api/v1/storage")]
 *
 * Endpoints:
 *   GET    /api/v1/storage/providers                     → getProviders()
 *   GET    /api/v1/storage/providers/:id                 → getProvider(id)
 *   POST   /api/v1/storage/providers                     → createProvider(data)
 *   PATCH  /api/v1/storage/providers/:id                 → updateProvider(id, data)
 *   DELETE /api/v1/storage/providers/:id                 → deleteProvider(id)
 *   POST   /api/v1/storage/providers/:id/set-default     → setDefaultProvider(id)
 *   POST   /api/v1/storage/providers/:id/test            → testProvider(id)
 *   GET    /api/v1/storage/browse/:providerId             → browse(providerId, path)
 *   GET    /api/v1/storage/search/:providerId             → searchStorage(providerId, query)
 *   GET    /api/v1/storage/providers/:providerId/items/:itemId → getItemInfo(providerId, itemId)
 */

import type { ApiResult } from './types';
import { mockApiCall, apiCall, successResponse, notFoundResponse } from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface StorageProvider {
  id: string;
  name: string;
  type: 'google_drive' | 'dropbox' | 'frame_io' | 's3' | 'local';
  isConnected: boolean;
  isDefault: boolean;
  usedStorage: number;
  totalStorage: number;
  lastSyncAt?: string;
}

export interface CreateStorageProviderPayload {
  name: string;
  type: string;
  credentials: Record<string, string>;
}

export interface StorageItem {
  id: string;
  name: string;
  type: 'file' | 'folder';
  mimeType?: string;
  size?: number;
  path: string;
  thumbnailUrl?: string;
  modifiedAt: string;
  children?: StorageItem[];
}

export interface BrowseResponse {
  items: StorageItem[];
  currentPath: string;
  parentPath?: string;
  totalItems: number;
}

export interface TestProviderResponse {
  success: boolean;
  latencyMs: number;
  message?: string;
}

// ─── Mock Data ──────────────────────────────────────────────────────

const mockProviders: StorageProvider[] = [
  { id: 'sp-1', name: 'Google Drive - Production', type: 'google_drive', isConnected: true, isDefault: true, usedStorage: 245e9, totalStorage: 500e9 },
  { id: 'sp-2', name: 'Frame.io', type: 'frame_io', isConnected: true, isDefault: false, usedStorage: 80e9, totalStorage: 250e9 },
];

// ─── API Functions ──────────────────────────────────────────────────

export async function getProviders(): Promise<ApiResult<StorageProvider[]>> {
  return apiCall('GET /api/v1/storage/providers', '/storage/providers', () => successResponse(mockProviders));
}

export async function getProvider(id: string): Promise<ApiResult<StorageProvider>> {
  return apiCall(`GET /api/v1/storage/providers/${id}`, `/storage/providers/${id}`, () => {
    const p = mockProviders.find(p => p.id === id);
    return p ? successResponse(p) : notFoundResponse('StorageProvider', id);
  });
}

export async function createProvider(data: CreateStorageProviderPayload): Promise<ApiResult<StorageProvider>> {
  return apiCall('POST /api/v1/storage/providers', '/storage/providers', () =>
    successResponse({ id: 'sp-' + Date.now(), name: data.name, type: data.type as StorageProvider['type'], isConnected: false, isDefault: false, usedStorage: 0, totalStorage: 0 })
  , { method: 'POST', body: data });
}

export async function updateProvider(id: string, data: Partial<StorageProvider>): Promise<ApiResult<StorageProvider>> {
  return apiCall(`PATCH /api/v1/storage/providers/${id}`, `/storage/providers/${id}`, () =>
    successResponse({ ...mockProviders[0], ...data, id })
  , { method: 'PATCH', body: data });
}

export async function deleteProvider(id: string): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(`DELETE /api/v1/storage/providers/${id}`, `/storage/providers/${id}`, () => successResponse({ success: true }), { method: 'DELETE' });
}

export async function setDefaultProvider(id: string): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(`POST /api/v1/storage/providers/${id}/set-default`, `/storage/providers/${id}/set-default`, () => successResponse({ success: true }), { method: 'POST' });
}

export async function testProvider(id: string): Promise<ApiResult<TestProviderResponse>> {
  return apiCall(`POST /api/v1/storage/providers/${id}/test`, `/storage/providers/${id}/test`, () =>
    successResponse({ success: true, latencyMs: 45, message: 'Connection successful' })
  , { method: 'POST' });
}

export async function browse(providerId: string, path?: string): Promise<ApiResult<BrowseResponse>> {
  return apiCall(`GET /api/v1/storage/browse/${providerId}`, `/storage/browse/${providerId}`, () =>
    successResponse({ items: [], currentPath: path ?? '/', totalItems: 0 })
  , { params: path ? { path } : undefined });
}

export async function searchStorage(providerId: string, query: string): Promise<ApiResult<StorageItem[]>> {
  return apiCall(`GET /api/v1/storage/search/${providerId}`, `/storage/search/${providerId}`, () => successResponse([]), { params: { query } });
}

export async function getItemInfo(providerId: string, itemId: string): Promise<ApiResult<StorageItem>> {
  return apiCall(`GET /api/v1/storage/providers/${providerId}/items/${itemId}`, `/storage/providers/${providerId}/items/${itemId}`, () =>
    notFoundResponse('StorageItem', itemId)
  );
}