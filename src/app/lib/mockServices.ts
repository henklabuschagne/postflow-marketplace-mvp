// Mock service layer - easily swappable with real API later
import { Project, User, Organization, Comment, mockProjects, mockUser, mockOrganization, mockComments } from './mockData';
import { getUserByEmail } from './mockUsers';
import { applyProfileOverride, assertDemoPassword, createRegisteredUser, getRegisteredUserByEmail, normalizeDemoEmail } from './demoAuthPersistence';
import { mockDeliverables, getDeliverablesByProjectId } from './projectHierarchyMockData';
import type { Deliverable } from '../types/project.types';

// Simulate API delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Mock Auth Service
export const mockAuthService = {
  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    await delay(500);
    
    console.log('mockAuthService.login - email:', email);
    
    const normalizedEmail = normalizeDemoEmail(email);

    // Try seeded demo users first. Demo accounts all use demo123.
    const demoUser = getUserByEmail(normalizedEmail);
    console.log('mockAuthService.login - found demo user:', demoUser);
    if (demoUser) {
      assertDemoPassword(normalizedEmail, password);
      return {
        user: applyProfileOverride(demoUser),
        token: 'mock-jwt-token-12345',
      };
    }

    // Then try user-created mock accounts from the signup flow.
    const registeredUser = getRegisteredUserByEmail(normalizedEmail);
    if (registeredUser) {
      if (registeredUser.password !== password) {
        throw new Error('Invalid password for mock account.');
      }
      const { password: _password, ...safeUser } = registeredUser as any;
      return {
        user: applyProfileOverride(safeUser),
        token: 'mock-jwt-token-12345',
      };
    }

    // MVP fix: never silently fall back to the default producer user.
    throw new Error(`No mock account found for ${normalizedEmail}. Use a demo account or create a mock signup account.`);
  },

  async logout(): Promise<void> {
    await delay(200);
  },

  async getCurrentUser(): Promise<User> {
    await delay(300);
    return mockUser;
  },

  async register(data: any): Promise<{ user: User; token: string }> {
    await delay(500);
    const existingDemoUser = getUserByEmail(data.email);
    if (existingDemoUser) {
      throw new Error('A seeded demo account already exists for this email. Use that demo login instead.');
    }

    const user = createRegisteredUser({
      email: data.email,
      password: data.password,
      name: data.name || data.orgName,
      orgName: data.orgName,
      selectedTier: data.selectedTier,
    });
    const { password: _password, ...safeUser } = user as any;
    return {
      user: applyProfileOverride(safeUser),
      token: 'mock-jwt-token-12345',
    };
  },
};

// Mock Project Service
export const mockProjectService = {
  async getAll(): Promise<Project[]> {
    await delay(400);
    return mockProjects;
  },

  async getById(id: string): Promise<Project> {
    await delay(300);
    const project = mockProjects.find(p => p.id === id);
    if (!project) throw new Error('Project not found');
    return project;
  },

  async create(data: Partial<Project>): Promise<Project> {
    await delay(600);
    const newProject: Project = {
      id: `proj-${Date.now()}`,
      name: data.name || 'Untitled Project',
      description: data.description || '',
      projectType: data.projectType || 'movie',
      status: 'active',
      organizationId: mockUser.organizationId,
      createdBy: mockUser.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      progress: 0,
      storageProvider: data.storageProvider,
      storageConnectionId: data.storageConnectionId,
    };
    mockProjects.push(newProject);
    return newProject;
  },

  async update(id: string, data: Partial<Project>): Promise<Project> {
    await delay(400);
    const index = mockProjects.findIndex(p => p.id === id);
    if (index === -1) throw new Error('Project not found');
    mockProjects[index] = { ...mockProjects[index], ...data, updatedAt: new Date().toISOString() };
    return mockProjects[index];
  },

  async delete(id: string): Promise<void> {
    await delay(400);
    const index = mockProjects.findIndex(p => p.id === id);
    if (index !== -1) {
      mockProjects.splice(index, 1);
    }
  },
};

// Mock Comment Service
export const mockCommentService = {
  async getByProject(projectId: string): Promise<Comment[]> {
    await delay(300);
    return mockComments.filter(c => c.projectId === projectId);
  },

  async getByWorkflow(projectId: string, workflowType: string): Promise<Comment[]> {
    await delay(300);
    return mockComments.filter(c => c.projectId === projectId && c.workflowType === workflowType);
  },

  async create(data: Partial<Comment>): Promise<Comment> {
    await delay(400);
    const newComment: Comment = {
      id: `comment-${Date.now()}`,
      projectId: data.projectId!,
      workflowType: data.workflowType!,
      userId: mockUser.id,
      userName: mockUser.name,
      userAvatar: mockUser.avatar,
      content: data.content!,
      timecode: data.timecode!,
      timestamp: data.timestamp!,
      createdAt: new Date().toISOString(),
      mentions: data.mentions || [],
      isResolved: false,
    };
    mockComments.push(newComment);
    return newComment;
  },

  async resolve(id: string): Promise<Comment> {
    await delay(300);
    const comment = mockComments.find(c => c.id === id);
    if (!comment) throw new Error('Comment not found');
    comment.isResolved = true;
    return comment;
  },

  async delete(id: string): Promise<void> {
    await delay(300);
    const index = mockComments.findIndex(c => c.id === id);
    if (index !== -1) {
      mockComments.splice(index, 1);
    }
  },
};

// Mock Organization Service
export const mockOrganizationService = {
  async getCurrent(): Promise<Organization> {
    await delay(300);
    return mockOrganization;
  },

  async update(data: Partial<Organization>): Promise<Organization> {
    await delay(400);
    Object.assign(mockOrganization, data);
    return mockOrganization;
  },

  async getMembers(): Promise<User[]> {
    await delay(300);
    return [mockUser]; // In real app, return all org members
  },
};

// Mock Storage Service
export const mockStorageService = {
  async getProviders(): Promise<string[]> {
    await delay(200);
    return ['dropbox', 'google-drive', 'frame-io', 'aws-s3', 'local', 'smb'];
  },

  async connectProvider(provider: string): Promise<{ connectionId: string; authUrl?: string }> {
    await delay(500);
    // In real app, this would redirect to OAuth flow
    return {
      connectionId: `conn-${Date.now()}`,
      authUrl: provider === 'local' ? undefined : `https://oauth.${provider}.com/authorize`,
    };
  },

  async browseFiles(connectionId: string, path: string): Promise<any[]> {
    await delay(400);
    // Return mock file structure
    return [
      { id: '1', name: 'DKR_v1_Master.mov', type: 'file', size: '15.2 GB', path: '/DKR_v1_Master.mov' },
      { id: '2', name: 'DKR_v2_Color.mov', type: 'file', size: '15.4 GB', path: '/DKR_v2_Color.mov' },
      { id: '3', name: 'DKR_Audio_Mix_v3.wav', type: 'file', size: '2.1 GB', path: '/DKR_Audio_Mix_v3.wav' },
    ];
  },

  async linkFiles(projectId: string, connectionId: string, filePaths: string[]): Promise<void> {
    await delay(500);
    // In real app, store file links in database
    console.log('Files linked:', { projectId, connectionId, filePaths });
  },
};

// Mock Notification Service
export const mockNotificationService = {
  async getUnread(): Promise<any[]> {
    await delay(200);
    return [
      { id: '1', type: 'comment', message: 'Sarah Chen commented on your project', createdAt: new Date().toISOString() },
      { id: '2', type: 'mention', message: 'Mike Johnson mentioned you', createdAt: new Date().toISOString() },
      { id: '3', type: 'approval', message: 'Project approved', createdAt: new Date().toISOString() },
    ];
  },

  async markAsRead(id: string): Promise<void> {
    await delay(200);
  },

  async markAllAsRead(): Promise<void> {
    await delay(300);
  },
};

// Mock Deliverable Service
export const mockDeliverableService = {
  async getAll(): Promise<Deliverable[]> {
    await delay(400);
    return mockDeliverables;
  },

  async getById(id: string): Promise<Deliverable> {
    await delay(300);
    const deliverable = mockDeliverables.find(d => d.id === id);
    if (!deliverable) throw new Error('Deliverable not found');
    return deliverable;
  },

  async getByProjectId(projectId: string): Promise<Deliverable[]> {
    await delay(300);
    return getDeliverablesByProjectId(projectId);
  },

  async create(data: Partial<Deliverable>): Promise<Deliverable> {
    await delay(600);
    const newDeliverable: Deliverable = {
      id: `del-${Date.now()}`,
      projectId: data.projectId!,
      name: data.name || 'Untitled Deliverable',
      status: 'active',
      organizationId: mockUser.organizationId,
      createdBy: mockUser.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      workflows: data.workflows || [],
      metadata: data.metadata,
      orderIndex: data.orderIndex || 0,
    };
    mockDeliverables.push(newDeliverable);
    return newDeliverable;
  },

  async update(id: string, data: Partial<Deliverable>): Promise<Deliverable> {
    await delay(400);
    const index = mockDeliverables.findIndex(d => d.id === id);
    if (index === -1) throw new Error('Deliverable not found');
    mockDeliverables[index] = { 
      ...mockDeliverables[index], 
      ...data, 
      updatedAt: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    };
    return mockDeliverables[index];
  },

  async delete(id: string): Promise<void> {
    await delay(400);
    const index = mockDeliverables.findIndex(d => d.id === id);
    if (index !== -1) {
      mockDeliverables.splice(index, 1);
    }
  },
};

// Export all services
export const mockServices = {
  auth: mockAuthService,
  project: mockProjectService,
  comment: mockCommentService,
  organization: mockOrganizationService,
  storage: mockStorageService,
  notification: mockNotificationService,
  deliverable: mockDeliverableService,
};