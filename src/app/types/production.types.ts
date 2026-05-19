/**
 * Production Hierarchy Types for PostFlow
 * Phase 1: Episodes, Sequences, and Shots
 *
 * Relationship:
 *   Project
 *     -> Episode? (TV only)
 *       -> Sequence?
 *         -> Shot
 *           -> Version (UnifiedVersion with entityType='shot')
 *           -> Task (ScheduleTask with entityType='shot')
 *     -> Deliverable (output container, always present)
 *       -> Version
 *       -> Task
 *
 * Episodes and Sequences are optional layers. Projects with type 'movie'
 * may skip episodes entirely. Projects with type 'tv' use all three layers.
 */

// ─── Enums ────────────────────────────────────────────────────────────

export type EpisodeStatus = 'not-started' | 'in-progress' | 'in-review' | 'approved' | 'locked' | 'delivered';

export type ShotStatus = 'not-started' | 'in-progress' | 'in-review' | 'approved' | 'final';

export type ShotDepartment =
  | 'editorial'
  | 'vfx'
  | 'color'
  | 'sound'
  | 'music'
  | 'graphics'
  | 'subtitles'
  | 'qc'
  | 'other';

export type ShotPriority = 'low' | 'medium' | 'high' | 'critical';

// ─── Episode ──────────────────────────────────────────────────────────

export interface Episode {
  id: string;
  projectId: string;
  name: string;
  episodeNumber: number;
  status: EpisodeStatus;
  orderIndex: number;
  description?: string;

  // Metadata
  createdBy: string;
  createdAt: string;
  updatedAt: string;

  // Stats (denormalized for UI)
  totalSequences: number;
  totalShots: number;
  approvedShots: number;
}

// ─── Sequence ─────────────────────────────────────────────────────────

export interface Sequence {
  id: string;
  episodeId: string;
  projectId: string;
  name: string;
  description?: string;
  orderIndex: number;

  // Metadata
  createdBy: string;
  createdAt: string;
  updatedAt: string;

  // Stats (denormalized for UI)
  totalShots: number;
  approvedShots: number;
}

// ─── Shot ─────────────────────────────────────────────────────────────

export interface Shot {
  id: string;
  sequenceId: string;
  episodeId?: string;
  projectId: string;
  deliverableId?: string;

  /** Structured code e.g. "EP03_SC05_SH012" */
  shotCode: string;
  frameStart: number;
  frameEnd: number;
  /** Computed from frameEnd - frameStart at the project's frame rate */
  durationFrames?: number;

  status: ShotStatus;
  priority: ShotPriority;
  assignedTo: string[];
  department: ShotDepartment;
  description?: string;

  // Metadata
  createdBy: string;
  createdAt: string;
  updatedAt: string;

  // Stats (denormalized)
  totalVersions: number;
  latestVersionId?: string;
  totalComments: number;
}

// ─── Shot Progress ────────────────────────────────────────────────────

export interface ShotProgress {
  total: number;
  notStarted: number;
  inProgress: number;
  inReview: number;
  approved: number;
  final: number;
  /** Percentage of shots that are approved or final */
  completionPercent: number;
}

// ─── CRUD Request Types ───────────────────────────────────────────────

export interface CreateEpisodeRequest {
  projectId: string;
  name: string;
  episodeNumber: number;
  description?: string;
}

export interface UpdateEpisodeRequest {
  name?: string;
  episodeNumber?: number;
  status?: EpisodeStatus;
  description?: string;
  orderIndex?: number;
}

export interface CreateSequenceRequest {
  episodeId: string;
  projectId: string;
  name: string;
  description?: string;
}

export interface UpdateSequenceRequest {
  name?: string;
  description?: string;
  orderIndex?: number;
}

export interface CreateShotRequest {
  sequenceId: string;
  episodeId?: string;
  projectId: string;
  deliverableId?: string;
  shotCode: string;
  frameStart: number;
  frameEnd: number;
  priority?: ShotPriority;
  department: ShotDepartment;
  assignedTo?: string[];
  description?: string;
}

export interface UpdateShotRequest {
  shotCode?: string;
  frameStart?: number;
  frameEnd?: number;
  status?: ShotStatus;
  priority?: ShotPriority;
  assignedTo?: string[];
  department?: ShotDepartment;
  description?: string;
  deliverableId?: string;
}

export interface BulkCreateShotsRequest {
  sequenceId: string;
  episodeId?: string;
  projectId: string;
  shots: Array<{
    shotCode: string;
    frameStart: number;
    frameEnd: number;
    department: ShotDepartment;
    priority?: ShotPriority;
    assignedTo?: string[];
    description?: string;
  }>;
}

export interface BulkUpdateShotStatusRequest {
  shotIds: string[];
  status: ShotStatus;
}

// ─── CSV Import Types ─────────────────────────────────────────────────

export interface ShotCSVRow {
  shotCode: string;
  frameStart: string;
  frameEnd: string;
  department: string;
  priority?: string;
  description?: string;
  assignedTo?: string;
}

export interface ShotImportResult {
  created: number;
  skipped: number;
  errors: Array<{ row: number; shotCode: string; error: string }>;
}
