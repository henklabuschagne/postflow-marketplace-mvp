import { User } from './mockData';

export const DEMO_AUTH_STORAGE_KEYS = {
  profileOverrides: 'postflow:mvp:profile-overrides:v1',
  registeredUsers: 'postflow:mvp:registered-users:v1',
} as const;

export type DemoProfileUpdate = Partial<Pick<User, 'name' | 'avatar'>>;

type ProfileOverrideMap = Record<string, DemoProfileUpdate>;

type StoredRegisteredUser = User & {
  password: string;
  orgName?: string;
  selectedTier?: string;
  source?: 'signup' | 'marketplace-staffing';
  staffedProjectIds?: string[];
};

type RegisteredUserMap = Record<string, StoredRegisteredUser>;

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn(`Failed to read mock auth storage key ${key}`, error);
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Failed to write mock auth storage key ${key}`, error);
  }
}

export function normalizeDemoEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function applyProfileOverride(user: User): User {
  const overrides = safeReadJson<ProfileOverrideMap>(DEMO_AUTH_STORAGE_KEYS.profileOverrides, {});
  const override = overrides[user.id];
  return override ? { ...user, ...override } : user;
}

export function saveProfileOverride(user: User, updates: DemoProfileUpdate): User {
  const overrides = safeReadJson<ProfileOverrideMap>(DEMO_AUTH_STORAGE_KEYS.profileOverrides, {});
  const cleanUpdates: DemoProfileUpdate = {};

  if (typeof updates.name === 'string' && updates.name.trim()) {
    cleanUpdates.name = updates.name.trim();
  }

  if (typeof updates.avatar === 'string') {
    cleanUpdates.avatar = updates.avatar.trim();
  }

  overrides[user.id] = {
    ...(overrides[user.id] || {}),
    ...cleanUpdates,
  };

  safeWriteJson(DEMO_AUTH_STORAGE_KEYS.profileOverrides, overrides);
  return applyProfileOverride({ ...user, ...cleanUpdates });
}

export function getRegisteredUserByEmail(email: string): StoredRegisteredUser | undefined {
  const registeredUsers = safeReadJson<RegisteredUserMap>(DEMO_AUTH_STORAGE_KEYS.registeredUsers, {});
  const user = registeredUsers[normalizeDemoEmail(email)];
  return user ? ({ ...applyProfileOverride(user), password: user.password, orgName: user.orgName, selectedTier: user.selectedTier } as StoredRegisteredUser) : undefined;
}

export function getAllRegisteredUsers(): User[] {
  const registeredUsers = safeReadJson<RegisteredUserMap>(DEMO_AUTH_STORAGE_KEYS.registeredUsers, {});
  return Object.values(registeredUsers).map(user => applyProfileOverride(user));
}


export const STAFFED_APPLICANT_DEFAULT_PASSWORD = 'demo123';

function sanitizeRole(role: string): User['role'] {
  const value = role.toLowerCase();
  if (value.includes('color')) return 'Colorist' as User['role'];
  if (value.includes('vfx') || value.includes('visual effects') || value.includes('composit')) return 'VFX Artist' as User['role'];
  if (value.includes('sound') || value.includes('mix') || value.includes('adr') || value.includes('foley')) return 'Sound Designer' as User['role'];
  if (value.includes('music') || value.includes('composer') || value.includes('score')) return 'Music Composer' as User['role'];
  if (value.includes('edit') || value.includes('editorial')) return 'Editor' as User['role'];
  return 'Editor' as User['role'];
}

function uniqueArray(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean)));
}

export function getOrCreateStaffedApplicantUser(data: {
  email: string;
  name: string;
  roleTitle: string;
  organizationId?: string;
  workflows?: string[];
  projectId?: string;
}): { user: User; password: string; created: boolean } {
  const email = normalizeDemoEmail(data.email);
  const registeredUsers = safeReadJson<RegisteredUserMap>(DEMO_AUTH_STORAGE_KEYS.registeredUsers, {});
  const existing = registeredUsers[email];

  if (existing) {
    const projectIds = uniqueArray([...(existing.staffedProjectIds ?? []), data.projectId ?? '']);
    const workflows = uniqueArray([...(existing.workflows ?? []), ...(data.workflows ?? [])]);
    registeredUsers[email] = {
      ...existing,
      name: existing.name || data.name,
      role: existing.role || sanitizeRole(data.roleTitle),
      organizationId: existing.organizationId || data.organizationId || 'org-1',
      workflows,
      staffedProjectIds: projectIds,
      source: existing.source ?? 'marketplace-staffing',
    };
    safeWriteJson(DEMO_AUTH_STORAGE_KEYS.registeredUsers, registeredUsers);
    const { password: _password, ...safeUser } = registeredUsers[email] as any;
    return { user: applyProfileOverride(safeUser), password: existing.password, created: false };
  }

  const safeName = data.name.trim() || email.split('@')[0] || 'Marketplace Talent';
  const now = new Date().toISOString();
  const user: StoredRegisteredUser = {
    id: `marketplace-user-${Date.now()}`,
    email,
    name: safeName,
    role: sanitizeRole(data.roleTitle),
    organizationId: data.organizationId || 'org-1',
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(safeName)}`,
    createdAt: now,
    workflows: uniqueArray(data.workflows ?? []),
    password: STAFFED_APPLICANT_DEFAULT_PASSWORD,
    orgName: 'Marketplace Staffed Talent',
    selectedTier: 'staffed-talent',
    source: 'marketplace-staffing',
    staffedProjectIds: data.projectId ? [data.projectId] : [],
  };

  registeredUsers[email] = user;
  safeWriteJson(DEMO_AUTH_STORAGE_KEYS.registeredUsers, registeredUsers);
  const { password: _password, ...safeUser } = user as any;
  return { user: applyProfileOverride(safeUser), password: STAFFED_APPLICANT_DEFAULT_PASSWORD, created: true };
}

export function createRegisteredUser(data: {
  email: string;
  password: string;
  name?: string;
  orgName?: string;
  selectedTier?: string;
}): StoredRegisteredUser {
  const email = normalizeDemoEmail(data.email);
  const registeredUsers = safeReadJson<RegisteredUserMap>(DEMO_AUTH_STORAGE_KEYS.registeredUsers, {});

  if (registeredUsers[email]) {
    throw new Error('A mock account already exists for this email.');
  }

  const safeName = data.name?.trim() || data.orgName?.trim() || email.split('@')[0] || 'New Production Admin';
  const now = new Date().toISOString();
  const user: StoredRegisteredUser = {
    id: `mock-user-${Date.now()}`,
    email,
    name: safeName,
    role: 'Admin',
    organizationId: `mock-org-${Date.now()}`,
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(safeName)}`,
    createdAt: now,
    workflows: ['editing', 'color', 'vfx', 'sound-design', 'music', 'adr', 'foley', 'subtitles', 'qc', 'delivery'],
    password: data.password,
    orgName: data.orgName,
    selectedTier: data.selectedTier,
    source: 'signup',
  };

  registeredUsers[email] = user;
  safeWriteJson(DEMO_AUTH_STORAGE_KEYS.registeredUsers, registeredUsers);
  return user;
}

export function assertDemoPassword(email: string, password: string): void {
  if (password !== 'demo123') {
    throw new Error(`Invalid demo password for ${email}. Use demo123.`);
  }
}
