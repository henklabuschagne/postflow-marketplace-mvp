/**
 * PostFlow Mock API — Projects Controller
 *
 * .NET equivalent: ProjectsController.cs
 *   [ApiController]
 *   [Route("api/[controller]")]
 *   public class ProjectsController : ControllerBase
 *
 * Endpoints:
 *   GET    /api/projects              → getProjects()
 *   GET    /api/projects/:id          → getProject(id)
 *   GET    /api/projects/:id/full     → getProjectWithDeliverables(id)
 *   POST   /api/projects              → createProject(data)
 *   PUT    /api/projects/:id          → updateProject(id, data)
 *   DELETE /api/projects/:id          → deleteProject(id)
 *   GET    /api/organizations/:orgId/projects → getProjectsByOrg(orgId)
 */

import {
  mockApiCall,
  apiCall,
  successResponse,
  notFoundResponse,
  validationErrorResponse,
  paginateArray,
} from './config';

import { appStore } from '../appStore';
import type { Project, ProjectWithDeliverables } from '../../types/project.types';
import type { ApiResult, ListParams } from './types';
import {
  adaptProject, adaptProjects, adaptProjectToBackend,
  adaptDeliverables,
  type BackendProjectDto, type BackendDeliverableDto,
} from './adapters';

// ─── GET /api/projects ──────────────────────────────────────────────

export async function getProjects(params?: ListParams): Promise<ApiResult<Project[]>> {
  return apiCall<Project[], BackendProjectDto[]>('GET /api/projects', '/projects', () => {
    let projects = [...appStore.projects];

    // Filter by status
    if (params?.status) {
      projects = projects.filter(p => p.status === params.status);
    }

    // Search
    if (params?.search) {
      const q = params.search.toLowerCase();
      projects = projects.filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q)
      );
    }

    // Sort
    if (params?.sortBy) {
      const dir = params.sortDirection === 'desc' ? -1 : 1;
      projects.sort((a, b) => {
        const sortKey = params.sortBy!;
        const aVal = (a as Record<string, unknown>)[sortKey] ?? '';
        const bVal = (b as Record<string, unknown>)[sortKey] ?? '';
        return aVal < bVal ? -dir : aVal > bVal ? dir : 0;
      });
    }

    return successResponse(projects);
  }, { method: 'GET', params: params, adapter: adaptProjects });
}

// ─── GET /api/projects/:id ──────────────────────────────────────────

export async function getProject(id: string): Promise<ApiResult<Project>> {
  return apiCall<Project, BackendProjectDto>(`GET /api/projects/${id}`, `/projects/${id}`, () => {
    const project = appStore.projects.find(p => p.id === id);
    if (!project) return notFoundResponse('Project', id);
    return successResponse(project);
  }, { adapter: adaptProject });
}

// ─── GET /api/projects/:id/full (with deliverables) ─────────────────

export async function getProjectWithDeliverables(
  id: string
): Promise<ApiResult<ProjectWithDeliverables>> {
  return apiCall(`GET /api/projects/${id}/full`, `/projects/${id}/full`, () => {
    const result = appStore.getProjectWithDeliverables(id);
    if (!result) return notFoundResponse('Project', id);
    return successResponse(result);
  });
}

// ─── POST /api/projects ─────────────────────────────────────────────

export interface CreateProjectPayload {
  name: string;
  type: 'movie' | 'tv' | 'music';
  description?: string;
  thumbnail?: string;
  organizationId: string;
  deliverableTerminology?: string;
  deliverableTerminologyPlural?: string;
  metadata?: Project['metadata'];
}

export async function createProject(
  data: CreateProjectPayload
): Promise<ApiResult<Project>> {
  return apiCall<Project, BackendProjectDto>('POST /api/projects', '/projects', () => {
    // Validation
    const errors: Record<string, string[]> = {};
    if (!data.name?.trim()) errors.name = ['Name is required'];
    if (!data.type) errors.type = ['Type is required'];
    if (!data.organizationId) errors.organizationId = ['Organization is required'];
    if (Object.keys(errors).length > 0) return validationErrorResponse(errors);

    // Default terminology based on type
    const terminology = data.deliverableTerminology ||
      (data.type === 'tv' ? 'Episode' : data.type === 'music' ? 'Track' : 'Deliverable');
    const terminologyPlural = data.deliverableTerminologyPlural ||
      (data.type === 'tv' ? 'Episodes' : data.type === 'music' ? 'Tracks' : 'Deliverables');

    const project = appStore.createProject({
      name: data.name.trim(),
      type: data.type,
      status: 'active',
      description: data.description,
      thumbnail: data.thumbnail,
      organizationId: data.organizationId,
      createdBy: 'current-user',
      deliverableTerminology: terminology,
      deliverableTerminologyPlural: terminologyPlural,
      metadata: data.metadata,
      totalDeliverables: 0,
      completedDeliverables: 0,
    });

    return successResponse(project, 201);
  }, { method: 'POST', body: adaptProjectToBackend(data as Partial<Project>), adapter: adaptProject });
}

// ─── PUT /api/projects/:id ──────────────────────────────────────────

export interface UpdateProjectPayload {
  name?: string;
  status?: Project['status'];
  description?: string;
  thumbnail?: string;
  deliverableTerminology?: string;
  deliverableTerminologyPlural?: string;
  metadata?: Project['metadata'];
}

export async function updateProject(
  id: string,
  data: UpdateProjectPayload
): Promise<ApiResult<Project>> {
  return apiCall<Project, BackendProjectDto>(`PUT /api/projects/${id}`, `/projects/${id}`, () => {
    // Validation
    const errors: Record<string, string[]> = {};
    if (data.name !== undefined && !data.name.trim()) {
      errors.name = ['Name cannot be empty'];
    }
    if (Object.keys(errors).length > 0) return validationErrorResponse(errors);

    const updated = appStore.updateProject(id, data);
    if (!updated) return notFoundResponse('Project', id);
    return successResponse(updated);
  }, { method: 'PUT', body: adaptProjectToBackend(data as Partial<Project>), adapter: adaptProject });
}

// ─── DELETE /api/projects/:id ───────────────────────────────────────

export async function deleteProject(id: string): Promise<ApiResult<{ deleted: boolean }>> {
  return apiCall(`DELETE /api/projects/${id}`, `/projects/${id}`, () => {
    const result = appStore.deleteProject(id);
    if (!result) return notFoundResponse('Project', id);
    return successResponse({ deleted: true });
  }, { method: 'DELETE' });
}

// ─── GET /api/organizations/:orgId/projects ─────────────────────────
// Real backend: GET /api/v1/projects?companyId={orgId}

export async function getProjectsByOrg(orgId: string): Promise<ApiResult<Project[]>> {
  return apiCall<Project[], BackendProjectDto[]>(`GET /api/organizations/${orgId}/projects`, '/projects', () => {
    const projects = appStore.getProjectsByOrg(orgId);
    return successResponse(projects);
  }, { method: 'GET', params: { companyId: orgId }, adapter: adaptProjects });
}