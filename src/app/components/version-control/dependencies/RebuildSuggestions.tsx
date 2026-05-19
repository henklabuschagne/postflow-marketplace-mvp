/**
 * RebuildSuggestions — Phase 2
 *
 * Ordered list of workflows/versions that need rebuilding after an invalidation cascade.
 * Uses topological sort to show the correct rebuild order.
 */

import React, { useMemo } from 'react';
import { useAppStore } from '../../../hooks/useAppStore';
import { RefreshCw, CheckCircle2, AlertCircle, ArrowDown } from 'lucide-react';

interface RebuildSuggestionsProps {
  deliverableId?: string;
  /** If true, show as a compact inline list */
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

export function RebuildSuggestions({ deliverableId, compact = false }: RebuildSuggestionsProps) {
  const { reads, versionDependencies } = useAppStore('versionDependencies', 'versions');

  const rebuildOrder = useMemo(
    () => reads.getSuggestedRebuildOrder(deliverableId),
    [deliverableId, versionDependencies]
  );

  const graph = useMemo(
    () => reads.buildDependencyGraph(deliverableId),
    [deliverableId, versionDependencies]
  );

  if (rebuildOrder.length === 0) {
    return null;
  }

  // Resolve version info for each ID in rebuild order
  const items = rebuildOrder
    .map(vId => {
      const node = graph.nodes.find(n => n.versionId === vId);
      if (!node) {
        const info = reads.getVersionInfo(vId);
        if (!info) return null;
        return {
          id: vId,
          name: info.name,
          workflowType: info.workflowType,
          isOutdated: true,
        };
      }
      return {
        id: node.versionId,
        name: node.versionName,
        workflowType: node.workflowType,
        isOutdated: node.isOutdated,
      };
    })
    .filter(Boolean) as Array<{
      id: string;
      name: string;
      workflowType: string;
      isOutdated: boolean;
    }>;

  if (compact) {
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <RefreshCw className="w-3.5 h-3.5 text-amber-500" />
        <span className="text-xs text-muted-foreground">Rebuild:</span>
        {items.map((item, idx) => (
          <React.Fragment key={item.id}>
            {idx > 0 && <ArrowDown className="w-3 h-3 text-muted-foreground/50 rotate-[-90deg]" />}
            <span
              className="text-xs px-1.5 py-0.5 rounded capitalize"
              style={{
                backgroundColor: `${WORKFLOW_COLORS[item.workflowType] || '#6b7280'}15`,
                color: WORKFLOW_COLORS[item.workflowType] || '#6b7280',
              }}
            >
              {item.name}
            </span>
          </React.Fragment>
        ))}
      </div>
    );
  }

  return (
    <div className="rounded-lg bg-muted/50 border border-border overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 py-3 bg-muted/80 border-b border-border">
        <RefreshCw className="w-4 h-4 text-amber-500" />
        <h4 className="text-foreground text-sm">Suggested Rebuild Order</h4>
        <span className="text-xs text-muted-foreground ml-auto">{items.length} version{items.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="p-3 space-y-0">
        {items.map((item, idx) => (
          <React.Fragment key={item.id}>
            <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/60 transition-colors">
              {/* Step number */}
              <div className="flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-full bg-secondary border border-border">
                <span className="text-xs text-secondary-foreground">{idx + 1}</span>
              </div>

              {/* Workflow color dot */}
              <div
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: WORKFLOW_COLORS[item.workflowType] || '#6b7280' }}
              />

              {/* Version info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-foreground truncate">{item.name}</span>
                  {item.isOutdated ? (
                    <AlertCircle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                  )}
                </div>
                <span className="text-xs text-muted-foreground capitalize">{item.workflowType.replace('-', ' ')}</span>
              </div>

              {/* Status */}
              <span className={`text-xs px-2 py-0.5 rounded ${item.isOutdated ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'}`}>
                {item.isOutdated ? 'Needs rebuild' : 'Up to date'}
              </span>
            </div>

            {/* Connector arrow between steps */}
            {idx < items.length - 1 && (
              <div className="flex justify-center py-0.5">
                <ArrowDown className="w-4 h-4 text-muted-foreground/50" />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="px-4 py-2.5 bg-muted/30 border-t border-border">
        <p className="text-xs text-muted-foreground">
          Rebuild versions in order from top to bottom. Each version should incorporate changes from its upstream dependencies before downstream versions are rebuilt.
        </p>
      </div>
    </div>
  );
}

export default RebuildSuggestions;
