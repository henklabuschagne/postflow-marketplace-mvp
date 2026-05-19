/**
 * AI QC Analysis Panel — renders inside QCTab.
 * Gated behind useAI().isFeatureEnabled('qc_analysis').
 */
import { Brain, Loader2, AlertTriangle, AlertCircle, Info, XCircle, Wrench, ChevronDown, ChevronRight, Shield, Users } from 'lucide-react';
import { toast } from 'sonner';
import { useAIUsageTracking } from '../../hooks/useAIUsageTracking';
import { useState, useEffect, useRef } from 'react';
import { api } from '../../lib/api';
import { isApiSuccess } from '../../lib/api/types';
import type { QCAnalysisResult, QCIssue } from '../../lib/api/aiFeatures';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { Button } from '../ui/button';
import { useAuth } from '../../contexts/AuthContext';
import { useAppStore } from '../../hooks/useAppStore';

interface AIQCAnalysisProps {
  deliverableId: string;
  versionId?: string;
}

const SEVERITY_CONFIG: Record<string, { icon: typeof Info; color: string; bg: string; label: string }> = {
  info: { icon: Info, color: 'text-blue-600', bg: 'bg-blue-500/10 border-blue-200', label: 'Info' },
  warning: { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-500/10 border-amber-200', label: 'Warning' },
  error: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-500/10 border-red-200', label: 'Error' },
  critical: { icon: AlertCircle, color: 'text-red-700', bg: 'bg-red-600/10 border-red-300', label: 'Critical' },
};

export function AIQCAnalysis({ deliverableId, versionId = 'latest' }: AIQCAnalysisProps) {
  const [result, setResult] = useState<QCAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);
  const [approvalRequested, setApprovalRequested] = useState(false);
  const { trackAICall } = useAIUsageTracking();
  const { user } = useAuth();
  const { deliverables, projects, teamMembers } = useAppStore('deliverables', 'projects', 'team');

  // Auto-trigger analysis when navigating from an AI-sourced approval review
  const autoTriggeredRef = useRef(false);
  useEffect(() => {
    if (autoTriggeredRef.current || result || loading) return;
    try {
      const hint = localStorage.getItem('postflow-expand-ai-qc');
      if (hint) {
        const { deliverableId: hintDelId, timestamp } = JSON.parse(hint);
        localStorage.removeItem('postflow-expand-ai-qc');
        if (hintDelId === deliverableId && Date.now() - timestamp < 30000) {
          autoTriggeredRef.current = true;
          handleAnalyze();
        }
      }
    } catch { /* ignore */ }
  }, [deliverableId]);

  // Resolve QC-eligible reviewers from project team members
  // Prefers members with 'all' workflows (Producers/Supervisors), then any active member
  const getQCReviewers = (): { name: string; status: 'pending' as const }[] => {
    const deliverable = deliverables.find(d => d.id === deliverableId);
    if (!deliverable) return user ? [{ name: user.name, status: 'pending' }] : [];

    const projectMembers = teamMembers.filter(
      m => m.projectId === deliverable.projectId && m.status === 'active'
    );

    // Priority: members with 'all' workflows (producers/supervisors) or QC-related roles
    const qcEligible = projectMembers.filter(
      m => m.workflows.includes('all') ||
           m.role.toLowerCase().includes('producer') ||
           m.role.toLowerCase().includes('supervisor') ||
           m.role.toLowerCase().includes('qc')
    );

    // Exclude the current user (they're submitting, not reviewing)
    const excludeUser = (list: typeof projectMembers) =>
      list.filter(m => m.name !== user?.name);

    // Try QC-eligible first, then fall back to all project members if excluding the user empties the list
    let candidates = excludeUser(qcEligible);
    if (candidates.length === 0) candidates = excludeUser(projectMembers);

    // Cap at 3 reviewers
    const reviewers = candidates
      .slice(0, 3)
      .map(m => ({ name: m.name, status: 'pending' as const }));

    // If no reviewers found (e.g. solo project), fall back to current user
    return reviewers.length > 0 ? reviewers : (user ? [{ name: user.name, status: 'pending' }] : []);
  };

  const handleAnalyze = async () => {
    setLoading(true);
    const req = { deliverableId, versionId };
    const res = await trackAICall('qc_analysis', () => api.aiFeatures.qcAnalysis(req), req);
    if (isApiSuccess(res)) setResult(res.data);
    else toast.error('QC analysis failed');
    setLoading(false);
  };

  if (!result && !loading) {
    return (
      <Card className="p-6 bg-gradient-to-r from-violet-50/50 to-blue-50/50 border-violet-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
              <Brain className="w-5 h-5 text-violet-600" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">AI Quality Control Analysis</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Automated scan for black frames, audio clipping, loudness compliance, sync issues, and more
              </p>
            </div>
          </div>
          <button
            onClick={handleAnalyze}
            className="px-3 py-1.5 rounded bg-violet-600 text-white text-xs hover:bg-violet-700 transition-colors flex items-center gap-1.5"
          >
            <Brain className="w-3.5 h-3.5" />
            Run AI QC Scan
          </button>
        </div>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="p-6 bg-gradient-to-r from-violet-50/50 to-blue-50/50 border-violet-200">
        <div className="flex flex-col items-center justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin text-violet-500 mb-3" />
          <p className="text-sm text-violet-600">Running AI quality control analysis...</p>
          <p className="text-[11px] text-violet-400 mt-1">Checking video, audio, subtitles, sync, and format compliance</p>
        </div>
      </Card>
    );
  }

  if (!result) return null;

  const scoreColor = result.overallScore >= 90 ? 'text-green-600' : result.overallScore >= 75 ? 'text-amber-600' : 'text-red-600';

  return (
    <Card className="p-6 bg-gradient-to-r from-violet-50/30 to-blue-50/30 border-violet-200">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
            <Brain className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <h3 className="font-semibold text-sm flex items-center gap-2">
              AI QC Analysis
              <span className={`text-lg ${scoreColor}`}>{result.overallScore}/100</span>
            </h3>
            <p className="text-xs text-muted-foreground">{result.passedChecks}/{result.totalChecks} checks passed</p>
          </div>
        </div>
        <button
          onClick={handleAnalyze}
          className="text-xs text-violet-500 hover:text-violet-700"
        >
          Re-scan
        </button>
      </div>

      {/* Category scores */}
      <div className="grid grid-cols-5 gap-2 mb-4">
        {result.categories.map(cat => (
          <div key={cat.name} className="text-center p-2 rounded bg-white/50 border border-violet-100">
            <p className="text-[10px] text-zinc-500 truncate">{cat.name}</p>
            <p className={`text-sm font-semibold ${cat.score >= 90 ? 'text-green-600' : cat.score >= 75 ? 'text-amber-600' : 'text-red-600'}`}>
              {cat.score}
            </p>
            {cat.issueCount > 0 && (
              <p className="text-[9px] text-zinc-400">{cat.issueCount} issue{cat.issueCount !== 1 ? 's' : ''}</p>
            )}
          </div>
        ))}
      </div>

      {/* Issues list */}
      <div className="space-y-1.5">
        {result.issues.map(issue => {
          const cfg = SEVERITY_CONFIG[issue.severity];
          const Ico = cfg.icon;
          const isExpanded = expandedIssue === issue.id;
          return (
            <div key={issue.id} className={`rounded border p-2.5 ${cfg.bg}`}>
              <button
                onClick={() => setExpandedIssue(isExpanded ? null : issue.id)}
                className="flex items-start gap-2 w-full text-left"
              >
                <Ico className={`w-4 h-4 shrink-0 mt-0.5 ${cfg.color}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-zinc-800">{issue.description}</span>
                    {issue.autoFixable && (
                      <Badge variant="secondary" className="text-[9px] px-1 py-0 bg-green-500/10 text-green-600">
                        <Wrench className="w-2.5 h-2.5 mr-0.5" />
                        Auto-fixable
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] text-zinc-500">{issue.category}</span>
                    {issue.timecode && <span className="text-[10px] text-blue-600 font-mono">@ {issue.timecode}</span>}
                  </div>
                </div>
                {isExpanded ? <ChevronDown className="w-3 h-3 text-zinc-400 shrink-0" /> : <ChevronRight className="w-3 h-3 text-zinc-400 shrink-0" />}
              </button>
              {isExpanded && (
                <div className="mt-2 ml-6 pl-3 border-l-2 border-violet-200">
                  <p className="text-[11px] text-zinc-600"><span className="font-medium">Recommendation:</span> {issue.recommendation}</p>
                  {issue.autoFixable && (
                    <button
                      onClick={() => toast.success(`Auto-fix applied: ${issue.description}`)}
                      className="mt-1.5 text-[10px] px-2 py-0.5 rounded bg-green-600 text-white hover:bg-green-700 flex items-center gap-1"
                    >
                      <Wrench className="w-3 h-3" />
                      Apply Auto-Fix
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Request QC Approval — creates an AI-sourced approval */}
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-violet-200">
        {approvalRequested ? (
          <div className="flex items-center gap-2 text-xs text-green-600">
            <Shield className="w-3.5 h-3.5" />
            QC approval requested — visible in Approvals
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              className="text-xs border-violet-300 text-violet-700 hover:bg-violet-50"
              title={(() => {
                const reviewers = getQCReviewers();
                return `Will assign to: ${reviewers.map(r => r.name).join(', ')}`;
              })()}
              onClick={async () => {
                if (!user) return;
                const deliverable = deliverables.find(d => d.id === deliverableId);
                const project = deliverable ? projects.find(p => p.id === deliverable.projectId) : undefined;

                const errorCount = result.issues.filter(i => i.severity === 'error' || i.severity === 'critical').length;
                const priority = errorCount >= 3 ? 'urgent' : errorCount >= 1 ? 'high' : 'medium';
                const issuesSummary = result.issues.slice(0, 3).map(i => `• ${i.description}`).join('\n');

                const res = await api.approvals.createApproval({
                  projectId: project?.id || 'project-1',
                  projectName: project?.name || 'Project',
                  deliverableId,
                  deliverableName: deliverable?.name || 'Deliverable',
                  version: `AI QC Scan`,
                  versionNumber: 1,
                  workflow: 'QC',
                  workflowColor: '#F97316',
                  submittedBy: 'AI Quality Control',
                  submittedAvatar: 'AI',
                  status: 'pending',
                  priority,
                  reviewers: getQCReviewers(),
                  notes: `AI QC Analysis — Score: ${result.overallScore}/100\n${result.passedChecks}/${result.totalChecks} checks passed\n${errorCount > 0 ? `\n${errorCount} error(s)/critical issue(s):\n${issuesSummary}` : '\nNo critical issues found.'}`,
                  source: {
                    type: 'ai',
                    aiFeatureId: 'qc_analysis',
                    workflowTab: 'qc',
                    label: `AI QC Analysis (${result.overallScore}/100)`,
                  },
                });

                if (isApiSuccess(res)) {
                  setApprovalRequested(true);
                  toast.success('QC approval requested', {
                    description: `Score: ${result.overallScore}/100 — visible in Approvals`,
                  });
                } else {
                  toast.error('Failed to create QC approval');
                }
              }}
            >
              <Shield className="w-3.5 h-3.5 mr-1.5" />
              Request QC Approval
            </Button>
            {/* Reviewer suggestions preview */}
            <div className="flex items-center gap-1.5 text-[10px] text-violet-500" title="These reviewers will be auto-assigned based on project team roles">
              <Users className="w-3 h-3" />
              <span className="hidden sm:inline">Reviewers:</span>
              {getQCReviewers().map((r, i) => (
                <span key={i} className="px-1.5 py-0.5 rounded bg-violet-100 text-violet-600">
                  {r.name.split(' ')[0]}
                </span>
              ))}
            </div>
          </div>
        )}

        <p className="text-[9px] text-violet-400">
          Generated {new Date(result.generatedAt).toLocaleTimeString()} · AI-powered quality control analysis
        </p>
      </div>
    </Card>
  );
}