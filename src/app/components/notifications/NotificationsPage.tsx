import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  Trash2,
  Settings,
  MessageSquare,
  FileText,
  UserPlus,
  AlertCircle,
  Clock,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';
import { useRBAC } from '../../hooks/useRBAC';
import type { AppNotification } from '../../lib/appStore';
import { RoleEmptyState } from '../common/RoleEmptyState';

type Notification = AppNotification;

interface NotificationsPageProps {
  onNavigateToProject?: (projectId: string) => void;
  onNavigateToDeliverable?: (projectId: string, deliverableId: string) => void;
}

export function NotificationsPage({ onNavigateToProject, onNavigateToDeliverable }: NotificationsPageProps = {}) {
  const { notifications: allNotifications, actions } = useAppStore('notifications');
  const { filterNotifications } = useRBAC();
  const [filter, setFilter] = useState<'all' | 'unread' | 'important'>('all');
  const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());
  const [markingAllRead, setMarkingAllRead] = useState(false);

  // Scope notifications to what the current user should see (mimics backend filtering)
  const notifications = filterNotifications(allNotifications);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const importantCount = notifications.filter((n) => n.isImportant && !n.isRead).length;

  const filteredNotifications = notifications.filter((n) => {
    if (filter === 'unread') return !n.isRead;
    if (filter === 'important') return n.isImportant;
    return true;
  });

  const markAsRead = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(id));
    await actions.markNotificationRead(id);
    setLoadingIds(prev => { const next = new Set(prev); next.delete(id); return next; });
  };

  const markAllAsRead = async () => {
    setMarkingAllRead(true);
    await actions.markAllNotificationsRead();
    setMarkingAllRead(false);
  };

  const deleteNotification = async (id: string) => {
    setLoadingIds(prev => new Set(prev).add(`del-${id}`));
    await actions.deleteNotification(id);
    setLoadingIds(prev => { const next = new Set(prev); next.delete(`del-${id}`); return next; });
  };

  const handleNotificationClick = (notification: Notification) => {
    markAsRead(notification.id);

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

  const getIcon = (type: Notification['type']) => {
    switch (type) {
      case 'comment': return <MessageSquare className="w-4 h-4" />;
      case 'mention': return <MessageSquare className="w-4 h-4" />;
      case 'approval': return <CheckCheck className="w-4 h-4" />;
      case 'version': return <FileText className="w-4 h-4" />;
      case 'deadline': return <Clock className="w-4 h-4" />;
      case 'task': return <AlertCircle className="w-4 h-4" />;
      default: return <Bell className="w-4 h-4" />;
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
    <div className="pf-page-shell bg-background w-full max-w-full overflow-x-hidden">
      <div className="p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Stay updated on your projects and collaborations
          </p>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <Button variant="outline" size="sm" onClick={markAllAsRead} disabled={markingAllRead}>
                {markingAllRead ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <CheckCheck className="w-4 h-4 mr-2" />
                )}
                Mark all read
              </Button>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold">{notifications.length}</div>
                <div className="text-sm text-muted-foreground">Total</div>
              </div>
              <Bell className="w-8 h-8 text-muted-foreground" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold">{unreadCount}</div>
                <div className="text-sm text-muted-foreground">Unread</div>
              </div>
              <BellOff className="w-8 h-8 text-blue-600" />
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold">{importantCount}</div>
                <div className="text-sm text-muted-foreground">Important</div>
              </div>
              <AlertCircle className="w-8 h-8 text-orange-600" />
            </div>
          </Card>
        </div>

        {/* Filter Tabs */}
        <Card className="p-1">
          <div className="flex items-center gap-2">
            <Button
              variant={filter === 'all' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilter('all')}
            >
              All Notifications
              <Badge variant="secondary" className="ml-2">
                {notifications.length}
              </Badge>
            </Button>
            <Button
              variant={filter === 'unread' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilter('unread')}
            >
              Unread
              {unreadCount > 0 && (
                <Badge variant="secondary" className="ml-2 bg-blue-600 text-white">
                  {unreadCount}
                </Badge>
              )}
            </Button>
            <Button
              variant={filter === 'important' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilter('important')}
            >
              Important
              {importantCount > 0 && (
                <Badge variant="secondary" className="ml-2 bg-orange-600 text-white">
                  {importantCount}
                </Badge>
              )}
            </Button>
          </div>
        </Card>

        {/* Notifications List */}
        <div className="space-y-3">
          {filteredNotifications.length === 0 ? (
            <RoleEmptyState
              icon={filter === 'unread' ? BellOff : Bell}
              title={filter === 'unread' ? 'You are caught up' : filter === 'important' ? 'No important notifications right now' : 'No notifications yet'}
              description={
                filter === 'unread'
                  ? 'Unread production updates, review requests, assignment changes, and milestone alerts will appear here.'
                  : filter === 'important'
                  ? 'Important alerts are reserved for review blockers, approval requests, delivery risk, and urgent project updates.'
                  : 'Notifications are scoped to the projects and deliverables your role can access.'
              }
              guidance="This helps talent, viewers, clients, producers, and admins see only relevant production activity."
            />
          ) : (
            filteredNotifications.map((notification) => (
              <Card
                key={notification.id}
                className={`p-4 transition-all hover:shadow-md cursor-pointer ${
                  !notification.isRead ? 'bg-blue-500/5 border-blue-500/20' : ''
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="flex items-start gap-4">
                  {/* Icon */}
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                      notification.isImportant
                        ? 'bg-orange-500/10 text-orange-600'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {getIcon(notification.type)}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold">{notification.title}</h4>
                        {!notification.isRead && (
                          <Badge variant="secondary" className="bg-blue-600 text-white text-xs">
                            New
                          </Badge>
                        )}
                        {notification.isImportant && (
                          <Badge
                            variant="secondary"
                            className="bg-orange-600 text-white text-xs"
                          >
                            Important
                          </Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatTimestamp(notification.timestamp)}
                      </span>
                    </div>

                    <p className="text-sm text-muted-foreground mb-2">{notification.message}</p>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        {notification.projectName && (
                          <span className="flex items-center gap-1">
                            <FileText className="w-3 h-3" />
                            {notification.projectName}
                          </span>
                        )}
                        {notification.relatedUser && (
                          <span className="flex items-center gap-1">
                            <UserPlus className="w-3 h-3" />
                            {notification.relatedUser.name}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        {!notification.isRead && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={loadingIds.has(notification.id)}
                            onClick={() => markAsRead(notification.id)}
                          >
                            {loadingIds.has(notification.id) ? (
                              <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                            ) : (
                              <Check className="w-4 h-4 mr-1" />
                            )}
                            Mark read
                          </Button>
                        )}
                        {notification.projectId && (onNavigateToProject || onNavigateToDeliverable) && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleNotificationClick(notification)}
                          >
                            <ExternalLink className="w-4 h-4 mr-1" />
                            View
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={loadingIds.has(`del-${notification.id}`)}
                          onClick={() => deleteNotification(notification.id)}
                        >
                          {loadingIds.has(`del-${notification.id}`) ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}