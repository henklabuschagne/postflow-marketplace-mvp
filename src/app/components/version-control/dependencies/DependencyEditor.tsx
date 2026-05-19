/**
 * DependencyEditor — Phase 2
 *
 * UI for adding/removing dependency edges when creating or editing a version.
 * Shows available versions to depend on, with type selection.
 */

import React, { useState, useMemo } from 'react';
import { useAppStore } from '../../../hooks/useAppStore';
import { Plus, Trash2, Link, ArrowRight, X } from 'lucide-react';
import type { DependencyType } from '../../../types/dependency.types';

interface DependencyEditorProps {
  /** The version being edited — dependencies are edges FROM other versions TO this one */
  versionId: string;
  /** Optional deliverableId to scope available versions */
  deliverableId?: string;
  /** Whether the editor is read-only */
  readOnly?: boolean;
}

const DEPENDENCY_TYPES: { value: DependencyType; label: string; description: string }[] = [
  { value: 'source', label: 'Source', description: 'Primary source material' },
  { value: 'video', label: 'Video', description: 'Video stream dependency' },
  { value: 'audio', label: 'Audio', description: 'Audio stream dependency' },
  { value: 'vfx', label: 'VFX', description: 'Visual effects layer' },
  { value: 'subtitle', label: 'Subtitle', description: 'Subtitle/caption track' },
  { value: 'reference', label: 'Reference', description: 'Reference material (non-blocking)' },
];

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

export function DependencyEditor({ versionId, deliverableId, readOnly = false }: DependencyEditorProps) {
  const { reads, actions, versionDependencies } = useAppStore('versionDependencies', 'versions');
  const [isAdding, setIsAdding] = useState(false);
  const [selectedUpstream, setSelectedUpstream] = useState('');
  const [selectedType, setSelectedType] = useState<DependencyType>('source');
  const [loading, setLoading] = useState(false);

  // Current dependencies for this version
  const currentDeps = useMemo(() => reads.getDependenciesForVersion(versionId), [versionId, versionDependencies]);

  // Available versions to depend on (excluding self and already-depended-on)
  const availableVersions = useMemo(() => {
    const allVersions = reads.getAllVersionsForDependencyPicker(deliverableId);
    const existingUpstreamIds = new Set(currentDeps.map(d => d.dependsOnVersionId));
    return allVersions.filter(v => v.id !== versionId && !existingUpstreamIds.has(v.id));
  }, [versionId, deliverableId, currentDeps, versionDependencies]);

  const handleAdd = async () => {
    if (!selectedUpstream) return;
    setLoading(true);
    const result = await actions.addDependency({
      versionId,
      dependsOnVersionId: selectedUpstream,
      dependencyType: selectedType,
    });
    setLoading(false);
    if (result.success) {
      setSelectedUpstream('');
      setSelectedType('source');
      setIsAdding(false);
    }
  };

  const handleRemove = async (depId: string) => {
    await actions.removeDependency(depId);
  };

  const handleDismiss = async (depId: string) => {
    await actions.dismissDependency(depId);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link className="w-4 h-4 text-blue-500" />
          <h4 className="text-sm text-foreground">Dependencies</h4>
          <span className="text-xs text-muted-foreground">({currentDeps.length})</span>
        </div>
        {!readOnly && (
          <button
            onClick={() => setIsAdding(!isAdding)}
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-blue-600/20 text-blue-600 dark:text-blue-400 text-xs hover:bg-blue-600/30 transition-colors"
          >
            <Plus className="w-3 h-3" />
            Add
          </button>
        )}
      </div>

      {/* Existing dependencies */}
      {currentDeps.length === 0 && !isAdding && (
        <p className="text-xs text-muted-foreground py-2">No dependencies configured.</p>
      )}

      {currentDeps.map(dep => {
        const upstreamInfo = reads.getVersionInfo(dep.dependsOnVersionId);
        const upstreamName = upstreamInfo?.name || dep.dependsOnVersionId;
        const upstreamWf = upstreamInfo?.workflowType || 'unknown';
        return (
          <div key={dep.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 border border-border text-sm">
            <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: WORKFLOW_COLORS[upstreamWf] || '#6b7280' }} />
            <span className="text-foreground">{upstreamName}</span>
            <ArrowRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
            <span className="text-muted-foreground text-xs capitalize px-1.5 py-0.5 rounded bg-secondary">{dep.dependencyType}</span>
            {!readOnly && (
              <div className="ml-auto flex items-center gap-1">
                <button
                  onClick={() => handleDismiss(dep.id)}
                  className="p-1 text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                  title="Dismiss"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleRemove(dep.id)}
                  className="p-1 text-muted-foreground hover:text-destructive transition-colors"
                  title="Remove"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        );
      })}

      {/* Add dependency form */}
      {isAdding && (
        <div className="p-3 rounded-lg bg-muted/80 border border-blue-500/20 space-y-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Depends on version</label>
            <select
              value={selectedUpstream}
              onChange={e => setSelectedUpstream(e.target.value)}
              className="w-full px-3 py-1.5 rounded-md bg-background border border-border text-sm text-foreground focus:outline-none focus:border-blue-500"
            >
              <option value="">Select a version...</option>
              {availableVersions.map(v => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.workflowType})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Dependency type</label>
            <select
              value={selectedType}
              onChange={e => setSelectedType(e.target.value as DependencyType)}
              className="w-full px-3 py-1.5 rounded-md bg-background border border-border text-sm text-foreground focus:outline-none focus:border-blue-500"
            >
              {DEPENDENCY_TYPES.map(dt => (
                <option key={dt.value} value={dt.value}>
                  {dt.label} — {dt.description}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 justify-end">
            <button
              onClick={() => setIsAdding(false)}
              className="px-3 py-1.5 rounded-md bg-secondary text-secondary-foreground text-xs hover:bg-secondary/80 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={!selectedUpstream || loading}
              className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-xs hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Adding...' : 'Add Dependency'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default DependencyEditor;
