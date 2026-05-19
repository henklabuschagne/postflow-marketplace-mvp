/**
 * PostFlow Mock API — Workflow Statuses Controller
 *
 * .NET equivalent: WorkflowStatusesController.cs
 *   [ApiController]
 *   [Route("api/[controller]")]
 *   public class WorkflowStatusesController : ControllerBase
 *
 * Endpoints:
 *   GET  /api/deliverables/:id/workflow-statuses             → getWorkflowStatuses(deliverableId)
 *   PUT  /api/deliverables/:id/workflows/:wfId/status        → transitionWorkflowStatus(deliverableId, wfId, newStatus)
 *   GET  /api/deliverables/:id/workflows/:wfId/transitions   → getValidTransitions(deliverableId, wfId)
 */

import type { ApiResult } from './types';
import type { WorkflowStatus } from '../projectWorkspaceMockData';
import {
  getWorkflowStatusesForDeliverable,
  updateWorkflowStatus as storeUpdateWorkflowStatus,
  getValidTransitions as storeGetValidTransitions,
  getStatusLabel,
  getStatusColor,
  getStatusDotColor,
  getStateCategory,
} from '../workflowStatusStore';
import {
  mockApiCall,
  apiCall,
  successResponse,
  errorResponse,
  notFoundResponse,
} from './config';

// ─── GET /api/deliverables/:id/workflow-statuses ───────────────────

export async function getWorkflowStatuses(
  deliverableId: string
): Promise<ApiResult<WorkflowStatus[]>> {
  return apiCall(`GET /api/deliverables/${deliverableId}/workflow-statuses`, `/deliverables/${deliverableId}/workflow-statuses`, () => {
    const statuses = getWorkflowStatusesForDeliverable(deliverableId);
    return successResponse(statuses);
  });
}

// ─── PUT /api/deliverables/:id/workflows/:wfId/status ──────────────

export interface TransitionStatusPayload {
  newStatus: string;
}

export async function transitionWorkflowStatus(
  deliverableId: string,
  workflowId: string,
  newStatus: string
): Promise<ApiResult<{ transitioned: boolean; workflow: WorkflowStatus | null }>> {
  return apiCall(
    `PUT /api/deliverables/${deliverableId}/workflows/${workflowId}/status`,
    `/deliverables/${deliverableId}/workflows/${workflowId}/status`,
    () => {
      const statuses = getWorkflowStatusesForDeliverable(deliverableId);
      const workflow = statuses.find(w => w.id === workflowId);
      if (!workflow) {
        return notFoundResponse('WorkflowStatus', workflowId);
      }

      const success = storeUpdateWorkflowStatus(deliverableId, workflowId, newStatus);
      if (!success) {
        return errorResponse(
          'INVALID_TRANSITION',
          `Cannot transition from '${workflow.status}' to '${newStatus}'`,
          422
        );
      }

      // Return the updated workflow (re-fetch after mutation)
      const updatedStatuses = getWorkflowStatusesForDeliverable(deliverableId);
      const updated = updatedStatuses.find(w => w.id === workflowId) || null;

      return successResponse({ transitioned: true, workflow: updated });
    },
    { method: 'PUT', body: { newStatus } }
  );
}

// ─── GET /api/deliverables/:id/workflows/:wfId/transitions ─────────

export async function getAvailableTransitions(
  deliverableId: string,
  workflowId: string
): Promise<ApiResult<{ currentStatus: string; validTransitions: string[] }>> {
  return apiCall(
    `GET /api/deliverables/${deliverableId}/workflows/${workflowId}/transitions`,
    `/deliverables/${deliverableId}/workflows/${workflowId}/transitions`,
    () => {
      const statuses = getWorkflowStatusesForDeliverable(deliverableId);
      const workflow = statuses.find(w => w.id === workflowId);
      if (!workflow) {
        return notFoundResponse('WorkflowStatus', workflowId);
      }

      const validNext = storeGetValidTransitions(workflow.status, workflow.name, deliverableId);
      return successResponse({
        currentStatus: workflow.status,
        validTransitions: validNext,
      });
    }
  );
}

// ─── Helper exports (delegated, for components that need sync lookups) ──

export { getStatusLabel, getStatusColor, getStatusDotColor, getStateCategory };