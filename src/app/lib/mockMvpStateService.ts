export type MockMvpStateGroup =
  | 'Production creation'
  | 'Marketplace'
  | 'Application staffing'
  | 'Client review'
  | 'Participation points'
  | 'Commercial actions'
  | 'Demo auth/profile';

export type MockMvpStorageKeyDefinition = {
  key: string;
  label: string;
  group: MockMvpStateGroup;
  description: string;
};

export type MockMvpStateEntry = MockMvpStorageKeyDefinition & {
  present: boolean;
  bytes: number;
  itemCount: number | null;
  preview: string;
};

export const MOCK_MVP_STORAGE_KEYS: MockMvpStorageKeyDefinition[] = [
  {
    key: 'postflow:mvp:user-projects:v1',
    label: 'User-created productions',
    group: 'Production creation',
    description: 'Productions created through the New Production flow.',
  },
  {
    key: 'postflow:mvp:project-overrides:v1',
    label: 'Production overrides',
    group: 'Production creation',
    description: 'Mock edits applied to seeded or user-created productions.',
  },
  {
    key: 'postflow:mvp:deleted-project-ids:v1',
    label: 'Deleted production IDs',
    group: 'Production creation',
    description: 'Soft-deleted mock productions hidden from the workspace.',
  },
  {
    key: 'postflow:mvp:user-deliverables:v1',
    label: 'User-created deliverables',
    group: 'Production creation',
    description: 'Starter deliverables created for user-created productions.',
  },
  {
    key: 'postflow:mvp:deliverable-overrides:v1',
    label: 'Deliverable overrides',
    group: 'Production creation',
    description: 'Mock edits applied to seeded or user-created deliverables.',
  },
  {
    key: 'postflow:mvp:deleted-deliverable-ids:v1',
    label: 'Deleted deliverable IDs',
    group: 'Production creation',
    description: 'Soft-deleted mock deliverables hidden from the workspace.',
  },
  {
    key: 'postflow:mvp:production-marketplace-listings:v1',
    label: 'Production marketplace listings',
    group: 'Marketplace',
    description: 'Marketplace listings published from newly created production workspaces.',
  },
  {
    key: 'postflow.publicMarketplace.mockState.v2',
    label: 'Public marketplace state',
    group: 'Marketplace',
    description: 'Applications, bookmarks, inquiries, reviews, and trailer/showreel mock interactions.',
  },
  {
    key: 'postflow:mvp:marketplace-staffing:v1',
    label: 'Application pipeline state',
    group: 'Application staffing',
    description: 'Producer/Admin review pipeline state for marketplace applications.',
  },
  {
    key: 'postflow:mvp:project-team-access:v1',
    label: 'Project team access bridge',
    group: 'Application staffing',
    description: 'Project access records created when marketplace applicants are staffed to productions.',
  },
  {
    key: 'postflow:mvp:client-review-decisions:v1',
    label: 'Client review decisions',
    group: 'Client review',
    description: 'Client portal approve/request-changes/comment actions shown in internal review bridge areas.',
  },
  {
    key: 'postflow:mvp:participation-awards:v1',
    label: 'Participation awards',
    group: 'Participation points',
    description: 'Mock points awarded from the Participation Points tab.',
  },
  {
    key: 'postflow:mvp:deal-room-offers:v1',
    label: 'Deal Room offers',
    group: 'Commercial actions',
    description: 'Issued mock offers created from the Deal Room.',
  },
  {
    key: 'postflow:mvp:deal-room-statements:v1',
    label: 'Deal Room statements',
    group: 'Commercial actions',
    description: 'Generated/exported mock statement history from the Deal Room.',
  },
  {
    key: 'postflow:mvp:investor-commitments:v1',
    label: 'Investor commitments',
    group: 'Commercial actions',
    description: 'Mock new investment draft records from the Investor Dashboard.',
  },
  {
    key: 'postflow:mvp:portfolio-reports:v1',
    label: 'Portfolio reports',
    group: 'Commercial actions',
    description: 'Generated mock portfolio report history from the Investor Dashboard.',
  },
  {
    key: 'postflow:mvp:distribution-runs:v1',
    label: 'Distribution runs',
    group: 'Commercial actions',
    description: 'Mock payout/distribution queue records from the Investor Dashboard.',
  },
  {
    key: 'postflow:mvp:profile-overrides:v1',
    label: 'Profile overrides',
    group: 'Demo auth/profile',
    description: 'Mock display name and avatar overrides saved from Profile Settings.',
  },
  {
    key: 'postflow:mvp:registered-users:v1',
    label: 'Registered demo users',
    group: 'Demo auth/profile',
    description: 'Browser-local users created through mock signup.',
  },
];

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function getItemCount(raw: string | null): number | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.length;
    if (parsed && typeof parsed === 'object') {
      return Object.keys(parsed).length;
    }
    return null;
  } catch {
    return null;
  }
}

function getPreview(raw: string | null): string {
  if (!raw) return '';
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.slice(0, 2).map(item => item?.id || item?.title || item?.name || item?.email || 'record').join(', ');
    if (parsed && typeof parsed === 'object') return Object.keys(parsed).slice(0, 3).join(', ');
    return String(parsed).slice(0, 80);
  } catch {
    return raw.slice(0, 80);
  }
}

export function getMockMvpStateEntries(): MockMvpStateEntry[] {
  const storage = getStorage();
  return MOCK_MVP_STORAGE_KEYS.map((definition) => {
    const raw = storage?.getItem(definition.key) ?? null;
    return {
      ...definition,
      present: raw !== null,
      bytes: raw ? new Blob([raw]).size : 0,
      itemCount: getItemCount(raw),
      preview: getPreview(raw),
    };
  });
}

export function getMockMvpStateSummary() {
  const entries = getMockMvpStateEntries();
  const activeEntries = entries.filter(entry => entry.present);
  const totalBytes = activeEntries.reduce((sum, entry) => sum + entry.bytes, 0);
  const grouped = entries.reduce<Record<string, MockMvpStateEntry[]>>((acc, entry) => {
    acc[entry.group] = acc[entry.group] || [];
    acc[entry.group].push(entry);
    return acc;
  }, {});

  return {
    entries,
    activeEntries,
    grouped,
    activeCount: activeEntries.length,
    totalBytes,
  };
}

export function clearMockMvpBridgeState(): number {
  const storage = getStorage();
  if (!storage) return 0;
  let removed = 0;
  for (const definition of MOCK_MVP_STORAGE_KEYS) {
    if (storage.getItem(definition.key) !== null) {
      storage.removeItem(definition.key);
      removed += 1;
    }
  }
  return removed;
}

export function buildMockMvpStateReport(): string {
  const summary = getMockMvpStateSummary();
  const lines = [
    'PostFlow MVP Mock State Report',
    `Generated: ${new Date().toISOString()}`,
    `Active keys: ${summary.activeCount}/${summary.entries.length}`,
    `Approx bytes: ${summary.totalBytes}`,
    '',
  ];

  for (const [group, entries] of Object.entries(summary.grouped)) {
    lines.push(`[${group}]`);
    for (const entry of entries) {
      const count = entry.itemCount === null ? 'n/a' : String(entry.itemCount);
      lines.push(`- ${entry.present ? 'ACTIVE' : 'empty '} | ${entry.label} | ${entry.key} | count=${count} | bytes=${entry.bytes}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
