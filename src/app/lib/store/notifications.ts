/**
 * CC-004: Notifications store slice
 *
 * Thin facade over appStore for notification-related state and actions.
 * Import this instead of the full appStore when you only need notification data.
 */

import { appStore } from '../appStore';

export function useNotificationsSlice() {
  return {
    // ── Read ──
    get notifications() {
      return appStore.notifications;
    },
    get unreadCount(): number {
      return appStore.notifications.filter((n: any) => !n.read).length;
    },

    // ── Write ──
    addNotification(notification: any) {
      return appStore.addNotification(notification);
    },
    markAsRead(id: string) {
      return appStore.markNotificationAsRead(id);
    },
    markAllAsRead() {
      return appStore.markAllNotificationsAsRead();
    },

    // ── Subscribe ──
    subscribe(listener: () => void) {
      return appStore.subscribe(listener);
    },
  };
}
