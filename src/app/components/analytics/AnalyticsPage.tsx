import { useState, useEffect } from 'react';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import {
  TrendingUp, TrendingDown, Clock, Users, CheckCircle2,
  Film, Clapperboard, FileVideo, AlertTriangle,
  ChevronDown, ChevronRight, MessageSquare, GitBranch, Loader2,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area, Line,
} from 'recharts';
import { useAppStore } from '../../hooks/useAppStore';
import type {
  OrgAnalytics,
  ProjectAnalyticsMetric,
  WeeklyActivityPoint,
  WorkflowDistributionEntry,
  StatusBreakdownEntry,
  ReviewTrendPoint,
  AttentionItem,
} from '../../types/analytics.types';

interface AnalyticsPageProps {
  organizationId: string;
  organizationName: string;
}

export function AnalyticsPage({ organizationId, organizationName }: AnalyticsPageProps) {
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [orgAnalytics, setOrgAnalytics] = useState<OrgAnalytics | null>(null);

  // Defer chart rendering until after mount so ResponsiveContainer can measure the DOM
  const [chartsReady, setChartsReady] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setChartsReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  // Fetch analytics from store via API layer
  const { actions } = useAppStore('projects', 'deliverables', 'approvals', 'versions', 'comments');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    actions.getOrgAnalytics(organizationId).then(result => {
      if (!cancelled && result.success) {
        setOrgAnalytics(result.data);
      }
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [organizationId, actions]);

  // Derived values
  const projectMetrics = orgAnalytics?.projectMetrics ?? [];
  const weeklyActivity = orgAnalytics?.weeklyActivity ?? [];
  const workflowDistribution = orgAnalytics?.workflowDistribution ?? [];
  const deliverableStatusBreakdown = orgAnalytics?.deliverableStatusBreakdown ?? [];
  const reviewTrend = orgAnalytics?.reviewTurnaroundTrend ?? [];
  const attentionItems = orgAnalytics?.attentionItems ?? [];

  const totalDeliverables = orgAnalytics?.totalDeliverables ?? 0;
  const totalCompleted = orgAnalytics?.completedDeliverables ?? 0;
  const totalVersions = orgAnalytics?.totalVersions ?? 0;
  const totalComments = orgAnalytics?.totalComments ?? 0;
  const totalTeamMembers = orgAnalytics?.totalTeamMembers ?? 0;
  const avgReviewAll = orgAnalytics?.avgReviewTurnaroundHours ?? 0;
  const overallApprovalRate = orgAnalytics?.overallApprovalRate ?? 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading analytics...</span>
      </div>
    );
  }

  return (
    <div className="pf-page-shell bg-background p-4 sm:p-6 w-full max-w-full overflow-x-hidden">
      <div className="space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-3">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Film className="w-5 h-5 text-muted-foreground" />
              <Badge variant="secondary" className="text-xs bg-green-500/10 text-green-600">
                <TrendingUp className="w-3 h-3 mr-0.5" />{orgAnalytics?.activeProjects ?? 0}
              </Badge>
            </div>
            <p className="text-2xl font-bold">{orgAnalytics?.totalProjects ?? 0}</p>
            <p className="text-xs text-muted-foreground">Total Projects</p>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Clapperboard className="w-5 h-5 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{totalCompleted}/{totalDeliverables}</span>
            </div>
            <p className="text-2xl font-bold">{totalDeliverables}</p>
            <p className="text-xs text-muted-foreground">Total Deliverables</p>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between mb-2">
              <FileVideo className="w-5 h-5 text-muted-foreground" />
              <Badge variant="secondary" className="text-xs bg-blue-500/10 text-blue-600">
                <GitBranch className="w-3 h-3 mr-0.5" />{totalVersions}
              </Badge>
            </div>
            <p className="text-2xl font-bold">{totalVersions}</p>
            <p className="text-xs text-muted-foreground">Total Versions</p>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Clock className="w-5 h-5 text-muted-foreground" />
              <Badge variant="secondary" className={`text-xs ${avgReviewAll <= 3 ? 'bg-green-500/10 text-green-600' : 'bg-orange-500/10 text-orange-600'}`}>
                {avgReviewAll > 0 ? <><TrendingDown className="w-3 h-3 mr-0.5" />improving</> : '—'}
              </Badge>
            </div>
            <p className="text-2xl font-bold">{avgReviewAll}h</p>
            <p className="text-xs text-muted-foreground">Avg Review Time</p>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between mb-2">
              <CheckCircle2 className="w-5 h-5 text-muted-foreground" />
              <Badge variant="secondary" className={`text-xs ${overallApprovalRate >= 80 ? 'bg-green-500/10 text-green-600' : 'bg-orange-500/10 text-orange-600'}`}>
                {overallApprovalRate}%
              </Badge>
            </div>
            <p className="text-2xl font-bold">{overallApprovalRate}%</p>
            <p className="text-xs text-muted-foreground">Approval Rate</p>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between mb-2">
              <Users className="w-5 h-5 text-muted-foreground" />
              <Badge variant="secondary" className="text-xs bg-blue-500/10 text-blue-600">
                <MessageSquare className="w-3 h-3 mr-0.5" />{totalComments}
              </Badge>
            </div>
            <p className="text-2xl font-bold">{totalTeamMembers}</p>
            <p className="text-xs text-muted-foreground">Team Members</p>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly Activity */}
          <Card className="p-5">
            <h3 className="font-semibold mb-4">Weekly Activity</h3>
            <div className="h-64">
              {chartsReady && weeklyActivity.length > 0 && (
              <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                <BarChart data={weeklyActivity}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="week" className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar key="bar-versions" dataKey="versions" fill="#3B82F6" name="Versions" radius={[2, 2, 0, 0]} />
                  <Bar key="bar-comments" dataKey="comments" fill="#8B5CF6" name="Comments" radius={[2, 2, 0, 0]} />
                  <Bar key="bar-approvals" dataKey="approvals" fill="#22C55E" name="Approvals" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              )}
              {weeklyActivity.length === 0 && (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                  No activity data yet
                </div>
              )}
            </div>
          </Card>

          {/* Review Turnaround Trend */}
          <Card className="p-5">
            <h3 className="font-semibold mb-4">Review Turnaround Trend</h3>
            <div className="h-64">
              {chartsReady && reviewTrend.length > 0 && (
              <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                <AreaChart data={reviewTrend}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="label" className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis className="text-xs" tick={{ fill: 'hsl(var(--muted-foreground))' }} unit="h" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => [`${value}h`, '']}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area key="area-avgHours" type="monotone" dataKey="avgHours" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.1} name="Avg Review Time" />
                  <Line key="line-target" type="monotone" dataKey="target" stroke="#EF4444" strokeDasharray="5 5" name="Target" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
              )}
            </div>
          </Card>
        </div>

        {/* Distribution Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Workflow Distribution */}
          <Card className="p-5">
            <h3 className="font-semibold mb-4">Workflow Distribution</h3>
            <div className="h-48">
              {chartsReady && workflowDistribution.length > 0 && (
              <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                <PieChart>
                  <Pie
                    data={workflowDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                  >
                    {workflowDistribution.map((entry, index) => (
                      <Cell key={`wf-${entry.name ?? index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => [`${value}%`, '']}
                  />
                </PieChart>
              </ResponsiveContainer>
              )}
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-2">
              {workflowDistribution.map((w) => (
                <div key={w.name} className="flex items-center gap-2 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: w.color }} />
                  <span className="text-muted-foreground">{w.name}</span>
                  <span className="ml-auto font-medium">{w.value}%</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Deliverable Status */}
          <Card className="p-5">
            <h3 className="font-semibold mb-4">Deliverable Status</h3>
            <div className="h-48">
              {chartsReady && deliverableStatusBreakdown.length > 0 && (
              <ResponsiveContainer width="100%" height="100%" minWidth={1} minHeight={1}>
                <PieChart>
                  <Pie
                    data={deliverableStatusBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                  >
                    {deliverableStatusBreakdown.map((entry, index) => (
                      <Cell key={`ds-${entry.name ?? index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              )}
            </div>
            <div className="space-y-1 mt-2">
              {deliverableStatusBreakdown.map((s) => (
                <div key={s.name} className="flex items-center gap-2 text-xs">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} />
                  <span className="text-muted-foreground">{s.name}</span>
                  <span className="ml-auto font-medium">{s.value}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Attention Needed */}
          <Card className="p-5">
            <h3 className="font-semibold mb-4">Attention Needed</h3>
            <div className="space-y-3">
              {attentionItems.map((item) => (
                <div key={item.projectId} className="p-3 rounded-lg border border-border bg-muted/20">
                  <div className="flex items-center gap-2 mb-1.5">
                    <AlertTriangle className={`w-4 h-4 flex-shrink-0 ${item.severity === 'critical' ? 'text-red-600' : 'text-amber-600'}`} />
                    <span className="text-sm font-medium">{item.projectName}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    {item.reasons.map((reason, i) => (
                      <span key={i} className={item.severity === 'critical' ? 'text-red-600' : 'text-amber-600'}>
                        {reason}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              {attentionItems.length === 0 && (
                <div className="text-center py-6 text-muted-foreground text-sm">
                  <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-green-600" />
                  All projects on track
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Per-Project Breakdown */}
        <Card className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border">
            <h3 className="font-semibold">Project Breakdown</h3>
          </div>
          <div className="divide-y divide-border">
            {projectMetrics.map((project) => {
              const isExpanded = expandedProject === project.projectId;
              const completionPct = project.totalDeliverables > 0
                ? Math.round((project.completedDeliverables / project.totalDeliverables) * 100)
                : 0;

              return (
                <div key={project.projectId}>
                  <button
                    onClick={() => setExpandedProject(isExpanded ? null : project.projectId)}
                    className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-muted/30 transition-colors"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    )}
                    <span className="font-medium text-sm min-w-[200px] text-left">{project.projectName}</span>

                    {/* Progress bar */}
                    <div className="flex-1 max-w-xs">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${completionPct}%`,
                              backgroundColor: completionPct === 100 ? '#22C55E' : completionPct >= 50 ? '#3B82F6' : '#F59E0B',
                            }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground w-8">{completionPct}%</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 text-xs text-muted-foreground">
                      <span>{project.totalDeliverables} deliverables</span>
                      <span>{project.totalVersions} versions</span>
                      <span>{project.avgApprovalTurnaroundHours}h review</span>
                      <span className={project.approvalRate >= 80 ? 'text-green-600' : project.approvalRate >= 60 ? 'text-amber-600' : 'text-red-600'}>
                        {project.approvalRate}% approved
                      </span>
                      <span>{project.teamSize} members</span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-5 py-4 pl-12 bg-muted/10 border-t border-border/50">
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div className="p-3 rounded-lg bg-green-500/5 border border-green-500/20">
                          <div className="text-lg font-bold text-green-600">{project.completedDeliverables}</div>
                          <div className="text-xs text-muted-foreground">Completed</div>
                        </div>
                        <div className="p-3 rounded-lg bg-blue-500/5 border border-blue-500/20">
                          <div className="text-lg font-bold text-blue-600">{project.inProgressDeliverables}</div>
                          <div className="text-xs text-muted-foreground">In Progress</div>
                        </div>
                        <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/20">
                          <div className="text-lg font-bold text-red-600">{project.blockedDeliverables}</div>
                          <div className="text-xs text-muted-foreground">Blocked</div>
                        </div>
                        <div className="p-3 rounded-lg bg-gray-500/5 border border-gray-500/20">
                          <div className="text-lg font-bold">{project.notStartedDeliverables}</div>
                          <div className="text-xs text-muted-foreground">Not Started</div>
                        </div>
                        <div className="p-3 rounded-lg bg-purple-500/5 border border-purple-500/20">
                          <div className="text-lg font-bold text-purple-600">{project.totalComments}</div>
                          <div className="text-xs text-muted-foreground">
                            Comments ({project.commentResolutionRate}% resolved)
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            {projectMetrics.length === 0 && (
              <div className="py-8 text-center text-muted-foreground text-sm">
                No projects found for this organization
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}