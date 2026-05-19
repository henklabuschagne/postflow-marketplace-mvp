export const SETTINGS_PERSISTENCE_KEYS = {
  personal: 'postflow:mvp:settings-personal:v1',
  sessions: 'postflow:mvp:settings-sessions:v1',
  integrations: 'postflow:mvp:settings-integrations:v1',
  storage: 'postflow:mvp:settings-storage:v1',
  billing: 'postflow:mvp:settings-billing:v1',
} as const;

export type PersonalSettings = {
  bio: string;
  jobTitle: string;
  defaultProjectView: 'grid' | 'list';
  timezone: string;
  dateFormat: 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'YYYY-MM-DD';
  language: string;
  lastPasswordUpdatedAt?: string;
};

export type MockSession = {
  id: string;
  device: string;
  location: string;
  current: boolean;
  lastActive: string;
  revokedAt?: string;
};

export type IntegrationRecord = {
  id: string;
  category: 'File Storage' | 'Communication' | 'Project Management';
  name: string;
  description: string;
  icon: string;
  connected: boolean;
  configuredAt?: string;
  lastActionAt?: string;
};

export type StorageConnection = {
  id: string;
  name: string;
  type: string;
  connected: boolean;
  usedGb: number;
  totalGb: number;
  lastSyncAt?: string;
};

export type BillingHistoryRecord = {
  id: string;
  type: 'plan-change' | 'payment-update' | 'invoice-download' | 'billing-settings';
  title: string;
  description: string;
  createdAt: string;
};

export type BillingSettings = {
  plan: string;
  status: 'active' | 'trialing' | 'past_due';
  monthlyCost: number;
  seatsUsed: number;
  seatsTotal: number;
  nextBillingDate: string;
  paymentBrand: string;
  paymentLast4: string;
  paymentExpiry: string;
  history: BillingHistoryRecord[];
  invoices: Array<{ id: string; date: string; amount: number; status: 'paid' | 'open' | 'overdue' }>;
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn(`Failed to read mock settings storage key ${key}`, error);
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Failed to write mock settings storage key ${key}`, error);
  }
}

function scopedKey(baseKey: string, userId?: string): string {
  return `${baseKey}:${userId || 'anonymous'}`;
}

export function getDefaultPersonalSettings(role?: string): PersonalSettings {
  const isTalent = ['Editor', 'Colorist', 'VFX Artist', 'Sound Designer', 'Music Composer'].includes(role || '');
  return {
    bio: isTalent
      ? 'Creative contributor profile used for assigned productions, review requests, and participation tracking.'
      : 'Production workspace profile used for team collaboration, reviews, approvals, and marketplace activity.',
    jobTitle: role || 'Production Team Member',
    defaultProjectView: 'grid',
    timezone: 'Africa/Johannesburg (SAST)',
    dateFormat: 'DD/MM/YYYY',
    language: 'English',
  };
}

export function getPersonalSettings(userId?: string, role?: string): PersonalSettings {
  return safeReadJson(scopedKey(SETTINGS_PERSISTENCE_KEYS.personal, userId), getDefaultPersonalSettings(role));
}

export function savePersonalSettings(userId: string | undefined, settings: PersonalSettings): PersonalSettings {
  const key = scopedKey(SETTINGS_PERSISTENCE_KEYS.personal, userId);
  safeWriteJson(key, settings);
  return settings;
}

export function getMockSessions(userId?: string): MockSession[] {
  return safeReadJson(scopedKey(SETTINGS_PERSISTENCE_KEYS.sessions, userId), [
    { id: 'current', device: 'Chrome on macOS', location: 'Johannesburg, ZA', current: true, lastActive: 'Now' },
    { id: 'mobile-demo', device: 'Safari on iPhone', location: 'Johannesburg, ZA', current: false, lastActive: '2 hours ago' },
    { id: 'review-station', device: 'Edge on Windows', location: 'Cape Town, ZA', current: false, lastActive: '1 day ago' },
  ]);
}

export function revokeMockSession(userId: string | undefined, sessionId: string): MockSession[] {
  const sessions = getMockSessions(userId).map(session => session.id === sessionId ? { ...session, revokedAt: new Date().toISOString(), lastActive: 'Revoked' } : session);
  safeWriteJson(scopedKey(SETTINGS_PERSISTENCE_KEYS.sessions, userId), sessions);
  return sessions;
}

export function getIntegrationRecords(userId?: string): IntegrationRecord[] {
  return safeReadJson(scopedKey(SETTINGS_PERSISTENCE_KEYS.integrations, userId), [
    { id: 'google-drive', category: 'File Storage', name: 'Google Drive', description: 'Stream videos and audio directly from Google Drive', connected: true, icon: '📁', configuredAt: new Date().toISOString() },
    { id: 'dropbox', category: 'File Storage', name: 'Dropbox', description: 'Link files from your Dropbox account', connected: false, icon: '📦' },
    { id: 'frame-io', category: 'File Storage', name: 'Frame.io', description: 'Import and sync projects from Frame.io', connected: false, icon: '🎬' },
    { id: 'slack', category: 'Communication', name: 'Slack', description: 'Get notifications in your Slack workspace', connected: false, icon: '💬' },
    { id: 'teams', category: 'Communication', name: 'Microsoft Teams', description: 'Integrate with Teams channels', connected: false, icon: '👥' },
    { id: 'smtp', category: 'Communication', name: 'Email (SMTP)', description: 'Custom email notification relay', connected: true, icon: '📧', configuredAt: new Date().toISOString() },
    { id: 'shotgrid', category: 'Project Management', name: 'ShotGrid', description: 'Sync with Autodesk ShotGrid pipeline', connected: false, icon: '🎯' },
    { id: 'asana', category: 'Project Management', name: 'Asana', description: 'Sync tasks with Asana projects', connected: false, icon: '📋' },
    { id: 'zapier', category: 'Project Management', name: 'Zapier', description: 'Automate workflows with Zapier', connected: false, icon: '⚡' },
  ]);
}

export function toggleIntegrationRecord(userId: string | undefined, integrationId: string): IntegrationRecord[] {
  const now = new Date().toISOString();
  const next = getIntegrationRecords(userId).map(integration => integration.id === integrationId
    ? { ...integration, connected: !integration.connected, configuredAt: !integration.connected ? now : integration.configuredAt, lastActionAt: now }
    : integration);
  safeWriteJson(scopedKey(SETTINGS_PERSISTENCE_KEYS.integrations, userId), next);
  return next;
}

export function getStorageConnections(userId?: string): StorageConnection[] {
  return safeReadJson(scopedKey(SETTINGS_PERSISTENCE_KEYS.storage, userId), [
    { id: 'google-drive', name: 'Google Drive', type: 'Cloud Drive', connected: true, usedGb: 824.4, totalGb: 2000, lastSyncAt: new Date().toISOString() },
    { id: 'dropbox', name: 'Dropbox', type: 'Cloud Drive', connected: false, usedGb: 0, totalGb: 2000 },
    { id: 'frame-io', name: 'Frame.io', type: 'Review Platform', connected: false, usedGb: 0, totalGb: 1000 },
  ]);
}

export function toggleStorageConnection(userId: string | undefined, storageId: string): StorageConnection[] {
  const now = new Date().toISOString();
  const next = getStorageConnections(userId).map(provider => provider.id === storageId
    ? { ...provider, connected: !provider.connected, lastSyncAt: !provider.connected ? now : provider.lastSyncAt, usedGb: !provider.connected && provider.usedGb === 0 ? 12.5 : provider.usedGb }
    : provider);
  safeWriteJson(scopedKey(SETTINGS_PERSISTENCE_KEYS.storage, userId), next);
  return next;
}

export function getBillingSettings(userId?: string): BillingSettings {
  const nextMonth = new Date();
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  return safeReadJson(scopedKey(SETTINGS_PERSISTENCE_KEYS.billing, userId), {
    plan: 'Professional',
    status: 'active',
    monthlyCost: 49,
    seatsUsed: 10,
    seatsTotal: 15,
    nextBillingDate: nextMonth.toISOString(),
    paymentBrand: 'Visa',
    paymentLast4: '4242',
    paymentExpiry: '12/2027',
    history: [],
    invoices: [
      { id: 'inv-001', date: new Date().toISOString(), amount: 49, status: 'paid' },
      { id: 'inv-002', date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 31).toISOString(), amount: 49, status: 'paid' },
      { id: 'inv-003', date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 62).toISOString(), amount: 49, status: 'paid' },
    ],
  });
}

export function saveBillingSettings(userId: string | undefined, billing: BillingSettings): BillingSettings {
  safeWriteJson(scopedKey(SETTINGS_PERSISTENCE_KEYS.billing, userId), billing);
  return billing;
}

export function addBillingHistory(userId: string | undefined, record: Omit<BillingHistoryRecord, 'id' | 'createdAt'>): BillingSettings {
  const billing = getBillingSettings(userId);
  const next: BillingSettings = {
    ...billing,
    history: [
      { ...record, id: `billing-${Date.now()}`, createdAt: new Date().toISOString() },
      ...billing.history,
    ].slice(0, 12),
  };
  return saveBillingSettings(userId, next);
}
