import type {
  ParticipationAwardStatus,
  ParticipationMilestoneAward,
  ParticipationPointAllocation,
  getParticipationMilestonesForProject,
} from './participationMockData';
import type { StoreApproval } from './appStore';

export type ParticipationAwardBridgeStatus = 'approved';

export interface ParticipationAwardRecipient {
  contributorUserId: string;
  contributorName: string;
  role: string;
  department: string;
  points: number;
}

export interface ParticipationAwardRecord {
  id: string;
  projectId: string;
  deliverableId?: string;
  milestoneId: string;
  milestoneTitle: string;
  contributorUserId: string;
  contributorName: string;
  role: string;
  department: string;
  pointsAwarded: number;
  status: ParticipationAwardBridgeStatus;
  awardedByUserId?: string;
  awardedByName: string;
  awardedAt: string;
  note: string;
  sourceApprovalId?: string;
  sourceApprovalLabel?: string;
}

export interface ParticipationAwardApprovalItem {
  id: string;
  projectId: string;
  deliverableId?: string;
  milestoneId: string;
  projectName: string;
  milestoneTitle: string;
  contributorName: string;
  role: string;
  pointsAwarded: number;
  awardedByName: string;
  awardedAt: Date;
  status: 'approved';
  note: string;
}

export interface ParticipationAwardFromApprovalResult {
  status: 'awarded' | 'already-awarded' | 'not-eligible';
  milestone?: ParticipationMilestoneAward;
  records: ParticipationAwardRecord[];
  reason?: string;
}

export interface ParticipationAwardPreview {
  approvalId: string;
  projectId: string;
  milestoneId: string;
  milestoneTitle: string;
  points: number;
  recipientCount: number;
  recipientNames: string[];
  reason: string;
}

export interface ParticipationAwardActivityItem {
  id: string;
  type: 'approval';
  user: string;
  avatar: string;
  action: string;
  detail?: string;
  projectId: string;
  projectName: string;
  deliverableId?: string;
  deliverableName?: string;
  workflow?: string;
  workflowColor?: string;
  timestamp: Date;
}

const STORAGE_KEY = 'postflow:mvp:participation-awards:v1';

const PROJECT_LABELS: Record<string, string> = {
  'project-1': 'Dark Waters',
  'project-2': 'Night Runner',
  'project-3': 'Summer Breeze',
};

const DELIVERABLE_LABELS: Record<string, string> = {
  'deliverable-1': 'Episode cut lock',
  'deliverable-2': 'Creature VFX package',
  'deliverable-5': 'Theatrical master',
  'deliverable-6': 'IMAX version',
  'deliverable-7': 'Streaming version',
  'deliverable-9': 'Golden Hour / look bible',
  'deliverable-11': 'Music stems package',
};

const RECIPIENTS_BY_MILESTONE: Record<string, ParticipationAwardRecipient[]> = {
  'pma-1-mix': [
    { contributorUserId: 'user-9', contributorName: 'Marcus Johnson', role: 'Sound Designer', department: 'Sound', points: 48 },
  ],
  'pma-2-imax': [
    { contributorUserId: 'user-8', contributorName: 'Priya Patel', role: 'Colorist', department: 'Color', points: 55 },
    { contributorUserId: 'user-6', contributorName: 'Jordan Lee', role: 'VFX Artist', department: 'VFX', points: 40 },
  ],
  'pma-2-streaming': [
    { contributorUserId: 'user-5', contributorName: 'Alex Kim', role: 'Editor', department: 'Editorial', points: 70 },
    { contributorUserId: 'user-9', contributorName: 'Marcus Johnson', role: 'Sound Designer', department: 'Sound', points: 50 },
  ],
  'pma-3-stems': [
    { contributorUserId: 'user-11', contributorName: 'Isabella Martinez', role: 'Music Composer', department: 'Music', points: 106 },
  ],
  'pma-3-foley': [
    { contributorUserId: 'user-10', contributorName: 'Sophie Anderson', role: 'Foley Artist', department: 'Sound', points: 32 },
  ],
};

function safeRead(): ParticipationAwardRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('[PostFlow MVP] Could not read participation award bridge state', error);
    return [];
  }
}

function safeWrite(records: ParticipationAwardRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (error) {
    console.warn('[PostFlow MVP] Could not write participation award bridge state', error);
  }
}

function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function projectName(projectId: string): string {
  return PROJECT_LABELS[projectId] ?? projectId;
}

function deliverableName(deliverableId?: string): string | undefined {
  if (!deliverableId) return undefined;
  return DELIVERABLE_LABELS[deliverableId] ?? deliverableId;
}

function defaultRecipientsForMilestone(milestone: ParticipationMilestoneAward): ParticipationAwardRecipient[] {
  const mapped = RECIPIENTS_BY_MILESTONE[milestone.id];
  if (mapped?.length) return mapped;

  return [
    {
      contributorUserId: `mock-${milestone.owner.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      contributorName: milestone.owner,
      role: 'Contributor',
      department: milestone.stage,
      points: milestone.points,
    },
  ];
}

export function getParticipationAwards(): ParticipationAwardRecord[] {
  return safeRead();
}

export function getParticipationAwardsForProject(projectId: string): ParticipationAwardRecord[] {
  return safeRead().filter((record) => record.projectId === projectId);
}

export function hasParticipationAwardForMilestone(projectId: string, milestoneId: string): boolean {
  return safeRead().some((record) => record.projectId === projectId && record.milestoneId === milestoneId);
}

export function hasParticipationAwardForApproval(approvalId: string): boolean {
  return safeRead().some((record) => record.sourceApprovalId === approvalId);
}

export function canAwardParticipationMilestone(milestone: ParticipationMilestoneAward): boolean {
  return milestone.status === 'pending' || milestone.status === 'vesting';
}


function normaliseDeliverableId(deliverableId?: string): string | undefined {
  if (!deliverableId) return undefined;
  if (deliverableId.startsWith('deliverable-')) return deliverableId;
  const legacyMatch = deliverableId.match(/^del-(\d+)$/);
  if (legacyMatch) return `deliverable-${legacyMatch[1]}`;
  return deliverableId;
}

function approvalSearchText(approval: Pick<StoreApproval, 'version' | 'workflow' | 'notes' | 'deliverableName'>): string {
  return [approval.version, approval.workflow, approval.notes, approval.deliverableName]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function scoreMilestoneForApproval(milestone: ParticipationMilestoneAward, approval: Pick<StoreApproval, 'deliverableId' | 'version' | 'workflow' | 'notes' | 'deliverableName'>): number {
  let score = 0;
  const approvalDeliverableId = normaliseDeliverableId(approval.deliverableId);
  const milestoneDeliverableId = normaliseDeliverableId(milestone.deliverableId);
  const text = approvalSearchText(approval);
  const milestoneText = `${milestone.title} ${milestone.description} ${milestone.stage} ${milestone.owner}`.toLowerCase();

  if (approvalDeliverableId && milestoneDeliverableId && approvalDeliverableId === milestoneDeliverableId) score += 100;
  if (approval.workflow && milestoneText.includes(approval.workflow.toLowerCase())) score += 20;
  if (text.includes('sound') && milestoneText.includes('mix')) score += 18;
  if (text.includes('color') && milestoneText.includes('color')) score += 18;
  if (text.includes('vfx') && milestoneText.includes('vfx')) score += 18;
  if (text.includes('qc') && milestone.stage.toLowerCase().includes('delivery')) score += 12;
  if (text.includes('final') && milestone.stage.toLowerCase().includes('delivery')) score += 10;
  if (text.includes('streaming') && milestoneText.includes('streaming')) score += 25;
  if (text.includes('imax') && milestoneText.includes('imax')) score += 25;
  if (text.includes('stems') && milestoneText.includes('stems')) score += 25;
  if (text.includes('foley') && milestoneText.includes('foley')) score += 25;
  return score;
}

export function getEligibleParticipationMilestoneForApproval(
  approval: Pick<StoreApproval, 'id' | 'projectId' | 'deliverableId' | 'version' | 'workflow' | 'notes' | 'deliverableName'>,
): ParticipationMilestoneAward | undefined {
  if (hasParticipationAwardForApproval(approval.id)) return undefined;

  const candidates = getParticipationMilestonesForProject(approval.projectId)
    .filter(canAwardParticipationMilestone)
    .filter((milestone) => !hasParticipationAwardForMilestone(approval.projectId, milestone.id))
    .map((milestone) => ({ milestone, score: scoreMilestoneForApproval(milestone, approval) }))
    .sort((a, b) => b.score - a.score);

  const best = candidates[0];
  if (!best) return undefined;

  // Prefer a direct/high-confidence match, but allow a single eligible project milestone as a safe MVP bridge fallback.
  if (best.score >= 20 || candidates.length === 1) return best.milestone;
  return undefined;
}

export function getParticipationAwardPreviewForApproval(
  approval: Pick<StoreApproval, 'id' | 'projectId' | 'deliverableId' | 'version' | 'workflow' | 'notes' | 'deliverableName'>,
): ParticipationAwardPreview | undefined {
  const milestone = getEligibleParticipationMilestoneForApproval(approval);
  if (!milestone) return undefined;
  const recipients = defaultRecipientsForMilestone(milestone);
  return {
    approvalId: approval.id,
    projectId: approval.projectId,
    milestoneId: milestone.id,
    milestoneTitle: milestone.title,
    points: milestone.points,
    recipientCount: recipients.length,
    recipientNames: recipients.map((recipient) => recipient.contributorName),
    reason: milestone.deliverableId ? 'Matched by deliverable / workflow context' : 'Matched by project milestone context',
  };
}

export function awardParticipationFromApprovedApproval(
  approval: Pick<StoreApproval, 'id' | 'projectId' | 'deliverableId' | 'version' | 'workflow' | 'notes' | 'deliverableName'>,
  awardedBy: { userId?: string; name?: string },
): ParticipationAwardFromApprovalResult {
  if (hasParticipationAwardForApproval(approval.id)) {
    return { status: 'already-awarded', records: [], reason: 'This approval already created participation awards.' };
  }

  const milestone = getEligibleParticipationMilestoneForApproval(approval);
  if (!milestone) {
    return { status: 'not-eligible', records: [], reason: 'No pending or vesting participation milestone matched this approved item.' };
  }

  const records = awardParticipationMilestone(milestone, awardedBy, {
    sourceApprovalId: approval.id,
    sourceApprovalLabel: `${approval.version} approval`,
    note: `Mock MVP award from approved item: ${approval.version} → ${milestone.title}`,
  });

  if (records.length === 0) {
    return { status: 'already-awarded', milestone, records: [], reason: 'The matched milestone was already awarded.' };
  }

  return { status: 'awarded', milestone, records };
}

export function awardParticipationMilestone(
  milestone: ParticipationMilestoneAward,
  awardedBy: { userId?: string; name?: string },
  opts?: { sourceApprovalId?: string; sourceApprovalLabel?: string; note?: string },
): ParticipationAwardRecord[] {
  if (!canAwardParticipationMilestone(milestone)) return [];

  const existing = safeRead();
  const alreadyAwarded = existing.some((record) => record.projectId === milestone.projectId && record.milestoneId === milestone.id);
  const approvalAlreadyAwarded = opts?.sourceApprovalId
    ? existing.some((record) => record.sourceApprovalId === opts.sourceApprovalId)
    : false;
  if (alreadyAwarded || approvalAlreadyAwarded) return [];

  const awardedAt = new Date().toISOString();
  const recipients = defaultRecipientsForMilestone(milestone);
  const totalRecipientPoints = recipients.reduce((sum, recipient) => sum + recipient.points, 0) || milestone.points;
  const pointScale = milestone.points / totalRecipientPoints;

  const records: ParticipationAwardRecord[] = recipients.map((recipient, index) => {
    const pointsAwarded = Math.round(recipient.points * pointScale);
    return {
      id: `mvp-award-${milestone.id}-${recipient.contributorUserId}-${Date.now()}-${index}`,
      projectId: milestone.projectId,
      deliverableId: milestone.deliverableId,
      milestoneId: milestone.id,
      milestoneTitle: milestone.title,
      contributorUserId: recipient.contributorUserId,
      contributorName: recipient.contributorName,
      role: recipient.role,
      department: recipient.department,
      pointsAwarded,
      status: 'approved',
      awardedByUserId: awardedBy.userId,
      awardedByName: awardedBy.name || 'Project owner',
      awardedAt,
      note: opts?.note ?? `Mock MVP award from milestone: ${milestone.title}`,
      sourceApprovalId: opts?.sourceApprovalId,
      sourceApprovalLabel: opts?.sourceApprovalLabel,
    };
  });

  safeWrite([...existing, ...records]);
  return records;
}

export function getEffectiveParticipationAllocations(
  projectId: string,
  baseAllocations: ParticipationPointAllocation[],
): ParticipationPointAllocation[] {
  const awards = getParticipationAwardsForProject(projectId);
  const awardRows: ParticipationPointAllocation[] = awards.map((award) => ({
    id: award.id,
    projectId: award.projectId,
    deliverableId: award.deliverableId,
    contributorUserId: award.contributorUserId,
    contributorName: award.contributorName,
    role: award.role,
    department: award.department,
    source: award.note,
    assignedPoints: award.pointsAwarded,
    earnedPoints: award.pointsAwarded,
    pendingPoints: 0,
    approvedPoints: award.pointsAwarded,
    estimatedValueLabel: 'Awarded in mock MVP flow',
    status: 'approved' as ParticipationAwardStatus,
    approvalNote: `Awarded by ${award.awardedByName} on ${new Date(award.awardedAt).toLocaleDateString()}`,
  }));

  return [...baseAllocations, ...awardRows];
}

export function getEffectiveParticipationMilestones(
  projectId: string,
  baseMilestones: ParticipationMilestoneAward[],
): ParticipationMilestoneAward[] {
  const awardedMilestoneIds = new Set(getParticipationAwardsForProject(projectId).map((award) => award.milestoneId));
  return baseMilestones.map((milestone) => {
    if (!awardedMilestoneIds.has(milestone.id)) return milestone;
    return {
      ...milestone,
      status: 'approved',
      dueLabel: 'Awarded in mock mode',
      description: `${milestone.description} Awarded through the MVP participation bridge.`,
    };
  });
}

export function getParticipationAwardSummary(projectId: string) {
  const awards = getParticipationAwardsForProject(projectId);
  return {
    awardCount: awards.length,
    milestoneCount: new Set(awards.map((award) => award.milestoneId)).size,
    pointsAwarded: awards.reduce((sum, award) => sum + award.pointsAwarded, 0),
    latestAwardAt: awards.length
      ? new Date(Math.max(...awards.map((award) => new Date(award.awardedAt).getTime())))
      : undefined,
  };
}

export function getParticipationAwardApprovalItems(): ParticipationAwardApprovalItem[] {
  return safeRead()
    .slice()
    .sort((a, b) => new Date(b.awardedAt).getTime() - new Date(a.awardedAt).getTime())
    .map((award) => ({
      id: award.id,
      projectId: award.projectId,
      deliverableId: award.deliverableId,
      milestoneId: award.milestoneId,
      projectName: projectName(award.projectId),
      milestoneTitle: award.milestoneTitle,
      contributorName: award.contributorName,
      role: award.role,
      pointsAwarded: award.pointsAwarded,
      awardedByName: award.awardedByName,
      awardedAt: new Date(award.awardedAt),
      status: 'approved',
      note: award.sourceApprovalLabel ? `${award.note} · Source: ${award.sourceApprovalLabel}` : award.note,
    }));
}

export function getParticipationAwardActivityItems(): ParticipationAwardActivityItem[] {
  return safeRead()
    .slice()
    .sort((a, b) => new Date(b.awardedAt).getTime() - new Date(a.awardedAt).getTime())
    .map((award) => ({
      id: `activity-${award.id}`,
      type: 'approval',
      user: award.awardedByName,
      avatar: initials(award.awardedByName),
      action: `Awarded ${award.pointsAwarded} participation points to ${award.contributorName}`,
      detail: `${award.milestoneTitle} · ${award.role}`,
      projectId: award.projectId,
      projectName: projectName(award.projectId),
      deliverableId: award.deliverableId,
      deliverableName: deliverableName(award.deliverableId),
      workflow: 'Participation Points',
      workflowColor: 'bg-indigo-500',
      timestamp: new Date(award.awardedAt),
    }));
}

export function clearParticipationAwardsForProject(projectId: string) {
  safeWrite(safeRead().filter((record) => record.projectId !== projectId));
}
