// Project related types

export type ProjectType = 'movie' | 'tv' | 'music';
export type ProjectStatus = 'active' | 'review' | 'final' | 'delivered' | 'archived';

// NEW: Parent Project (Series/Production Level)
export interface ProjectTeamAssignment {
  userId: string;
  userName: string;
  role: string;
  workflows: string[];
}

export interface Project {
  id: string;
  name: string;
  type: ProjectType;
  status: ProjectStatus;
  description?: string;
  thumbnail?: string;
  organizationId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  // Custom terminology for child items (e.g., "Episodes", "Deliverables", "Tracks", "Cuts")
  deliverableTerminology: string;
  deliverableTerminologyPlural: string;
  metadata?: ProjectMetadata;
  // Summary data aggregated from deliverables
  totalDeliverables?: number;
  completedDeliverables?: number;
  /**
   * Demo/project access memberships used by RBAC to scope project visibility.
   * In production this should be supplied by the project-membership API rather
   * than stored directly on the project record.
   */
  teamMembers?: ProjectTeamAssignment[];
}

// NEW: Deliverable (formerly Project - Episode/Cut/Track Level)
export interface Deliverable {
  id: string;
  projectId: string; // Parent project reference
  name: string;
  status: ProjectStatus;
  description?: string;
  thumbnail?: string;
  organizationId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  lastUpdated: string;
  workflows: string[];
  metadata?: DeliverableMetadata;
  // Order within the parent project
  orderIndex?: number;
  // Phase 3: Optional assigned workflow template ID per deliverable
  workflowTemplateId?: string;
}

export interface ProjectMetadata {
  clientName?: string;
  // Project-level metadata
  totalDuration?: number;
  totalEpisodes?: number;
  season?: string;
  productionCompany?: string;
}

export interface DeliverableMetadata {
  duration?: number;
  fps?: number;
  resolution?: string;
  aspectRatio?: string;
  deliveryDate?: string;
  // Episode-specific metadata
  episodeNumber?: string;
  seasonNumber?: string;
}

export interface CreateProjectRequest {
  name: string;
  type: ProjectType;
  description?: string;
  deliverableTerminology?: string; // Default based on type
  deliverableTerminologyPlural?: string;
  metadata?: ProjectMetadata;
}

export interface CreateDeliverableRequest {
  projectId: string;
  name: string;
  description?: string;
  metadata?: DeliverableMetadata;
}

export interface UpdateProjectRequest {
  name?: string;
  status?: ProjectStatus;
  description?: string;
  thumbnail?: string;
  deliverableTerminology?: string;
  deliverableTerminologyPlural?: string;
  metadata?: ProjectMetadata;
}

export interface UpdateDeliverableRequest {
  name?: string;
  status?: ProjectStatus;
  description?: string;
  thumbnail?: string;
  metadata?: DeliverableMetadata;
  orderIndex?: number;
  // Phase 3: Assign a workflow template to this deliverable
  workflowTemplateId?: string;
}

export interface ProjectMember {
  userId: string;
  projectId: string;
  role: ProjectMemberRole;
  permissions: string[];
  addedAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    avatar?: string;
  };
}

export type ProjectMemberRole = 'owner' | 'editor' | 'viewer' | 'client';

export interface AddProjectMemberRequest {
  userId: string;
  role: ProjectMemberRole;
  permissions?: string[];
}

// Helper type for UI navigation
export interface ProjectWithDeliverables extends Project {
  deliverables?: Deliverable[];
}