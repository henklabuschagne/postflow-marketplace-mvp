/**
 * Unified Comment Types for PostFlow
 *
 * Phase 0 — Schema Unification
 * Replaces three fragmented comment models:
 *   - StoreComment        (lib/appStore.ts)             — workflow comments with polls/annotations
 *   - TimelineComment     (lib/projectWorkspaceMockData) — timeline-positioned comments
 *   - TimelineComment     (lib/timelineMockData)         — review portal timeline comments
 *
 * Every comment in the system uses this single type.
 *
 * All shared sub-types (CommentAnnotation, AnnotationStroke, CommentPollOption,
 * CommentSeenBy) are DEFINED here and re-exported from appStore.ts for backward
 * compat. No circular dependency — this file imports nothing from appStore.
 */

// ─── Annotation Sub-types (formerly in appStore.ts) ────────────────

export interface AnnotationStroke {
  id: string;
  tool: 'freehand' | 'arrow' | 'rectangle' | 'circle' | 'text';
  points: { x: number; y: number }[];
  color: string;
  width: number;
  text?: string; // for text tool
  fontSize?: number;
}

export interface CommentAnnotation {
  snapshotDataUrl: string;      // composite image: frame background + drawing overlay
  drawingOnlyDataUrl?: string;  // drawing strokes only (transparent bg)
  strokes: AnnotationStroke[];
  frameTimeInSeconds: number;
  canvasWidth: number;
  canvasHeight: number;
}

// ─── Poll / Seen Sub-types (formerly duplicated in appStore.ts) ────

export interface CommentPollOption {
  id: string;
  text: string;
  votes: number;
  votedBy: string[];
}

export interface CommentSeenBy {
  name: string;
  role: string;
  seenAt: string;
}

// ─── Enums ─────────────────────────────────────────────────────────

export type CommentType = 'general' | 'timeline' | 'annotation' | 'system';

export type CommentVisibility = 'public' | 'internal' | 'department';

export type CommentStatus = 'open' | 'in-progress' | 'resolved' | 'ignored';

export type CommentPriority = 'low' | 'medium' | 'high' | 'critical';

// ─── Unified Comment ───────────────────────────────────────────────

export interface UnifiedComment {
  id: string;
  deliverableId?: string;
  versionId?: string;                 // version anchoring (Phase 2+)

  // ── Threading ──
  parentId?: string;

  // ── Author info ──
  authorId?: string;
  author: string;                     // display name
  authorRole?: string;
  authorAvatar?: string;

  // ── Content ──
  content: string;
  commentType: CommentType;

  // ── Timeline positioning ──
  timecode?: string;                  // string format "00:02:15" or seconds-based
  timeInSeconds?: number;
  frameNumber?: number;
  xPosition?: number;                 // spatial annotation (Phase 4 prep)
  yPosition?: number;

  // ── Annotation ──
  annotation?: CommentAnnotation;

  // ── Workflow context ──
  workflowType?: string;

  // ── Visibility (Phase 4 prep — default 'public') ──
  visibility: CommentVisibility;
  department?: string;                // required when visibility = 'department'

  // ── Status ──
  resolved?: boolean;                 // backward-compat computed from status
  status: CommentStatus;
  resolvedBy?: string;
  resolvedAt?: string;

  // ── Engagement ──
  likes: number;
  dislikes: number;
  likedBy?: string[];
  dislikedBy?: string[];
  seenBy?: CommentSeenBy[];
  mentions?: string[];

  // ── Poll ──
  isPoll?: boolean;
  pollOptions?: CommentPollOption[];

  // ── Priority ──
  priority?: CommentPriority;

  // ── Attachments ──
  attachments?: string[];

  // ── Version migration (Phase 4 prep) ──
  migratedFromVersionId?: string;
  migratedToVersionIds?: string[];
  isRelevantToCurrentVersion?: boolean;

  // ── Feedback gate (Phase 4 prep) ──
  feedbackGateStatus?: 'draft' | 'reviewed' | 'published';
  reviewedBy?: string;
  reviewedAt?: string;

  // ── Grouping (Phase 4 prep) ──
  groupId?: string;

  // ── Timestamps ──
  timestamp: string;                  // display timestamp e.g. "2 hours ago"
  createdAt?: string;                 // ISO date
  updatedAt?: string;

  // ── Replies (denormalized for UI) ──
  replies?: UnifiedComment[];
}

// ─── Request types for CRUD ────────────────────────────────────────

export interface AddCommentRequest {
  deliverableId?: string;
  versionId?: string;
  author: string;
  authorRole?: string;
  authorAvatar?: string;
  content: string;
  commentType?: CommentType;
  timecode?: string;
  timeInSeconds?: number;
  workflowType?: string;
  visibility?: CommentVisibility;
  priority?: CommentPriority;
  mentions?: string[];
  isPoll?: boolean;
  pollOptions?: CommentPollOption[];
  annotation?: CommentAnnotation;
  attachments?: string[];
}

export interface AddReplyRequest {
  author: string;
  authorRole?: string;
  authorAvatar?: string;
  content: string;
  mentions?: string[];
}

// ─── Phase 4: Comment System Enhancement Types ─────────────────────

/** Feedback gate status for client comments */
export type FeedbackGateStatus = 'draft' | 'reviewed' | 'published';

/** A group of related comments (grouped by producer for triage) */
export interface CommentGroup {
  id: string;
  deliverableId: string;
  name: string;
  commentIds: string[];
  createdBy: string;
  createdAt: string;
  groupType: 'manual' | 'timecode-proximity' | 'department';
}

/** A single bucket for the comment heatmap */
export interface CommentHeatmapBucket {
  startSeconds: number;
  endSeconds: number;
  count: number;
  density: number;         // 0.0–1.0 normalized
  commentIds: string[];
}

/** Parsed entry from offline notes import */
export interface OfflineNoteParsedEntry {
  lineNumber: number;
  rawText: string;
  timecode?: string;       // extracted timecode string
  timeInSeconds?: number;  // parsed to seconds
  content: string;         // the note text after timecode
  isValid: boolean;        // whether a timecode was found
}

/** Result of comment carry-forward */
export interface CommentCarryForwardResult {
  migratedCount: number;
  skippedCount: number;    // comments without timecodes or outside new version range
  migratedCommentIds: string[];
  skippedCommentIds: string[];
}

/** Duplicate detection result */
export interface DuplicateCommentGroup {
  representativeId: string;
  duplicateIds: string[];
  similarity: number;      // 0.0–1.0
  timecodeRange: { start: number; end: number };
}

/** Bulk convert to tasks request */
export interface BulkConvertToTasksRequest {
  commentIds: string[];
  assigneeId?: string;
  deliverableId: string;
  projectId: string;
}