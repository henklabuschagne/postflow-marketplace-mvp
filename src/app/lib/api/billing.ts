/**
 * PostFlow Mock API — Billing
 *
 * .NET equivalent: BillingController.cs
 *   [Route("api/v1/billing")]
 *
 * Endpoints:
 *   GET    /api/v1/billing/status     → getBillingStatus()
 *   GET    /api/v1/billing/usage      → getBillingUsage()
 *   GET    /api/v1/billing/invoices   → getBillingInvoices()
 *   GET    /api/v1/billing/invoices/:id → getBillingInvoice(id)
 *   POST   /api/v1/billing/upgrade    → upgradeSubscription(data)
 *   POST   /api/v1/billing/cancel     → cancelSubscription()
 */

import type { ApiResult } from './types';
import { mockApiCall, apiCall, successResponse } from './config';
import {
  adaptBillingStatus, adaptBillingUsage, adaptBillingInvoices, adaptBillingInvoice,
  adaptUpgradeToBackend,
  type BackendBillingStatusDto, type BackendInvoiceDto,
} from './adapters';

// ─── Types ──────────────────────────────────────────────────────────

export interface BillingStatus {
  plan: string;
  status: 'active' | 'trialing' | 'past_due' | 'cancelled';
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  seats: { used: number; total: number };
  storage: { usedGb: number; totalGb: number };
}

export interface BillingUsage {
  projects: { used: number; limit: number };
  storage: { usedGb: number; limitGb: number };
  bandwidth: { usedGb: number; limitGb: number };
  users: { active: number; limit: number };
}

export interface BillingInvoice {
  id: string;
  number: string;
  date: string;
  dueDate: string;
  amount: number;
  currency: string;
  status: 'paid' | 'pending' | 'overdue' | 'void';
  pdfUrl?: string;
}

export interface UpgradeSubscriptionPayload {
  plan: string;
  billingCycle: 'monthly' | 'annual';
}

// ─── Mock Data ──────────────────────────────────────────────────────

const mockBillingStatus: BillingStatus = {
  plan: 'Professional',
  status: 'active',
  currentPeriodStart: '2026-02-10T00:00:00Z',
  currentPeriodEnd: '2026-03-10T00:00:00Z',
  cancelAtPeriodEnd: false,
  seats: { used: 8, total: 15 },
  storage: { usedGb: 245, totalGb: 500 },
};

const mockUsage: BillingUsage = {
  projects: { used: 12, limit: 50 },
  storage: { usedGb: 245, limitGb: 500 },
  bandwidth: { usedGb: 82, limitGb: 1000 },
  users: { active: 8, limit: 15 },
};

const mockInvoices: BillingInvoice[] = [
  { id: 'inv-001', number: 'INV-2026-001', date: '2026-02-10', dueDate: '2026-03-10', amount: 299, currency: 'USD', status: 'paid' },
  { id: 'inv-002', number: 'INV-2026-002', date: '2026-01-10', dueDate: '2026-02-10', amount: 299, currency: 'USD', status: 'paid' },
  { id: 'inv-003', number: 'INV-2025-012', date: '2025-12-10', dueDate: '2026-01-10', amount: 249, currency: 'USD', status: 'paid' },
];

// ─── API Functions ──────────────────────────────────────────────────

export async function getBillingStatus(): Promise<ApiResult<BillingStatus>> {
  return apiCall<BillingStatus, BackendBillingStatusDto>('GET /api/v1/billing/status', '/billing/status', () => successResponse(mockBillingStatus), { adapter: adaptBillingStatus });
}

export async function getBillingUsage(): Promise<ApiResult<BillingUsage>> {
  return apiCall<BillingUsage, BackendBillingStatusDto>('GET /api/v1/billing/usage', '/billing/usage', () => successResponse(mockUsage), { adapter: adaptBillingUsage });
}

export async function getBillingInvoices(): Promise<ApiResult<BillingInvoice[]>> {
  return apiCall<BillingInvoice[], BackendInvoiceDto[]>('GET /api/v1/billing/invoices', '/billing/invoices', () => successResponse(mockInvoices), { adapter: adaptBillingInvoices });
}

export async function getBillingInvoice(id: string): Promise<ApiResult<BillingInvoice>> {
  return apiCall<BillingInvoice, BackendInvoiceDto>(`GET /api/v1/billing/invoices/${id}`, `/billing/invoices/${id}`, () => {
    const invoice = mockInvoices.find(i => i.id === id);
    if (!invoice) return successResponse(mockInvoices[0]);
    return successResponse(invoice);
  }, { adapter: adaptBillingInvoice });
}

export async function upgradeSubscription(data: UpgradeSubscriptionPayload): Promise<ApiResult<{ success: boolean }>> {
  return apiCall('POST /api/v1/billing/upgrade', '/billing/upgrade', () => successResponse({ success: true }), { method: 'POST', body: adaptUpgradeToBackend(data) });
}

export async function cancelSubscription(): Promise<ApiResult<{ success: boolean }>> {
  return apiCall('POST /api/v1/billing/cancel', '/billing/cancel', () => successResponse({ success: true }), { method: 'POST' });
}