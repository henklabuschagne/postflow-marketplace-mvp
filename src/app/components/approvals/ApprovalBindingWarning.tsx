/**
 * ApprovalBindingWarning — Phase 5: Warning when version changed after approval.
 *
 * Shows when an approval's bound version no longer matches its checksum,
 * indicating the file was modified after the approval was granted.
 */

import React from 'react';
import { AlertTriangle, FileWarning, RefreshCw } from 'lucide-react';
import type { StoreApproval } from '../../lib/appStore';

interface ApprovalBindingWarningProps {
  approval: StoreApproval;
  onResubmit?: () => void;
}

export function ApprovalBindingWarning({ approval, onResubmit }: ApprovalBindingWarningProps) {
  // Only show if there's a binding and it's invalid
  if (!approval.versionId || approval.checksumValid !== false) return null;

  return (
    <div className="flex items-start gap-3 px-4 py-3 bg-red-50 border border-red-200 rounded-lg">
      <div className="p-1.5 bg-red-100 rounded-full shrink-0 mt-0.5">
        <FileWarning size={14} className="text-red-600" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-red-800">
          Approval Invalidated — Version Modified
        </div>
        <div className="text-xs text-red-600 mt-1">
          This approval was granted for version <span className="font-mono">{approval.versionChecksum?.slice(0, 12)}...</span>.
          The current file no longer matches this checksum. The approval is no longer valid and the version must be re-submitted for review.
        </div>
        {onResubmit && (
          <button
            onClick={onResubmit}
            className="flex items-center gap-1.5 mt-2 px-3 py-1.5 text-xs rounded-lg bg-red-100 text-red-700 hover:bg-red-200 border border-red-300 transition-colors"
          >
            <RefreshCw size={12} />
            Re-submit for Review
          </button>
        )}
      </div>
    </div>
  );
}
