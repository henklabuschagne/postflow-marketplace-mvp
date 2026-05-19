/**
 * DependencyGraphView — Phase 2
 *
 * Interactive DAG visualization of cross-workflow version dependencies.
 * Nodes represent versions, edges represent dependency relationships.
 * Uses a layered (Sugiyama-style) layout computed from the topological order.
 */

import React, { useState, useMemo, useCallback } from 'react';
import { useAppStore } from '../../../hooks/useAppStore';
import { GitBranch, AlertTriangle, RefreshCw, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import type { VersionDependencyNode, VersionDependencyEdge, DependencyType } from '../../../types/dependency.types';

interface DependencyGraphViewProps {
  deliverableId?: string;
}

// Color map for workflow types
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

// Dependency type color/style
const DEP_TYPE_COLORS: Record<DependencyType, string> = {
  source: '#3b82f6',
  video: '#8b5cf6',
  audio: '#10b981',
  vfx: '#f59e0b',
  subtitle: '#06b6d4',
  reference: '#6b7280',
};

const STATUS_BADGES: Record<string, { label: string }> = {
  approved: { label: 'Approved' },
  outdated: { label: 'Outdated' },
  draft: { label: 'Draft' },
  'in-review': { label: 'In Review' },
  rejected: { label: 'Rejected' },
  archived: { label: 'Archived' },
};

// Simple layered layout algorithm
function computeLayout(nodes: VersionDependencyNode[], edges: VersionDependencyEdge[]) {
  // Build adjacency for topological layering
  const inDegree = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  nodes.forEach(n => {
    inDegree.set(n.versionId, 0);
    adjacency.set(n.versionId, []);
  });

  edges.forEach(e => {
    adjacency.get(e.from)?.push(e.to);
    inDegree.set(e.to, (inDegree.get(e.to) || 0) + 1);
  });

  // Assign layers via BFS (Kahn's algorithm)
  const layers = new Map<string, number>();
  const queue = nodes.filter(n => (inDegree.get(n.versionId) || 0) === 0).map(n => n.versionId);
  queue.forEach(id => layers.set(id, 0));

  const visited: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    visited.push(current);
    for (const neighbor of adjacency.get(current) || []) {
      const newLayer = (layers.get(current) || 0) + 1;
      layers.set(neighbor, Math.max(layers.get(neighbor) || 0, newLayer));
      const newDeg = (inDegree.get(neighbor) || 1) - 1;
      inDegree.set(neighbor, newDeg);
      if (newDeg === 0) queue.push(neighbor);
    }
  }

  // Remaining (unvisited, e.g. cycles)
  nodes.forEach(n => {
    if (!layers.has(n.versionId)) layers.set(n.versionId, 0);
  });

  // Group nodes by layer
  const layerGroups = new Map<number, string[]>();
  layers.forEach((layer, id) => {
    if (!layerGroups.has(layer)) layerGroups.set(layer, []);
    layerGroups.get(layer)!.push(id);
  });

  const maxLayer = Math.max(...Array.from(layers.values()), 0);
  const nodeWidth = 180;
  const nodeHeight = 72;
  const hGap = 80;
  const vGap = 40;

  const positions = new Map<string, { x: number; y: number }>();
  for (let layer = 0; layer <= maxLayer; layer++) {
    const group = layerGroups.get(layer) || [];
    const totalHeight = group.length * nodeHeight + (group.length - 1) * vGap;
    const startY = -totalHeight / 2;
    group.forEach((id, idx) => {
      positions.set(id, {
        x: layer * (nodeWidth + hGap),
        y: startY + idx * (nodeHeight + vGap),
      });
    });
  }

  const totalWidth = (maxLayer + 1) * (nodeWidth + hGap) - hGap;
  const allY = Array.from(positions.values()).map(p => p.y);
  const minY = Math.min(...allY);
  const maxY = Math.max(...allY) + nodeHeight;
  const totalHeight = maxY - minY;

  return { positions, totalWidth, totalHeight, minY, nodeWidth, nodeHeight };
}

export function DependencyGraphView({ deliverableId }: DependencyGraphViewProps) {
  const { reads, actions, versionDependencies } = useAppStore('versionDependencies', 'versions');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showLegend, setShowLegend] = useState(false);

  const graph = useMemo(() => reads.buildDependencyGraph(deliverableId), [deliverableId, versionDependencies]);

  const layout = useMemo(() => computeLayout(graph.nodes, graph.edges), [graph]);

  const outdatedCount = graph.nodes.filter(n => n.isOutdated).length;
  const rebuildOrder = useMemo(() => reads.getSuggestedRebuildOrder(deliverableId), [deliverableId, versionDependencies]);

  const selectedNodeData = selectedNode ? graph.nodes.find(n => n.versionId === selectedNode) : null;
  const selectedDeps = selectedNode ? reads.getDependenciesForVersion(selectedNode) : [];
  const selectedDependents = selectedNode ? reads.getDependentsOfVersion(selectedNode) : [];

  const handleZoomIn = useCallback(() => setZoom(z => Math.min(z + 0.2, 2)), []);
  const handleZoomOut = useCallback(() => setZoom(z => Math.max(z - 0.2, 0.4)), []);
  const handleZoomReset = useCallback(() => setZoom(1), []);

  if (graph.nodes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
        <GitBranch className="w-12 h-12 mb-3 opacity-40" />
        <p className="mb-1">No version dependencies configured</p>
        <p className="text-sm text-muted-foreground/70">Add dependency edges between versions to track cross-workflow relationships.</p>
      </div>
    );
  }

  const svgPadding = 40;
  const svgWidth = layout.totalWidth + svgPadding * 2;
  const svgHeight = layout.totalHeight + svgPadding * 2;
  const offsetY = -layout.minY + svgPadding;

  return (
    <div className="flex flex-col gap-4">
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <GitBranch className="w-5 h-5 text-blue-500" />
          <h3 className="text-foreground">Version Dependency Graph</h3>
          <span className="text-sm text-muted-foreground">{graph.nodes.length} versions &middot; {graph.edges.length} dependencies</span>
        </div>
        <div className="flex items-center gap-2">
          {outdatedCount > 0 && (
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 text-sm">
              <AlertTriangle className="w-3.5 h-3.5" />
              {outdatedCount} outdated
            </span>
          )}
          <button onClick={() => setShowLegend(!showLegend)} className="px-2.5 py-1 rounded-md bg-secondary text-secondary-foreground text-sm hover:bg-secondary/80 transition-colors">
            Legend
          </button>
          <div className="flex items-center gap-1 bg-secondary rounded-md">
            <button onClick={handleZoomOut} className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"><ZoomOut className="w-4 h-4" /></button>
            <span className="text-xs text-muted-foreground min-w-[3rem] text-center">{Math.round(zoom * 100)}%</span>
            <button onClick={handleZoomIn} className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"><ZoomIn className="w-4 h-4" /></button>
            <button onClick={handleZoomReset} className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"><Maximize2 className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      </div>

      {/* Legend */}
      {showLegend && (
        <div className="flex flex-wrap gap-4 p-3 rounded-lg bg-muted/50 border border-border text-sm">
          <div className="text-muted-foreground">Dep types:</div>
          {Object.entries(DEP_TYPE_COLORS).map(([type, color]) => (
            <div key={type} className="flex items-center gap-1.5">
              <div className="w-4 h-0.5 rounded" style={{ backgroundColor: color }} />
              <span className="text-foreground/80 capitalize">{type}</span>
            </div>
          ))}
        </div>
      )}

      {/* Graph Canvas */}
      <div className="relative overflow-auto rounded-lg border border-border bg-muted/30" style={{ maxHeight: '500px' }}>
        <svg
          width={svgWidth * zoom}
          height={svgHeight * zoom}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="block"
        >
          <defs>
            <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="var(--color-muted-foreground)" />
            </marker>
            {Object.entries(DEP_TYPE_COLORS).map(([type, color]) => (
              <marker key={type} id={`arrow-${type}`} markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
                <polygon points="0 0, 8 3, 0 6" fill={color} />
              </marker>
            ))}
          </defs>

          {/* Edges */}
          {graph.edges.map((edge, i) => {
            const fromPos = layout.positions.get(edge.from);
            const toPos = layout.positions.get(edge.to);
            if (!fromPos || !toPos) return null;
            const x1 = fromPos.x + layout.nodeWidth + svgPadding;
            const y1 = fromPos.y + layout.nodeHeight / 2 + offsetY;
            const x2 = toPos.x + svgPadding;
            const y2 = toPos.y + layout.nodeHeight / 2 + offsetY;
            const midX = (x1 + x2) / 2;
            const color = DEP_TYPE_COLORS[edge.type] || '#64748b';
            const isHighlighted = selectedNode === edge.from || selectedNode === edge.to;

            return (
              <g key={`edge-${i}`}>
                <path
                  d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={color}
                  strokeWidth={isHighlighted ? 2.5 : 1.5}
                  strokeOpacity={isHighlighted ? 1 : 0.5}
                  markerEnd={`url(#arrow-${edge.type})`}
                  strokeDasharray={edge.isActive ? 'none' : '4 4'}
                />
                {/* Edge label */}
                <text
                  x={midX}
                  y={(y1 + y2) / 2 - 6}
                  textAnchor="middle"
                  fill={color}
                  fontSize="9"
                  opacity={isHighlighted ? 0.9 : 0.4}
                  className="capitalize"
                >
                  {edge.type}
                </text>
              </g>
            );
          })}

          {/* Nodes */}
          {graph.nodes.map(node => {
            const pos = layout.positions.get(node.versionId);
            if (!pos) return null;
            const x = pos.x + svgPadding;
            const y = pos.y + offsetY;
            const wfColor = WORKFLOW_COLORS[node.workflowType] || '#6b7280';
            const isSelected = selectedNode === node.versionId;
            const badge = STATUS_BADGES[node.status] || STATUS_BADGES.draft;

            return (
              <g
                key={node.versionId}
                onClick={() => setSelectedNode(isSelected ? null : node.versionId)}
                className="cursor-pointer"
              >
                {/* Node background */}
                <rect
                  x={x}
                  y={y}
                  width={layout.nodeWidth}
                  height={layout.nodeHeight}
                  rx={8}
                  fill={isSelected ? 'var(--color-accent)' : 'var(--color-card)'}
                  stroke={isSelected ? wfColor : node.isOutdated ? '#f59e0b' : 'var(--color-border)'}
                  strokeWidth={isSelected ? 2 : 1}
                />
                {/* Workflow color indicator */}
                <rect
                  x={x}
                  y={y}
                  width={4}
                  height={layout.nodeHeight}
                  rx={2}
                  fill={wfColor}
                />
                {/* Version name */}
                <text x={x + 14} y={y + 22} fill="var(--color-foreground)" fontSize="12" fontWeight="500">
                  {node.label}
                </text>
                {/* Workflow type */}
                <text x={x + 14} y={y + 38} fill="var(--color-muted-foreground)" fontSize="10" className="capitalize">
                  {node.workflowType.replace('-', ' ')}
                </text>
                {/* Status indicator */}
                {node.isOutdated && (
                  <g>
                    <circle cx={x + layout.nodeWidth - 16} cy={y + 16} r={6} fill="#f59e0b" opacity={0.3} />
                    <text x={x + layout.nodeWidth - 16} y={y + 20} textAnchor="middle" fill="#f59e0b" fontSize="9">!</text>
                  </g>
                )}
                {/* Status badge */}
                <rect
                  x={x + 14}
                  y={y + 48}
                  width={60}
                  height={16}
                  rx={4}
                  fill={node.isOutdated ? 'rgba(245,158,11,0.15)' : node.status === 'approved' ? 'rgba(16,185,129,0.15)' : 'var(--color-muted)'}
                />
                <text
                  x={x + 44}
                  y={y + 60}
                  textAnchor="middle"
                  fill={node.isOutdated ? '#f59e0b' : node.status === 'approved' ? '#10b981' : 'var(--color-muted-foreground)'}
                  fontSize="9"
                >
                  {badge.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Details & Rebuild Order */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Selected node panel */}
        {selectedNodeData && (
          <div className="p-4 rounded-lg bg-muted/50 border border-border">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: WORKFLOW_COLORS[selectedNodeData.workflowType] || '#6b7280' }} />
              <h4 className="text-foreground">{selectedNodeData.label}</h4>
              {selectedNodeData.isOutdated && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs">
                  <AlertTriangle className="w-3 h-3" /> Outdated
                </span>
              )}
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Workflow</span>
                <span className="text-foreground capitalize">{selectedNodeData.workflowType.replace('-', ' ')}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Status</span>
                <span className="text-foreground capitalize">{selectedNodeData.status}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Depends on</span>
                <span className="text-foreground">{selectedDeps.length} version{selectedDeps.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Depended on by</span>
                <span className="text-foreground">{selectedDependents.length} version{selectedDependents.length !== 1 ? 's' : ''}</span>
              </div>
            </div>
          </div>
        )}

        {/* Rebuild suggestions */}
        {rebuildOrder.length > 0 && (
          <div className="p-4 rounded-lg bg-muted/50 border border-border">
            <div className="flex items-center gap-2 mb-3">
              <RefreshCw className="w-4 h-4 text-amber-500" />
              <h4 className="text-foreground">Suggested Rebuild Order</h4>
            </div>
            <ol className="space-y-1.5">
              {rebuildOrder.map((vId, idx) => {
                const node = graph.nodes.find(n => n.versionId === vId);
                if (!node) return null;
                return (
                  <li key={vId} className="flex items-center gap-2 text-sm">
                    <span className="flex-shrink-0 w-5 h-5 flex items-center justify-center rounded-full bg-secondary text-secondary-foreground text-xs">
                      {idx + 1}
                    </span>
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: WORKFLOW_COLORS[node.workflowType] || '#6b7280' }} />
                    <span className="text-foreground">{node.versionName}</span>
                    <span className="text-muted-foreground capitalize text-xs">({node.workflowType.replace('-', ' ')})</span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}

export default DependencyGraphView;
