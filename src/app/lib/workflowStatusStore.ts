// Workflow Status Store - mutable state for workflow status transitions
// This provides a simple observable store so components can update and react to workflow status changes.
// Data is persisted to localStorage so workflow statuses survive page reloads.

import { WorkflowStatus, mockWorkflowStatuses } from './projectWorkspaceMockData';
import { appStore } from './appStore';

// Known pre-seeded deliverable IDs that should get varied mock data
const KNOWN_MOCK_DELIVERABLE_IDS = new Set([
  'del-1', 'del-2', 'del-3', 'del-4', 'del-5', 'del-6',
  'del-7', 'del-8', 'del-9', 'del-10', 'del-11', 'del-12',
]);

type StatusType = WorkflowStatus['status'];

/**
 * String-widened alias of StatusType for public API functions.
 * Components often pass dynamic strings (e.g. from store data) that are
 * semantically valid statuses but typed as `string` at the call site.
 * Internal Record lookups already handle unknown keys via fallback defaults.
 */
type StatusInput = string;

// Legacy valid status transitions (backward compat — used only when no template found)
const LEGACY_VALID_TRANSITIONS: Record<StatusType, StatusType[]> = {
  'not-started': ['in-progress'],
  'in-progress': ['review', 'blocked'],
  'review': ['approved', 'in-progress', 'blocked'],
  'approved': ['in-progress'], // Allow re-opening
  'blocked': ['in-progress'],
};

/**
 * Get valid next statuses for a given current status.
 * Phase 3: Consults the workflow template if a workflowType is provided;
 * falls back to the legacy 5-state machine otherwise (backward compat).
 * Phase 3+: When deliverableId is provided, checks the deliverable's assigned
 * template first (per-deliverable custom state machines).
 */
export function getValidTransitions(currentStatus: StatusInput, workflowType?: string, deliverableId?: string): StatusType[] {
  if (workflowType || deliverableId) {
    try {
      const validStates = appStore.getValidTransitionsForDeliverable(deliverableId, workflowType, currentStatus);
      if (validStates.length > 0) {
        return validStates.map(s => s.name) as StatusType[];
      }
    } catch {
      // appStore not ready yet — fall through to legacy
    }
  }
  return LEGACY_VALID_TRANSITIONS[currentStatus] || [];
}

/**
 * Get display label for a status.
 * Phase 3: Consults the workflow template if a workflowType is provided.
 * Phase 3+: Respects per-deliverable template assignment.
 */
export function getStatusLabel(status: StatusInput, workflowType?: string, deliverableId?: string): string {
  if (workflowType || deliverableId) {
    try {
      const stateDef = appStore.getStateDefinitionForDeliverable(deliverableId, workflowType, status);
      if (stateDef) return stateDef.label;
    } catch { /* fall through */ }
  }
  const labels: Record<StatusType, string> = {
    'not-started': 'Not Started',
    'in-progress': 'In Progress',
    'review': 'In Review',
    'approved': 'Approved',
    'blocked': 'Blocked',
  };
  return labels[status] || status;
}

/**
 * Get Tailwind color classes for a status.
 * Phase 3: Consults the workflow template if a workflowType is provided.
 * Phase 3+: Respects per-deliverable template assignment.
 */
export function getStatusColor(status: StatusInput, workflowType?: string, deliverableId?: string): string {
  if (workflowType || deliverableId) {
    try {
      const stateDef = appStore.getStateDefinitionForDeliverable(deliverableId, workflowType, status);
      if (stateDef) {
        // Map the template's hex color → semantic Tailwind classes
        return statusColorFromHex(stateDef.color);
      }
    } catch { /* fall through */ }
  }
  const colors: Record<StatusType, string> = {
    'not-started': 'bg-gray-500/10 text-gray-600 border-gray-200',
    'in-progress': 'bg-blue-500/10 text-blue-600 border-blue-200',
    'review': 'bg-amber-500/10 text-amber-600 border-amber-200',
    'approved': 'bg-green-500/10 text-green-600 border-green-200',
    'blocked': 'bg-red-500/10 text-red-600 border-red-200',
  };
  return colors[status] || '';
}

/**
 * Get dot color class for a status.
 * Phase 3: Consults the workflow template if a workflowType is provided.
 * Phase 3+: Respects per-deliverable template assignment.
 */
export function getStatusDotColor(status: StatusInput, workflowType?: string, deliverableId?: string): string {
  if (workflowType || deliverableId) {
    try {
      const stateDef = appStore.getStateDefinitionForDeliverable(deliverableId, workflowType, status);
      if (stateDef) return dotColorFromHex(stateDef.color);
    } catch { /* fall through */ }
  }
  const colors: Record<StatusType, string> = {
    'not-started': 'bg-gray-400',
    'in-progress': 'bg-blue-500',
    'review': 'bg-amber-500',
    'approved': 'bg-green-500',
    'blocked': 'bg-red-500',
  };
  return colors[status] || 'bg-gray-400';
}

/**
 * Get the semantic category ('initial' | 'active' | 'review' | 'terminal' | 'blocked')
 * for a given status, using template lookup with legacy fallback.
 *
 * Phase 3+: Respects per-deliverable template assignment.
 */
export function getStateCategory(status: StatusInput, workflowType?: string, deliverableId?: string): string {
  if (workflowType || deliverableId) {
    try {
      const stateDef = appStore.getStateDefinitionForDeliverable(deliverableId, workflowType, status);
      if (stateDef) return stateDef.category;
    } catch { /* fall through */ }
  }
  // Legacy fallback
  const categories: Record<StatusType, string> = {
    'not-started': 'initial',
    'in-progress': 'active',
    'review': 'review',
    'approved': 'terminal',
    'blocked': 'blocked',
  };
  return categories[status] || 'active';
}

// ─── Persistence ─────────────────────────────────────────────────────
const WF_STORAGE_KEY = 'postflow-store-workflowStatuses';

function persistStatuses(): void {
  try {
    localStorage.setItem(WF_STORAGE_KEY, JSON.stringify(deliverableWorkflowStatuses));
  } catch { /* quota exceeded or private browsing */ }
}

function hydrateStatuses(): Record<string, WorkflowStatus[]> {
  try {
    const raw = localStorage.getItem(WF_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* corrupted data */ }
  return {};
}

// Per-deliverable workflow status maps
// Key: deliverableId, Value: array of workflow statuses
const deliverableWorkflowStatuses: Record<string, WorkflowStatus[]> = hydrateStatuses();

/**
 * Get workflow statuses for a specific deliverable.
 * Seeds unique-but-varied statuses per deliverable so the demo looks different for each.
 * NEW deliverables (not in the known mock set) start all workflows at "not-started".
 */
export function getWorkflowStatusesForDeliverable(deliverableId: string): WorkflowStatus[] {
  if (deliverableWorkflowStatuses[deliverableId]) {
    return deliverableWorkflowStatuses[deliverableId];
  }

  // Brand new deliverables (user-created) start clean — all workflows not-started
  if (!KNOWN_MOCK_DELIVERABLE_IDS.has(deliverableId)) {
    const clean: WorkflowStatus[] = mockWorkflowStatuses.map((wf) => ({
      ...wf,
      id: `${deliverableId}-${wf.id}`,
      status: 'not-started' as StatusType,
      progress: 0,
      notes: '',
      lastUpdated: new Date().toISOString(),
    }));
    deliverableWorkflowStatuses[deliverableId] = clean;
    persistStatuses();
    return clean;
  }

  // Seed different statuses per deliverable based on a hash of the ID
  const hash = simpleHash(deliverableId);
  const statusOptions: StatusType[] = ['not-started', 'in-progress', 'review', 'approved', 'blocked'];

  const seeded: WorkflowStatus[] = mockWorkflowStatuses.map((wf, idx) => {
    // Use hash + index to deterministically pick a status
    const statusIndex = (hash + idx * 7) % statusOptions.length;
    let status = statusOptions[statusIndex];
    let progress = 0;

    // Template-aware progress calculation (Phase 3+)
    const wfType = resolveWorkflowType(wf.name);
    try {
      const templateProgress = appStore.getProgressForState(deliverableId, wfType, status);
      if (templateProgress === -1) {
        // Blocked sentinel — use a reasonable fallback
        progress = 20 + ((hash + idx * 5) % 40);
      } else {
        progress = templateProgress;
      }
    } catch {
      // appStore not ready — use legacy progress calculation
      switch (status) {
        case 'not-started': progress = 0; break;
        case 'in-progress': progress = 30 + ((hash + idx * 3) % 50); break;
        case 'review': progress = 80 + ((hash + idx) % 15); break;
        case 'approved': progress = 100; break;
        case 'blocked': progress = 20 + ((hash + idx * 5) % 40); break;
      }
    }

    return {
      ...wf,
      id: `${deliverableId}-${wf.id}`,
      status,
      progress,
      lastUpdated: new Date(Date.now() - (hash + idx) * 3600000).toISOString(),
    };
  });

  deliverableWorkflowStatuses[deliverableId] = seeded;
  persistStatuses();
  return seeded;
}

// ─── Transition callback (cross-domain bridge hook) ───────────────────
// Allows external modules to register a callback that fires after every
// successful workflow status transition.  The workflowBridge registers here
// so schedule/activity/notifications stay in sync without circular imports.

type TransitionCallback = (
  deliverableId: string,
  workflow: WorkflowStatus,
  previousStatus: StatusType,
  newStatus: StatusType
) => void;

let _onTransitionCallback: TransitionCallback | null = null;

/**
 * Register a callback that fires after every successful workflow status transition.
 * Only one callback is supported (last-write-wins).
 */
export function registerTransitionCallback(cb: TransitionCallback): void {
  _onTransitionCallback = cb;
}

/**
 * Update workflow status for a specific deliverable.
 * Returns true if the transition is valid, false otherwise.
 * Phase 3+: Uses the deliverable's assigned template for transition
 * validation and template-aware progress calculation.
 */
export function updateWorkflowStatus(
  deliverableId: string,
  workflowId: string,
  newStatus: StatusInput
): boolean {
  const statuses = getWorkflowStatusesForDeliverable(deliverableId);
  const workflow = statuses.find(w => w.id === workflowId);
  if (!workflow) return false;

  // Resolve workflowType from display name for template lookup
  const wfType = resolveWorkflowType(workflow.name);
  const validNext = getValidTransitions(workflow.status, wfType, deliverableId);
  if (!validNext.includes(newStatus)) return false;

  const previousStatus = workflow.status;

  workflow.status = newStatus;
  workflow.lastUpdated = new Date().toISOString();

  // Template-aware progress calculation
  const templateProgress = appStore.getProgressForState(deliverableId, wfType, newStatus);
  if (templateProgress === -1) {
    // Blocked: keep current progress (sentinel from getProgressForState)
  } else {
    // For non-blocked states, use the template-calculated progress
    // but never go backward (max with current to handle partial manual progress)
    workflow.progress = Math.max(workflow.progress, templateProgress);
    // Terminal states always snap to 100%
    if (templateProgress === 100) workflow.progress = 100;
    // Initial states always snap to 0%
    if (templateProgress === 0) workflow.progress = 0;
  }

  persistStatuses();

  // Fire cross-domain callback (schedule sync, activity log, notifications)
  if (_onTransitionCallback) {
    try {
      _onTransitionCallback(deliverableId, workflow, previousStatus, newStatus);
    } catch {
      // Never let callback errors break the workflow transition
    }
  }

  return true;
}

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

// ─── Phase 3: Color mapping helpers ─────────────────────────────────

/** Map a hex color to Tailwind bg/text badge classes */
function statusColorFromHex(hex: string): string {
  const map: Record<string, string> = {
    '#6b7280': 'bg-gray-500/10 text-gray-600 border-gray-200',
    '#3b82f6': 'bg-blue-500/10 text-blue-600 border-blue-200',
    '#f59e0b': 'bg-amber-500/10 text-amber-600 border-amber-200',
    '#10b981': 'bg-green-500/10 text-green-600 border-green-200',
    '#ef4444': 'bg-red-500/10 text-red-600 border-red-200',
    '#8b5cf6': 'bg-violet-500/10 text-violet-600 border-violet-200',
    '#06b6d4': 'bg-cyan-500/10 text-cyan-600 border-cyan-200',
    '#ec4899': 'bg-pink-500/10 text-pink-600 border-pink-200',
    '#84cc16': 'bg-lime-500/10 text-lime-600 border-lime-200',
    '#f97316': 'bg-orange-500/10 text-orange-600 border-orange-200',
  };
  return map[hex] || 'bg-gray-500/10 text-gray-600 border-gray-200';
}

/** Map a hex color to Tailwind dot bg class */
function dotColorFromHex(hex: string): string {
  const map: Record<string, string> = {
    '#6b7280': 'bg-gray-400',
    '#3b82f6': 'bg-blue-500',
    '#f59e0b': 'bg-amber-500',
    '#10b981': 'bg-green-500',
    '#ef4444': 'bg-red-500',
    '#8b5cf6': 'bg-violet-500',
    '#06b6d4': 'bg-cyan-500',
    '#ec4899': 'bg-pink-500',
    '#84cc16': 'bg-lime-500',
    '#f97316': 'bg-orange-500',
  };
  return map[hex] || 'bg-gray-400';
}

// ─── Helper function to resolve workflow type from display name ───────────────────

/** Resolve a workflow display name (e.g. "Color Grading") to its template workflowType key */
function resolveWorkflowType(displayName: string): string | undefined {
  const nameToType: Record<string, string> = {
    'Editing': 'editing',
    'Color Grading': 'color',
    'VFX': 'vfx',
    'Sound Design': 'sound-design',
    'ADR': 'adr',
    'Music Scoring': 'music',
    'Subtitles': 'subtitles',
    'QC': 'qc',
    'Delivery': 'delivery',
    'Foley': 'foley',
  };
  return nameToType[displayName] || displayName.toLowerCase().replace(/\s+/g, '-');
}