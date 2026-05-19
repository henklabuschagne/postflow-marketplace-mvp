/**
 * CC-004: Approvals store slice
 *
 * Thin facade over appStore for approval-related state and actions.
 * Import this instead of the full appStore when you only need approval data.
 */

import { appStore } from '../appStore';
import type { StoreApproval, ApprovalStatus } from '../appStore';

export function useApprovalsSlice() {
  return {
    // ── Read ──
    get approvals(): StoreApproval[] {
      return appStore.approvals;
    },
    getApprovalById(id: string): StoreApproval | undefined {
      return appStore.approvals.find(a => a.id === id);
    },

    // ── Write ──
    addApproval(approval: Omit<StoreApproval, 'id'>) {
      return appStore.addApproval(approval);
    },
    respondToApproval(id: string, status: ApprovalStatus, userId?: string, notes?: string) {
      return appStore.respondToApproval(id, status, userId, notes);
    },

    // ── Subscribe ──
    subscribe(listener: () => void) {
      return appStore.subscribe(listener);
    },
  };
}
