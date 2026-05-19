// Schedule and task management types for PostFlow

import { WorkflowType } from './workflow.types';
import { Approval, ApprovalStatus } from './approval.types';

export type TaskStatus = 'not_started' | 'in_progress' | 'blocked' | 'review' | 'completed' | 'cancelled';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type DependencyType = 'finish_to_start' | 'start_to_start' | 'finish_to_finish' | 'start_to_finish';
export type ActionItemStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export type ActionItemPriority = 'low' | 'medium' | 'high' | 'critical';

/**
 * Schedule Task - Represents a task in the post-production schedule
 */
export interface ScheduleTask {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  
  // Workflow association
  workflowType?: WorkflowType;
  workflowColor?: string; // Team color from workflow
  
  // Timeline
  startDate: string;
  endDate: string;
  duration: number; // in days
  progress: number; // 0-100
  
  // Assignment
  assignedTo?: string[]; // User IDs
  assignedTeam?: WorkflowType; // Workflow team assignment
  
  // Dependencies
  dependencies: TaskDependency[];
  blockedBy?: string[]; // Task IDs that are blocking this task
  
  // Approval integration
  requiresApproval: boolean;
  approvalId?: string;
  
  // Phase 0.3: Polymorphic entity attachment (designs.md tasks table)
  entityType?: 'deliverable' | 'shot' | 'sequence' | 'asset' | 'version';
  entityId?: string;
  department?: string;
  
  // Metadata
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  
  // Notes and attachments
  notes?: string;
  attachments?: TaskAttachment[];
}

/**
 * Task Dependency - Defines relationships between tasks
 */
export interface TaskDependency {
  taskId: string; // The dependent task ID
  type: DependencyType;
  lag?: number; // Lag time in days (can be negative for lead time)
}

/**
 * Task Attachment - Files or links attached to tasks
 */
export interface TaskAttachment {
  id: string;
  name: string;
  url: string;
  type: 'link' | 'document';
  addedBy: string;
  addedAt: string;
}

/**
 * Schedule Milestone - Major checkpoints in the schedule
 */
export interface ScheduleMilestone {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  date: string;
  completed: boolean;
  completedAt?: string;
  
  // Associated tasks
  taskIds: string[];
  
  // Workflow association
  workflowType?: WorkflowType;
  
  // Metadata
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Schedule View Settings - User preferences for schedule views
 */
export interface ScheduleViewSettings {
  userId: string;
  projectId: string;
  
  // View preferences
  defaultView: 'gantt' | 'calendar' | 'list';
  ganttZoomLevel: 'day' | 'week' | 'month' | 'quarter';
  calendarView: 'month' | 'week' | 'day';
  showWeekends: boolean;
  showDependencies: boolean;
  showMilestones: boolean;
  
  // Filters
  filterByWorkflow?: WorkflowType[];
  filterByAssignee?: string[];
  filterByStatus?: TaskStatus[];
  filterByPriority?: TaskPriority[];
  
  // Display options
  groupBy?: 'workflow' | 'assignee' | 'priority' | 'status' | 'none';
  sortBy?: 'startDate' | 'endDate' | 'priority' | 'status' | 'name';
}

/**
 * Schedule Notification Preferences - User preferences for schedule notifications
 */
export interface ScheduleNotificationPreferences {
  userId: string;
  
  // Notification types
  taskAssigned: boolean;
  taskDeadlineChanged: boolean;
  taskStatusChanged: boolean;
  taskCompleted: boolean;
  taskBlocked: boolean;
  dependencyResolved: boolean;
  milestoneApproaching: boolean;
  milestoneCompleted: boolean;
  scheduleUpdated: boolean;
  
  // Advanced settings
  deadlineReminderDays: number[]; // Days before deadline to send reminders (e.g., [7, 3, 1])
  dailyDigest: boolean;
  digestTime?: string; // HH:MM format
}

/**
 * Create Task Request
 */
export interface CreateTaskRequest {
  projectId: string;
  name: string;
  description?: string;
  priority: TaskPriority;
  workflowType?: WorkflowType;
  startDate: string;
  endDate: string;
  assignedTo?: string[];
  assignedTeam?: WorkflowType;
  dependencies?: TaskDependency[];
  requiresApproval?: boolean;
  notes?: string;
}

/**
 * Update Task Request
 */
export interface UpdateTaskRequest {
  name?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  startDate?: string;
  endDate?: string;
  progress?: number;
  assignedTo?: string[];
  assignedTeam?: WorkflowType;
  dependencies?: TaskDependency[];
  requiresApproval?: boolean;
  approvalId?: string;
  notes?: string;
}

/**
 * Create Milestone Request
 */
export interface CreateMilestoneRequest {
  projectId: string;
  name: string;
  description?: string;
  date: string;
  workflowType?: WorkflowType;
  taskIds?: string[];
}

/**
 * Update Milestone Request
 */
export interface UpdateMilestoneRequest {
  name?: string;
  description?: string;
  date?: string;
  completed?: boolean;
  taskIds?: string[];
}

/**
 * Schedule Summary - Overview statistics for a project schedule
 */
export interface ScheduleSummary {
  projectId: string;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  blockedTasks: number;
  overdueTasks: number;
  upcomingDeadlines: ScheduleTask[];
  criticalPath: string[]; // Task IDs in the critical path
  estimatedCompletionDate: string;
  milestones: ScheduleMilestone[];
  health: 'on-track' | 'at-risk' | 'delayed';
}

/**
 * Critical Path Analysis - Tasks that directly impact project completion
 */
export interface CriticalPathTask {
  taskId: string;
  slack: number; // Float time in days
  isCritical: boolean; // No slack time
}

/**
 * Schedule Conflict - Overlapping or problematic task assignments
 */
export interface ScheduleConflict {
  id: string;
  type: 'resource_overload' | 'dependency_cycle' | 'date_conflict' | 'missing_dependency';
  severity: 'warning' | 'error';
  description: string;
  affectedTasks: string[];
  suggestion?: string;
}

/**
 * User Availability - Work days and offline days for team members
 */
export interface UserAvailability {
  id: string;
  userId: string;
  projectId?: string; // Optional: Can be project-specific or global
  type: 'offline' | 'partial'; // Offline = completely unavailable, Partial = limited availability
  startDate: string;
  endDate: string;
  reason: string;
  description?: string;
  hoursAvailable?: number; // For partial availability (e.g., 4 hours/day)
  recurring?: boolean;
  recurrencePattern?: 'daily' | 'weekly' | 'monthly';
  createdAt: string;
  updatedAt: string;
}

/**
 * Schedule Change Request - Users can request changes that notify admins/producers
 */
export interface ScheduleChangeRequest {
  id: string;
  projectId: string;
  requestedBy: string; // User ID
  requestType: 'task_date_change' | 'task_reassign' | 'task_priority_change' | 'milestone_change' | 'dependency_change' | 'other';
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  
  // Request details
  targetType: 'task' | 'milestone';
  targetId: string; // Task or Milestone ID
  
  // Proposed changes
  proposedChanges: {
    field: string;
    currentValue: any;
    proposedValue: any;
  }[];
  
  // Justification
  reason: string;
  description?: string;
  impact?: string; // Describe impact on other tasks/team
  
  // Review
  reviewedBy?: string; // Admin/Producer ID
  reviewedAt?: string;
  reviewNotes?: string;
  
  // Metadata
  createdAt: string;
  updatedAt: string;
}

/**
 * Work Week Settings - Define working days for the project
 */
export interface WorkWeekSettings {
  projectId: string;
  workingDays: number[]; // 0-6, where 0 = Sunday
  workingHoursPerDay: number;
  holidays: Holiday[];
  timezone: string;
}

/**
 * Holiday - Non-working days
 */
export interface Holiday {
  id: string;
  name: string;
  date: string;
  recurring: boolean; // If true, repeats annually
}

/**
 * Action Item - Follow-up tasks from reviews, comments, or approvals
 */
export interface ActionItem {
  id: string;
  projectId: string;
  taskId?: string; // Optional link to schedule task
  approvalId?: string; // Optional link to approval
  commentId?: string; // Optional link to comment/review
  
  // Details
  title: string;
  description?: string;
  status: ActionItemStatus;
  priority: ActionItemPriority;
  
  // Timeline
  dueDate?: string;
  completedAt?: string;
  
  // Assignment
  assignedTo: string[]; // User IDs
  createdBy: string;
  
  // Workflow context
  workflowType?: WorkflowType;
  workflowColor?: string;
  
  // Context
  source: 'review' | 'approval' | 'comment' | 'manual' | 'qc';
  sourceId?: string; // ID of the source item
  
  // Metadata
  createdAt: string;
  updatedAt: string;
}

/**
 * Review Session - Scheduled review sessions for deliverables
 */
export interface ReviewSession {
  id: string;
  projectId: string;
  taskId?: string; // Optional link to schedule task
  
  // Details
  title: string;
  description?: string;
  type: 'internal' | 'client' | 'stakeholder';
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  
  // Timeline
  scheduledDate: string;
  scheduledTime?: string; // HH:MM format
  duration?: number; // in minutes
  completedAt?: string;
  
  // Participants
  organizer: string; // User ID
  participants: ReviewParticipant[];
  requiredParticipants: string[]; // User IDs who must attend
  
  // Content
  reviewItems: ReviewItem[];
  
  // Workflow context
  workflowType?: WorkflowType;
  
  // Meeting details
  location?: string; // Physical location or meeting URL
  notes?: string;
  recordingUrl?: string;
  
  // Outcomes
  actionItems: string[]; // Action Item IDs generated from this review
  approvalRequired: boolean;
  approvalId?: string;
  
  // Metadata
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Review Participant - Participant in a review session
 */
export interface ReviewParticipant {
  userId: string;
  userName: string;
  userEmail: string;
  userAvatar?: string;
  role: 'organizer' | 'reviewer' | 'observer' | 'approver';
  attendance: 'pending' | 'accepted' | 'declined' | 'tentative' | 'attended' | 'no_show';
  respondedAt?: string;
}

/**
 * Review Item - Specific deliverable or asset being reviewed
 */
export interface ReviewItem {
  id: string;
  name: string;
  description?: string;
  fileUrl?: string;
  fileVersion?: string;
  workflowType?: WorkflowType;
  status: 'pending' | 'approved' | 'changes_requested' | 'rejected';
  feedback?: ReviewFeedback[];
}

/**
 * Review Feedback - Feedback provided during review
 */
export interface ReviewFeedback {
  id: string;
  userId: string;
  userName: string;
  timestamp?: number; // For video/audio feedback
  timecode?: string;
  comment: string;
  severity: 'minor' | 'major' | 'critical';
  resolved: boolean;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

/**
 * Create Action Item Request
 */
export interface CreateActionItemRequest {
  projectId: string;
  taskId?: string;
  approvalId?: string;
  commentId?: string;
  title: string;
  description?: string;
  priority: ActionItemPriority;
  dueDate?: string;
  assignedTo: string[];
  workflowType?: WorkflowType;
  source: 'review' | 'approval' | 'comment' | 'manual' | 'qc';
  sourceId?: string;
}

/**
 * Update Action Item Request
 */
export interface UpdateActionItemRequest {
  title?: string;
  description?: string;
  status?: ActionItemStatus;
  priority?: ActionItemPriority;
  dueDate?: string;
  assignedTo?: string[];
}

/**
 * Create Review Session Request
 */
export interface CreateReviewSessionRequest {
  projectId: string;
  taskId?: string;
  title: string;
  description?: string;
  type: 'internal' | 'client' | 'stakeholder';
  scheduledDate: string;
  scheduledTime?: string;
  duration?: number;
  participantIds: string[];
  requiredParticipantIds?: string[];
  workflowType?: WorkflowType;
  location?: string;
  approvalRequired?: boolean;
}

/**
 * Update Review Session Request
 */
export interface UpdateReviewSessionRequest {
  title?: string;
  description?: string;
  status?: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  scheduledDate?: string;
  scheduledTime?: string;
  duration?: number;
  participantIds?: string[];
  location?: string;
  notes?: string;
  recordingUrl?: string;
}