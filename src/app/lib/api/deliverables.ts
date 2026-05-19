/**
 * PostFlow Mock API — Deliverables Controller
 *
 * .NET equivalent: DeliverablesController.cs
 *   [ApiController]
 *   [Route("api/v1")]
 *   public class DeliverablesController : ControllerBase
 *
 * EXG-006 fix: Single deliverable fetch now accepts optional projectId for
 * project-scoped routing matching BE.
 * EXG-007 fix: Mutation bodies now use adaptDeliverableToBackend transform.
 *
 * Endpoints:
 *   GET    /api/v1/projects/:projectId/deliverables   → getDeliverablesByProject(projectId)
 *   GET    /api/v1/projects/:projectId/deliverables/:id → getDeliverable(projectId, id)
 *   POST   /api/v1/projects/:projectId/deliverables   → createDeliverable(projectId, data)
 *   PUT    /api/v1/projects/:projectId/deliverables/:id → updateDeliverable(projectId, id, data)
 *   DELETE /api/v1/projects/:projectId/deliverables/:id → deleteDeliverable(projectId, id)
 */

import { appStore } from '../appStore';
import type { Deliverable, ProjectStatus } from '../../types/project.types';
import type { ApiResult } from './types';
import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
  validationErrorResponse,
} from './config';
import {
  adaptDeliverables, adaptDeliverable, adaptDeliverableToBackend,
  type BackendDeliverableDto,
} from './adapters';

// ─── GET /api/projects/:projectId/deliverables ──────────────────────

export async function getDeliverablesByProject(
  projectId: string
): Promise<ApiResult<Deliverable[]>> {
  return apiCall<Deliverable[], BackendDeliverableDto[]>(`GET /api/projects/${projectId}/deliverables`, `/projects/${projectId}/deliverables`, () => {
    // Verify project exists
    const project = appStore.projects.find(p => p.id === projectId);
    if (!project) return notFoundResponse('Project', projectId);

    const deliverables = appStore.getDeliverablesByProject(projectId);
    return successResponse(deliverables);
  }, { adapter: adaptDeliverables });
}

// ─── GET /api/deliverables/:id ──────────────────────────────────────
// EXG-006 fix: Accept optional projectId for project-scoped routing

export async function getDeliverable(id: string, projectId?: string): Promise<ApiResult<Deliverable>> {
  // EXG-006 fix: Use project-scoped path when projectId available
  const realPath = projectId
    ? `/projects/${projectId}/deliverables/${id}`
    : `/deliverables/${id}`;
  return apiCall<Deliverable, BackendDeliverableDto>(`GET /api/deliverables/${id}`, realPath, () => {
    const deliverable = appStore.deliverables.find(d => d.id === id);
    if (!deliverable) return notFoundResponse('Deliverable', id);
    return successResponse(deliverable);
  }, { adapter: adaptDeliverable });
}

// ─── POST /api/projects/:projectId/deliverables ─────────────────────

export interface CreateDeliverablePayload {
  name: string;
  description?: string;
  thumbnail?: string;
  workflows?: string[];
  metadata?: Deliverable['metadata'];
  orderIndex?: number;
}

export async function createDeliverable(
  projectId: string,
  data: CreateDeliverablePayload
): Promise<ApiResult<Deliverable>> {
  return apiCall(`POST /api/projects/${projectId}/deliverables`, `/projects/${projectId}/deliverables`, () => {
    // Validate project exists
    const project = appStore.projects.find(p => p.id === projectId);
    if (!project) return notFoundResponse('Project', projectId);

    // Validation
    const errors: Record<string, string[]> = {};
    if (!data.name?.trim()) errors.name = ['Name is required'];
    if (Object.keys(errors).length > 0) return validationErrorResponse(errors);

    // Compute order index if not provided
    const existingDeliverables = appStore.getDeliverablesByProject(projectId);
    const orderIndex = data.orderIndex ?? existingDeliverables.length + 1;

    const deliverable = appStore.createDeliverable({
      projectId,
      name: data.name.trim(),
      status: 'active' as ProjectStatus,
      description: data.description,
      thumbnail: data.thumbnail,
      organizationId: project.organizationId,
      createdBy: 'current-user',
      workflows: data.workflows || ['editing'],
      metadata: data.metadata,
      orderIndex,
    });

    return successResponse(deliverable, 201);
  }, { method: 'POST', body: adaptDeliverableToBackend(data as Partial<Deliverable>) });
}

// ─── PUT /api/deliverables/:id ──────────────────────────────────────
// EXG-006 fix: Use project-scoped path when projectId available

export interface UpdateDeliverablePayload {
  name?: string;
  status?: ProjectStatus;
  description?: string;
  thumbnail?: string;
  workflows?: string[];
  metadata?: Deliverable['metadata'];
  orderIndex?: number;
}

export async function updateDeliverable(
  id: string,
  data: UpdateDeliverablePayload,
  projectId?: string
): Promise<ApiResult<Deliverable>> {
  // EXG-006 fix: Use project-scoped path when projectId available
  const realPath = projectId
    ? `/projects/${projectId}/deliverables/${id}`
    : `/deliverables/${id}`;
  return apiCall(`PUT /api/deliverables/${id}`, realPath, () => {
    // Validation
    const errors: Record<string, string[]> = {};
    if (data.name !== undefined && !data.name.trim()) {
      errors.name = ['Name cannot be empty'];
    }
    if (Object.keys(errors).length > 0) return validationErrorResponse(errors);

    const updated = appStore.updateDeliverable(id, data);
    if (!updated) return notFoundResponse('Deliverable', id);
    return successResponse(updated);
  }, { method: 'PUT', body: adaptDeliverableToBackend(data as Partial<Deliverable>) });
}

// ─── DELETE /api/deliverables/:id ───────────────────────────────────

export async function deleteDeliverable(
  id: string,
  projectId?: string
): Promise<ApiResult<{ deleted: boolean }>> {
  // EXG-006 fix: Use project-scoped path when projectId available
  const realPath = projectId
    ? `/projects/${projectId}/deliverables/${id}`
    : `/deliverables/${id}`;
  return apiCall(`DELETE /api/deliverables/${id}`, realPath, () => {
    const result = appStore.deleteDeliverable(id);
    if (!result) return notFoundResponse('Deliverable', id);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}