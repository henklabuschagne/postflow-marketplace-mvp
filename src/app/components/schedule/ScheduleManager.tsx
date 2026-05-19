import React, { useState, useEffect, useMemo } from 'react';
import { Calendar, List, GanttChart, Plus, Filter, Bell, Clock, Users, ChevronRight, CheckCircle2, AlertCircle, Eye, EyeOff, Flag, Settings, AlertTriangle, TrendingDown, TrendingUp, CalendarOff, Send, ListChecks, Download } from 'lucide-react';
import { ScheduleTask, ScheduleMilestone, UserAvailability, ScheduleChangeRequest, ActionItem, ReviewSession, ScheduleSummary } from '../../types/schedule.types';
import { Approval } from '../../types/approval.types';
import { useAppStore } from '../../hooks/useAppStore';
import { useAuth } from '../../contexts/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import { useToast } from '../../contexts/ToastContext';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { GanttChartView } from './GanttChartView';
import { CalendarView } from './CalendarView';
import { ListView } from './ListView';
import { ScheduleIntegrationPanel } from './ScheduleIntegrationPanel';
import { CreateTaskDialog } from './CreateTaskDialog';
import { CreateMilestoneDialog } from './CreateMilestoneDialog';
import { TaskDetailsDialog } from './TaskDetailsDialog';
import { ActionItemDetailsDialog } from './ActionItemDetailsDialog';
import { ReviewSessionDetailsDialog } from './ReviewSessionDetailsDialog';
import { ApprovalDetailsDialog } from '../approvals/ApprovalDetailsDialog';
import { ScheduleNotificationSettings } from './ScheduleNotificationSettings';
import { UserAvailabilityDialog } from './UserAvailabilityDialog';
import { ScheduleChangeRequestDialog } from './ScheduleChangeRequestDialog';
import { ScheduleTemplate, ScheduleStats } from '../layouts/content-templates/ScheduleTemplate';
import type { ScheduleTask as StoreScheduleTask } from '../../lib/appStore';
import { appStore } from '../../lib/appStore';
import { getWorkflowDisplayName } from '../../lib/permissions';
import { WorkflowAdvanceDialog } from './WorkflowAdvanceDialog';
import {
  getWorkflowAdvanceSuggestion,
  advanceWorkflowFromSchedule,
  type WorkflowAdvanceSuggestion,
} from '../../lib/workflowBridge';
import { useAI } from '../../contexts/AIContext';
import { AISchedulePrediction } from '../ai/AISchedulePrediction';
import { toTypesTaskStatus, toStoreTaskStatus, type RichScheduleTask } from '../../lib/schedule/converters';
import type { WorkflowType } from '../../types/workflow.types';
import type { TaskPriority as TypesTaskPriority } from '../../types/schedule.types';

// ─── Adapter: store ScheduleTask → types/schedule.types ScheduleTask ──

function storeTaskToRichTask(t: StoreScheduleTask, currentUserId?: string): RichScheduleTask {
  const start = new Date(t.startDate);
  const end = new Date(t.endDate);
  const duration = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));

  return {
    id: t.id,
    projectId: t.projectId,
    name: t.title,
    description: t.description,
    status: toTypesTaskStatus(t.status),
    priority: t.priority as TypesTaskPriority,
    workflowType: t.workflowType as WorkflowType | undefined,
    workflowColor: t.workflowColor,
    startDate: t.startDate,
    endDate: t.endDate,
    duration,
    progress: t.progress,
    assignedTo: t.assignedTo,
    dependencies: (t.dependencies || []).map(d => typeof d === 'string' ? { taskId: d, type: 'finish_to_start' as const } : d),
    blockedBy: t.blockedBy || [],
    requiresApproval: false,
    createdBy: t.createdBy || currentUserId || 'unknown',
    createdAt: t.createdAt || t.startDate + 'T00:00:00Z',
    updatedAt: t.updatedAt || new Date().toISOString(),
    completedAt: t.completedAt,
    notes: t.notes,
    attachments: [],
    entityType: t.entityType,
    // Source tracking (carried through adapter)
    _sourceType: t.sourceType || 'manual',
    _sourceMetadata: t.sourceMetadata,
    _deliverableId: t.deliverableId,
  } as RichScheduleTask;
}

function storeTaskToMilestone(t: StoreScheduleTask, currentUserId?: string): ScheduleMilestone {
  return {
    id: t.id,
    projectId: t.projectId,
    name: t.title,
    description: t.description,
    date: t.startDate,
    completed: t.status === 'completed',
    completedAt: t.status === 'completed' ? new Date().toISOString() : undefined,
    taskIds: [],
    workflowType: t.workflowType as WorkflowType | undefined,
    createdBy: currentUserId || 'unknown',
    createdAt: t.startDate + 'T00:00:00Z',
    updatedAt: new Date().toISOString(),
  };
}

// ─── Adapter: rich ScheduleTask → store ScheduleTask (for saves) ──

function richTaskToStoreTask(t: RichScheduleTask, parentProjectId: string, deliverableId?: string): StoreScheduleTask {
  const ext = t as RichScheduleTask;
  return {
    id: t.id,
    projectId: parentProjectId,
    deliverableId: ext._deliverableId || deliverableId,
    title: t.name,
    description: t.description,
    startDate: t.startDate,
    endDate: t.endDate,
    status: toStoreTaskStatus(t.status),
    priority: t.priority as StoreScheduleTask['priority'],
    assignedTo: t.assignedTo,
    progress: t.progress,
    workflowType: t.workflowType,
    workflowColor: t.workflowColor,
    isMilestone: false,
    notes: t.notes,
    // Source tracking (carried through adapter)
    sourceType: ext._sourceType as StoreScheduleTask['sourceType'],
    sourceMetadata: ext._sourceMetadata,
  };
}

function milestoneToStoreTask(m: ScheduleMilestone, parentProjectId: string, deliverableId?: string): StoreScheduleTask {
  return {
    id: m.id,
    projectId: parentProjectId,
    deliverableId,
    title: m.name,
    description: m.description,
    startDate: m.date,
    endDate: m.date,
    status: m.completed ? 'completed' : 'not-started',
    priority: 'high',
    progress: m.completed ? 100 : 0,
    isMilestone: true,
    workflowType: m.workflowType,
  };
}

interface ScheduleManagerProps {
  projectId: string;
  projectName: string;
  isDeliverableView?: boolean; // Flag to indicate if viewing deliverable schedule
  onBackToProject?: () => void;
}

export function ScheduleManager({ projectId, projectName, isDeliverableView = false, onBackToProject }: ScheduleManagerProps) {
  const { user } = useAuth();
  const { permissions } = usePermissions();
  const { showToast } = useToast();
  const { scheduleTasks: storeTasks, deliverables, reads, actions, userAvailability, changeRequests, actionItems: storeActionItems, reviewSessions: storeReviewSessions, scheduleApprovals } = useAppStore('schedule', 'userAvailability', 'changeRequests', 'deliverables');
  const { isFeatureEnabled } = useAI();
  const aiSchedulePredictionEnabled = isFeatureEnabled('schedule_prediction');
  
  const [view, setView] = useState<'gantt' | 'calendar' | 'list'>('gantt');

  // In deliverable view, projectId is actually the deliverable ID.
  // Resolve the real parent project ID for correct store writes.
  const parentProjectId = useMemo(() => {
    if (!isDeliverableView) return projectId;
    const del = deliverables.find(d => d.id === projectId);
    return del?.projectId || projectId;
  }, [isDeliverableView, projectId, deliverables]);

  // Derive tasks and milestones from the store, converting to rich types
  const relevantStoreTasks = useMemo(() => {
    if (isDeliverableView) {
      // Include tasks scoped to this deliverable + project-level milestones
      const deliverableTasks = reads.getScheduleByDeliverable(projectId);
      const projectMilestones = reads.getScheduleByProject(parentProjectId)
        .filter(t => t.isMilestone && !t.deliverableId);
      // Deduplicate by id (in case any overlap)
      const seen = new Set(deliverableTasks.map(t => t.id));
      return [...deliverableTasks, ...projectMilestones.filter(t => !seen.has(t.id))];
    }
    return reads.getScheduleByProject(projectId);
  }, [storeTasks, projectId, parentProjectId, isDeliverableView]);

  const tasks = useMemo(() =>
    relevantStoreTasks.filter(t => !t.isMilestone).map(t => storeTaskToRichTask(t, user?.id)),
    [relevantStoreTasks, user?.id]
  );

  const milestones = useMemo(() =>
    relevantStoreTasks.filter(t => t.isMilestone).map(t => storeTaskToMilestone(t, user?.id)),
    [relevantStoreTasks, user?.id]
  );

  const [selectedTask, setSelectedTask] = useState<ScheduleTask | null>(null);
  const [selectedMilestone, setSelectedMilestone] = useState<ScheduleMilestone | null>(null);
  const [selectedActionItem, setSelectedActionItem] = useState<ActionItem | null>(null);
  const [selectedReviewSession, setSelectedReviewSession] = useState<ReviewSession | null>(null);
  const [selectedApproval, setSelectedApproval] = useState<Approval | null>(null);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [showMilestoneDialog, setShowMilestoneDialog] = useState(false);
  const [showActionItemDialog, setShowActionItemDialog] = useState(false);
  const [showReviewSessionDialog, setShowReviewSessionDialog] = useState(false);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showNotificationSettings, setShowNotificationSettings] = useState(false);
  const [showAvailabilityDialog, setShowAvailabilityDialog] = useState(false);
  const [showChangeRequestDialog, setShowChangeRequestDialog] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [showAvailabilityOnSchedule, setShowAvailabilityOnSchedule] = useState(true);
  const [showIntegrationPanel, setShowIntegrationPanel] = useState(false);
  
  // ── Global filter state (shared across Gantt / Calendar / List) ────
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterWorkflow, setFilterWorkflow] = useState<string>('all');
  const [filterSearch, setFilterSearch] = useState('');
  const [filterEntityType, setFilterEntityType] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<string>('all');

  // Derive the unique workflow types present in tasks for filter options
  const availableWorkflows = useMemo(() => {
    const wfs = new Set(tasks.map(t => t.workflowType?.toLowerCase()).filter(Boolean) as string[]);
    return Array.from(wfs).sort();
  }, [tasks]);

  // Apply global filters to tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      if (filterStatus !== 'all' && t.status !== filterStatus) return false;
      if (filterPriority !== 'all' && t.priority !== filterPriority) return false;
      if (filterWorkflow !== 'all' && (t.workflowType?.toLowerCase() || 'other') !== filterWorkflow) return false;
      if (filterEntityType !== 'all') {
        const taskEntityType = t.entityType || 'deliverable';
        if (taskEntityType !== filterEntityType) return false;
      }
      if (filterSource !== 'all') {
        const taskSource = t._sourceType || 'manual';
        if (taskSource !== filterSource) return false;
      }
      if (filterSearch) {
        const q = filterSearch.toLowerCase();
        if (!t.name.toLowerCase().includes(q) && !(t.description || '').toLowerCase().includes(q) && !t.assignedTo.some(a => a.toLowerCase().includes(q))) return false;
      }
      return true;
    });
  }, [tasks, filterStatus, filterPriority, filterWorkflow, filterEntityType, filterSource, filterSearch]);

  const filteredMilestones = useMemo(() => {
    if (filterWorkflow === 'all' && !filterSearch) return milestones;
    return milestones.filter(m => {
      if (filterWorkflow !== 'all' && (m.workflowType?.toLowerCase() || 'other') !== filterWorkflow) return false;
      if (filterSearch && !m.name.toLowerCase().includes(filterSearch.toLowerCase())) return false;
      return true;
    });
  }, [milestones, filterWorkflow, filterSearch]);

  const hasActiveFilters = filterStatus !== 'all' || filterPriority !== 'all' || filterWorkflow !== 'all' || filterSearch !== '' || filterEntityType !== 'all' || filterSource !== 'all';

  // ── Workflow advance dialog state ──────────────────────────────────
  const [workflowAdvanceSuggestion, setWorkflowAdvanceSuggestion] = useState<WorkflowAdvanceSuggestion | null>(null);
  const [advanceTaskTitle, setAdvanceTaskTitle] = useState('');
  const [showWorkflowAdvanceDialog, setShowWorkflowAdvanceDialog] = useState(false);

  // Mock data for integrations - in production, this would come from API
  const actionItems = storeActionItems;
  const reviewSessions = storeReviewSessions;
  const approvals = scheduleApprovals;

  // Calculate schedule summary
  const summary: ScheduleSummary = {
    projectId,
    totalTasks: tasks.length,
    completedTasks: tasks.filter(t => t.status === 'completed').length,
    inProgressTasks: tasks.filter(t => t.status === 'in_progress').length,
    blockedTasks: tasks.filter(t => t.status === 'blocked').length,
    overdueTasks: tasks.filter(t => {
      const endDate = new Date(t.endDate);
      return endDate < new Date() && t.status !== 'completed';
    }).length,
    upcomingDeadlines: tasks
      .filter(t => {
        const endDate = new Date(t.endDate);
        const daysUntilDue = Math.ceil((endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        return daysUntilDue <= 7 && daysUntilDue >= 0 && t.status !== 'completed';
      })
      .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime())
      .slice(0, 5),
    criticalPath: (() => {
      // Calculate critical path using longest-path algorithm through task dependencies
      if (tasks.length === 0) return [];
      
      // Build adjacency list from task dependencies
      const taskMap = new Map(tasks.map(t => [t.id, t]));
      const adjList = new Map<string, string[]>();
      const inDegree = new Map<string, number>();
      
      tasks.forEach(t => {
        adjList.set(t.id, []);
        inDegree.set(t.id, 0);
      });
      
      tasks.forEach(t => {
        if (t.dependencies) {
          t.dependencies.forEach(dep => {
            const depTaskId = typeof dep === 'string' ? dep : dep.taskId;
            if (taskMap.has(depTaskId)) {
              adjList.get(depTaskId)?.push(t.id);
              inDegree.set(t.id, (inDegree.get(t.id) ?? 0) + 1);
            }
          });
        }
      });
      
      // Topological sort + longest path
      const dist = new Map<string, number>();
      const prev = new Map<string, string | null>();
      tasks.forEach(t => { dist.set(t.id, 0); prev.set(t.id, null); });
      
      const queue: string[] = [];
      inDegree.forEach((deg, id) => { if (deg === 0) queue.push(id); });
      
      const topoOrder: string[] = [];
      while (queue.length > 0) {
        const curr = queue.shift()!;
        topoOrder.push(curr);
        const currTask = taskMap.get(curr);
        const currDuration = currTask
          ? Math.ceil((new Date(currTask.endDate).getTime() - new Date(currTask.startDate).getTime()) / (1000 * 60 * 60 * 24))
          : 0;
        
        for (const next of adjList.get(curr) ?? []) {
          const newDist = (dist.get(curr) ?? 0) + currDuration;
          if (newDist > (dist.get(next) ?? 0)) {
            dist.set(next, newDist);
            prev.set(next, curr);
          }
          inDegree.set(next, (inDegree.get(next) ?? 1) - 1);
          if (inDegree.get(next) === 0) queue.push(next);
        }
      }
      
      // Find the task with the longest distance (end of critical path)
      let maxDist = 0;
      let endTaskId: string | null = null;
      dist.forEach((d, id) => {
        const t = taskMap.get(id);
        const duration = t ? Math.ceil((new Date(t.endDate).getTime() - new Date(t.startDate).getTime()) / (1000 * 60 * 60 * 24)) : 0;
        if (d + duration >= maxDist) { maxDist = d + duration; endTaskId = id; }
      });
      
      // Trace back through prev pointers to build the critical path
      const path: ScheduleTask[] = [];
      let current = endTaskId;
      while (current) {
        const t = taskMap.get(current);
        if (t) path.unshift(t);
        current = prev.get(current) ?? null;
      }
      
      return path.length > 1 ? path : [];
    })(),
    estimatedCompletionDate: tasks.length > 0 
      ? new Date(Math.max(...tasks.map(t => new Date(t.endDate).getTime()))).toISOString()
      : new Date().toISOString(),
    milestones,
    health: tasks.filter(t => t.status === 'blocked').length > 0 ? 'at-risk' : 
           tasks.filter(t => new Date(t.endDate) < new Date() && t.status !== 'completed').length > 0 ? 'delayed' : 
           'on-track',
  };

  // Deep-link: check for a focus-task from notification navigation
  useEffect(() => {
    try {
      const raw = localStorage.getItem('postflow-schedule-focus-task');
      if (!raw) return;
      const { deliverableId, taskId, timestamp } = JSON.parse(raw);
      // Only consume if it's for this deliverable and was set recently (within 30s)
      if (deliverableId === projectId && Date.now() - timestamp < 30000) {
        localStorage.removeItem('postflow-schedule-focus-task');
        const targetTask = tasks.find(t => t.id === taskId);
        if (targetTask) {
          // Small delay to let the view render first
          setTimeout(() => {
            setSelectedTask(targetTask);
            setShowTaskDialog(true);
          }, 300);
        }
      }
    } catch { /* ignore */ }
  }, [projectId, tasks]);

  const handleTaskClick = (task: ScheduleTask) => {
    setSelectedTask(task);
    setShowTaskDialog(true);
  };

  const handleMilestoneClick = (milestone: ScheduleMilestone) => {
    setSelectedMilestone(milestone);
    setShowMilestoneDialog(true);
  };

  const handleActionItemClick = (actionItem: ActionItem) => {
    setSelectedActionItem(actionItem);
    setShowActionItemDialog(true);
  };

  const handleReviewSessionClick = (session: ReviewSession) => {
    setSelectedReviewSession(session);
    setShowReviewSessionDialog(true);
  };

  const handleApprovalClick = (approval: Approval) => {
    setSelectedApproval(approval);
    setShowApprovalDialog(true);
  };

  const handleCreateTask = () => {
    setSelectedTask(null);
    setShowTaskDialog(true);
  };

  const handleCreateMilestone = () => {
    setSelectedMilestone(null);
    setShowMilestoneDialog(true);
  };

  const handleRequestChange = () => {
    setShowChangeRequestDialog(true);
  };

  const handleAvailability = () => {
    setShowAvailabilityDialog(true);
  };

  // Convert summary to ScheduleStats format
  const stats: ScheduleStats = {
    totalTasks: summary.totalTasks,
    completedTasks: summary.completedTasks,
    inProgressTasks: summary.inProgressTasks,
    notStartedTasks: tasks.filter(t => t.status === 'not_started').length,
    overdueTasks: summary.overdueTasks,
    health: summary.health,
  };

  // ── Shared filter bar (shown in all view tabs when filters are open) ──
  const getWorkflowDisplayNameSafe = (wf: string) => {
    try { return getWorkflowDisplayName(wf as WorkflowType) || wf; }
    catch { return wf.charAt(0).toUpperCase() + wf.slice(1); }
  };

  // Workflow color map for consistent visual language with Gantt bars
  const FILTER_WORKFLOW_COLORS: Record<string, string> = {
    editing: '#3B82F6',
    color: '#8B5CF6',
    vfx: '#EC4899',
    'sound-design': '#F97316',
    adr: '#EF4444',
    music: '#7C3AED',
    foley: '#10B981',
    subtitles: '#06B6D4',
    qc: '#22C55E',
    delivery: '#6366F1',
  };

  // Get the workflow color for a given type, falling back to the task's own workflowColor
  const getWorkflowColor = (wf: string): string => {
    if (FILTER_WORKFLOW_COLORS[wf]) return FILTER_WORKFLOW_COLORS[wf];
    const task = tasks.find(t => t.workflowType?.toLowerCase() === wf);
    return task?.workflowColor || '#64748b';
  };

  const [workflowDropdownOpen, setWorkflowDropdownOpen] = useState(false);
  const workflowDropdownRef = React.useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!workflowDropdownOpen) return;
    const handler = (e: MouseEvent) => {
      if (workflowDropdownRef.current && !workflowDropdownRef.current.contains(e.target as Node)) {
        setWorkflowDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [workflowDropdownOpen]);

  const filterBar = (
    <div className="border-b border-border bg-card/50 px-4 py-3">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <input
            type="text"
            placeholder="Search tasks..."
            value={filterSearch}
            onChange={e => setFilterSearch(e.target.value)}
            className="w-full px-3 py-1.5 border border-border rounded-md bg-background text-sm placeholder:text-muted-foreground"
          />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-1.5 border border-border rounded-md bg-background text-sm">
          <option value="all">All Status</option>
          <option value="not_started">Not Started</option>
          <option value="in_progress">In Progress</option>
          <option value="blocked">Blocked</option>
          <option value="completed">Completed</option>
        </select>
        <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)} className="px-3 py-1.5 border border-border rounded-md bg-background text-sm">
          <option value="all">All Priority</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        {/* Entity type filter (deliverable vs shot tasks) */}
        <select value={filterEntityType} onChange={e => setFilterEntityType(e.target.value)} className="px-3 py-1.5 border border-border rounded-md bg-background text-sm">
          <option value="all">All Types</option>
          <option value="deliverable">Deliverable Tasks</option>
          <option value="shot">Shot Tasks</option>
        </select>

        {/* Source filter (manual, chat, approval, review, ai, qc, workflow) */}
        <select value={filterSource} onChange={e => setFilterSource(e.target.value)} className="px-3 py-1.5 border border-border rounded-md bg-background text-sm">
          <option value="all">All Sources</option>
          <option value="manual">Manual</option>
          <option value="chat">Chat</option>
          <option value="approval">Approval</option>
          <option value="review">Review</option>
          <option value="ai">AI</option>
          <option value="qc">QC</option>
          <option value="workflow">Workflow</option>
        </select>

        {/* Custom workflow dropdown with color dots */}
        <div className="relative" ref={workflowDropdownRef}>
          <button
            type="button"
            onClick={() => setWorkflowDropdownOpen(!workflowDropdownOpen)}
            className="flex items-center gap-2 px-3 py-1.5 border border-border rounded-md bg-background text-sm hover:bg-accent/50 transition-colors min-w-[160px]"
          >
            {filterWorkflow !== 'all' && (
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: getWorkflowColor(filterWorkflow) }}
              />
            )}
            <span className="truncate">
              {filterWorkflow === 'all' ? 'All Workflows' : getWorkflowDisplayNameSafe(filterWorkflow)}
            </span>
            <svg className="w-3.5 h-3.5 ml-auto shrink-0 text-muted-foreground" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
            </svg>
          </button>

          {workflowDropdownOpen && (
            <div className="absolute top-full left-0 mt-1 w-56 bg-popover border border-border rounded-md shadow-lg z-50 py-1 max-h-64 overflow-y-auto">
              <button
                type="button"
                onClick={() => { setFilterWorkflow('all'); setWorkflowDropdownOpen(false); }}
                className={`w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-accent/50 transition-colors text-left ${filterWorkflow === 'all' ? 'bg-accent/30' : ''}`}
              >
                <span className="w-2.5 h-2.5 rounded-full bg-muted-foreground/30 shrink-0" />
                All Workflows
              </button>
              {availableWorkflows.map(wf => (
                <button
                  key={wf}
                  type="button"
                  onClick={() => { setFilterWorkflow(wf); setWorkflowDropdownOpen(false); }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-accent/50 transition-colors text-left ${filterWorkflow === wf ? 'bg-accent/30' : ''}`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: getWorkflowColor(wf) }}
                  />
                  {getWorkflowDisplayNameSafe(wf)}
                </button>
              ))}
            </div>
          )}
        </div>

        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={() => { setFilterStatus('all'); setFilterPriority('all'); setFilterWorkflow('all'); setFilterSearch(''); setFilterEntityType('all'); setFilterSource('all'); }}>
            Clear filters
          </Button>
        )}
        <span className="text-xs text-muted-foreground ml-auto">
          {filteredTasks.length} of {tasks.length} tasks
        </span>
      </div>
    </div>
  );

  return (
    <>
      {/* AI Schedule Risk Prediction — only when AI is connected and feature enabled */}
      {aiSchedulePredictionEnabled && tasks.length > 0 && (
        <div className="px-6 pt-4">
          <AISchedulePrediction
            projectId={projectId}
            tasks={tasks.map(t => ({
              id: t.id,
              title: t.name,
              status: t.status,
              endDate: t.endDate,
              assignedTo: t.assignedTo,
              dependencies: t.dependencies,
            }))}
          />
        </div>
      )}
      <ScheduleTemplate
        stats={stats}
        showStats={true}
        viewMode={view}
        onViewModeChange={setView}
        toolbar={
          <>
            <Button variant="outline" size="sm" onClick={handleAvailability}>
              <CalendarOff className="w-4 h-4 mr-2" />
              My Availability
            </Button>
            {!permissions.canManageSchedule && selectedTask && (
              <Button variant="outline" size="sm" onClick={handleRequestChange}>
                <Send className="w-4 h-4 mr-2" />
                Request Change
              </Button>
            )}
            <div className="h-4 w-px bg-border mx-1" />
            <Button
              variant={showAvailabilityOnSchedule ? "default" : "outline"}
              size="sm"
              onClick={() => setShowAvailabilityOnSchedule(!showAvailabilityOnSchedule)}
            >
              <CalendarOff className="w-4 h-4 mr-2" />
              {showAvailabilityOnSchedule ? 'Hide' : 'Show'} Availability
            </Button>
            <Button
              variant={hasActiveFilters ? "default" : "outline"}
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters{hasActiveFilters ? ' (active)' : ''}
            </Button>
            <Button
              variant={showIntegrationPanel ? "default" : "outline"}
              size="sm"
              onClick={() => setShowIntegrationPanel(!showIntegrationPanel)}
            >
              <ListChecks className="w-4 h-4 mr-2" />
              Integrations
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowNotificationSettings(true)}>
              <Bell className="w-4 h-4 mr-2" />
              Notifications
            </Button>
            <div className="h-4 w-px bg-border mx-1" />
            {permissions.canManageSchedule && (
              <>
                <Button variant="outline" size="sm" onClick={handleCreateMilestone}>
                  <Flag className="w-4 h-4 mr-2" />
                  Add Milestone
                </Button>
                <Button size="sm" onClick={handleCreateTask}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Task
                </Button>
              </>
            )}
            <Button variant="outline" size="sm" onClick={() => showToast('Schedule exported', 'success')}>
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </>
        }
        ganttContent={
          <>
            {showFilters && filterBar}
            <GanttChartView
              tasks={filteredTasks}
              milestones={filteredMilestones}
              actionItems={actionItems}
              reviewSessions={reviewSessions}
              approvals={approvals}
              availability={showAvailabilityOnSchedule ? userAvailability : []}
              onTaskClick={handleTaskClick}
              onMilestoneClick={handleMilestoneClick}
              onActionItemClick={handleActionItemClick}
              onReviewSessionClick={handleReviewSessionClick}
              onApprovalClick={handleApprovalClick}
            />
          </>
        }
        calendarContent={
          <>
            {showFilters && filterBar}
            <CalendarView
              tasks={filteredTasks}
              milestones={filteredMilestones}
              actionItems={actionItems}
              reviewSessions={reviewSessions}
              approvals={approvals}
              availability={showAvailabilityOnSchedule ? userAvailability : []}
              onTaskClick={handleTaskClick}
              onMilestoneClick={handleMilestoneClick}
              onActionItemClick={handleActionItemClick}
              onReviewSessionClick={handleReviewSessionClick}
              onApprovalClick={handleApprovalClick}
            />
          </>
        }
        listContent={
          <>
            {showFilters && filterBar}
            <ListView
              tasks={filteredTasks}
              milestones={filteredMilestones}
              actionItems={actionItems}
              reviewSessions={reviewSessions}
              approvals={approvals}
              availability={showAvailabilityOnSchedule ? userAvailability : []}
              onTaskClick={handleTaskClick}
              onMilestoneClick={handleMilestoneClick}
              onActionItemClick={handleActionItemClick}
              onReviewSessionClick={handleReviewSessionClick}
              onApprovalClick={handleApprovalClick}
            />
          </>
        }
      />

      {/* Dialogs */}
      {showTaskDialog && (
        permissions.canManageSchedule ? (
          <CreateTaskDialog
            projectId={projectId}
            task={selectedTask}
            open={showTaskDialog}
            onOpenChange={setShowTaskDialog}
            allTasks={tasks}
            onTaskNavigate={(taskId) => {
              const newTask = tasks.find(t => t.id === taskId);
              if (newTask) {
                setSelectedTask(newTask);
                setShowTaskDialog(true);
              }
            }}
            onSave={(task) => {
              const storeData = richTaskToStoreTask(task, parentProjectId, isDeliverableView ? projectId : undefined);
              if (selectedTask) {
                actions.updateScheduleTask(task.id, storeData);
              } else {
                actions.createScheduleTask(storeData);
              }
              setShowTaskDialog(false);

              // ── Bi-directional: schedule → workflow advance offer ──
              const isNewlyCompleted =
                task.status === 'completed' &&
                selectedTask?.status !== 'completed' &&
                task.workflowType &&
                isDeliverableView;
              if (isNewlyCompleted) {
                const deliverableId = projectId; // in deliverable view, projectId IS the deliverable ID
                const suggestion = getWorkflowAdvanceSuggestion(deliverableId, task.workflowType!);
                if (suggestion) {
                  setWorkflowAdvanceSuggestion(suggestion);
                  setAdvanceTaskTitle(task.name);
                  setShowWorkflowAdvanceDialog(true);
                }
              }
            }}
            onDelete={(taskId) => {
              actions.deleteScheduleTask(taskId);
              setSelectedTask(null);
              showToast('Task deleted', 'success');
            }}
          />
        ) : (
          selectedTask && (
            <TaskDetailsDialog
              task={selectedTask}
              open={showTaskDialog}
              onOpenChange={setShowTaskDialog}
              allTasks={tasks}
              onTaskNavigate={(taskId) => {
                const newTask = tasks.find(t => t.id === taskId);
                if (newTask) {
                  setSelectedTask(newTask);
                  setShowTaskDialog(true);
                }
              }}
            />
          )
        )
      )}

      {showMilestoneDialog && (
        <CreateMilestoneDialog
          projectId={projectId}
          milestone={selectedMilestone}
          open={showMilestoneDialog}
          onOpenChange={setShowMilestoneDialog}
          onSave={(milestone) => {
            const storeData = milestoneToStoreTask(milestone, parentProjectId, isDeliverableView ? projectId : undefined);
            if (selectedMilestone) {
              actions.updateScheduleTask(milestone.id, storeData);
            } else {
              actions.createScheduleTask(storeData);
            }
            setShowMilestoneDialog(false);
          }}
          onDelete={(milestoneId) => {
            actions.deleteScheduleTask(milestoneId);
            setSelectedMilestone(null);
            showToast('Milestone deleted', 'success');
          }}
        />
      )}

      {showNotificationSettings && (
        <ScheduleNotificationSettings
          open={showNotificationSettings}
          onOpenChange={setShowNotificationSettings}
        />
      )}

      {showAvailabilityDialog && user && (
        <UserAvailabilityDialog
          open={showAvailabilityDialog}
          onOpenChange={setShowAvailabilityDialog}
          userId={user.id}
          projectId={projectId}
          availability={userAvailability}
          onSave={(availability) => {
            actions.addUserAvailability(availability);
            showToast('Availability saved successfully', 'success');
          }}
          onDelete={(id) => {
            actions.removeUserAvailability(id);
            showToast('Availability removed', 'success');
          }}
        />
      )}

      {showChangeRequestDialog && user && (
        <ScheduleChangeRequestDialog
          open={showChangeRequestDialog}
          onOpenChange={setShowChangeRequestDialog}
          task={selectedTask || undefined}
          milestone={selectedMilestone || undefined}
          projectId={projectId}
          onSubmit={(request) => {
            actions.addChangeRequest(request);
            // In production, this would notify admins/producers
            showToast('Change request submitted and admins/producers have been notified', 'success');
          }}
        />
      )}

      {showWorkflowAdvanceDialog && workflowAdvanceSuggestion && (
        <WorkflowAdvanceDialog
          open={showWorkflowAdvanceDialog}
          onOpenChange={setShowWorkflowAdvanceDialog}
          suggestion={workflowAdvanceSuggestion}
          taskTitle={advanceTaskTitle}
          onConfirm={() => {
            if (workflowAdvanceSuggestion && isDeliverableView) {
              const deliverableId = projectId;
              const success = advanceWorkflowFromSchedule(
                deliverableId,
                workflowAdvanceSuggestion.workflowId,
                workflowAdvanceSuggestion.suggestedStatus
              );
              if (success) {
                // Bridge side effects (schedule/activity/notifications) are now
                // auto-fired via registerTransitionCallback in bridgeInit.ts.
                showToast(`${workflowAdvanceSuggestion.workflowName} advanced to ${workflowAdvanceSuggestion.suggestedStatusLabel}`, 'success');
              } else {
                showToast('Could not advance workflow — invalid transition', 'error');
              }
            }
            setWorkflowAdvanceSuggestion(null);
          }}
          onDismiss={() => {
            setWorkflowAdvanceSuggestion(null);
          }}
        />
      )}

      {/* Schedule Integration Panel - Side panel showing action items, reviews, and approvals */}
      {showIntegrationPanel && (
        <div className="fixed right-0 top-16 bottom-0 w-[480px] bg-background border-l border-border shadow-lg z-40 overflow-y-auto">
          <ScheduleIntegrationPanel
            projectId={projectId}
            actionItems={actionItems}
            reviewSessions={reviewSessions}
            approvals={approvals}
            onActionItemClick={handleActionItemClick}
            onReviewSessionClick={handleReviewSessionClick}
            onApprovalClick={handleApprovalClick}
            onClose={() => setShowIntegrationPanel(false)}
          />
        </div>
      )}

      {/* Action Item Dialog */}
      {showActionItemDialog && selectedActionItem && (
        <ActionItemDetailsDialog
          actionItem={selectedActionItem}
          isOpen={showActionItemDialog}
          onClose={() => {
            setShowActionItemDialog(false);
            setSelectedActionItem(null);
          }}
          projectId={projectId}
          onUpdate={(updates) => {
            // Update action item in store
            actions.updateActionItem(selectedActionItem.id, updates);
            showToast('Action item updated', 'success');
          }}
        />
      )}

      {/* Review Session Dialog */}
      {showReviewSessionDialog && selectedReviewSession && (
        <ReviewSessionDetailsDialog
          session={selectedReviewSession}
          isOpen={showReviewSessionDialog}
          onClose={() => {
            setShowReviewSessionDialog(false);
            setSelectedReviewSession(null);
          }}
          projectId={projectId}
          onUpdate={(updates) => {
            // Update review session in store
            actions.updateReviewSession(selectedReviewSession.id, updates);
            showToast('Review session updated', 'success');
          }}
        />
      )}

      {/* Approval Dialog */}
      {showApprovalDialog && selectedApproval && (
        <ApprovalDetailsDialog
          approval={selectedApproval}
          open={showApprovalDialog}
          onOpenChange={(open) => {
            setShowApprovalDialog(open);
            if (!open) {
              setSelectedApproval(null);
            }
          }}
          onApprove={(approvalId, reviewerId, _reviewerName) => {
            if (user) {
              actions.respondToScheduleApproval(approvalId, reviewerId || user.id, 'approved');
              showToast('Approval approved', 'success');
            }
          }}
          onReject={(approvalId, reviewerId, _reviewerName) => {
            if (user) {
              actions.respondToScheduleApproval(approvalId, reviewerId || user.id, 'rejected');
              showToast('Approval rejected', 'success');
            }
          }}
          onRequestChanges={(approvalId, reviewerId, _reviewerName) => {
            if (user) {
              actions.respondToScheduleApproval(approvalId, reviewerId || user.id, 'changes_requested');
              showToast('Changes requested', 'success');
            }
          }}
        />
      )}
    </>
  );
}