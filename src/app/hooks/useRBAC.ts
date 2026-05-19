/**
 * useRBAC — React hook that exposes the permissions engine for the current user.
 *
 * Usage:
 *   const { ctx, filterNotifications, filterApprovals, filterActivity } = useRBAC();
 *   const visibleTabs = ctx.visibleProjectTabs;
 *   const scopedApprovals = filterApprovals(allApprovals);
 */

import { useMemo, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  buildPermissionsContext,
  filterNotifications as _filterNotifications,
  filterApprovals as _filterApprovals,
  filterActivity as _filterActivity,
  filterChats as _filterChats,
  filterCommentsByWorkflow as _filterCommentsByWorkflow,
  filterCommentsByVisibility as _filterCommentsByVisibility,
  canMutateInTab,
  canAccessProject,
  type ProjectTab,
  type PermissionsContext,
} from '../lib/permissionsEngine';
import type { AppNotification, StoreApproval, ActivityEntry } from '../lib/appStore';
import type { Chat } from '../types/messaging.types';

export function useRBAC() {
  const { user } = useAuth();

  const ctx: PermissionsContext = useMemo(
    () => buildPermissionsContext(user),
    [user],
  );

  // Memoised filter factories — stable references for dependency arrays
  const filterNotifications = useCallback(
    (notifications: AppNotification[]) => _filterNotifications(user, notifications),
    [user],
  );

  const filterApprovals = useCallback(
    (approvals: StoreApproval[]) => _filterApprovals(user, approvals),
    [user],
  );

  const filterActivity = useCallback(
    (activity: ActivityEntry[]) => _filterActivity(user, activity),
    [user],
  );

  const filterChats = useCallback(
    (chats: Chat[]) => _filterChats(user, chats),
    [user],
  );

  const filterComments = useCallback(
    <T extends { workflowType?: string; workflow?: string }>(comments: T[]) =>
      _filterCommentsByWorkflow(user, comments),
    [user],
  );

  const filterCommentsByVisibility = useCallback(
    <T extends { visibility?: 'public' | 'internal' | 'department'; department?: string; workflowType?: string }>(comments: T[]) =>
      _filterCommentsByVisibility(user, comments),
    [user],
  );

  const canMutate = useCallback(
    (tab: ProjectTab) => canMutateInTab(user, tab),
    [user],
  );

  const hasProjectAccess = useCallback(
    (projectId: string) => canAccessProject(user, projectId),
    [user],
  );

  return {
    user,
    ctx,
    filterNotifications,
    filterApprovals,
    filterActivity,
    filterChats,
    filterComments,
    filterCommentsByVisibility,
    canMutate,
    hasProjectAccess,
  };
}