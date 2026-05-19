/**
 * Unified Approval Converters
 * ============================
 * Single source of truth for converting between StoreApproval (the store's
 * canonical type) and Approval (the dialog / API DTO type from types/approval.types.ts).
 *
 * Previously this conversion was copy-pasted in:
 *   - UnifiedDashboard.tsx (storeApprovalToTypesApproval)
 *   - ChatWindow.tsx (inline, 3 separate copies)
 *   - messagingActions.ts (inline)
 *
 * All consumers should import { toDialogApproval } from here instead.
 */

import type { StoreApproval, ApprovalStatus as StoreApprovalStatus } from '../appStore';
import type { Approval, Approver } from '../../types/approval.types';

// ─── Name → userId mapping ─────────────────────────────────────────
// Canonical user IDs from mockData.ts. Used to backfill userId on
// legacy reviewer entries that only have a name string.

const NAME_TO_USER_ID: Record<string, string> = {
  'Sarah Chen': 'user-1',
  'Michael Rodriguez': 'user-admin',
  'Emma Wilson': 'user-3',
  'David Brown': 'user-4',
  'Alex Kim': 'user-5',
  'Jordan Lee': 'user-6',
  'Taylor Reed': 'user-7',
  'Priya Patel': 'user-8',
  'Marcus Johnson': 'user-9',
  'Sophie Anderson': 'user-10',
  'Isabella Martinez': 'user-11',
  'Ethan Garcia': 'user-12',
  'Olivia Thomas': 'user-13',
  'Chris Taylor': 'user-14',
  'Ava Moore': 'user-15',
  'Rachel Torres': 'user-superadmin',
  // Schedule mock data uses 'user-2' for Michael Rodriguez — alias for compat
  'David Wilson': 'user-14',
};

/**
 * Resolve a reviewer's userId. Prefers the explicit `userId` field;
 * falls back to the name→ID map for legacy data.
 */
export function resolveReviewerUserId(reviewer: { userId?: string; name: string }): string {
  if (reviewer.userId) return reviewer.userId;
  return NAME_TO_USER_ID[reviewer.name] || `reviewer-${reviewer.name.toLowerCase().replace(/\s/g, '-')}`;
}

// ─── Status normalization ───────────────────────────────────────────
// StoreApproval uses 'changes-requested' (hyphen) in some seed data.
// Approval type uses 'changes_requested' (underscore).
// This normalizer ensures consistent underscore format.

type NormalizedStatus = 'pending' | 'approved' | 'rejected' | 'changes_requested';

export function normalizeStatus(status: string): NormalizedStatus {
  if (status === 'changes-requested') return 'changes_requested';
  return status as NormalizedStatus;
}

// ─── StoreApproval → Dialog Approval ────────────────────────────────

/**
 * Convert a StoreApproval (the store's canonical shape) to an Approval
 * (the types/approval.types.ts shape used by ApprovalDetailsDialog).
 *
 * This is the ONE place where this conversion should happen.
 */
export function toDialogApproval(sa: StoreApproval): Approval {
  const submittedDateStr = sa.submittedDate instanceof Date
    ? sa.submittedDate.toISOString()
    : String(sa.submittedDate);

  const approvers: Approver[] = sa.reviewers.map(r => ({
    userId: resolveReviewerUserId(r),
    userName: r.name,
    userEmail: '',
    status: normalizeStatus(r.status),
    respondedAt: r.respondedAt,
    required: true,
  }));

  return {
    id: sa.id,
    projectId: sa.projectId,
    workflowId: sa.workflow,
    title: `${sa.deliverableName} — ${sa.workflow}`,
    description: sa.notes || `${sa.version} (v${sa.versionNumber})`,
    type: 'internal',
    status: normalizeStatus(sa.status),
    requestedBy: sa.submittedBy,
    requestedAt: submittedDateStr,
    dueDate: undefined,
    approvers,
    requiredApprovals: sa.reviewers.length,
    currentApprovals: sa.reviewers.filter(r => r.status === 'approved').length,
    fileVersion: `${sa.version} (v${sa.versionNumber})`,
    notes: sa.notes,
    createdAt: submittedDateStr,
    updatedAt: submittedDateStr,
  };
}

// ─── Schedule Approval → StoreApproval ──────────────────────────────

/**
 * Convert a schedule-scoped Approval (types/approval.types.ts) into a
 * StoreApproval so it can live in the unified `_approvals[]` array.
 * Marks the source as `{ type: 'schedule' }` so the `scheduleApprovals`
 * getter can filter it back out.
 */
export function fromScheduleApproval(sa: Approval): StoreApproval {
  const denormalize = (s: string): StoreApprovalStatus =>
    s === 'changes_requested' ? 'changes-requested' : s as StoreApprovalStatus;

  return {
    id: sa.id,
    projectId: sa.projectId,
    projectName: '',                       // schedule data doesn't carry project name
    deliverableId: '',
    deliverableName: sa.title,
    version: sa.fileVersion || sa.title,
    versionNumber: 1,
    workflow: sa.workflowId || 'General',
    workflowColor: '#6B7280',
    submittedBy: sa.requestedBy,
    submittedAvatar: sa.requestedBy
      .split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2),
    submittedDate: new Date(sa.requestedAt),
    status: denormalize(sa.status),
    priority: 'medium',
    reviewers: sa.approvers.map(a => ({
      userId: a.userId,
      name: a.userName,
      status: denormalize(a.status),
      respondedAt: a.respondedAt,
    })),
    notes: sa.notes || sa.description,
    source: { type: 'schedule' as const },
  };
}

// ─── Lookup helpers ─────────────────────────────────────────────────

/**
 * Find a StoreApproval by ID. Direct lookup, no fallback chains.
 * This replaces the 3-tier search in ChatWindow and messagingActions.
 */
export function findApprovalById(
  approvals: StoreApproval[],
  approvalId: string | undefined,
): StoreApproval | null {
  if (!approvalId) return null;
  return approvals.find(a => a.id === approvalId) || null;
}

/**
 * Find a StoreApproval linked to a chat message.
 * Uses the message's linkedApprovalId (primary) or searches
 * by source.messageId (secondary, for legacy data).
 *
 * TWO lookups max. No fuzzy matching.
 */
export function findApprovalForMessage(
  approvals: StoreApproval[],
  linkedApprovalId?: string,
  messageId?: string,
): StoreApproval | null {
  // 1. Direct ID
  if (linkedApprovalId) {
    const found = approvals.find(a => a.id === linkedApprovalId);
    if (found) return found;
  }
  // 2. Reverse lookup: approval whose source.messageId matches this message
  if (messageId) {
    const found = approvals.find(a => a.source?.messageId === messageId);
    if (found) return found;
  }
  return null;
}
