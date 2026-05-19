/**
 * PostFlow Mock API — Approvals Controller
 *
 * .NET equivalent: ApprovalsController.cs
 *   [ApiController]
 *   [Route("api/[controller]")]
 *   public class ApprovalsController : ControllerBase
 *
 * Endpoints:
 *   GET    /api/approvals                       → getApprovals()
 *   GET    /api/approvals/:id                   → getApproval(id)
 *   GET    /api/approvals/pending/count          → getPendingCount()
 *   GET    /api/projects/:projectId/approvals   → getApprovalsByProject(projectId)
 *   GET    /api/deliverables/:delId/approvals   → getApprovalsByDeliverable(delId)
 *   POST   /api/approvals                       → createApproval(data)
 *   PUT    /api/approvals/:id/notes             → updateApprovalNotes(id, notes)
 *   (v31: removed approve/reject/request-changes — use respondToApproval)
 *   POST   /api/approvals/submit-for-review     → submitForReview(data)
 *   DELETE /api/approvals/:id                   → cancelApproval(id)
 *   POST   /api/approvals/:id/delegate          → delegateApproval(id, fromReviewer, toReviewer)
 *   --- Phase 5: Chain Approvals ---
 *   POST   /api/approvals/:id/chain-decision    → submitChainDecision(id, reviewer, decision, comment)
 *   GET    /api/approvals/:id/chain-progress    → getChainProgress(id)
 *   POST   /api/approvals/chain                 → createChainApproval(data)
 *   --- Phase 5: Version Binding ---
 *   POST   /api/approvals/:id/validate-binding  → validateApprovalBinding(id)
 *   POST   /api/versions/:versionId/invalidate-approvals → invalidateApprovalsForVersion(versionId)
 *   --- Phase 5: Locking ---
 *   POST   /api/versions/:versionId/lock        → lockVersion(versionId, lockedBy)
 *   DELETE /api/versions/:versionId/lock        → unlockVersion(versionId)
 *   POST   /api/deliverables/:delId/workflow-locks → lockWorkflow(delId, workflowType, lockedBy, reason)
 *   DELETE /api/deliverables/:delId/workflow-locks/:type → unlockWorkflow(delId, workflowType)
 *   GET    /api/deliverables/:delId/workflow-locks → getWorkflowLocks(delId)
 *   GET    /api/deliverables/:delId/workflow-locks/:type → getWorkflowLockStatus(delId, type)
 */

import {
  appStore,
  type StoreApproval,
  type ApprovalPriority,
  type ApprovalSourceContext,
  type ApprovalLevel,
  type WorkflowLock,
} from '../appStore';
import type { ApiResult } from './types';
import {
  apiCall,
  successResponse,
  notFoundResponse,
  validationErrorResponse,
} from './config';
import {
  adaptApproval, adaptApprovals,
  adaptApprovalToBackend,
  type BackendApprovalRequestDto,
} from './adapters';

// ─── Payload Types ───────────────────────────────────��──────────────

export interface CreateApprovalPayload {
  projectId: string;
  projectName: string;
  deliverableId: string;
  deliverableName: string;
  version: string;
  versionNumber: number;
  workflow: string;
  workflowColor: string;
  submittedBy: string;
  submittedAvatar: string;
  status: 'pending';
  priority: string;
  reviewers: { name: string; userId?: string; status: 'pending' }[];
  notes?: string;
  source?: ApprovalSourceContext;
}

export interface SubmitForReviewPayload {
  projectId: string;
  projectName: string;
  deliverableId: string;
  deliverableName: string;
  versionName: string;
  versionNumber: number;
  workflow: string;
  workflowColor: string;
  submittedBy: string;
  submittedAvatar: string;
  reviewerNames: string[];
  priority?: ApprovalPriority;
  notes?: string;
  source?: ApprovalSourceContext;
}

export interface CreateChainApprovalPayload {
  projectId: string;
  projectName: string;
  deliverableId: string;
  deliverableName: string;
  version: string;
  versionNumber: number;
  versionId?: string;
  versionChecksum?: string;
  workflow: string;
  workflowColor: string;
  submittedBy: string;
  submittedAvatar: string;
  priority?: ApprovalPriority;
  notes?: string;
  chain: Array<{
    role: string;
    label: string;
    reviewerNames: string[];
    requiredApprovals?: number;
  }>;
}

// ─── GET /api/approvals ─────────────────────────────────────────────

export async function getApprovals(): Promise<ApiResult<StoreApproval[]>> {
  return apiCall<StoreApproval[], BackendApprovalRequestDto[]>('GET /api/approvals', '/approvals', () => {
    return successResponse(appStore.approvals);
  }, { adapter: adaptApprovals });
}

// ─── GET /api/approvals/:id ─────────────────────────────────────────

export async function getApproval(id: string): Promise<ApiResult<StoreApproval>> {
  return apiCall(`GET /api/approvals/${id}`, `/approvals/${id}`, () => {
    const approval = appStore.approvals.find(a => a.id === id);
    if (!approval) return notFoundResponse('Approval', id);
    return successResponse(approval);
  });
}

// ─── GET /api/approvals/pending/count ───────────────────────────────

export async function getPendingCount(): Promise<ApiResult<{ count: number }>> {
  return apiCall('GET /api/approvals/pending/count', '/approvals/pending/count', () => {
    return successResponse({ count: appStore.getPendingApprovalCount() });
  });
}

// ─── GET /api/projects/:projectId/approvals ────────────────────────

export async function getApprovalsByProject(projectId: string): Promise<ApiResult<StoreApproval[]>> {
  return apiCall(`GET /api/projects/${projectId}/approvals`, `/projects/${projectId}/approvals`, () => {
    return successResponse(appStore.getApprovalsByProject(projectId));
  });
}

// ─── GET /api/deliverables/:delId/approvals ─────────────────────────

export async function getApprovalsByDeliverable(deliverableId: string): Promise<ApiResult<StoreApproval[]>> {
  return apiCall(
    `GET /api/deliverables/${deliverableId}/approvals`,
    `/deliverables/${deliverableId}/approvals`,
    () => {
      return successResponse(appStore.getApprovalsByDeliverable(deliverableId));
    }
  );
}

// ─── POST /api/approvals ────────────────────────────────────────────

export async function createApproval(data: CreateApprovalPayload): Promise<ApiResult<StoreApproval>> {
  // Phase 15 GAP-004 fix: Use project-scoped path matching BE [Route("api/v1/projects/{projectId}/approvals")]
  // EXG-007 fix: Use adaptApprovalToBackend for mutation body
  return apiCall('POST /api/approvals', `/projects/${data.projectId}/approvals`, () => {
    const approval = appStore.createApproval(data);
    return successResponse(approval);
  }, { method: 'POST', body: adaptApprovalToBackend(data as Partial<StoreApproval>) });
}

// Legacy POST /api/approvals/:id/{approve,reject,request-changes} endpoints
// were removed in v31 — all consumers now use respondToApproval().

// ─── PUT /api/approvals/:id/notes ───────────────────────────────────

export async function updateApprovalNotes(
  id: string,
  notes: string
): Promise<ApiResult<{ updated: boolean }>> {
  return apiCall(`PUT /api/approvals/${id}/notes`, `/approvals/${id}/notes`, () => {
    appStore.updateApprovalNotes(id, notes);
    return successResponse({ updated: true });
  }, { method: 'PUT', body: { notes } });
}

// ─── POST /api/approvals/submit-for-review ──────────────────────────

export async function submitForReview(data: SubmitForReviewPayload): Promise<ApiResult<StoreApproval>> {
  return apiCall('POST /api/approvals/submit-for-review', '/approvals/submit-for-review', () => {
    const approval = appStore.submitForReview(data);
    return successResponse(approval);
  }, { method: 'POST', body: data });
}

// ─── DELETE /api/approvals/:id ──────────────────────────────────────

export async function cancelApproval(
  id: string,
  cancelledBy?: string
): Promise<ApiResult<{ cancelled: boolean }>> {
  return apiCall(`DELETE /api/approvals/${id}`, `/approvals/${id}`, () => {
    const result = appStore.cancelApproval(id, cancelledBy);
    if (!result) return notFoundResponse('Approval', id);
    return successResponse({ cancelled: true });
  }, { method: 'DELETE', body: { cancelledBy } });
}

// ─── POST /api/approvals/:id/delegate ───────────────────────────────

export async function delegateApproval(
  id: string,
  fromReviewerName: string,
  toReviewerName: string,
  notes?: string
): Promise<ApiResult<{ delegated: boolean }>> {
  return apiCall(`POST /api/approvals/${id}/delegate`, `/approvals/${id}/delegate`, () => {
    // Mock: replace the fromReviewer with toReviewer in the approval's reviewers list
    const approval = appStore.approvals.find(a => a.id === id);
    if (!approval) return notFoundResponse('Approval', id);

    const reviewerIdx = approval.reviewers.findIndex(r => r.name === fromReviewerName);
    if (reviewerIdx === -1) {
      return validationErrorResponse('fromReviewerName', `${fromReviewerName} is not a reviewer on this approval`);
    }
    if (approval.reviewers[reviewerIdx].status !== 'pending') {
      return validationErrorResponse('fromReviewerName', `${fromReviewerName} has already submitted a decision`);
    }

    // Swap the reviewer
    const updatedReviewers = approval.reviewers.map((r, i) =>
      i === reviewerIdx ? { name: toReviewerName, status: 'pending' as const } : r
    );

    // Also update chain reviewers if present
    let updatedChain = approval.approvalChain;
    if (updatedChain && approval.currentLevel) {
      updatedChain = updatedChain.map(level => {
        if (level.level !== approval.currentLevel) return level;
        return {
          ...level,
          reviewers: level.reviewers.map(r =>
            r.name === fromReviewerName ? { ...r, name: toReviewerName } : r
          ),
        };
      });
    }

    // Mutate via the internal array (appStore pattern)
    const idx = appStore.approvals.findIndex(a => a.id === id);
    if (idx !== -1) {
      appStore.patchApproval(id, { reviewers: updatedReviewers, approvalChain: updatedChain });
      appStore.addNotification({
        type: 'approval',
        title: 'Approval delegated',
        message: `${fromReviewerName} delegated review of ${approval.version} to ${toReviewerName}${notes ? ': ' + notes : ''}`,
        isImportant: false,
        projectId: approval.projectId,
        projectName: approval.projectName,
        deliverableId: approval.deliverableId,
        deliverableName: approval.deliverableName,
        relatedUser: { name: fromReviewerName },
      });
    }

    return successResponse({ delegated: true });
  }, { method: 'POST', body: { fromReviewerName, toReviewerName, notes } });
}

// ─── Phase 5: Chain Approvals ───────────────────────────────────────

export async function submitChainDecision(
  approvalId: string,
  reviewerName: string,
  decision: 'approved' | 'rejected' | 'changes-requested',
  comment?: string,
  userId?: string,
): Promise<ApiResult<{ success: boolean; levelAdvanced?: boolean; fullyApproved?: boolean; rejected?: boolean }>> {
  return apiCall(
    `POST /api/approvals/${approvalId}/chain-decision`,
    `/approvals/${approvalId}/chain-decision`,
    () => {
      const result = appStore.submitChainReviewerDecision(approvalId, reviewerName, decision, comment, userId);
      if (!result.success) return notFoundResponse('Approval or reviewer', approvalId);
      return successResponse(result);
    },
    { method: 'POST', body: { reviewerName, decision, comment, userId } }
  );
}

export async function getChainProgress(
  approvalId: string
): Promise<ApiResult<{ currentLevel: number; totalLevels: number; levels: ApprovalLevel[]; isChainApproval: boolean } | null>> {
  return apiCall(
    `GET /api/approvals/${approvalId}/chain-progress`,
    `/approvals/${approvalId}/chain-progress`,
    () => {
      const result = appStore.getApprovalChainProgress(approvalId);
      if (!result) return notFoundResponse('Approval', approvalId);
      return successResponse(result);
    }
  );
}

export async function createChainApproval(data: CreateChainApprovalPayload): Promise<ApiResult<StoreApproval>> {
  return apiCall('POST /api/approvals/chain', '/approvals/chain', () => {
    const approval = appStore.createChainApproval(data);
    return successResponse(approval);
  }, { method: 'POST', body: data });
}

// ─── Phase 5: Version Binding ───────────────────────────────────────

export async function validateApprovalBinding(
  approvalId: string
): Promise<ApiResult<{ valid: boolean }>> {
  return apiCall(
    `POST /api/approvals/${approvalId}/validate-binding`,
    `/approvals/${approvalId}/validate-binding`,
    () => {
      const valid = appStore.validateApprovalBinding(approvalId);
      return successResponse({ valid });
    },
    { method: 'POST' }
  );
}

export async function invalidateApprovalsForVersion(
  versionId: string
): Promise<ApiResult<{ invalidatedCount: number }>> {
  return apiCall(
    `POST /api/versions/${versionId}/invalidate-approvals`,
    `/versions/${versionId}/invalidate-approvals`,
    () => {
      const count = appStore.invalidateApprovalsForVersion(versionId);
      return successResponse({ invalidatedCount: count });
    },
    { method: 'POST' }
  );
}

// ─── Phase 5: Version Locking ───────────────────────────────────────

export async function lockVersion(
  versionId: string,
  lockedBy: string
): Promise<ApiResult<{ locked: boolean }>> {
  return apiCall(
    `POST /api/versions/${versionId}/lock`,
    `/versions/${versionId}/lock`,
    () => {
      const result = appStore.lockVersion(versionId, lockedBy);
      if (!result) return notFoundResponse('Version', versionId);
      return successResponse({ locked: true });
    },
    { method: 'POST', body: { lockedBy } }
  );
}

export async function unlockVersion(
  versionId: string
): Promise<ApiResult<{ unlocked: boolean }>> {
  return apiCall(
    `DELETE /api/versions/${versionId}/lock`,
    `/versions/${versionId}/lock`,
    () => {
      const result = appStore.unlockVersion(versionId);
      if (!result) return notFoundResponse('Version', versionId);
      return successResponse({ unlocked: true });
    },
    { method: 'DELETE' }
  );
}

// ─── Phase 5: Workflow Locking ──────────────────────────────────────

export async function lockWorkflow(
  deliverableId: string,
  workflowType: string,
  lockedBy: string,
  reason?: WorkflowLock['reason']
): Promise<ApiResult<WorkflowLock>> {
  return apiCall(
    `POST /api/deliverables/${deliverableId}/workflow-locks`,
    `/deliverables/${deliverableId}/workflow-locks`,
    () => {
      const lock = appStore.lockWorkflow(deliverableId, workflowType, lockedBy, reason);
      if (!lock) return validationErrorResponse('workflowType', 'Workflow is already locked');
      return successResponse(lock);
    },
    { method: 'POST', body: { workflowType, lockedBy, reason } }
  );
}

export async function unlockWorkflow(
  deliverableId: string,
  workflowType: string
): Promise<ApiResult<{ unlocked: boolean }>> {
  return apiCall(
    `DELETE /api/deliverables/${deliverableId}/workflow-locks/${workflowType}`,
    `/deliverables/${deliverableId}/workflow-locks/${workflowType}`,
    () => {
      const result = appStore.unlockWorkflow(deliverableId, workflowType);
      if (!result) return notFoundResponse('Workflow lock', `${deliverableId}/${workflowType}`);
      return successResponse({ unlocked: true });
    },
    { method: 'DELETE' }
  );
}

export async function getWorkflowLocks(
  deliverableId: string
): Promise<ApiResult<WorkflowLock[]>> {
  return apiCall(
    `GET /api/deliverables/${deliverableId}/workflow-locks`,
    `/deliverables/${deliverableId}/workflow-locks`,
    () => {
      return successResponse(appStore.getLockedWorkflows(deliverableId));
    }
  );
}

export async function getWorkflowLockStatus(
  deliverableId: string,
  workflowType: string
): Promise<ApiResult<{ locked: boolean; lock?: WorkflowLock }>> {
  return apiCall(
    `GET /api/deliverables/${deliverableId}/workflow-locks/${workflowType}`,
    `/deliverables/${deliverableId}/workflow-locks/${workflowType}`,
    () => {
      const lock = appStore.getWorkflowLock(deliverableId, workflowType);
      return successResponse({ locked: !!lock, lock });
    }
  );
}