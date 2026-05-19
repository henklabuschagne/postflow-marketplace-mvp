/**
 * Phase 4: Comment Carry-Forward Dialog
 * When creating a new version, optionally migrate unresolved comments
 * from the previous version.
 */
import React, { useState, useMemo } from 'react';
import { useAppStore } from '../../hooks/useAppStore';
import {
  MessageSquare, ArrowRight, Check, X, AlertCircle,
} from 'lucide-react';

interface CommentCarryForwardDialogProps {
  fromVersionId: string;
  toVersionId: string;
  fromVersionName?: string;
  toVersionName?: string;
  maxDurationSeconds?: number;
  onClose: () => void;
  onComplete?: (migratedCount: number) => void;
}

export function CommentCarryForwardDialog({
  fromVersionId,
  toVersionId,
  fromVersionName = 'Previous Version',
  toVersionName = 'New Version',
  maxDurationSeconds,
  onClose,
  onComplete,
}: CommentCarryForwardDialogProps) {
  const { reads, actions } = useAppStore('comments');
  const [migrating, setMigrating] = useState(false);
  const [result, setResult] = useState<{ migrated: number; skipped: number } | null>(null);

  const unresolvedComments = useMemo(() => {
    return reads.getCommentsByVersion(fromVersionId).filter(c => !c.resolved && c.status !== 'resolved' && c.status !== 'ignored');
  }, [fromVersionId]);

  const withTimecodes = unresolvedComments.filter(c => c.timeInSeconds != null);
  const withoutTimecodes = unresolvedComments.filter(c => c.timeInSeconds == null);

  const handleMigrate = async () => {
    setMigrating(true);
    const res = await actions.carryForwardComments(fromVersionId, toVersionId, maxDurationSeconds);
    if (res.success) {
      setResult({
        migrated: res.data.migratedCount,
        skipped: res.data.skippedCount,
      });
      onComplete?.(res.data.migratedCount);
    }
    setMigrating(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare size={18} className="text-blue-500" />
            <h2 className="text-zinc-900">Carry Forward Comments</h2>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4">
          {!result ? (
            <div className="space-y-4">
              {/* Version arrow */}
              <div className="flex items-center gap-3 justify-center text-sm">
                <span className="px-3 py-1.5 bg-zinc-100 rounded text-zinc-700">{fromVersionName}</span>
                <ArrowRight size={16} className="text-zinc-400" />
                <span className="px-3 py-1.5 bg-blue-50 rounded text-blue-700">{toVersionName}</span>
              </div>

              {unresolvedComments.length === 0 ? (
                <div className="text-center py-4">
                  <Check size={32} className="mx-auto text-emerald-500 mb-2" />
                  <p className="text-sm text-zinc-600">No unresolved comments to migrate</p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-zinc-600">
                    Found <strong>{unresolvedComments.length}</strong> unresolved comment{unresolvedComments.length !== 1 ? 's' : ''} on {fromVersionName}.
                  </p>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2 text-zinc-600">
                      <Check size={14} className="text-emerald-500" />
                      {withTimecodes.length} with timecodes (will be migrated)
                    </div>
                    {withoutTimecodes.length > 0 && (
                      <div className="flex items-center gap-2 text-zinc-600">
                        <AlertCircle size={14} className="text-amber-500" />
                        {withoutTimecodes.length} without timecodes (will be migrated as general)
                      </div>
                    )}
                  </div>

                  <div className="bg-zinc-50 rounded-lg p-3 text-xs text-zinc-500">
                    Migrated comments keep their original timecodes and are linked to the source. 
                    Comments outside the new version's duration will be skipped.
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="text-center py-4 space-y-2">
              <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 flex items-center justify-center">
                <Check size={24} className="text-emerald-600" />
              </div>
              <p className="text-zinc-900">Migration Complete</p>
              <p className="text-sm text-zinc-500">
                {result.migrated} comment{result.migrated !== 1 ? 's' : ''} migrated
                {result.skipped > 0 && `, ${result.skipped} skipped`}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-200 flex items-center justify-end gap-2">
          {!result ? (
            <>
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50 rounded transition-colors"
              >
                Skip
              </button>
              {unresolvedComments.length > 0 && (
                <button
                  onClick={handleMigrate}
                  disabled={migrating}
                  className="flex items-center gap-1.5 px-4 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {migrating ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Migrating...
                    </>
                  ) : (
                    <>
                      <ArrowRight size={14} />
                      Migrate {unresolvedComments.length} Comments
                    </>
                  )}
                </button>
              )}
            </>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm rounded bg-zinc-900 text-white hover:bg-zinc-800 transition-colors"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
