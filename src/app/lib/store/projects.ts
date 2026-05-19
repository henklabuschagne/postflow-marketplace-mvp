/**
 * CC-004: Projects store slice
 *
 * Thin facade over appStore for project-related state and actions.
 * Import this instead of the full appStore when you only need project data.
 */

import { appStore } from '../appStore';
import type { Project, Deliverable, ProjectWithDeliverables, ProjectStatus } from '../../types/project.types';

export function useProjectsSlice() {
  return {
    // ── Read ──
    get projects(): Project[] {
      return appStore.projects;
    },
    get deliverables(): Deliverable[] {
      return appStore.deliverables;
    },
    getProjectById(id: string): Project | undefined {
      return appStore.getProjectById(id);
    },
    getProjectsWithDeliverables(): ProjectWithDeliverables[] {
      return appStore.getProjectsWithDeliverables();
    },
    getDeliverablesForProject(projectId: string): Deliverable[] {
      return appStore.getDeliverablesForProject(projectId);
    },

    // ── Write ──
    addProject(project: Omit<Project, 'id'>) {
      return appStore.addProject(project);
    },
    updateProject(id: string, updates: Partial<Project>) {
      return appStore.updateProject(id, updates);
    },
    updateProjectStatus(id: string, status: ProjectStatus) {
      return appStore.updateProjectStatus(id, status);
    },
    addDeliverable(deliverable: Omit<Deliverable, 'id'>) {
      return appStore.addDeliverable(deliverable);
    },
    updateDeliverable(id: string, updates: Partial<Deliverable>) {
      return appStore.updateDeliverable(id, updates);
    },

    // ── Subscribe ──
    subscribe(listener: () => void) {
      return appStore.subscribe(listener);
    },
  };
}
