/**
 * PostFlow Mock API — Preferences Controller
 *
 * .NET equivalent: PreferencesController.cs
 *   [ApiController]
 *   [Route("api/[controller]")]
 *   public class PreferencesController : ControllerBase
 *
 * Endpoints:
 *   GET /api/preferences              → getPreferences()
 *   PUT /api/preferences              → updatePreferences(data)
 *   PUT /api/preferences/email        → updateEmailPrefs(key, value)
 *   PUT /api/preferences/in-app       → updateInAppPrefs(key, value)
 */

import { appStore, type UserPreferences } from '../appStore';
import type { ApiResult } from './types';
import {
  mockApiCall,
  apiCall,
  successResponse,
} from './config';

// ─── GET /api/preferences ───────────────────────────────────────────

export async function getPreferences(): Promise<ApiResult<UserPreferences>> {
  return apiCall('GET /api/preferences', '/preferences', () => {
    return successResponse(appStore.preferences);
  });
}

// ─── PUT /api/preferences ───────────────────────────────────────────

export async function updatePreferences(
  updates: Partial<UserPreferences>
): Promise<ApiResult<UserPreferences>> {
  return apiCall('PUT /api/preferences', '/preferences', () => {
    appStore.updatePreferences(updates);
    return successResponse(appStore.preferences);
  }, { method: 'PUT', body: updates });
}

// ─── PUT /api/preferences/email ─────────────────────────────────────

export async function updateEmailNotificationPref(
  key: keyof UserPreferences['emailNotifications'],
  value: boolean
): Promise<ApiResult<UserPreferences>> {
  return apiCall(`PUT /api/preferences/email/${key}`, `/preferences/email/${key}`, () => {
    appStore.updateEmailNotificationPref(key, value);
    return successResponse(appStore.preferences);
  }, { method: 'PUT', body: { value } });
}

// ─── PUT /api/preferences/in-app ────────────────────────────────────

export async function updateInAppNotificationPref(
  key: keyof UserPreferences['inAppNotifications'],
  value: boolean
): Promise<ApiResult<UserPreferences>> {
  return apiCall(`PUT /api/preferences/in-app/${key}`, `/preferences/in-app/${key}`, () => {
    appStore.updateInAppNotificationPref(key, value);
    return successResponse(appStore.preferences);
  }, { method: 'PUT', body: { value } });
}