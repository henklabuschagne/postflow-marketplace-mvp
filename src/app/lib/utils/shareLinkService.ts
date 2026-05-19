import { format, addHours, isAfter } from 'date-fns';
import type { 
  ShareLink, 
  CreateShareLinkRequest, 
  UpdateShareLinkRequest,
  ShareLinkAccess,
  PublicLinkViewData 
} from '../../types/shareLink.types';

/**
 * Share Link Service
 * Handles creation, management, and validation of shareable version links
 */

// Generate a cryptographically secure random token
function generateSecureToken(length: number = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  const randomValues = new Uint8Array(length);
  crypto.getRandomValues(randomValues);
  
  for (let i = 0; i < length; i++) {
    token += chars[randomValues[i] % chars.length];
  }
  
  return token;
}

// Generate a short, memorable token for URL
function generateShortToken(): string {
  return generateSecureToken(8);
}

/**
 * Create a shareable link
 */
export function createShareLink(
  request: CreateShareLinkRequest,
  currentUser: string
): ShareLink {
  const token = generateSecureToken(32);
  const shortToken = generateShortToken();
  const linkId = `link_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Calculate expiration
  let expiresAt: Date | undefined;
  if (request.expiresIn) {
    expiresAt = addHours(new Date(), request.expiresIn);
  }
  
  // Generate URLs
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://postflow.app';
  const fullUrl = `${baseUrl}/share/${token}`;
  const shortUrl = `${baseUrl}/s/${shortToken}`;
  
  const shareLink: ShareLink = {
    id: linkId,
    token,
    url: fullUrl,
    shortUrl,
    versionId: request.versionId,
    versionName: `Version ${Math.floor(Math.random() * 10) + 1}`, // Mock - would come from API
    projectId: 'mock-project-id',
    projectName: 'Mock Project', // Mock - would come from API
    permissions: request.permissions,
    createdBy: currentUser,
    createdAt: new Date(),
    expiresAt,
    password: request.password,
    requireEmail: request.requireEmail || false,
    allowedEmails: request.allowedEmails,
    notifyOnView: request.notifyOnView || false,
    watermark: request.watermark || false,
    isActive: true,
    viewCount: 0,
  };
  
  // In production, this would be saved to the database
  saveShareLink(shareLink);
  
  return shareLink;
}

/**
 * Update an existing share link
 */
export function updateShareLink(request: UpdateShareLinkRequest): ShareLink | null {
  const existingLink = getShareLink(request.linkId);
  
  if (!existingLink) {
    return null;
  }
  
  const updatedLink: ShareLink = {
    ...existingLink,
    ...(request.permissions && { permissions: request.permissions }),
    ...(request.expiresAt && { expiresAt: request.expiresAt }),
    ...(request.isActive !== undefined && { isActive: request.isActive }),
  };
  
  saveShareLink(updatedLink);
  
  return updatedLink;
}

/**
 * Revoke a share link
 */
export function revokeShareLink(linkId: string): boolean {
  const link = getShareLink(linkId);
  
  if (!link) {
    return false;
  }
  
  const updatedLink: ShareLink = {
    ...link,
    isActive: false,
  };
  
  saveShareLink(updatedLink);
  
  return true;
}

/**
 * Validate a share link token
 */
export function validateShareLinkToken(token: string, password?: string): {
  isValid: boolean;
  error?: string;
  link?: ShareLink;
} {
  const link = getShareLinkByToken(token);
  
  if (!link) {
    return { isValid: false, error: 'Link not found' };
  }
  
  if (!link.isActive) {
    return { isValid: false, error: 'This link has been revoked' };
  }
  
  if (link.expiresAt && isAfter(new Date(), link.expiresAt)) {
    return { isValid: false, error: 'This link has expired' };
  }
  
  if (link.password && link.password !== password) {
    return { isValid: false, error: 'Incorrect password' };
  }
  
  return { isValid: true, link };
}

/**
 * Track link access
 */
export function trackLinkAccess(
  linkId: string,
  action: 'view' | 'comment' | 'download',
  userEmail?: string
): void {
  const link = getShareLink(linkId);
  
  if (!link) {
    return;
  }
  
  // Update view count
  const updatedLink: ShareLink = {
    ...link,
    viewCount: link.viewCount + 1,
    lastViewedAt: new Date(),
    lastViewedBy: userEmail,
  };
  
  saveShareLink(updatedLink);
  
  // Track access event
  const accessEvent: ShareLinkAccess = {
    linkId,
    accessedByEmail: userEmail,
    accessedAt: new Date(),
    action,
  };
  
  saveAccessEvent(accessEvent);
  
  // Send notification if enabled
  if (link.notifyOnView && action === 'view') {
    sendViewNotification(link, userEmail);
  }
}

/**
 * Get all share links for a version
 */
export function getShareLinksForVersion(versionId: string): ShareLink[] {
  const allLinks = getAllShareLinks();
  return allLinks.filter(link => link.versionId === versionId && link.isActive);
}

/**
 * Get share link analytics
 */
export function getShareLinkAnalytics(linkId: string): {
  viewCount: number;
  commentCount: number;
  downloadCount: number;
  uniqueViewers: number;
  lastAccessed?: Date;
  accessHistory: ShareLinkAccess[];
} {
  const link = getShareLink(linkId);
  const accessEvents = getAccessEvents(linkId);
  
  const uniqueEmails = new Set(
    accessEvents.filter(e => e.accessedByEmail).map(e => e.accessedByEmail)
  );
  
  return {
    viewCount: accessEvents.filter(e => e.action === 'view').length,
    commentCount: accessEvents.filter(e => e.action === 'comment').length,
    downloadCount: accessEvents.filter(e => e.action === 'download').length,
    uniqueViewers: uniqueEmails.size,
    lastAccessed: link?.lastViewedAt,
    accessHistory: accessEvents.slice(0, 50), // Last 50 events
  };
}

/**
 * Copy link to clipboard
 */
export async function copyLinkToClipboard(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
}

/**
 * Generate QR code data URL for share link
 */
export function generateQRCode(url: string): string {
  // In production, use a QR code library like qrcode.react
  // For now, return a placeholder
  return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(url)}`;
}

// ============================================================================
// Mock Storage Functions (In production, these would be API calls)
// ============================================================================

const STORAGE_KEY = 'postflow_share_links';
const ACCESS_EVENTS_KEY = 'postflow_link_access_events';

function saveShareLink(link: ShareLink): void {
  if (typeof window === 'undefined') return;
  
  const links = getAllShareLinks();
  const index = links.findIndex(l => l.id === link.id);
  
  if (index >= 0) {
    links[index] = link;
  } else {
    links.push(link);
  }
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
}

function getShareLink(linkId: string): ShareLink | null {
  const links = getAllShareLinks();
  return links.find(l => l.id === linkId) || null;
}

function getShareLinkByToken(token: string): ShareLink | null {
  const links = getAllShareLinks();
  return links.find(l => l.token === token || l.shortUrl?.includes(token)) || null;
}

function getAllShareLinks(): ShareLink[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    
    const links = JSON.parse(data);
    
    // Parse dates
    return links.map((link: any) => ({
      ...link,
      createdAt: new Date(link.createdAt),
      expiresAt: link.expiresAt ? new Date(link.expiresAt) : undefined,
      lastViewedAt: link.lastViewedAt ? new Date(link.lastViewedAt) : undefined,
    }));
  } catch (error) {
    console.error('Failed to load share links:', error);
    return [];
  }
}

function saveAccessEvent(event: ShareLinkAccess): void {
  if (typeof window === 'undefined') return;
  
  const events = getAccessEvents(event.linkId);
  events.push(event);
  
  // Keep only last 1000 events per link
  const trimmedEvents = events.slice(-1000);
  
  localStorage.setItem(`${ACCESS_EVENTS_KEY}_${event.linkId}`, JSON.stringify(trimmedEvents));
}

function getAccessEvents(linkId: string): ShareLinkAccess[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const data = localStorage.getItem(`${ACCESS_EVENTS_KEY}_${linkId}`);
    if (!data) return [];
    
    const events = JSON.parse(data);
    
    // Parse dates
    return events.map((event: any) => ({
      ...event,
      accessedAt: new Date(event.accessedAt),
    }));
  } catch (error) {
    console.error('Failed to load access events:', error);
    return [];
  }
}

function sendViewNotification(link: ShareLink, viewerEmail?: string): void {
  // In production, this would send an email notification
  console.log(`Notification: ${link.versionName} was viewed by ${viewerEmail || 'anonymous'}`);
}
