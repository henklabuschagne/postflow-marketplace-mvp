export type ClientReviewDecision = 'approved' | 'changes-requested';
export type ClientReviewBridgeEventType = 'decision' | 'comment' | 'download' | 'view';

export interface ClientReviewBridgeRecord {
  id: string;
  reviewId: string;
  projectId: string;
  deliverableId: string;
  projectName: string;
  deliverableName: string;
  versionName: string;
  shareLinkId?: string;
  clientName: string;
  clientEmail?: string;
  decision?: ClientReviewDecision;
  status: 'pending' | 'approved' | 'changes-requested';
  note?: string;
  comments: ClientReviewBridgeComment[];
  downloads: number;
  viewedAt?: string;
  submittedAt?: string;
  updatedAt: string;
}

export interface ClientReviewBridgeComment {
  id: string;
  content: string;
  timecode: number;
  timecodeLabel: string;
  authorName: string;
  authorEmail?: string;
  createdAt: string;
}

export interface ClientReviewDecisionInput {
  reviewId: string;
  projectId: string;
  deliverableId: string;
  projectName: string;
  deliverableName: string;
  versionName: string;
  shareLinkId?: string;
  clientName: string;
  clientEmail?: string;
  decision: ClientReviewDecision;
  note?: string;
}

export interface ClientReviewCommentInput {
  reviewId: string;
  projectId: string;
  deliverableId: string;
  projectName: string;
  deliverableName: string;
  versionName: string;
  shareLinkId?: string;
  clientName: string;
  clientEmail?: string;
  content: string;
  timecode: number;
  timecodeLabel: string;
}

export interface ClientReviewBridgeApprovalItem {
  id: string;
  reviewId: string;
  projectId: string;
  deliverableId: string;
  projectName: string;
  deliverableName: string;
  versionName: string;
  clientName: string;
  clientEmail?: string;
  status: ClientReviewBridgeRecord['status'];
  decision?: ClientReviewDecision;
  submittedAt?: Date;
  updatedAt: Date;
  commentCount: number;
  downloads: number;
  note?: string;
}

export interface ClientReviewBridgeActivityItem {
  id: string;
  type: 'review';
  user: string;
  avatar: string;
  action: string;
  detail?: string;
  projectId: string;
  projectName: string;
  deliverableId: string;
  deliverableName: string;
  workflow?: string;
  workflowColor?: string;
  timestamp: Date;
}


export interface ClientReviewCoreState {
  reviewId: string;
  projectId: string;
  deliverableId: string;
  projectName: string;
  deliverableName: string;
  versionName: string;
  status: ClientReviewBridgeRecord['status'];
  decision?: ClientReviewDecision;
  clientName: string;
  clientEmail?: string;
  submittedAt?: Date;
  updatedAt: Date;
  commentCount: number;
  downloads: number;
  note?: string;
  syncLabel: string;
  syncDescription: string;
  badgeClassName: string;
}

const STORAGE_KEY = 'postflow:mvp:client-review-decisions:v1';

function nowIso(): string {
  return new Date().toISOString();
}

function safeRead(): ClientReviewBridgeRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeWrite(records: ClientReviewBridgeRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    window.dispatchEvent(new CustomEvent('postflow:client-review-state-changed'));
  } catch {
    // Mock persistence should never break the UI.
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function keyMatches(record: ClientReviewBridgeRecord, reviewId?: string, shareLinkId?: string): boolean {
  return record.reviewId === reviewId || (!!shareLinkId && record.shareLinkId === shareLinkId);
}

function makeBaseRecord(input: ClientReviewDecisionInput | ClientReviewCommentInput): ClientReviewBridgeRecord {
  const timestamp = nowIso();
  return {
    id: `client-review-${input.reviewId}`,
    reviewId: input.reviewId,
    projectId: input.projectId,
    deliverableId: input.deliverableId,
    projectName: input.projectName,
    deliverableName: input.deliverableName,
    versionName: input.versionName,
    shareLinkId: input.shareLinkId,
    clientName: input.clientName,
    clientEmail: input.clientEmail,
    status: 'pending',
    comments: [],
    downloads: 0,
    updatedAt: timestamp,
  };
}

export function getClientReviewRecords(): ClientReviewBridgeRecord[] {
  return safeRead();
}

export function getLatestClientReviewRecord(reviewId?: string, shareLinkId?: string): ClientReviewBridgeRecord | undefined {
  return safeRead()
    .filter(record => keyMatches(record, reviewId, shareLinkId))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0];
}

export function submitClientReviewDecision(input: ClientReviewDecisionInput): ClientReviewBridgeRecord {
  const records = safeRead();
  const existingIndex = records.findIndex(record => keyMatches(record, input.reviewId, input.shareLinkId));
  const timestamp = nowIso();
  const existing = existingIndex >= 0 ? records[existingIndex] : makeBaseRecord(input);
  const next: ClientReviewBridgeRecord = {
    ...existing,
    ...input,
    status: input.decision,
    decision: input.decision,
    note: input.note,
    submittedAt: timestamp,
    updatedAt: timestamp,
  };

  if (existingIndex >= 0) records[existingIndex] = next;
  else records.unshift(next);

  safeWrite(records);
  return next;
}

export function recordClientReviewComment(input: ClientReviewCommentInput): ClientReviewBridgeRecord {
  const records = safeRead();
  const existingIndex = records.findIndex(record => keyMatches(record, input.reviewId, input.shareLinkId));
  const existing = existingIndex >= 0 ? records[existingIndex] : makeBaseRecord(input);
  const timestamp = nowIso();
  const comment: ClientReviewBridgeComment = {
    id: makeId('client-comment'),
    content: input.content,
    timecode: input.timecode,
    timecodeLabel: input.timecodeLabel,
    authorName: input.clientName,
    authorEmail: input.clientEmail,
    createdAt: timestamp,
  };
  const next: ClientReviewBridgeRecord = {
    ...existing,
    ...input,
    comments: [comment, ...existing.comments],
    updatedAt: timestamp,
  };

  if (existingIndex >= 0) records[existingIndex] = next;
  else records.unshift(next);

  safeWrite(records);
  return next;
}

export function recordClientReviewDownload(input: Omit<ClientReviewCommentInput, 'content' | 'timecode' | 'timecodeLabel'>): ClientReviewBridgeRecord {
  const records = safeRead();
  const existingIndex = records.findIndex(record => keyMatches(record, input.reviewId, input.shareLinkId));
  const existing = existingIndex >= 0 ? records[existingIndex] : makeBaseRecord({ ...input, content: '', timecode: 0, timecodeLabel: '00:00:00:00' });
  const timestamp = nowIso();
  const next: ClientReviewBridgeRecord = {
    ...existing,
    ...input,
    downloads: existing.downloads + 1,
    updatedAt: timestamp,
  };

  if (existingIndex >= 0) records[existingIndex] = next;
  else records.unshift(next);

  safeWrite(records);
  return next;
}

export function getClientReviewApprovalItems(): ClientReviewBridgeApprovalItem[] {
  return safeRead()
    .filter(record => record.status !== 'pending' || record.comments.length > 0 || record.downloads > 0)
    .map(record => ({
      id: record.id,
      reviewId: record.reviewId,
      projectId: record.projectId,
      deliverableId: record.deliverableId,
      projectName: record.projectName,
      deliverableName: record.deliverableName,
      versionName: record.versionName,
      clientName: record.clientName,
      clientEmail: record.clientEmail,
      status: record.status,
      decision: record.decision,
      submittedAt: record.submittedAt ? new Date(record.submittedAt) : undefined,
      updatedAt: new Date(record.updatedAt),
      commentCount: record.comments.length,
      downloads: record.downloads,
      note: record.note,
    }))
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
}

export function getClientReviewActivityItems(): ClientReviewBridgeActivityItem[] {
  const items: ClientReviewBridgeActivityItem[] = [];
  for (const record of safeRead()) {
    const avatar = record.clientName.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase();
    if (record.decision && record.submittedAt) {
      items.push({
        id: `${record.id}-decision`,
        type: 'review',
        user: record.clientName,
        avatar,
        action: record.decision === 'approved' ? 'approved a client review version' : 'requested changes on a client review version',
        detail: `${record.versionName}${record.note ? ` — ${record.note}` : ''}`,
        projectId: record.projectId,
        projectName: record.projectName,
        deliverableId: record.deliverableId,
        deliverableName: record.deliverableName,
        workflow: 'Client Review',
        workflowColor: '#F59E0B',
        timestamp: new Date(record.submittedAt),
      });
    }

    for (const comment of record.comments) {
      items.push({
        id: `${record.id}-${comment.id}`,
        type: 'review',
        user: comment.authorName,
        avatar,
        action: 'added a client review comment',
        detail: `${comment.timecodeLabel}: ${comment.content}`,
        projectId: record.projectId,
        projectName: record.projectName,
        deliverableId: record.deliverableId,
        deliverableName: record.deliverableName,
        workflow: 'Client Review',
        workflowColor: '#F59E0B',
        timestamp: new Date(comment.createdAt),
      });
    }
  }

  return items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
}

export function clearClientReviewBridgeState(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new CustomEvent('postflow:client-review-state-changed'));
}


function mapRecordToCoreState(record: ClientReviewBridgeRecord): ClientReviewCoreState {
  const hasDecision = !!record.decision;
  const syncLabel = record.status === 'approved'
    ? 'Client approved'
    : record.status === 'changes-requested'
      ? 'Client changes requested'
      : record.comments.length > 0
        ? 'Client comments added'
        : record.downloads > 0
          ? 'Client review copy downloaded'
          : 'Client review activity';

  const syncDescription = record.status === 'approved'
    ? `${record.clientName} approved ${record.versionName}${record.submittedAt ? ' from the review portal' : ''}.`
    : record.status === 'changes-requested'
      ? `${record.clientName} requested changes on ${record.versionName}${record.note ? `: ${record.note}` : '.'}`
      : record.comments.length > 0
        ? `${record.clientName} added ${record.comments.length} timecoded comment${record.comments.length === 1 ? '' : 's'} for producer follow-up.`
        : `${record.clientName} interacted with ${record.versionName}.`;

  const badgeClassName = record.status === 'approved'
    ? 'bg-green-500/10 text-green-700 border-green-500/20'
    : record.status === 'changes-requested'
      ? 'bg-red-500/10 text-red-700 border-red-500/20'
      : 'bg-amber-500/10 text-amber-700 border-amber-500/20';

  return {
    reviewId: record.reviewId,
    projectId: record.projectId,
    deliverableId: record.deliverableId,
    projectName: record.projectName,
    deliverableName: record.deliverableName,
    versionName: record.versionName,
    status: record.status,
    decision: hasDecision ? record.decision : undefined,
    clientName: record.clientName,
    clientEmail: record.clientEmail,
    submittedAt: record.submittedAt ? new Date(record.submittedAt) : undefined,
    updatedAt: new Date(record.updatedAt),
    commentCount: record.comments.length,
    downloads: record.downloads,
    note: record.note,
    syncLabel,
    syncDescription,
    badgeClassName,
  };
}

/**
 * Returns the latest client-review state for a deliverable.
 *
 * This is the mock-MVP core-state bridge: components in the internal production
 * workspace can reflect client review decisions without mutating the seeded
 * project/deliverable/version engines.
 */
export function getClientReviewCoreStateForDeliverable(deliverableId: string): ClientReviewCoreState | undefined {
  const record = safeRead()
    .filter(item => item.deliverableId === deliverableId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())[0];

  return record ? mapRecordToCoreState(record) : undefined;
}

export function getClientReviewCoreStatesForProject(projectId: string): ClientReviewCoreState[] {
  return safeRead()
    .filter(item => item.projectId === projectId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .map(mapRecordToCoreState);
}

export function getClientReviewCoreStateCount(): number {
  return safeRead().filter(item => item.status !== 'pending' || item.comments.length > 0 || item.downloads > 0).length;
}
