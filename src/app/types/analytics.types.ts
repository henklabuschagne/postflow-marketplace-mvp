/**
 * Phase 6: Reporting & Analytics Types
 *
 * All analytics metrics are computed from existing store data
 * (projects, deliverables, approvals, versions, comments, schedule).
 * No new persistent state is needed — these are derived/computed types.
 */

// ─── Date Range & Filters ────────────────────────────────────────────

export type AnalyticsTimeRange = 'week' | 'month' | 'quarter' | 'year' | 'all';

export interface AnalyticsDateRange {
  from: string; // ISO date
  to: string;   // ISO date
}

export interface AnalyticsFilter {
  projectId?: string;
  deliverableId?: string;
  workflowType?: string;
  userId?: string;
  dateRange?: AnalyticsDateRange;
  timeRange?: AnalyticsTimeRange;
}

// ─── Time Series ─────────────────────────────────────────────────────

export interface AnalyticsTimeSeriesPoint {
  label: string;       // e.g. "W48", "Jan", "2026-03-01"
  value: number;
}

export interface AnalyticsTimeSeries {
  label: string;       // series name (e.g. "Versions Uploaded")
  color: string;       // hex color
  data: AnalyticsTimeSeriesPoint[];
}

// ─── Project-Level Analytics ─────────────────────────────────────────

export interface ProjectAnalyticsMetric {
  projectId: string;
  projectName: string;
  projectType: string;

  // Deliverable counts
  totalDeliverables: number;
  completedDeliverables: number;
  inProgressDeliverables: number;
  blockedDeliverables: number;
  notStartedDeliverables: number;

  // Version metrics
  totalVersions: number;
  versionsThisWeek: number;
  versionVelocityTrend: number; // % change vs previous period

  // Approval metrics
  totalApprovals: number;
  pendingApprovals: number;
  approvedCount: number;
  rejectedCount: number;
  approvalRate: number;             // % approved of completed reviews
  avgApprovalTurnaroundHours: number;

  // Comment metrics
  totalComments: number;
  openComments: number;
  resolvedComments: number;
  commentResolutionRate: number;    // % resolved of total

  // Team
  teamSize: number;
}

// ─── Org-Level Analytics (aggregated across projects) ────────────────

export interface OrgAnalytics {
  orgId: string;
  orgName: string;

  // Totals
  totalProjects: number;
  activeProjects: number;
  totalDeliverables: number;
  completedDeliverables: number;
  totalVersions: number;
  totalComments: number;
  totalTeamMembers: number;

  // Rates
  overallApprovalRate: number;
  overallCommentResolutionRate: number;
  avgReviewTurnaroundHours: number;

  // Per-project breakdown
  projectMetrics: ProjectAnalyticsMetric[];

  // Time series
  weeklyActivity: WeeklyActivityPoint[];

  // Distribution
  workflowDistribution: WorkflowDistributionEntry[];
  deliverableStatusBreakdown: StatusBreakdownEntry[];

  // Review trend
  reviewTurnaroundTrend: ReviewTrendPoint[];

  // Attention items
  attentionItems: AttentionItem[];
}

// ─── Team Analytics ──────────────────────────────────────────────────

export interface TeamMemberAnalytics {
  userId: string;
  userName: string;
  userRole: string;
  avatar?: string;

  // Contributions
  versionsUploaded: number;
  commentsCreated: number;
  commentsResolved: number;
  approvalsGiven: number;
  approvalsReceived: number;
  tasksCompleted: number;
  tasksAssigned: number;

  // Responsiveness
  avgResponseTimeHours: number;
  avgApprovalTurnaroundHours: number;

  // Activity trend (recent 8 weeks)
  weeklyActivityTrend: AnalyticsTimeSeriesPoint[];
}

export interface TeamAnalytics {
  projectId: string;
  projectName: string;
  totalMembers: number;
  members: TeamMemberAnalytics[];

  // Team-wide aggregates
  avgVersionsPerMember: number;
  avgCommentsPerMember: number;
  topContributor: { name: string; metric: string; value: number } | null;
  bottleneck: { name: string; metric: string; value: number } | null;
}

// ─── Workflow Analytics ──────────────────────────────────────────────

export interface WorkflowStatusDuration {
  statusName: string;
  statusColor: string;
  avgDurationHours: number;
  minDurationHours: number;
  maxDurationHours: number;
  currentCount: number; // how many deliverables are currently in this status
}

export interface WorkflowAnalytics {
  workflowType: string;
  workflowLabel: string;
  color: string;

  // Status time-in-state
  statusDurations: WorkflowStatusDuration[];

  // Transition frequency
  totalTransitions: number;
  avgTransitionsToCompletion: number;

  // Bottleneck detection
  bottleneckStatus: string | null;     // longest avg duration
  bottleneckAvgHours: number;

  // Versions in this workflow
  totalVersions: number;
  latestVersionDate: string | null;

  // Approval metrics for this workflow
  approvalRate: number;
  avgApprovalTurnaroundHours: number;
}

// ─── Supporting chart data types ─────────────────────────────────────

export interface WeeklyActivityPoint {
  week: string;
  versions: number;
  comments: number;
  approvals: number;
}

export interface WorkflowDistributionEntry {
  name: string;
  value: number; // percentage
  color: string;
}

export interface StatusBreakdownEntry {
  name: string;
  value: number; // count
  color: string;
}

export interface ReviewTrendPoint {
  label: string;   // month label
  avgHours: number;
  target: number;
}

export interface AttentionItem {
  projectId: string;
  projectName: string;
  reasons: string[];  // e.g. "3 blocked deliverables", "45% approval rate"
  severity: 'warning' | 'critical';
}
