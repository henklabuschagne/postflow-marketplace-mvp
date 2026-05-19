import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import {
  CheckCircle2, Clock, XCircle, User, FileVideo, ChevronDown, ChevronRight,
  Search, Film, Clapperboard, Eye, AlertTriangle, Filter, ExternalLink, MessageSquare,
  Loader2, Bot, Monitor
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '../../hooks/useAppStore';
import { useAuth } from '../../contexts/AuthContext';
import { useRBAC } from '../../hooks/useRBAC';
import type { ApprovalStatus, StoreApproval, ApprovalSourceContext, ApprovalSource } from '../../lib/appStore';
import { ApprovalChainView } from './ApprovalChainView';
import { ApprovalBindingWarning } from './ApprovalBindingWarning';
import { DelegateApprovalDialog } from './DelegateApprovalDialog';
import { Shield, ArrowRightLeft } from 'lucide-react';
import { RoleEmptyState } from '../common/RoleEmptyState';
import { getClientReviewApprovalItems } from '../../lib/clientReviewStateService';
import {
  awardParticipationFromApprovedApproval,
  getParticipationAwardApprovalItems,
  getParticipationAwardPreviewForApproval,
} from '../../lib/participationAwardStateService';

type Approval = StoreApproval;

interface ApprovalsPageProps {
  onNavigateToProject?: (projectId: string) => void;
  onNavigateToDeliverable?: (projectId: string, deliverableId: string) => void;
}

export function ApprovalsPage({ onNavigateToProject, onNavigateToDeliverable }: ApprovalsPageProps = {}) {
  const { approvals: allApprovals, actions } = useAppStore('approvals');
  const { user } = useAuth();
  const { filterApprovals, ctx, hasProjectAccess } = useRBAC();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<ApprovalSource | 'all'>('all');
  const [collapsedProjects, setCollapsedProjects] = useState<Set<string>>(new Set());
  const [loadingApprovals, setLoadingApprovals] = useState<Set<string>>(new Set());
  const [expandedChains, setExpandedChains] = useState<Set<string>>(new Set());
  const [delegateApproval, setDelegateApproval] = useState<StoreApproval | null>(null);
  const [bridgeRefreshVersion, setBridgeRefreshVersion] = useState(0);
  void bridgeRefreshVersion;

  // Scope approvals to what the current user should see (mimics backend authorization)
  const approvals = filterApprovals(allApprovals);

  const filteredApprovals = approvals.filter((a) => {
    const matchesSearch =
      a.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.deliverableName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.version.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.submittedBy.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchesSource = sourceFilter === 'all' ||
      (sourceFilter === 'manual' ? (!a.source || a.source.type === 'manual') : a.source?.type === sourceFilter);
    return matchesSearch && matchesStatus && matchesSource;
  });

  const clientReviewApprovals = getClientReviewApprovalItems().filter((item) => {
    if (!hasProjectAccess(item.projectId)) return false;
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      item.projectName.toLowerCase().includes(query) ||
      item.deliverableName.toLowerCase().includes(query) ||
      item.versionName.toLowerCase().includes(query) ||
      item.clientName.toLowerCase().includes(query);
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesSource = sourceFilter === 'all' || sourceFilter === 'manual';
    return matchesSearch && matchesStatus && matchesSource;
  });

  const participationAwardApprovals = getParticipationAwardApprovalItems().filter((item) => {
    if (!hasProjectAccess(item.projectId)) return false;
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      item.projectName.toLowerCase().includes(query) ||
      item.milestoneTitle.toLowerCase().includes(query) ||
      item.contributorName.toLowerCase().includes(query) ||
      item.role.toLowerCase().includes(query);
    const matchesStatus = statusFilter === 'all' || statusFilter === 'approved';
    const matchesSource = sourceFilter === 'all' || sourceFilter === 'manual';
    return matchesSearch && matchesStatus && matchesSource;
  });

  const pendingCount = approvals.filter((a) => a.status === 'pending').length;
  const approvedCount = approvals.filter((a) => a.status === 'approved').length;
  const rejectedCount = approvals.filter((a) => a.status === 'rejected').length;
  const changesCount = approvals.filter((a) => a.status === 'changes-requested').length;

  // Source counts (computed from all approvals, not filtered, for consistent chip labels)
  const sourceCounts = {
    workspace: approvals.filter(a => a.source?.type === 'workspace').length,
    chat: approvals.filter(a => a.source?.type === 'chat').length,
    ai: approvals.filter(a => a.source?.type === 'ai').length,
    manual: approvals.filter(a => !a.source || a.source.type === 'manual').length,
  };

  const willApprovalResolveAfterApprove = (approval: StoreApproval): boolean => {
    if (approval.status === 'approved') return false;
    const reviewerIndexByUser = approval.reviewers.findIndex((reviewer) => reviewer.userId === user?.id);
    const reviewerIndexByName = reviewerIndexByUser === -1
      ? approval.reviewers.findIndex((reviewer) => reviewer.name === user?.name)
      : reviewerIndexByUser;
    const reviewerIndex = reviewerIndexByName === -1
      ? approval.reviewers.findIndex((reviewer) => reviewer.status === 'pending')
      : reviewerIndexByName;

    if (reviewerIndex === -1) return false;

    const nextReviewers = approval.reviewers.map((reviewer, index) => (
      index === reviewerIndex ? { ...reviewer, status: 'approved' as ApprovalStatus } : reviewer
    ));
    return nextReviewers.every((reviewer) => reviewer.status === 'approved');
  };

  const handleParticipationAwardFromApproval = (approval: StoreApproval) => {
    const preview = getParticipationAwardPreviewForApproval(approval);
    if (!preview) return;

    const awardResult = awardParticipationFromApprovedApproval(approval, { userId: user?.id, name: user?.name });
    if (awardResult.status !== 'awarded') return;

    const totalPoints = awardResult.records.reduce((sum, record) => sum + record.pointsAwarded, 0);
    setBridgeRefreshVersion((value) => value + 1);
    toast.success('Participation points awarded from approval', {
      description: `${totalPoints} pts awarded from ${preview.milestoneTitle} to ${preview.recipientNames.join(', ')}.`,
    });
  };

  const handleApprove = async (approvalId: string) => {
    const approvalBeforeResponse = approvals.find((approval) => approval.id === approvalId);
    const shouldAwardParticipation = approvalBeforeResponse
      ? willApprovalResolveAfterApprove(approvalBeforeResponse)
      : false;

    setLoadingApprovals(prev => new Set(prev).add(approvalId));
    const result = await actions.respondToApproval(approvalId, 'approved', user?.id || '', { reviewerName: user?.name || 'You' });
    setLoadingApprovals(prev => { const next = new Set(prev); next.delete(approvalId); return next; });
    if (result.success) {
      toast.success('Approval granted');
      if (approvalBeforeResponse && shouldAwardParticipation) {
        handleParticipationAwardFromApproval({ ...approvalBeforeResponse, status: 'approved' });
      }
    } else {
      toast.error(result.error.message);
    }
  };

  const handleReject = async (approvalId: string) => {
    setLoadingApprovals(prev => new Set(prev).add(approvalId));
    const result = await actions.respondToApproval(approvalId, 'rejected', user?.id || '', { reviewerName: user?.name || 'You' });
    setLoadingApprovals(prev => { const next = new Set(prev); next.delete(approvalId); return next; });
    if (result.success) {
      toast.error('Approval rejected');
    } else {
      toast.error(result.error.message);
    }
  };

  const handleRequestChanges = async (approvalId: string) => {
    setLoadingApprovals(prev => new Set(prev).add(approvalId));
    const result = await actions.respondToApproval(approvalId, 'changes_requested', user?.id || '', { reviewerName: user?.name || 'You' });
    setLoadingApprovals(prev => { const next = new Set(prev); next.delete(approvalId); return next; });
    if (result.success) {
      toast('Changes requested', { description: 'The submitter will be notified.' });
    } else {
      toast.error(result.error.message);
    }
  };

  const handleWithdraw = async (approvalId: string) => {
    setLoadingApprovals(prev => new Set(prev).add(approvalId));
    const result = await actions.cancelApproval(approvalId, user?.name || 'You');
    setLoadingApprovals(prev => { const next = new Set(prev); next.delete(approvalId); return next; });
    if (result.success) {
      toast('Approval withdrawn', { description: 'The approval request has been cancelled.' });
    } else {
      toast.error(result.error.message);
    }
  };

  // Group by project
  const groupedByProject = filteredApprovals.reduce<Record<string, { projectName: string; items: Approval[] }>>((acc, item) => {
    if (!acc[item.projectId]) {
      acc[item.projectId] = { projectName: item.projectName, items: [] };
    }
    acc[item.projectId].items.push(item);
    return acc;
  }, {});

  const toggleProject = (projectId: string) => {
    setCollapsedProjects((prev) => {
      const next = new Set(prev);
      if (next.has(projectId)) next.delete(projectId);
      else next.add(projectId);
      return next;
    });
  };

  const getStatusColor = (status: ApprovalStatus) => {
    switch (status) {
      case 'approved': return 'bg-green-500/10 text-green-600 border-green-500/20';
      case 'rejected': return 'bg-red-500/10 text-red-600 border-red-500/20';
      case 'changes-requested': return 'bg-amber-500/10 text-amber-600 border-amber-500/20';
      default: return 'bg-orange-500/10 text-orange-600 border-orange-500/20';
    }
  };

  const getStatusIcon = (status: ApprovalStatus) => {
    switch (status) {
      case 'approved': return <CheckCircle2 className="w-3.5 h-3.5" />;
      case 'rejected': return <XCircle className="w-3.5 h-3.5" />;
      case 'changes-requested': return <AlertTriangle className="w-3.5 h-3.5" />;
      default: return <Clock className="w-3.5 h-3.5" />;
    }
  };

  const getStatusLabel = (status: ApprovalStatus) => {
    switch (status) {
      case 'changes-requested': return 'Changes Requested';
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-600 text-white';
      case 'high': return 'bg-red-500/10 text-red-600';
      case 'medium': return 'bg-orange-500/10 text-orange-600';
      default: return 'bg-gray-500/10 text-gray-600';
    }
  };

  const formatDate = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / 3600000);
    if (diffHours < 1) return `${Math.floor(diffMs / 60000)}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffHours < 48) return 'Yesterday';
    return date.toLocaleDateString();
  };

  const projectEntries = Object.entries(groupedByProject).sort((a, b) => {
    const aPending = a[1].items.filter(i => i.status === 'pending' || i.status === 'changes-requested').length;
    const bPending = b[1].items.filter(i => i.status === 'pending' || i.status === 'changes-requested').length;
    if (aPending !== bPending) return bPending - aPending;
    return Math.max(...b[1].items.map(i => i.submittedDate.getTime())) - Math.max(...a[1].items.map(i => i.submittedDate.getTime()));
  });

  // ── Source-aware navigation ───────────────────────────────────────
  // Stores a localStorage hint before navigating so ProjectDetailLayout
  // lands on the correct tab (workspace, messages, etc.)
  const navigateToApprovalSource = (approval: Approval) => {
    if (!onNavigateToDeliverable) return;

    const source = approval.source;
    let targetView: string = 'workspace';
    let workflowTab: string | undefined;

    if (source) {
      switch (source.type) {
        case 'chat':
          targetView = 'messages';
          break;
        case 'workspace':
          targetView = 'workspace';
          workflowTab = source.workflowTab || approval.workflow.toLowerCase().replace(/\s+/g, '-');
          break;
        case 'ai':
          targetView = 'workspace';
          workflowTab = source.workflowTab;
          break;
        case 'manual':
        default:
          targetView = 'workspace';
          // Fall back to deriving workflow tab from the approval's workflow field
          workflowTab = approval.workflow.toLowerCase().replace(/\s+/g, '-');
          break;
      }
    } else {
      // No source metadata — derive from workflow name
      workflowTab = approval.workflow.toLowerCase().replace(/\s+/g, '-');
    }

    // Store navigation hint for ProjectDetailLayout to consume
    try {
      localStorage.setItem('postflow-approval-review-target', JSON.stringify({
        deliverableId: approval.deliverableId,
        targetView,
        workflowTab,
        chatId: source?.chatId,
        messageId: source?.messageId,
        commentId: source?.commentId,
        timestamp: Date.now(),
      }));

      // For AI-sourced approvals, store an additional hint so the AI QC panel auto-expands
      if (source?.type === 'ai' && source.aiFeatureId) {
        localStorage.setItem('postflow-expand-ai-qc', JSON.stringify({
          deliverableId: approval.deliverableId,
          aiFeatureId: source.aiFeatureId,
          timestamp: Date.now(),
        }));
      }
    } catch { /* ignore */ }

    onNavigateToDeliverable(approval.projectId, approval.deliverableId);

    // Toast feedback about where we're navigating
    const sourceLabel = getSourceLabel(source);
    if (sourceLabel) {
      toast.info(`Opening ${sourceLabel}`, {
        description: `${approval.deliverableName} → ${targetView === 'messages' ? 'Messages' : 'Workspace'}`,
      });
    }
  };

  const getSourceLabel = (source?: ApprovalSourceContext): string => {
    if (!source) return '';
    switch (source.type) {
      case 'chat': return source.label ? `Chat: ${source.label}` : 'Messages';
      case 'workspace': return source.label || 'Workspace';
      case 'ai': return source.label || 'AI-generated';
      case 'manual': return 'Manual submission';
      default: return '';
    }
  };

  const getSourceIcon = (source?: ApprovalSourceContext) => {
    if (!source) return null;
    switch (source.type) {
      case 'chat': return <MessageSquare className="w-3 h-3" />;
      case 'workspace': return <Monitor className="w-3 h-3" />;
      case 'ai': return <Bot className="w-3 h-3" />;
      default: return null;
    }
  };

  const getSourceBadgeStyle = (source?: ApprovalSourceContext): string => {
    if (!source) return '';
    switch (source.type) {
      case 'chat': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
      case 'workspace': return 'bg-purple-500/10 text-purple-600 border-purple-500/20';
      case 'ai': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20';
      default: return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
    }
  };

  const getReviewButtonLabel = (source?: ApprovalSourceContext): string => {
    if (!source) return 'Review';
    switch (source.type) {
      case 'chat': return 'View in Chat';
      case 'workspace': return 'Review in Workspace';
      case 'ai': return 'View AI Source';
      default: return 'Review';
    }
  };

  const getReviewButtonIcon = (source?: ApprovalSourceContext) => {
    if (!source || source.type === 'manual') return <Eye className="w-3.5 h-3.5 mr-1" />;
    switch (source.type) {
      case 'chat': return <MessageSquare className="w-3.5 h-3.5 mr-1" />;
      case 'workspace': return <Monitor className="w-3.5 h-3.5 mr-1" />;
      case 'ai': return <Bot className="w-3.5 h-3.5 mr-1" />;
      default: return <Eye className="w-3.5 h-3.5 mr-1" />;
    }
  };

  return (
    <div className="pf-page-shell bg-background p-4 sm:p-6 w-full max-w-full overflow-x-hidden">
      <div className="space-y-4">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={() => setStatusFilter(statusFilter === 'pending' ? 'all' : 'pending')}
            className={`p-4 rounded-lg border transition-colors text-left ${statusFilter === 'pending' ? 'border-orange-500 bg-orange-500/5' : 'border-border hover:bg-muted/50'}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Pending</p>
                <p className="text-2xl font-bold">{pendingCount}</p>
              </div>
              <Clock className="w-6 h-6 text-orange-600" />
            </div>
          </button>
          <button
            onClick={() => setStatusFilter(statusFilter === 'changes-requested' ? 'all' : 'changes-requested')}
            className={`p-4 rounded-lg border transition-colors text-left ${statusFilter === 'changes-requested' ? 'border-amber-500 bg-amber-500/5' : 'border-border hover:bg-muted/50'}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Changes Requested</p>
                <p className="text-2xl font-bold">{changesCount}</p>
              </div>
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            </div>
          </button>
          <button
            onClick={() => setStatusFilter(statusFilter === 'approved' ? 'all' : 'approved')}
            className={`p-4 rounded-lg border transition-colors text-left ${statusFilter === 'approved' ? 'border-green-500 bg-green-500/5' : 'border-border hover:bg-muted/50'}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Approved</p>
                <p className="text-2xl font-bold">{approvedCount}</p>
              </div>
              <CheckCircle2 className="w-6 h-6 text-green-600" />
            </div>
          </button>
          <button
            onClick={() => setStatusFilter(statusFilter === 'rejected' ? 'all' : 'rejected')}
            className={`p-4 rounded-lg border transition-colors text-left ${statusFilter === 'rejected' ? 'border-red-500 bg-red-500/5' : 'border-border hover:bg-muted/50'}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Rejected</p>
                <p className="text-2xl font-bold">{rejectedCount}</p>
              </div>
              <XCircle className="w-6 h-6 text-red-600" />
            </div>
          </button>
        </div>

        {/* Search + Source Filter */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search approvals..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Source filter chips */}
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-muted-foreground" />
            {([
              { value: 'all' as const, label: 'All Sources', count: approvals.length, icon: null, style: '' },
              { value: 'workspace' as const, label: 'Workspace', count: sourceCounts.workspace, icon: <Monitor className="w-3 h-3" />, style: 'text-purple-600 border-purple-300 bg-purple-50' },
              { value: 'chat' as const, label: 'Chat', count: sourceCounts.chat, icon: <MessageSquare className="w-3 h-3" />, style: 'text-blue-600 border-blue-300 bg-blue-50' },
              { value: 'ai' as const, label: 'AI', count: sourceCounts.ai, icon: <Bot className="w-3 h-3" />, style: 'text-emerald-600 border-emerald-300 bg-emerald-50' },
              { value: 'manual' as const, label: 'Manual', count: sourceCounts.manual, icon: null, style: 'text-gray-600 border-gray-300 bg-gray-50' },
            ] as const).map(({ value, label, count, icon, style }) => (
              <button
                key={value}
                onClick={() => setSourceFilter(sourceFilter === value ? 'all' : value)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors ${
                  sourceFilter === value
                    ? value === 'all'
                      ? 'border-primary bg-primary/10 text-primary'
                      : style
                    : 'border-border text-muted-foreground hover:bg-muted/50'
                }`}
              >
                {icon}
                {label}
                {value !== 'all' && count > 0 && (
                  <span className="opacity-70">({count})</span>
                )}
              </button>
            ))}
          </div>

          {(statusFilter !== 'all' || sourceFilter !== 'all') && (
            <Button variant="ghost" size="sm" onClick={() => { setStatusFilter('all'); setSourceFilter('all'); }}>
              <XCircle className="w-3.5 h-3.5 mr-1" />
              Clear filters
            </Button>
          )}
          <span className="ml-auto text-sm text-muted-foreground">
            {filteredApprovals.length + clientReviewApprovals.length + participationAwardApprovals.length} approvals/reviews across {projectEntries.length} projects
          </span>
        </div>

        {clientReviewApprovals.length > 0 && (
          <Card className="border-amber-500/20 bg-amber-500/5 p-4">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold flex items-center gap-2">
                    <Eye className="w-4 h-4 text-amber-600" />
                    Client review core sync
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Decisions and comments submitted from the isolated client review portal. The latest client state is also reflected on the deliverable header in mock mode without rewriting the project engine.
                  </p>
                </div>
                <Badge variant="outline" className="w-fit bg-background">{clientReviewApprovals.length} review item{clientReviewApprovals.length === 1 ? '' : 's'}</Badge>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                {clientReviewApprovals.map((item) => (
                  <div key={item.id} className="rounded-lg border bg-background p-3 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{item.projectName} · {item.deliverableName}</p>
                        <p className="text-xs text-muted-foreground truncate">{item.versionName} reviewed by {item.clientName}</p>
                      </div>
                      <Badge variant="outline" className={`text-xs flex-shrink-0 ${item.status === 'approved' ? 'bg-green-500/10 text-green-600 border-green-500/20' : item.status === 'changes-requested' ? 'bg-red-500/10 text-red-600 border-red-500/20' : 'bg-orange-500/10 text-orange-600 border-orange-500/20'}`}>
                        {item.status === 'approved' ? <CheckCircle2 className="w-3 h-3 mr-1" /> : item.status === 'changes-requested' ? <XCircle className="w-3 h-3 mr-1" /> : <Clock className="w-3 h-3 mr-1" />}
                        {item.status === 'changes-requested' ? 'Changes requested' : item.status === 'approved' ? 'Approved' : 'Client activity'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{item.commentCount} comment{item.commentCount === 1 ? '' : 's'}</span>
                      <span>·</span>
                      <span>{item.downloads} download{item.downloads === 1 ? '' : 's'}</span>
                      {item.submittedAt && (<><span>·</span><span>{formatDate(item.submittedAt)}</span></>)}
                    </div>
                    {item.note && <p className="text-xs text-muted-foreground italic">{item.note}</p>}
                    {onNavigateToDeliverable && (
                      <div className="pt-1">
                        <Button variant="outline" size="sm" onClick={() => onNavigateToDeliverable(item.projectId, item.deliverableId)}>
                          <ExternalLink className="w-3.5 h-3.5 mr-1" />
                          Open deliverable
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}

        {participationAwardApprovals.length > 0 && (
          <Card className="border-indigo-500/20 bg-indigo-500/5 p-4">
            <div className="flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold flex items-center gap-2">
                    <Shield className="w-4 h-4 text-indigo-600" />
                    Participation award bridge
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Points awarded from the Participation Points tab. This is mock-mode bridge state and does not change the approval or payout engine.
                  </p>
                </div>
                <Badge variant="outline" className="w-fit bg-background">{participationAwardApprovals.length} award item{participationAwardApprovals.length === 1 ? '' : 's'}</Badge>
              </div>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                {participationAwardApprovals.map((item) => (
                  <div key={item.id} className="rounded-lg border bg-background p-3 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{item.projectName} · {item.milestoneTitle}</p>
                        <p className="text-xs text-muted-foreground truncate">{item.pointsAwarded} pts awarded to {item.contributorName} ({item.role})</p>
                      </div>
                      <Badge variant="outline" className="text-xs flex-shrink-0 bg-green-500/10 text-green-600 border-green-500/20">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Points awarded
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>Awarded by {item.awardedByName}</span>
                      <span>·</span>
                      <span>{formatDate(item.awardedAt)}</span>
                    </div>
                    <p className="text-xs text-muted-foreground italic">{item.note}</p>
                    {item.deliverableId && onNavigateToDeliverable && (
                      <div className="pt-1">
                        <Button variant="outline" size="sm" onClick={() => onNavigateToDeliverable(item.projectId, item.deliverableId!)}>
                          <ExternalLink className="w-3.5 h-3.5 mr-1" />
                          Open deliverable
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </Card>
        )}

        {/* Grouped Approvals */}
        <div className="space-y-3">
          {projectEntries.map(([projectId, { projectName, items }]) => {
            const isCollapsed = collapsedProjects.has(projectId);
            const projectPending = items.filter(i => i.status === 'pending' || i.status === 'changes-requested').length;

            // Group by deliverable
            const byDeliverable: Record<string, Approval[]> = {};
            items.forEach((item) => {
              const key = item.deliverableId;
              if (!byDeliverable[key]) byDeliverable[key] = [];
              byDeliverable[key].push(item);
            });

            return (
              <Card key={projectId} className="overflow-hidden">
                <div className="flex items-center">
                  <button
                    onClick={() => toggleProject(projectId)}
                    className="flex-1 flex items-center gap-3 px-5 py-3.5 hover:bg-muted/50 transition-colors"
                  >
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    )}
                    <Film className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <span className="font-semibold">{projectName}</span>
                    <Badge variant="secondary" className="text-xs">{items.length}</Badge>
                    {projectPending > 0 && (
                      <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/20 text-xs">
                        {projectPending} awaiting review
                      </Badge>
                    )}
                  </button>
                  {onNavigateToProject && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mr-2 text-muted-foreground hover:text-foreground"
                      onClick={() => onNavigateToProject(projectId)}
                      title="Go to project"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>

                {!isCollapsed && (
                  <div className="border-t border-border">
                    {Object.entries(byDeliverable).map(([delId, delApprovals]) => (
                      <div key={delId}>
                        {/* Deliverable sub-header */}
                        <div className="flex items-center border-t border-border/50 bg-muted/20">
                          <div className="flex-1 flex items-center gap-2.5 px-5 py-2 pl-10 flex-wrap">
                            <Clapperboard className="w-3.5 h-3.5 text-muted-foreground" />
                            <span className="text-sm font-medium">{delApprovals[0].deliverableName}</span>
                            {/* Show all unique workflow badges for this deliverable */}
                            {Array.from(new Map(delApprovals.map(a => [a.workflow, a.workflowColor])).entries()).map(([workflow, color]) => (
                              <Badge
                                key={workflow}
                                variant="outline"
                                className="text-xs"
                                style={{
                                  borderColor: color,
                                  color: color,
                                  backgroundColor: `${color}10`,
                                }}
                              >
                                {workflow}
                              </Badge>
                            ))}
                          </div>
                          {onNavigateToDeliverable && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="mr-2 text-muted-foreground hover:text-foreground"
                              onClick={() => onNavigateToDeliverable(projectId, delId)}
                              title="Go to deliverable"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </Button>
                          )}
                        </div>

                        {/* Approval items */}
                        {delApprovals.map((approval) => (
                          <div
                            key={approval.id}
                            className="flex items-start gap-4 px-5 py-3.5 pl-14 hover:bg-muted/20 transition-colors border-t border-border/30"
                          >
                            <div className="w-10 h-10 bg-muted rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                              <FileVideo className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <span className="font-medium text-sm">{approval.version}</span>
                                <Badge variant="outline" className={`text-xs ${getStatusColor(approval.status)}`}>
                                  {getStatusIcon(approval.status)}
                                  <span className="ml-1">{getStatusLabel(approval.status)}</span>
                                </Badge>
                                <Badge variant="secondary" className={`text-xs ${getPriorityColor(approval.priority)}`}>
                                  {approval.priority.toUpperCase()}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-3 text-xs text-muted-foreground mb-1.5">
                                <span className="flex items-center gap-1">
                                  <User className="w-3 h-3" />
                                  {approval.submittedBy}
                                </span>
                                <span>{formatDate(approval.submittedDate)}</span>
                                {approval.source && approval.source.type !== 'manual' && (
                                  <Badge variant="outline" className={`text-xs gap-1 ${getSourceBadgeStyle(approval.source)}`}>
                                    {getSourceIcon(approval.source)}
                                    {getSourceLabel(approval.source)}
                                  </Badge>
                                )}
                              </div>
                              {approval.notes && (
                                <p className="text-xs text-muted-foreground italic line-clamp-1">"{approval.notes}"</p>
                              )}
                              {/* Reviewers */}
                              <div className="flex items-center gap-2 mt-2">
                                <span className="text-xs text-muted-foreground">Reviewers:</span>
                                {approval.reviewers.map((r, i) => (
                                  <span key={i} className="flex items-center gap-1 text-xs">
                                    {r.status === 'approved' ? (
                                      <CheckCircle2 className="w-3 h-3 text-green-600" />
                                    ) : r.status === 'rejected' ? (
                                      <XCircle className="w-3 h-3 text-red-600" />
                                    ) : r.status === 'changes-requested' ? (
                                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                                    ) : (
                                      <Clock className="w-3 h-3 text-muted-foreground" />
                                    )}
                                    {r.name}
                                  </span>
                                ))}
                              </div>
                              {/* Phase 5: Approval chain indicator + expand toggle */}
                              {approval.approvalChain && approval.approvalChain.length > 0 && (
                                <div className="mt-2">
                                  <button
                                    onClick={() => setExpandedChains(prev => {
                                      const next = new Set(prev);
                                      if (next.has(approval.id)) next.delete(approval.id);
                                      else next.add(approval.id);
                                      return next;
                                    })}
                                    className="flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 transition-colors"
                                  >
                                    <Shield className="w-3 h-3" />
                                    {approval.currentLevel}/{approval.approvalChain.length}-level chain
                                    {expandedChains.has(approval.id) ? ' (hide)' : ' (show)'}
                                  </button>
                                  {expandedChains.has(approval.id) && (
                                    <div className="mt-2">
                                      <ApprovalChainView
                                        approval={approval}
                                        currentUserName={user?.name}
                                        isReadOnly={!ctx.actions.canApprove}
                                        onSubmitDecision={async (reviewerName, decision, comment) => {
                                          setLoadingApprovals(prev => new Set(prev).add(approval.id));
                                          const result = await actions.submitChainDecision(approval.id, reviewerName, decision, comment);
                                          setLoadingApprovals(prev => { const next = new Set(prev); next.delete(approval.id); return next; });
                                          if (result.success && result.data) {
                                            if (result.data.fullyApproved) toast.success('Approval chain complete!');
                                            else if (result.data.levelAdvanced) toast.success('Level advanced');
                                            else if (result.data.rejected) toast.error('Approval rejected');
                                            else toast.success('Decision recorded');
                                          }
                                        }}
                                      />
                                    </div>
                                  )}
                                </div>
                              )}
                              {/* Phase 5: Approval binding warning */}
                              {approval.checksumValid === false && (
                                <div className="mt-2">
                                  <ApprovalBindingWarning approval={approval} />
                                </div>
                              )}
                            </div>
                            {/* Action buttons — only users with approval permission can act */}
                            {(approval.status === 'pending' || approval.status === 'changes-requested') && ctx.actions.canApprove && (
                              <div className="flex gap-2 flex-shrink-0 flex-wrap">
                                {onNavigateToDeliverable && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => navigateToApprovalSource(approval)}
                                    title={approval.source ? getSourceLabel(approval.source) : 'Navigate to deliverable'}
                                  >
                                    {getReviewButtonIcon(approval.source)}
                                    {getReviewButtonLabel(approval.source)}
                                  </Button>
                                )}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={loadingApprovals.has(approval.id)}
                                  onClick={() => handleRequestChanges(approval.id)}
                                >
                                  {loadingApprovals.has(approval.id) ? (
                                    <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                                  ) : (
                                    <MessageSquare className="w-3.5 h-3.5 mr-1" />
                                  )}
                                  Request Changes
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="text-red-600 hover:bg-red-50"
                                  disabled={loadingApprovals.has(approval.id)}
                                  onClick={() => handleReject(approval.id)}
                                >
                                  {loadingApprovals.has(approval.id) ? (
                                    <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                                  ) : (
                                    <XCircle className="w-3.5 h-3.5 mr-1" />
                                  )}
                                  Reject
                                </Button>
                                <Button
                                  size="sm"
                                  disabled={loadingApprovals.has(approval.id)}
                                  onClick={() => handleApprove(approval.id)}
                                >
                                  {loadingApprovals.has(approval.id) ? (
                                    <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                                  )}
                                  Approve
                                </Button>
                                {/* Delegate — only if the current user is a pending reviewer */}
                                {approval.reviewers.some(r => (r.userId === user?.id || r.name === user?.name) && r.status === 'pending') && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-muted-foreground"
                                    onClick={() => setDelegateApproval(approval)}
                                    title="Delegate your review to another team member"
                                  >
                                    <ArrowRightLeft className="w-3.5 h-3.5 mr-1" />
                                    Delegate
                                  </Button>
                                )}
                              </div>
                            )}
                            {/* Withdraw — available to the submitter (or admin) on pending/changes-requested approvals */}
                            {(approval.status === 'pending' || approval.status === 'changes-requested') &&
                             (approval.submittedBy === user?.name || ctx.actions.canApprove) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="flex-shrink-0 text-muted-foreground hover:text-red-600"
                                disabled={loadingApprovals.has(approval.id)}
                                onClick={() => handleWithdraw(approval.id)}
                                title="Withdraw this approval request"
                              >
                                {loadingApprovals.has(approval.id) ? (
                                  <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
                                ) : (
                                  <XCircle className="w-3.5 h-3.5 mr-1" />
                                )}
                                Withdraw
                              </Button>
                            )}
                            {approval.status === 'approved' && onNavigateToDeliverable && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="flex-shrink-0"
                                onClick={() => navigateToApprovalSource(approval)}
                                title={approval.source ? getSourceLabel(approval.source) : 'Navigate to deliverable'}
                              >
                                {getReviewButtonIcon(approval.source)}
                                View
                              </Button>
                            )}
                            {approval.status === 'rejected' && onNavigateToDeliverable && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="flex-shrink-0 text-red-600"
                                onClick={() => navigateToApprovalSource(approval)}
                                title={approval.source ? getSourceLabel(approval.source) : 'Navigate to deliverable'}
                              >
                                {getReviewButtonIcon(approval.source)}
                                View
                              </Button>
                            )}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        {filteredApprovals.length === 0 && clientReviewApprovals.length === 0 && participationAwardApprovals.length === 0 && (
          <RoleEmptyState
            icon={CheckCircle2}
            title={searchQuery || statusFilter !== 'all' || sourceFilter !== 'all' ? 'No matching approvals found' : 'No approvals waiting for your role'}
            description={
              searchQuery || statusFilter !== 'all' || sourceFilter !== 'all'
                ? 'Try clearing search, status, or source filters. Approval requests are scoped by project access and review permissions.'
                : ctx.actions.canApprove
                ? 'When versions, deliverables, AI checks, or client review items require your decision, they will appear here.'
                : 'You can view approval history that belongs to your assigned projects, but decision controls only appear for authorised reviewers.'
            }
            guidance="This keeps approval visibility aligned with the production workflow without changing the approval engine."
            secondaryAction={searchQuery || statusFilter !== 'all' || sourceFilter !== 'all' ? { label: 'Clear Filters', onClick: () => { setSearchQuery(''); setStatusFilter('all'); setSourceFilter('all'); } } : undefined}
          />
        )}
      </div>

      {/* Delegate Approval Dialog */}
      {delegateApproval && (
        <DelegateApprovalDialog
          open={!!delegateApproval}
          onOpenChange={(open) => { if (!open) setDelegateApproval(null); }}
          approval={delegateApproval}
        />
      )}
    </div>
  );
}