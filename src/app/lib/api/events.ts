/**
 * Phase 9: Events & Audit Trail — Mock API Module
 *
 * All domain event queries, audit trail, event replay, and subscription management.
 *
 * Endpoints:
 *   GET    /api/events                    → getEventLog(filter?)
 *   GET    /api/events/:id                → getEvent(eventId)
 *   GET    /api/events/audit/:type/:id    → getAuditTrail(entityType, entityId)
 *   GET    /api/events/timeline/:projectId → getActivityTimeline(projectId, limit?)
 *   GET    /api/events/stats              → getEventStats()
 *   POST   /api/events/subscribe          → subscribeToEvents(request)
 *   DELETE /api/events/subscribe/:id      → unsubscribeFromEvents(subscriptionId)
 *   GET    /api/events/presence           → getPresence()
 *   PUT    /api/events/presence           → updatePresence(presence)
 */

import type { ApiResult } from './types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
} from './config';

import type {
  DomainEvent,
  EntityType,
  EventFilter,
  EventSubscription,
  CreateSubscriptionRequest,
  EventStats,
  UserPresence,
} from '../../types/event.types';

import { appStore } from '../appStore';

// ─── GET /api/events ────────────────────────────────────────────────

export function getEventLog(filter?: EventFilter): Promise<ApiResult<DomainEvent[]>> {
  return apiCall('GET /api/events', '/events', () => {
    const events = appStore.getEventLog(filter);
    return successResponse(events);
  }, { method: 'GET', params: filter });
}

// ─── GET /api/events/:id ────────────────────────────────────────────

export function getEvent(eventId: string): Promise<ApiResult<DomainEvent>> {
  return apiCall(`GET /api/events/${eventId}`, `/events/${eventId}`, () => {
    const event = appStore.eventLog.find(e => e.id === eventId);
    if (!event) return notFoundResponse('Event', eventId);
    return successResponse(event);
  });
}

// ─── GET /api/events/audit/:type/:id ────────────────────────────────

export function getAuditTrail(entityType: EntityType, entityId: string): Promise<ApiResult<DomainEvent[]>> {
  return apiCall(`GET /api/events/audit/${entityType}/${entityId}`, `/events/audit/${entityType}/${entityId}`, () => {
    const trail = appStore.getAuditTrail(entityType, entityId);
    return successResponse(trail);
  });
}

// ─── GET /api/events/timeline/:projectId ────────────────────────────

export function getActivityTimeline(projectId: string, limit?: number): Promise<ApiResult<DomainEvent[]>> {
  return apiCall(`GET /api/events/timeline/${projectId}`, `/events/timeline/${projectId}`, () => {
    const timeline = appStore.getActivityTimeline(projectId, limit);
    return successResponse(timeline);
  }, { params: limit ? { limit } : undefined });
}

// ─── GET /api/events/stats ──────────────────────────────────────────

export function getEventStats(): Promise<ApiResult<EventStats>> {
  return apiCall('GET /api/events/stats', '/events/stats', () => {
    const stats = appStore.getEventStats();
    return successResponse(stats);
  });
}

// ─── POST /api/events/subscribe ─────────────────────────────────────

export function subscribeToEvents(request: CreateSubscriptionRequest): Promise<ApiResult<EventSubscription>> {
  return apiCall('POST /api/events/subscribe', '/events/subscribe', () => {
    const sub = appStore.subscribeToEvents(request);
    return successResponse(sub);
  }, { method: 'POST', body: request });
}

// ─── DELETE /api/events/subscribe/:id ───────────────────────────────

export function unsubscribeFromEvents(subscriptionId: string): Promise<ApiResult<{ success: boolean }>> {
  return apiCall(`DELETE /api/events/subscribe/${subscriptionId}`, `/events/subscribe/${subscriptionId}`, () => {
    const removed = appStore.unsubscribeFromEvents(subscriptionId);
    if (!removed) return notFoundResponse('Subscription', subscriptionId);
    return successResponse({ success: true });
  }, { method: 'DELETE' });
}

// ─── GET /api/events/presence ───────────────────────────────────────

export function getPresence(): Promise<ApiResult<UserPresence[]>> {
  return apiCall('GET /api/events/presence', '/events/presence', () => {
    return successResponse(appStore.presence);
  });
}

// ─── PUT /api/events/presence ───────────────────────────────────────

export function updatePresence(presence: UserPresence): Promise<ApiResult<UserPresence>> {
  return apiCall('PUT /api/events/presence', '/events/presence', () => {
    appStore.updatePresence(presence);
    return successResponse(presence);
  }, { method: 'PUT', body: presence });
}