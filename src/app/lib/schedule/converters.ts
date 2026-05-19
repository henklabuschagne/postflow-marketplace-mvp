/**
 * Unified Schedule Task Converters
 * =================================
 * Single source of truth for converting between the store's ScheduleTask
 * (hyphenated statuses, string workflowType) and the types/schedule.types
 * ScheduleTask (underscored statuses, WorkflowType union).
 *
 * Previously this conversion was copy-pasted (with `as any` casts) in:
 *   - ChatWindow.tsx (storeTaskToTypesTask)
 *   - UnifiedDashboard.tsx (storeTaskToTypesTask)
 *   - WorkflowComments.tsx (inline)
 *   - ScheduleManager.tsx (storeTaskToRichTask)
 *
 * All consumers should import { storeTaskToTypesTask } from here instead.
 */

import type {
  ScheduleTask as StoreScheduleTask,
  ScheduleTaskStatus as StoreStatus,
} from '../appStore';
import type {
  ScheduleTask as TypesScheduleTask,
  TaskStatus as TypesTaskStatus,
  TaskPriority as TypesTaskPriority,
} from '../../types/schedule.types';
import type { WorkflowType } from '../../types/workflow.types';

// ─── RichScheduleTask ──────────────────────────────────────────────

/**
 * Extended ScheduleTask carrying source-tracking & entity metadata
 * that the store adapter attaches but the base TypesScheduleTask type
 * doesn't declare.  Import this instead of casting `(task as any)._sourceType`.
 */
export type RichScheduleTask = TypesScheduleTask & {
  entityType?: string;
  _sourceType?: string;
  _sourceMetadata?: Record<string, string>;
  _deliverableId?: string;
};

// ─── Status mapping ────────────────────────────────────────────────

/** Map store's hyphenated ScheduleTaskStatus → types' underscored TaskStatus */
const STORE_TO_TYPES_STATUS: Record<string, TypesTaskStatus> = {
  'not-started': 'not_started',
  'in-progress': 'in_progress',
  'overdue': 'not_started',   // no 'overdue' in types — closest fallback
  'blocked': 'blocked',
  'review': 'review',
  'completed': 'completed',
  'cancelled': 'cancelled',
};

export function toTypesTaskStatus(storeStatus: string): TypesTaskStatus {
  return STORE_TO_TYPES_STATUS[storeStatus] ?? 'not_started';
}

/** Map types' underscored TaskStatus → store's hyphenated ScheduleTaskStatus */
const TYPES_TO_STORE_STATUS: Record<string, StoreStatus> = {
  'not_started': 'not-started',
  'in_progress': 'in-progress',
  'blocked': 'blocked',
  'review': 'review',
  'completed': 'completed',
  'cancelled': 'cancelled',
};

export function toStoreTaskStatus(typesStatus: string): StoreStatus {
  return (TYPES_TO_STORE_STATUS[typesStatus] ?? 'not-started') as StoreStatus;
}

// ─── Full object conversion ────────────────────────────────────────

/**
 * Convert a store ScheduleTask → types/schedule.types ScheduleTask.
 * Used by TaskDetailsDialog, Gantt views, Chat action cards, etc.
 */
export function storeTaskToTypesTask(t: StoreScheduleTask): TypesScheduleTask {
  return {
    id: t.id,
    projectId: t.projectId,
    name: t.title,
    description: t.description,
    status: toTypesTaskStatus(t.status),
    priority: t.priority as TypesTaskPriority,
    workflowType: t.workflowType as WorkflowType | undefined,
    workflowColor: t.workflowColor,
    startDate: t.startDate,
    endDate: t.endDate,
    duration: Math.max(
      1,
      Math.ceil(
        (new Date(t.endDate).getTime() - new Date(t.startDate).getTime()) / 86400000,
      ),
    ),
    progress: t.progress,
    assignedTo: t.assignedTo,
    dependencies: t.dependencies || [],
    requiresApproval: false,
    createdBy: t.createdBy || '',
    createdAt: t.createdAt || new Date().toISOString(),
    updatedAt: t.updatedAt || new Date().toISOString(),
    completedAt: t.completedAt,
    notes: t.notes,
  };
}