/**
 * PostFlow Mock API — Pricing
 *
 * .NET equivalent: PricingController.cs
 *   [Route("api/v1/pricing")]
 *
 * Endpoints:
 *   GET    /api/v1/pricing/tiers           → getActiveTiers()
 *   GET    /api/v1/pricing/tiers/all       → getAllTiers()
 *   POST   /api/v1/pricing/tiers           → upsertTier(data)
 *   DELETE /api/v1/pricing/tiers/:tier     → deactivateTier(tier)
 */

import { mockApiCall, apiCall, successResponse } from './config';
import {
  adaptPricingTiers, adaptPricingTier, adaptUpsertTierToBackend,
  type BackendPricingTierDto,
} from './adapters';
import type { ApiResult } from './types';

// ─── Types ──────────────────────────────────────────────────────────

export interface PricingTier {
  id: string;
  tier: string;
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  maxUsers: number;
  maxProjects: number;
  storageGb: number;
  features: string[];
  isActive: boolean;
  isPopular?: boolean;
}

export interface UpsertTierPayload {
  tier: string;
  name: string;
  monthlyPrice: number;
  annualPrice: number;
  maxUsers: number;
  maxProjects: number;
  storageGb: number;
  features: string[];
}

// ─── Mock Data ──────────────────────────────────────────────────────

const mockTiers: PricingTier[] = [
  {
    id: 'tier-1', tier: 'starter', name: 'Starter',
    monthlyPrice: 49, annualPrice: 470, maxUsers: 3, maxProjects: 5, storageGb: 50,
    features: ['Basic workflows', 'File sharing', 'Comments'], isActive: true,
  },
  {
    id: 'tier-2', tier: 'professional', name: 'Professional',
    monthlyPrice: 149, annualPrice: 1430, maxUsers: 15, maxProjects: 25, storageGb: 500,
    features: ['All Starter features', 'Custom workflows', 'Client portal', 'API access'],
    isActive: true, isPopular: true,
  },
  {
    id: 'tier-3', tier: 'enterprise', name: 'Enterprise',
    monthlyPrice: 399, annualPrice: 3830, maxUsers: -1, maxProjects: -1, storageGb: 5000,
    features: ['All Professional features', 'SSO', 'Dedicated support', 'SLA', 'Custom integrations'],
    isActive: true,
  },
];

// ─── API Functions ──────────────────────────────────────────────────

export async function getActiveTiers(): Promise<ApiResult<PricingTier[]>> {
  return apiCall<PricingTier[], BackendPricingTierDto[]>('GET /api/v1/pricing/tiers', '/v1/pricing/tiers', () =>
    successResponse(mockTiers.filter(t => t.isActive)),
    { adapter: adaptPricingTiers }
  );
}

export async function getAllTiers(): Promise<ApiResult<PricingTier[]>> {
  return apiCall<PricingTier[], BackendPricingTierDto[]>('GET /api/v1/pricing/tiers/all', '/v1/pricing/tiers/all', () => successResponse(mockTiers), { adapter: adaptPricingTiers });
}

export async function upsertTier(data: UpsertTierPayload): Promise<ApiResult<PricingTier>> {
  return apiCall<PricingTier, BackendPricingTierDto>('POST /api/v1/pricing/tiers', '/v1/pricing/tiers', () =>
    successResponse({ ...data, id: 'tier-' + Date.now(), isActive: true }),
    { method: 'POST', body: adaptUpsertTierToBackend(data), adapter: adaptPricingTier }
  );
}

export async function deactivateTier(tier: string): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(`DELETE /api/v1/pricing/tiers/${tier}`, `/v1/pricing/tiers/${tier}`, () =>
    successResponse({ success: true }),
    { method: 'DELETE' }
  );
}