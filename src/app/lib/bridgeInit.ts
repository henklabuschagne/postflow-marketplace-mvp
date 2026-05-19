/**
 * Bridge Initialization — wires cross-domain callbacks at app startup.
 *
 * Import this module once (e.g., in App.tsx) to connect the workflowBridge
 * to appStore and workflowStatusStore via their callback registration APIs.
 * This avoids circular imports between the bridge and the stores.
 */

import { appStore } from './appStore';
import { onApprovalCreated, onWorkflowStatusChanged } from './workflowBridge';
import { registerTransitionCallback } from './workflowStatusStore';
import type { WorkflowStatus } from './projectWorkspaceMockData';

// ── Approval → Schedule sync ────────────────────────────────────────
// Whenever an approval is created, auto-create a review schedule task.
appStore.registerApprovalCreatedCallback(onApprovalCreated);

// ── Workflow → Schedule / Activity / Notifications sync ─────────────
// Whenever a workflow status transitions (from *any* call site), propagate
// side effects through the bridge.  We resolve the missing context fields
// (parentProjectId, userName, …) from appStore at call time.
registerTransitionCallback(
  (deliverableId: string, workflow: WorkflowStatus, previousStatus: string, newStatus: string) => {
    // Resolve parent project from deliverables
    const deliverable = appStore.deliverables.find(d => d.id === deliverableId);
    const parentProjectId = deliverable?.projectId || '';
    const project = parentProjectId
      ? appStore.projects.find(p => p.id === parentProjectId)
      : undefined;

    onWorkflowStatusChanged(workflow, previousStatus, newStatus, {
      deliverableId,
      deliverableName: deliverable?.name,
      parentProjectId,
      projectName: project?.name,
      // At module scope we can't access React context, so fall back to
      // the last-known user name stored on appStore (set during login).
      userName: appStore.currentUserName || 'System',
      userId: appStore.currentUserId || 'system',
    });
  }
);