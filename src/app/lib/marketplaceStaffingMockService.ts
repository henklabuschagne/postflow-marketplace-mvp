import { appStore, type TeamMember } from './appStore';
import { type MarketplaceApplicationStatus, publicMarketplaceService } from './publicMarketplaceService';
import { addProjectTeamAccessMember } from './projectHierarchyMockData';
import { mockUsers } from './mockData';
import { getOrCreateStaffedApplicantUser, STAFFED_APPLICANT_DEFAULT_PASSWORD } from './demoAuthPersistence';
import { getWorkspaceProjectIdForMarketplaceListing } from './newProductionMarketplaceBridgeService';

/**
 * Mock MVP bridge from public marketplace applications to internal project staffing.
 *
 * Important boundary:
 * - Marketplace application review state is persisted in localStorage.
 * - Internal project/team persistence still uses the existing appStore team engine.
 * - This does not alter project/deliverable workflows, versions, approvals, schedule, or assets.
 */

const STORAGE_KEY = 'postflow:mvp:marketplace-staffing:v1';

type ApplicationStaffingOverride = {
  status?: MarketplaceApplicationStatus;
  producerNotes?: string;
  staffedProjectId?: string;
  teamMemberId?: string;
  staffedAt?: string;
  updatedAt: string;
};

type StaffingState = {
  overrides: Record<string, ApplicationStaffingOverride>;
};

export type StaffingStage = 'submitted' | 'shortlisted' | 'interview' | 'offer' | 'staffed' | 'declined';

export type StaffingApplication = ReturnType<typeof publicMarketplaceService.listMarketplaceApplications>[number] & {
  workspaceProjectId: string | null;
  workspaceProjectName: string | null;
  staffingStage: StaffingStage;
  isStaffed: boolean;
  teamMemberId?: string;
  staffingNote: string;
};

export type StaffingActionResult = {
  success: boolean;
  message: string;
  application?: StaffingApplication;
  teamMember?: TeamMember;
};

const MARKETPLACE_TO_WORKSPACE_PROJECT: Record<string, string> = {
  'c-proj-1': 'project-1',
  'c-proj-2': 'project-1',
  'c-proj-3': 'project-2',
  'c-proj-4': 'project-2',
  'c-proj-5': 'project-3',
  'c-proj-6': 'project-3',
  'c-proj-7': 'project-2',
  'c-proj-8': 'project-3',
};

const ROLE_WORKFLOW_MAP: Array<{ match: RegExp; workflows: string[]; color: string }> = [
  { match: /color|grade/i, workflows: ['Color'], color: '#8B5CF6' },
  { match: /vfx|visual effects|composit/i, workflows: ['VFX'], color: '#EF4444' },
  { match: /sound|mix|adr|foley/i, workflows: ['Sound Design', 'ADR'], color: '#F59E0B' },
  { match: /music|composer|score/i, workflows: ['Music Scoring'], color: '#EC4899' },
  { match: /edit|editorial|assistant editor/i, workflows: ['Editing'], color: '#3B82F6' },
  { match: /subtitle|caption/i, workflows: ['Subtitles'], color: '#64748B' },
  { match: /qc|quality/i, workflows: ['QC'], color: '#14B8A6' },
  { match: /delivery|master/i, workflows: ['Delivery'], color: '#6366F1' },
  { match: /designer|art|graphics/i, workflows: ['Graphics'], color: '#10B981' },
];

function readState(): StaffingState {
  if (typeof window === 'undefined') return { overrides: {} };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { overrides: {} };
    const parsed = JSON.parse(raw) as Partial<StaffingState>;
    return { overrides: parsed.overrides ?? {} };
  } catch {
    return { overrides: {} };
  }
}

function writeState(updater: (state: StaffingState) => StaffingState): StaffingState {
  const nextState = updater(readState());
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  }
  return nextState;
}

function workspaceProjectIdFor(marketplaceProjectId: string): string | null {
  return MARKETPLACE_TO_WORKSPACE_PROJECT[marketplaceProjectId] ?? getWorkspaceProjectIdForMarketplaceListing(marketplaceProjectId) ?? null;
}

function workspaceProjectNameFor(projectId: string | null): string | null {
  if (!projectId) return null;
  return appStore.projects.find((project) => project.id === projectId)?.name ?? null;
}

function workspaceProjectOrganizationIdFor(projectId: string | null): string | undefined {
  if (!projectId) return undefined;
  return appStore.projects.find((project) => project.id === projectId)?.organizationId;
}

function deriveWorkflow(roleTitle: string): { workflows: string[]; color: string } {
  const match = ROLE_WORKFLOW_MAP.find((entry) => entry.match.test(roleTitle));
  return match ? { workflows: match.workflows, color: match.color } : { workflows: ['Production'], color: '#6366F1' };
}


function resolveExistingUser(application: Pick<StaffingApplication, 'candidateEmail' | 'candidateName' | 'roleTitle'>) {
  const byEmail = mockUsers.find((user) => user.email.toLowerCase() === application.candidateEmail.toLowerCase());
  if (byEmail) return byEmail;

  const byName = mockUsers.find((user) => user.name.toLowerCase() === application.candidateName.toLowerCase());
  if (byName) return byName;

  const roleLower = application.roleTitle.toLowerCase();
  return mockUsers.find((user) => user.role.toLowerCase() === roleLower || roleLower.includes(user.role.toLowerCase())) ?? null;
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 3)
    .toUpperCase() || 'TM';
}

function applyOverride(application: ReturnType<typeof publicMarketplaceService.listMarketplaceApplications>[number]): StaffingApplication {
  const override = readState().overrides[application.id];
  const status = override?.status ?? application.status;
  const workspaceProjectId = override?.staffedProjectId ?? workspaceProjectIdFor(application.projectId);
  const isStaffed = Boolean(override?.teamMemberId);
  return {
    ...application,
    status,
    producerNotes: override?.producerNotes ?? application.producerNotes,
    updatedAt: override?.updatedAt ?? application.updatedAt,
    workspaceProjectId,
    workspaceProjectName: workspaceProjectNameFor(workspaceProjectId),
    staffingStage: isStaffed ? 'staffed' : status,
    isStaffed,
    teamMemberId: override?.teamMemberId,
    staffingNote: isStaffed
      ? `Staffed onto ${workspaceProjectNameFor(workspaceProjectId) ?? 'the production workspace'}.`
      : workspaceProjectId
        ? `Can be staffed into ${workspaceProjectNameFor(workspaceProjectId) ?? workspaceProjectId}.`
        : 'No internal production workspace is mapped yet for this marketplace title.',
  };
}

function setOverride(applicationId: string, updates: Partial<ApplicationStaffingOverride>): StaffingApplication | undefined {
  const now = new Date().toISOString();
  writeState((state) => ({
    ...state,
    overrides: {
      ...state.overrides,
      [applicationId]: {
        ...(state.overrides[applicationId] ?? { updatedAt: now }),
        ...updates,
        updatedAt: now,
      },
    },
  }));
  return marketplaceStaffingMockService.getApplication(applicationId);
}

export const marketplaceStaffingMockService = {
  listApplications(projectId?: string): StaffingApplication[] {
    return publicMarketplaceService
      .listMarketplaceApplications(projectId)
      .map(applyOverride)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  getApplication(applicationId: string): StaffingApplication | undefined {
    return publicMarketplaceService
      .listMarketplaceApplications()
      .map(applyOverride)
      .find((application) => application.id === applicationId);
  },

  updateStatus(applicationId: string, status: MarketplaceApplicationStatus, producerNotes?: string): StaffingActionResult {
    const application = this.getApplication(applicationId);
    if (!application) {
      return { success: false, message: 'Application not found in the mock marketplace queue.' };
    }
    if (application.isStaffed) {
      return { success: false, message: 'This application is already staffed onto a production.' };
    }

    const updated = setOverride(applicationId, {
      status,
      producerNotes: producerNotes ?? STATUS_NOTE[status] ?? application.producerNotes,
    });

    appStore.addNotification({
      type: 'system',
      title: `Application ${STATUS_LABEL[status]}`,
      message: `${application.candidateName} moved to ${STATUS_LABEL[status]} for ${application.roleTitle} on ${application.projectTitle}.`,
      isImportant: status === 'offer',
    });

    appStore.addActivity({
      type: 'team-change',
      title: `Marketplace application ${STATUS_LABEL[status]}`,
      description: `${application.candidateName} was moved to ${STATUS_LABEL[status]} for ${application.roleTitle}.`,
      userId: 'mock-producer',
      userName: 'Marketplace MVP',
    });

    return { success: true, message: `${application.candidateName} moved to ${STATUS_LABEL[status]}.`, application: updated };
  },

  staffApplication(applicationId: string): StaffingActionResult {
    const application = this.getApplication(applicationId);
    if (!application) {
      return { success: false, message: 'Application not found in the mock marketplace queue.' };
    }
    if (application.isStaffed) {
      return { success: false, message: `${application.candidateName} is already staffed on ${application.workspaceProjectName ?? 'this production'}.`, application };
    }
    if (!application.workspaceProjectId) {
      return { success: false, message: 'No internal production workspace is mapped for this marketplace title yet.' };
    }

    const workflow = deriveWorkflow(application.roleTitle);
    const existingUser = resolveExistingUser(application);
    const staffedLogin = existingUser
      ? { user: existingUser, password: STAFFED_APPLICANT_DEFAULT_PASSWORD, created: false }
      : getOrCreateStaffedApplicantUser({
          email: application.candidateEmail,
          name: application.candidateName,
          roleTitle: application.roleTitle,
          organizationId: workspaceProjectOrganizationIdFor(application.workspaceProjectId),
          workflows: workflow.workflows,
          projectId: application.workspaceProjectId,
        });
    const loginUser = staffedLogin.user;
    const displayName = existingUser?.name ?? application.candidateName;
    const displayEmail = existingUser?.email ?? application.candidateEmail;

    const existing = appStore.getTeamByProject(application.workspaceProjectId)
      .find((member) => member.email.toLowerCase() === displayEmail.toLowerCase() || member.name.toLowerCase() === displayName.toLowerCase());
    if (existing) {
      addProjectTeamAccessMember({
        projectId: application.workspaceProjectId,
        userId: loginUser.id,
        userName: loginUser.name,
        role: application.roleTitle,
        workflows: workflow.workflows,
        source: 'marketplace-application',
        applicationId: application.id,
      });

      const updated = setOverride(applicationId, {
        status: 'offer',
        staffedProjectId: application.workspaceProjectId,
        teamMemberId: existing.id,
        staffedAt: new Date().toISOString(),
        producerNotes: `Already present on ${application.workspaceProjectName ?? 'the production workspace'} as ${existing.role}. Mock login: ${loginUser.email} / ${staffedLogin.password}.`,
      });
      return { success: true, message: `${displayName} is already on the production team. Mock login ${loginUser.email} / ${staffedLogin.password} is ready.`, application: updated, teamMember: existing };
    }

    const member = appStore.addTeamMember({
      projectId: application.workspaceProjectId,
      name: displayName,
      email: displayEmail,
      role: application.roleTitle,
      avatar: initials(displayName),
      workflows: workflow.workflows,
      color: workflow.color,
    });

    addProjectTeamAccessMember({
      projectId: application.workspaceProjectId,
      userId: loginUser.id,
      userName: loginUser.name,
      role: application.roleTitle,
      workflows: workflow.workflows,
      source: 'marketplace-application',
      applicationId: application.id,
    });

    const updated = setOverride(applicationId, {
      status: 'offer',
      staffedProjectId: application.workspaceProjectId,
      teamMemberId: member.id,
      staffedAt: new Date().toISOString(),
      producerNotes: `Staffed into ${application.workspaceProjectName ?? 'production workspace'} as ${application.roleTitle}. Mock login: ${loginUser.email} / ${staffedLogin.password}. Terms can continue in Deal Room.`,
    });

    appStore.addNotification({
      type: 'system',
      title: 'Talent staffed from marketplace',
      message: `${displayName} was added to ${application.workspaceProjectName ?? 'the production'} as ${application.roleTitle}. Mock login: ${loginUser.email} / ${staffedLogin.password}.`,
      isImportant: true,
      projectId: application.workspaceProjectId,
      projectName: application.workspaceProjectName ?? undefined,
      relatedUser: { name: displayName, avatar: initials(application.candidateName) },
    });

    appStore.addActivity({
      type: 'team-change',
      title: `${displayName} staffed from marketplace`,
      description: `${application.roleTitle} application for ${application.projectTitle} was accepted, linked to the production team, and given mock login access (${loginUser.email} / ${staffedLogin.password}).`,
      userId: 'mock-producer',
      userName: 'Marketplace MVP',
      projectId: application.workspaceProjectId,
      projectName: application.workspaceProjectName ?? undefined,
      metadata: {
        source: 'marketplace-application',
        applicationId: application.id,
        compensationPreference: application.compensationPreference,
        proposedFee: application.proposedFee,
        proposedPoints: application.proposedPoints,
      },
    });

    return { success: true, message: `${displayName} added to ${application.workspaceProjectName ?? 'the production team'}. Mock login ${loginUser.email} / ${staffedLogin.password}${staffedLogin.created ? ' was created.' : ' is ready.'}`, application: updated, teamMember: member };
  },
};

const STATUS_LABEL: Record<MarketplaceApplicationStatus, string> = {
  submitted: 'Submitted',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  offer: 'Offer',
  declined: 'Declined',
};

const STATUS_NOTE: Record<MarketplaceApplicationStatus, string> = {
  submitted: 'Application is waiting for producer review.',
  shortlisted: 'Shortlisted for creative and availability fit.',
  interview: 'Interview requested to confirm scope, availability, and commercial terms.',
  offer: 'Offer terms ready. Candidate can be staffed into the mapped production workspace.',
  declined: 'Application declined in the mock review queue.',
};
