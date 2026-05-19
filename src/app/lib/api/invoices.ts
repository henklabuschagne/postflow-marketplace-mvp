/**
 * PostFlow Mock API — Invoices
 *
 * .NET equivalent: InvoicesController.cs + InvoicesController_Extended.cs
 *   [Route("api/v1/invoices")]
 *
 * Endpoints:
 *   GET    /api/v1/invoices/:id              → getInvoice(id)
 *   POST   /api/v1/invoices/:id/pay          → markAsPaid(id, data)
 *   GET    /api/v1/invoices/billing/stats    → getBillingStats()
 *   GET    /api/v1/invoices/platform/stats   → getPlatformStats()
 *   GET    /api/v1/invoices/platform/all     → getAllInvoices(filters)
 *   GET    /api/v1/invoices/:id/pdf          → downloadInvoicePdf(id)
 */

import type { ApiResult } from './types';
import { mockApiCall, apiCall, successResponse, notFoundResponse } from './config';
import {
  adaptInvoiceDetail, adaptInvoiceDetailNested, adaptInvoiceDetails,
  adaptBillingStats, adaptInvoicePlatformStats, adaptMarkPaidToBackend,
  type BackendInvoiceDto, type BackendInvoiceDetailDto,
} from './adapters';

// ─── Types ──────────────────────────────────────────────────────────

export interface InvoiceDetail {
  id: string;
  number: string;
  companyName: string;
  issueDate: string;
  dueDate: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'void';
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  lineItems: InvoiceLineItem[];
  paidAt?: string;
  paymentMethod?: string;
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface BillingStats {
  totalRevenue: number;
  outstandingAmount: number;
  overdueAmount: number;
  invoiceCount: { total: number; paid: number; pending: number; overdue: number };
}

export interface PlatformStats {
  mrr: number;
  arr: number;
  totalCompanies: number;
  activeSubscriptions: number;
  churnRate: number;
  avgRevenuePerUser: number;
}

export interface MarkPaidPayload {
  paymentMethod: string;
  transactionId?: string;
}

// ─── Mock Data ──────────────────────────────────────────────────────

const mockInvoice: InvoiceDetail = {
  id: 'inv-001', number: 'INV-2026-001', companyName: 'Acme Studios',
  issueDate: '2026-02-10', dueDate: '2026-03-10', status: 'paid',
  subtotal: 299, tax: 0, total: 299, currency: 'USD',
  lineItems: [
    { id: 'li-1', description: 'Professional Plan — Monthly', quantity: 1, unitPrice: 299, total: 299 },
  ],
  paidAt: '2026-02-15T10:30:00Z', paymentMethod: 'credit_card',
};

// ─── API Functions ──────────────────────────────────────────────────

export async function getInvoice(id: string): Promise<ApiResult<InvoiceDetail>> {
  return apiCall<InvoiceDetail, BackendInvoiceDetailDto>(`GET /api/v1/invoices/${id}`, `/v1/invoices/${id}`, () => successResponse({ ...mockInvoice, id }), { adapter: adaptInvoiceDetailNested });
}

export async function markAsPaid(id: string, data: MarkPaidPayload): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(`POST /api/v1/invoices/${id}/pay`, `/v1/invoices/${id}/pay`, () => successResponse({ success: true }), { method: 'POST', body: adaptMarkPaidToBackend(data) });
}

export async function getBillingStats(): Promise<ApiResult<BillingStats>> {
  return apiCall('GET /api/v1/invoices/billing/stats', '/v1/invoices/billing/stats', () =>
    successResponse({
      totalRevenue: 15840, outstandingAmount: 598, overdueAmount: 0,
      invoiceCount: { total: 24, paid: 22, pending: 2, overdue: 0 },
    }),
    { adapter: adaptBillingStats }
  );
}

export async function getPlatformStats(): Promise<ApiResult<PlatformStats>> {
  return apiCall('GET /api/v1/invoices/platform/stats', '/v1/invoices/platform/stats', () =>
    successResponse({
      mrr: 48500, arr: 582000, totalCompanies: 145,
      activeSubscriptions: 138, churnRate: 2.1, avgRevenuePerUser: 42.50,
    }),
    { adapter: adaptInvoicePlatformStats }
  );
}

export async function getAllInvoices(filters?: { status?: string }): Promise<ApiResult<InvoiceDetail[]>> {
  return apiCall<InvoiceDetail[], BackendInvoiceDto[]>('GET /api/v1/invoices/platform/all', '/v1/invoices/platform/all', () => successResponse([mockInvoice]), { params: filters, adapter: adaptInvoiceDetails });
}

export async function downloadInvoicePdf(id: string): Promise<ApiResult<{ pdfUrl: string }>> {
  return apiCall(`GET /api/v1/invoices/${id}/pdf`, `/v1/invoices/${id}/pdf`, () =>
    successResponse({ pdfUrl: `/api/v1/invoices/${id}/pdf/download` })
  );
}