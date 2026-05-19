import type { User } from './mockData';

export type DashboardStat = {
  id: string;
  label: string;
  value: string;
  trend: string;
  trendTone: 'positive' | 'neutral' | 'warning';
};

export type DashboardDeal = {
  id: string;
  title: string;
  role: string;
  budget: string;
  progress: number;
  nextMilestone: string;
};

export type DashboardTransaction = {
  id: string;
  type: 'Payout' | 'Escrow' | 'Royalty' | 'Milestone' | 'Invoice';
  project: string;
  amount: number;
  date: string;
  status: 'Completed' | 'Pending' | 'Processing';
};

export type DashboardAlert = {
  id: string;
  title: string;
  description: string;
  tone: 'success' | 'warning' | 'info';
  age: string;
};

export type DashboardFocusItem = {
  id: string;
  label: string;
  value: string;
  description: string;
  tone: 'primary' | 'success' | 'warning' | 'neutral';
};

export type UserDashboardMockData = {
  badge: string;
  title: string;
  subtitle: string;
  chartTitle: string;
  chartSubtitle: string;
  activePanelTitle: string;
  transactionPanelTitle: string;
  alertPanelTitle: string;
  primaryActionLabel: string;
  primaryActionRoute?: string;
  roleFocusTitle?: string;
  roleFocusDescription?: string;
  roleFocusItems?: DashboardFocusItem[];
  emptyActiveTitle?: string;
  emptyActiveDescription?: string;
  emptyTransactionsTitle?: string;
  emptyTransactionsDescription?: string;
  stats: DashboardStat[];
  earningsData: Array<{ month: string; amount: number }>;
  activeDeals: DashboardDeal[];
  recentTransactions: DashboardTransaction[];
  alerts: DashboardAlert[];
};

const commonMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

const fallbackTalentDashboard: UserDashboardMockData = {
  badge: 'Talent Dashboard',
  title: 'My Production Revenue',
  subtitle: 'Track your assigned work, milestone value, payout history, and production activity.',
  chartTitle: 'Earnings History',
  chartSubtitle: 'Monthly revenue from assigned production work',
  activePanelTitle: 'Active Assignments',
  transactionPanelTitle: 'Recent Payouts',
  alertPanelTitle: 'Milestone Updates',
  primaryActionLabel: 'View My Projects',
  primaryActionRoute: '/app/projects',
  roleFocusTitle: 'My work focus',
  roleFocusDescription: 'Your dashboard is scoped to assigned work, approved milestones, and participation value — not organisation-wide finances.',
  roleFocusItems: [
    { id: 'assigned-work', label: 'Assigned work', value: '2 productions', description: 'Only productions you are attached to are shown here.', tone: 'primary' },
    { id: 'pending-review', label: 'Pending review', value: '2 milestones', description: 'Submit or respond to review notes before payout release.', tone: 'warning' },
    { id: 'participation', label: 'Participation', value: 'Earned + pending', description: 'Points and milestone value are tracked per production.', tone: 'success' },
  ],
  emptyActiveTitle: 'No assigned productions yet',
  emptyActiveDescription: 'When a producer accepts your application or assigns you to a role, your active productions and deliverables will appear here.',
  emptyTransactionsTitle: 'No payouts or milestone activity yet',
  emptyTransactionsDescription: 'Approved milestones, escrow releases, participation earnings, and payouts will appear here once work starts.',
  stats: [
    { id: 'earnings', label: 'Total Earnings', value: '$18,450.00', trend: '+8.4%', trendTone: 'positive' },
    { id: 'contracts', label: 'Contract Value', value: '$24,000.00', trend: '2 Active', trendTone: 'neutral' },
    { id: 'royalties', label: 'Royalty Yield', value: '$1,120.40', trend: '5.8% YTD', trendTone: 'positive' },
    { id: 'next', label: 'Next Payout', value: '$900.00', trend: '2 Pending', trendTone: 'warning' },
  ],
  earningsData: commonMonths.map((month, index) => ({ month, amount: [1800, 2200, 2600, 3100, 3350, 3950][index] })),
  activeDeals: [
    { id: 'fallback-1', title: 'Dark Waters', role: 'Workflow Contributor', budget: '$12,000', progress: 72, nextMilestone: 'Department review package' },
    { id: 'fallback-2', title: 'Night Runner', role: 'Finishing Support', budget: '$8,500', progress: 44, nextMilestone: 'Version review notes' },
  ],
  recentTransactions: [
    { id: 'fallback-tx-1', type: 'Payout', project: 'Dark Waters', amount: 1200, date: 'Apr 18, 2026', status: 'Completed' },
    { id: 'fallback-tx-2', type: 'Escrow', project: 'Night Runner', amount: 900, date: 'Apr 15, 2026', status: 'Pending' },
  ],
  alerts: [
    { id: 'fallback-alert-1', title: 'Review Notes Ready', description: 'New notes are available on your assigned deliverable.', tone: 'info', age: '2 Hours Ago' },
    { id: 'fallback-alert-2', title: 'Escrow Processing', description: 'A pending milestone payout is being processed.', tone: 'warning', age: '5 Hours Ago' },
  ],
};

const dashboardsByEmail: Record<string, UserDashboardMockData> = {
  'admin@postflow.com': {
    badge: 'Administrator Dashboard',
    title: 'Welcome back, Michael Rodriguez',
    subtitle: 'Organisation-wide revenue, projects, team activity, and commercial health for Apex Post Studios.',
    chartTitle: 'Organisation Revenue',
    chartSubtitle: 'Combined monthly revenue across active tenant productions',
    activePanelTitle: 'Active Productions',
    transactionPanelTitle: 'Recent Organisation Payments',
    alertPanelTitle: 'Operational Alerts',
    primaryActionLabel: 'Manage Projects',
    primaryActionRoute: '/app/projects',
    roleFocusTitle: 'Organisation command view',
    roleFocusDescription: 'This view is for the tenant owner: production health, hiring demand, payables, and participation exposure across the business.',
    roleFocusItems: [
      { id: 'open-roles', label: 'Open roles', value: '11 roles', description: 'Recruitment is active across Dark Waters, Night Runner, and Summer Breeze.', tone: 'primary' },
      { id: 'points', label: 'Participation pool', value: '2,450 pts', description: 'Allocated and pending participation points across active productions.', tone: 'success' },
      { id: 'risk', label: 'Delivery risk', value: '2 flags', description: 'QC and schedule items that need owner attention.', tone: 'warning' },
    ],
    stats: [
      { id: 'revenue', label: 'Organisation Revenue', value: '$188,420.00', trend: '+18.6%', trendTone: 'positive' },
      { id: 'contracts', label: 'Contracted Pipeline', value: '$412,000.00', trend: '7 Active', trendTone: 'neutral' },
      { id: 'margin', label: 'Gross Margin', value: '31.4%', trend: '+4.2%', trendTone: 'positive' },
      { id: 'payables', label: 'Pending Payables', value: '$24,800.00', trend: '9 Items', trendTone: 'warning' },
    ],
    earningsData: commonMonths.map((month, index) => ({ month, amount: [58000, 64000, 72000, 84500, 91600, 104000][index] })),
    activeDeals: [
      { id: 'admin-d-1', title: 'Dark Waters', role: 'Full post-production package', budget: '$185,000', progress: 78, nextMilestone: 'Final QC sign-off' },
      { id: 'admin-d-2', title: 'Night Runner', role: 'Multi-format finishing', budget: '$142,500', progress: 52, nextMilestone: 'IMAX grade review' },
      { id: 'admin-d-3', title: 'Summer Breeze', role: 'Visual album delivery', budget: '$84,500', progress: 61, nextMilestone: 'Track 3 final approval' },
    ],
    recentTransactions: [
      { id: 'admin-tx-1', type: 'Invoice', project: 'Dark Waters', amount: 42000, date: 'Apr 18, 2026', status: 'Completed' },
      { id: 'admin-tx-2', type: 'Milestone', project: 'Night Runner', amount: 28000, date: 'Apr 15, 2026', status: 'Processing' },
      { id: 'admin-tx-3', type: 'Payout', project: 'Summer Breeze', amount: 12400, date: 'Apr 12, 2026', status: 'Completed' },
    ],
    alerts: [
      { id: 'admin-a-1', title: 'Delivery Risk Flag', description: 'Night Runner IMAX delivery has one unresolved QC dependency.', tone: 'warning', age: '1 Hour Ago' },
      { id: 'admin-a-2', title: 'Milestone Closed', description: 'Dark Waters final mix milestone has been approved for invoicing.', tone: 'success', age: '3 Hours Ago' },
    ],
  },
  'producer@postflow.com': {
    badge: 'Producer Dashboard',
    title: 'Production Command Centre',
    subtitle: 'Track project progress, review bottlenecks, milestone payments, and delivery risk across your slate.',
    chartTitle: 'Managed Production Value',
    chartSubtitle: 'Monthly commercial value from productions you manage',
    activePanelTitle: 'Managed Projects',
    transactionPanelTitle: 'Recent Milestones',
    alertPanelTitle: 'Producer Alerts',
    primaryActionLabel: 'View Projects',
    primaryActionRoute: '/app/projects',
    roleFocusTitle: 'Producer operating view',
    roleFocusDescription: 'This view keeps production decisions front and centre: bottlenecks, reviews, workload, and upcoming delivery risk.',
    roleFocusItems: [
      { id: 'review-queue', label: 'Review queue', value: '6 items', description: 'Versions, cuts, and packages awaiting producer decision.', tone: 'warning' },
      { id: 'team-load', label: 'Team workload', value: 'Balanced', description: 'Most departments have capacity except VFX finishing.', tone: 'success' },
      { id: 'schedule-risk', label: 'Schedule risk', value: '1 deadline', description: 'Night Runner streaming package needs attention this week.', tone: 'primary' },
    ],
    stats: [
      { id: 'managed', label: 'Managed Value', value: '$94,750.00', trend: '+11.2%', trendTone: 'positive' },
      { id: 'active', label: 'Active Contracts', value: '$127,500.00', trend: '3 Active', trendTone: 'neutral' },
      { id: 'royalties', label: 'Producer Share', value: '$7,840.00', trend: '8.6% YTD', trendTone: 'positive' },
      { id: 'next', label: 'Next Milestone', value: '$12,000.00', trend: 'Due Soon', trendTone: 'warning' },
    ],
    earningsData: commonMonths.map((month, index) => ({ month, amount: [9800, 11600, 12400, 15100, 16400, 18750][index] })),
    activeDeals: [
      { id: 'producer-d-1', title: 'Dark Waters', role: 'Post Producer', budget: '$58,000', progress: 82, nextMilestone: 'Producer lock approval' },
      { id: 'producer-d-2', title: 'Night Runner', role: 'Delivery Producer', budget: '$44,500', progress: 49, nextMilestone: 'Streaming package review' },
      { id: 'producer-d-3', title: 'Summer Breeze', role: 'Creative Producer', budget: '$25,000', progress: 67, nextMilestone: 'Track sequence approval' },
    ],
    recentTransactions: [
      { id: 'producer-tx-1', type: 'Milestone', project: 'Dark Waters', amount: 12000, date: 'Apr 18, 2026', status: 'Completed' },
      { id: 'producer-tx-2', type: 'Escrow', project: 'Night Runner', amount: 8500, date: 'Apr 15, 2026', status: 'Pending' },
      { id: 'producer-tx-3', type: 'Royalty', project: 'Summer Breeze', amount: 1240, date: 'Apr 10, 2026', status: 'Completed' },
    ],
    alerts: [
      { id: 'producer-a-1', title: 'Approval Queue Updated', description: 'Three deliverables require producer review today.', tone: 'warning', age: '40 Minutes Ago' },
      { id: 'producer-a-2', title: 'Client Approval Received', description: 'Summer Breeze track two has moved to final delivery.', tone: 'success', age: '4 Hours Ago' },
    ],
  },
  'editor@postflow.com': {
    ...fallbackTalentDashboard,
    title: 'Editing Revenue & Assignments',
    subtitle: 'Your editing assignments, review milestones, and payout history across Dark Waters and Night Runner.',
    roleFocusTitle: 'Editing focus',
    roleFocusDescription: 'Your view is centred on assigned cuts, conform work, review notes, and milestone-linked participation value.',
    roleFocusItems: [
      { id: 'cut-lock', label: 'Cut status', value: '1 lock pending', description: 'Dark Waters final trim pass is the next approval gate.', tone: 'warning' },
      { id: 'versions', label: 'Version activity', value: '5 updates', description: 'Recent edits and notes across assigned deliverables.', tone: 'primary' },
      { id: 'points', label: 'Participation', value: '185 pts', description: 'Approved and pending editing participation points.', tone: 'success' },
    ],
    stats: [
      { id: 'earnings', label: 'Editing Earnings', value: '$26,850.00', trend: '+9.6%', trendTone: 'positive' },
      { id: 'contracts', label: 'Edit Contract Value', value: '$31,500.00', trend: '2 Active', trendTone: 'neutral' },
      { id: 'royalties', label: 'Cut Bonus Pool', value: '$2,420.00', trend: '7.1% YTD', trendTone: 'positive' },
      { id: 'next', label: 'Next Payout', value: '$1,800.00', trend: 'Picture Lock', trendTone: 'warning' },
    ],
    earningsData: commonMonths.map((month, index) => ({ month, amount: [2600, 3200, 3800, 4100, 5600, 7550][index] })),
    activeDeals: [
      { id: 'editor-d-1', title: 'Dark Waters', role: 'Lead Editor', budget: '$18,000', progress: 88, nextMilestone: 'Final trim pass' },
      { id: 'editor-d-2', title: 'Night Runner', role: 'Conform Editor', budget: '$13,500', progress: 54, nextMilestone: 'Streaming conform notes' },
    ],
    recentTransactions: [
      { id: 'editor-tx-1', type: 'Payout', project: 'Dark Waters', amount: 2800, date: 'Apr 18, 2026', status: 'Completed' },
      { id: 'editor-tx-2', type: 'Escrow', project: 'Night Runner', amount: 1800, date: 'Apr 15, 2026', status: 'Pending' },
    ],
  },
  'colorist@postflow.com': {
    ...fallbackTalentDashboard,
    title: 'Color Revenue & Assignments',
    subtitle: 'Your grading work, active color reviews, and payout history across Night Runner and Summer Breeze.',
    roleFocusTitle: 'Color focus',
    roleFocusDescription: 'Your view is centred on grade passes, review readiness, HDR/SDR deliverables, and approved finishing milestones.',
    roleFocusItems: [
      { id: 'grade-review', label: 'Grade reviews', value: '3 active', description: 'Night Runner and Summer Breeze have active color review items.', tone: 'primary' },
      { id: 'hdr', label: 'HDR dependency', value: 'Due soon', description: 'IMAX HDR review is the next high-impact milestone.', tone: 'warning' },
      { id: 'points', label: 'Participation', value: '210 pts', description: 'Approved and pending color/finishing participation points.', tone: 'success' },
    ],
    stats: [
      { id: 'earnings', label: 'Color Earnings', value: '$31,200.00', trend: '+14.8%', trendTone: 'positive' },
      { id: 'contracts', label: 'Grade Contract Value', value: '$39,000.00', trend: '2 Active', trendTone: 'neutral' },
      { id: 'royalties', label: 'Finishing Bonus', value: '$3,860.00', trend: '9.4% YTD', trendTone: 'positive' },
      { id: 'next', label: 'Next Payout', value: '$2,400.00', trend: 'HDR Pass', trendTone: 'warning' },
    ],
    earningsData: commonMonths.map((month, index) => ({ month, amount: [3100, 3600, 4700, 5200, 6500, 8100][index] })),
    activeDeals: [
      { id: 'color-d-1', title: 'Night Runner', role: 'Lead Colorist', budget: '$24,000', progress: 64, nextMilestone: 'IMAX HDR review' },
      { id: 'color-d-2', title: 'Summer Breeze', role: 'Look Development', budget: '$15,000', progress: 72, nextMilestone: 'Neon Lights final grade' },
    ],
    recentTransactions: [
      { id: 'color-tx-1', type: 'Payout', project: 'Night Runner', amount: 3200, date: 'Apr 18, 2026', status: 'Completed' },
      { id: 'color-tx-2', type: 'Milestone', project: 'Summer Breeze', amount: 2400, date: 'Apr 12, 2026', status: 'Processing' },
    ],
  },
  'vfx@postflow.com': {
    ...fallbackTalentDashboard,
    title: 'VFX Revenue & Assignments',
    subtitle: 'Your VFX shot packages, review states, and payout history across Dark Waters and Night Runner.',
    roleFocusTitle: 'VFX focus',
    roleFocusDescription: 'Your view is centred on shot packages, compositing approvals, review blockers, and shot-linked participation value.',
    roleFocusItems: [
      { id: 'shot-packages', label: 'Shot packages', value: '18 shots', description: 'Creature and city-extension work is active.', tone: 'primary' },
      { id: 'blockers', label: 'Review blockers', value: '2 blockers', description: 'Awaiting plate notes and producer confirmation.', tone: 'warning' },
      { id: 'points', label: 'Participation', value: '235 pts', description: 'Approved and pending VFX participation points.', tone: 'success' },
    ],
    stats: [
      { id: 'earnings', label: 'VFX Earnings', value: '$34,750.00', trend: '+16.1%', trendTone: 'positive' },
      { id: 'contracts', label: 'VFX Contract Value', value: '$48,500.00', trend: '2 Active', trendTone: 'neutral' },
      { id: 'royalties', label: 'Shot Bonus Pool', value: '$4,120.00', trend: '10.3% YTD', trendTone: 'positive' },
      { id: 'next', label: 'Next Payout', value: '$3,000.00', trend: '12 Shots', trendTone: 'warning' },
    ],
    earningsData: commonMonths.map((month, index) => ({ month, amount: [3400, 3900, 5300, 6200, 7100, 8850][index] })),
    activeDeals: [
      { id: 'vfx-d-1', title: 'Dark Waters', role: 'VFX Artist', budget: '$26,000', progress: 76, nextMilestone: 'Creature sequence approval' },
      { id: 'vfx-d-2', title: 'Night Runner', role: 'Compositing Artist', budget: '$22,500', progress: 43, nextMilestone: 'City extension pass' },
    ],
    recentTransactions: [
      { id: 'vfx-tx-1', type: 'Payout', project: 'Dark Waters', amount: 3600, date: 'Apr 18, 2026', status: 'Completed' },
      { id: 'vfx-tx-2', type: 'Escrow', project: 'Night Runner', amount: 3000, date: 'Apr 15, 2026', status: 'Pending' },
    ],
  },
  'sound@postflow.com': {
    ...fallbackTalentDashboard,
    title: 'Sound Revenue & Assignments',
    subtitle: 'Your sound design, ADR, and mix milestones across Dark Waters and Night Runner.',
    roleFocusTitle: 'Sound focus',
    roleFocusDescription: 'Your view is centred on ADR, foley, final mix notes, and sound milestone participation value.',
    roleFocusItems: [
      { id: 'adr', label: 'ADR queue', value: '4 pickups', description: 'Night Runner has pickup items awaiting review.', tone: 'warning' },
      { id: 'mix', label: 'Mix status', value: 'Final pass', description: 'Dark Waters is nearing final mix approval.', tone: 'primary' },
      { id: 'points', label: 'Participation', value: '145 pts', description: 'Approved and pending sound participation points.', tone: 'success' },
    ],
    stats: [
      { id: 'earnings', label: 'Sound Earnings', value: '$22,950.00', trend: '+7.9%', trendTone: 'positive' },
      { id: 'contracts', label: 'Sound Contract Value', value: '$29,500.00', trend: '2 Active', trendTone: 'neutral' },
      { id: 'royalties', label: 'Mix Bonus Pool', value: '$1,680.00', trend: '4.8% YTD', trendTone: 'positive' },
      { id: 'next', label: 'Next Payout', value: '$1,250.00', trend: 'ADR Review', trendTone: 'warning' },
    ],
    earningsData: commonMonths.map((month, index) => ({ month, amount: [2200, 2600, 3300, 3900, 4700, 6250][index] })),
    activeDeals: [
      { id: 'sound-d-1', title: 'Dark Waters', role: 'Sound Designer', budget: '$16,000', progress: 81, nextMilestone: 'Final mix notes' },
      { id: 'sound-d-2', title: 'Night Runner', role: 'ADR / Foley Lead', budget: '$13,500', progress: 38, nextMilestone: 'ADR pickup review' },
    ],
    recentTransactions: [
      { id: 'sound-tx-1', type: 'Payout', project: 'Dark Waters', amount: 1900, date: 'Apr 18, 2026', status: 'Completed' },
      { id: 'sound-tx-2', type: 'Escrow', project: 'Night Runner', amount: 1250, date: 'Apr 13, 2026', status: 'Pending' },
    ],
  },
  'music@postflow.com': {
    ...fallbackTalentDashboard,
    title: 'Music Revenue & Assignments',
    subtitle: 'Your composition, cue delivery, and track-based approvals for Summer Breeze.',
    roleFocusTitle: 'Music focus',
    roleFocusDescription: 'Your view is centred on cues, track locks, publishing participation, and visual-album delivery milestones.',
    roleFocusItems: [
      { id: 'cues', label: 'Cue lock', value: '1 track', description: 'Midnight Drive is the next cue-lock milestone.', tone: 'warning' },
      { id: 'tracks', label: 'Track packages', value: '4 tracks', description: 'Summer Breeze uses track-based delivery and review.', tone: 'primary' },
      { id: 'points', label: 'Participation', value: '160 pts', description: 'Approved and pending music participation points.', tone: 'success' },
    ],
    stats: [
      { id: 'earnings', label: 'Music Earnings', value: '$17,600.00', trend: '+6.2%', trendTone: 'positive' },
      { id: 'contracts', label: 'Composition Value', value: '$21,000.00', trend: '1 Active', trendTone: 'neutral' },
      { id: 'royalties', label: 'Publishing Share', value: '$2,920.00', trend: '12.6% YTD', trendTone: 'positive' },
      { id: 'next', label: 'Next Payout', value: '$1,100.00', trend: 'Cue Lock', trendTone: 'warning' },
    ],
    earningsData: commonMonths.map((month, index) => ({ month, amount: [1500, 1900, 2600, 3100, 3800, 4700][index] })),
    activeDeals: [
      { id: 'music-d-1', title: 'Summer Breeze', role: 'Music Composer', budget: '$21,000', progress: 69, nextMilestone: 'Midnight Drive cue lock' },
    ],
    recentTransactions: [
      { id: 'music-tx-1', type: 'Royalty', project: 'Summer Breeze', amount: 920, date: 'Apr 18, 2026', status: 'Completed' },
      { id: 'music-tx-2', type: 'Escrow', project: 'Summer Breeze', amount: 1100, date: 'Apr 14, 2026', status: 'Pending' },
    ],
  },

  'viewer@postflow.com': {
    badge: 'Viewer Workspace',
    title: 'Shared Productions',
    subtitle: 'A read-only view of productions and deliverables that have been shared with you.',
    chartTitle: 'Shared Activity',
    chartSubtitle: 'Read-only activity across shared production access',
    activePanelTitle: 'Shared Projects',
    transactionPanelTitle: 'Recent Shared Updates',
    alertPanelTitle: 'Viewer Notes',
    primaryActionLabel: 'View Shared Projects',
    primaryActionRoute: '/app/projects',
    roleFocusTitle: 'Read-only access',
    roleFocusDescription: 'Viewer access is intentionally limited. You can inspect shared work, follow progress, and open approved review areas without managing teams or settings.',
    roleFocusItems: [
      { id: 'scope', label: 'Access scope', value: '1 production', description: 'You only see productions explicitly shared with you.', tone: 'primary' },
      { id: 'permissions', label: 'Permissions', value: 'Read-only', description: 'Create, edit, delete, and approval actions are hidden.', tone: 'neutral' },
      { id: 'updates', label: 'New updates', value: '3 items', description: 'Recent version and activity updates are available.', tone: 'success' },
    ],
    stats: [
      { id: 'shared', label: 'Shared Productions', value: '1', trend: 'Scoped', trendTone: 'neutral' },
      { id: 'deliverables', label: 'Visible Deliverables', value: '4', trend: 'Read-only', trendTone: 'neutral' },
      { id: 'updates', label: 'Recent Updates', value: '3', trend: 'This Week', trendTone: 'positive' },
      { id: 'pending', label: 'Actions Required', value: '0', trend: 'View Only', trendTone: 'neutral' },
    ],
    earningsData: commonMonths.map((month, index) => ({ month, amount: [1, 1, 2, 2, 3, 3][index] })),
    activeDeals: [
      { id: 'viewer-d-1', title: 'Night Runner', role: 'Read-only stakeholder access', budget: 'Shared', progress: 52, nextMilestone: 'Streaming package review' },
    ],
    recentTransactions: [
      { id: 'viewer-tx-1', type: 'Milestone', project: 'Night Runner', amount: 0, date: 'Apr 18, 2026', status: 'Completed' },
    ],
    alerts: [
      { id: 'viewer-a-1', title: 'Read-only Mode', description: 'You can view shared production updates but cannot change project data.', tone: 'info', age: 'Now' },
    ],
  },
  'superadmin@postflow.com': {
    badge: 'Platform Owner',
    title: 'Platform Operations',
    subtitle: 'Platform-level product and tenant oversight. Project execution remains tenant-scoped.',
    chartTitle: 'Platform Growth',
    chartSubtitle: 'Mock platform growth indicators for demonstration',
    activePanelTitle: 'Platform Focus Areas',
    transactionPanelTitle: 'Recent Platform Events',
    alertPanelTitle: 'Platform Alerts',
    primaryActionLabel: 'Open Platform Admin',
    primaryActionRoute: '/app/platform',
    roleFocusTitle: 'Platform-only context',
    roleFocusDescription: 'Super Admin should monitor tenants, platform settings, moderation, and system health — not operate inside tenant project work unless intentionally inspecting.',
    roleFocusItems: [
      { id: 'tenants', label: 'Tenants', value: '6 demo tenants', description: 'Platform owner visibility across organisations.', tone: 'primary' },
      { id: 'moderation', label: 'Moderation', value: '2 items', description: 'Marketplace listings requiring platform review.', tone: 'warning' },
      { id: 'health', label: 'System health', value: 'Stable', description: 'No critical platform alerts in the mock environment.', tone: 'success' },
    ],
    stats: [
      { id: 'tenants', label: 'Tenants', value: '6', trend: '+2', trendTone: 'positive' },
      { id: 'projects', label: 'Listed Productions', value: '18', trend: '+5', trendTone: 'positive' },
      { id: 'talent', label: 'Talent Profiles', value: '124', trend: '+12%', trendTone: 'positive' },
      { id: 'alerts', label: 'Platform Alerts', value: '2', trend: 'Review', trendTone: 'warning' },
    ],
    earningsData: commonMonths.map((month, index) => ({ month, amount: [22, 28, 31, 36, 44, 51][index] })),
    activeDeals: [
      { id: 'platform-d-1', title: 'Marketplace Moderation', role: 'Listings requiring review', budget: '2 items', progress: 68, nextMilestone: 'Approve or request changes' },
      { id: 'platform-d-2', title: 'Tenant Onboarding', role: 'New studio setup', budget: '3 tenants', progress: 47, nextMilestone: 'Configure platform access' },
    ],
    recentTransactions: [
      { id: 'platform-tx-1', type: 'Invoice', project: 'Apex Post Studios', amount: 0, date: 'Apr 18, 2026', status: 'Completed' },
    ],
    alerts: [
      { id: 'platform-a-1', title: 'Platform Context', description: 'Use platform pages for tenant/system oversight; project operations stay tenant-scoped.', tone: 'info', age: 'Now' },
    ],
  },
};

export function getDashboardMockDataForUser(user: User | null | undefined): UserDashboardMockData {
  if (!user) return fallbackTalentDashboard;
  return dashboardsByEmail[user.email.toLowerCase()] ?? fallbackTalentDashboard;
}
