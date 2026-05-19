// Multi-organization mock data for SuperAdmin
import { Organization, User, Project } from './mockData';

export const allOrganizations: Organization[] = [
  {
    id: 'org-1',
    name: 'Apex Post Studios',
    subscriptionTier: 'professional',
    ownerId: 'user-1',
    createdAt: '2024-01-15T00:00:00Z',
    website: 'https://www.apexpost.com',
    memberCount: 50,
    projectCount: 6,
    storageUsed: '2.4 TB',
  },
  {
    id: 'org-2',
    name: 'Meridian Pictures',
    subscriptionTier: 'enterprise',
    ownerId: 'user-wb-1',
    createdAt: '2023-08-10T00:00:00Z',
    website: 'https://www.meridianpictures.com',
    memberCount: 120,
    projectCount: 15,
    storageUsed: '8.2 TB',
  },
  {
    id: 'org-3',
    name: 'Prism Visual Media',
    subscriptionTier: 'professional',
    ownerId: 'user-sony-1',
    createdAt: '2023-11-20T00:00:00Z',
    website: 'https://www.prismvisual.com',
    memberCount: 85,
    projectCount: 12,
    storageUsed: '5.8 TB',
  },
  {
    id: 'org-4',
    name: 'Horizon Entertainment',
    subscriptionTier: 'enterprise',
    ownerId: 'user-uni-1',
    createdAt: '2023-05-05T00:00:00Z',
    website: 'https://www.horizonent.com',
    memberCount: 200,
    projectCount: 25,
    storageUsed: '12.5 TB',
  },
  {
    id: 'org-5',
    name: 'Lantern Films Co.',
    subscriptionTier: 'starter',
    ownerId: 'user-indie-1',
    createdAt: '2024-03-01T00:00:00Z',
    website: 'https://www.lanternfilms.com',
    memberCount: 8,
    projectCount: 3,
    storageUsed: '450 GB',
  },
];

export const allUsers: User[] = [
  // Apex Post Studios
  { id: 'user-1', email: 'owner@apexpost.com', name: 'Alex Anderson', role: 'Admin', organizationId: 'org-1', avatar: 'AA', createdAt: '2024-01-15T00:00:00Z', workflows: ['Editing', 'Color', 'VFX'] },
  { id: 'user-2', email: 'sarah.chen@apexpost.com', name: 'Sarah Chen', role: 'Producer', organizationId: 'org-1', avatar: 'SC', createdAt: '2024-02-01T00:00:00Z', workflows: ['Editing', 'QC', 'Delivery'] },
  { id: 'user-3', email: 'mike.johnson@apexpost.com', name: 'Mike Johnson', role: 'Editor', organizationId: 'org-1', avatar: 'MJ', createdAt: '2024-02-15T00:00:00Z', workflows: ['Editing'] },
  { id: 'user-4', email: 'emma.davis@apexpost.com', name: 'Emma Davis', role: 'Colorist', organizationId: 'org-1', avatar: 'ED', createdAt: '2024-03-01T00:00:00Z', workflows: ['Color'] },
  { id: 'user-5', email: 'client@apexpost.com', name: 'James Client', role: 'Client', organizationId: 'org-1', avatar: 'JC', createdAt: '2024-03-10T00:00:00Z', workflows: [] },
  
  // Meridian Pictures
  { id: 'user-wb-1', email: 'owner@meridianpictures.com', name: 'Diana Morgan', role: 'Admin', organizationId: 'org-2', avatar: 'DM', createdAt: '2023-08-10T00:00:00Z', workflows: ['VFX', 'Editing', 'Color'] },
  { id: 'user-wb-2', email: 'ben.walker@meridianpictures.com', name: 'Ben Walker', role: 'Editor', organizationId: 'org-2', avatar: 'BW', createdAt: '2023-08-15T00:00:00Z', workflows: ['Editing'] },
  { id: 'user-wb-3', email: 'carl.kim@meridianpictures.com', name: 'Carl Kim', role: 'VFX Artist', organizationId: 'org-2', avatar: 'CK', createdAt: '2023-09-01T00:00:00Z', workflows: ['VFX'] },
  { id: 'user-wb-4', email: 'brett.alvarez@meridianpictures.com', name: 'Brett Alvarez', role: 'Sound Designer', organizationId: 'org-2', avatar: 'BA', createdAt: '2023-09-15T00:00:00Z', workflows: ['Sound', 'ADR', 'Foley'] },
  
  // Prism Visual Media
  { id: 'user-sony-1', email: 'owner@prismvisual.com', name: 'Patrick Park', role: 'Admin', organizationId: 'org-3', avatar: 'PP', createdAt: '2023-11-20T00:00:00Z', workflows: ['Editing', 'VFX', 'Subtitles'] },
  { id: 'user-sony-2', email: 'max.moreno@prismvisual.com', name: 'Max Moreno', role: 'VFX Artist', organizationId: 'org-3', avatar: 'MM', createdAt: '2023-12-01T00:00:00Z', workflows: ['VFX'] },
  { id: 'user-sony-3', email: 'grace.song@prismvisual.com', name: 'Grace Song', role: 'Colorist', organizationId: 'org-3', avatar: 'GS', createdAt: '2023-12-10T00:00:00Z', workflows: ['Color'] },
  
  // Horizon Entertainment
  { id: 'user-uni-1', email: 'owner@horizonent.com', name: 'Stefan Silva', role: 'Admin', organizationId: 'org-4', avatar: 'SS', createdAt: '2023-05-05T00:00:00Z', workflows: ['Editing', 'Sound', 'Music'] },
  { id: 'user-uni-2', email: 'charlie.price@horizonent.com', name: 'Charlie Price', role: 'Producer', organizationId: 'org-4', avatar: 'CP', createdAt: '2023-05-15T00:00:00Z', workflows: ['QC', 'Delivery'] },
  { id: 'user-uni-3', email: 'brenda.dale@horizonent.com', name: 'Brenda Dale', role: 'Music Composer', organizationId: 'org-4', avatar: 'BD', createdAt: '2023-06-01T00:00:00Z', workflows: ['Music'] },
  
  // Lantern Films
  { id: 'user-indie-1', email: 'owner@lanternfilms.com', name: 'Sara Castillo', role: 'Admin', organizationId: 'org-5', avatar: 'SC', createdAt: '2024-03-01T00:00:00Z', workflows: ['Editing', 'Color'] },
  { id: 'user-indie-2', email: 'will.ashton@lanternfilms.com', name: 'Will Ashton', role: 'Editor', organizationId: 'org-5', avatar: 'WA', createdAt: '2024-03-05T00:00:00Z', workflows: ['Editing'] },
  
  // Admin user
  { id: 'user-admin-1', email: 'admin@postflow.com', name: 'Sam Rodriguez', role: 'Admin', organizationId: 'org-1', avatar: 'SR', createdAt: '2023-01-01T00:00:00Z', workflows: ['Editing', 'Color', 'VFX', 'Sound'] },
];

export const allProjects: Project[] = [
  // Apex Post Studios projects
  {
    id: 'proj-001',
    name: 'Night Runner',
    description: 'Feature film - Post-production',
    projectType: 'movie',
    status: 'active',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2025-12-01T00:00:00Z',
    updatedAt: '2026-01-19T10:30:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=400&h=300&fit=crop',
    progress: 65,
    storageProvider: 'google-drive',
  },
  {
    id: 'proj-002',
    name: 'Summer Breeze - Music Video',
    description: 'Music Video',
    projectType: 'music',
    status: 'active',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2026-01-10T00:00:00Z',
    updatedAt: '2026-01-19T14:15:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&h=300&fit=crop',
    progress: 85,
    storageProvider: 'google-drive',
  },
  {
    id: 'proj-003',
    name: 'Tech Startup Ad Campaign',
    description: 'Commercial',
    projectType: 'movie',
    status: 'active',
    organizationId: 'org-1',
    createdBy: 'user-1',
    createdAt: '2026-01-05T00:00:00Z',
    updatedAt: '2026-01-19T09:00:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1574267432644-f304a6d45363?w=400&h=300&fit=crop',
    progress: 100,
    storageProvider: 'dropbox',
  },
  
  // Meridian Pictures projects
  {
    id: 'proj-wb-1',
    name: 'Crimson Horizon',
    description: 'Action Thriller Feature',
    projectType: 'movie',
    status: 'active',
    organizationId: 'org-2',
    createdBy: 'user-wb-2',
    createdAt: '2024-09-01T00:00:00Z',
    updatedAt: '2024-11-22T10:00:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=400&h=300&fit=crop',
    progress: 73,
    storageProvider: 'dropbox',
  },
  {
    id: 'proj-wb-2',
    name: 'Solar Flare',
    description: 'Sci-Fi Epic',
    projectType: 'movie',
    status: 'review',
    organizationId: 'org-2',
    createdBy: 'user-wb-3',
    createdAt: '2024-08-15T00:00:00Z',
    updatedAt: '2024-11-20T15:30:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1516259762381-22954d7d3ad2?w=400&h=300&fit=crop',
    progress: 88,
    storageProvider: 'aws-s3',
  },
  {
    id: 'proj-wb-3',
    name: 'The Catalyst',
    description: 'Sci-Fi TV Series',
    projectType: 'tv',
    status: 'active',
    organizationId: 'org-2',
    createdBy: 'user-wb-4',
    createdAt: '2024-07-01T00:00:00Z',
    updatedAt: '2024-11-18T12:00:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=400&h=300&fit=crop',
    progress: 55,
    storageProvider: 'frame-io',
  },
  
  // Prism Visual Media projects
  {
    id: 'proj-sony-1',
    name: 'Fracture Point',
    description: 'Animated Feature',
    projectType: 'movie',
    status: 'active',
    organizationId: 'org-3',
    createdBy: 'user-sony-1',
    createdAt: '2024-06-10T00:00:00Z',
    updatedAt: '2024-11-21T14:20:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1635805737707-575885ab0820?w=400&h=300&fit=crop',
    progress: 62,
    storageProvider: 'google-drive',
  },
  {
    id: 'proj-sony-2',
    name: 'Shadow Protocol',
    description: 'Spy Thriller',
    projectType: 'movie',
    status: 'final',
    organizationId: 'org-3',
    createdBy: 'user-sony-2',
    createdAt: '2024-05-01T00:00:00Z',
    updatedAt: '2024-11-15T16:00:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1542204165-65bf26472b9b?w=400&h=300&fit=crop',
    progress: 97,
    storageProvider: 'dropbox',
  },
  
  // Horizon Entertainment projects
  {
    id: 'proj-uni-1',
    name: 'Terraform',
    description: 'Adventure Epic',
    projectType: 'movie',
    status: 'delivered',
    organizationId: 'org-4',
    createdBy: 'user-uni-2',
    createdAt: '2024-01-10T00:00:00Z',
    updatedAt: '2024-10-20T18:00:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1564760055775-d63b17a55c44?w=400&h=300&fit=crop',
    progress: 100,
    storageProvider: 'aws-s3',
  },
  {
    id: 'proj-uni-2',
    name: 'Velocity',
    description: 'High-Octane Action',
    projectType: 'movie',
    status: 'active',
    organizationId: 'org-4',
    createdBy: 'user-uni-3',
    createdAt: '2024-08-05T00:00:00Z',
    updatedAt: '2024-11-19T11:45:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=400&h=300&fit=crop',
    progress: 45,
    storageProvider: 'frame-io',
  },
  
  // Lantern Films projects
  {
    id: 'proj-indie-1',
    name: 'Moonlight Sonata',
    description: 'Indie Drama',
    projectType: 'movie',
    status: 'active',
    organizationId: 'org-5',
    createdBy: 'user-indie-1',
    createdAt: '2024-09-01T00:00:00Z',
    updatedAt: '2024-11-20T09:00:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400&h=300&fit=crop',
    progress: 38,
    storageProvider: 'google-drive',
  },
  {
    id: 'proj-indie-2',
    name: 'The Last Summer',
    description: 'Coming of Age Story',
    projectType: 'movie',
    status: 'review',
    organizationId: 'org-5',
    createdBy: 'user-indie-2',
    createdAt: '2024-07-15T00:00:00Z',
    updatedAt: '2024-11-18T13:30:00Z',
    thumbnailUrl: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=400&h=300&fit=crop',
    progress: 82,
    storageProvider: 'dropbox',
  },
];

// Helper functions to get org-specific data
export function getOrgProjects(orgId: string): Project[] {
  return allProjects.filter(p => p.organizationId === orgId);
}

export function getOrgUsers(orgId: string): User[] {
  return allUsers.filter(u => u.organizationId === orgId);
}

export function getOrgById(orgId: string): Organization | undefined {
  return allOrganizations.find(o => o.id === orgId);
}