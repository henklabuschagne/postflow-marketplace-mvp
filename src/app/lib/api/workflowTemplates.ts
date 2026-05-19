/**
 * PostFlow Mock API — Workflow Templates Controller (Phase 3)
 *
 * Phase 15 GAP-006 fix: Real paths now use project-scoped routes matching
 * BE WorkflowsController at [Route("api/v1/projects/{projectId}/workflows")].
 *
 * .NET equivalent: WorkflowsController.cs
 *   [Authorize]
 *   [ApiController]
 *   [Route("api/v1/projects/{projectId}/workflows")]
 *
 * Endpoints (real paths):
 *   GET    /api/v1/projects/:projectId/workflows/templates          → getTemplates()
 *   GET    /api/v1/projects/:projectId/workflows/templates/:id      → getTemplate(id)
 *   POST   /api/v1/projects/:projectId/workflows/templates          → createTemplate()
 *   PUT    /api/v1/projects/:projectId/workflows/templates/:id      → updateTemplate()
 *   DELETE /api/v1/projects/:projectId/workflows/templates/:id      → deleteTemplate()
 *   POST   /api/v1/projects/:projectId/workflows/templates/:id/duplicate → duplicateTemplate()
 *
 * NOTE: Mock endpoints still use /workflow-templates for backward compat.
 * The `realPath` (2nd arg to apiCall) is what matters for real backend calls.
 * Some query-based endpoints (transitions, effective, progress) use non-project-scoped
 * paths that are served by the WorkflowStatusesController instead.
 */

import { appStore } from '../appStore';
import type { ApiResult } from './types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  errorResponse,
} from './config';
import type {
  WorkflowTemplate,
  WorkflowStateDefinition,
  CreateWorkflowTemplateRequest,
  UpdateWorkflowTemplateRequest,
} from '../../types/workflowTemplate.types';

// ─── GET /api/workflow-templates ────────────────────────────────────

export async function getTemplates(projectId?: string): Promise<ApiResult<WorkflowTemplate[]>> {
  // Phase 15 GAP-006 fix: Use project-scoped real path
  const realPath = projectId ? `/projects/${projectId}/workflows/templates` : '/workflow-templates';
  return apiCall('GET /api/workflow-templates', realPath, () => {
    return successResponse(appStore.workflowTemplates);
  });
}

// ─── GET /api/workflow-templates/:id ────────────────────────────────

export async function getTemplate(id: string, projectId?: string): Promise<ApiResult<WorkflowTemplate>> {
  const realPath = projectId ? `/projects/${projectId}/workflows/templates/${id}` : `/workflow-templates/${id}`;
  return apiCall(`GET /api/workflow-templates/${id}`, realPath, () => {
    const template = appStore.getWorkflowTemplate(id);
    if (!template) return errorResponse('Template not found', 404);
    return successResponse(template);
  });
}

// ─── POST /api/workflow-templates ───────────────────────────────────

export async function createTemplate(
  data: CreateWorkflowTemplateRequest,
  projectId?: string
): Promise<ApiResult<WorkflowTemplate>> {
  const realPath = projectId ? `/projects/${projectId}/workflows/templates` : '/workflow-templates';
  return apiCall('POST /api/workflow-templates', realPath, () => {
    if (!data.name?.trim()) return errorResponse('Template name is required', 400);
    if (!data.workflowType?.trim()) return errorResponse('Workflow type is required', 400);
    if (!data.states?.length) return errorResponse('At least one state is required', 400);
    const template = appStore.createWorkflowTemplate(data);
    return successResponse(template, 201);
  }, { method: 'POST', body: data });
}

// ─── PUT /api/workflow-templates/:id ────────────────────────────────

export async function updateTemplate(
  id: string,
  data: UpdateWorkflowTemplateRequest,
  projectId?: string
): Promise<ApiResult<WorkflowTemplate>> {
  const realPath = projectId ? `/projects/${projectId}/workflows/templates/${id}` : `/workflow-templates/${id}`;
  return apiCall(`PUT /api/workflow-templates/${id}`, realPath, () => {
    const updated = appStore.updateWorkflowTemplate(id, data);
    if (!updated) return errorResponse('Template not found', 404);
    return successResponse(updated);
  }, { method: 'PUT', body: data });
}

// ─── DELETE /api/workflow-templates/:id ─────────────────────────────

export async function deleteTemplate(id: string, projectId?: string): Promise<ApiResult<void>> {
  const realPath = projectId ? `/projects/${projectId}/workflows/templates/${id}` : `/workflow-templates/${id}`;
  return apiCall(`DELETE /api/workflow-templates/${id}`, realPath, () => {
    const deleted = appStore.deleteWorkflowTemplate(id);
    if (!deleted) return errorResponse('Template not found or is a default template (cannot be deleted)', 400);
    return successResponse(undefined as void, 204);
  }, { method: 'DELETE' });
}

// ─── POST /api/workflow-templates/:id/duplicate ─────────────────────

export async function duplicateTemplate(id: string, projectId?: string): Promise<ApiResult<WorkflowTemplate>> {
  const realPath = projectId ? `/projects/${projectId}/workflows/templates/${id}/duplicate` : `/workflow-templates/${id}/duplicate`;
  return apiCall(`POST /api/workflow-templates/${id}/duplicate`, realPath, () => {
    const duplicate = appStore.duplicateWorkflowTemplate(id);
    if (!duplicate) return errorResponse('Source template not found', 404);
    return successResponse(duplicate, 201);
  }, { method: 'POST' });
}