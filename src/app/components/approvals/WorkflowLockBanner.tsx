/**
 * WorkflowLockBanner — Phase 5: Banner for locked workflows (picture lock).
 *
 * Shows a prominent banner when a workflow is locked. Picture Lock
 * is the primary use case: when the Editing workflow reaches its terminal
 * state, downstream workflows (VFX, Color, Sound) become active.
 */

import React from 'react';
import { Lock, Unlock, Film } from 'lucide-react';
import type { WorkflowLock } from '../../lib/appStore';

interface WorkflowLockBannerProps {
  lock: WorkflowLock;
  workflowName?: string;
  onUnlock?: () => void;
  canUnlock?: boolean;
}

export function WorkflowLockBanner({ lock, workflowName, onUnlock, canUnlock }: WorkflowLockBannerProps) {
  if (!lock.isActive) return null;

  const isPictureLock = lock.reason === 'picture-lock';
  const lockedDate = new Date(lock.lockedAt).toLocaleString();

  return (
    <div className={`flex items-center justify-between px-4 py-3 rounded-lg border ${
      isPictureLock
        ? 'bg-blue-50 border-blue-200'
        : 'bg-amber-50 border-amber-200'
    }`}>
      <div className="flex items-center gap-3">
        <div className={`p-2 rounded-full ${
          isPictureLock ? 'bg-blue-100' : 'bg-amber-100'
        }`}>
          {isPictureLock
            ? <Film size={16} className="text-blue-600" />
            : <Lock size={16} className="text-amber-600" />
          }
        </div>
        <div>
          <div className={`text-sm ${isPictureLock ? 'text-blue-800' : 'text-amber-800'}`}>
            {isPictureLock ? 'Picture Lock Active' : `${workflowName || lock.workflowType} is Locked`}
          </div>
          <div className={`text-xs ${isPictureLock ? 'text-blue-600' : 'text-amber-600'}`}>
            {isPictureLock
              ? `Editorial locked by ${lock.lockedBy} on ${lockedDate}. Downstream workflows can now proceed. Uploading new editorial versions requires admin override.`
              : `Locked by ${lock.lockedBy} on ${lockedDate}. New uploads to this workflow require admin override.`
            }
          </div>
        </div>
      </div>
      {canUnlock && onUnlock && (
        <button
          onClick={onUnlock}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border transition-colors ${
            isPictureLock
              ? 'border-blue-300 text-blue-700 hover:bg-blue-100'
              : 'border-amber-300 text-amber-700 hover:bg-amber-100'
          }`}
        >
          <Unlock size={12} />
          Remove Lock
        </button>
      )}
    </div>
  );
}
