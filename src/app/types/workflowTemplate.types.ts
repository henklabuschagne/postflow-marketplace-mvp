/**
 * Workflow Template Types — Phase 3
 *
 * Configurable workflow state machines: per-workflow-type states, transitions,
 * and rules.  Replaces the hardcoded 5-state machine with rich, domain-specific
 * pipelines (Editing has 7 states, VFX has 6, etc.)  while maintaining full
 * backward compatibility via the "Generic" template.
 *
 * Architecture: consumed by appStore (slice), workflowStatusStore (transition
 * lookup), API module, useAppStore hook, and admin UI.
 */

// ─── State Category ────────────────────────────────────────────────

/** Categorises a state for rendering and gating logic */
export type WorkflowStateCategory =
  | 'initial'   // Starting state (e.g., "not-started")
  | 'active'    // Work-in-progress states
  | 'review'    // Under review / awaiting approval
  | 'terminal'  // Successfully completed
  | 'blocked';  // Halted / needs resolution

// ─── State Definition ──────────────────────────────────────────────

/** A single state within a workflow template's state machine */
export interface WorkflowStateDefinition {
  id: string;
  /** Machine-readable name — used as the status value (e.g. "rough-cut") */
  name: string;
  /** Human-readable display label (e.g. "Rough Cut") */
  label: string;
  /** Tailwind-compatible color string for badges/dots */
  color: string;
  /** Semantic category for gating/rendering */
  category: WorkflowStateCategory;
  /** Exactly one state per template must be initial */
  isInitialState: boolean;
  /** One or more states may be terminal */
  isTerminalState: boolean;
}

// ─── Transition Rule ───────────────────────────────────────────────

/** A directed edge in the state machine: fromStateId → toStateId */
export interface WorkflowTransitionRule {
  id: string;
  fromStateId: string;
  toStateId: string;
  /** Roles allowed to trigger this transition (empty = any role) */
  requiredRole?: string[];
  /** If true, an approval must be granted before the transition fires */
  requiresApproval?: boolean;
  /** If true, auto-create a schedule task when this transition occurs */
  autoCreateTask?: boolean;
}

// ─── Template ──────────────────────────────────────────────────────

/** A complete configurable workflow state machine */
export interface WorkflowTemplate {
  id: string;
  /** The workflow type this template governs (e.g. "editing", "vfx") */
  workflowType: string;
  /** Display name */
  name: string;
  description?: string;
  /** True for the 5 built-in templates (cannot be deleted) */
  isDefault: boolean;
  /** True for user-created templates */
  isCustom: boolean;
  /** Ordered state definitions */
  states: WorkflowStateDefinition[];
  /** Directed transition rules */
  transitions: WorkflowTransitionRule[];
  createdBy: string;
  createdAt: string;
}

// ─── Request / Payload Types ───────────────────────────────────────

export interface CreateWorkflowTemplateRequest {
  workflowType: string;
  name: string;
  description?: string;
  states: Omit<WorkflowStateDefinition, 'id'>[];
  transitions: Omit<WorkflowTransitionRule, 'id'>[];
}

export interface UpdateWorkflowTemplateRequest {
  name?: string;
  description?: string;
  states?: WorkflowStateDefinition[];
  transitions?: WorkflowTransitionRule[];
}
