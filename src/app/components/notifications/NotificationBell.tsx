import { useState } from 'react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { 
  Bell,
  MessageSquare,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Eye,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';
import { useRBAC } from '../../hooks/useRBAC';
import type { AppNotification } from '../../lib/appStore';

interface NotificationBellProps {
  onViewAllNotifications?: () => void;
  onNavigateToDeliverable?: (projectId: string, deliverableId: string) => void;
  onNavigateToProject?: (projectId: string) => void;
}

export function NotificationBell({ onViewAllNotifications, onNavigateToDeliverable, onNavigateToProject }: NotificationBellProps = {}) {
  const { notifications: allNotifications, actions } = useAppStore('notifications');
  const { filterNotifications } = useRBAC();
  const [isOpen, setIsOpen] = useState(false);

  // Scope notifications to what the current user should see
  const notifications = filterNotifications(allNotifications);

  const unreadCount = notifications.filter(n => !n.isRead).length;
  // Show most recent 6 in the dropdown
  const displayNotifications = notifications.slice(0, 6);

  const markAsRead = async (id: string) => {
    await actions.markNotificationRead(id);
  };

  const markAllAsRead = async () => {
    await actions.markAllNotificationsRead();
  };

  const handleNotificationClick = (notification: AppNotification) => {
    markAsRead(notification.id);
    setIsOpen(false);

    // Deep-link: if actionUrl starts with "schedule://", store the target task ID
    // so ScheduleManager can auto-open the task details dialog on mount
    if (notification.actionUrl?.startsWith('schedule://')) {
      const parts = notification.actionUrl.replace('schedule://', '').split('/');
      const delivId = parts[0];
      const taskId = parts[1];
      if (delivId && taskId) {
        try {
          localStorage.setItem('postflow-schedule-focus-task', JSON.stringify({
            deliverableId: delivId,
            taskId,
            timestamp: Date.now(),
          }));
        } catch { /* ignore */ }
      }
    }

    if (notification.projectId && notification.deliverableId && onNavigateToDeliverable) {
      onNavigateToDeliverable(notification.projectId, notification.deliverableId);
    } else if (notification.projectId && onNavigateToProject) {
      onNavigateToProject(notification.projectId);
    }
  };

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'mention':
      case 'comment': return MessageSquare;
      case 'approval': return CheckCircle2;
      case 'version': return FileText;
      case 'deadline': return Clock;
      case 'task':
      case 'status-change': return AlertCircle;
      default: return Bell;
    }
  };

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="relative"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white text-xs font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-[99]" 
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown */}
          <Card className="absolute right-0 top-12 w-96 max-h-[500px] overflow-hidden shadow-xl z-[100] border-2">
            {/* Header */}
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div>
                <h3 className="font-bold">Notifications</h3>
                {unreadCount > 0 && (
                  <p className="text-xs text-muted-foreground">{unreadCount} unread</p>
                )}
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <Button variant="ghost" size="sm" onClick={markAllAsRead}>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Mark all read
                  </Button>
                )}
                <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setIsOpen(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Notifications List */}
            <div className="max-h-[400px] overflow-y-auto">
              {displayNotifications.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <Bell className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>No notifications</p>
                </div>
              ) : (
                displayNotifications.map((notification) => {
                  const Icon = getIcon(notification.type);
                  const hasNavigation = notification.projectId && (onNavigateToDeliverable || onNavigateToProject);
                  return (
                    <div
                      key={notification.id}
                      className={`p-4 border-b border-border hover:bg-muted/50 transition-colors ${
                        !notification.isRead ? 'bg-primary/5' : ''
                      } ${hasNavigation ? 'cursor-pointer' : ''}`}
                      onClick={() => hasNavigation && handleNotificationClick(notification)}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          notification.isImportant ? 'bg-orange-500/20 text-orange-600' :
                          !notification.isRead ? 'bg-blue-500/20 text-blue-600' :
                          'bg-muted text-muted-foreground'
                        }`}>
                          <Icon className="w-4 h-4" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            {!notification.isRead && (
                              <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0"></div>
                            )}
                            <h4 className="font-semibold text-sm truncate">{notification.title}</h4>
                          </div>
                          <p className="text-xs text-muted-foreground mb-1">{notification.message}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">{formatTimestamp(notification.timestamp)}</span>
                            {notification.projectName && (
                              <span className="text-xs text-muted-foreground">· {notification.projectName}</span>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                          {!notification.isRead && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => markAsRead(notification.id)}
                              className="h-8 w-8 p-0"
                              title="Mark as read"
                            >
                              <Eye className="w-3 h-3" />
                            </Button>
                          )}
                          {hasNavigation && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleNotificationClick(notification)}
                              className="h-8 w-8 p-0"
                              title="Go to source"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-border bg-muted/30 text-center">
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => {
                  setIsOpen(false);
                  onViewAllNotifications?.();
                }}
              >
                View All Notifications
                {notifications.length > displayNotifications.length && (
                  <Badge variant="secondary" className="ml-2 text-xs">
                    {notifications.length}
                  </Badge>
                )}
              </Button>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}