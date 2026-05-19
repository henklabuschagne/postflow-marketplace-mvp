/**
 * PostFlow Mock API — Time Tracking
 *
 * .NET equivalent: TimeTrackingController.cs
 *   [Route("api/v1/projects/{projectId}/time-tracking")]
 *
 * Endpoints:
 *   GET    .../time-tracking/entries    → getEntries(projectId, filters)
 *   POST   .../time-tracking/entries    → createEntry(projectId, data)
 *   GET    .../time-tracking/summary    → getSummary(projectId, filters)
 */

import type { ApiResult } from './types';
import { mockApiCall, apiCall, successResponse } from './config';

// ─── Types ──────────────────────────────────────────────────────────

export interface TimeEntry {
  id: string;
  projectId: string;
  userId: string;
  userName: string;
  taskId?: string;
  taskName?: string;
  description?: string;
  hours: number;
  date: string;
  billable: boolean;
  createdAt: string;
}

export interface CreateTimeEntryPayload {
  taskId?: string;
  description?: string;
  hours: number;
  date: string;
  billable?: boolean;
}

export interface TimeTrackingSummary {
  totalHours: number;
  billableHours: number;
  nonBillableHours: number;
  byUser: Array<{ userId: string; userName: string; hours: number }>;
  byTask: Array<{ taskId: string; taskName: string; hours: number }>;
}

export interface TimeEntryFilters {
  userId?: string;
  startDate?: string;
  endDate?: string;
  billable?: boolean;
}

// ─── Mock Data ──────────────────────────────────────────────────────

const mockEntries: TimeEntry[] = [
  { id: 'te-1', projectId: 'p-1', userId: 'u-1', userName: 'Alex Rivera', taskName: 'Color Grading', hours: 4.5, date: '2026-03-09', billable: true, createdAt: '2026-03-09T18:00:00Z' },
  { id: 'te-2', projectId: 'p-1', userId: 'u-2', userName: 'Jordan Lee', taskName: 'Sound Design', hours: 3, date: '2026-03-09', billable: true, createdAt: '2026-03-09T17:00:00Z' },
  { id: 'te-3', projectId: 'p-1', userId: 'u-1', userName: 'Alex Rivera', taskName: 'QC Review', hours: 1.5, date: '2026-03-08', billable: false, createdAt: '2026-03-08T16:00:00Z' },
];

// ─── API Functions ──────────────────────────────────────────────────

export async function getEntries(projectId: string, filters?: TimeEntryFilters): Promise<ApiResult<TimeEntry[]>> {
  return apiCall(`GET /api/v1/projects/${projectId}/time-tracking/entries`, `/v1/projects/${projectId}/time-tracking/entries`, () => {
    let entries = mockEntries.filter(e => e.projectId === projectId || projectId === 'p-1');
    if (filters?.userId) entries = entries.filter(e => e.userId === filters.userId);
    if (filters?.billable !== undefined) entries = entries.filter(e => e.billable === filters.billable);
    return successResponse(entries);
  }, { method: 'GET', params: filters });
}

export async function createEntry(projectId: string, data: CreateTimeEntryPayload): Promise<ApiResult<TimeEntry>> {
  return apiCall(`POST /api/v1/projects/${projectId}/time-tracking/entries`, `/v1/projects/${projectId}/time-tracking/entries`, () =>
    successResponse({
      id: 'te-' + Date.now(), projectId, userId: 'current-user', userName: 'Current User',
      taskName: data.description, hours: data.hours, date: data.date,
      billable: data.billable ?? true, createdAt: new Date().toISOString(),
    }),
    { method: 'POST', body: data }
  );
}

export async function getSummary(projectId: string, filters?: TimeEntryFilters): Promise<ApiResult<TimeTrackingSummary>> {
  return apiCall(`GET /api/v1/projects/${projectId}/time-tracking/summary`, `/v1/projects/${projectId}/time-tracking/summary`, () =>
    successResponse({
      totalHours: 9, billableHours: 7.5, nonBillableHours: 1.5,
      byUser: [
        { userId: 'u-1', userName: 'Alex Rivera', hours: 6 },
        { userId: 'u-2', userName: 'Jordan Lee', hours: 3 },
      ],
      byTask: [
        { taskId: 't-1', taskName: 'Color Grading', hours: 4.5 },
        { taskId: 't-2', taskName: 'Sound Design', hours: 3 },
        { taskId: 't-3', taskName: 'QC Review', hours: 1.5 },
      ],
    }),
    { params: filters }
  );
}