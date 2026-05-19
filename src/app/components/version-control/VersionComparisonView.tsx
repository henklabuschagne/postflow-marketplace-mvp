import React, { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import { 
  ArrowRight, 
  Plus, 
  Minus, 
  FileVideo,
  MessageSquare,
  Bookmark,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Clock,
  AlertTriangle,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Filter,
  Layers,
  GitCompareArrows,
  Monitor,
  ListChecks,
} from 'lucide-react';
import { Asset, AssetVersion, AssetFile, TimelineChangeRegion } from '../../types/versionControl.types';
import { 
  getCommentsForVersion, 
  getMarkersForVersion,
  getTimelineChangeRegions,
} from '../../lib/versionControlMockData';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { format } from 'date-fns';

interface VersionComparisonViewProps {
  asset: Asset;
}

type CompareTab = 'changes' | 'timeline' | 'sidebyside';

/** Workflow metadata for display */
const WORKFLOW_CONFIG: Record<string, { label: string; color: string; bgColor: string; borderColor: string }> = {
  'editing':       { label: 'Editing',       color: '#3b82f6', bgColor: 'bg-blue-500/15',    borderColor: 'border-blue-500/40' },
  'color':         { label: 'Color',         color: '#a855f7', bgColor: 'bg-purple-500/15',  borderColor: 'border-purple-500/40' },
  'vfx':           { label: 'VFX',           color: '#ec4899', bgColor: 'bg-pink-500/15',    borderColor: 'border-pink-500/40' },
  'sound-design':  { label: 'Sound Design',  color: '#f97316', bgColor: 'bg-orange-500/15',  borderColor: 'border-orange-500/40' },
  'music':         { label: 'Music',         color: '#eab308', bgColor: 'bg-yellow-500/15',  borderColor: 'border-yellow-500/40' },
  'qc':            { label: 'QC',            color: '#14b8a6', bgColor: 'bg-teal-500/15',    borderColor: 'border-teal-500/40' },
  'subtitles':     { label: 'Subtitles',     color: '#6b7280', bgColor: 'bg-gray-500/15',    borderColor: 'border-gray-500/40' },
};

const getWorkflowConfig = (workflow: string) =>
  WORKFLOW_CONFIG[workflow] || { label: workflow, color: '#6b7280', bgColor: 'bg-gray-500/15', borderColor: 'border-gray-500/40' };

export function VersionComparisonView({ 
  asset 
}: VersionComparisonViewProps) {
  // ── Version selection (self-managed) ──────────────────────
  // Sort versions by creation date (newest first) for the dropdowns
  const sortedVersions = useMemo(() => {
    return [...asset.versions].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [asset.versions]);

  // Default: A = current version, B = the version right before current (or first non-current)
  const defaultVersionAId = asset.currentVersionId;
  const defaultVersionBId = useMemo(() => {
    // Find the parent of the current version, or the second version by date
    const current = asset.versions.find(v => v.id === asset.currentVersionId);
    if (current?.parentVersionId) return current.parentVersionId;
    const other = sortedVersions.find(v => v.id !== asset.currentVersionId);
    return other?.id || asset.currentVersionId;
  }, [asset, sortedVersions]);

  const [versionAId, setVersionAId] = useState<string>(defaultVersionAId);
  const [versionBId, setVersionBId] = useState<string>(defaultVersionBId);

  const versionA = useMemo(() => asset.versions.find(v => v.id === versionAId), [asset, versionAId]);
  const versionB = useMemo(() => asset.versions.find(v => v.id === versionBId), [asset, versionBId]);

  const [activeTab, setActiveTab] = useState<CompareTab>('sidebyside');
  const [enabledWorkflows, setEnabledWorkflows] = useState<Set<string>>(new Set());
  const [playheadPosition, setPlayheadPosition] = useState(0); // 0-1
  const [isPlaying, setIsPlaying] = useState(false);
  const [hoveredRegion, setHoveredRegion] = useState<TimelineChangeRegion | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<TimelineChangeRegion | null>(null);
  const animationRef = useRef<number | null>(null);
  const timelineRefA = useRef<HTMLDivElement>(null);
  const timelineRefB = useRef<HTMLDivElement>(null);

  // ── Data ──────────────────────────────────────────────────
  const changeRegions = useMemo(
    () => versionA && versionB ? getTimelineChangeRegions(versionA.id, versionB.id) : [],
    [versionA?.id, versionB?.id],
  );

  // Collect unique workflows from change regions
  const availableWorkflows = useMemo(() => {
    const wfs = new Set<string>();
    changeRegions.forEach(r => wfs.add(r.workflow));
    // Also pull from workflow stages
    versionA?.workflowStages.forEach(s => wfs.add(s.workflow));
    versionB?.workflowStages.forEach(s => wfs.add(s.workflow));
    return Array.from(wfs).sort();
  }, [changeRegions, versionA, versionB]);

  // Initialise enabled workflows to all
  useEffect(() => {
    setEnabledWorkflows(new Set(availableWorkflows));
  }, [availableWorkflows]);

  const filteredRegions = useMemo(
    () => changeRegions.filter(r => enabledWorkflows.has(r.workflow)),
    [changeRegions, enabledWorkflows],
  );

  const comparison = useMemo(() => {
    if (!versionA || !versionB) return { filesAdded: [], filesRemoved: [], filesModified: [], commentsAdded: 0, commentsResolved: 0, markersAdded: [], markersRemoved: [], workflowProgress: [], durationChange: undefined, significantEdits: [] };
    const filesA = new Set(versionA.files.map(f => f.id));
    const filesB = new Set(versionB.files.map(f => f.id));
    const filesAdded = versionB.files.filter(f => !filesA.has(f.id));
    const filesRemoved = versionA.files.filter(f => !filesB.has(f.id));
    const filesModified = versionB.files.filter(f => {
      if (!filesA.has(f.id)) return false;
      const fileA = versionA.files.find(fa => fa.id === f.id);
      return fileA && (fileA.size !== f.size || fileA.storageFileId !== f.storageFileId);
    });
    const commentsA = getCommentsForVersion(versionA.id);
    const commentsB = getCommentsForVersion(versionB.id);
    const commentsAdded = commentsB.length - commentsA.length;
    const commentsResolvedA = commentsA.filter(c => c.status === 'resolved').length;
    const commentsResolvedB = commentsB.filter(c => c.status === 'resolved').length;
    const commentsResolved = commentsResolvedB - commentsResolvedA;
    const markersA = getMarkersForVersion(versionA.id);
    const markersB = getMarkersForVersion(versionB.id);
    const markersAIds = new Set(markersA.map(m => m.id));
    const markersBIds = new Set(markersB.map(m => m.id));
    const markersAdded = markersB.filter(m => !markersAIds.has(m.id));
    const markersRemoved = markersA.filter(m => !markersBIds.has(m.id));
    const workflowProgress = versionA.workflowStages.map(stageA => {
      const stageB = versionB.workflowStages.find(s => s.workflow === stageA.workflow);
      return { workflow: stageA.workflow, statusA: stageA.status, statusB: stageB?.status || 'pending', changed: stageA.status !== stageB?.status };
    });
    // Add workflows only in B
    versionB.workflowStages.forEach(stageB => {
      if (!workflowProgress.find(wp => wp.workflow === stageB.workflow)) {
        workflowProgress.push({ workflow: stageB.workflow, statusA: 'n/a', statusB: stageB.status, changed: true });
      }
    });
    const durationA = versionA.files.find(f => f.type === 'video' || f.type === 'combined')?.duration;
    const durationB = versionB.files.find(f => f.type === 'video' || f.type === 'combined')?.duration;
    const durationChange = durationA && durationB ? durationB - durationA : undefined;
    return { filesAdded, filesRemoved, filesModified, commentsAdded, commentsResolved, markersAdded, markersRemoved, workflowProgress, durationChange, significantEdits: versionB.significantChanges || [] };
  }, [versionA, versionB]);

  // ── Playback ──────────────────────────────────────────────
  const playbackSpeed = 0.0003; // per frame ~60fps → full timeline in ~55 seconds
  const animate = useCallback(() => {
    setPlayheadPosition(prev => {
      const next = prev + playbackSpeed;
      if (next >= 1) { setIsPlaying(false); return 1; }
      return next;
    });
    animationRef.current = requestAnimationFrame(animate);
  }, []);

  useEffect(() => {
    if (isPlaying) {
      animationRef.current = requestAnimationFrame(animate);
    } else if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    return () => { if (animationRef.current) cancelAnimationFrame(animationRef.current); };
  }, [isPlaying, animate]);

  const toggleWorkflow = (wf: string) => {
    setEnabledWorkflows(prev => {
      const next = new Set(prev);
      if (next.has(wf)) next.delete(wf); else next.add(wf);
      return next;
    });
  };

  const toggleAllWorkflows = () => {
    if (enabledWorkflows.size === availableWorkflows.length) {
      setEnabledWorkflows(new Set());
    } else {
      setEnabledWorkflows(new Set(availableWorkflows));
    }
  };

  // ── Helpers ───────────────────────────────────────────────
  const durationA = versionA?.files.find(f => f.type === 'video' || f.type === 'combined')?.duration || 3600;
  const durationB = versionB?.files.find(f => f.type === 'video' || f.type === 'combined')?.duration || 3600;

  const positionToTimecode = (pos: number, duration: number) => {
    const totalSec = pos * duration;
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = Math.floor(totalSec % 60);
    const f = Math.floor((totalSec % 1) * 24);
    return `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}:${f.toString().padStart(2,'0')}`;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hours > 0) return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const getChangeColor = (type: string, opacity = 1) => {
    switch (type) {
      case 'addition': return `rgba(34, 197, 94, ${opacity})`;   // green
      case 'deletion': return `rgba(239, 68, 68, ${opacity})`;   // red
      case 'modification': return `rgba(59, 130, 246, ${opacity})`; // blue
      case 'edit': return `rgba(168, 85, 247, ${opacity})`;      // purple
      default: return `rgba(107, 114, 128, ${opacity})`;
    }
  };

  const getChangeTypeBadgeClass = (type: string) => {
    switch (type) {
      case 'addition': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
      case 'deletion': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
      case 'modification': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
      case 'edit': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  // Regions at current playhead
  const activeRegionsAtPlayhead = useMemo(
    () => filteredRegions.filter(r => playheadPosition >= r.startPosition && playheadPosition <= r.endPosition),
    [filteredRegions, playheadPosition],
  );

  // Click on timeline
  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    setPlayheadPosition(Math.max(0, Math.min(1, x)));
  };

  // ── Workflow filter bar (shared across tabs) ──────────────
  const renderWorkflowFilters = () => (
    <div className="flex items-center gap-2 px-6 py-3 border-b border-border bg-card/50">
      <Filter className="w-4 h-4 text-muted-foreground" />
      <span className="text-xs text-muted-foreground mr-1">Teams:</span>
      <button
        onClick={toggleAllWorkflows}
        className={`px-2 py-1 rounded text-xs transition-colors ${
          enabledWorkflows.size === availableWorkflows.length
            ? 'bg-foreground text-background'
            : 'bg-accent text-muted-foreground hover:bg-accent/80'
        }`}
      >
        All
      </button>
      {availableWorkflows.map(wf => {
        const cfg = getWorkflowConfig(wf);
        const active = enabledWorkflows.has(wf);
        return (
          <button
            key={wf}
            onClick={() => toggleWorkflow(wf)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs transition-all border ${
              active
                ? `${cfg.bgColor} ${cfg.borderColor}`
                : 'bg-accent/30 border-transparent text-muted-foreground opacity-50'
            }`}
          >
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: active ? cfg.color : '#9ca3af' }} />
            {cfg.label}
            {active ? <Eye className="w-3 h-3 ml-0.5" /> : <EyeOff className="w-3 h-3 ml-0.5" />}
          </button>
        );
      })}
    </div>
  );

  // ── Simulated frame preview for side-by-side ──────────────
  const renderFramePreview = (version: AssetVersion, side: 'a' | 'b') => {
    const duration = version.files.find(f => f.type === 'video' || f.type === 'combined')?.duration || 3600;
    const tc = positionToTimecode(playheadPosition, duration);
    const frame = Math.floor(playheadPosition * duration * 24);
    const isChanged = activeRegionsAtPlayhead.some(r => r.side === side || r.side === 'both');
    const relevantChanges = activeRegionsAtPlayhead.filter(r => r.side === side || r.side === 'both');

    // Generate a "frame" visual — use a gradient that changes subtly based on position
    const hue1 = side === 'a' ? 220 : 220;
    const hue2 = side === 'a' ? 240 : 250;
    const lightness = 12 + Math.sin(playheadPosition * Math.PI * 6) * 4;
    const saturation = 20 + Math.sin(playheadPosition * Math.PI * 3) * 10;

    return (
      <div className="flex-1 flex flex-col min-w-0">
        {/* Version label */}
        <div className="flex items-center justify-between px-3 py-2 bg-card border-b border-border">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">v{version.versionNumber}</Badge>
            <span className="text-sm truncate">{version.name}</span>
          </div>
          {version.id === asset.currentVersionId && (
            <Badge className="bg-primary text-primary-foreground text-xs">Current</Badge>
          )}
        </div>

        {/* Simulated video frame */}
        <div className="relative aspect-video bg-black overflow-hidden">
          {/* Simulated frame content */}
          <div 
            className="absolute inset-0 transition-all duration-150"
            style={{
              background: `linear-gradient(135deg, 
                hsl(${hue1}, ${saturation}%, ${lightness}%) 0%, 
                hsl(${hue2}, ${saturation + 5}%, ${lightness + 3}%) 50%,
                hsl(${hue1 + 10}, ${saturation - 5}%, ${lightness - 2}%) 100%)`,
            }}
          >
            {/* Simulated frame overlay elements */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-white/30 text-xs mb-1">{side === 'a' ? 'Version A' : 'Version B'} Preview</div>
                <div className="text-white/60 font-mono text-lg">{tc}</div>
                <div className="text-white/30 text-xs mt-1">Frame {frame.toLocaleString()}</div>
              </div>
            </div>

            {/* Simulated frame bars (to look like a real player) */}
            <div className="absolute top-3 left-3 right-3 flex items-center gap-2 text-xs text-white/40">
              <FileVideo className="w-3 h-3" />
              <span className="truncate">{version.files.find(f => f.type === 'video')?.name || 'No video file'}</span>
            </div>

            {/* Change highlight overlay */}
            {isChanged && (
              <div className="absolute inset-0 pointer-events-none">
                <div 
                  className="absolute inset-0 animate-pulse"
                  style={{ 
                    boxShadow: `inset 0 0 30px ${getChangeColor(relevantChanges[0]?.type || 'modification', 0.25)}`,
                    border: `2px solid ${getChangeColor(relevantChanges[0]?.type || 'modification', 0.5)}`,
                  }}
                />
                {/* Change badge */}
                <div className="absolute top-10 right-3">
                  {relevantChanges.map(change => (
                    <div 
                      key={change.id} 
                      className="mb-1 px-2 py-1 rounded text-xs backdrop-blur-sm"
                      style={{ 
                        backgroundColor: getChangeColor(change.type, 0.2),
                        color: 'white',
                        border: `1px solid ${getChangeColor(change.type, 0.4)}`,
                      }}
                    >
                      {getWorkflowConfig(change.workflow).label}: {change.type}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Resolution badge */}
          <div className="absolute bottom-3 right-3 text-xs text-white/40 font-mono">
            {version.files.find(f => f.type === 'video')?.resolution || 'N/A'}
          </div>
        </div>
      </div>
    );
  };

  // ── Timeline bar with change regions ──────────────────────
  const renderTimelineBar = (side: 'a' | 'b', label: string, ref: React.RefObject<HTMLDivElement | null>) => {
    const regions = filteredRegions.filter(r => r.side === side || r.side === 'both');
    
    return (
      <div className="mb-1">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs text-muted-foreground w-24 shrink-0">{label}</span>
          <div 
            ref={ref}
            className="flex-1 relative h-8 bg-accent/40 rounded cursor-pointer overflow-hidden group"
            onClick={handleTimelineClick}
          >
            {/* Change regions */}
            {regions.map(region => {
              const width = (region.endPosition - region.startPosition) * 100;
              const left = region.startPosition * 100;
              const isHovered = hoveredRegion?.id === region.id;
              const isSelected = selectedRegion?.id === region.id;
              const cfg = getWorkflowConfig(region.workflow);
              
              return (
                <div
                  key={region.id}
                  className={`absolute top-0 bottom-0 transition-all cursor-pointer ${isHovered || isSelected ? 'z-10' : ''}`}
                  style={{
                    left: `${left}%`,
                    width: `${Math.max(width, 0.5)}%`,
                    backgroundColor: getChangeColor(region.type, isHovered || isSelected ? 0.6 : 0.35),
                    borderLeft: `1px solid ${getChangeColor(region.type, 0.7)}`,
                    borderRight: `1px solid ${getChangeColor(region.type, 0.7)}`,
                  }}
                  onMouseEnter={() => setHoveredRegion(region)}
                  onMouseLeave={() => setHoveredRegion(null)}
                  onClick={(e) => { e.stopPropagation(); setSelectedRegion(region); setPlayheadPosition(region.startPosition); }}
                >
                  {/* Workflow color indicator strip */}
                  <div 
                    className="absolute top-0 left-0 right-0 h-1"
                    style={{ backgroundColor: cfg.color }}
                  />
                  {/* Label if wide enough */}
                  {width > 5 && (
                    <div className="absolute inset-0 flex items-center px-1 overflow-hidden">
                      <span className="text-[10px] text-foreground/70 truncate">{region.description}</span>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Playhead */}
            <div 
              className="absolute top-0 bottom-0 w-0.5 bg-foreground z-20 pointer-events-none"
              style={{ left: `${playheadPosition * 100}%` }}
            >
              <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-foreground rounded-full" />
            </div>

            {/* Time ticks */}
            {[0, 0.25, 0.5, 0.75, 1].map(pos => (
              <div 
                key={pos} 
                className="absolute top-0 bottom-0 w-px bg-border/30 pointer-events-none"
                style={{ left: `${pos * 100}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  // ── TAB: Changes (enhanced diff) ──────────────────────────
  const renderChangesTab = () => {
    const filteredSignificantEdits = comparison.significantEdits.filter(
      e => enabledWorkflows.has(e.workflow)
    );

    return (
      <div className="space-y-6 p-6 overflow-y-auto flex-1">
        {/* Version headers */}
        <div className="flex items-center gap-4">
          <div className="flex-1 p-4 bg-accent/30 rounded-lg">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline">v{versionA.versionNumber}</Badge>
              <span className="text-sm">{versionA.name}</span>
            </div>
            <p className="text-xs text-muted-foreground">{format(new Date(versionA.createdAt), 'MMM d, yyyy h:mm a')}</p>
          </div>
          <ArrowRight className="w-6 h-6 text-muted-foreground shrink-0" />
          <div className="flex-1 p-4 bg-accent/30 rounded-lg">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline">v{versionB.versionNumber}</Badge>
              <span className="text-sm">{versionB.name}</span>
            </div>
            <p className="text-xs text-muted-foreground">{format(new Date(versionB.createdAt), 'MMM d, yyyy h:mm a')}</p>
          </div>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-4 gap-3">
          <Card className="p-3 text-center">
            <div className="text-2xl mb-1">{filteredRegions.length}</div>
            <div className="text-xs text-muted-foreground">Change Regions</div>
          </Card>
          <Card className="p-3 text-center">
            <div className="text-2xl mb-1">
              {comparison.durationChange !== undefined 
                ? `${comparison.durationChange > 0 ? '+' : ''}${formatDuration(Math.abs(comparison.durationChange))}`
                : '—'}
            </div>
            <div className="text-xs text-muted-foreground">Duration Change</div>
          </Card>
          <Card className="p-3 text-center">
            <div className="text-2xl mb-1">{comparison.commentsAdded > 0 ? `+${comparison.commentsAdded}` : comparison.commentsAdded}</div>
            <div className="text-xs text-muted-foreground">Comments</div>
          </Card>
          <Card className="p-3 text-center">
            <div className="text-2xl mb-1">
              {comparison.filesAdded.length + comparison.filesRemoved.length + comparison.filesModified.length}
            </div>
            <div className="text-xs text-muted-foreground">File Changes</div>
          </Card>
        </div>

        {/* Workflow progress */}
        <Card className="p-4">
          <h3 className="text-sm mb-3 flex items-center gap-2">
            <Layers className="w-4 h-4" />
            Workflow Progress
          </h3>
          <div className="space-y-2">
            {comparison.workflowProgress
              .filter(wp => enabledWorkflows.has(wp.workflow))
              .map(wp => {
                const cfg = getWorkflowConfig(wp.workflow);
                return (
                  <div 
                    key={wp.workflow}
                    className={`flex items-center justify-between p-2 rounded ${wp.changed ? cfg.bgColor : 'bg-accent/30'}`}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cfg.color }} />
                      <span className="text-sm">{cfg.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">{wp.statusA}</Badge>
                      <ArrowRight className="w-3 h-3 text-muted-foreground" />
                      <Badge variant="outline" className={`text-xs ${
                        wp.statusB === 'completed' ? 'border-green-500 text-green-700 dark:text-green-400' 
                        : wp.statusB === 'in-progress' ? 'border-blue-500 text-blue-700 dark:text-blue-400'
                        : ''
                      }`}>
                        {wp.statusB}
                        {wp.statusB === 'completed' && <CheckCircle className="w-3 h-3 ml-1" />}
                      </Badge>
                    </div>
                  </div>
                );
              })}
          </div>
        </Card>

        {/* Change regions list */}
        <Card className="p-4">
          <h3 className="text-sm mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-500" />
            Change Regions ({filteredRegions.length})
          </h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {filteredRegions.sort((a, b) => a.startPosition - b.startPosition).map(region => {
              const cfg = getWorkflowConfig(region.workflow);
              return (
                <div 
                  key={region.id}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    selectedRegion?.id === region.id
                      ? `${cfg.bgColor} ${cfg.borderColor} border`
                      : 'bg-accent/20 border-transparent hover:bg-accent/40'
                  }`}
                  onClick={() => { setSelectedRegion(region); setPlayheadPosition(region.startPosition); }}
                >
                  <div className="flex items-start gap-2">
                    <div className={`px-2 py-0.5 rounded text-xs ${getChangeTypeBadgeClass(region.type)}`}>
                      {region.type}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm">{region.description}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span className="font-mono">{region.startTimecode} → {region.endTimecode}</span>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cfg.color }} />
                          {cfg.label}
                        </div>
                        <span>{region.changedByName}</span>
                        <Badge variant="outline" className="text-[10px] py-0">
                          {region.side === 'a' ? 'Removed' : region.side === 'b' ? 'Added' : 'Modified'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* File changes */}
        {(comparison.filesAdded.length > 0 || comparison.filesRemoved.length > 0 || comparison.filesModified.length > 0) && (
          <Card className="p-4">
            <h3 className="text-sm mb-3 flex items-center gap-2">
              <FileVideo className="w-4 h-4" />
              File Changes
            </h3>
            <div className="space-y-2">
              {comparison.filesAdded.map(f => (
                <div key={f.id} className="flex items-center gap-2 p-2 rounded bg-green-50 dark:bg-green-900/20 text-sm">
                  <Plus className="w-3 h-3 text-green-600" />
                  <span>{f.name}</span>
                  <span className="text-xs text-muted-foreground">{formatFileSize(f.size)}</span>
                </div>
              ))}
              {comparison.filesRemoved.map(f => (
                <div key={f.id} className="flex items-center gap-2 p-2 rounded bg-red-50 dark:bg-red-900/20 text-sm">
                  <Minus className="w-3 h-3 text-red-600" />
                  <span className="line-through">{f.name}</span>
                  <span className="text-xs text-muted-foreground">{formatFileSize(f.size)}</span>
                </div>
              ))}
              {comparison.filesModified.map(f => (
                <div key={f.id} className="flex items-center gap-2 p-2 rounded bg-blue-50 dark:bg-blue-900/20 text-sm">
                  <GitCompareArrows className="w-3 h-3 text-blue-600" />
                  <span>{f.name}</span>
                  <span className="text-xs text-muted-foreground">Updated</span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    );
  };

  // ── TAB: Timeline visual comparison ───────────────────────
  const renderTimelineTab = () => (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Dual timeline bars */}
      <div className="px-6 pt-4 pb-2">
        {renderTimelineBar('a', `v${versionA.versionNumber}`, timelineRefA)}
        {renderTimelineBar('b', `v${versionB.versionNumber}`, timelineRefB)}

        {/* Time axis */}
        <div className="flex items-center ml-[104px] mt-1">
          {[0, 0.25, 0.5, 0.75, 1].map(pos => (
            <div key={pos} className="text-[10px] text-muted-foreground" style={{ position: 'absolute', left: `calc(104px + ${pos * 100}% * (100% - 104px - 24px) / 100%)` }}>
              {/* We'll use a simpler inline flex approach */}
            </div>
          ))}
          <span className="text-[10px] text-muted-foreground">00:00:00</span>
          <span className="flex-1" />
          <span className="text-[10px] text-muted-foreground">{formatDuration(Math.max(durationA, durationB))}</span>
        </div>
      </div>

      {/* Transport controls */}
      <div className="flex items-center justify-center gap-3 px-6 py-3 border-b border-border">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPlayheadPosition(0)}>
          <SkipBack className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPlayheadPosition(Math.max(0, playheadPosition - 0.05))}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <Button 
          variant={isPlaying ? 'default' : 'outline'} 
          size="icon" 
          className="h-10 w-10"
          onClick={() => {
            if (playheadPosition >= 1) setPlayheadPosition(0);
            setIsPlaying(!isPlaying);
          }}
        >
          {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPlayheadPosition(Math.min(1, playheadPosition + 0.05))}>
          <ChevronRight className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPlayheadPosition(1)}>
          <SkipForward className="w-4 h-4" />
        </Button>
        <div className="ml-4 font-mono text-sm text-muted-foreground">
          {positionToTimecode(playheadPosition, Math.max(durationA, durationB))}
        </div>

        {/* Jump to prev/next change */}
        <div className="ml-4 flex items-center gap-1">
          <Button 
            variant="outline" size="sm"
            onClick={() => {
              const prev = filteredRegions
                .filter(r => r.startPosition < playheadPosition - 0.001)
                .sort((a, b) => b.startPosition - a.startPosition)[0];
              if (prev) { setPlayheadPosition(prev.startPosition); setSelectedRegion(prev); }
            }}
          >
            <ChevronLeft className="w-3 h-3 mr-1" />
            Prev Change
          </Button>
          <Button 
            variant="outline" size="sm"
            onClick={() => {
              const next = filteredRegions
                .filter(r => r.startPosition > playheadPosition + 0.001)
                .sort((a, b) => a.startPosition - b.startPosition)[0];
              if (next) { setPlayheadPosition(next.startPosition); setSelectedRegion(next); }
            }}
          >
            Next Change
            <ChevronRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
      </div>

      {/* Active changes at playhead + change list */}
      <div className="flex-1 overflow-y-auto p-6">
        {/* Active at playhead */}
        {activeRegionsAtPlayhead.length > 0 && (
          <div className="mb-6">
            <h4 className="text-xs text-muted-foreground mb-2">Active Changes at Playhead</h4>
            <div className="space-y-2">
              {activeRegionsAtPlayhead.map(region => {
                const cfg = getWorkflowConfig(region.workflow);
                return (
                  <div key={region.id} className={`p-3 rounded-lg ${cfg.bgColor} border ${cfg.borderColor}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <div className={`px-2 py-0.5 rounded text-xs ${getChangeTypeBadgeClass(region.type)}`}>{region.type}</div>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cfg.color }} />
                        <span className="text-xs">{cfg.label}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">by {region.changedByName}</span>
                    </div>
                    <p className="text-sm">{region.description}</p>
                    <p className="text-xs text-muted-foreground font-mono mt-1">{region.startTimecode} → {region.endTimecode}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Full change list */}
        <h4 className="text-xs text-muted-foreground mb-2">All Change Regions ({filteredRegions.length})</h4>
        <div className="space-y-1.5">
          {filteredRegions.sort((a, b) => a.startPosition - b.startPosition).map(region => {
            const cfg = getWorkflowConfig(region.workflow);
            const isActive = activeRegionsAtPlayhead.includes(region);
            return (
              <div 
                key={region.id}
                className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-all text-sm ${
                  isActive ? `${cfg.bgColor} ${cfg.borderColor} border` : 'hover:bg-accent/30 border border-transparent'
                }`}
                onClick={() => { setPlayheadPosition(region.startPosition); setSelectedRegion(region); }}
              >
                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cfg.color }} />
                <span className="font-mono text-xs text-muted-foreground w-28 shrink-0">{region.startTimecode}</span>
                <div className={`px-1.5 py-0.5 rounded text-[10px] ${getChangeTypeBadgeClass(region.type)}`}>{region.type}</div>
                <span className="truncate flex-1">{region.description}</span>
                <span className="text-xs text-muted-foreground shrink-0">{region.changedByName}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  // ── TAB: Side-by-side streaming comparison ────────────────
  const renderSideBySideTab = () => (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* Dual video preview */}
      <div className="flex gap-px bg-border">
        {renderFramePreview(versionA, 'a')}
        {renderFramePreview(versionB, 'b')}
      </div>

      {/* Unified timeline with both tracks */}
      <div className="px-6 pt-3 pb-1">
        {renderTimelineBar('a', `v${versionA.versionNumber}`, timelineRefA)}
        {renderTimelineBar('b', `v${versionB.versionNumber}`, timelineRefB)}
      </div>

      {/* Transport */}
      <div className="flex items-center justify-center gap-3 px-6 py-2 border-b border-border">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPlayheadPosition(0)}>
          <SkipBack className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPlayheadPosition(Math.max(0, playheadPosition - 0.01))}>
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <Button 
          variant={isPlaying ? 'default' : 'outline'} 
          size="icon" 
          className="h-9 w-9"
          onClick={() => {
            if (playheadPosition >= 1) setPlayheadPosition(0);
            setIsPlaying(!isPlaying);
          }}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPlayheadPosition(Math.min(1, playheadPosition + 0.01))}>
          <ChevronRight className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setPlayheadPosition(1)}>
          <SkipForward className="w-4 h-4" />
        </Button>
        <div className="ml-3 font-mono text-sm text-muted-foreground">
          {positionToTimecode(playheadPosition, Math.max(durationA, durationB))}
        </div>
        <div className="ml-2 flex items-center gap-1">
          <Button variant="outline" size="sm" onClick={() => {
            const prev = filteredRegions.filter(r => r.startPosition < playheadPosition - 0.001).sort((a, b) => b.startPosition - a.startPosition)[0];
            if (prev) { setPlayheadPosition(prev.startPosition); setSelectedRegion(prev); }
          }}>
            <ChevronLeft className="w-3 h-3 mr-0.5" /> Prev Change
          </Button>
          <Button variant="outline" size="sm" onClick={() => {
            const next = filteredRegions.filter(r => r.startPosition > playheadPosition + 0.001).sort((a, b) => a.startPosition - b.startPosition)[0];
            if (next) { setPlayheadPosition(next.startPosition); setSelectedRegion(next); }
          }}>
            Next Change <ChevronRight className="w-3 h-3 ml-0.5" />
          </Button>
        </div>
      </div>

      {/* Change details at current position */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeRegionsAtPlayhead.length > 0 ? (
          <div className="space-y-2">
            <h4 className="text-xs text-muted-foreground mb-1">Changes at Current Position</h4>
            {activeRegionsAtPlayhead.map(region => {
              const cfg = getWorkflowConfig(region.workflow);
              return (
                <div key={region.id} className={`p-3 rounded-lg ${cfg.bgColor} border ${cfg.borderColor}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className={`px-2 py-0.5 rounded text-xs ${getChangeTypeBadgeClass(region.type)}`}>{region.type}</div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cfg.color }} />
                      <span className="text-xs">{cfg.label}</span>
                    </div>
                    <Badge variant="outline" className="text-[10px] py-0">
                      {region.side === 'a' ? 'Only in A (removed)' : region.side === 'b' ? 'Only in B (added)' : 'Modified in both'}
                    </Badge>
                  </div>
                  <p className="text-sm">{region.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">by {region.changedByName} • {region.startTimecode} → {region.endTimecode}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            <div className="text-center">
              <Monitor className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p>No changes at current position</p>
              <p className="text-xs mt-1">Scrub the timeline or click "Next" to jump to the next change region</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  // ── Tooltip for hovered region ────────────────────────────
  const renderTooltip = () => {
    if (!hoveredRegion) return null;
    const cfg = getWorkflowConfig(hoveredRegion.workflow);
    return (
      <div className="fixed z-50 pointer-events-none" style={{ top: 0, left: 0, display: 'none' }}>
        {/* Tooltip rendered in-place via title attrs instead — avoids complexity */}
      </div>
    );
  };

  // ── Version selector helper ───────────────────────────────
  const formatBranchType = (branchType: string) =>
    branchType.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  // Reset playhead when versions change
  useEffect(() => {
    setPlayheadPosition(0);
    setIsPlaying(false);
    setSelectedRegion(null);
    setHoveredRegion(null);
  }, [versionAId, versionBId]);

  // Guard against missing versions (shouldn't happen but safety)
  if (!versionA || !versionB) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <p>Select two versions to compare</p>
      </div>
    );
  }

  // ── Version selector render ───────────────────────────────
  const renderVersionSelector = () => (
    <div className="flex items-center gap-3 px-6 py-3 border-b border-border bg-card">
      {/* Version A selector */}
      <div className="flex items-center gap-2 flex-1">
        <span className="text-xs text-muted-foreground shrink-0">Version A</span>
        <select
          value={versionAId}
          onChange={(e) => setVersionAId(e.target.value)}
          className="flex-1 h-9 px-3 rounded-md border border-border bg-background text-sm cursor-pointer hover:bg-accent/30 transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {sortedVersions.map(v => (
            <option key={v.id} value={v.id} disabled={v.id === versionBId}>
              v{v.versionNumber} — {v.name} ({formatBranchType(v.branchType)}) {v.id === asset.currentVersionId ? '★ Current' : ''}
            </option>
          ))}
        </select>
      </div>

      <ArrowRight className="w-5 h-5 text-muted-foreground shrink-0" />

      {/* Version B selector */}
      <div className="flex items-center gap-2 flex-1">
        <span className="text-xs text-muted-foreground shrink-0">Version B</span>
        <select
          value={versionBId}
          onChange={(e) => setVersionBId(e.target.value)}
          className="flex-1 h-9 px-3 rounded-md border border-border bg-background text-sm cursor-pointer hover:bg-accent/30 transition-colors focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {sortedVersions.map(v => (
            <option key={v.id} value={v.id} disabled={v.id === versionAId}>
              v{v.versionNumber} — {v.name} ({formatBranchType(v.branchType)}) {v.id === asset.currentVersionId ? '★ Current' : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Swap button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          const oldA = versionAId;
          setVersionAId(versionBId);
          setVersionBId(oldA);
        }}
        title="Swap versions"
      >
        <GitCompareArrows className="w-4 h-4" />
      </Button>
    </div>
  );

  return (
    <div className="flex flex-col h-full w-full min-w-0 bg-background">
      {/* Version selectors */}
      {renderVersionSelector()}

      {/* Tab bar */}
      <div className="flex items-center gap-1 px-6 py-2 border-b border-border bg-card">
        <Button
          variant={activeTab === 'sidebyside' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('sidebyside')}
        >
          <Monitor className="w-4 h-4 mr-2" />
          Side by Side
        </Button>
        <Button
          variant={activeTab === 'timeline' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('timeline')}
        >
          <GitCompareArrows className="w-4 h-4 mr-2" />
          Timeline
        </Button>
        <Button
          variant={activeTab === 'changes' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setActiveTab('changes')}
        >
          <ListChecks className="w-4 h-4 mr-2" />
          Changes
        </Button>

        <div className="flex-1" />

        {/* Summary badges */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">
            v{versionA.versionNumber} → v{versionB.versionNumber}
          </Badge>
          <span>{filteredRegions.length} changes</span>
          {enabledWorkflows.size < availableWorkflows.length && (
            <Badge variant="outline" className="text-orange-600 border-orange-400">
              {availableWorkflows.length - enabledWorkflows.size} teams hidden
            </Badge>
          )}
        </div>
      </div>

      {/* Workflow filters */}
      {renderWorkflowFilters()}

      {/* Tab content */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {activeTab === 'changes' && renderChangesTab()}
        {activeTab === 'timeline' && renderTimelineTab()}
        {activeTab === 'sidebyside' && renderSideBySideTab()}
      </div>
    </div>
  );
}