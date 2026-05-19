/**
 * PostFlow Mock API — Delivery Pipeline
 *
 * Phase 8: Delivery package CRUD, asset mapping, QC validation,
 * and manifest generation routed through the store.
 */

import { appStore } from '../appStore';
import type {
  DeliveryPackage,
  DeliveryPackageStatus,
  DeliveryAsset,
  DeliveryManifest,
  QCReport,
  CreateDeliveryPackageRequest,
  AddDeliveryAssetRequest,
} from '../../types/export.types';
import type { ApiResult } from './types';
import { mockApiCall, apiCall, successResponse, errorResponse, notFoundResponse } from './config';

// ── Create Delivery Package ───────────────────────────────────────

export async function createDeliveryPackage(
  request: CreateDeliveryPackageRequest,
  createdBy: string,
): Promise<ApiResult<DeliveryPackage>> {
  return apiCall('POST /api/delivery-packages', '/delivery-packages', () => {
    if (!request.name?.trim()) {
      return errorResponse('VALIDATION_ERROR', 'Package name is required', 422);
    }
    if (!request.deliverableId?.trim()) {
      return errorResponse('VALIDATION_ERROR', 'Deliverable ID is required', 422);
    }
    const pkg = appStore.createDeliveryPackage(request, createdBy);
    return successResponse(pkg, 201);
  }, { method: 'POST', body: { ...request, createdBy } });
}

// ── Update Delivery Package ───────────────────────────────────────

export async function updateDeliveryPackage(
  packageId: string,
  updates: Partial<Pick<DeliveryPackage, 'name' | 'description' | 'spec' | 'targetDate' | 'notes' | 'status'>>,
): Promise<ApiResult<DeliveryPackage>> {
  return apiCall(`PATCH /api/delivery-packages/${packageId}`, `/delivery-packages/${packageId}`, () => {
    const pkg = appStore.updateDeliveryPackage(packageId, updates);
    if (!pkg) return notFoundResponse('DeliveryPackage', packageId);
    return successResponse(pkg);
  }, { method: 'PATCH', body: updates });
}

// ── Get Delivery Package ──────────────────────────────────────────

export async function getDeliveryPackage(packageId: string): Promise<ApiResult<DeliveryPackage>> {
  return apiCall(`GET /api/delivery-packages/${packageId}`, `/delivery-packages/${packageId}`, () => {
    const pkg = appStore.getDeliveryPackage(packageId);
    if (!pkg) return notFoundResponse('DeliveryPackage', packageId);
    return successResponse(pkg);
  });
}

// ── List Delivery Packages (by project or deliverable) ────────────

export async function getDeliveryPackagesForProject(projectId: string): Promise<ApiResult<DeliveryPackage[]>> {
  return apiCall(`GET /api/projects/${projectId}/delivery-packages`, `/projects/${projectId}/delivery-packages`, () => {
    return successResponse(appStore.getDeliveryPackagesForProject(projectId));
  });
}

export async function getDeliveryPackagesForDeliverable(deliverableId: string): Promise<ApiResult<DeliveryPackage[]>> {
  return apiCall(`GET /api/deliverables/${deliverableId}/delivery-packages`, `/deliverables/${deliverableId}/delivery-packages`, () => {
    return successResponse(appStore.getDeliveryPackagesForDeliverable(deliverableId));
  });
}

// ── Delete Delivery Package ───────────────────────────────────────

export async function deleteDeliveryPackage(packageId: string): Promise<ApiResult<{ deleted: boolean }>> {
  return apiCall(`DELETE /api/delivery-packages/${packageId}`, `/delivery-packages/${packageId}`, () => {
    const deleted = appStore.deleteDeliveryPackage(packageId);
    if (!deleted) return notFoundResponse('DeliveryPackage', packageId);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}

// ── Add Asset to Package ──────────────────────────────────────────

export async function addDeliveryAsset(
  request: AddDeliveryAssetRequest,
  addedBy: string,
): Promise<ApiResult<DeliveryAsset>> {
  return apiCall(`POST /api/delivery-packages/${request.packageId}/assets`, `/delivery-packages/${request.packageId}/assets`, () => {
    if (!request.name?.trim()) {
      return errorResponse('VALIDATION_ERROR', 'Asset name is required', 422);
    }
    const asset = appStore.addDeliveryAsset(request, addedBy);
    if (!asset) return notFoundResponse('DeliveryPackage', request.packageId);
    return successResponse(asset, 201);
  }, { method: 'POST', body: { ...request, addedBy } });
}

// ── Remove Asset from Package ─────────────────────────────────────

export async function removeDeliveryAsset(
  packageId: string,
  assetId: string,
): Promise<ApiResult<{ removed: boolean }>> {
  return apiCall(`DELETE /api/delivery-packages/${packageId}/assets/${assetId}`, `/delivery-packages/${packageId}/assets/${assetId}`, () => {
    const removed = appStore.removeDeliveryAsset(packageId, assetId);
    if (!removed) return notFoundResponse('DeliveryAsset', assetId);
    return successResponse({ removed: true });
  }, { method: 'DELETE' });
}

// ── Validate (QC) Delivery Package ────────────────────────────────

export async function validateDeliveryPackage(
  packageId: string,
  validatedBy: string,
): Promise<ApiResult<QCReport>> {
  return apiCall(`POST /api/delivery-packages/${packageId}/validate`, `/delivery-packages/${packageId}/validate`, () => {
    const report = appStore.validateDeliveryPackage(packageId, validatedBy);
    if (!report) return notFoundResponse('DeliveryPackage', packageId);
    return successResponse(report);
  }, { method: 'POST', body: { validatedBy } });
}

// ── Generate Delivery Manifest ────────────────────────────────────

export async function generateManifest(
  packageId: string,
): Promise<ApiResult<DeliveryManifest>> {
  return apiCall(`POST /api/delivery-packages/${packageId}/manifest`, `/delivery-packages/${packageId}/manifest`, () => {
    const manifest = appStore.generateDeliveryManifest(packageId);
    if (!manifest) return notFoundResponse('DeliveryPackage', packageId);
    return successResponse(manifest);
  }, { method: 'POST' });
}