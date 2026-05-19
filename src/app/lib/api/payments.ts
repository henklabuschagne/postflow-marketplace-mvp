/**
 * PostFlow Mock API — Payments
 *
 * .NET equivalent: PaymentsController.cs
 *   [Route("api/v1/payments")]
 *
 * Endpoints:
 *   GET    /api/v1/payments/config         → getPaymentConfig()
 *   POST   /api/v1/payments/create-intent  → createPaymentIntent(data)
 *   POST   /api/v1/payments/process        → processPayment(data)
 *   GET    /api/v1/payments/history        → getPaymentHistory()
 *   POST   /api/v1/payments/refund         → refundPayment(data)
 */

import { mockApiCall, apiCall, successResponse } from './config';
import {
  adaptPaymentIntent, adaptPaymentHistory,
  adaptCreatePaymentIntentToBackend, adaptProcessPaymentToBackend, adaptRefundToBackend,
  type BackendPaymentIntentResponseDto, type BackendPaymentHistoryRecordDto,
} from './adapters';
import type { ApiResult } from './types';

// ─── Types ──────────────────────────────────────────────────────────

export interface PaymentConfig {
  publishableKey: string;
  supportedMethods: string[];
  currency: string;
}

export interface CreatePaymentIntentPayload {
  amount: number;
  currency?: string;
  invoiceId?: string;
}

export interface PaymentIntent {
  clientSecret: string;
  intentId: string;
  amount: number;
  currency: string;
}

export interface ProcessPaymentPayload {
  intentId: string;
  paymentMethodId: string;
}

export interface PaymentRecord {
  id: string;
  amount: number;
  currency: string;
  status: 'succeeded' | 'pending' | 'failed' | 'refunded';
  method: string;
  invoiceId?: string;
  createdAt: string;
}

export interface RefundPayload {
  paymentId: string;
  amount?: number;
  reason?: string;
}

// ─── API Functions ──────────────────────────────────────────────────

export async function getPaymentConfig(): Promise<ApiResult<PaymentConfig>> {
  return apiCall('GET /api/v1/payments/config', '/v1/payments/config', () =>
    successResponse({
      publishableKey: 'pk_test_PLACEHOLDER',
      supportedMethods: ['card', 'bank_transfer'],
      currency: 'USD',
    })
  );
}

export async function createPaymentIntent(data: CreatePaymentIntentPayload): Promise<ApiResult<PaymentIntent>> {
  return apiCall<PaymentIntent, BackendPaymentIntentResponseDto>('POST /api/v1/payments/create-intent', '/v1/payments/create-intent', () =>
    successResponse({
      clientSecret: 'pi_test_secret_' + Date.now(),
      intentId: 'pi_' + Date.now(),
      amount: data.amount,
      currency: data.currency ?? 'USD',
    }),
    { method: 'POST', body: adaptCreatePaymentIntentToBackend(data), adapter: adaptPaymentIntent }
  );
}

export async function processPayment(data: ProcessPaymentPayload): Promise<ApiResult<PaymentRecord>> {
  return apiCall('POST /api/v1/payments/process', '/v1/payments/process', () =>
    successResponse({
      id: 'pay-' + Date.now(), amount: 299, currency: 'USD',
      status: 'succeeded' as const, method: 'card', createdAt: new Date().toISOString(),
    }),
    { method: 'POST', body: adaptProcessPaymentToBackend(data) }
  );
}

export async function getPaymentHistory(): Promise<ApiResult<PaymentRecord[]>> {
  return apiCall<PaymentRecord[], BackendPaymentHistoryRecordDto[]>('GET /api/v1/payments/history', '/v1/payments/history', () =>
    successResponse([
      { id: 'pay-001', amount: 299, currency: 'USD', status: 'succeeded' as const, method: 'card', createdAt: '2026-02-10T10:00:00Z' },
      { id: 'pay-002', amount: 299, currency: 'USD', status: 'succeeded' as const, method: 'card', createdAt: '2026-01-10T10:00:00Z' },
    ]),
    { adapter: adaptPaymentHistory }
  );
}

export async function refundPayment(data: RefundPayload): Promise<ApiResult<{ success: boolean; refundId: string }>> {
  return apiCall('POST /api/v1/payments/refund', '/v1/payments/refund', () =>
    successResponse({ success: true, refundId: 'ref-' + Date.now() }),
    { method: 'POST', body: adaptRefundToBackend(data) }
  );
}