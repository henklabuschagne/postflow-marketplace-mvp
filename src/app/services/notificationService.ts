import { toast } from 'sonner';

export type NotificationType = 'version_created' | 'version_updated' | 'comment_added' | 'status_changed' | 'review_requested' | 'approval_granted';

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  recipientIds: string[];
  projectId: string;
  versionId?: string;
  createdBy: string;
  createdAt: string;
  read: boolean;
  actionUrl?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  workflows: string[];
}

// Mock team members data - in real app, this would come from API
const mockTeamMembers: TeamMember[] = [
  { id: 'user-1', name: 'Sarah Chen', email: 'sarah@postflow.com', role: 'Senior Editor', workflows: ['editing', 'qc'] },
  { id: 'user-2', name: 'Mike Johnson', email: 'mike@postflow.com', role: 'Colorist', workflows: ['color-grading'] },
  { id: 'user-3', name: 'Alex Rivera', email: 'alex@postflow.com', role: 'VFX Supervisor', workflows: ['vfx'] },
  { id: 'user-4', name: 'Jordan Lee', email: 'jordan@postflow.com', role: 'Sound Designer', workflows: ['sound-design', 'adr', 'foley'] },
  { id: 'user-5', name: 'Taylor Reed', email: 'taylor@postflow.com', role: 'Music Composer', workflows: ['music-scoring'] },
  { id: 'user-6', name: 'Jamie Fox', email: 'jamie@postflow.com', role: 'QC Specialist', workflows: ['qc', 'delivery'] },
  { id: 'user-7', name: 'Morgan Blake', email: 'morgan@postflow.com', role: 'Subtitle Editor', workflows: ['subtitles'] },
  { id: 'user-8', name: 'Casey Johnson', email: 'casey@postflow.com', role: 'Post Supervisor', workflows: ['editing', 'qc', 'delivery'] },
];

class NotificationService {
  private notifications: Notification[] = [];
  private listeners: ((notifications: Notification[]) => void)[] = [];

  /**
   * Get team members assigned to a specific workflow
   */
  getWorkflowTeamMembers(workflow: string): TeamMember[] {
    return mockTeamMembers.filter(member => 
      member.workflows.includes(workflow)
    );
  }

  /**
   * Generate notification for new version creation
   */
  async notifyVersionCreated(params: {
    projectId: string;
    projectName: string;
    versionId: string;
    versionNumber: number;
    versionName: string;
    workflow: string;
    createdBy: string;
    createdByName: string;
  }): Promise<void> {
    const { projectId, projectName, versionId, versionNumber, versionName, workflow, createdBy, createdByName } = params;

    // Get team members assigned to this workflow
    const workflowMembers = this.getWorkflowTeamMembers(workflow);
    
    // Filter out the creator from recipients
    const recipients = workflowMembers.filter(member => member.id !== createdBy);

    if (recipients.length === 0) {
      console.log('No team members to notify for workflow:', workflow);
      return;
    }

    const notification: Notification = {
      id: `notif-${Date.now()}`,
      type: 'version_created',
      title: 'New Version Created',
      message: `${createdByName} created Version ${versionNumber}: ${versionName} for ${projectName}`,
      recipientIds: recipients.map(r => r.id),
      projectId,
      versionId,
      createdBy,
      createdAt: new Date().toISOString(),
      read: false,
      actionUrl: `/projects/${projectId}/versions/${versionId}`,
    };

    // Store notification
    this.notifications.push(notification);

    // Simulate sending notifications (in real app, this would be API calls)
    console.log('📧 Sending notifications to:', recipients.map(r => `${r.name} (${r.email})`));
    
    // Show toast for demo purposes
    toast.success('Notifications sent', {
      description: `Notified ${recipients.length} team member(s) about the new version`,
    });

    // Notify listeners
    this.notifyListeners();

    // In production, this would make API calls:
    // await fetch('/api/notifications', {
    //   method: 'POST',
    //   body: JSON.stringify(notification),
    // });
  }

  /**
   * Notify when version status changes
   */
  async notifyStatusChanged(params: {
    projectId: string;
    projectName: string;
    versionId: string;
    versionNumber: number;
    versionName: string;
    oldStatus: string;
    newStatus: string;
    changedBy: string;
    changedByName: string;
    workflow: string;
  }): Promise<void> {
    const { projectId, projectName, versionId, versionNumber, versionName, oldStatus, newStatus, changedBy, changedByName, workflow } = params;

    const workflowMembers = this.getWorkflowTeamMembers(workflow);
    const recipients = workflowMembers.filter(member => member.id !== changedBy);

    const notification: Notification = {
      id: `notif-${Date.now()}`,
      type: 'status_changed',
      title: 'Version Status Updated',
      message: `${changedByName} changed Version ${versionNumber}: ${versionName} status from ${oldStatus} to ${newStatus}`,
      recipientIds: recipients.map(r => r.id),
      projectId,
      versionId,
      createdBy: changedBy,
      createdAt: new Date().toISOString(),
      read: false,
      actionUrl: `/projects/${projectId}/versions/${versionId}`,
    };

    this.notifications.push(notification);
    this.notifyListeners();

    console.log('📧 Status change notifications sent to:', recipients.length, 'members');
  }

  /**
   * Notify when files are linked to a version
   */
  async notifyFilesLinked(params: {
    projectId: string;
    projectName: string;
    versionId: string;
    versionNumber: number;
    versionName: string;
    fileCount: number;
    linkedBy: string;
    linkedByName: string;
    workflow: string;
  }): Promise<void> {
    const { projectId, projectName, versionId, versionNumber, versionName, fileCount, linkedBy, linkedByName, workflow } = params;

    const workflowMembers = this.getWorkflowTeamMembers(workflow);
    const recipients = workflowMembers.filter(member => member.id !== linkedBy);

    const notification: Notification = {
      id: `notif-${Date.now()}`,
      type: 'version_updated',
      title: 'Files Linked to Version',
      message: `${linkedByName} linked ${fileCount} file(s) to Version ${versionNumber}: ${versionName}`,
      recipientIds: recipients.map(r => r.id),
      projectId,
      versionId,
      createdBy: linkedBy,
      createdAt: new Date().toISOString(),
      read: false,
      actionUrl: `/projects/${projectId}/versions/${versionId}`,
    };

    this.notifications.push(notification);
    this.notifyListeners();

    console.log('📧 File link notifications sent to:', recipients.length, 'members');
  }

  /**
   * Subscribe to notification updates
   */
  subscribe(listener: (notifications: Notification[]) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Get all notifications for a user
   */
  getNotifications(userId: string): Notification[] {
    return this.notifications.filter(n => n.recipientIds.includes(userId));
  }

  /**
   * Get unread notification count
   */
  getUnreadCount(userId: string): number {
    return this.notifications.filter(n => 
      n.recipientIds.includes(userId) && !n.read
    ).length;
  }

  /**
   * Mark notification as read
   */
  markAsRead(notificationId: string): void {
    const notification = this.notifications.find(n => n.id === notificationId);
    if (notification) {
      notification.read = true;
      this.notifyListeners();
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  markAllAsRead(userId: string): void {
    this.notifications
      .filter(n => n.recipientIds.includes(userId))
      .forEach(n => n.read = true);
    this.notifyListeners();
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener([...this.notifications]));
  }
}

export const notificationService = new NotificationService();