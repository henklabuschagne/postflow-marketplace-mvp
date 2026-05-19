/**
 * OutdatedBanner — Phase 2
 *
 * Banner shown on a version detail when the version depends on an outdated upstream version.
 * "This version depends on Editorial v18. A newer version (v19) exists."
 */

import React, { useMemo } from 'react';
import { useAppStore } from '../../../hooks/useAppStore';
import { AlertTriangle, ArrowRight } from 'lucide-react';

interface OutdatedBannerProps {
  /** The version to check for outdated dependencies */
  versionId: string;
  /** Compact mode for inline display */
  compact?: boolean;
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

export function OutdatedBanner({ versionId, compact = false }: OutdatedBannerProps) {
  const { reads, versionDependencies } = useAppStore('versionDependencies', 'versions');

  const versionInfo = useMemo(() => reads.getVersionInfo(versionId), [versionId, versionDependencies]);
  const deps = useMemo(() => reads.getDependenciesForVersion(versionId), [versionId, versionDependencies]);

  // Build graph once (shared by outdatedUpstreams and isSelfOutdated checks)
  const graph = useMemo(() => reads.buildDependencyGraph(), [versionDependencies]);

  // Check if any upstream dependency's version is outdated
  const outdatedUpstreams = useMemo(() => {
    return deps
      .map(dep => {
        const info = reads.getVersionInfo(dep.dependsOnVersionId);
        if (!info) return null;
        const node = graph.nodes.find(n => n.versionId === dep.dependsOnVersionId);
        if (node?.isOutdated) {
          return { dep, info, isOutdated: true };
        }
        return null;
      })
      .filter(Boolean) as Array<{ dep: typeof deps[0]; info: { id: string; name: string; workflowType: string }; isOutdated: boolean }>;
  }, [deps, graph]);

  // Also check if this version itself is marked outdated
  const isSelfOutdated = useMemo(() => {
    const node = graph.nodes.find(n => n.versionId === versionId);
    return node?.isOutdated || false;
  }, [versionId, graph]);

  if (!isSelfOutdated && outdatedUpstreams.length === 0) {
    return null;
  }

  if (compact) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-amber-500/10 border border-amber-500/20">
        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
        <span className="text-sm text-amber-700 dark:text-amber-300">
          {isSelfOutdated
            ? 'This version is outdated — upstream dependencies have been updated.'
            : `${outdatedUpstreams.length} upstream dependency${outdatedUpstreams.length !== 1 ? 'ies are' : ' is'} outdated.`
          }
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 overflow-hidden">
      <div className="flex items-center gap-3 px-4 py-3 bg-amber-500/10">
        <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
        <div>
          <h4 className="text-amber-700 dark:text-amber-300 text-sm">
            {isSelfOutdated
              ? 'Version Outdated'
              : 'Outdated Dependencies Detected'
            }
          </h4>
          <p className="text-amber-600/60 dark:text-amber-200/60 text-xs mt-0.5">
            {isSelfOutdated
              ? `${versionInfo?.name || 'This version'} depends on upstream versions that have been superseded.`
              : `${outdatedUpstreams.length} upstream version${outdatedUpstreams.length !== 1 ? 's have' : ' has'} been updated since this version was created.`
            }
          </p>
        </div>
      </div>

      {outdatedUpstreams.length > 0 && (
        <div className="px-4 py-2 space-y-1.5">
          {outdatedUpstreams.map(({ dep, info }) => (
            <div key={dep.id} className="flex items-center gap-2 text-sm">
              <div
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: WORKFLOW_COLORS[info.workflowType] || '#6b7280' }}
              />
              <span className="text-foreground/80">{info.name}</span>
              <span className="text-xs text-muted-foreground capitalize">({dep.dependencyType})</span>
              <ArrowRight className="w-3 h-3 text-muted-foreground/50" />
              <span className="text-xs text-amber-600 dark:text-amber-400">outdated</span>
            </div>
          ))}
        </div>
      )}

      {isSelfOutdated && (
        <div className="px-4 py-2 border-t border-amber-500/10">
          <p className="text-xs text-muted-foreground">
            A rebuild is recommended to incorporate the latest upstream changes.
            Check the Dependency Graph for the suggested rebuild order.
          </p>
        </div>
      )}
    </div>
  );
}

export default OutdatedBanner;
