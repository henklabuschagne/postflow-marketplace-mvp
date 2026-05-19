/**
 * VersionImpactWarning — Phase 2
 *
 * Dialog/banner shown before uploading a new version.
 * Displays what downstream versions would be invalidated.
 */

import React, { useMemo, useState } from 'react';
import { useAppStore } from '../../../hooks/useAppStore';
import { AlertTriangle, X, ChevronDown, ChevronUp } from 'lucide-react';

interface VersionImpactWarningProps {
  /** The version being superseded (previous version in same workflow) */
  versionId: string;
  /** Called when user confirms they want to proceed */
  onConfirm: () => void;
  /** Called when user cancels */
  onCancel: () => void;
  /** Whether this is shown as a modal (true) or inline banner (false) */
  isModal?: boolean;
}

const WORKFLOW_COLORS: Record<string, string> = {
  editing: '#3b82f6',
  vfx: '#8b5cf6',
  color: '#f59e0b',
  'sound-design': '#10b981',
  music: '#ec4899',
  subtitles: '#06b6d4',
  delivery: '#84cc16',
  qc: '#f97316',
  unknown: '#6b7280',
};

export function VersionImpactWarning({ versionId, onConfirm, onCancel, isModal = true }: VersionImpactWarningProps) {
  const { reads } = useAppStore('versionDependencies', 'versions');
  const [expanded, setExpanded] = useState(false);

  const preview = useMemo(() => reads.getImpactPreview(versionId), [versionId]);

  if (preview.totalAffected === 0) {
    // No downstream impact — just confirm immediately
    return null;
  }

  const content = (
    <div className="space-y-4">
      {/* Warning header */}
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-amber-500/20">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
        </div>
        <div className="flex-1">
          <h3 className="text-foreground mb-1">Dependency Impact Warning</h3>
          <p className="text-sm text-muted-foreground">
            Uploading a new version will invalidate{' '}
            <span className="text-amber-600 dark:text-amber-400">{preview.totalAffected} downstream version{preview.totalAffected !== 1 ? 's' : ''}</span>{' '}
            across{' '}
            <span className="text-amber-600 dark:text-amber-400">{preview.affectedWorkflows.length} workflow{preview.affectedWorkflows.length !== 1 ? 's' : ''}</span>.
          </p>
        </div>
      </div>

      {/* Affected workflows summary */}
      <div className="flex flex-wrap gap-2">
        {preview.affectedWorkflows.map(wf => (
          <span
            key={wf}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm capitalize"
            style={{ backgroundColor: `${WORKFLOW_COLORS[wf] || '#6b7280'}15`, color: WORKFLOW_COLORS[wf] || '#6b7280' }}
          >
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: WORKFLOW_COLORS[wf] || '#6b7280' }} />
            {wf.replace('-', ' ')}
          </span>
        ))}
      </div>

      {/* Expandable affected versions list */}
      <div className="rounded-lg border border-border bg-background/50 overflow-hidden">
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center justify-between px-3 py-2 text-sm text-foreground/80 hover:bg-muted/50 transition-colors"
        >
          <span>Affected versions ({preview.totalAffected})</span>
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {expanded && (
          <div className="border-t border-border max-h-48 overflow-auto">
            {preview.affectedVersions.map((av, idx) => (
              <div key={av.versionId} className="flex items-center gap-3 px-3 py-2 text-sm border-b border-border/50 last:border-0">
                <span className="flex-shrink-0 w-5 h-5 flex items-center justify-center rounded-full bg-secondary text-secondary-foreground text-xs">
                  {idx + 1}
                </span>
                <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: WORKFLOW_COLORS[av.workflowType] || '#6b7280' }} />
                <span className="text-foreground">{av.versionName}</span>
                <span className="text-muted-foreground capitalize text-xs">
                  {av.workflowType.replace('-', ' ')}
                </span>
                <span className="ml-auto text-xs px-1.5 py-0.5 rounded bg-secondary text-muted-foreground capitalize">
                  {av.currentStatus}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-3 justify-end">
        <button
          onClick={onCancel}
          className="px-4 py-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors text-sm"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          className="px-4 py-2 rounded-lg bg-amber-600 text-white hover:bg-amber-500 transition-colors text-sm flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4" />
          Proceed & Invalidate
        </button>
      </div>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="w-full max-w-lg mx-4 p-6 rounded-xl bg-card border border-border shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <span />
            <button onClick={onCancel} className="p-1 text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          {content}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-lg bg-amber-500/5 border border-amber-500/20">
      {content}
    </div>
  );
}

export default VersionImpactWarning;
