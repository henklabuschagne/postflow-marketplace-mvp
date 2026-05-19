/**
 * VersionLockBanner — Phase 5: Banner displayed on locked versions.
 *
 * Shows a prominent banner when a version is locked, indicating who locked it
 * and when. Optionally shows an unlock button for admins.
 */

import React from 'react';
import { Lock, Unlock, AlertTriangle } from 'lucide-react';
import type { UnifiedVersion } from '../../types/version.types';

interface VersionLockBannerProps {
  version: UnifiedVersion;
  onUnlock?: () => void;
  canUnlock?: boolean;
}

export function VersionLockBanner({ version, onUnlock, canUnlock }: VersionLockBannerProps) {
  if (!version.isLocked) return null;

  const lockedDate = version.lockedAt ? new Date(version.lockedAt).toLocaleString() : 'Unknown';

  return (
    <div className="flex items-center justify-between px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-amber-100 rounded-full">
          <Lock size={16} className="text-amber-600" />
        </div>
        <div>
          <div className="text-sm text-amber-800">
            This version is locked
          </div>
          <div className="text-xs text-amber-600">
            Locked by {version.lockedBy || 'Unknown'} on {lockedDate}. No modifications allowed until unlocked.
          </div>
        </div>
      </div>
      {canUnlock && onUnlock && (
        <button
          onClick={onUnlock}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border border-amber-300 text-amber-700 hover:bg-amber-100 transition-colors"
        >
          <Unlock size={12} />
          Unlock
        </button>
      )}
    </div>
  );
}
