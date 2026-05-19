/**
 * PostFlow Mock API — Notifications Controller
 *
 * .NET equivalent: NotificationsController.cs
 *   [ApiController]
 *   [Route("api/[controller]")]
 *   public class NotificationsController : ControllerBase
 *
 * Endpoints:
 *   GET    /api/notifications              → getNotifications()
 *   GET    /api/notifications/unread/count  → getUnreadCount()
 *   POST   /api/notifications              → createNotification(data)
 *   PUT    /api/notifications/:id/read     → markAsRead(id)
 *   PUT    /api/notifications/read-all     → markAllAsRead()
 *   DELETE /api/notifications/:id          → deleteNotification(id)
 *   DELETE /api/notifications              → clearAll()
 */

import { appStore, type AppNotification, type NotificationType } from '../appStore';
import type { ApiResult } from './types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
} from './config';

// ─── GET /api/notifications ─────────────────────────────────────────

export async function getNotifications(filters?: {
  type?: NotificationType;
  isRead?: boolean;
  projectId?: string;
}): Promise<ApiResult<AppNotification[]>> {
  return apiCall('GET /api/notifications', '/notifications', () => {
    let notifications = [...appStore.notifications];

    if (filters?.type) {
      notifications = notifications.filter(n => n.type === filters.type);
    }
    if (filters?.isRead !== undefined) {
      notifications = notifications.filter(n => n.isRead === filters.isRead);
    }
    if (filters?.projectId) {
      notifications = notifications.filter(n => n.projectId === filters.projectId);
    }

    return successResponse(notifications);
  }, { method: 'GET', params: filters });
}

// ─── GET /api/notifications/unread/count ────────────────────────────

export async function getUnreadCount(): Promise<ApiResult<{ count: number }>> {
  return apiCall('GET /api/notifications/unread/count', '/notifications/unread/count', () => {
    return successResponse({ count: appStore.unreadNotificationCount });
  });
}

// ─── POST /api/notifications ────────────────────────────────────────

export interface CreateNotificationPayload {
  type: NotificationType;
  title: string;
  message: string;
  isImportant: boolean;
  projectId?: string;
  projectName?: string;
  deliverableId?: string;
  deliverableName?: string;
  relatedUser?: { name: string; avatar?: string };
  actionUrl?: string;
}

export async function createNotification(
  data: CreateNotificationPayload
): Promise<ApiResult<AppNotification>> {
  return apiCall('POST /api/notifications', '/notifications', () => {
    const notification = appStore.addNotification(data);
    return successResponse(notification, 201);
  }, { method: 'POST', body: data });
}

// ─── PUT /api/notifications/:id/read ────────────────────────────────

export async function markAsRead(
  id: string
): Promise<ApiResult<{ marked: boolean }>> {
  return apiCall(`PUT /api/notifications/${id}/read`, `/notifications/${id}/read`, () => {
    const exists = appStore.notifications.find(n => n.id === id);
    if (!exists) return notFoundResponse('Notification', id);
    appStore.markNotificationRead(id);
    return successResponse({ marked: true });
  }, { method: 'PUT' });
}

// ─── PUT /api/notifications/read-all ────────────────────────────────

export async function markAllAsRead(): Promise<ApiResult<{ marked: boolean }>> {
  return apiCall('PUT /api/notifications/read-all', '/notifications/read-all', () => {
    appStore.markAllNotificationsRead();
    return successResponse({ marked: true });
  }, { method: 'PUT' });
}

// ─── DELETE /api/notifications/:id ──────────────────────────────────

export async function deleteNotification(
  id: string
): Promise<ApiResult<{ deleted: boolean }>> {
  return apiCall(`DELETE /api/notifications/${id}`, `/notifications/${id}`, () => {
    const exists = appStore.notifications.find(n => n.id === id);
    if (!exists) return notFoundResponse('Notification', id);
    appStore.deleteNotification(id);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}

// ─── DELETE /api/notifications ──────────────────────────────────────

export async function clearAllNotifications(): Promise<ApiResult<{ cleared: boolean }>> {
  return apiCall('DELETE /api/notifications', '/notifications', () => {
    appStore.clearAllNotifications();
    return successResponse({ cleared: true });
  }, { method: 'DELETE' });
}