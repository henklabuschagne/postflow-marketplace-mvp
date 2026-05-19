export interface ShareLinkPermissions {
  canView: boolean;
  canComment: boolean;
  canDownload: boolean;
}

export interface ShareLinkOptions {
  versionId: string;
  versionName: string;
  projectId: string;
  projectName: string;
  permissions: ShareLinkPermissions;
  expiresAt?: Date;
  password?: string;
  requireEmail?: boolean;
  allowedEmails?: string[];
  allowedDomains?: string[];
  notifyOnView?: boolean;
  watermark?: boolean;
}

export interface ShareLink {
  id: string;
  token: string;
  url: string;
  shortUrl?: string;
  versionId: string;
  versionName: string;
  projectId: string;
  projectName: string;
  permissions: ShareLinkPermissions;
  createdBy: string;
  createdAt: Date;
  expiresAt?: Date;
  password?: string;
  requireEmail: boolean;
  allowedEmails?: string[];
  allowedDomains?: string[];
  notifyOnView: boolean;
  watermark: boolean;
  isActive: boolean;
  viewCount: number;
  lastViewedAt?: Date;
  lastViewedBy?: string;
}

export interface ShareLinkAccess {
  linkId: string;
  accessedBy?: string;
  accessedByEmail?: string;
  accessedAt: Date;
  ipAddress?: string;
  userAgent?: string;
  action: 'view' | 'comment' | 'download';
}

export interface PublicLinkViewData {
  link: ShareLink;
  version: {
    id: string;
    name: string;
    versionNumber: number;
    duration: number;
    resolution: string;
    fps: number;
    fileSize: string;
    thumbnailUrl?: string;
  };
  project: {
    id: string;
    name: string;
    type: string;
  };
  comments?: PublicComment[];
  isPasswordRequired: boolean;
  isExpired: boolean;
  isEmailRequired: boolean;
}

export interface PublicComment {
  id: string;
  content: string;
  author: string;
  authorEmail?: string;
  timecode?: string;
  timeInSeconds?: number;
  createdAt: Date;
  resolved: boolean;
  replies?: PublicComment[];
}

export interface CreateShareLinkRequest {
  versionId: string;
  permissions: ShareLinkPermissions;
  expiresIn?: number; // hours
  password?: string;
  requireEmail?: boolean;
  allowedEmails?: string[];
  allowedDomains?: string[];
  notifyOnView?: boolean;
  watermark?: boolean;
}

export interface UpdateShareLinkRequest {
  linkId: string;
  permissions?: ShareLinkPermissions;
  expiresAt?: Date;
  isActive?: boolean;
}

// ─── Phase 7: Client Review Session ──────────────────────────────────

/** Tracks an external reviewer's session within a share link. */
export interface ClientReviewSession {
  id: string;
  shareLinkId: string;
  reviewerName: string;
  reviewerEmail?: string;
  startedAt: Date;
  lastActiveAt: Date;
  /** Approval decision made by this client reviewer */
  decision?: 'approved' | 'changes-requested' | null;
  decisionNote?: string;
  decisionAt?: Date;
  /** Number of comments left during this session */
  commentCount: number;
  /** Whether the reviewer has watched the full duration */
  watchedFull: boolean;
  /** Furthest point watched (seconds) */
  maxWatchedSeconds: number;
}

// ─── Phase 7: Share Link Analytics ───────────────────────────────────

/** Structured analytics for a single share link. */
export interface ShareLinkAnalytics {
  linkId: string;
  viewCount: number;
  uniqueViewers: number;
  commentCount: number;
  downloadCount: number;
  lastAccessedAt?: Date;
  /** Per-viewer breakdown */
  viewers: ShareLinkViewer[];
  /** Access history (most recent first, capped) */
  accessHistory: ShareLinkAccess[];
}

export interface ShareLinkViewer {
  email?: string;
  name?: string;
  firstAccessedAt: Date;
  lastAccessedAt: Date;
  totalViews: number;
  totalComments: number;
  decision?: 'approved' | 'changes-requested' | null;
}