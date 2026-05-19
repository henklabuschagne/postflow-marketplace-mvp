import { MOCK_COMMERCIAL_PROJECTS, MOCK_TALENT } from './commercialMockData';
import { CommercialProject, CommercialRole, TalentProfile, TalentReview } from '../types/commercial.types';
import { listProductionMarketplaceListings } from './newProductionMarketplaceBridgeService';

/**
 * Public commercial-page data boundary.
 *
 * This is still a mock-backed service, but public pages now use this file as
 * the only boundary for marketplace/discovery/talent reads and lightweight demo
 * interactions. Replacing this with API calls later should not require page
 * rewrites.
 */

export const PUBLIC_COMMERCIAL_WRITE_ACTIONS_ENABLED = true;

const STORAGE_KEY = 'postflow.publicMarketplace.mockState.v2';

export type MarketplaceApplicationStatus = 'submitted' | 'shortlisted' | 'interview' | 'offer' | 'declined';

export type MockApplication = {
  id: string;
  roleId: string;
  projectId: string;
  roleTitle: string;
  projectTitle: string;
  candidateName: string;
  candidateEmail: string;
  coverLetter: string;
  portfolioUrl: string;
  compensationPreference: 'listed' | 'fixed' | 'points' | 'hybrid';
  proposedFee?: string;
  proposedPoints?: string;
  availabilityWindow: string;
  status: MarketplaceApplicationStatus;
  producerNotes?: string;
  createdAt: string;
  updatedAt: string;
};

type MockTalentInquiry = {
  id: string;
  talentId: string;
  projectTitle: string;
  message: string;
  createdAt: string;
};

type MockPublicState = {
  applications: MockApplication[];
  inquiries: MockTalentInquiry[];
  bookmarks: string[];
  trailerPlays: string[];
  sharedProfiles: string[];
  talentReviews: Record<string, TalentReview[]>;
};

export type MarketplaceProjectFilters = {
  search?: string;
  studio?: string | null;
  genre?: string | null;
  stage?: CommercialProject['stage'] | 'all' | null;
  budgetBand?: CommercialProject['budgetBand'] | 'all' | null;
  openOnly?: boolean;
};

export type TalentFilters = {
  search?: string;
  department?: string | null;
  location?: string | null;
  availability?: TalentProfile['availability'] | 'all' | null;
};

export type LandingStats = {
  projectsHiring: number;
  verifiedTalent: number;
  openRoles: number;
  averageRating: string;
};

export type CommunityList = {
  id: string;
  title: string;
  count: number;
  author: string;
  projectIds: string[];
};

export type JournalUpdate = {
  id: string;
  date: string;
  type: string;
  content: string;
  image?: string;
};

const fallbackState: MockPublicState = {
  applications: [],
  inquiries: [],
  bookmarks: [],
  trailerPlays: [],
  sharedProfiles: [],
  talentReviews: {},
};

const SEEDED_MARKETPLACE_APPLICATIONS: MockApplication[] = [
  {
    id: 'seed-app-1',
    projectId: 'c-proj-1',
    projectTitle: 'Neon Shadows',
    roleId: 'c-role-1',
    roleTitle: 'Colorist',
    candidateName: 'Priya Patel',
    candidateEmail: 'priya.color@example.com',
    coverLetter: 'I can lead the festival grade and maintain the cyber-noir look across the theatrical and streaming versions.',
    portfolioUrl: 'https://vimeo.com/priya-color/reel',
    compensationPreference: 'hybrid',
    proposedFee: '$4,500',
    proposedPoints: '28 participation points',
    availabilityWindow: 'Available from 27 May for a 3-week grade window',
    status: 'shortlisted',
    producerNotes: 'Strong grade reel. Review availability against final color lock.',
    createdAt: '2026-05-08T09:30:00.000Z',
    updatedAt: '2026-05-12T14:10:00.000Z',
  },
  {
    id: 'seed-app-2',
    projectId: 'c-proj-1',
    projectTitle: 'Neon Shadows',
    roleId: 'c-role-2',
    roleTitle: 'Sound Designer',
    candidateName: 'Marcus Johnson',
    candidateEmail: 'marcus.sound@example.com',
    coverLetter: 'I can build the sonic identity around neon street beds, interior drones, and festival-ready 5.1 stems.',
    portfolioUrl: 'https://soundcloud.com/marcus-johnson/reel',
    compensationPreference: 'points',
    proposedPoints: '36 participation points',
    availabilityWindow: 'Part-time for sound design, full week for final mix prep',
    status: 'interview',
    producerNotes: 'Invite to discuss mix schedule and deliverable stems.',
    createdAt: '2026-05-09T11:15:00.000Z',
    updatedAt: '2026-05-13T08:45:00.000Z',
  },
  {
    id: 'seed-app-3',
    projectId: 'c-proj-3',
    projectTitle: 'Midnight Heist',
    roleId: 'c-role-6',
    roleTitle: 'VFX Supervisor',
    candidateName: 'Jordan Lee',
    candidateEmail: 'jordan.vfx@example.com',
    coverLetter: 'I can supervise the casino previs, screen inserts, cleanup, and delivery review pipeline.',
    portfolioUrl: 'https://jordan-vfx.example.com',
    compensationPreference: 'fixed',
    proposedFee: '$8,000',
    availabilityWindow: 'Available immediately for previs and weekly shot reviews',
    status: 'offer',
    producerNotes: 'Offer terms drafted. Waiting for candidate confirmation.',
    createdAt: '2026-05-05T10:00:00.000Z',
    updatedAt: '2026-05-14T16:20:00.000Z',
  },
  {
    id: 'seed-app-4',
    projectId: 'c-proj-5',
    projectTitle: 'Glass Orchard',
    roleId: 'c-role-8',
    roleTitle: 'Production Designer',
    candidateName: 'Cameron Williamson',
    candidateEmail: 'cameron.design@example.com',
    coverLetter: 'I can define the greenhouse world, concept pack, set treatment, and texture references for the pitch short.',
    portfolioUrl: 'https://cameron-design.example.com',
    compensationPreference: 'hybrid',
    proposedFee: '$2,500',
    proposedPoints: '18 participation points',
    availabilityWindow: 'Available for a 10-day concept sprint',
    status: 'submitted',
    producerNotes: 'Awaiting producer review.',
    createdAt: '2026-05-15T12:00:00.000Z',
    updatedAt: '2026-05-15T12:00:00.000Z',
  },
];

function normaliseApplication(application: Partial<MockApplication>): MockApplication {
  const createdAt = application.createdAt ?? new Date().toISOString();
  return {
    id: application.id ?? `mock-app-${Date.now()}`,
    roleId: application.roleId ?? 'unknown-role',
    projectId: application.projectId ?? 'unknown-project',
    roleTitle: application.roleTitle ?? 'Production role',
    projectTitle: application.projectTitle ?? 'Untitled production',
    candidateName: application.candidateName ?? 'Demo Applicant',
    candidateEmail: application.candidateEmail ?? 'demo@applicant.local',
    coverLetter: application.coverLetter ?? '',
    portfolioUrl: application.portfolioUrl ?? '',
    compensationPreference: application.compensationPreference ?? 'listed',
    proposedFee: application.proposedFee,
    proposedPoints: application.proposedPoints,
    availabilityWindow: application.availabilityWindow ?? 'Availability to be confirmed',
    status: application.status ?? 'submitted',
    producerNotes: application.producerNotes,
    createdAt,
    updatedAt: application.updatedAt ?? createdAt,
  };
}


function readState(): MockPublicState {
  if (typeof window === 'undefined') return fallbackState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...fallbackState };
    return { ...fallbackState, ...JSON.parse(raw) };
  } catch {
    return { ...fallbackState };
  }
}

function writeState(updater: (state: MockPublicState) => MockPublicState): MockPublicState {
  const nextState = updater(readState());
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  }
  return nextState;
}

const normalise = (value: string | null | undefined) => value?.trim().toLowerCase() ?? '';


function listAllMarketplaceProjects(): CommercialProject[] {
  const generatedListings = listProductionMarketplaceListings();
  const existingIds = new Set(generatedListings.map((project) => project.id));
  return [
    ...generatedListings,
    ...MOCK_COMMERCIAL_PROJECTS.filter((project) => !existingIds.has(project.id)),
  ];
}

function projectMatchesSearch(project: CommercialProject, search?: string): boolean {
  const term = normalise(search);
  if (!term) return true;

  const searchableText = [
    project.title,
    project.synopsis,
    project.format,
    project.stage,
    project.budgetBand,
    project.studioName,
    project.location,
    project.productionWindow,
    project.targetDelivery,
    ...(project.communityTags ?? []),
    ...project.genre,
    ...project.openRoles.flatMap((role) => [role.title, role.department, role.compensationMode, ...role.requirements]),
  ].join(' ');

  return searchableText.toLowerCase().includes(term);
}

function projectMatchesStudio(project: CommercialProject, studio?: string | null): boolean {
  if (!studio || studio === 'All Studios') return true;
  return project.studioName === studio;
}

function projectMatchesGenre(project: CommercialProject, genre?: string | null): boolean {
  if (!genre) return true;
  return project.genre.some((projectGenre) => projectGenre.toLowerCase() === genre.toLowerCase());
}

function projectMatchesStage(project: CommercialProject, stage?: MarketplaceProjectFilters['stage']): boolean {
  if (!stage || stage === 'all') return true;
  return project.stage === stage;
}

function projectMatchesBudget(project: CommercialProject, budgetBand?: MarketplaceProjectFilters['budgetBand']): boolean {
  if (!budgetBand || budgetBand === 'all') return true;
  return project.budgetBand === budgetBand;
}

function talentMatchesSearch(talent: TalentProfile, search?: string): boolean {
  const term = normalise(search);
  if (!term) return true;

  const searchableText = [
    talent.name,
    talent.role,
    talent.department,
    talent.bio,
    talent.location,
    talent.dayRate,
    ...talent.skills,
    ...talent.verifiedCredits.flatMap((credit) => [credit.projectTitle, credit.role, String(credit.year)]),
  ].join(' ');

  return searchableText.toLowerCase().includes(term);
}

function talentMatchesDepartment(talent: TalentProfile, department?: string | null): boolean {
  if (!department || department === 'all talent') return true;

  const aliases: Record<string, string[]> = {
    editorial: ['editorial', 'editor'],
    camera: ['camera', 'dop', 'director of photography'],
    cast: ['cast', 'actor'],
    sound: ['sound'],
    vfx: ['vfx'],
    color: ['color', 'colorist'],
    'art dept': ['art', 'graphics', 'production designer'],
    music: ['music', 'composer'],
  };

  const allowedTerms = aliases[department] ?? [department];
  const profileText = `${talent.department} ${talent.role}`.toLowerCase();
  return allowedTerms.some((term) => profileText.includes(term));
}

function talentMatchesLocation(talent: TalentProfile, location?: string | null): boolean {
  if (!location || location === 'All Locations') return true;
  return normalise(talent.location).includes(normalise(location));
}

function talentMatchesAvailability(talent: TalentProfile, availability?: TalentFilters['availability']): boolean {
  if (!availability || availability === 'all') return true;
  return talent.availability === availability;
}

function buildExtendedTalentList(): TalentProfile[] {
  const extraTalent: TalentProfile[] = [
    {
      ...MOCK_TALENT[0],
      id: 'demo-talent-gaffer-robert-fox',
      userId: 'demo-user-robert-fox',
      name: 'Robert Fox',
      role: 'Gaffer',
      department: 'other',
      avatarUrl: 'https://i.pravatar.cc/150?u=10',
      location: 'Los Angeles, US',
      skills: ['Lighting Design', 'Grip Team Leadership', 'LED Volume', 'Commercials'],
      verifiedCredits: [
        { id: 'vc-rf-1', projectId: 'c-proj-3', projectTitle: 'Midnight Heist', role: 'Gaffer', year: 2026 },
      ],
    },
    {
      ...MOCK_TALENT[0],
      id: 'demo-talent-dop-jane-cooper',
      userId: 'demo-user-jane-cooper',
      name: 'Jane Cooper',
      role: 'Director of Photography',
      department: 'other',
      avatarUrl: 'https://i.pravatar.cc/150?u=11',
      location: 'London, UK',
      skills: ['ARRI', 'Lens Tests', 'On-set Supervision', 'Low-light Cinematography'],
      verifiedCredits: [
        { id: 'vc-jc-1', projectId: 'c-proj-8', projectTitle: 'Glass Orchestra', role: 'Director of Photography', year: 2026 },
      ],
    },
    {
      ...MOCK_TALENT[5],
      id: 'demo-talent-designer-cameron-williamson',
      userId: 'demo-user-cameron-williamson',
      name: 'Cameron Williamson',
      role: 'Production Designer',
      department: 'graphics',
      avatarUrl: 'https://i.pravatar.cc/150?u=12',
      location: 'Remote / Berlin',
      skills: ['World Building', 'Set Design', 'Concept Art', 'Art Direction'],
    },
    {
      ...MOCK_TALENT[3],
      id: 'demo-talent-vfx-esther-howard',
      userId: 'demo-user-esther-howard',
      name: 'Esther Howard',
      role: 'VFX Artist',
      department: 'vfx',
      avatarUrl: 'https://i.pravatar.cc/150?u=13',
      location: 'Remote / Toronto',
      skills: ['Nuke', 'Compositing', 'Cleanup', 'Particle Effects'],
    },
  ];

  return [...MOCK_TALENT, ...extraTalent];
}

const JOURNAL_UPDATES: Record<string, JournalUpdate[]> = {
  'c-proj-1': [
    {
      id: 'up-1',
      date: '2026-04-18',
      type: 'Production',
      content: 'Principal photography completed in Tokyo. Rough cut assembly is now moving into editorial review.',
      image: 'https://images.unsplash.com/photo-1542204111-970c92695d1d?q=80&w=400&auto=format&fit=crop',
    },
    {
      id: 'up-2',
      date: '2026-04-10',
      type: 'Announcement',
      content: 'The team locked its PostFlow participation waterfall and opened color and sound roles for the festival cut.',
    },
  ],
  'c-proj-3': [
    {
      id: 'up-3',
      date: '2026-05-02',
      type: 'Casting',
      content: 'The heist crew table read is complete and the production team is moving into casino previs.',
      image: 'https://images.unsplash.com/photo-1596838132731-3301c3fd4317?q=80&w=400&auto=format&fit=crop',
    },
    {
      id: 'up-4',
      date: '2026-04-22',
      type: 'Hiring',
      content: 'VFX supervision and assistant editorial roles are open for the streaming pitch package.',
    },
  ],
  'c-proj-5': [
    {
      id: 'up-5',
      date: '2026-04-28',
      type: 'Development',
      content: 'The art team published the first environment test for the greenhouse sequence.',
      image: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?q=80&w=400&auto=format&fit=crop',
    },
  ],
};

const COMMUNITY_LISTS: CommunityList[] = [
  { id: 'list-1', title: 'Best Indie Sci-Fi 2026', count: 12, author: 'Alex Reed', projectIds: ['c-proj-1', 'c-proj-5'] },
  { id: 'list-2', title: 'Cyberpunk Aesthetic', count: 8, author: 'NeonVibe', projectIds: ['c-proj-1'] },
  { id: 'list-3', title: 'Award Winning Shorts', count: 15, author: 'PF Curators', projectIds: ['c-proj-8', 'c-proj-2'] },
  { id: 'list-4', title: 'Rising Documentary Filmmakers', count: 10, author: 'StudioHub', projectIds: ['c-proj-2', 'c-proj-4', 'c-proj-6'] },
];

function withSubmittedReviews(talent: TalentProfile): TalentProfile {
  const submitted = readState().talentReviews[talent.id] ?? [];
  return {
    ...talent,
    reviews: [...(talent.reviews ?? []), ...submitted],
  };
}

export const publicMarketplaceService = {
  listMarketplaceProjects(filters: MarketplaceProjectFilters = {}): CommercialProject[] {
    return listAllMarketplaceProjects().filter((project) => {
      const matchesOpenState = filters.openOnly ? project.openRoles.length > 0 : true;
      return (
        matchesOpenState &&
        projectMatchesSearch(project, filters.search) &&
        projectMatchesStudio(project, filters.studio) &&
        projectMatchesGenre(project, filters.genre) &&
        projectMatchesStage(project, filters.stage) &&
        projectMatchesBudget(project, filters.budgetBand)
      );
    });
  },

  listDiscoveryProjects(): CommercialProject[] {
    return listAllMarketplaceProjects();
  },

  getFeaturedLandingProjects(): CommercialProject[] {
    return listAllMarketplaceProjects().filter((project) => ['c-proj-1', 'c-proj-3', 'c-proj-6'].includes(project.id) || project.id.startsWith('c-mvp-')).slice(0, 4);
  },

  listTalent(filters: TalentFilters = {}): TalentProfile[] {
    return buildExtendedTalentList()
      .map(withSubmittedReviews)
      .filter((talent) => (
        talentMatchesSearch(talent, filters.search) &&
        talentMatchesDepartment(talent, filters.department) &&
        talentMatchesLocation(talent, filters.location) &&
        talentMatchesAvailability(talent, filters.availability)
      ));
  },

  getTalentProfile(talentId: string | undefined): TalentProfile | null {
    if (!talentId) return null;
    const talent = buildExtendedTalentList().find((item) => item.id === talentId);
    return talent ? withSubmittedReviews(talent) : null;
  },

  listStudios(): string[] {
    return Array.from(new Set(listAllMarketplaceProjects().map((project) => project.studioName).filter(Boolean) as string[])).sort();
  },

  listGenres(): string[] {
    return Array.from(new Set(listAllMarketplaceProjects().flatMap((project) => project.genre))).sort();
  },

  listTalentLocations(): string[] {
    return Array.from(new Set(buildExtendedTalentList().map((talent) => talent.location).filter(Boolean) as string[])).sort();
  },

  getLandingStats(): LandingStats {
    const allProjects = listAllMarketplaceProjects();
    const projectsHiring = allProjects.filter((project) => project.openRoles.length > 0).length;
    const openRoles = allProjects.reduce((sum, project) => sum + project.openRoles.filter((role) => role.status === 'open').length, 0);
    const ratings = allProjects.map((project) => project.rating).filter(Boolean) as number[];
    const averageRating = (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1);
    return {
      projectsHiring,
      verifiedTalent: buildExtendedTalentList().length,
      openRoles,
      averageRating,
    };
  },

  listCommunityLists(): CommunityList[] {
    return COMMUNITY_LISTS;
  },

  getProjectJournal(projectId: string): JournalUpdate[] {
    return JOURNAL_UPDATES[projectId] ?? (projectId.startsWith('c-mvp-') ? [
      {
        id: `${projectId}-published`,
        date: new Date().toISOString().slice(0, 10),
        type: 'Marketplace',
        content: 'This listing was published from a newly created production workspace. Applications can be reviewed and staffed back into the internal production in mock mode.',
      },
    ] : []);
  },

  getBookmarkedProjectIds(): string[] {
    return readState().bookmarks;
  },

  toggleProjectBookmark(projectId: string): boolean {
    const next = writeState((state) => {
      const exists = state.bookmarks.includes(projectId);
      return {
        ...state,
        bookmarks: exists ? state.bookmarks.filter((id) => id !== projectId) : [...state.bookmarks, projectId],
      };
    });
    return next.bookmarks.includes(projectId);
  },

  recordTrailerPlayback(projectId: string): void {
    writeState((state) => ({
      ...state,
      trailerPlays: [...state.trailerPlays, projectId],
    }));
  },

  shareTalentProfile(talentId: string): string {
    writeState((state) => ({
      ...state,
      sharedProfiles: Array.from(new Set([...state.sharedProfiles, talentId])),
    }));
    return typeof window !== 'undefined' ? `${window.location.origin}/talent/${talentId}` : `/talent/${talentId}`;
  },

  listMarketplaceApplications(projectId?: string): MockApplication[] {
    const submitted = readState().applications.map(normaliseApplication);
    const applications = [...SEEDED_MARKETPLACE_APPLICATIONS, ...submitted];
    return projectId ? applications.filter((application) => application.projectId === projectId) : applications;
  },

  getApplicationPipelineSummary(projectId?: string): Record<MarketplaceApplicationStatus, number> {
    const initial: Record<MarketplaceApplicationStatus, number> = {
      submitted: 0,
      shortlisted: 0,
      interview: 0,
      offer: 0,
      declined: 0,
    };

    return this.listMarketplaceApplications(projectId).reduce((summary, application) => ({
      ...summary,
      [application.status]: summary[application.status] + 1,
    }), initial);
  },

  submitMarketplaceApplication(input: {
    role: CommercialRole;
    project: CommercialProject;
    candidateName: string;
    candidateEmail: string;
    coverLetter: string;
    portfolioUrl: string;
    compensationPreference: MockApplication['compensationPreference'];
    proposedFee?: string;
    proposedPoints?: string;
    availabilityWindow: string;
  }): MockApplication {
    const now = new Date().toISOString();
    const application: MockApplication = {
      id: `mock-app-${Date.now()}`,
      roleId: input.role.id,
      projectId: input.project.id,
      roleTitle: input.role.title,
      projectTitle: input.project.title,
      candidateName: input.candidateName,
      candidateEmail: input.candidateEmail,
      coverLetter: input.coverLetter,
      portfolioUrl: input.portfolioUrl,
      compensationPreference: input.compensationPreference,
      proposedFee: input.proposedFee,
      proposedPoints: input.proposedPoints,
      availabilityWindow: input.availabilityWindow,
      status: 'submitted',
      producerNotes: 'New application waiting for producer review.',
      createdAt: now,
      updatedAt: now,
    };
    writeState((state) => ({ ...state, applications: [...state.applications, application] }));
    return application;
  },

  createTalentInquiry(input: { talent: TalentProfile; projectTitle: string; message: string }): MockTalentInquiry {
    const inquiry: MockTalentInquiry = {
      id: `mock-inquiry-${Date.now()}`,
      talentId: input.talent.id,
      projectTitle: input.projectTitle,
      message: input.message,
      createdAt: new Date().toISOString(),
    };
    writeState((state) => ({ ...state, inquiries: [...state.inquiries, inquiry] }));
    return inquiry;
  },

  submitTalentReview(talentId: string, input: { reviewerName: string; reviewerTitle: string; rating: number; comment: string }): TalentReview {
    const review: TalentReview = {
      id: `mock-review-${Date.now()}`,
      ...input,
    };
    writeState((state) => ({
      ...state,
      talentReviews: {
        ...state.talentReviews,
        [talentId]: [...(state.talentReviews[talentId] ?? []), review],
      },
    }));
    return review;
  },
};
