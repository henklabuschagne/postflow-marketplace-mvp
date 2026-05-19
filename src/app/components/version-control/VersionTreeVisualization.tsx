import React, { useMemo } from 'react';
import { GitBranch, GitCommit, Eye, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { Asset, AssetVersion, VersionTreeNode } from '../../types/versionControl.types';
import { Badge } from '../ui/badge';
import { format } from 'date-fns';
import { useAppStore } from '../../hooks/useAppStore';

interface VersionTreeVisualizationProps {
  asset?: Asset;
  assetId?: string;
  selectedVersionId?: string;
  onVersionSelect: (versionId: string) => void;
}

export function VersionTreeVisualization({
  asset: assetProp,
  assetId,
  selectedVersionId,
  onVersionSelect,
}: VersionTreeVisualizationProps) {
  const { versionControlAssets } = useAppStore('versionControlAssets');

  // Resolve asset from store if ID provided, otherwise use prop
  const asset = assetProp ?? (assetId ? versionControlAssets.find(a => a.id === assetId) : undefined);

  // Helper function to get branch color - defined before useMemo
  const getBranchColor = (branchType: AssetVersion['branchType']) => {
    switch (branchType) {
      case 'editors-cut':
        return '#3b82f6'; // blue
      case 'producers-cut':
        return '#a855f7'; // purple
      case 'directors-cut':
        return '#ec4899'; // pink
      case 'client-cut':
        return '#f97316'; // orange
      case 'final-cut':
        return '#22c55e'; // green
      default:
        return '#6b7280'; // gray
    }
  };

  // Build version tree structure
  const versionTree = useMemo(() => {
    if (!asset) return [];
    const buildTree = (parentId: string | undefined, level: number = 0): VersionTreeNode[] => {
      const children = asset.versions.filter(v => v.parentVersionId === parentId);
      
      return children
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map(version => ({
          version,
          children: buildTree(version.id, level + 1),
          level,
          isActive: version.id === asset?.currentVersionId,
          branchColor: getBranchColor(version.branchType),
        }));
    };

    return buildTree(undefined);
  }, [asset]);

  const getStatusIcon = (status: AssetVersion['status']) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'in-review':
        return <Clock className="w-4 h-4 text-blue-500" />;
      case 'draft':
        return <AlertCircle className="w-4 h-4 text-gray-500" />;
      case 'archived':
        return <AlertCircle className="w-4 h-4 text-amber-500" />;
    }
  };

  const formatBranchType = (branchType: string) => {
    return branchType
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const renderTreeNode = (node: VersionTreeNode, isLast: boolean = false) => {
    const isSelected = node.version.id === selectedVersionId;
    const hasChildren = node.children.length > 0;

    return (
      <div key={node.version.id} className="relative">
        {/* Version Node */}
        <div className="flex items-start gap-4">
          {/* Branch Lines */}
          <div className="relative flex flex-col items-center pt-2">
            {/* Node Circle */}
            <div
              className={`
                w-6 h-6 rounded-full border-4 border-background z-10 flex items-center justify-center
                ${isSelected ? 'ring-2 ring-primary ring-offset-2' : ''}
                transition-all cursor-pointer
              `}
              style={{ backgroundColor: node.branchColor }}
              onClick={() => onVersionSelect(node.version.id)}
            >
              {node.isActive && <Eye className="w-3 h-3 text-white" />}
            </div>

            {/* Vertical Line (if has children) */}
            {hasChildren && (
              <div
                className="w-1 flex-1 min-h-[60px]"
                style={{ backgroundColor: node.branchColor }}
              />
            )}
          </div>

          {/* Version Card */}
          <div className="flex-1 mb-8">
            <div
              className={`
                p-4 rounded-lg border border-border cursor-pointer transition-all
                ${isSelected 
                  ? 'bg-accent/50 border-primary shadow-md' 
                  : 'bg-card hover:bg-accent/30'
                }
              `}
              onClick={() => onVersionSelect(node.version.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold">{node.version.name}</h3>
                    <Badge variant="outline" className="text-xs">
                      v{node.version.versionNumber}
                    </Badge>
                    {node.isActive && (
                      <Badge className="bg-primary text-primary-foreground text-xs">
                        Current
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm text-muted-foreground mb-2">
                    {node.version.description || 'No description'}
                  </p>

                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <GitCommit className="w-3 h-3" />
                      {formatBranchType(node.version.branchType)}
                    </div>
                    <div className="flex items-center gap-1">
                      {getStatusIcon(node.version.status)}
                      {node.version.status}
                    </div>
                    <div>
                      {format(new Date(node.version.createdAt), 'MMM d, yyyy')}
                    </div>
                  </div>

                  {/* File count & Comments */}
                  <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                    <span>{node.version.files.length} files</span>
                    <span>{node.version.totalComments} comments</span>
                    <span>{node.version.totalMarkers} markers</span>
                  </div>

                  {/* Changes summary */}
                  {node.version.changesSummary && (
                    <div className="mt-2 text-xs text-muted-foreground bg-accent/50 px-2 py-1 rounded">
                      {node.version.changesSummary}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Child Versions */}
            {hasChildren && (
              <div className="mt-4 ml-8 space-y-0">
                {node.children.map((child, idx) => 
                  renderTreeNode(child, idx === node.children.length - 1)
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="relative">
      {/* Legend */}
      <div className="mb-6 p-4 bg-accent/30 rounded-lg">
        <h3 className="font-medium mb-3 flex items-center gap-2">
          <GitBranch className="w-4 h-4" />
          Branch Types
        </h3>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-blue-500" />
            <span className="text-sm">Editor's Cut</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-purple-500" />
            <span className="text-sm">Producer's Cut</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-pink-500" />
            <span className="text-sm">Director's Cut</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-orange-500" />
            <span className="text-sm">Client Cut</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500" />
            <span className="text-sm">Final Cut</span>
          </div>
        </div>
      </div>

      {/* Version Tree */}
      <div className="space-y-0">
        {versionTree.length > 0 ? (
          versionTree.map((node, idx) => renderTreeNode(node, idx === versionTree.length - 1))
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <GitBranch className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No versions found</p>
          </div>
        )}
      </div>
    </div>
  );
}