// Mock Users - maps demo login emails to proper role-differentiated users
// This file is the SINGLE SOURCE OF TRUTH for demo login accounts.
// All demo emails from LoginForm.tsx map to users here with correct roles.

import { User } from './mockData';
import { applyProfileOverride, getAllRegisteredUsers, normalizeDemoEmail } from './demoAuthPersistence';

/**
 * Demo login accounts keyed by email.
 * Each user has a unique role so RBAC can be tested properly.
 */
const demoUsers: Record<string, User> = {
  // ── Platform-level ────────────────────────────────────
  'superadmin@postflow.com': {
    id: 'user-superadmin',
    email: 'superadmin@postflow.com',
    name: 'Rachel Torres',
    role: 'SuperAdmin',
    organizationId: 'org-1',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Rachel',
    createdAt: '2024-01-01T00:00:00Z',
    workflows: ['editing', 'color', 'vfx', 'sound-design', 'music', 'adr', 'foley', 'subtitles', 'qc', 'delivery'],
  },

  // ── Organization-level ────────────────────────────────
  'admin@postflow.com': {
    id: 'user-admin',
    email: 'admin@postflow.com',
    name: 'Michael Rodriguez',
    role: 'Admin',
    organizationId: 'org-1',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Michael',
    createdAt: '2024-01-10T00:00:00Z',
    workflows: ['editing', 'color', 'vfx', 'sound-design', 'music', 'adr', 'foley', 'subtitles', 'qc', 'delivery'],
  },

  // ── Project-level ─────────────────────────────────────
  'producer@postflow.com': {
    id: 'user-1',
    email: 'producer@postflow.com',
    name: 'Sarah Chen',
    role: 'Producer',
    organizationId: 'org-1',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
    createdAt: '2024-01-15T00:00:00Z',
    workflows: ['editing', 'color', 'vfx', 'sound-design', 'music', 'adr', 'foley', 'subtitles', 'qc', 'delivery'],
  },

  // ── Team members (workflow-specific) ──────────────────
  'editor@postflow.com': {
    id: 'user-5',
    email: 'editor@postflow.com',
    name: 'Alex Kim',
    role: 'Editor',
    organizationId: 'org-1',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
    createdAt: '2024-01-17T00:00:00Z',
    workflows: ['editing'],
  },

  'colorist@postflow.com': {
    id: 'user-8',
    email: 'colorist@postflow.com',
    name: 'Priya Patel',
    role: 'Colorist',
    organizationId: 'org-1',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Priya',
    createdAt: '2024-01-18T00:00:00Z',
    workflows: ['color'],
  },

  'vfx@postflow.com': {
    id: 'user-6',
    email: 'vfx@postflow.com',
    name: 'Jordan Lee',
    role: 'VFX Artist',
    organizationId: 'org-1',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan',
    createdAt: '2024-01-17T00:00:00Z',
    workflows: ['vfx'],
  },

  'sound@postflow.com': {
    id: 'user-9',
    email: 'sound@postflow.com',
    name: 'Marcus Johnson',
    role: 'Sound Designer',
    organizationId: 'org-1',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marcus',
    createdAt: '2024-01-19T00:00:00Z',
    workflows: ['sound-design', 'adr', 'foley'],
  },

  'music@postflow.com': {
    id: 'user-11',
    email: 'music@postflow.com',
    name: 'Isabella Martinez',
    role: 'Music Composer',
    organizationId: 'org-1',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Isabella',
    createdAt: '2024-01-20T00:00:00Z',
    workflows: ['music'],
  },

  // ── External / Limited access ─────────────────────────
  'client@studio.com': {
    id: 'user-3',
    email: 'client@studio.com',
    name: 'Emma Wilson',
    role: 'Client',
    organizationId: 'org-1',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Emma',
    createdAt: '2024-01-16T00:00:00Z',
    workflows: [],
  },

  'viewer@postflow.com': {
    id: 'user-4',
    email: 'viewer@postflow.com',
    name: 'David Brown',
    role: 'Viewer',
    organizationId: 'org-1',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=David',
    createdAt: '2024-01-16T00:00:00Z',
    workflows: [],
  },
};

/**
 * Look up a user by email address (case-insensitive).
 * Returns undefined if no matching demo user is found.
 */
export function getUserByEmail(email: string): User | undefined {
  const user = demoUsers[normalizeDemoEmail(email)];
  return user ? applyProfileOverride(user) : undefined;
}

/**
 * Get all demo users (useful for team lists, etc.)
 */
export function getAllDemoUsers(): User[] {
  return [...Object.values(demoUsers).map(user => applyProfileOverride(user)), ...getAllRegisteredUsers()];
}
