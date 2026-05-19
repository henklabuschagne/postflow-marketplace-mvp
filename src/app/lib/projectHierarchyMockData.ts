import { Project, Deliverable, ProjectWithDeliverables, ProjectType } from '../types/project.types';

// Parent Projects (Series/Production Level)
const seedMockProjects: Project[] = [
  {
    id: 'project-1',
    name: 'Dark Waters',
    type: 'tv',
    status: 'active',
    description: 'Thriller TV series - Post-production',
    thumbnail: 'https://images.unsplash.com/photo-1626814026160-2237a95fc5a0?w=800&auto=format',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-03-01T14:30:00Z',
    deliverableTerminology: 'Episode',
    deliverableTerminologyPlural: 'Episodes',
    metadata: {
      clientName: 'Apex Studios',
      totalDuration: 480,
      totalEpisodes: 8,
      season: 'Season 1',
      productionCompany: 'PostFlow Productions',
    },
    totalDeliverables: 8,
    completedDeliverables: 3,
    teamMembers: [
      { userId: 'user-5', userName: 'Alex Kim', role: 'Editor', workflows: ['editing'] },
      { userId: 'user-6', userName: 'Jordan Lee', role: 'VFX Artist', workflows: ['vfx'] },
      { userId: 'user-7', userName: 'Taylor Reed', role: 'VFX Artist', workflows: ['vfx'] },
      { userId: 'user-9', userName: 'Marcus Johnson', role: 'Sound Designer', workflows: ['sound-design', 'adr'] },
      { userId: 'user-12', userName: 'Ethan Garcia', role: 'Colorist', workflows: ['color', 'qc'] },
      { userId: 'user-15', userName: 'Ava Moore', role: 'Client', workflows: [] },
    ],
  },
  {
    id: 'project-2',
    name: 'Night Runner',
    type: 'movie',
    status: 'active',
    description: 'Feature film - Multi-format release',
    thumbnail: 'https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=800&auto=format',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2024-02-01T09:00:00Z',
    updatedAt: '2024-03-02T11:15:00Z',
    deliverableTerminology: 'Deliverable',
    deliverableTerminologyPlural: 'Deliverables',
    metadata: {
      clientName: 'Meridian Pictures',
      totalDuration: 180,
      productionCompany: 'PostFlow Productions',
    },
    totalDeliverables: 4,
    completedDeliverables: 1,
    teamMembers: [
      { userId: 'user-5', userName: 'Alex Kim', role: 'Editor', workflows: ['editing'] },
      { userId: 'user-6', userName: 'Jordan Lee', role: 'VFX Artist', workflows: ['vfx'] },
      { userId: 'user-8', userName: 'Priya Patel', role: 'Colorist', workflows: ['color'] },
      { userId: 'user-9', userName: 'Marcus Johnson', role: 'Sound Designer', workflows: ['sound-design'] },
      { userId: 'user-3', userName: 'Emma Wilson', role: 'Client', workflows: [] },
      { userId: 'user-4', userName: 'David Brown', role: 'Viewer', workflows: [] },
    ],
  },
  {
    id: 'project-3',
    name: 'Summer Breeze - Visual Album',
    type: 'music',
    status: 'review',
    description: 'Visual album project',
    thumbnail: 'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=800&auto=format',
    organizationId: 'org-1',
    createdBy: 'user-2',
    createdAt: '2024-01-20T08:00:00Z',
    updatedAt: '2024-03-03T10:00:00Z',
    deliverableTerminology: 'Track',
    deliverableTerminologyPlural: 'Tracks',
    metadata: {
      clientName: 'Harmony Records',
      totalDuration: 120,
      productionCompany: 'PostFlow Productions',
    },
    totalDeliverables: 16,
    completedDeliverables: 12,
    teamMembers: [
      { userId: 'user-8', userName: 'Priya Patel', role: 'Colorist', workflows: ['color'] },
      { userId: 'user-10', userName: 'Sophie Anderson', role: 'Sound Designer', workflows: ['foley'] },
      { userId: 'user-11', userName: 'Isabella Martinez', role: 'Music Composer', workflows: ['music'] },
      { userId: 'user-12', userName: 'Ethan Garcia', role: 'Colorist', workflows: ['color'] },
      { userId: 'user-14', userName: 'Chris Taylor', role: 'Editor', workflows: ['editing'] },
    ],
  },
];

// ─── MVP Mock Persistence ────────────────────────────────────────────────
// The seed data remains the baseline. User-created mock projects and project
// edits/deletes are persisted in localStorage so the MVP demo behaves end-to-end
// across browser refreshes without introducing a backend or changing the project engine.
const PROJECTS_STORAGE_KEY = 'postflow:mvp:user-projects:v1';
const PROJECT_OVERRIDES_STORAGE_KEY = 'postflow:mvp:project-overrides:v1';
const DELETED_PROJECTS_STORAGE_KEY = 'postflow:mvp:deleted-project-ids:v1';

function canUseLocalStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function readJson<T>(key: string, fallback: T): T {
  if (!canUseLocalStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!canUseLocalStorage()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Mock persistence should never break the UI if storage is unavailable.
  }
}

const seedProjectIds = new Set(seedMockProjects.map((project) => project.id));

type ProjectOverrideMap = Record<string, Project>;

function getPersistedUserProjects(): Project[] {
  return readJson<Project[]>(PROJECTS_STORAGE_KEY, []);
}

function getPersistedProjectOverrides(): ProjectOverrideMap {
  return readJson<ProjectOverrideMap>(PROJECT_OVERRIDES_STORAGE_KEY, {});
}

function getDeletedProjectIds(): string[] {
  return readJson<string[]>(DELETED_PROJECTS_STORAGE_KEY, []);
}

function persistUserProjects(projects: Project[]): void {
  writeJson(PROJECTS_STORAGE_KEY, projects.filter((project) => !seedProjectIds.has(project.id)));
}

function persistProjectOverrides(overrides: ProjectOverrideMap): void {
  writeJson(PROJECT_OVERRIDES_STORAGE_KEY, overrides);
}

function persistDeletedProjectIds(projectIds: string[]): void {
  writeJson(DELETED_PROJECTS_STORAGE_KEY, Array.from(new Set(projectIds)));
}

function hydratePersistedProjects(): Project[] {
  const deletedIds = new Set(getDeletedProjectIds());
  const overrides = getPersistedProjectOverrides();
  const seeded = seedMockProjects
    .filter((project) => !deletedIds.has(project.id))
    .map((project) => overrides[project.id] ?? project);

  const userProjects = getPersistedUserProjects().filter((project) => !deletedIds.has(project.id));
  return [...seeded, ...userProjects];
}

export const mockProjects: Project[] = hydratePersistedProjects();

export function persistProjectSnapshot(project: Project): void {
  if (seedProjectIds.has(project.id)) {
    const overrides = getPersistedProjectOverrides();
    overrides[project.id] = project;
    persistProjectOverrides(overrides);
    return;
  }

  const userProjects = getPersistedUserProjects();
  const idx = userProjects.findIndex((existing) => existing.id === project.id);
  if (idx >= 0) {
    userProjects[idx] = project;
  } else {
    userProjects.push(project);
  }
  persistUserProjects(userProjects);
}

export function addProject(project: Project): void {
  const existingIndex = mockProjects.findIndex((existing) => existing.id === project.id);
  if (existingIndex >= 0) {
    mockProjects[existingIndex] = project;
  } else {
    mockProjects.push(project);
  }
  persistProjectSnapshot(project);
}

export function updateProjectInMock(projectId: string, updates: Partial<Project>): Project | undefined {
  const idx = mockProjects.findIndex((project) => project.id === projectId);
  if (idx === -1) return undefined;

  const updatedProject: Project = {
    ...mockProjects[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  mockProjects[idx] = updatedProject;
  persistProjectSnapshot(updatedProject);
  return updatedProject;
}

export function removeProjectFromMock(projectId: string): boolean {
  const idx = mockProjects.findIndex((project) => project.id === projectId);
  if (idx === -1) return false;

  mockProjects.splice(idx, 1);

  if (seedProjectIds.has(projectId)) {
    persistDeletedProjectIds([...getDeletedProjectIds(), projectId]);
    const overrides = getPersistedProjectOverrides();
    delete overrides[projectId];
    persistProjectOverrides(overrides);
  } else {
    persistUserProjects(getPersistedUserProjects().filter((project) => project.id !== projectId));
  }

  return true;
}

export function resetProjectMockPersistence(): void {
  if (!canUseLocalStorage()) return;
  window.localStorage.removeItem(PROJECTS_STORAGE_KEY);
  window.localStorage.removeItem(PROJECT_OVERRIDES_STORAGE_KEY);
  window.localStorage.removeItem(DELETED_PROJECTS_STORAGE_KEY);
  window.localStorage.removeItem(DELIVERABLES_STORAGE_KEY);
  window.localStorage.removeItem(DELIVERABLE_OVERRIDES_STORAGE_KEY);
  window.localStorage.removeItem(DELETED_DELIVERABLES_STORAGE_KEY);
}


// Deliverables (Episodes/Cuts/Tracks)
const seedMockDeliverables: Deliverable[] = [
  // Dark Waters Episodes
  {
    id: 'del-1',
    projectId: 'project-1',
    name: 'S1E01: The Descent',
    status: 'final',
    description: 'Season premiere - A coastal town faces an unexplained threat',
    thumbnail: 'https://images.unsplash.com/photo-1542605731-cf0169ad50e3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkYXJrJTIwaG9ycm9yJTIwc3VwZXJuYXR1cmFsfGVufDF8fHx8MTc3MjYwMDI2Mnww&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2024-01-16T10:00:00Z',
    updatedAt: '2024-02-28T16:00:00Z',
    lastUpdated: '2024-02-28T16:00:00Z',
    workflows: ['editing', 'color-grading', 'vfx', 'sound-design', 'music', 'qc'],
    metadata: {
      duration: 62,
      fps: 24,
      resolution: '4K',
      aspectRatio: '16:9',
      deliveryDate: '2024-03-15T00:00:00Z',
      episodeNumber: '1',
      seasonNumber: '1',
    },
    orderIndex: 1,
  },
  {
    id: 'del-2',
    projectId: 'project-1',
    name: 'S1E02: Beneath the Surface',
    status: 'review',
    description: 'The investigation deepens as the tide reveals secrets',
    thumbnail: 'https://images.unsplash.com/photo-1712777691122-8a10db0a78a2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkYXJrJTIwbXlzdGVyaW91cyUyMGZvZyUyMGZvcmVzdHxlbnwxfHx8fDE3NzI2MDAyNjV8MA&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2024-01-17T10:00:00Z',
    updatedAt: '2024-03-02T14:30:00Z',
    lastUpdated: '2024-03-02T14:30:00Z',
    workflows: ['editing', 'color-grading', 'vfx', 'sound-design'],
    metadata: {
      duration: 58,
      fps: 24,
      resolution: '4K',
      aspectRatio: '16:9',
      deliveryDate: '2024-03-15T00:00:00Z',
      episodeNumber: '2',
      seasonNumber: '1',
    },
    orderIndex: 2,
  },
  {
    id: 'del-3',
    projectId: 'project-1',
    name: 'S1E03: Riptide',
    status: 'active',
    description: 'The team uncovers a hidden network beneath the harbor',
    thumbnail: 'https://images.unsplash.com/photo-1615133878353-c2bc8b540b0b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhYmFuZG9uZWQlMjBidWlsZGluZyUyMGNyZWVweSUyMGRhcmt8ZW58MXx8fHwxNzcyNjAwMjY3fDA&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2024-01-18T10:00:00Z',
    updatedAt: '2024-03-03T09:00:00Z',
    lastUpdated: '2024-03-03T09:00:00Z',
    workflows: ['editing', 'vfx'],
    metadata: {
      duration: 65,
      fps: 24,
      resolution: '4K',
      aspectRatio: '16:9',
      deliveryDate: '2024-03-15T00:00:00Z',
      episodeNumber: '3',
      seasonNumber: '1',
    },
    orderIndex: 3,
  },
  {
    id: 'del-4',
    projectId: 'project-1',
    name: 'S1E04: The Abyss',
    status: 'active',
    description: 'A deep dive into the unknown',
    thumbnail: 'https://images.unsplash.com/photo-1603479717970-9bc84b12ad09?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx5b3VuZyUyMHBlb3BsZSUyMGZsYXNobGlnaHQlMjBuaWdodxlbnwxfHx8fDE3NzI2MDAyNzB8MA&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2024-01-19T10:00:00Z',
    updatedAt: '2024-03-03T09:00:00Z',
    lastUpdated: '2024-03-03T09:00:00Z',
    workflows: ['editing'],
    metadata: {
      duration: 60,
      fps: 24,
      resolution: '4K',
      aspectRatio: '16:9',
      deliveryDate: '2024-03-15T00:00:00Z',
      episodeNumber: '4',
      seasonNumber: '1',
    },
    orderIndex: 4,
  },

  // Night Runner Cuts
  {
    id: 'del-5',
    projectId: 'project-2',
    name: 'Theatrical Cut',
    status: 'final',
    description: 'Standard theatrical release version',
    thumbnail: 'https://images.unsplash.com/photo-1536895058696-a69b1c7ba34f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxiYXRtYW4lMjBnb3RoYW0lMjBjaXR5JTIwbmlnaHR8ZW58MXx8fHwxNzcyNjAwMjczfDA&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2024-02-02T09:00:00Z',
    updatedAt: '2024-03-01T18:00:00Z',
    lastUpdated: '2024-03-01T18:00:00Z',
    workflows: ['editing', 'color-grading', 'vfx', 'sound-design', 'music', 'qc', 'delivery'],
    metadata: {
      duration: 176,
      fps: 24,
      resolution: '4K',
      aspectRatio: '2.39:1',
      deliveryDate: '2024-03-20T00:00:00Z',
    },
    orderIndex: 1,
  },
  {
    id: 'del-6',
    projectId: 'project-2',
    name: 'IMAX Version',
    status: 'review',
    description: 'IMAX enhanced aspect ratio version',
    thumbnail: 'https://images.unsplash.com/photo-1761502479994-3a5e07ec243e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjaW5lbWElMjBpbWF4JTIwdGhlYXRlciUyMHNjcmVlbnxlbnwxfHx8fDE3NzI2MDAyNzV8MA&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2024-02-02T09:00:00Z',
    updatedAt: '2024-03-02T11:15:00Z',
    lastUpdated: '2024-03-02T11:15:00Z',
    workflows: ['editing', 'color-grading', 'vfx', 'sound-design'],
    metadata: {
      duration: 176,
      fps: 24,
      resolution: '4K',
      aspectRatio: '1.90:1',
      deliveryDate: '2024-03-20T00:00:00Z',
    },
    orderIndex: 2,
  },
  {
    id: 'del-7',
    projectId: 'project-2',
    name: 'Streaming Version',
    status: 'active',
    description: 'HBO Max exclusive version',
    thumbnail: 'https://images.unsplash.com/photo-1643208589891-ba2ed985fb5a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxzdHJlYW1pbmclMjBzZXJ2aWNlJTIwbGFwdG9wJTIwbW92aWV8ZW58MXx8fHwxNzcyNjAwMjc4fDA&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2024-02-02T09:00:00Z',
    updatedAt: '2024-03-03T10:30:00Z',
    lastUpdated: '2024-03-03T10:30:00Z',
    workflows: ['editing', 'color-grading'],
    metadata: {
      duration: 180,
      fps: 24,
      resolution: '4K',
      aspectRatio: '16:9',
      deliveryDate: '2024-04-01T00:00:00Z',
    },
    orderIndex: 3,
  },
  {
    id: 'del-8',
    projectId: 'project-2',
    name: 'Director\'s Cut',
    status: 'active',
    description: 'Extended director\'s cut for special release',
    thumbnail: 'https://images.unsplash.com/photo-1764581659081-af662e1db71c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmaWxtJTIwZGlyZWN0b3IlMjBtb3ZpZSUyMHByb2R1Y3Rpb258ZW58MXx8fHwxNzcyNjAwMjgwfDA&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2024-02-15T09:00:00Z',
    updatedAt: '2024-03-03T11:00:00Z',
    lastUpdated: '2024-03-03T11:00:00Z',
    workflows: ['editing'],
    metadata: {
      duration: 195,
      fps: 24,
      resolution: '4K',
      aspectRatio: '2.39:1',
      deliveryDate: '2024-05-01T00:00:00Z',
    },
    orderIndex: 4,
  },

  // Summer Breeze - Visual Album Tracks (showing first 4 of 16)
  {
    id: 'del-9',
    projectId: 'project-3',
    name: 'Track 01: Golden Hour',
    status: 'delivered',
    description: 'Album opener visual',
    thumbnail: 'https://images.unsplash.com/photo-1753017400823-be149536037c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxiZXlvbmNlJTIwY29uY2VydCUyMHBlcmZvcm1hbmNlJTIwc3RhZ2V8ZW58MXx8fHwxNzcyNjAwMjgzfDA&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-2',
    createdAt: '2024-01-21T08:00:00Z',
    updatedAt: '2024-02-25T16:00:00Z',
    lastUpdated: '2024-02-25T16:00:00Z',
    workflows: ['editing', 'color-grading', 'vfx', 'sound-design', 'qc', 'delivery'],
    metadata: {
      duration: 3.5,
      fps: 24,
      resolution: '4K',
      aspectRatio: '16:9',
      deliveryDate: '2024-02-25T00:00:00Z',
    },
    orderIndex: 1,
  },
  {
    id: 'del-10',
    projectId: 'project-3',
    name: 'Track 02: Coastline',
    status: 'delivered',
    description: 'Second track visual',
    thumbnail: 'https://images.unsplash.com/photo-1770777355107-2e7f51ad320a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmZW1hbGUlMjBzaW5nZXIlMjBnb2xkJTIwZ2xhbW91cnxlbnwxfHx8fDE3NzI2MDAyODZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-2',
    createdAt: '2024-01-21T08:00:00Z',
    updatedAt: '2024-02-26T16:00:00Z',
    lastUpdated: '2024-02-26T16:00:00Z',
    workflows: ['editing', 'color-grading', 'vfx', 'sound-design', 'qc', 'delivery'],
    metadata: {
      duration: 3.8,
      fps: 24,
      resolution: '4K',
      aspectRatio: '16:9',
      deliveryDate: '2024-02-26T00:00:00Z',
    },
    orderIndex: 2,
  },
  {
    id: 'del-11',
    projectId: 'project-3',
    name: 'Track 03: Neon Lights',
    status: 'review',
    description: 'High-concept VFX piece',
    thumbnail: 'https://images.unsplash.com/photo-1737401412772-3cc64f66accb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmdXR1cmlzdGljJTIwYWxpZW4lMjBzcGFjZXNoaXAlMjB2aXN1YWx8ZW58MXx8fHwxNzcyNjAwMjg4fDA&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-2',
    createdAt: '2024-01-21T08:00:00Z',
    updatedAt: '2024-03-02T14:00:00Z',
    lastUpdated: '2024-03-02T14:00:00Z',
    workflows: ['editing', 'color-grading', 'vfx'],
    metadata: {
      duration: 4.2,
      fps: 24,
      resolution: '4K',
      aspectRatio: '16:9',
      deliveryDate: '2024-03-10T00:00:00Z',
    },
    orderIndex: 3,
  },
  {
    id: 'del-12',
    projectId: 'project-3',
    name: 'Track 04: Midnight Drive',
    status: 'active',
    description: 'Performance-heavy visual',
    thumbnail: 'https://images.unsplash.com/photo-1768885510237-9238a40a4f93?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxkYW5jZSUyMHBlcmZvcm1hbmNlJTIwc2lsaG91dHRlJTIwbGlnaHRzxlbnwxfHx8fDE3NzI2MDAyOTF8MA&ixlib=rb-4.1.0&q=80&w=1080',
    organizationId: 'org-1',
    createdBy: 'user-2',
    createdAt: '2024-01-21T08:00:00Z',
    updatedAt: '2024-03-03T10:00:00Z',
    lastUpdated: '2024-03-03T10:00:00Z',
    workflows: ['editing', 'color-grading'],
    metadata: {
      duration: 3.7,
      fps: 24,
      resolution: '4K',
      aspectRatio: '16:9',
      deliveryDate: '2024-03-12T00:00:00Z',
    },
    orderIndex: 4,
  },
];


// ─── MVP Mock Deliverable Persistence ─────────────────────────────────────
// User-created starter deliverables are persisted separately from the seed
// deliverables. This keeps the seeded demo data stable while allowing tenant-
// created productions to remain usable after browser refreshes in mock mode.
const DELIVERABLES_STORAGE_KEY = 'postflow:mvp:user-deliverables:v1';
const DELIVERABLE_OVERRIDES_STORAGE_KEY = 'postflow:mvp:deliverable-overrides:v1';
const DELETED_DELIVERABLES_STORAGE_KEY = 'postflow:mvp:deleted-deliverable-ids:v1';

const seedDeliverableIds = new Set(seedMockDeliverables.map((deliverable) => deliverable.id));
type DeliverableOverrideMap = Record<string, Deliverable>;

function getPersistedUserDeliverables(): Deliverable[] {
  return readJson<Deliverable[]>(DELIVERABLES_STORAGE_KEY, []);
}

function getPersistedDeliverableOverrides(): DeliverableOverrideMap {
  return readJson<DeliverableOverrideMap>(DELIVERABLE_OVERRIDES_STORAGE_KEY, {});
}

function getDeletedDeliverableIds(): string[] {
  return readJson<string[]>(DELETED_DELIVERABLES_STORAGE_KEY, []);
}

function persistUserDeliverables(deliverables: Deliverable[]): void {
  writeJson(DELIVERABLES_STORAGE_KEY, deliverables.filter((deliverable) => !seedDeliverableIds.has(deliverable.id)));
}

function persistDeliverableOverrides(overrides: DeliverableOverrideMap): void {
  writeJson(DELIVERABLE_OVERRIDES_STORAGE_KEY, overrides);
}

function persistDeletedDeliverableIds(deliverableIds: string[]): void {
  writeJson(DELETED_DELIVERABLES_STORAGE_KEY, Array.from(new Set(deliverableIds)));
}

function hydratePersistedDeliverables(): Deliverable[] {
  const deletedIds = new Set(getDeletedDeliverableIds());
  const overrides = getPersistedDeliverableOverrides();
  const seeded = seedMockDeliverables
    .filter((deliverable) => !deletedIds.has(deliverable.id))
    .map((deliverable) => overrides[deliverable.id] ?? deliverable);

  const userDeliverables = getPersistedUserDeliverables().filter((deliverable) => !deletedIds.has(deliverable.id));
  return [...seeded, ...userDeliverables];
}

export const mockDeliverables: Deliverable[] = hydratePersistedDeliverables();

export function persistDeliverableSnapshot(deliverable: Deliverable): void {
  if (seedDeliverableIds.has(deliverable.id)) {
    const overrides = getPersistedDeliverableOverrides();
    overrides[deliverable.id] = deliverable;
    persistDeliverableOverrides(overrides);
    return;
  }

  const userDeliverables = getPersistedUserDeliverables();
  const idx = userDeliverables.findIndex((existing) => existing.id === deliverable.id);
  if (idx >= 0) {
    userDeliverables[idx] = deliverable;
  } else {
    userDeliverables.push(deliverable);
  }
  persistUserDeliverables(userDeliverables);
}

export function addDeliverableToMock(deliverable: Deliverable): void {
  const existingIndex = mockDeliverables.findIndex((existing) => existing.id === deliverable.id);
  if (existingIndex >= 0) {
    mockDeliverables[existingIndex] = deliverable;
  } else {
    mockDeliverables.push(deliverable);
  }
  persistDeliverableSnapshot(deliverable);
}

export function updateDeliverableInMock(deliverableId: string, updates: Partial<Deliverable>): Deliverable | undefined {
  const idx = mockDeliverables.findIndex((deliverable) => deliverable.id === deliverableId);
  if (idx === -1) return undefined;

  const updatedDeliverable: Deliverable = {
    ...mockDeliverables[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
    lastUpdated: new Date().toISOString(),
  };
  mockDeliverables[idx] = updatedDeliverable;
  persistDeliverableSnapshot(updatedDeliverable);
  return updatedDeliverable;
}

export function removeDeliverableFromMock(deliverableId: string): boolean {
  const idx = mockDeliverables.findIndex((deliverable) => deliverable.id === deliverableId);
  if (idx === -1) return false;

  mockDeliverables.splice(idx, 1);

  if (seedDeliverableIds.has(deliverableId)) {
    persistDeletedDeliverableIds([...getDeletedDeliverableIds(), deliverableId]);
    const overrides = getPersistedDeliverableOverrides();
    delete overrides[deliverableId];
    persistDeliverableOverrides(overrides);
  } else {
    persistUserDeliverables(getPersistedUserDeliverables().filter((deliverable) => deliverable.id !== deliverableId));
  }

  return true;
}

// Helper function to get deliverables for a specific project
export function getDeliverablesByProjectId(projectId: string): Deliverable[] {
  return mockDeliverables.filter(d => d.projectId === projectId).sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
}

// Helper function to get project with deliverables
export function getProjectWithDeliverables(projectId: string): ProjectWithDeliverables | undefined {
  const project = mockProjects.find(p => p.id === projectId);
  if (!project) return undefined;
  
  return {
    ...project,
    deliverables: getDeliverablesByProjectId(projectId),
  };
}

// Helper function to get all projects with their deliverables
export function getAllProjectsWithDeliverables(): ProjectWithDeliverables[] {
  return mockProjects.map(project => ({
    ...project,
    deliverables: getDeliverablesByProjectId(project.id),
  }));
}

// ────────────────────────────────────────────────────────────────────
// MVP mock staffing bridge
// ────────────────────────────────────────────────────────────────────
// Marketplace application-to-staffing is persisted separately from the
// production/project engine. When an offer is staffed, this bridge adds the
// matched mock user to the project's teamMembers collection so existing RBAC
// and project membership checks can see the assignment.

export type ProjectTeamAccessMember = {
  projectId: string;
  userId: string;
  userName: string;
  role: string;
  workflows: string[];
  source?: 'marketplace-application' | 'manual';
  applicationId?: string;
};

const MVP_PROJECT_TEAM_ACCESS_KEY = 'postflow:mvp:project-team-access:v1';

function readPersistedProjectTeamAccess(): ProjectTeamAccessMember[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(MVP_PROJECT_TEAM_ACCESS_KEY);
    return raw ? JSON.parse(raw) as ProjectTeamAccessMember[] : [];
  } catch {
    return [];
  }
}

function writePersistedProjectTeamAccess(members: ProjectTeamAccessMember[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MVP_PROJECT_TEAM_ACCESS_KEY, JSON.stringify(members));
  } catch {
    // Mock mode only: ignore localStorage write failures.
  }
}

function applyProjectTeamAccess(member: ProjectTeamAccessMember): boolean {
  const project = mockProjects.find((item) => item.id === member.projectId);
  if (!project) return false;

  const existingMembers = project.teamMembers ?? [];
  const alreadyExists = existingMembers.some((existing: any) => existing.userId === member.userId);
  if (alreadyExists) return true;

  project.teamMembers = [
    ...existingMembers,
    {
      userId: member.userId,
      userName: member.userName,
      role: member.role,
      workflows: member.workflows,
    },
  ];
  persistProjectSnapshot(project);
  return true;
}

export function addProjectTeamAccessMember(member: ProjectTeamAccessMember): boolean {
  const applied = applyProjectTeamAccess(member);
  if (!applied) return false;

  const persisted = readPersistedProjectTeamAccess();
  const withoutDuplicate = persisted.filter((item) => !(item.projectId === member.projectId && item.userId === member.userId));
  writePersistedProjectTeamAccess([...withoutDuplicate, member]);
  return true;
}

export function hydratePersistedProjectTeamAccess(): void {
  readPersistedProjectTeamAccess().forEach(applyProjectTeamAccess);
}

hydratePersistedProjectTeamAccess();
