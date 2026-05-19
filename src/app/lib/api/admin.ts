/**
 * PostFlow API — Admin Module (SuperAdmin only)
 *
 * .NET equivalent: AdminController.cs
 *   [Authorize(Roles = "super_admin")]
 *   [ApiController]
 *   [Route("api/v1/admin")]
 *   public partial class AdminController : ControllerBase
 *
 * Endpoints:
 *   GET   /api/v1/admin/stats                           → getPlatformStats()
 *   GET   /api/v1/admin/companies                       → getCompanies(search?, plan?, limit?, offset?)
 *   GET   /api/v1/admin/companies/:id                   → getCompanyDetails(companyId)
 *   GET   /api/v1/admin/users                           → getUsers(search?, role?, companyId?, limit?, offset?)
 *   GET   /api/v1/admin/settings                        → getSettings(category?)
 *   PATCH /api/v1/admin/settings/:key                   → updateSetting(key, value)
 *   GET   /api/v1/admin/feature-flags                   → getFeatureFlags()
 *   PATCH /api/v1/admin/feature-flags/:key/toggle       → toggleFeatureFlag(key, enabled)
 */

import type { ApiResult } from './types';
import {
  apiCall,
  successResponse,
} from './config';
import {
  adaptPlatformStats, adaptCompaniesAdmin, adaptCompanyAdmin,
  adaptUsersAdmin, adaptPlatformSettings, adaptPlatformSetting,
  adaptFeatureFlags, adaptFeatureFlag,
  type BackendPlatformStatsDto, type BackendCompanyAdminDto,
  type BackendUserAdminDto, type BackendPlatformSettingsDto,
  type BackendFeatureFlagDto,
} from './adapters';

// ─── Types ──────────────────────────────────────────────────────────

export interface PlatformStats {
  totalCompanies: number;
  totalUsers: number;
  totalProjects: number;
  activeSubscriptions: number;
  monthlyRevenue: number;
  trialConversionRate: number;
  storageUsedBytes: number;
  apiCallsToday: number;
}

export interface CompanyAdmin {
  id: string;
  name: string;
  industry?: string;
  plan: string;
  status: string;
  userCount: number;
  projectCount: number;
  storageUsedBytes: number;
  createdAt: string;
  trialEndsAt?: string;
}

export interface UserAdmin {
  id: string;
  email: string;
  fullName: string;
  globalRole: string;
  companyId?: string;
  companyName?: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface PlatformSetting {
  key: string;
  value: string;
  category: string;
  description?: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface FeatureFlag {
  key: string;
  enabled: boolean;
  description?: string;
  scope: 'global' | 'company' | 'user';
  updatedAt: string;
  updatedBy?: string;
}

// ─── GET /admin/stats ───────────────────────────────────────────────

export async function getPlatformStats(): Promise<ApiResult<PlatformStats>> {
  return apiCall<PlatformStats, BackendPlatformStatsDto>(
    'GET /api/v1/admin/stats',
    '/admin/stats',
    () => successResponse({
      totalCompanies: 0,
      totalUsers: 0,
      totalProjects: 0,
      activeSubscriptions: 0,
      monthlyRevenue: 0,
      trialConversionRate: 0,
      storageUsedBytes: 0,
      apiCallsToday: 0,
    }),
    { adapter: adaptPlatformStats }
  );
}

// ─── GET /admin/companies ───────────────────────────────────────────

export async function getCompanies(filters?: {
  search?: string;
  plan?: string;
  limit?: number;
  offset?: number;
}): Promise<ApiResult<CompanyAdmin[]>> {
  return apiCall<CompanyAdmin[], BackendCompanyAdminDto[]>(
    'GET /api/v1/admin/companies',
    '/admin/companies',
    () => successResponse([]),
    { method: 'GET', params: filters, adapter: adaptCompaniesAdmin }
  );
}

// ─── GET /admin/companies/:id ───────────────────────────────────────

export async function getCompanyDetails(
  companyId: string
): Promise<ApiResult<CompanyAdmin>> {
  return apiCall<CompanyAdmin, BackendCompanyAdminDto>(
    `GET /api/v1/admin/companies/${companyId}`,
    `/admin/companies/${companyId}`,
    () => successResponse({
      id: companyId,
      name: '',
      plan: 'free',
      status: 'active',
      userCount: 0,
      projectCount: 0,
      storageUsedBytes: 0,
      createdAt: new Date().toISOString(),
    }),
    { adapter: adaptCompanyAdmin }
  );
}

// ─── GET /admin/users ───────────────────────────────────────────────

export async function getUsers(filters?: {
  search?: string;
  role?: string;
  companyId?: string;
  limit?: number;
  offset?: number;
}): Promise<ApiResult<UserAdmin[]>> {
  return apiCall<UserAdmin[], BackendUserAdminDto[]>(
    'GET /api/v1/admin/users',
    '/admin/users',
    () => successResponse([]),
    { method: 'GET', params: filters, adapter: adaptUsersAdmin }
  );
}

// ─── GET /admin/settings ────────────────────────────────────────────

export async function getSettings(
  category?: string
): Promise<ApiResult<PlatformSetting[]>> {
  return apiCall<PlatformSetting[], BackendPlatformSettingsDto[]>(
    'GET /api/v1/admin/settings',
    '/admin/settings',
    () => successResponse([]),
    { method: 'GET', params: category ? { category } : undefined, adapter: adaptPlatformSettings }
  );
}

// ─── PATCH /admin/settings/:key ─────────────────────────────────────

export async function updateSetting(
  key: string,
  value: string
): Promise<ApiResult<PlatformSetting>> {
  return apiCall<PlatformSetting, BackendPlatformSettingsDto>(
    `PATCH /api/v1/admin/settings/${key}`,
    `/admin/settings/${key}`,
    () => successResponse({
      key,
      value,
      category: 'general',
      updatedAt: new Date().toISOString(),
    }),
    { method: 'PATCH', body: { value }, adapter: adaptPlatformSetting }
  );
}

// ─── GET /admin/feature-flags ───────────────────────────────────────

export async function getFeatureFlags(): Promise<ApiResult<FeatureFlag[]>> {
  return apiCall<FeatureFlag[], BackendFeatureFlagDto[]>(
    'GET /api/v1/admin/feature-flags',
    '/admin/feature-flags',
    () => successResponse([]),
    { adapter: adaptFeatureFlags }
  );
}

// ─── PATCH /admin/feature-flags/:key/toggle ─────────────────────────

export async function toggleFeatureFlag(
  key: string,
  enabled: boolean
): Promise<ApiResult<{ key: string; enabled: boolean }>> {
  return apiCall(
    `PATCH /api/v1/admin/feature-flags/${key}/toggle`,
    `/admin/feature-flags/${key}/toggle`,
    () => successResponse({ key, enabled }),
    { method: 'PATCH', body: { enabled } }
  );
}