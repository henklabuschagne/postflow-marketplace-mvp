import { useState, useMemo, useEffect, useCallback, ReactNode } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileCheck,
  GitBranch,
  MessageSquare,
  Play,
  Shield,
  Upload,
  User,
  UserCheck,
  Zap,
  Film,
  Flag,
  MoreHorizontal,
  Workflow,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getWorkflowStatusesForDeliverable, getValidTransitions, getStatusLabel as getStatusLabelFromStore, getStatusDotColor, getStatusColor as getWfStatusColor, getStateCategory } from '../../lib/workflowStatusStore';
import { ROLE_WORKFLOW_ACCESS, WORKFLOWS, type WorkflowType } from '../../lib/permissions';
import { useAppStore } from '../../hooks/useAppStore';
import { toast } from "sonner@2.0.3";
import { useRBAC } from '../../hooks/useRBAC';
import { navigationService } from '../../lib/navigationService';
import { WorkflowLockBanner } from '../approvals/WorkflowLockBanner';
import { PictureLockDialog } from '../approvals/PictureLockDialog';
import { ApprovalDetailsDialog } from '../approvals/ApprovalDetailsDialog';
import { TaskDetailsDialog } from '../schedule/TaskDetailsDialog';
import { Approval } from '../../types/approval.types';
import type { ScheduleTask as TypesScheduleTask } from '../../types/schedule.types';
import type { ScheduleTask as StoreScheduleTask, StoreApproval } from '../../lib/appStore';
import { toDialogApproval } from '../../lib/approvals/converters';
import { storeTaskToTypesTask } from '../../lib/schedule/converters';
import type { ReferenceItem } from '../messaging/ReferenceAutocomplete';

interface UnifiedDashboardProps {
  projectId: string;
  projectName: string;
  parentProjectId?: string;
  onSwitchToWorkspace?: (workflowTab?: string) => void;
  onSwitchToSchedule?: () => void;
  onSwitchToMessages?: () => void;
}

// ── Mock data ─────────────────────────────────��─────────────────────────

interface DeliverableAction {
  id: string;
  workflow: string;
  action: string;
  actionType: 'review' | 'approve' | 'upload' | 'comment' | 'qc' | 'resolve';
  assignedTo: string;
  assignedRole: string;
  priority: 'urgent' | 'high' | 'medium' | 'low';
  dueIn: string;
  context?: string;
  blockedBy?: string;
}

interface ActivityItem {
  id: string;
  user: string;
  avatar: string;
  action: string;
  workflow: string;
  target: string;
  time: string;
  type: 'approval' | 'upload' | 'comment' | 'status' | 'review';
}

interface Blocker {
  id: string;
  workflow: string;
  description: string;
  blockedFor: string;
  impact: string;
  owner: string;
  severity: 'critical' | 'high';
}

// Hardcoded fallback arrays removed per spec — all data now derived from store.
// Empty fallbacks ensure graceful empty-state rendering when no store data exists.

// ── Helpers ──────────────────────────────────────────────────────────────

const WORKFLOW_NAME_TO_KEY: Record<string, WorkflowType> = {
  'Editing': WORKFLOWS.EDITING, 'Color Grading': WORKFLOWS.COLOR, 'VFX': WORKFLOWS.VFX,
  'Subtitles': WORKFLOWS.SUBTITLES, 'ADR': WORKFLOWS.ADR, 'Foley': WORKFLOWS.FOLEY,
  'Sound Design': WORKFLOWS.SOUND_DESIGN, 'Music Scoring': WORKFLOWS.MUSIC,
  'QC': WORKFLOWS.QC, 'Delivery': WORKFLOWS.DELIVERY,
  // Abbreviated aliases used in mock approval/activity/schedule data
  'Color': WORKFLOWS.COLOR, 'Music': WORKFLOWS.MUSIC, 'Sound': WORKFLOWS.SOUND_DESIGN,
};

// Maps dashboard workflow display names → EnhancedTimeline tab IDs
const WORKFLOW_NAME_TO_TAB: Record<string, string> = {
  // Abbreviated aliases (must come FIRST so canonical names win in reverse map)
  'Color': 'color', 'Music': 'music', 'Sound': 'sound-design',
  // Canonical display names
  'Editing': 'editing', 'Color Grading': 'color', 'VFX': 'vfx',
  'Subtitles': 'subtitles', 'ADR': 'adr', 'Foley': 'foley',
  'Sound Design': 'sound-design', 'Music Scoring': 'music',
  'QC': 'qc', 'Delivery': 'delivery',
};

// Reverse: tab ID → display name (canonical names win because they come last in WORKFLOW_NAME_TO_TAB)
const TAB_TO_WORKFLOW_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(WORKFLOW_NAME_TO_TAB).map(([name, tab]) => [tab, name])
);

/**
 * Resolve a workflowType value (which may be a lowercase tab ID like 'color',
 * a capitalized abbreviation like 'Color', or a full display name like 'Color Grading')
 * to the canonical display name. Falls back to the input value itself.
 */
function resolveWorkflowDisplayName(wfType: string | undefined, fallback: string = 'Schedule'): string {
  if (!wfType) return fallback;
  if (TAB_TO_WORKFLOW_NAME[wfType]) return TAB_TO_WORKFLOW_NAME[wfType];
  if (TAB_TO_WORKFLOW_NAME[wfType.toLowerCase()]) return TAB_TO_WORKFLOW_NAME[wfType.toLowerCase()];
  if (WORKFLOW_NAME_TO_TAB[wfType]) return wfType;
  return wfType;
}

/**
 * Resolve a workflow name/type to a tab ID for navigation.
 * Handles display names ('Color Grading'), abbreviations ('Color'), and raw tab IDs ('color').
 */
function resolveTabId(wfName: string | undefined): string | undefined {
  if (!wfName) return undefined;
  if (WORKFLOW_NAME_TO_TAB[wfName]) return WORKFLOW_NAME_TO_TAB[wfName];
  if (Object.values(WORKFLOW_NAME_TO_TAB).includes(wfName)) return wfName;
  const lower = wfName.toLowerCase();
  if (Object.values(WORKFLOW_NAME_TO_TAB).includes(lower)) return lower;
  return undefined;
}

function isMyWorkflow(workflowName: string, userRole: string): boolean {
  if (['SuperAdmin', 'Admin', 'Producer'].includes(userRole)) return true;
  const wfKey = WORKFLOW_NAME_TO_KEY[workflowName];
  if (!wfKey) return false;
  return (ROLE_WORKFLOW_ACCESS[userRole] || []).includes(wfKey);
}

// ── Persisted section state ─────────────────────────────────────────────

type SectionId = 'blockers' | 'actions' | 'pipeline' | 'approvals' | 'waiting' | 'activity' | 'schedule' | 'shot-progress';

const STORAGE_KEY = 'postflow-dashboard-sections';

function loadOpenSections(deliverableId: string): Set<SectionId> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const sections = parsed[deliverableId];
      if (Array.isArray(sections)) return new Set(sections as SectionId[]);
    }
  } catch { /* ignore */ }
  // Key sections open by default so users see newly created data immediately
  return new Set<SectionId>(['actions', 'pipeline', 'schedule', 'activity', 'approvals']);
}

function saveOpenSections(deliverableId: string, sections: Set<SectionId>) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    parsed[deliverableId] = Array.from(sections);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  } catch { /* ignore */ }
}

// ── Collapsible Section ─────────────────────────────────────────────────

function CollapsibleSection({
  children, icon, title, subtitle, isOpen, onToggle, badge, cardClassName = '', headerBorderClassName = 'border-b border-border',
}: {
  children: ReactNode; icon: ReactNode; title: string; subtitle: string;
  isOpen: boolean; onToggle: () => void; badge?: ReactNode;
  cardClassName?: string; headerBorderClassName?: string;
}) {
  return (
    <Card className={cardClassName}>
      <button
        onClick={onToggle}
        className={`w-full p-4 flex items-center justify-between text-left hover:bg-muted/30 transition-colors rounded-lg ${isOpen ? headerBorderClassName + ' rounded-b-none' : ''}`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {icon}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 style={{ fontWeight: 600 }}>{title}</h3>
              {badge}
            </div>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        {isOpen ? (
          <ChevronDown className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-2" />
        ) : (
          <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0 ml-2" />
        )}
      </button>
      {isOpen && children}
    </Card>
  );
}

// ── Main Component ──────────────────────────────────────────────────────

export function UnifiedDashboard({ projectId, projectName, parentProjectId: parentProjectIdProp, onSwitchToWorkspace, onSwitchToSchedule, onSwitchToMessages }: UnifiedDashboardProps) {
  const { user } = useAuth();
  const { ctx } = useRBAC();
  const userRole = user?.role || 'Viewer';
  const userId = user?.id || '';
  const userName = user?.name || '';
  const isClient = userRole === 'Client';

  // ── Store data: deliverable metadata, version control, approvals, comments, team ──
  const { activity: storeActivity, approvals: storeApprovals, versionControlAssets, deliverables, comments: storeComments, team: _teamSlice, scheduleTasks: storeScheduleTasks, shots: _shotsSlice, workflowTemplates, workflowLocks, reads, actions: storeActions } = useAppStore('activity', 'approvals', 'versionControlAssets', 'deliverables', 'comments', 'team', 'schedule', 'shots', 'workflowTemplates', 'workflowLocks');

  // The deliverable record from the store (projectId here is the deliverable ID)
  const deliverable = useMemo(() => deliverables.find(d => d.id === projectId), [deliverables, projectId]);

  // Resolve the parent project ID from the deliverable (needed for team lookup)
  const parentProjectId = parentProjectIdProp ?? deliverable?.projectId;

  // Shot progress for the parent project (Phase 1.5 dashboard integration)
  const shotProgress = useMemo(() => {
    if (!parentProjectId) return null;
    const progress = reads.getShotProgress(parentProjectId);
    return progress.total > 0 ? progress : null;
  }, [_shotsSlice, parentProjectId]);

  // Team members for this deliverable's parent project
  const projectTeam = useMemo(() => {
    if (!parentProjectId) return [];
    return reads.getTeamMembersForProject(parentProjectId);
  }, [_teamSlice, parentProjectId]);

  // Version control asset for this deliverable
  const vcAsset = useMemo(() => {
    return reads.getVersionControlAssetByDeliverable(projectId);
  }, [versionControlAssets, projectId]);

  // Current version derived from the version control asset
  const currentVersion = useMemo(() => {
    if (!vcAsset || !vcAsset.versions.length) return null;
    const cv = vcAsset.versions.find(v => v.id === vcAsset.currentVersionId);
    return cv || vcAsset.versions[vcAsset.versions.length - 1];
  }, [vcAsset]);

  // Approvals specific to this deliverable from the store
  const deliverableApprovals = useMemo(() => {
    return storeApprovals.filter(a => a.deliverableId === projectId);
  }, [storeApprovals, projectId]);

  const pendingApprovals = useMemo(() => {
    return deliverableApprovals.filter(a => a.status === 'pending');
  }, [deliverableApprovals]);

  // Use deliverable-scoped workflow statuses
  const [workflows, setWorkflows] = useState(() => getWorkflowStatusesForDeliverable(projectId));

  // When projectId changes, load the correct workflow statuses
  useEffect(() => {
    setWorkflows(getWorkflowStatusesForDeliverable(projectId));
  }, [projectId]);

  // ── Workflow status transitions ────────────────────────────────────
  const [transitionMenuWf, setTransitionMenuWf] = useState<string | null>(null);

  // Phase 5: Picture Lock dialog state
  const [pictureLockDialog, setPictureLockDialog] = useState<{
    mode: 'activate' | 'override';
    wfId: string;
    newStatus: string;
  } | null>(null);

  // Approval details dialog state
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);

  // Task details dialog state (for in-place viewing of schedule items)
  const [selectedTask, setSelectedTask] = useState<TypesScheduleTask | null>(null);
  const [showTaskDialog, setShowTaskDialog] = useState(false);

  // Highlight state for scrolling to specific items
  const [highlightedBlockerId, setHighlightedBlockerId] = useState<string | null>(null);
  const [highlightedWorkflowId, setHighlightedWorkflowId] = useState<string | null>(null);

  // Convert store task → types task (shared converter from lib/schedule/converters)

  // Open task detail dialog for a schedule task
  const handleTaskClick = useCallback((taskId: string) => {
    const rawId = taskId.replace('st-', '').replace('sched-', '');
    const task = storeScheduleTasks.find(t => t.id === rawId);
    if (task) {
      setSelectedTask(storeTaskToTypesTask(task));
      setShowTaskDialog(true);
    }
  }, [storeScheduleTasks]);

  // Phase 5: Workflow locks for this deliverable
  const deliverableWorkflowLocks = useMemo(
    () => workflowLocks.filter(l => l.deliverableId === projectId && l.isActive),
    [workflowLocks, projectId]
  );

  const handleStatusTransition = async (wfId: string, newStatus: string) => {
    // Capture previous status before the transition
    const wfBefore = workflows.find(w => w.id === wfId);
    const previousStatus = wfBefore?.status || 'not-started';

    // Phase 5: Check if workflow is locked — require admin override
    const wfTabId = WORKFLOW_NAME_TO_TAB[wfBefore?.name || ''];
    const isLocked = reads.isWorkflowLocked(projectId, wfTabId || wfBefore?.name?.toLowerCase() || '');
    if (isLocked && !ctx.isOrgAdmin) {
      toast.error('Workflow is locked', { description: 'This workflow is locked. Only admins can override.' });
      setTransitionMenuWf(null);
      return;
    }
    if (isLocked && ctx.isOrgAdmin) {
      // Show override confirmation
      setPictureLockDialog({ mode: 'override', wfId, newStatus });
      setTransitionMenuWf(null);
      return;
    }

    // Phase 5: Check if editing workflow is reaching terminal — trigger Picture Lock prompt
    const category = getStateCategory(newStatus, wfTabId, projectId);
    const isEditingWorkflow = wfTabId === 'editing' || wfBefore?.name?.toLowerCase() === 'editing';
    if (isEditingWorkflow && category === 'terminal') {
      // Do the transition first, then prompt for Picture Lock
      const result = await storeActions.transitionWorkflowStatus(projectId, wfId, newStatus);
      if (result.success) {
        const updatedWorkflows = getWorkflowStatusesForDeliverable(projectId);
        setWorkflows([...updatedWorkflows]);
        toast.success(`${wfBefore?.name || 'Workflow'} moved to ${getStatusLabelFromStore(newStatus, wfTabId, projectId)}`);
        // Show Picture Lock activation dialog
        setPictureLockDialog({ mode: 'activate', wfId, newStatus });
      }
      setTransitionMenuWf(null);
      return;
    }

    const result = await storeActions.transitionWorkflowStatus(projectId, wfId, newStatus);
    if (result.success) {
      const updatedWorkflows = getWorkflowStatusesForDeliverable(projectId);
      setWorkflows([...updatedWorkflows]);

      // Cross-domain bridge is now auto-wired via registerTransitionCallback
      // in bridgeInit.ts — no manual call needed here.

      // Show user feedback
      toast.success(`${wfBefore?.name || 'Workflow'} moved to ${getStatusLabelFromStore(newStatus, wfTabId, projectId)}`);
    }
    setTransitionMenuWf(null);
  };

  const handlePictureLockConfirm = async () => {
    if (!pictureLockDialog) return;
    if (pictureLockDialog.mode === 'activate') {
      // Activate Picture Lock on the editing workflow
      const wf = workflows.find(w => w.id === pictureLockDialog.wfId);
      const wfType = WORKFLOW_NAME_TO_TAB[wf?.name || ''] || 'editing';
      await storeActions.lockWorkflow(projectId, wfType, userName || 'Producer', 'picture-lock');
      toast.success('Picture Lock activated', { description: 'Editing is now locked. Downstream workflows can safely proceed.' });
    } else if (pictureLockDialog.mode === 'override') {
      // Admin override — unlock, then apply the transition
      const wf = workflows.find(w => w.id === pictureLockDialog.wfId);
      const wfType = WORKFLOW_NAME_TO_TAB[wf?.name || ''] || wf?.name?.toLowerCase() || '';
      await storeActions.unlockWorkflow(projectId, wfType);
      // Now do the original transition
      const result = await storeActions.transitionWorkflowStatus(projectId, pictureLockDialog.wfId, pictureLockDialog.newStatus);
      if (result.success) {
        const updatedWorkflows = getWorkflowStatusesForDeliverable(projectId);
        setWorkflows([...updatedWorkflows]);
        toast.success(`Override applied — ${wf?.name || 'Workflow'} moved to ${getStatusLabelFromStore(pictureLockDialog.newStatus, wfType, projectId)}`);
      }
    }
    setPictureLockDialog(null);
  };

  // ── Approval handlers ────────────────────────────────────────────────
  const handleApprovalClick = (storeApproval: StoreApproval) => {
    setSelectedApproval(toDialogApproval(storeApproval));
    setShowApprovalDialog(true);
  };

  const handleApprovalApprove = (approvalId: string, reviewerId?: string, reviewerName?: string) => {
    storeActions.respondToApproval(approvalId, 'approved', reviewerId || userId, { reviewerName: reviewerName || userName });
    toast.success('Approval submitted');
  };

  const handleApprovalReject = (approvalId: string, reviewerId?: string, reviewerName?: string) => {
    storeActions.respondToApproval(approvalId, 'rejected', reviewerId || userId, { reviewerName: reviewerName || userName });
    toast.error('Approval rejected');
  };

  const handleApprovalRequestChanges = (approvalId: string, reviewerId?: string, reviewerName?: string) => {
    storeActions.respondToApproval(approvalId, 'changes_requested', reviewerId || userId, { reviewerName: reviewerName || userName });
    toast('Changes requested');
  };

  // ── Scroll-to-item helpers ──────────────────────────────────────────
  const scrollToBlocker = useCallback((blockerId: string) => {
    // Open the blockers section if collapsed
    setOpenSections(prev => {
      const next = new Set(prev);
      next.add('blockers');
      saveOpenSections(projectId, next);
      return next;
    });
    // Highlight and scroll after a tick (to let section render)
    setTimeout(() => {
      setHighlightedBlockerId(blockerId);
      const el = document.querySelector(`[data-blocker-id="${blockerId}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => setHighlightedBlockerId(null), 3000);
    }, 150);
  }, [projectId]);

  const scrollToWorkflow = useCallback((workflowId: string) => {
    // Open the pipeline section if collapsed
    setOpenSections(prev => {
      const next = new Set(prev);
      next.add('pipeline');
      saveOpenSections(projectId, next);
      return next;
    });
    // Highlight and scroll after a tick
    setTimeout(() => {
      setHighlightedWorkflowId(workflowId);
      const el = document.querySelector(`[data-workflow-id="${workflowId}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => setHighlightedWorkflowId(null), 3000);
    }, 150);
  }, [projectId]);

  // Resolve a blocker — transition the blocked workflow to the first valid non-blocked state
  const handleResolveBlocker = useCallback(async (blocker: Blocker) => {
    // Find the workflow matching this blocker
    const wf = workflows.find(w => w.name === blocker.workflow);
    if (!wf) {
      toast.error('Could not find workflow for this blocker');
      return;
    }
    const wfTabId = WORKFLOW_NAME_TO_TAB[wf.name];
    const validTransitions = getValidTransitions(wf.status, wfTabId, projectId);
    if (validTransitions.length === 0) {
      toast.error('No valid transitions available for this workflow');
      return;
    }
    // Pick the first non-blocked transition (prefer 'in-progress' if available)
    const preferredStates = ['in-progress', 'not-started', 'review'];
    const nextStatus = preferredStates.find(s => validTransitions.includes(s)) || validTransitions[0];
    
    const result = await storeActions.transitionWorkflowStatus(projectId, wf.id, nextStatus);
    if (result.success) {
      const updatedWorkflows = getWorkflowStatusesForDeliverable(projectId);
      setWorkflows([...updatedWorkflows]);
      toast.success(`Blocker resolved: ${wf.name} moved to ${getStatusLabelFromStore(nextStatus, wfTabId, projectId)}`);
    } else {
      toast.error('Failed to resolve blocker');
    }
  }, [workflows, projectId, storeActions]);

  // Deep-link: check for a focus-approval from notification navigation
  useEffect(() => {
    try {
      const raw = localStorage.getItem('postflow-dashboard-focus-approval');
      if (!raw) return;
      const { deliverableId, approvalId, timestamp } = JSON.parse(raw);
      // Only consume if it's for this deliverable and was set recently (within 30s)
      if (deliverableId === projectId && Date.now() - timestamp < 30000) {
        localStorage.removeItem('postflow-dashboard-focus-approval');
        const targetApproval = deliverableApprovals.find(a => a.id === approvalId);
        if (targetApproval) {
          // Small delay to let the view render first
          setTimeout(() => {
            setSelectedApproval(toDialogApproval(targetApproval));
            setShowApprovalDialog(true);
          }, 300);
        }
      }
    } catch { /* ignore */ }
  }, [projectId, deliverableApprovals]);

  // ── Persisted section state ─────────────────────────────────────────
  const [openSections, setOpenSections] = useState<Set<SectionId>>(
    () => loadOpenSections(projectId)
  );

  const toggle = useCallback((id: SectionId) => {
    setOpenSections(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      saveOpenSections(projectId, next);
      return next;
    });
  }, [projectId]);

  const isOpen = (id: SectionId) => openSections.has(id);

  // ── Computed metrics ────────────────────────────────────────────────

  const metrics = useMemo(() => {
    const approved = workflows.filter(w => w.status === 'approved');
    const inProgress = workflows.filter(w => w.status === 'in-progress');
    const inReview = workflows.filter(w => w.status === 'review');
    const blocked = workflows.filter(w => w.status === 'blocked');
    const notStarted = workflows.filter(w => w.status === 'not-started');
    const totalProgress = workflows.reduce((sum, w) => sum + w.progress, 0);
    const overallCompletion = Math.round(totalProgress / workflows.length);
    const upcomingDeadlines = workflows
      .filter(w => w.dueDate && w.status !== 'approved')
      .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());

    // Cross-domain metrics from appStore (includes messaging-created entities)
    const pendingApprovalCount = pendingApprovals.length;
    const relevantTasks = storeScheduleTasks.filter(t =>
      t.deliverableId === projectId || (!t.deliverableId && t.projectId === parentProjectId)
    );
    const activeTaskCount = relevantTasks.filter(t => t.status === 'in-progress').length;
    const pendingTaskCount = relevantTasks.filter(t => t.status === 'not-started').length;

    return {
      approved: approved.length, inProgress: inProgress.length, inReview: inReview.length,
      blocked: blocked.length, notStarted: notStarted.length, total: workflows.length,
      overallCompletion, nextDeadline: upcomingDeadlines[0],
      pendingApprovalCount, activeTaskCount, pendingTaskCount,
    };
  }, [workflows, pendingApprovals, storeScheduleTasks, projectId, parentProjectId]);

  // ── getDaysUntil helper (hoisted for use in dynamic derivations) ──
  const getDaysUntil = useCallback((dateStr: string) => {
    const diffDays = Math.ceil((new Date(dateStr).getTime() - Date.now()) / 86400000);
    if (diffDays < 0) return `${Math.abs(diffDays)}d overdue`;
    if (diffDays === 0) return 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    return `${diffDays}d left`;
  }, []);

  // ── Waiting On — derived from store approvals + workflow assignees + comments ──

  const waitingOnPeople = useMemo(() => {
    const personMap = new Map<string, { name: string; role: string; items: number; type: string }>();

    // Pending approval reviewers who haven't approved yet
    for (const approval of pendingApprovals) {
      for (const reviewer of approval.reviewers) {
        if (reviewer.status === 'pending') {
          const existing = personMap.get(reviewer.name);
          if (existing) { existing.items += 1; }
          else {
            const tm = projectTeam.find(m => m.name === reviewer.name);
            personMap.set(reviewer.name, { name: reviewer.name, role: tm?.role || 'Reviewer', items: 1, type: 'approvals' });
          }
        }
      }
    }

    // People assigned to blocked workflows
    for (const wf of workflows.filter(w => w.status === 'blocked')) {
      for (const assignee of wf.assignedTo) {
        const existing = personMap.get(assignee);
        if (existing) { existing.items += 1; existing.type = 'blocked'; }
        else {
          const tm = projectTeam.find(m => m.name === assignee);
          personMap.set(assignee, { name: assignee, role: tm?.role || 'Team Member', items: 1, type: 'blocked' });
        }
      }
    }

    // Unresolved comments mentioning someone who hasn't replied
    const delComments = storeComments.filter(c => c.deliverableId === projectId && !c.resolved);
    for (const comment of delComments) {
      if (comment.mentions && comment.mentions.length > 0) {
        const repliedNames = new Set((comment.replies || []).map(r => r.author));
        for (const mentioned of comment.mentions) {
          if (!repliedNames.has(mentioned)) {
            const existing = personMap.get(mentioned);
            if (existing) { existing.items += 1; }
            else {
              const tm = projectTeam.find(m => m.name === mentioned);
              personMap.set(mentioned, { name: mentioned, role: tm?.role || 'Team Member', items: 1, type: 'comments' });
            }
          }
        }
      }
    }

    // People assigned to pending schedule tasks (includes messaging-originated tasks)
    const relevantTasks = storeScheduleTasks.filter(t =>
      (t.deliverableId === projectId || (!t.deliverableId && t.projectId === parentProjectId)) &&
      (t.status === 'not-started' || t.status === 'in-progress') && !t.isMilestone
    );
    for (const task of relevantTasks) {
      for (const assignee of (task.assignedTo || [])) {
        const tm = projectTeam.find(m => m.id === assignee || m.name === assignee);
        const name = tm?.name || assignee;
        const existing = personMap.get(name);
        if (existing) { existing.items += 1; }
        else {
          personMap.set(name, { name, role: tm?.role || 'Team Member', items: 1, type: 'tasks' });
        }
      }
    }

    return Array.from(personMap.values()).sort((a, b) => b.items - a.items).slice(0, 6);
  }, [pendingApprovals, workflows, storeComments, storeScheduleTasks, projectId, parentProjectId, projectTeam]);

  // ── Dynamic Actions — derived from store approvals + comments + blocked workflows ──

  const dynamicActions = useMemo<DeliverableAction[]>(() => {
    const actions: DeliverableAction[] = [];

    // Pending approvals → review/approve actions
    for (const approval of pendingApprovals) {
      const isMyReview = approval.reviewers.some(r => r.name === userName && r.status === 'pending');
      // Normalize workflow name: could be a tab ID like 'vfx' → display name 'VFX'
      const approvalWfName = resolveWorkflowDisplayName(approval.workflow);
      const isFromChat = approval.notes?.includes('from chat') || approval.version === 'Chat Approval' || approval.version === 'Chat Action';
      actions.push({
        id: `sa-${approval.id}`, workflow: approvalWfName,
        action: `Review ${approval.version} (v${approval.versionNumber}) — ${approvalWfName}${isFromChat ? ' (from chat)' : ''}`,
        actionType: isMyReview ? 'approve' : 'review',
        assignedTo: isMyReview ? userName : approval.reviewers.find(r => r.status === 'pending')?.name || approval.submittedBy,
        assignedRole: (() => { const n = isMyReview ? userName : approval.reviewers.find(r => r.status === 'pending')?.name || ''; return projectTeam.find(m => m.name === n)?.role || 'Reviewer'; })(),
        priority: approval.priority, dueIn: (() => { const hrs = Math.floor((Date.now() - approval.submittedDate.getTime()) / 3600000); return hrs < 24 ? `${hrs}h waiting` : `${Math.floor(hrs / 24)}d waiting`; })(),
        context: approval.notes || `Submitted by ${approval.submittedBy}`,
      });
    }

    // Unresolved comments mentioning current user → comment actions
    const delComments = storeComments.filter(c => c.deliverableId === projectId && !c.resolved && c.mentions?.includes(userName));
    for (const comment of delComments) {
      const repliedNames = new Set((comment.replies || []).map(r => r.author));
      if (!repliedNames.has(userName)) {
        const wfDisplayName = resolveWorkflowDisplayName(comment.workflowType, 'General');
        actions.push({
          id: `sc-${comment.id}`, workflow: wfDisplayName,
          action: `Reply to ${comment.author}: "${comment.message.substring(0, 60)}${comment.message.length > 60 ? '...' : ''}"`,
          actionType: 'comment', assignedTo: userName, assignedRole: userRole, priority: 'medium',
          dueIn: comment.timestamp, context: comment.timecode ? `At ${comment.timecode}` : undefined,
        });
      }
    }

    // Blocked workflows → resolve actions
    for (const wf of workflows.filter(w => w.status === 'blocked')) {
      const owner = wf.assignedTo[0] || 'Unassigned';
      actions.push({
        id: `sb-${wf.id}`, workflow: wf.name,
        action: `Resolve blocker on ${wf.name} — ${wf.notes || 'workflow blocked'}`,
        actionType: 'resolve', assignedTo: owner,
        assignedRole: projectTeam.find(m => m.name === owner)?.role || 'Team Member',
        priority: 'urgent', dueIn: wf.dueDate ? getDaysUntil(wf.dueDate) : 'No deadline',
        context: wf.notes || undefined,
      });
    }

    // Workflows in review → sign-off actions (admin/producer only)
    if (ctx.isOrgAdmin) {
      for (const wf of workflows.filter(w => w.status === 'review')) {
        if (!pendingApprovals.some(a => a.workflow === wf.name)) {
          actions.push({
            id: `sr-${wf.id}`, workflow: wf.name,
            action: `Sign off on ${wf.name} — ${wf.progress}% complete`,
            actionType: 'approve', assignedTo: userName, assignedRole: userRole,
            priority: 'high', dueIn: wf.dueDate ? getDaysUntil(wf.dueDate) : 'No deadline',
            context: wf.notes || `Submitted by ${wf.assignedTo.join(', ')}`,
          });
        }
      }
    }

    // Active schedule tasks (non-overdue, not completed) — includes messaging-created tasks
    const now = Date.now();
    const relevantTasks = storeScheduleTasks.filter(t =>
      t.deliverableId === projectId || (!t.deliverableId && t.projectId === parentProjectId)
    );
    const activeTasks = relevantTasks.filter(t => {
      if (t.status === 'completed' || t.isMilestone) return false;
      const endTime = new Date(t.endDate).getTime();
      // Skip already-overdue tasks (handled separately by overdueScheduleActions)
      if (endTime < now) return false;
      // Only include tasks that are pending or in-progress
      return t.status === 'not-started' || t.status === 'in-progress';
    });

    // Role-scoped: team members only see their own tasks
    const userId = user?.id || '';
    const scopedActive = (ctx.isOrgAdmin || ctx.isReadOnly)
      ? activeTasks
      : activeTasks.filter(t =>
          !t.assignedTo || t.assignedTo.length === 0 || t.assignedTo.some(a => a === userId || a === userName)
        );

    for (const t of scopedActive) {
      const assignee = t.assignedTo?.[0] || 'Unassigned';
      const tm = projectTeam.find(m => m.id === assignee || m.name === assignee);
      const daysLeft = Math.ceil((new Date(t.endDate).getTime() - now) / 86400000);
      const isFromChat = t.notes?.includes('Source: chat-task') || t.notes?.includes('Source: chat-action');
      // Resolve display name: workflowType is a tab ID like 'editing' → display name 'Editing'
      const wfDisplayName = resolveWorkflowDisplayName(t.workflowType);
      actions.push({
        id: `st-${t.id}`,
        workflow: wfDisplayName,
        action: `${t.status === 'in-progress' ? 'In Progress' : 'Pending'}: ${t.title}${isFromChat ? ' (from chat)' : ''}`,
        actionType: t.status === 'in-progress' ? 'review' as const : 'upload' as const,
        assignedTo: tm?.name || assignee,
        assignedRole: tm?.role || 'Team Member',
        priority: t.priority === 'critical' ? 'urgent' as const : t.priority === 'high' ? 'high' as const : 'medium' as const,
        dueIn: daysLeft === 0 ? 'Due today' : daysLeft === 1 ? 'Due tomorrow' : `${daysLeft}d left`,
        context: t.description || (isFromChat ? 'Created via messaging slash command' : undefined),
      });
    }

    // No fallback — empty state handled in UI
    if (actions.length === 0) return [];

    const pw: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
    return actions.sort((a, b) => (pw[a.priority] ?? 4) - (pw[b.priority] ?? 4));
  }, [pendingApprovals, storeComments, workflows, projectId, parentProjectId, userName, userRole, projectTeam, ctx.isOrgAdmin, ctx.isReadOnly, getDaysUntil, storeScheduleTasks, user?.id]);

  // ── Dynamic Blockers — derived from blocked workflows ──

  const dynamicBlockers = useMemo<Blocker[]>(() => {
    const blockedWfs = workflows.filter(w => w.status === 'blocked');
    if (blockedWfs.length === 0) return []; // no blockers — clean state

    return blockedWfs.map((wf, idx) => {
      const owner = wf.assignedTo[0] || 'Unassigned';
      const dueDateStr = wf.dueDate ? getDaysUntil(wf.dueDate) : '';
      const blockedFor = dueDateStr.includes('overdue') ? dueDateStr.replace('d overdue', ' days') : '1+ days';
      const downstreamWfs = workflows.filter(w => w.status === 'not-started' && w.id !== wf.id);
      const impact = downstreamWfs.length > 0
        ? `Blocking ${downstreamWfs.length} downstream workflow${downstreamWfs.length > 1 ? 's' : ''}`
        : `Blocking ${wf.name} delivery`;
      return {
        id: `db-${wf.id}`, workflow: wf.name,
        description: wf.notes || `${wf.name} workflow is blocked`,
        blockedFor, impact, owner,
        severity: (idx === 0 ? 'critical' : 'high') as Blocker['severity'],
      };
    });
  }, [workflows, getDaysUntil]);

  // ── Overdue schedule tasks — derived from the 'schedule' store slice ──

  const overdueScheduleActions = useMemo<DeliverableAction[]>(() => {
    // Get schedule tasks scoped to this deliverable (or parent project)
    const relevantTasks = storeScheduleTasks.filter(t =>
      t.deliverableId === projectId || (!t.deliverableId && t.projectId === parentProjectId)
    );

    const now = Date.now();
    const overdue = relevantTasks.filter(t => {
      if (t.status === 'completed') return false;
      const endTime = new Date(t.endDate).getTime();
      return endTime < now;
    });

    // Role-based scoping: team members only see overdue tasks assigned to them
    const userId = user?.id || '';
    const scopedOverdue = (ctx.isOrgAdmin || ctx.isReadOnly)
      ? overdue
      : overdue.filter(t => {
          if (!t.assignedTo || t.assignedTo.length === 0) return false;
          // Match by user ID or user name
          return t.assignedTo.some(a => a === userId || a === userName);
        });

    return scopedOverdue.map(t => {
      const diffDays = Math.abs(Math.ceil((new Date(t.endDate).getTime() - now) / 86400000));
      const assignee = t.assignedTo?.[0] || 'Unassigned';
      const tm = projectTeam.find(m => m.id === assignee || m.name === assignee);
      return {
        id: `sched-${t.id}`,
        workflow: resolveWorkflowDisplayName(t.workflowType),
        action: `Overdue: ${t.title}${t.description ? ` — ${t.description.substring(0, 60)}` : ''}`,
        actionType: 'resolve' as const,
        assignedTo: tm?.name || assignee,
        assignedRole: tm?.role || 'Team Member',
        priority: t.priority === 'critical' ? 'urgent' as const : t.priority === 'high' ? 'high' as const : 'medium' as const,
        dueIn: `${diffDays}d overdue`,
        context: t.notes || `Due ${t.endDate} — ${t.progress}% complete`,
      };
    });
  }, [storeScheduleTasks, projectId, parentProjectId, projectTeam, ctx.isOrgAdmin, ctx.isReadOnly, user?.id, userName]);

  // ── Upcoming schedule items — tasks & milestones in the next 14 days ──

  const scheduleOverview = useMemo(() => {
    const relevantTasks = storeScheduleTasks.filter(t =>
      t.deliverableId === projectId || (!t.deliverableId && t.projectId === parentProjectId)
    );
    const now = Date.now();
    const twoWeeks = now + 14 * 86400000;

    const totalTasks = relevantTasks.filter(t => !t.isMilestone).length;
    const completedTasks = relevantTasks.filter(t => !t.isMilestone && t.status === 'completed').length;
    const inProgressTasks = relevantTasks.filter(t => !t.isMilestone && t.status === 'in-progress').length;
    const blockedTasks = relevantTasks.filter(t => !t.isMilestone && t.status === 'blocked').length;
    const milestonesTotal = relevantTasks.filter(t => t.isMilestone).length;
    const milestonesDone = relevantTasks.filter(t => t.isMilestone && t.status === 'completed').length;

    const upcoming = relevantTasks
      .filter(t => {
        if (t.status === 'completed') return false;
        const endTime = new Date(t.endDate).getTime();
        return endTime >= now && endTime <= twoWeeks;
      })
      .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())
      .slice(0, 8);

    const overdue = relevantTasks.filter(t => {
      if (t.status === 'completed') return false;
      return new Date(t.endDate).getTime() < now;
    });

    const scheduleHealth: 'on-track' | 'at-risk' | 'delayed' =
      blockedTasks > 0 ? 'at-risk' :
      overdue.length > 0 ? 'delayed' : 'on-track';

    return { totalTasks, completedTasks, inProgressTasks, blockedTasks, milestonesTotal, milestonesDone, upcoming, overdue: overdue.length, scheduleHealth };
  }, [storeScheduleTasks, projectId, parentProjectId]);

  // Merge overdue schedule actions into dynamicActions
  const allDynamicActions = useMemo<DeliverableAction[]>(() => {
    if (overdueScheduleActions.length === 0) return dynamicActions;
    const merged = [...dynamicActions, ...overdueScheduleActions];
    // Deduplicate by checking if the schedule task's workflow + title overlap with existing
    const existingIds = new Set(dynamicActions.map(a => a.id));
    const unique = merged.filter((a, idx) => idx < dynamicActions.length || !existingIds.has(a.id));
    const pw: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
    return unique.sort((a, b) => (pw[a.priority] ?? 4) - (pw[b.priority] ?? 4));
  }, [dynamicActions, overdueScheduleActions]);

  // ── Generate overdue-task notifications (fire-and-forget, deduplicated) ──

  useEffect(() => {
    if (overdueScheduleActions.length === 0) return;

    const NOTIF_KEY = `postflow-overdue-notifs-${projectId}`;
    let alreadyNotified: Set<string>;
    try {
      const raw = localStorage.getItem(NOTIF_KEY);
      alreadyNotified = raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      alreadyNotified = new Set();
    }

    const newOnes = overdueScheduleActions.filter(a => !alreadyNotified.has(a.id));
    if (newOnes.length === 0) return;

    // Show toast alerts for newly detected overdue tasks
    if (newOnes.length === 1) {
      toast.warning(`⏰ Overdue: ${newOnes[0].action.replace('Overdue: ', '')}`, {
        description: `${newOnes[0].dueIn} — assigned to ${newOnes[0].assignedTo}`,
        duration: 6000,
      });
    } else {
      toast.warning(`⏰ ${newOnes.length} overdue tasks detected`, {
        description: `${newOnes.map(a => a.action.replace('Overdue: ', '')).slice(0, 3).join(', ')}${newOnes.length > 3 ? ` +${newOnes.length - 3} more` : ''}`,
        duration: 8000,
      });
    }

    for (const action of newOnes) {
      // Extract the original task ID from the sched- prefixed action ID
      const taskId = action.id.replace('sched-', '');
      // Fire-and-forget notification via hook action with actionUrl for deep-linking
      storeActions.addNotification({
        type: 'deadline',
        title: `Overdue: ${action.action.replace('Overdue: ', '')}`,
        message: `${action.dueIn} — assigned to ${action.assignedTo}. ${action.context || ''}`.trim(),
        isImportant: action.priority === 'urgent' || action.priority === 'high',
        projectId: parentProjectId,
        projectName: projectName,
        deliverableId: projectId,
        deliverableName: deliverable?.name,
        actionUrl: `schedule://${projectId}/${taskId}`,
      });
      alreadyNotified.add(action.id);
    }

    try {
      localStorage.setItem(NOTIF_KEY, JSON.stringify([...alreadyNotified]));
    } catch { /* ignore */ }
  }, [overdueScheduleActions, projectId, parentProjectId, projectName, deliverable?.name]);

  // ─ Role-filtered data ──────────────────────────────────────────────

  const myActions = useMemo(() => {
    if (ctx.isReadOnly) return [];
    if (isClient) return allDynamicActions.filter(a => a.actionType === 'approve' || a.actionType === 'review');
    if (ctx.isOrgAdmin) return [...allDynamicActions].sort((a, b) => (a.assignedTo === userName ? -1 : 0) - (b.assignedTo === userName ? -1 : 0));
    return allDynamicActions.filter(a => isMyWorkflow(a.workflow, userRole));
  }, [userRole, userName, ctx.isOrgAdmin, isClient, ctx.isReadOnly, allDynamicActions]);

  const filteredActivity = useMemo(() => {
    // Convert store activity entries to the dashboard's ActivityItem shape
    // Match on deliverableId directly, or project-level activity (no deliverableId) for the parent project
    const storeItems: ActivityItem[] = storeActivity
      .filter(a => a.deliverableId === projectId || (a.projectId === parentProjectId && !a.deliverableId))
      .slice(0, 15)
      .map(a => {
        const typeMap: Record<string, ActivityItem['type']> = {
          'version-upload': 'upload', 'approval-decision': 'approval',
          'status-change': 'status', 'comment': 'comment',
          'deliverable-created': 'status', 'project-created': 'status',
          'team-change': 'status', 'team': 'status',
        };
        const timeDiff = Date.now() - a.timestamp.getTime();
        const mins = Math.floor(timeDiff / 60000);
        const timeStr = mins < 60 ? `${mins}m ago` : mins < 1440 ? `${Math.floor(mins / 60)}h ago` : `${Math.floor(mins / 1440)}d ago`;
        return {
          id: a.id,
          user: a.userName,
          avatar: a.userName.split(' ').map(n => n[0]).join(''),
          action: a.title,
          workflow: a.metadata?.workflow || a.projectName || '',
          target: a.description,
          time: timeStr,
          type: typeMap[a.type] || 'status',
        };
      });

    // No fallback — empty state handled in UI

    return storeItems;
  }, [storeActivity, projectId, parentProjectId]);

  const sortedWorkflows = useMemo(() => {
    const wfs = [...workflows];
    if (!isClient) {
      wfs.sort((a, b) => (isMyWorkflow(a.name, userRole) ? 0 : 1) - (isMyWorkflow(b.name, userRole) ? 0 : 1));
    }
    return wfs;
  }, [workflows, userRole, isClient]);

  // Per-workflow cross-domain counts (approvals + tasks from store, including messaging-created)
  const workflowCrossCounts = useMemo(() => {
    const counts = new Map<string, { approvals: number; tasks: number; chatTasks: number }>();
    const relevantTasks = storeScheduleTasks.filter(t =>
      t.deliverableId === projectId || (!t.deliverableId && t.projectId === parentProjectId)
    );
    for (const wf of workflows) {
      const wfName = wf.name;
      // Count pending approvals for this workflow
      const wfApprovals = pendingApprovals.filter(a => a.workflow === wfName).length;
      // Count active tasks for this workflow (by workflowType matching the display name)
      const tabId = WORKFLOW_NAME_TO_TAB[wfName]; // e.g., 'editing', 'vfx'
      const wfTasks = relevantTasks.filter(t => {
        if (t.status === 'completed') return false;
        // Match workflowType against tab ID (lowercase) or display name (handles 'Color' vs 'color')
        const tType = t.workflowType?.toLowerCase();
        return tType === tabId || t.workflowType === wfName;
      });
      const chatTasks = wfTasks.filter(t =>
        t.notes?.includes('Source: chat-task') || t.notes?.includes('Source: chat-action')
      );
      counts.set(wf.id, { approvals: wfApprovals, tasks: wfTasks.length, chatTasks: chatTasks.length });
    }
    return counts;
  }, [workflows, pendingApprovals, storeScheduleTasks, projectId, parentProjectId]);

  // ── Helpers ─────────────────────────────────────────────────────────

  const getStatusLabel = (s: string, wfType?: string) => getStatusLabelFromStore(s, wfType, projectId);
  const getStatusBadgeVariant = (s: string, wfType?: string) => { const cat = getStateCategory(s, wfType, projectId); return cat === 'terminal' ? 'default' as const : cat === 'blocked' ? 'destructive' as const : 'secondary' as const; };
  const getPriorityColor = (p: string) => ({ urgent: 'text-red-600 bg-red-50 border-red-200', high: 'text-orange-600 bg-orange-50 border-orange-200', medium: 'text-amber-600 bg-amber-50 border-amber-200' }[p] || 'text-blue-600 bg-blue-50 border-blue-200');
  const getActionIcon = (t: string) => ({ review: Eye, approve: CheckCircle2, upload: Upload, comment: MessageSquare, qc: FileCheck, resolve: AlertCircle }[t] || ArrowRight);
  const getActivityIcon = (t: string) => ({ approval: CheckCircle2, upload: Upload, comment: MessageSquare, status: Activity, review: Eye }[t] || Activity);
  const getActivityIconColor = (t: string) => ({ approval: 'bg-green-100 text-green-600', upload: 'bg-purple-100 text-purple-600', comment: 'bg-blue-100 text-blue-600', status: 'bg-gray-100 text-gray-600', review: 'bg-amber-100 text-amber-600' }[t] || 'bg-gray-100 text-gray-600');

  const getRoleGreeting = () => {
    if (isClient) return 'Items ready for your review and approval.';
    if (ctx.isReadOnly) return 'Current status of all workflows for this deliverable.';
    if (ctx.isOrgAdmin) return 'Workflow status, actions, and blockers across all departments.';
    return `Your workflow status and actions for ${projectName}.`;
  };

  // ── Render ──────────────────────────────────────────────────────────

  return (
    <div className="h-full overflow-auto w-full">
      <div className="p-6 space-y-5 w-full">

        {/* Status Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground">{getRoleGreeting()}</p>
            {ctx.isReadOnly && (
              <Badge variant="secondary" className="gap-1 px-2.5 py-0.5 bg-amber-100 text-amber-700 border-amber-200">
                <EyeOff className="w-3 h-3" />
                View Only
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-3">
            {dynamicBlockers.length > 0 && (
              <Badge variant="destructive" className="gap-1.5 px-3 py-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                {dynamicBlockers.length} Blocker{dynamicBlockers.length !== 1 ? 's' : ''}
              </Badge>
            )}
            {metrics.inReview > 0 && (
              <Badge variant="secondary" className="gap-1.5 px-3 py-1">
                <Clock className="w-3.5 h-3.5" />
                {metrics.inReview} Awaiting Review
              </Badge>
            )}
            {overdueScheduleActions.length > 0 && (
              <Badge
                variant="secondary"
                className="gap-1.5 px-3 py-1 bg-orange-100 text-orange-700 border-orange-200"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                {overdueScheduleActions.length} Overdue Task{overdueScheduleActions.length !== 1 ? 's' : ''}
              </Badge>
            )}
            {metrics.nextDeadline && (
              <Badge variant="outline" className="gap-1.5 px-3 py-1">
                <Clock className="w-3.5 h-3.5" />
                Next: {metrics.nextDeadline.name} — {getDaysUntil(metrics.nextDeadline.dueDate!)}
              </Badge>
            )}
          </div>
        </div>

        {/* Key Metrics — always visible */}
        <div className="grid grid-cols-5 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">Completion</span>
              <Activity className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="text-3xl" style={{ fontWeight: 700 }}>{metrics.overallCompletion}%</div>
            <div className="w-full h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${metrics.overallCompletion}%` }} />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">{metrics.approved} of {metrics.total} workflows approved</p>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">In Progress</span>
              <Play className="w-4 h-4 text-blue-500" />
            </div>
            <div className="text-3xl text-blue-600" style={{ fontWeight: 700 }}>{metrics.inProgress + metrics.activeTaskCount}</div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {metrics.inProgress} workflow{metrics.inProgress !== 1 ? 's' : ''}
              {metrics.activeTaskCount > 0 && ` · ${metrics.activeTaskCount} task${metrics.activeTaskCount !== 1 ? 's' : ''}`}
            </p>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">In Review</span>
              <Eye className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-3xl text-amber-600" style={{ fontWeight: 700 }}>{metrics.inReview + metrics.pendingApprovalCount}</div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {metrics.inReview} workflow{metrics.inReview !== 1 ? 's' : ''}
              {metrics.pendingApprovalCount > 0 && ` · ${metrics.pendingApprovalCount} approval${metrics.pendingApprovalCount !== 1 ? 's' : ''}`}
            </p>
          </Card>
          <Card className={`p-4 ${metrics.blocked > 0 ? 'border-red-200 bg-red-50/50' : ''}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">Blocked</span>
              <AlertCircle className={`w-4 h-4 ${metrics.blocked > 0 ? 'text-red-500' : 'text-muted-foreground'}`} />
            </div>
            <div className={`text-3xl ${metrics.blocked > 0 ? 'text-red-600' : ''}`} style={{ fontWeight: 700 }}>{metrics.blocked}</div>
            <p className="text-xs text-muted-foreground mt-1.5">{metrics.blocked > 0 ? 'needs immediate attention' : 'no blockers'}</p>
          </Card>
          <Card className={`p-4 ${scheduleOverview.scheduleHealth === 'delayed' ? 'border-amber-200 bg-amber-50/30' : scheduleOverview.scheduleHealth === 'at-risk' ? 'border-red-200 bg-red-50/30' : ''}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-muted-foreground">Schedule</span>
              <CalendarClock className={`w-4 h-4 ${
                scheduleOverview.scheduleHealth === 'on-track' ? 'text-green-500' :
                scheduleOverview.scheduleHealth === 'at-risk' ? 'text-red-500' : 'text-amber-500'
              }`} />
            </div>
            <div className={`text-3xl ${
              scheduleOverview.scheduleHealth === 'on-track' ? 'text-green-600' :
              scheduleOverview.scheduleHealth === 'at-risk' ? 'text-red-600' : 'text-amber-600'
            }`} style={{ fontWeight: 700 }}>
              {scheduleOverview.totalTasks > 0
                ? `${Math.round((scheduleOverview.completedTasks / scheduleOverview.totalTasks) * 100)}%`
                : '—'}
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {scheduleOverview.totalTasks === 0
                ? 'No schedule tasks'
                : scheduleOverview.overdue > 0
                  ? `${scheduleOverview.overdue} overdue · ${scheduleOverview.completedTasks}/${scheduleOverview.totalTasks} done`
                  : `${scheduleOverview.completedTasks}/${scheduleOverview.totalTasks} tasks complete`}
            </p>
          </Card>
        </div>

        {/* Current Version — wired to version control store & deliverable metadata */}
        <Card className="p-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                <GitBranch className="w-4 h-4 text-muted-foreground" />
              </div>
              <div>
                <h3 style={{ fontWeight: 600 }}>Current Version</h3>
                <p className="text-xs text-muted-foreground">Latest deliverable version</p>
              </div>
            </div>
            <div className="h-8 w-px bg-border" />
            <div className="flex items-center gap-6 flex-1">
              <div>
                <p className="text-xs text-muted-foreground">Version</p>
                <p className="text-sm font-mono" style={{ fontWeight: 600 }}>
                  {currentVersion ? `v${currentVersion.versionNumber}` : vcAsset ? `v${vcAsset.totalVersions}` : 'v1'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Uploaded by</p>
                <p className="text-sm">{currentVersion?.createdBy || 'Unknown'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Resolution</p>
                <p className="text-sm">
                  {(() => {
                    const res = currentVersion?.files?.[0]?.resolution || deliverable?.metadata?.resolution;
                    if (!res) return 'N/A';
                    // If resolution is like "3840x2160", show "4K (3840x2160)"
                    if (res === '4K' || res.includes('3840')) return `4K${res !== '4K' ? ` (${res})` : ''}`;
                    return res;
                  })()}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Codec</p>
                <p className="text-sm">{currentVersion?.files?.[0]?.codec || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Duration</p>
                <p className="text-sm font-mono">
                  {(() => {
                    const durSec = currentVersion?.files?.[0]?.duration;
                    const durMin = deliverable?.metadata?.duration;
                    if (durSec) {
                      const h = Math.floor(durSec / 3600);
                      const m = Math.floor((durSec % 3600) / 60);
                      const s = Math.floor(durSec % 60);
                      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
                    }
                    if (durMin) {
                      const h = Math.floor(durMin / 60);
                      const m = Math.floor(durMin % 60);
                      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
                    }
                    return 'N/A';
                  })()}
                </p>
              </div>
              <div className="h-8 w-px bg-border" />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-muted-foreground truncate">
                  {currentVersion?.description || currentVersion?.changesSummary || deliverable?.description || 'No version notes'}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* ─── Collapsible Sections — single column, all collapsed by default ─── */}
        <div className="space-y-3">

          {/* 1. Blockers */}
          {dynamicBlockers.length > 0 && (
            <CollapsibleSection
              isOpen={isOpen('blockers')}
              onToggle={() => toggle('blockers')}
              icon={<div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center"><Zap className="w-4 h-4 text-red-600" /></div>}
              title="Blockers"
              subtitle="Preventing progress — resolve to keep on schedule"
              badge={<Badge variant="destructive">{dynamicBlockers.length}</Badge>}
              cardClassName="border-red-200 bg-red-50/30"
              headerBorderClassName="border-b border-red-200"
            >
              <div className="p-4 space-y-3">
                {dynamicBlockers.map((b) => (
                  <div key={b.id} data-blocker-id={b.id} className={`flex items-start justify-between p-3 bg-white rounded-lg border transition-all duration-300 ${highlightedBlockerId === b.id ? 'border-red-500 ring-2 ring-red-500/40 bg-red-50' : 'border-red-100'}`}>
                    <div className="flex items-start gap-3 flex-1">
                      <div className={`w-2 h-2 rounded-full mt-2 flex-shrink-0 ${b.severity === 'critical' ? 'bg-red-500' : 'bg-orange-500'}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className="text-xs">{b.workflow}</Badge>
                          <Badge variant={b.severity === 'critical' ? 'destructive' : 'secondary'} className="text-xs uppercase">{b.severity}</Badge>
                          <span className="text-xs text-red-600">Blocked {b.blockedFor}</span>
                        </div>
                        <p className="text-sm" style={{ fontWeight: 500 }}>{b.description}</p>
                        <p className="text-xs text-muted-foreground mt-1">{b.impact}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Owner</p>
                        <p className="text-sm" style={{ fontWeight: 500 }}>{b.owner}</p>
                      </div>
                      {ctx.isOrgAdmin && <Button size="sm" variant="destructive" onClick={() => {
                        handleResolveBlocker(b);
                      }}>Resolve</Button>}
                    </div>
                  </div>
                ))}
              </div>
            </CollapsibleSection>
          )}

          {/* 2. Approval Pipeline */}
          {(ctx.isOrgAdmin || isClient) && (
            <CollapsibleSection
              isOpen={isOpen('approvals')}
              onToggle={() => toggle('approvals')}
              icon={<div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center"><Shield className="w-4 h-4 text-amber-600" /></div>}
              title="Approval Pipeline"
              subtitle="What's waiting for sign-off"
              badge={(() => {
                const wfReviewCount = workflows.filter(w => w.status === 'review').length;
                const storeCount = pendingApprovals.length;
                const total = wfReviewCount + storeCount;
                return total > 0 ? <Badge variant="secondary" className="text-xs">{total} pending</Badge> : undefined;
              })()}
            >
              <div className="p-4 space-y-4">
                {/* Store approvals for this deliverable */}
                {pendingApprovals.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground" style={{ fontWeight: 500 }}>Submitted for Review</p>
                    <div className="grid grid-cols-2 gap-3">
                      {pendingApprovals.map((approval) => {
                        const isFromChat = approval.notes?.includes('from chat') || approval.version === 'Chat Approval' || approval.version === 'Chat Action';
                        return (
                        <div
                          key={approval.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleApprovalClick(approval)}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleApprovalClick(approval); } }}
                          className="p-3 rounded-lg border border-amber-200 bg-amber-50/50 hover:bg-amber-100/50 transition-colors cursor-pointer text-left w-full"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-1.5">
                              <span style={{ fontWeight: 500 }}>{resolveWorkflowDisplayName(approval.workflow)}</span>
                              {isFromChat && (
                                <Badge variant="outline" className="text-xs px-1.5 py-0 bg-blue-50 text-blue-600 border-blue-200">
                                  <MessageSquare className="w-3 h-3 mr-0.5" />chat
                                </Badge>
                              )}
                            </div>
                            <Badge variant={approval.priority === 'urgent' ? 'destructive' : 'secondary'} className="text-xs uppercase">{approval.priority}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mb-2">{isFromChat && approval.notes ? approval.notes.replace(/Created from chat: |Message ID: \S+/g, '').trim() || `${approval.version} (v${approval.versionNumber})` : `${approval.version} (v${approval.versionNumber})`}</p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <User className="w-3 h-3" />
                              {approval.submittedBy}
                            </div>
                            <div className="flex items-center gap-1">
                              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={(e) => {
                                e.stopPropagation();
                                handleApprovalClick(approval);
                              }}>View Approval</Button>
                            </div>
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                {/* Workflow-status-based review items */}
                {workflows.filter(w => w.status === 'review').length > 0 && (
                  <div className="space-y-2">
                    {pendingApprovals.length > 0 && (
                      <p className="text-xs text-muted-foreground" style={{ fontWeight: 500 }}>Workflows Awaiting Sign-off</p>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      {workflows.filter(w => w.status === 'review').map((wf) => (
                        <div
                          key={wf.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => scrollToWorkflow(wf.id)}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); scrollToWorkflow(wf.id); } }}
                          className="p-3 rounded-lg border border-amber-200 bg-amber-50/50 hover:bg-amber-100/50 transition-colors cursor-pointer text-left"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span style={{ fontWeight: 500 }}>{wf.name}</span>
                            <Badge variant="secondary" className="text-xs">{wf.progress}%</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mb-2">{wf.notes}</p>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1 text-xs text-muted-foreground"><User className="w-3 h-3" />{wf.assignedTo.join(', ')}</div>
                            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={(e) => { e.stopPropagation(); scrollToWorkflow(wf.id); }}>
                              <Eye className="w-3 h-3 mr-1" />
                              View in Pipeline
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {/* Empty state */}
                {workflows.filter(w => w.status === 'review').length === 0 && pendingApprovals.length === 0 && (
                  <div className="text-center py-6">
                    <CheckCircle2 className="w-8 h-8 mx-auto text-green-500 mb-2" />
                    <p className="text-sm text-muted-foreground">No items pending approval</p>
                  </div>
                )}
              </div>
            </CollapsibleSection>
          )}

          {/* 3. Waiting On */}
          {ctx.isOrgAdmin && waitingOnPeople.length > 0 && (
            <CollapsibleSection
              isOpen={isOpen('waiting')}
              onToggle={() => toggle('waiting')}
              icon={<div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center"><Clock className="w-4 h-4 text-blue-600" /></div>}
              title="Waiting On"
              subtitle="Who's holding the ball"
              badge={<Badge variant="outline" className="text-xs">{waitingOnPeople.length} {waitingOnPeople.length === 1 ? 'person' : 'people'}</Badge>}
            >
              <div className="p-4">
                <div className={`grid gap-4 ${waitingOnPeople.length <= 3 ? 'grid-cols-3' : 'grid-cols-3'}`}>
                  {waitingOnPeople.map((person) => (
                    <div key={person.name} className="flex items-center justify-between p-3 rounded-lg border border-border">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs">
                          {person.name.split(' ').map(n => n[0]).join('')}
                        </div>
                        <div>
                          <p className="text-sm" style={{ fontWeight: 500 }}>{person.name}</p>
                          <p className="text-xs text-muted-foreground">{person.role}</p>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-xs">{person.items} {person.type}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </CollapsibleSection>
          )}

          {/* 4. Workflow Pipeline */}
          <CollapsibleSection
            isOpen={isOpen('pipeline')}
            onToggle={() => toggle('pipeline')}
            icon={<div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center"><GitBranch className="w-4 h-4 text-muted-foreground" /></div>}
            title="Workflow Pipeline"
            subtitle="Status of every workflow for this deliverable"
            badge={
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1 text-xs text-muted-foreground"><div className="w-2 h-2 rounded-full bg-green-500" />{metrics.approved}</div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground"><div className="w-2 h-2 rounded-full bg-blue-500" />{metrics.inProgress}</div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground"><div className="w-2 h-2 rounded-full bg-amber-500" />{metrics.inReview}</div>
                {metrics.blocked > 0 && <div className="flex items-center gap-1 text-xs text-red-600"><div className="w-2 h-2 rounded-full bg-red-500" />{metrics.blocked}</div>}
                {metrics.pendingApprovalCount > 0 && (
                  <Badge variant="secondary" className="text-xs px-1.5 py-0 bg-amber-50 text-amber-700 border-amber-200 ml-1">
                    <Shield className="w-3 h-3 mr-0.5" />{metrics.pendingApprovalCount}
                  </Badge>
                )}
              </div>
            }
          >
            {/* Phase 3: Template assignment selector */}
            {ctx.isOrgAdmin && (
              <div className="px-4 py-2 flex items-center gap-2 text-xs border-b border-border bg-muted/20">
                <Workflow className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-muted-foreground">Template:</span>
                <select
                  value={deliverable?.workflowTemplateId || ''}
                  onChange={async (e) => {
                    const templateId = e.target.value;
                    if (templateId && projectId) {
                      await storeActions.assignTemplateToDeliverable(projectId, templateId);
                    }
                  }}
                  className="text-xs bg-transparent border border-border rounded-md px-2 py-1 text-foreground cursor-pointer focus:ring-1 focus:ring-primary"
                >
                  <option value="">Generic (default)</option>
                  {workflowTemplates.map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.states.length} states)</option>
                  ))}
                </select>
                {deliverable?.workflowTemplateId && (() => {
                  const assigned = workflowTemplates.find(t => t.id === deliverable.workflowTemplateId);
                  if (!assigned) return null;
                  return (
                    <span className="text-muted-foreground/60">
                      &middot; {assigned.states.length} states &middot; {assigned.transitions.length} transitions
                    </span>
                  );
                })()}
              </div>
            )}
            {/* Phase 5: Workflow Lock Banners */}
            {deliverableWorkflowLocks.length > 0 && (
              <div className="px-4 py-2 space-y-2">
                {deliverableWorkflowLocks.map(lock => (
                  <WorkflowLockBanner
                    key={lock.id}
                    lock={lock}
                    workflowName={workflows.find(w => (WORKFLOW_NAME_TO_TAB[w.name] || w.name.toLowerCase()) === lock.workflowType)?.name}
                    canUnlock={ctx.isOrgAdmin}
                    onUnlock={async () => {
                      await storeActions.unlockWorkflow(projectId, lock.workflowType);
                      toast.success('Workflow unlocked');
                    }}
                  />
                ))}
              </div>
            )}
            <div className="divide-y divide-border">
              {sortedWorkflows.map((wf) => {
                const isMine = isMyWorkflow(wf.name, userRole);
                const isDimmed = !ctx.isOrgAdmin && !isClient && !isMine;
                const dueDateStr = wf.dueDate ? getDaysUntil(wf.dueDate) : null;
                const isOverdue = dueDateStr?.includes('overdue');
                const validTransitions = getValidTransitions(wf.status, WORKFLOW_NAME_TO_TAB[wf.name], projectId);
                const wfTabId = WORKFLOW_NAME_TO_TAB[wf.name];
                const isWfLocked = reads.isWorkflowLocked(projectId, wfTabId || wf.name.toLowerCase());
                const canTransition = !ctx.isReadOnly && !isClient && (ctx.isOrgAdmin || isMine) && validTransitions.length > 0 && (!isWfLocked || ctx.isOrgAdmin);
                const isMenuOpen = transitionMenuWf === wf.id;
                const crossCounts = workflowCrossCounts.get(wf.id) || { approvals: 0, tasks: 0, chatTasks: 0 };
                return (
                  <div key={wf.id} data-workflow-id={wf.id} className={`p-4 flex items-center gap-4 hover:bg-muted/30 transition-all duration-300 ${isDimmed ? 'opacity-50' : ''} ${highlightedWorkflowId === wf.id ? 'ring-2 ring-primary/50 bg-primary/5 rounded-lg' : ''}`}
                  >
                    <div className={`w-3 h-3 rounded-full flex-shrink-0 ${getStatusDotColor(wf.status, wfTabId, projectId)}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span style={{ fontWeight: 500 }}>{wf.name}</span>
                        {isWfLocked && <Badge variant="outline" className="text-xs px-1.5 py-0 bg-amber-50 text-amber-700 border-amber-200"><Lock className="w-3 h-3 mr-0.5" />Locked</Badge>}
                        {isMine && !ctx.isOrgAdmin && <Badge variant="outline" className="text-xs px-1.5 py-0 bg-primary/5 text-primary border-primary/20">Your workflow</Badge>}
                        {crossCounts.approvals > 0 && (
                          <Badge variant="secondary" className="text-xs px-1.5 py-0 bg-amber-100 text-amber-700 border-amber-200">
                            <Shield className="w-3 h-3 mr-0.5" />{crossCounts.approvals} pending
                          </Badge>
                        )}
                        {crossCounts.tasks > 0 && (
                          <Badge variant="outline" className="text-xs px-1.5 py-0">
                            {crossCounts.tasks} task{crossCounts.tasks !== 1 ? 's' : ''}
                            {crossCounts.chatTasks > 0 && <MessageSquare className="w-3 h-3 ml-0.5 inline" />}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{wf.notes}</p>
                    </div>
                    <div className="flex -space-x-2 flex-shrink-0">
                      {wf.assignedTo.slice(0, 3).map((name, i) => (
                        <div key={i} className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs border-2 border-background" title={name}>
                          {name.split(' ').map(n => n[0]).join('')}
                        </div>
                      ))}
                      {wf.assignedTo.length > 3 && <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-xs text-muted-foreground border-2 border-background">+{wf.assignedTo.length - 3}</div>}
                    </div>
                    <div className="w-32 flex-shrink-0">
                      <div className="flex items-center justify-between text-xs mb-1"><span className="text-muted-foreground">{wf.progress}%</span></div>
                      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all ${getStatusDotColor(wf.status, wfTabId, projectId)}`} style={{ width: `${wf.progress}%` }} />
                      </div>
                    </div>
                    <div className="w-24 flex-shrink-0 text-right">
                      {dueDateStr && <span className={`text-xs ${isOverdue ? 'text-red-600' : 'text-muted-foreground'}`} style={isOverdue ? { fontWeight: 500 } : undefined}>{dueDateStr}</span>}
                    </div>
                    <div className="relative flex-shrink-0">
                      <Badge
                        variant={getStatusBadgeVariant(wf.status, wfTabId)}
                        className={`min-w-[90px] justify-center text-xs ${canTransition ? 'cursor-pointer hover:ring-2 hover:ring-primary/30' : ''}`}
                        onClick={canTransition ? (e: React.MouseEvent) => {
                          e.stopPropagation();
                          setTransitionMenuWf(isMenuOpen ? null : wf.id);
                        } : undefined}
                      >
                        {(() => { const cat = getStateCategory(wf.status, wfTabId, projectId); return cat === 'terminal' ? <CheckCircle2 className="w-3 h-3 mr-1" /> : cat === 'blocked' ? <AlertCircle className="w-3 h-3 mr-1" /> : cat === 'review' ? <Eye className="w-3 h-3 mr-1" /> : null; })()}
                        {getStatusLabel(wf.status, wfTabId)}
                        {canTransition && <ChevronDown className="w-3 h-3 ml-1" />}
                      </Badge>
                      {isMenuOpen && (
                        <>
                          <div className="fixed inset-0 z-40" onClick={() => setTransitionMenuWf(null)} />
                          <div className="absolute right-0 top-full mt-1 z-50 bg-background border border-border rounded-lg shadow-lg p-1 min-w-[160px]">
                            <p className="text-xs text-muted-foreground px-2 py-1">Move to:</p>
                            {validTransitions.map(nextStatus => (
                              <button
                                key={nextStatus}
                                className="w-full text-left px-3 py-1.5 text-sm rounded hover:bg-muted flex items-center gap-2"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStatusTransition(wf.id, nextStatus);
                                }}
                              >
                                <div className={`w-2 h-2 rounded-full ${getStatusDotColor(nextStatus, wfTabId, projectId)}`} />
                                {getStatusLabel(nextStatus, wfTabId)}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CollapsibleSection>

          {/* 4b. Shot Progress (Phase 1.5) */}
          {shotProgress && (
            <CollapsibleSection
              isOpen={isOpen('shot-progress')}
              onToggle={() => toggle('shot-progress')}
              icon={<div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center"><Film className="w-4 h-4 text-violet-600" /></div>}
              title="Shot Progress"
              subtitle="Production shot completion across all episodes"
              badge={
                <div className="flex items-center gap-1.5">
                  <Badge variant="secondary" className="text-xs">{shotProgress.completionPercent}% complete</Badge>
                  <Badge variant="outline" className="text-xs">{shotProgress.approved + shotProgress.final}/{shotProgress.total}</Badge>
                </div>
              }
            >
              <div className="p-4 space-y-4">
                {/* Overall progress bar */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-muted-foreground">Overall</span>
                    <span className="text-muted-foreground">{shotProgress.approved + shotProgress.final} of {shotProgress.total} shots done</span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-green-500 rounded-full transition-all" style={{ width: `${shotProgress.completionPercent}%` }} />
                  </div>
                </div>
                {/* Status breakdown */}
                <div className="grid grid-cols-5 gap-3">
                  {[
                    { label: 'Not Started', count: shotProgress.notStarted, color: 'text-zinc-400' },
                    { label: 'In Progress', count: shotProgress.inProgress, color: 'text-blue-500' },
                    { label: 'In Review', count: shotProgress.inReview, color: 'text-amber-500' },
                    { label: 'Approved', count: shotProgress.approved, color: 'text-green-500' },
                    { label: 'Final', count: shotProgress.final, color: 'text-emerald-600' },
                  ].map(item => (
                    <div key={item.label} className="text-center">
                      <div className={`text-lg ${item.color}`} style={{ fontWeight: 600 }}>{item.count}</div>
                      <div className="text-[10px] text-muted-foreground">{item.label}</div>
                    </div>
                  ))}
                </div>
                {/* Navigate to Shots tab */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs text-muted-foreground hover:text-foreground"
                  onClick={() => navigationService.navigateToShots()}
                >
                  <Film className="w-3.5 h-3.5 mr-1.5" />
                  View All Shots
                  <ArrowRight className="w-3.5 h-3.5 ml-auto" />
                </Button>
              </div>
            </CollapsibleSection>
          )}

          {/* 5. All Actions */}
          {!ctx.isReadOnly && myActions.length > 0 && (
            <CollapsibleSection
              isOpen={isOpen('actions')}
              onToggle={() => toggle('actions')}
              icon={<div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center"><UserCheck className="w-4 h-4 text-primary" /></div>}
              title={ctx.isOrgAdmin ? 'All Actions' : isClient ? 'Your Reviews' : 'Your Actions'}
              subtitle={ctx.isOrgAdmin ? 'Pending actions across all workflows' : isClient ? 'Items submitted for your approval' : 'Tasks in your assigned workflows'}
              badge={
                <div className="flex items-center gap-1.5">
                  <Badge variant="secondary" className="text-xs">{myActions.filter(a => a.priority === 'urgent').length} urgent</Badge>
                  <Badge variant="outline" className="text-xs">{myActions.length} total</Badge>
                </div>
              }
            >
              <div className="divide-y divide-border">
                {myActions.map((action) => {
                  const Icon = getActionIcon(action.actionType);
                  const isAssignedToMe = action.assignedTo === userName;
                  return (
                    <div key={action.id} className={`p-4 flex items-start gap-4 hover:bg-muted/30 transition-colors ${action.priority === 'urgent' ? 'bg-red-50/30' : ''}`}>
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center border flex-shrink-0 ${getPriorityColor(action.priority)}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Badge variant="outline" className="text-xs">{action.workflow}</Badge>
                          <Badge variant={action.priority === 'urgent' ? 'destructive' : 'secondary'} className="text-xs uppercase">{action.priority}</Badge>
                          <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" />{action.dueIn}</span>
                        </div>
                        <p className="text-sm" style={{ fontWeight: 500 }}>{action.action}</p>
                        {action.context && <p className="text-xs text-muted-foreground mt-1">{action.context}</p>}
                        {action.blockedBy && <p className="text-xs text-amber-600 mt-1 flex items-center gap-1"><AlertTriangle className="w-3 h-3" />{action.blockedBy}</p>}
                      </div>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        {!isAssignedToMe && (
                          <div className="text-right">
                            <p className="text-xs text-muted-foreground">Assigned to</p>
                            <p className="text-sm" style={{ fontWeight: 500 }}>{action.assignedTo}</p>
                          </div>
                        )}
                        {isAssignedToMe && <Badge className="bg-primary/10 text-primary border-primary/20">You</Badge>}
                        {!action.blockedBy && (() => {
                          // Determine target and label based on action source
                          const isScheduleAction = action.id.startsWith('sched-') || action.id.startsWith('st-');
                          const isApprovalAction = action.id.startsWith('sa-');
                          const isCommentAction = action.id.startsWith('sc-');
                          const isBlockedAction = action.id.startsWith('sb-');
                          const isSignoffAction = action.id.startsWith('sr-');

                          // Resolve tab ID for workspace actions
                          const tabId = resolveTabId(action.workflow);

                          // Primary button: open detail in-place (no navigation away)
                          let primaryLabel = 'View';
                          let primaryAction = () => {
                            toast.info(action.action, {
                              description: action.context || `${action.workflow} · ${action.dueIn}`,
                              duration: 4000,
                            });
                          };

                          if (isScheduleAction) {
                            primaryLabel = 'View Task';
                            primaryAction = () => handleTaskClick(action.id);
                          } else if (isApprovalAction) {
                            primaryLabel = 'View Approval';
                            primaryAction = () => {
                              const approvalId = action.id.replace('sa-', '');
                              const approval = deliverableApprovals.find(a => a.id === approvalId);
                              if (approval) handleApprovalClick(approval);
                              else toast(`Approval: ${action.workflow}`);
                            };
                          } else if (isCommentAction) {
                            primaryLabel = 'View Comment';
                            primaryAction = () => {
                              // Navigate to workspace, highlight the comment, and jump timeline
                              const commentId = action.id.replace('sc-', '');
                              const comment = storeComments.find(c => c.id === commentId);
                              if (comment) {
                                navigationService.navigateToReference({
                                  id: comment.id,
                                  type: 'comment',
                                  title: `${comment.author}: "${comment.message.substring(0, 50)}${comment.message.length > 50 ? '...' : ''}"`,
                                  workflow: comment.workflowType || undefined,
                                  timecode: comment.timecode,
                                } satisfies ReferenceItem);
                              } else {
                                toast(`Comment in ${action.workflow}`);
                              }
                            };
                          } else if (isBlockedAction) {
                            primaryLabel = 'View Blocker';
                            primaryAction = () => {
                              // Extract blocker ID and scroll to the blockers section
                              const blockerId = action.id.replace('sb-', '');
                              const matchingBlocker = dynamicBlockers.find(b => b.id === `db-${blockerId}`);
                              if (matchingBlocker) {
                                scrollToBlocker(matchingBlocker.id);
                              } else {
                                // Try direct match
                                scrollToBlocker(`db-${blockerId}`);
                              }
                            };
                          } else if (isSignoffAction) {
                            primaryLabel = 'View Sign-off';
                            primaryAction = () => {
                              // Scroll to the workflow in the pipeline and highlight it
                              const wfId = action.id.replace('sr-', '');
                              scrollToWorkflow(wfId);
                            };
                          }

                          return (
                            <div className="flex items-center gap-1.5">
                              <Button size="sm" variant={action.priority === 'urgent' ? 'default' : 'outline'} onClick={primaryAction}>
                                {primaryLabel}
                              </Button>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CollapsibleSection>
          )}

          {/* 6. Schedule Overview */}
          <CollapsibleSection
            isOpen={isOpen('schedule')}
            onToggle={() => toggle('schedule')}
            icon={<div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center"><CalendarClock className="w-4 h-4 text-indigo-600" /></div>}
            title="Schedule Overview"
            subtitle="Tasks, milestones, and deadlines from the schedule"
            badge={
              <div className="flex items-center gap-1.5">
                {scheduleOverview.overdue > 0 && (
                  <Badge variant="destructive" className="text-xs">{scheduleOverview.overdue} overdue</Badge>
                )}
                <Badge variant="secondary" className="text-xs">
                  {scheduleOverview.completedTasks}/{scheduleOverview.totalTasks} tasks
                </Badge>
                <Badge variant="outline" className="text-xs">
                  {scheduleOverview.milestonesDone}/{scheduleOverview.milestonesTotal} milestones
                </Badge>
                <div className={`w-2 h-2 rounded-full ${
                  scheduleOverview.scheduleHealth === 'on-track' ? 'bg-green-500' :
                  scheduleOverview.scheduleHealth === 'at-risk' ? 'bg-red-500' : 'bg-amber-500'
                }`} />
              </div>
            }
          >
            <div className="p-4 space-y-4">
              {/* Schedule health + quick stats */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-muted/40 text-center">
                  <div className="text-2xl" style={{ fontWeight: 700 }}>{scheduleOverview.totalTasks}</div>
                  <p className="text-xs text-muted-foreground">Total Tasks</p>
                </div>
                <div className="p-3 rounded-lg bg-blue-50 text-center">
                  <div className="text-2xl text-blue-600" style={{ fontWeight: 700 }}>{scheduleOverview.inProgressTasks}</div>
                  <p className="text-xs text-muted-foreground">In Progress</p>
                </div>
                <div className="p-3 rounded-lg bg-green-50 text-center">
                  <div className="text-2xl text-green-600" style={{ fontWeight: 700 }}>{scheduleOverview.completedTasks}</div>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
                <div className={`p-3 rounded-lg text-center ${scheduleOverview.blockedTasks > 0 ? 'bg-red-50' : 'bg-muted/40'}`}>
                  <div className={`text-2xl ${scheduleOverview.blockedTasks > 0 ? 'text-red-600' : ''}`} style={{ fontWeight: 700 }}>{scheduleOverview.blockedTasks}</div>
                  <p className="text-xs text-muted-foreground">Blocked</p>
                </div>
              </div>

              {/* Upcoming items */}
              {scheduleOverview.upcoming.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground" style={{ fontWeight: 500 }}>Upcoming (next 14 days)</p>
                  <div className="divide-y divide-border rounded-lg border border-border overflow-hidden">
                    {scheduleOverview.upcoming.map(task => {
                      const daysLeft = Math.ceil((new Date(task.endDate).getTime() - Date.now()) / 86400000);
                      const isUrgent = daysLeft <= 2;
                      return (
                        <div
                          key={task.id}
                          className={`p-3 flex items-center gap-3 hover:bg-muted/30 transition-colors cursor-pointer ${isUrgent ? 'bg-amber-50/50' : ''}`}
                          onClick={() => {
                            const converted = storeTaskToTypesTask(task);
                            setSelectedTask(converted);
                            setShowTaskDialog(true);
                          }}
                        >
                          {task.isMilestone ? (
                            <Flag className={`w-4 h-4 flex-shrink-0`} style={{ color: task.workflowColor || '#6b7280' }} />
                          ) : (
                            <div className="w-1.5 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: task.workflowColor || '#6b7280' }} />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm" style={{ fontWeight: 500 }}>{task.title}</span>
                              {task.isMilestone && <Badge variant="outline" className="text-xs">Milestone</Badge>}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                              {task.workflowType && <span className="capitalize">{task.workflowType.replace('-', ' ')}</span>}
                              {task.assignedTo && task.assignedTo.length > 0 && (
                                <span className="flex items-center gap-1"><User className="w-3 h-3" />{task.assignedTo[0]}</span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {!task.isMilestone && (
                              <div className="w-16">
                                <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${task.progress}%` }} />
                                </div>
                                <p className="text-xs text-muted-foreground text-center mt-0.5">{task.progress}%</p>
                              </div>
                            )}
                            <Badge
                              variant={isUrgent ? 'destructive' : 'secondary'}
                              className="text-xs whitespace-nowrap"
                            >
                              {daysLeft === 0 ? 'Due today' : daysLeft === 1 ? 'Tomorrow' : `${daysLeft}d left`}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : scheduleOverview.totalTasks === 0 ? (
                <div className="text-center py-6">
                  <CalendarClock className="w-8 h-8 mx-auto text-muted-foreground/40 mb-2" />
                  <p className="text-sm text-muted-foreground">No schedule tasks yet</p>
                  <p className="text-xs text-muted-foreground mt-1">Tasks will appear here when created in the Schedule tab or via workflow transitions</p>
                  
                </div>
              ) : (
                <div className="text-center py-4">
                  <CheckCircle2 className="w-6 h-6 mx-auto text-green-500 mb-1" />
                  <p className="text-sm text-muted-foreground">All tasks on track — nothing due in the next 14 days</p>
                </div>
              )}

              
            </div>
          </CollapsibleSection>

          {/* 7. Recent Activity */}
          <CollapsibleSection
            isOpen={isOpen('activity')}
            onToggle={() => toggle('activity')}
            icon={<div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center"><Activity className="w-4 h-4 text-muted-foreground" /></div>}
            title="Recent Activity"
            subtitle={ctx.isOrgAdmin ? 'All activity on this deliverable' : 'Activity in your workflows'}
            badge={<Badge variant="outline" className="text-xs">{filteredActivity.length} events</Badge>}
          >
            <div className="divide-y divide-border">
              {filteredActivity.length === 0 ? (
                <div className="text-center py-8">
                  <Activity className="w-8 h-8 mx-auto text-muted-foreground/40 mb-2" />
                  <p className="text-sm text-muted-foreground">No activity yet for this deliverable</p>
                  <p className="text-xs text-muted-foreground mt-1">Activity will appear here as your team works</p>
                </div>
              ) : filteredActivity.slice(0, 8).map((item) => {
                const Icon = getActivityIcon(item.type);
                return (
                  <div
                    key={item.id}
                    className="p-3 px-4 flex items-start gap-3 hover:bg-muted/30 transition-colors"
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${getActivityIconColor(item.type)}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm">
                        <span style={{ fontWeight: 500 }}>{item.user}</span>
                        <span className="text-muted-foreground"> {item.action} </span>
                        <span style={{ fontWeight: 500 }}>{item.target}</span>
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-xs px-1.5 py-0">{item.workflow}</Badge>
                        <span className="text-xs text-muted-foreground">{item.time}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CollapsibleSection>

        </div>
      </div>

      {/* Phase 5: Picture Lock Dialog */}
      {pictureLockDialog && (
        <PictureLockDialog
          mode={pictureLockDialog.mode}
          deliverableName={projectName}
          lockedBy={deliverableWorkflowLocks.find(l => l.reason === 'picture-lock')?.lockedBy}
          onConfirm={handlePictureLockConfirm}
          onCancel={() => setPictureLockDialog(null)}
        />
      )}

      {/* Approval Details Dialog */}
      <ApprovalDetailsDialog
        approval={selectedApproval}
        open={showApprovalDialog}
        onOpenChange={setShowApprovalDialog}
        onApprove={handleApprovalApprove}
        onReject={handleApprovalReject}
        onRequestChanges={handleApprovalRequestChanges}
      />

      {/* Task Details Dialog (in-place viewing from dashboard) */}
      {selectedTask && (
        <TaskDetailsDialog
          task={selectedTask}
          open={showTaskDialog}
          onOpenChange={setShowTaskDialog}
        />
      )}
    </div>
  );
}