/**
 * PostFlow Mock API — Platform Analytics (Phase 6, SuperAdmin)
 *
 * Platform-level metrics (MRR, storage, org billing) come from a
 * separate service in production. This mock returns static data.
 *
 * Real backend equivalent: AdminController.cs → GetPlatformAnalytics
 */

import { mockApiCall, apiCall, successResponse } from './config';
import type { ApiResult } from './types';
import type { PlatformAnalytics, OrganizationBilling } from '../../types/billing.types';

// ─── Mock Data (moved from inline component constants) ──────────────

const mockPlatformAnalytics: PlatformAnalytics = {
  totalOrganizations: 87,
  activeOrganizations: 73,
  totalUsers: 1248,
  activeUsers: 892,
  totalProjects: 279,
  createdProjects: 45,
  activeProjects: 156,
  pausedProjects: 34,
  archivedProjects: 89,
  totalStorageGB: 45678,
  internalStorageGB: 38234,
  externalStorageGB: 7444,
  monthlyRecurringRevenue: 32847,
  projectRevenue: 26934,
  storageRevenue: 5913,
  newOrganizationsThisMonth: 8,
  newProjectsThisMonth: 23,
  storageGrowthGB: 3456,
  revenueGrowthPercent: 12.4,
  estimatedInfrastructureCost: 6234,
  estimatedBandwidthCost: 2891,
  totalCost: 9125,
  profitMargin: 72.2,
};

const mockOrganizations: OrganizationBilling[] = [
  {
    organizationId: 'org-1',
    organizationName: 'Netflix Studios',
    createdProjects: 3, activeProjects: 8, pausedProjects: 2, archivedProjects: 5, totalProjects: 18,
    totalStorageGB: 8456, internalStorageGB: 8456, externalStorageGB: 0,
    projectsFee: 1342, storageFee: 1234, totalMonthlyFee: 2576,
    subscriptionStatus: 'active', nextPaymentDate: '2026-04-01', outstandingBalance: 0,
  },
  {
    organizationId: 'org-2',
    organizationName: 'Universal Music Group',
    createdProjects: 12, activeProjects: 24, pausedProjects: 3, archivedProjects: 8, totalProjects: 47,
    totalStorageGB: 5234, internalStorageGB: 3200, externalStorageGB: 2034,
    projectsFee: 3723, storageFee: 456, totalMonthlyFee: 4179,
    subscriptionStatus: 'active', nextPaymentDate: '2026-04-05', outstandingBalance: 0,
  },
  {
    organizationId: 'org-3',
    organizationName: 'HBO Post Production',
    createdProjects: 2, activeProjects: 6, pausedProjects: 1, archivedProjects: 3, totalProjects: 12,
    totalStorageGB: 12456, internalStorageGB: 12456, externalStorageGB: 0,
    projectsFee: 943, storageFee: 1845, totalMonthlyFee: 2788,
    subscriptionStatus: 'active', nextPaymentDate: '2026-04-08', outstandingBalance: 0,
  },
  {
    organizationId: 'org-4',
    organizationName: 'Indie Films Co',
    createdProjects: 5, activeProjects: 2, pausedProjects: 1, archivedProjects: 1, totalProjects: 9,
    totalStorageGB: 234, internalStorageGB: 0, externalStorageGB: 234,
    projectsFee: 347, storageFee: 0, totalMonthlyFee: 347,
    subscriptionStatus: 'trialing', trialEndsAt: '2026-03-15', outstandingBalance: 0,
  },
  {
    organizationId: 'org-5',
    organizationName: 'Soundscape Studios',
    createdProjects: 8, activeProjects: 12, pausedProjects: 4, archivedProjects: 6, totalProjects: 30,
    totalStorageGB: 3456, internalStorageGB: 2100, externalStorageGB: 1356,
    projectsFee: 2084, storageFee: 298, totalMonthlyFee: 2382,
    subscriptionStatus: 'active', nextPaymentDate: '2026-03-28', outstandingBalance: 0,
  },
];

// ─── API Endpoints ──────────────────────────────────────────────────

/** GET /api/admin/analytics */
export async function getPlatformAnalytics(): Promise<ApiResult<PlatformAnalytics>> {
  return apiCall('GET /api/admin/analytics', '/admin/analytics', () => {
    return successResponse(mockPlatformAnalytics);
  });
}

/** GET /api/admin/organizations/billing */
export async function getOrganizationsBilling(): Promise<ApiResult<OrganizationBilling[]>> {
  return apiCall('GET /api/admin/organizations/billing', '/admin/organizations/billing', () => {
    return successResponse(mockOrganizations);
  });
}