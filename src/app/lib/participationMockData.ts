import type { ProjectWithDeliverables } from '../types/project.types';
import type { CommercialProject, CommercialRole, TalentProfile } from '../types/commercial.types';

export type ParticipationCompensationModel = 'cash' | 'points' | 'hybrid' | 'deferred';
export type LifecycleStatus = 'complete' | 'active' | 'upcoming';

export interface ParticipationModelSummary {
  projectId: string;
  compensationModel: ParticipationCompensationModel;
  cashBudgetLabel: string;
  participationPoolPoints: number;
  allocatedPoints: number;
  approvedPoints: number;
  pendingPoints: number;
  remainingPoints: number;
  estimatedPointValueLabel: string;
  revenueTrigger: string;
  payoutFrequency: string;
  distributionRule: string;
  riskNote: string;
}

export interface ProductionLifecycleStep {
  id: string;
  label: string;
  description: string;
  status: LifecycleStatus;
}

const PROJECT_MODELS: Record<string, ParticipationModelSummary> = {
  'project-1': {
    projectId: 'project-1',
    compensationModel: 'hybrid',
    cashBudgetLabel: 'R 1.8m post budget',
    participationPoolPoints: 1000,
    allocatedPoints: 680,
    approvedPoints: 420,
    pendingPoints: 160,
    remainingPoints: 320,
    estimatedPointValueLabel: 'R 280 - R 760 / point scenario',
    revenueTrigger: 'After distributor recoupment and platform fee',
    payoutFrequency: 'Quarterly after revenue receipts',
    distributionRule: 'Approved participation points share the talent earnings pool pro rata.',
    riskNote: 'Series revenue depends on delivery acceptance and streamer release window.',
  },
  'project-2': {
    projectId: 'project-2',
    compensationModel: 'hybrid',
    cashBudgetLabel: 'R 3.2m finishing budget',
    participationPoolPoints: 1500,
    allocatedPoints: 940,
    approvedPoints: 610,
    pendingPoints: 210,
    remainingPoints: 560,
    estimatedPointValueLabel: 'R 420 - R 1,150 / point scenario',
    revenueTrigger: 'After theatrical minimum guarantee and delivery costs are recouped',
    payoutFrequency: 'Quarterly during release cycle',
    distributionRule: 'Format-specific deliverables vest points when theatrical, IMAX, and streaming masters are approved.',
    riskNote: 'Upside is strongest if the theatrical and streaming windows both clear acceptance.',
  },
  'project-3': {
    projectId: 'project-3',
    compensationModel: 'points',
    cashBudgetLabel: 'R 420k cash pool + label support',
    participationPoolPoints: 800,
    allocatedPoints: 510,
    approvedPoints: 380,
    pendingPoints: 90,
    remainingPoints: 290,
    estimatedPointValueLabel: 'R 90 - R 340 / point scenario',
    revenueTrigger: 'After release income from label, platforms, and sync placements',
    payoutFrequency: 'Biannual label accounting cycle',
    distributionRule: 'Track-level point awards roll into the album participation pool once the final visual package is accepted.',
    riskNote: 'Revenue depends on streaming performance and sync/licensing placements.',
  },
};

const PROJECT_LIFECYCLES: Record<string, ProductionLifecycleStep[]> = {
  'project-1': [
    { id: 'setup', label: 'Setup', description: 'Season and delivery structure defined', status: 'complete' },
    { id: 'recruitment', label: 'Recruitment', description: 'Core post team attached', status: 'complete' },
    { id: 'production', label: 'Production', description: 'Remaining episodes being finished', status: 'active' },
    { id: 'review', label: 'Review', description: 'Client and QC approvals in progress', status: 'active' },
    { id: 'delivery', label: 'Delivery', description: 'Streamer package due after final QC', status: 'upcoming' },
    { id: 'earnings', label: 'Earnings', description: 'Participation begins after release income', status: 'upcoming' },
  ],
  'project-2': [
    { id: 'setup', label: 'Setup', description: 'Feature release model approved', status: 'complete' },
    { id: 'recruitment', label: 'Recruitment', description: 'Color, VFX, and sound teams attached', status: 'complete' },
    { id: 'post', label: 'Post', description: 'Multiple release formats in finishing', status: 'active' },
    { id: 'review', label: 'Review', description: 'IMAX and streaming reviews active', status: 'active' },
    { id: 'delivery', label: 'Delivery', description: 'Theatrical/streaming packages scheduled', status: 'upcoming' },
    { id: 'release', label: 'Release', description: 'Windowed theatrical and streaming launch', status: 'upcoming' },
  ],
  'project-3': [
    { id: 'setup', label: 'Setup', description: 'Track list and visual identity locked', status: 'complete' },
    { id: 'recruitment', label: 'Recruitment', description: 'Color, sound, and music team attached', status: 'complete' },
    { id: 'production', label: 'Production', description: 'Track visuals completed in waves', status: 'complete' },
    { id: 'review', label: 'Review', description: 'Label review and artist notes active', status: 'active' },
    { id: 'delivery', label: 'Delivery', description: 'Album package and cutdowns pending', status: 'upcoming' },
    { id: 'earnings', label: 'Earnings', description: 'Points vest after accepted track packages', status: 'upcoming' },
  ],
};

export function getParticipationModelForProject(projectId: string): ParticipationModelSummary {
  return PROJECT_MODELS[projectId] ?? {
    projectId,
    compensationModel: 'hybrid',
    cashBudgetLabel: 'Budget pending',
    participationPoolPoints: 500,
    allocatedPoints: 0,
    approvedPoints: 0,
    pendingPoints: 0,
    remainingPoints: 500,
    estimatedPointValueLabel: 'Scenario value pending',
    revenueTrigger: 'Configured when project commercial terms are approved',
    payoutFrequency: 'To be confirmed',
    distributionRule: 'Approved points participate in the configured project earnings pool.',
    riskNote: 'Commercial terms are still being finalised.',
  };
}

export function getLifecycleForProject(projectId: string): ProductionLifecycleStep[] {
  return PROJECT_LIFECYCLES[projectId] ?? [
    { id: 'setup', label: 'Setup', description: 'Project structure created', status: 'complete' },
    { id: 'recruitment', label: 'Recruitment', description: 'Roles and team being confirmed', status: 'active' },
    { id: 'production', label: 'Production', description: 'Work assigned to contributors', status: 'upcoming' },
    { id: 'review', label: 'Review', description: 'Versions and notes approved', status: 'upcoming' },
    { id: 'delivery', label: 'Delivery', description: 'Final outputs packaged', status: 'upcoming' },
    { id: 'earnings', label: 'Earnings', description: 'Participation distributed after revenue', status: 'upcoming' },
  ];
}



export type ParticipationAwardStatus = 'approved' | 'pending' | 'vesting' | 'reserved';

export interface ParticipationPointAllocation {
  id: string;
  projectId: string;
  deliverableId?: string;
  contributorUserId: string;
  contributorName: string;
  role: string;
  department: string;
  source: string;
  assignedPoints: number;
  earnedPoints: number;
  pendingPoints: number;
  approvedPoints: number;
  estimatedValueLabel: string;
  status: ParticipationAwardStatus;
  approvalNote: string;
}

export interface ParticipationMilestoneAward {
  id: string;
  projectId: string;
  deliverableId?: string;
  title: string;
  description: string;
  stage: string;
  points: number;
  status: ParticipationAwardStatus;
  owner: string;
  dueLabel: string;
}

const PROJECT_POINT_ALLOCATIONS: Record<string, ParticipationPointAllocation[]> = {
  'project-1': [
    {
      id: 'ppa-1-editor-alex',
      projectId: 'project-1',
      deliverableId: 'deliverable-1',
      contributorUserId: 'user-5',
      contributorName: 'Alex Kim',
      role: 'Editor',
      department: 'Editorial',
      source: 'Assembly and locked cut milestones',
      assignedPoints: 150,
      earnedPoints: 110,
      pendingPoints: 30,
      approvedPoints: 80,
      estimatedValueLabel: 'R 22k - R 61k scenario',
      status: 'vesting',
      approvalNote: 'Episode 2 recut pending producer approval.',
    },
    {
      id: 'ppa-1-vfx-jordan',
      projectId: 'project-1',
      deliverableId: 'deliverable-2',
      contributorUserId: 'user-6',
      contributorName: 'Jordan Lee',
      role: 'VFX Artist',
      department: 'VFX',
      source: 'Creature comp package and cleanup pass',
      assignedPoints: 130,
      earnedPoints: 95,
      pendingPoints: 20,
      approvedPoints: 75,
      estimatedValueLabel: 'R 21k - R 57k scenario',
      status: 'approved',
      approvalNote: 'Core VFX package accepted by producer.',
    },
    {
      id: 'ppa-1-sound-marcus',
      projectId: 'project-1',
      contributorUserId: 'user-9',
      contributorName: 'Marcus Johnson',
      role: 'Sound Designer',
      department: 'Sound',
      source: 'ADR prep, atmosphere design and final mix support',
      assignedPoints: 110,
      earnedPoints: 72,
      pendingPoints: 24,
      approvedPoints: 48,
      estimatedValueLabel: 'R 13k - R 36k scenario',
      status: 'pending',
      approvalNote: 'Final mix milestone not yet locked.',
    },
    {
      id: 'ppa-1-reserve',
      projectId: 'project-1',
      contributorUserId: 'pool-reserve',
      contributorName: 'Unallocated talent reserve',
      role: 'Future contributors',
      department: 'Reserve',
      source: 'Held for pickup work, subtitles, QC and late delivery support',
      assignedPoints: 320,
      earnedPoints: 0,
      pendingPoints: 0,
      approvedPoints: 0,
      estimatedValueLabel: 'Reserved pool',
      status: 'reserved',
      approvalNote: 'Available for future approved roles/milestones.',
    },
  ],
  'project-2': [
    {
      id: 'ppa-2-editor-alex',
      projectId: 'project-2',
      deliverableId: 'deliverable-5',
      contributorUserId: 'user-5',
      contributorName: 'Alex Kim',
      role: 'Editor',
      department: 'Editorial',
      source: 'Theatrical cut conform and streaming version changes',
      assignedPoints: 180,
      earnedPoints: 140,
      pendingPoints: 40,
      approvedPoints: 100,
      estimatedValueLabel: 'R 42k - R 115k scenario',
      status: 'vesting',
      approvalNote: 'Streaming version notes are still open.',
    },
    {
      id: 'ppa-2-color-priya',
      projectId: 'project-2',
      deliverableId: 'deliverable-6',
      contributorUserId: 'user-8',
      contributorName: 'Priya Patel',
      role: 'Colorist',
      department: 'Color',
      source: 'HDR pass, theatrical grade and IMAX trim adjustments',
      assignedPoints: 220,
      earnedPoints: 170,
      pendingPoints: 35,
      approvedPoints: 135,
      estimatedValueLabel: 'R 57k - R 155k scenario',
      status: 'approved',
      approvalNote: 'Theatrical and HDR master grade approved.',
    },
    {
      id: 'ppa-2-vfx-jordan',
      projectId: 'project-2',
      deliverableId: 'deliverable-7',
      contributorUserId: 'user-6',
      contributorName: 'Jordan Lee',
      role: 'VFX Artist',
      department: 'VFX',
      source: 'City extension shots and IMAX cleanup package',
      assignedPoints: 190,
      earnedPoints: 128,
      pendingPoints: 48,
      approvedPoints: 80,
      estimatedValueLabel: 'R 34k - R 92k scenario',
      status: 'pending',
      approvalNote: 'IMAX review notes need final sign-off.',
    },
    {
      id: 'ppa-2-sound-marcus',
      projectId: 'project-2',
      contributorUserId: 'user-9',
      contributorName: 'Marcus Johnson',
      role: 'Sound Designer',
      department: 'Sound',
      source: 'Atmos mix and theatrical deliverables support',
      assignedPoints: 120,
      earnedPoints: 88,
      pendingPoints: 22,
      approvedPoints: 66,
      estimatedValueLabel: 'R 28k - R 75k scenario',
      status: 'vesting',
      approvalNote: 'M&E split awaiting delivery package validation.',
    },
    {
      id: 'ppa-2-reserve',
      projectId: 'project-2',
      contributorUserId: 'pool-reserve',
      contributorName: 'Unallocated release reserve',
      role: 'Future format support',
      department: 'Reserve',
      source: 'Held for airline cutdowns, localization, QC and late distributor notes',
      assignedPoints: 560,
      earnedPoints: 0,
      pendingPoints: 0,
      approvedPoints: 0,
      estimatedValueLabel: 'Reserved pool',
      status: 'reserved',
      approvalNote: 'Available for approved release-window support.',
    },
  ],
  'project-3': [
    {
      id: 'ppa-3-color-priya',
      projectId: 'project-3',
      deliverableId: 'deliverable-9',
      contributorUserId: 'user-8',
      contributorName: 'Priya Patel',
      role: 'Colorist',
      department: 'Color',
      source: 'Visual album look bible and track grade passes',
      assignedPoints: 120,
      earnedPoints: 96,
      pendingPoints: 16,
      approvedPoints: 80,
      estimatedValueLabel: 'R 9k - R 33k scenario',
      status: 'approved',
      approvalNote: 'Look bible and first two track grades approved.',
    },
    {
      id: 'ppa-3-music-isabella',
      projectId: 'project-3',
      deliverableId: 'deliverable-11',
      contributorUserId: 'user-11',
      contributorName: 'Isabella Martinez',
      role: 'Music Composer',
      department: 'Music',
      source: 'Cue adaptation, stems and visual album music supervision',
      assignedPoints: 160,
      earnedPoints: 130,
      pendingPoints: 24,
      approvedPoints: 106,
      estimatedValueLabel: 'R 12k - R 44k scenario',
      status: 'vesting',
      approvalNote: 'Final stems approved after label delivery.',
    },
    {
      id: 'ppa-3-sound-sophie',
      projectId: 'project-3',
      contributorUserId: 'user-10',
      contributorName: 'Sophie Anderson',
      role: 'Foley Artist',
      department: 'Sound',
      source: 'Movement foley and texture package for track visuals',
      assignedPoints: 70,
      earnedPoints: 48,
      pendingPoints: 16,
      approvedPoints: 32,
      estimatedValueLabel: 'R 3k - R 11k scenario',
      status: 'pending',
      approvalNote: 'Label notes still open on Neon Lights.',
    },
    {
      id: 'ppa-3-reserve',
      projectId: 'project-3',
      contributorUserId: 'pool-reserve',
      contributorName: 'Unallocated track reserve',
      role: 'Future track support',
      department: 'Reserve',
      source: 'Held for lyric videos, cutdowns, sync edits and late platform requests',
      assignedPoints: 290,
      earnedPoints: 0,
      pendingPoints: 0,
      approvedPoints: 0,
      estimatedValueLabel: 'Reserved pool',
      status: 'reserved',
      approvalNote: 'Available for future accepted track packages.',
    },
  ],
};

const PROJECT_MILESTONE_AWARDS: Record<string, ParticipationMilestoneAward[]> = {
  'project-1': [
    { id: 'pma-1-cut-lock', projectId: 'project-1', deliverableId: 'deliverable-1', title: 'Episode cut lock', description: 'Editorial milestone tied to locked cut and producer acceptance.', stage: 'Review', points: 80, status: 'approved', owner: 'Alex Kim', dueLabel: 'Approved' },
    { id: 'pma-1-vfx-final', projectId: 'project-1', deliverableId: 'deliverable-2', title: 'Creature VFX final package', description: 'VFX delivery package accepted for QC.', stage: 'Post', points: 75, status: 'approved', owner: 'Jordan Lee', dueLabel: 'Approved' },
    { id: 'pma-1-mix', projectId: 'project-1', title: 'Final mix approval', description: 'Sound points vest when final mix and M&E are signed off.', stage: 'Delivery', points: 48, status: 'pending', owner: 'Marcus Johnson', dueLabel: 'Pending QC' },
  ],
  'project-2': [
    { id: 'pma-2-theatrical', projectId: 'project-2', deliverableId: 'deliverable-5', title: 'Theatrical master accepted', description: 'Editorial and color points vest on theatrical master acceptance.', stage: 'Delivery', points: 235, status: 'approved', owner: 'Editorial + Color', dueLabel: 'Approved' },
    { id: 'pma-2-imax', projectId: 'project-2', deliverableId: 'deliverable-6', title: 'IMAX trim pass', description: 'Additional points unlock after IMAX framing and QC notes clear.', stage: 'Review', points: 95, status: 'pending', owner: 'Priya Patel / Jordan Lee', dueLabel: 'This week' },
    { id: 'pma-2-streaming', projectId: 'project-2', deliverableId: 'deliverable-7', title: 'Streaming version package', description: 'Streaming-specific conform and M&E split validation.', stage: 'Delivery', points: 120, status: 'vesting', owner: 'Alex Kim / Marcus Johnson', dueLabel: 'Next release window' },
  ],
  'project-3': [
    { id: 'pma-3-look', projectId: 'project-3', deliverableId: 'deliverable-9', title: 'Visual look bible approved', description: 'Color points vest once the label accepts the visual identity package.', stage: 'Review', points: 80, status: 'approved', owner: 'Priya Patel', dueLabel: 'Approved' },
    { id: 'pma-3-stems', projectId: 'project-3', deliverableId: 'deliverable-11', title: 'Music stems delivered', description: 'Music participation tied to final stems and track cutdown exports.', stage: 'Delivery', points: 106, status: 'vesting', owner: 'Isabella Martinez', dueLabel: 'Label accounting cycle' },
    { id: 'pma-3-foley', projectId: 'project-3', title: 'Texture foley package', description: 'Foley points pending label review on track three and four.', stage: 'Review', points: 32, status: 'pending', owner: 'Sophie Anderson', dueLabel: 'Pending notes' },
  ],
};

export function getParticipationAllocationsForProject(projectId: string): ParticipationPointAllocation[] {
  return PROJECT_POINT_ALLOCATIONS[projectId] ?? [];
}

export function getParticipationMilestonesForProject(projectId: string): ParticipationMilestoneAward[] {
  return PROJECT_MILESTONE_AWARDS[projectId] ?? [];
}

export function getParticipationAllocationsForUser(projectId: string, userId?: string): ParticipationPointAllocation[] {
  if (!userId) return [];
  return getParticipationAllocationsForProject(projectId).filter((allocation) => allocation.contributorUserId === userId);
}

export function summariseCommercialProject(project: CommercialProject) {
  const roleModes = new Set(project.openRoles.map((role) => role.compensationMode));
  const hasRevShare = roleModes.has('rev-share') || roleModes.has('hybrid');
  const hasFixed = roleModes.has('fixed') || roleModes.has('hybrid');
  const model = hasRevShare && hasFixed ? 'Hybrid' : hasRevShare ? 'Participation' : 'Cash';
  const openPointRoles = project.openRoles.filter((role) => role.compensationMode === 'rev-share' || role.compensationMode === 'hybrid').length;
  const waterfall = project.revenueWaterfall;
  return {
    model,
    openPointRoles,
    participantPool: waterfall ? `${waterfall.participantPoolPercent}% talent pool` : openPointRoles > 0 ? 'Backend pool disclosed' : 'Cash terms disclosed',
    revenueTrigger: waterfall ? `After ${waterfall.recoupmentOrder[0]?.label ?? 'recoupment'} waterfall` : 'Terms confirmed in deal room',
    roleTerms: project.openRoles.map((role) => role.compensationDetail).slice(0, 3),
  };
}

export function summariseRoleParticipation(role: CommercialRole) {
  if (role.compensationMode === 'fixed') return 'Cash fee only';
  if (role.compensationMode === 'deferred') return 'Deferred fee; vesting depends on approved milestones';
  if (role.compensationMode === 'rev-share') return 'Participation-only role linked to project earnings pool';
  return 'Hybrid role: cash plus participation upside';
}

export function summariseTalentParticipation(talent: TalentProfile) {
  const credits = talent.verifiedCredits.length;
  const completedDeals = talent.completedDeals ?? credits;
  const preferredModel = talent.dayRate ? 'Cash or hybrid' : 'Hybrid / participation';
  const earnedPoints = 120 + credits * 45;
  const approvedMilestones = Math.max(credits * 3, completedDeals * 2);
  return {
    preferredModel,
    earnedPoints,
    approvedMilestones,
    participationHistory: `${credits} verified productions with contribution-based records`,
    payoutReadiness: completedDeals > 5 ? 'Experienced with deal-room approvals' : 'Available for structured milestone awards',
  };
}

export function getProjectTypeLabel(project: ProjectWithDeliverables): string {
  if (project.type === 'tv') return 'Series production';
  if (project.type === 'movie') return 'Feature production';
  if (project.type === 'music') return 'Visual album production';
  return 'Production';
}
