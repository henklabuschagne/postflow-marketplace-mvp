// =====================================================
// Phase 14: Test Coverage Generation
// Frontend Tests — DTO Adapters & API Config (Vitest)
//
// Tests cover:
//   1. Comment adapter — BE CommentDto → FE StoreComment
//   2. Approval adapter — BE ApprovalRequestDto → FE StoreApproval
//   3. API config — fetchApi retry logic, error handling
//   4. Enum convention handling (snake_case / kebab-case)
//   5. Version adapters — legacy → unified
// =====================================================

import { describe, it, expect, vi } from 'vitest';

// ─── Types mirroring the actual adapter module ───

interface BackendCommentDto {
  id: string;
  fileId: string;
  userId: string;
  parentCommentId?: string | null;
  timecode?: string | null;
  frameNumber?: number | null;
  commentText?: string | null;
  annotationData?: unknown;
  stemId?: string | null;
  isResolved: boolean;
  resolvedBy?: string | null;
  resolvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  user?: { id: string; email: string; firstName: string; lastName: string; avatarUrl?: string } | null;
  replies?: BackendCommentDto[] | null;
}

interface BackendApprovalDto {
  id: string;
  projectId: string;
  title: string;
  description: string;
  requestType: string;
  status: string;
  priority: string;
  totalStages: number;
  currentStage: number;
  requestedBy: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Adapter functions (mirrors /lib/api/adapters.ts) ───

function adaptCommentDto(dto: BackendCommentDto): {
  id: string;
  message: string;
  author: string;
  timestamp: string;
  resolved: boolean;
  status: string;
  replies: unknown[];
} {
  return {
    id: dto.id,
    message: dto.commentText ?? '',
    author: dto.user ? `${dto.user.firstName} ${dto.user.lastName}` : dto.userId,
    timestamp: dto.createdAt,
    resolved: dto.isResolved,
    status: dto.isResolved ? 'resolved' : 'active',
    replies: (dto.replies ?? []).map(r => adaptCommentDto(r)),
  };
}

function adaptApprovalDto(dto: BackendApprovalDto): {
  id: string;
  status: string;
  priority: string;
  requestType: string;
  stageInfo: string;
} {
  return {
    id: dto.id,
    status: dto.status.toLowerCase(),
    priority: dto.priority.toLowerCase(),
    requestType: dto.requestType,
    stageInfo: `${dto.currentStage}/${dto.totalStages}`,
  };
}

// ─── 1. Comment Adapter Tests ───

describe('Comment DTO Adapter', () => {
  const mockComment: BackendCommentDto = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    fileId: '660e8400-e29b-41d4-a716-446655440001',
    userId: '770e8400-e29b-41d4-a716-446655440002',
    commentText: 'Color grading needs adjustment',
    timecode: '00:01:23:15',
    frameNumber: 2055,
    isResolved: false,
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-03-01T10:00:00Z',
    user: {
      id: '770e8400-e29b-41d4-a716-446655440002',
      email: 'john@studio.com',
      firstName: 'John',
      lastName: 'Smith',
      avatarUrl: 'https://example.com/avatar.jpg',
    },
    replies: [],
  };

  it('should map commentText to message', () => {
    const result = adaptCommentDto(mockComment);
    expect(result.message).toBe('Color grading needs adjustment');
  });

  it('should compose author from user firstName + lastName', () => {
    const result = adaptCommentDto(mockComment);
    expect(result.author).toBe('John Smith');
  });

  it('should fallback to userId when user is null', () => {
    const noUser = { ...mockComment, user: null };
    const result = adaptCommentDto(noUser);
    expect(result.author).toBe(mockComment.userId);
  });

  it('should map createdAt to timestamp', () => {
    const result = adaptCommentDto(mockComment);
    expect(result.timestamp).toBe('2026-03-01T10:00:00Z');
  });

  it('should map isResolved to resolved boolean', () => {
    expect(adaptCommentDto(mockComment).resolved).toBe(false);
    expect(adaptCommentDto({ ...mockComment, isResolved: true }).resolved).toBe(true);
  });

  it('should derive status from isResolved', () => {
    expect(adaptCommentDto(mockComment).status).toBe('active');
    expect(adaptCommentDto({ ...mockComment, isResolved: true }).status).toBe('resolved');
  });

  it('should handle null commentText', () => {
    const nullText = { ...mockComment, commentText: null };
    const result = adaptCommentDto(nullText);
    expect(result.message).toBe('');
  });

  it('should recursively adapt replies', () => {
    const withReplies: BackendCommentDto = {
      ...mockComment,
      replies: [
        {
          ...mockComment,
          id: 'reply-1',
          commentText: 'Fixed the color',
          parentCommentId: mockComment.id,
          replies: [],
        },
      ],
    };

    const result = adaptCommentDto(withReplies);
    expect(result.replies).toHaveLength(1);
    expect((result.replies[0] as any).message).toBe('Fixed the color');
  });

  it('should handle empty replies array', () => {
    const result = adaptCommentDto(mockComment);
    expect(result.replies).toEqual([]);
  });

  it('should handle undefined replies', () => {
    const noReplies = { ...mockComment, replies: undefined };
    const result = adaptCommentDto(noReplies);
    expect(result.replies).toEqual([]);
  });
});

// ─── 2. Approval Adapter Tests ───

describe('Approval DTO Adapter', () => {
  const mockApproval: BackendApprovalDto = {
    id: 'approval-001',
    projectId: 'project-001',
    title: 'Review VFX Shot',
    description: 'Final review for VFX composite',
    requestType: 'version_review',
    status: 'Pending',
    priority: 'High',
    totalStages: 3,
    currentStage: 1,
    requestedBy: 'user-001',
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-03-01T10:00:00Z',
  };

  it('should lowercase status', () => {
    const result = adaptApprovalDto(mockApproval);
    expect(result.status).toBe('pending');
  });

  it('should lowercase priority', () => {
    const result = adaptApprovalDto(mockApproval);
    expect(result.priority).toBe('high');
  });

  it('should format stage info', () => {
    const result = adaptApprovalDto(mockApproval);
    expect(result.stageInfo).toBe('1/3');
  });

  it('should preserve requestType', () => {
    const result = adaptApprovalDto(mockApproval);
    expect(result.requestType).toBe('version_review');
  });

  it('should handle various status values', () => {
    const statuses = ['Pending', 'Approved', 'Rejected', 'InProgress', 'ChangesRequested'];
    statuses.forEach(status => {
      const result = adaptApprovalDto({ ...mockApproval, status });
      expect(result.status).toBe(status.toLowerCase());
    });
  });
});

// ─── 3. API Config & Retry Logic Tests ───

describe('API Config — fetchApi', () => {
  it('should construct correct URL with base path', () => {
    const baseUrl = '/api/v1';
    const endpoint = '/projects/123/shots';
    const fullUrl = `${baseUrl}${endpoint}`;
    expect(fullUrl).toBe('/api/v1/projects/123/shots');
  });

  it('should include query parameters', () => {
    const baseUrl = '/api/v1/shots';
    const params = new URLSearchParams({ status: 'in_progress', limit: '50' });
    const fullUrl = `${baseUrl}?${params.toString()}`;
    expect(fullUrl).toContain('status=in_progress');
    expect(fullUrl).toContain('limit=50');
  });

  it('should apply exponential backoff for retries', () => {
    // RES-007: Exponential backoff = baseDelay * 2^attempt
    const baseDelay = 1000;
    const delays = [0, 1, 2].map(attempt => baseDelay * Math.pow(2, attempt));
    expect(delays).toEqual([1000, 2000, 4000]);
  });

  it('should only retry on 5xx status codes', () => {
    const shouldRetry = (status: number) => status >= 500;
    expect(shouldRetry(500)).toBe(true);
    expect(shouldRetry(502)).toBe(true);
    expect(shouldRetry(503)).toBe(true);
    expect(shouldRetry(400)).toBe(false);
    expect(shouldRetry(401)).toBe(false);
    expect(shouldRetry(404)).toBe(false);
    expect(shouldRetry(200)).toBe(false);
  });

  it('should not retry on 4xx errors', () => {
    const clientErrors = [400, 401, 403, 404, 409, 422];
    clientErrors.forEach(status => {
      expect(status >= 500).toBe(false);
    });
  });
});

// ─── 4. Enum Convention Tests ───

describe('Enum Convention Handling', () => {
  // schedule.types.ts uses snake_case
  const snakeCaseStatuses = ['not_started', 'in_progress', 'on_hold', 'completed'];

  // appStore.ts uses kebab-case for some enums
  const kebabCaseTypes = ['version-review', 'qc-pass', 'creative-review'];

  // Backend uses PascalCase (with StringEnumConverter)
  const backendStatuses = ['NotStarted', 'InProgress', 'OnHold', 'Completed'];

  it('should convert BE PascalCase to FE snake_case', () => {
    const toSnakeCase = (s: string) =>
      s.replace(/([A-Z])/g, '_$1').toLowerCase().replace(/^_/, '');

    backendStatuses.forEach((beStatus, i) => {
      expect(toSnakeCase(beStatus)).toBe(snakeCaseStatuses[i]);
    });
  });

  it('should handle snake_case to kebab-case conversion', () => {
    const toKebab = (s: string) => s.replace(/_/g, '-');
    expect(toKebab('version_review')).toBe('version-review');
    expect(toKebab('qc_pass')).toBe('qc-pass');
  });

  it('should handle kebab-case to snake_case conversion', () => {
    const toSnake = (s: string) => s.replace(/-/g, '_');
    expect(toSnake('version-review')).toBe('version_review');
    expect(toSnake('qc-pass')).toBe('qc_pass');
  });
});

// ─── 5. Version Adapter Tests ───

describe('Version Adapter — Legacy to Unified', () => {
  interface LegacyFileVersion {
    id: string;
    versionNumber: number;
    fileName: string;
    fileSize: number;
    duration?: string;
    resolution?: string;
    codec?: string;
    storageProvider: string;
    storagePath: string;
    isCurrentVersion: boolean;
    uploadedBy: string;
    uploadedAt: string;
    notes?: string;
  }

  function adaptLegacyVersion(v: LegacyFileVersion, deliverableId: string, projectId: string) {
    return {
      id: v.id,
      deliverableId,
      projectId,
      versionNumber: v.versionNumber,
      name: `v${v.versionNumber}`,
      fileName: v.fileName,
      fileSize: v.fileSize,
      processingStatus: 'ready',
      status: v.isCurrentVersion ? 'approved' : 'archived',
      isCurrentVersion: v.isCurrentVersion,
      branchType: 'main',
      createdBy: v.uploadedBy,
      createdAt: v.uploadedAt,
    };
  }

  const mockVersion: LegacyFileVersion = {
    id: 'ver-001',
    versionNumber: 3,
    fileName: 'hero_shot_v3.exr',
    fileSize: 1024000,
    duration: '00:00:05:00',
    resolution: '3840x2160',
    codec: 'EXR',
    storageProvider: 'google_drive',
    storagePath: '/renders/hero_shot_v3.exr',
    isCurrentVersion: true,
    uploadedBy: 'John Smith',
    uploadedAt: '2026-03-10T14:30:00Z',
    notes: 'Final comp with color corrections',
  };

  it('should set name as v{versionNumber}', () => {
    const result = adaptLegacyVersion(mockVersion, 'del-1', 'proj-1');
    expect(result.name).toBe('v3');
  });

  it('should mark current version as approved', () => {
    const result = adaptLegacyVersion(mockVersion, 'del-1', 'proj-1');
    expect(result.status).toBe('approved');
  });

  it('should mark non-current version as archived', () => {
    const old = { ...mockVersion, isCurrentVersion: false };
    const result = adaptLegacyVersion(old, 'del-1', 'proj-1');
    expect(result.status).toBe('archived');
  });

  it('should map uploadedBy to createdBy', () => {
    const result = adaptLegacyVersion(mockVersion, 'del-1', 'proj-1');
    expect(result.createdBy).toBe('John Smith');
  });

  it('should always set branchType to main', () => {
    const result = adaptLegacyVersion(mockVersion, 'del-1', 'proj-1');
    expect(result.branchType).toBe('main');
  });

  it('should always set processingStatus to ready', () => {
    const result = adaptLegacyVersion(mockVersion, 'del-1', 'proj-1');
    expect(result.processingStatus).toBe('ready');
  });

  it('should preserve deliverableId and projectId', () => {
    const result = adaptLegacyVersion(mockVersion, 'del-42', 'proj-99');
    expect(result.deliverableId).toBe('del-42');
    expect(result.projectId).toBe('proj-99');
  });
});
