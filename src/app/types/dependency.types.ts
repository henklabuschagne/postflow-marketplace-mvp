/**
 * Version Dependency Graph Types — Phase 2
 *
 * Models cross-workflow version dependencies so the system detects when
 * downstream work is invalidated by upstream changes.
 *
 * Architecture: These types are consumed by appStore (slice), API module,
 * useAppStore hook, and the dependency graph UI components.
 */

// ─── Core Types ────────────────────────────────────────────────────

/** The kind of dependency between two versions */
export type DependencyType = 'source' | 'video' | 'audio' | 'vfx' | 'subtitle' | 'reference';

/** A single dependency edge between two versions */
export interface VersionDependency {
  id: string;
  /** The dependent (downstream) version — e.g. Color_v4 */
  versionId: string;
  /** The upstream version this depends on — e.g. Editorial_v18 */
  dependsOnVersionId: string;
  dependencyType: DependencyType;
  createdBy: string;
  createdAt: string;
  /** false if manually dismissed by user */
  isActive: boolean;
}

// ─── Graph Types ───────────────────────────────────────────────────

/** A node in the rendered dependency DAG */
export interface VersionDependencyNode {
  versionId: string;
  versionName: string;
  workflowType: string;
  /** Display label, e.g. "Editorial v5" */
  label: string;
  status: 'draft' | 'in-review' | 'approved' | 'rejected' | 'archived' | 'outdated';
  isOutdated: boolean;
  /** Deliverable this version belongs to */
  deliverableId: string;
}

/** A directed edge in the dependency DAG: from → to means "to depends on from" */
export interface VersionDependencyEdge {
  from: string;  // upstream versionId
  to: string;    // downstream versionId
  type: DependencyType;
  isActive: boolean;
}

/** The full dependency graph for a deliverable or project */
export interface VersionDependencyGraph {
  nodes: VersionDependencyNode[];
  edges: VersionDependencyEdge[];
}

// ─── Invalidation ──────────────────────────────────────────────────

/** Result of a cascading invalidation operation */
export interface InvalidationResult {
  /** Version IDs that were marked outdated */
  outdatedVersionIds: string[];
  /** Workflow types that were affected */
  affectedWorkflows: string[];
  /** Topological sort: rebuild these versions in this order */
  suggestedRebuildOrder: string[];
}

/** Preview of what would be invalidated if a new version is uploaded */
export interface ImpactPreview {
  /** The version that would trigger the cascade */
  triggerVersionId: string;
  /** Previous version being superseded */
  supersededVersionId: string;
  /** Versions that would become outdated */
  affectedVersions: Array<{
    versionId: string;
    versionName: string;
    workflowType: string;
    currentStatus: string;
  }>;
  /** Affected workflow names for display */
  affectedWorkflows: string[];
  /** Number of downstream versions affected */
  totalAffected: number;
}

// ─── Request Types ─────────────────────────────────────────────────

export interface CreateDependencyRequest {
  versionId: string;
  dependsOnVersionId: string;
  dependencyType: DependencyType;
}
