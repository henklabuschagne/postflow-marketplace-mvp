import { CommercialProject, CommercialRole, CompensationMode } from '../types/commercial.types';
import { Project, ProjectType } from '../types/project.types';

/**
 * Mock MVP bridge: internal production creation -> public marketplace listing.
 *
 * Boundary:
 * - Internal project creation stays in the existing project/appStore engine.
 * - Public marketplace listings created from productions are stored separately.
 * - Staffing later resolves the marketplace listing back to the internal projectId.
 */

const STORAGE_KEY = 'postflow:mvp:production-marketplace-listings:v1';

export type ProductionMarketplaceListing = CommercialProject & {
  source: 'production-creation';
  workspaceProjectId: string;
  workspaceOrganizationId: string;
  createdByUserId?: string;
  createdByName?: string;
  publishedAt: string;
};

type ProductionMarketplaceBridgeState = {
  listings: ProductionMarketplaceListing[];
};

type MarketplacePublisherUser = {
  id?: string;
  name?: string;
};

export type PublishProductionToMarketplaceInput = {
  project: Project;
  user?: MarketplacePublisherUser | null;
  roleTitle?: string;
  compensationMode?: CompensationMode;
  compensationDetail?: string;
  location?: string;
  productionWindow?: string;
  targetDelivery?: string;
};

function readState(): ProductionMarketplaceBridgeState {
  if (typeof window === 'undefined') return { listings: [] };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { listings: [] };
    const parsed = JSON.parse(raw) as Partial<ProductionMarketplaceBridgeState>;
    return { listings: Array.isArray(parsed.listings) ? parsed.listings : [] };
  } catch {
    return { listings: [] };
  }
}

function writeState(updater: (state: ProductionMarketplaceBridgeState) => ProductionMarketplaceBridgeState): ProductionMarketplaceBridgeState {
  const next = updater(readState());
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

function listingIdForProject(projectId: string): string {
  return `c-mvp-${projectId}`;
}

function formatForProjectType(type: ProjectType): CommercialProject['format'] {
  if (type === 'tv') return 'series';
  if (type === 'music') return 'short';
  return 'movie';
}

function genresForProjectType(type: ProjectType): string[] {
  if (type === 'tv') return ['Series', 'Production'];
  if (type === 'music') return ['Music', 'Visual Album'];
  return ['Feature', 'Film'];
}

function defaultRoleForProjectType(type: ProjectType): Pick<CommercialRole, 'title' | 'department' | 'requirements'> {
  if (type === 'tv') {
    return {
      title: 'Assistant Editor',
      department: 'editorial',
      requirements: ['Episode workflow experience', 'Shared project organisation', 'Availability for weekly review cycles'],
    };
  }

  if (type === 'music') {
    return {
      title: 'Music Video Editor',
      department: 'editorial',
      requirements: ['Music-led edit timing', 'Track-based versioning', 'Remote collaboration availability'],
    };
  }

  return {
    title: 'Editor',
    department: 'editorial',
    requirements: ['Assembly and rough-cut experience', 'Version review workflow', 'Remote collaboration availability'],
  };
}

function normaliseCompensationDetail(mode: CompensationMode, value?: string): string {
  if (value?.trim()) return value.trim();
  if (mode === 'fixed') return 'Fixed fee to be negotiated in Deal Room';
  if (mode === 'deferred') return 'Deferred fee with milestone terms';
  if (mode === 'rev-share') return 'Participation points from project earnings pool';
  return 'Hybrid cash + participation points to be finalised in Deal Room';
}

function createListing(input: PublishProductionToMarketplaceInput): ProductionMarketplaceListing {
  const now = new Date().toISOString();
  const defaultRole = defaultRoleForProjectType(input.project.type);
  const compensationMode = input.compensationMode ?? 'hybrid';
  const roleTitle = input.roleTitle?.trim() || defaultRole.title;
  const listingId = listingIdForProject(input.project.id);

  return {
    id: listingId,
    title: input.project.name,
    synopsis: input.project.description || `New PostFlow production created from the internal workspace. Talent can apply here before terms move into the Deal Room.`,
    format: formatForProjectType(input.project.type),
    stage: 'development',
    budgetBand: 'low',
    posterUrl: input.project.thumbnail,
    genre: genresForProjectType(input.project.type),
    rating: 4.3,
    reviewCount: 0,
    studioName: input.project.metadata?.productionCompany || input.user?.name || 'Mock Production Company',
    location: input.location?.trim() || 'Remote / South Africa',
    productionWindow: input.productionWindow?.trim() || 'Mock production window to be confirmed',
    targetDelivery: input.targetDelivery?.trim() || 'Target delivery to be confirmed during production setup',
    marketStatus: 'hiring',
    watchUrl: `mock://trailers/${listingId}`,
    communityTags: ['New Production', 'Open Roles', 'Participation Model'],
    openRoles: [
      {
        id: `${listingId}-role-1`,
        projectId: listingId,
        title: roleTitle,
        department: defaultRole.department,
        compensationMode,
        compensationDetail: normaliseCompensationDetail(compensationMode, input.compensationDetail),
        requirements: defaultRole.requirements,
        status: 'open',
      },
    ],
    source: 'production-creation',
    workspaceProjectId: input.project.id,
    workspaceOrganizationId: input.project.organizationId,
    createdByUserId: input.user?.id,
    createdByName: input.user?.name,
    publishedAt: now,
  };
}

export function listProductionMarketplaceListings(): ProductionMarketplaceListing[] {
  return readState().listings.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function publishProductionToMarketplace(input: PublishProductionToMarketplaceInput): ProductionMarketplaceListing {
  const listing = createListing(input);
  writeState((state) => ({
    listings: [
      listing,
      ...state.listings.filter((item) => item.workspaceProjectId !== input.project.id && item.id !== listing.id),
    ],
  }));
  return listing;
}

export function getWorkspaceProjectIdForMarketplaceListing(marketplaceProjectId: string): string | null {
  const listing = readState().listings.find((item) => item.id === marketplaceProjectId);
  return listing?.workspaceProjectId ?? null;
}

export function getMarketplaceListingForWorkspaceProject(projectId: string): ProductionMarketplaceListing | null {
  return readState().listings.find((item) => item.workspaceProjectId === projectId) ?? null;
}

export function clearProductionMarketplaceListings(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(STORAGE_KEY);
  }
}
