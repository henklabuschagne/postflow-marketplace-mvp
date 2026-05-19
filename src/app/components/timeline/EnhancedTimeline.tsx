import { useState, useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { StoreComment } from '../../lib/appStore';
import { isApiError } from '../../lib/api/types';
import { MessageSquare, Scissors, Palette, Sparkles, Volume as VolumeIcon, Subtitles, Mic, Footprints, Music, CheckSquare, Package, Film, Lock, GitBranch, Flag, SkipBack, SkipForward, Pause, Play, VolumeX, Volume2, Maximize, ZoomOut, ZoomIn, Eye, EyeOff, Plus, PenTool } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';
import { useRBAC } from '../../hooks/useRBAC';
import { useAppStore } from '../../hooks/useAppStore';
import { Badge } from '../ui/badge';
import type { TimelineComment, TimelineMarker } from '../../lib/timelineMockData';
import { formatTimecode } from '../../lib/timelineMockData';
import type { CommentAnnotation } from '../../types/comment.types';
import { AnnotationOverlay } from '../annotations/AnnotationOverlay';
import { WorkflowComments } from '../workflow/WorkflowComments';
import { toast } from 'sonner@2.0.3';
import { canAccessWorkflow, type WorkflowType } from '../../lib/permissions';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { ExportDialog } from '../export/ExportDialog';

// Workflow configuration with colors and icons
const WORKFLOW_TABS = [
  { 
    id: 'all', 
    label: 'All', 
    icon: MessageSquare,
    color: 'text-slate-700 dark:text-slate-300',
    bgColor: 'bg-slate-100 dark:bg-slate-900/50',
    selectedBg: 'bg-slate-600 dark:bg-slate-500',
    hoverBg: 'rgba(100, 116, 139, 0.12)',
    borderColor: 'border-slate-300 dark:border-slate-700'
  },
  { 
    id: 'editing', 
    label: 'Editing', 
    icon: Scissors,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50 dark:bg-blue-950/30',
    selectedBg: 'bg-blue-600 dark:bg-blue-500',
    hoverBg: 'rgba(37, 99, 235, 0.12)',
    borderColor: 'border-blue-200 dark:border-blue-800'
  },
  { 
    id: 'color', 
    label: 'Color Grading', 
    icon: Palette,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50 dark:bg-purple-950/30',
    selectedBg: 'bg-purple-600 dark:bg-purple-500',
    hoverBg: 'rgba(147, 51, 234, 0.12)',
    borderColor: 'border-purple-200 dark:border-purple-800'
  },
  { 
    id: 'vfx', 
    label: 'VFX', 
    icon: Sparkles,
    color: 'text-pink-600',
    bgColor: 'bg-pink-50 dark:bg-pink-950/30',
    selectedBg: 'bg-pink-600 dark:bg-pink-500',
    hoverBg: 'rgba(219, 39, 119, 0.12)',
    borderColor: 'border-pink-200 dark:border-pink-800'
  },
  { 
    id: 'sound-design', 
    label: 'Sound Design', 
    icon: VolumeIcon,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50 dark:bg-orange-950/30',
    selectedBg: 'bg-orange-600 dark:bg-orange-500',
    hoverBg: 'rgba(234, 88, 12, 0.12)',
    borderColor: 'border-orange-200 dark:border-orange-800'
  },
  { 
    id: 'subtitles', 
    label: 'Subtitles', 
    icon: Subtitles,
    color: 'text-cyan-600',
    bgColor: 'bg-cyan-50 dark:bg-cyan-950/30',
    selectedBg: 'bg-cyan-600 dark:bg-cyan-500',
    hoverBg: 'rgba(8, 145, 178, 0.12)',
    borderColor: 'border-cyan-200 dark:border-cyan-800'
  },
  { 
    id: 'adr', 
    label: 'ADR', 
    icon: Mic,
    color: 'text-red-600',
    bgColor: 'bg-red-50 dark:bg-red-950/30',
    selectedBg: 'bg-red-600 dark:bg-red-500',
    hoverBg: 'rgba(220, 38, 38, 0.12)',
    borderColor: 'border-red-200 dark:border-red-800'
  },
  { 
    id: 'foley', 
    label: 'Foley', 
    icon: Footprints,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50 dark:bg-emerald-950/30',
    selectedBg: 'bg-emerald-600 dark:bg-emerald-500',
    hoverBg: 'rgba(5, 150, 105, 0.12)',
    borderColor: 'border-emerald-200 dark:border-emerald-800'
  },
  { 
    id: 'music', 
    label: 'Music Scoring', 
    icon: Music,
    color: 'text-violet-600',
    bgColor: 'bg-violet-50 dark:bg-violet-950/30',
    selectedBg: 'bg-violet-600 dark:bg-violet-500',
    hoverBg: 'rgba(124, 58, 237, 0.12)',
    borderColor: 'border-violet-200 dark:border-violet-800'
  },
  { 
    id: 'qc', 
    label: 'QC', 
    icon: CheckSquare,
    color: 'text-green-600',
    bgColor: 'bg-green-50 dark:bg-green-950/30',
    selectedBg: 'bg-green-600 dark:bg-green-500',
    hoverBg: 'rgba(22, 163, 74, 0.12)',
    borderColor: 'border-green-200 dark:border-green-800'
  },
  { 
    id: 'delivery', 
    label: 'Delivery', 
    icon: Package,
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50 dark:bg-indigo-950/30',
    selectedBg: 'bg-indigo-600 dark:bg-indigo-500',
    hoverBg: 'rgba(79, 70, 229, 0.12)',
    borderColor: 'border-indigo-200 dark:border-indigo-800'
  },
  { 
    id: 'producers', 
    label: 'Producers', 
    icon: Film,
    color: 'text-slate-600',
    bgColor: 'bg-slate-50 dark:bg-slate-950/30',
    selectedBg: 'bg-slate-600 dark:bg-slate-500',
    hoverBg: 'rgba(71, 85, 105, 0.12)',
    borderColor: 'border-slate-200 dark:border-slate-800'
  },
];

export function EnhancedTimeline({ deliverableId, initialWorkflowTab }: { deliverableId?: string; initialWorkflowTab?: string } = {}) {
  const { permissions } = usePermissions();
  const { user } = useAuth();
  const { ctx } = useRBAC();
  const { timelineData, actions } = useAppStore('timelineData', 'comments', 'workflowLocks');
  const { comments: storeComments } = useAppStore('comments');
  const { workflowLocks } = useAppStore('workflowLocks');
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  
  // Set default workflow based on user role
  const getDefaultWorkflow = () => {
    if (!user?.role) return 'all';
    
    const role = user.role.toLowerCase();
    
    // Admin and Producer default to ALL
    if (role === 'admin' || role === 'producer') return 'all';
    
    // Editor defaults to Editing
    if (role === 'editor') return 'editing';
    
    // Colorist defaults to Color Grading
    if (role === 'colorist') return 'color';
    
    // VFX Supervisor/Artist defaults to VFX
    if (role === 'vfx supervisor' || role === 'vfx artist') return 'vfx';
    
    // Sound Designer defaults to Sound Design
    if (role === 'sound designer') return 'sound-design';
    
    // Subtitle Editor defaults to Subtitles
    if (role === 'subtitle editor') return 'subtitles';
    
    // ADR Supervisor defaults to ADR
    if (role === 'adr supervisor') return 'adr';
    
    // Foley Artist defaults to Foley
    if (role === 'foley artist') return 'foley';
    
    // Music Composer defaults to Music
    if (role === 'music composer') return 'music';
    
    // QC Specialist defaults to QC
    if (role === 'qc specialist') return 'qc';
    
    // Delivery Manager defaults to Delivery
    if (role === 'delivery manager') return 'delivery';
    
    return 'all';
  };
  
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>(initialWorkflowTab || getDefaultWorkflow());
  const [showMarkers, setShowMarkers] = useState(true);
  const [showComments, setShowComments] = useState(true);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1); // 1 = 100%, 2 = 200%, etc.
  const [scrollPosition, setScrollPosition] = useState(0); // For horizontal scroll when zoomed
  const [newCommentTime, setNewCommentTime] = useState<number | null>(null);
  const [hoveredTime, setHoveredTime] = useState<number | null>(null);
  const [hoveredComment, setHoveredComment] = useState<TimelineComment | null>(null);
  const [hoveredMarker, setHoveredMarker] = useState<TimelineMarker | null>(null);
  const [hoveredAnnotation, setHoveredAnnotation] = useState<StoreComment | null>(null);
  const [commentTooltipPos, setCommentTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [markerTooltipPos, setMarkerTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [annotationTooltipPos, setAnnotationTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [selectedCommentId, setSelectedCommentId] = useState<string | null>(null);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [hoveredWorkflow, setHoveredWorkflow] = useState<string | null>(null);
  const [playheadFlash, setPlayheadFlash] = useState(false);
  const [isAnnotating, setIsAnnotating] = useState(false);
  const [viewingAnnotation, setViewingAnnotation] = useState<{ comment: StoreComment } | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);
  const timelineContainerRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Helper: clear all tooltip hover states at once. Prevents stale tooltips
  // when the cursor moves between different element types on the scrubber.
  const clearAllTooltips = useCallback(() => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    setHoveredComment(null);
    setCommentTooltipPos(null);
    setHoveredMarker(null);
    setMarkerTooltipPos(null);
    setHoveredAnnotation(null);
    setAnnotationTooltipPos(null);
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTime((prev) => {
          const next = prev + playbackSpeed * 0.1;
          if (next >= timelineData.duration) {
            setIsPlaying(false);
            return timelineData.duration;
          }
          return next;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [isPlaying, playbackSpeed, timelineData.duration]);

  // Cleanup hover timeout on unmount
  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  // ── Consume external timecode jump (e.g. from dashboard "View Comment") ──
  useEffect(() => {
    try {
      const raw = localStorage.getItem('postflow-jump-timecode');
      if (!raw) return;
      const { timecode, timestamp } = JSON.parse(raw);
      // Only consume if recent (within 15s)
      if (Date.now() - timestamp > 15000) return;
      localStorage.removeItem('postflow-jump-timecode');

      // Parse the timecode string to seconds
      let targetSeconds = 0;
      if (typeof timecode === 'string') {
        const parts = timecode.split(':').map(Number);
        if (parts.length === 4) {
          // HH:MM:SS:FF
          targetSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2] + parts[3] / (timelineData.fps || 24);
        } else if (parts.length === 3) {
          // HH:MM:SS or MM:SS:FF
          if (parts[0] > 59) {
            // Must be HH:MM:SS
            targetSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
          } else {
            targetSeconds = parts[0] * 60 + parts[1] + parts[2] / (timelineData.fps || 24);
          }
        } else if (parts.length === 2) {
          targetSeconds = parts[0] * 60 + parts[1];
        }
      } else if (typeof timecode === 'number') {
        targetSeconds = timecode;
      }

      if (targetSeconds > 0 && targetSeconds <= timelineData.duration) {
        setIsPlaying(false);
        setCurrentTime(targetSeconds);

        // Also scroll the timeline container to center on the jumped position
        if (timelineContainerRef.current && timelineRef.current) {
          const container = timelineContainerRef.current;
          const containerWidth = container.clientWidth;
          const contentWidth = timelineRef.current.clientWidth;
          const playheadPosition = (targetSeconds / timelineData.duration) * contentWidth;
          const scrollTo = playheadPosition - containerWidth / 2;
          container.scrollTo({
            left: Math.max(0, Math.min(scrollTo, contentWidth - containerWidth)),
            behavior: 'smooth',
          });
        }

        // Flash the playhead
        setPlayheadFlash(true);
        setTimeout(() => setPlayheadFlash(false), 800);
      }
    } catch { /* ignore */ }
  }, [timelineData.duration, timelineData.fps]);

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const time = percentage * timelineData.duration;
    setCurrentTime(time);
  };

  const handleTimelineHover = (e: React.MouseEvent<HTMLDivElement>) => {
    // Don't update hover time if we're hovering a comment or marker (prevents flicker from re-renders)
    if (hoveredComment || hoveredMarker || hoveredAnnotation) return;
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const time = percentage * timelineData.duration;
    setHoveredTime(time);
  };

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const skipBackward = () => {
    setCurrentTime(Math.max(0, currentTime - 5));
  };

  const skipForward = () => {
    setCurrentTime(Math.min(timelineData.duration, currentTime + 5));
  };

  const jumpToMarker = (timecode: number) => {
    setCurrentTime(timecode);
  };

  const addComment = (timecode: number) => {
    setNewCommentTime(timecode);
  };

  // Filter comments by selected workflow
  const filteredComments = timelineData.comments.filter(c => {
    if (selectedWorkflow === 'all') return true;
    return c.workflowType?.toLowerCase() === selectedWorkflow.toLowerCase() || 
           c.workflowType?.toLowerCase().includes(selectedWorkflow.toLowerCase());
  });

  // Filter markers by selected workflow
  const filteredMarkers = timelineData.markers.filter(m => {
    if (selectedWorkflow === 'all') return true;
    // Show producers markers to everyone when not in All view if they're general markers
    if (m.workflowType?.toLowerCase() === 'producers') return true;
    return m.workflowType?.toLowerCase() === selectedWorkflow.toLowerCase() ||
           m.workflowType?.toLowerCase().includes(selectedWorkflow.toLowerCase());
  });

  const currentProgress = (currentTime / timelineData.duration) * 100;

  // Determine current scene/marker context based on current time
  const getCurrentSceneContext = () => {
    // Find the most recent scene/chapter marker before currentTime
    const sceneMarkers = timelineData.markers
      .filter(m => m.type === 'scene' || m.type === 'chapter')
      .sort((a, b) => a.timecode - b.timecode);
    
    let currentScene: TimelineMarker | null = null;
    for (const marker of sceneMarkers) {
      if (marker.timecode <= currentTime) {
        currentScene = marker;
      } else {
        break;
      }
    }
    return currentScene;
  };

  const currentSceneContext = getCurrentSceneContext();

  // Get workflow label for display
  const getWorkflowLabel = (workflowId: string) => {
    const workflow = WORKFLOW_TABS.find(w => w.id === workflowId);
    return workflow ? workflow.label : workflowId;
  };

  // Handle comment click from sidebar
  const handleCommentClick = (comment: Comment) => {
    if (comment.timeInSeconds !== undefined) {
      // Pause playback so user can review the frame
      setIsPlaying(false);
      setCurrentTime(comment.timeInSeconds);
      setSelectedCommentId(comment.id);
      
      // If the comment has an annotation, show it on the video preview
      if (comment.annotation && comment.annotation.strokes.length > 0) {
        setViewingAnnotation({ comment });
        setIsAnnotating(false); // close drawing mode if open
      } else {
        setViewingAnnotation(null);
      }
      
      // Trigger playhead flash animation
      setPlayheadFlash(true);
      setTimeout(() => setPlayheadFlash(false), 800);
      
      // Scroll timeline to center on the jumped position
      if (timelineContainerRef.current && timelineRef.current) {
        const container = timelineContainerRef.current;
        const containerWidth = container.clientWidth;
        const contentWidth = timelineRef.current.clientWidth;
        const playheadPosition = (comment.timeInSeconds / timelineData.duration) * contentWidth;
        const scrollTo = playheadPosition - containerWidth / 2;
        container.scrollTo({
          left: Math.max(0, Math.min(scrollTo, contentWidth - containerWidth)),
          behavior: 'smooth',
        });
      }
    }
  };

  // Zoom functions
  const handleZoomIn = () => {
    setZoomLevel(prev => Math.min(prev + 0.5, 5)); // Max 5x zoom
  };

  const handleZoomOut = () => {
    setZoomLevel(prev => Math.max(prev - 0.5, 1)); // Min 1x zoom
  };

  const handleZoomReset = () => {
    setZoomLevel(1);
    setScrollPosition(0);
  };

  // Auto-scroll to keep playhead visible when zoomed
  useEffect(() => {
    if (zoomLevel > 1 && timelineContainerRef.current) {
      const container = timelineContainerRef.current;
      const containerWidth = container.clientWidth;
      const contentWidth = containerWidth * zoomLevel;
      const playheadPosition = (currentTime / timelineData.duration) * contentWidth;
      
      // Center playhead in view
      const scrollTo = playheadPosition - containerWidth / 2;
      container.scrollLeft = Math.max(0, Math.min(scrollTo, contentWidth - containerWidth));
    }
  }, [currentTime, zoomLevel, timelineData.duration]);

  // Cross-view sync: update workflow tab when prop changes after mount
  useEffect(() => {
    if (initialWorkflowTab && initialWorkflowTab !== selectedWorkflow) {
      setSelectedWorkflow(initialWorkflowTab);
    }
  }, [initialWorkflowTab]);

  // Annotation save handler
  const handleAnnotationSave = useCallback(async (annotation: CommentAnnotation, message: string) => {
    const tc = formatTimecode(currentTime, timelineData.fps);
    const result = await actions.addComment({
      deliverableId,
      author: user?.name || 'You',
      role: user?.role || 'Producer',
      message: message || `Frame annotation at ${tc}`,
      timestamp: 'Just now',
      timecode: tc,
      timeInSeconds: currentTime,
      workflowType: selectedWorkflow !== 'all' ? selectedWorkflow : undefined,
      annotation,
    });

    if (isApiError(result)) {
      toast.error('Failed to save annotation');
    } else {
      toast.success('Annotation saved as comment', { description: `Attached to frame @ ${tc}` });
      setSelectedCommentId(result.data.id);
      actions.addActivity({
        type: 'comment',
        title: 'Frame annotation',
        description: `Added annotation at ${tc}`,
        userId: 'current-user',
        userName: user?.name || 'You',
      });
    }
    setIsAnnotating(false);
  }, [currentTime, timelineData.fps, deliverableId, user, selectedWorkflow]);

  return (
    <div className="flex h-full bg-background w-full" data-enhanced-timeline>
      {/* Main Video and Timeline Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Workflow Tabs */}
        <div className="border-b border-border bg-card px-4 py-2">
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {WORKFLOW_TABS.filter(wf => {
              // "All" and "Producers" tabs always visible; others filtered by workflow access
              if (wf.id === 'all' || wf.id === 'producers') return true;
              if (!user) return false;
              return canAccessWorkflow(user, wf.id as WorkflowType);
            }).map(workflow => {
              const Icon = workflow.icon;
              const isSelected = selectedWorkflow === workflow.id;
              
              // Count comments for this workflow
              const workflowCommentCount = timelineData.comments.filter(c => 
                c.workflowType?.toLowerCase() === workflow.id.toLowerCase() || 
                c.workflowType?.toLowerCase().includes(workflow.id.toLowerCase())
              ).length;

              // Phase 5: Check if this workflow is locked
              const isWfLocked = deliverableId && workflow.id !== 'all' && workflow.id !== 'producers'
                ? workflowLocks.some(l => l.deliverableId === deliverableId && l.workflowType === workflow.id && l.isActive)
                : false;
              
              return (
                <button
                  key={workflow.id}
                  onClick={() => setSelectedWorkflow(workflow.id)}
                  onMouseEnter={() => setHoveredWorkflow(workflow.id)}
                  onMouseLeave={() => setHoveredWorkflow(null)}
                  className={`
                    flex items-center gap-1.5 px-3 py-1.5 rounded-md whitespace-nowrap transition-all
                    text-sm cursor-pointer
                    ${isSelected
                      ? `${workflow.selectedBg} text-white shadow-sm`
                      : `${workflow.color}`
                    }
                  `}
                  style={!isSelected ? {
                    backgroundColor: hoveredWorkflow === workflow.id ? workflow.hoverBg : 'transparent',
                  } : undefined}
                  title={isWfLocked ? `${workflow.label} is locked` : undefined}
                >
                  <Icon className="w-4 h-4" />
                  <span>{workflow.label}</span>
                  {isWfLocked && (
                    <Lock className={`w-3 h-3 ${isSelected ? 'text-white/70' : 'text-amber-500'}`} />
                  )}
                  {workflowCommentCount > 0 && (
                    <span className={`text-xs px-1.5 py-0.5 rounded-full min-w-[20px] text-center ${
                      isSelected 
                        ? 'bg-white/20 text-white' 
                        : 'bg-muted text-muted-foreground'
                    }`}>
                      {workflowCommentCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Top Bar with Version Info */}
        <div className="border-b border-border bg-card px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="text-sm">
                {timelineData.currentVersion.name}
              </Badge>
              <Badge variant="secondary">
                v{timelineData.currentVersion.versionNumber}
              </Badge>
              {/* Phase 5: Lock indicator for current workflow */}
              {deliverableId && selectedWorkflow !== 'all' && selectedWorkflow !== 'producers' &&
                workflowLocks.some(l => l.deliverableId === deliverableId && l.workflowType === selectedWorkflow && l.isActive) && (
                <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                  <Lock className="w-3 h-3 mr-1" />
                  {workflowLocks.find(l => l.deliverableId === deliverableId && l.workflowType === selectedWorkflow && l.isActive)?.reason === 'picture-lock'
                    ? 'Picture Lock'
                    : 'Locked'}
                </Badge>
              )}
              <span className="text-sm text-muted-foreground">
                {timelineData.resolution} • {timelineData.fps} fps
              </span>
            </div>
            <Button variant="outline" size="sm" onClick={() => toast.info('Compare Versions', { description: 'Use the Versions tab to compare file versions side by side.' })}>
              <GitBranch className="w-4 h-4 mr-2" />
              Compare Versions
            </Button>
          </div>
        </div>

        {/* Video Player */}
        <div className="flex-1 bg-black relative flex items-center justify-center overflow-hidden">
          {/* Mock Video Display - Fills entire area */}
          <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-950 to-black flex items-center justify-center p-8">
            <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center rounded-lg shadow-2xl">
              <div className="text-center text-white/50">
                <Film className="w-32 h-32 mx-auto mb-6" />
                <p className="text-2xl font-semibold">Video Preview</p>
                <p className="text-lg mt-4 font-mono">
                  {formatTimecode(currentTime, timelineData.fps)} / {formatTimecode(timelineData.duration, timelineData.fps)}
                </p>
                {currentSceneContext && (
                  <p className="text-sm mt-2 text-white/40">
                    <Flag className="w-3 h-3 inline-block mr-1 -mt-0.5" />
                    {currentSceneContext.label}
                    {currentSceneContext.description && (
                      <span className="text-white/25"> — {currentSceneContext.description}</span>
                    )}
                  </p>
                )}
                <p className="text-sm mt-2 text-white/30">
                  {timelineData.resolution} @ {timelineData.fps}fps
                </p>
              </div>
            </div>
          </div>

          {/* Annotation Overlay */}
          {isAnnotating && (
            <AnnotationOverlay
              frameTimeInSeconds={currentTime}
              frameTimecode={formatTimecode(currentTime, timelineData.fps)}
              onSave={handleAnnotationSave}
              onCancel={() => setIsAnnotating(false)}
            />
          )}

          {/* View-only Annotation Overlay — shown when clicking an annotated comment */}
          {!isAnnotating && viewingAnnotation?.comment.annotation && (
            <AnnotationOverlay
              frameTimeInSeconds={viewingAnnotation.comment.annotation.frameTimeInSeconds}
              frameTimecode={viewingAnnotation.comment.timecode || formatTimecode(viewingAnnotation.comment.annotation.frameTimeInSeconds, timelineData.fps)}
              onSave={() => {}}
              onCancel={() => setViewingAnnotation(null)}
              existingStrokes={viewingAnnotation.comment.annotation.strokes}
              viewOnly
              viewAuthor={viewingAnnotation.comment.author}
            />
          )}
        </div>

        {/* Playback Controls */}
        <div className="bg-card border-t border-border px-6 py-4">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="sm" onClick={skipBackward}>
              <SkipBack className="w-4 h-4" />
            </Button>
            <Button variant="default" size="lg" onClick={togglePlayPause}>
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
            </Button>
            <Button variant="outline" size="sm" onClick={skipForward}>
              <SkipForward className="w-4 h-4" />
            </Button>

            <div className="flex items-center gap-2 ml-6">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsMuted(!isMuted)}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </Button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  setVolume(parseFloat(e.target.value));
                  setIsMuted(false);
                }}
                className="w-24"
              />
            </div>

            <div className="flex items-center gap-2 ml-4">
              <span className="text-sm text-muted-foreground">Speed:</span>
              <select
                value={playbackSpeed}
                onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                className="px-3 py-1.5 rounded-md border border-border bg-background text-sm"
              >
                <option value="0.25">0.25x</option>
                <option value="0.5">0.5x</option>
                <option value="0.75">0.75x</option>
                <option value="1">1x</option>
                <option value="1.25">1.25x</option>
                <option value="1.5">1.5x</option>
                <option value="2">2x</option>
              </select>
            </div>

            <div className="ml-auto flex items-center gap-4">
              <div className="font-mono text-sm">
                {formatTimecode(currentTime, timelineData.fps)} / {formatTimecode(timelineData.duration, timelineData.fps)}
              </div>
              <Button variant="ghost" size="sm" onClick={() => {
                const el = document.querySelector('[data-enhanced-timeline]');
                if (el) {
                  if (document.fullscreenElement) {
                    document.exitFullscreen();
                  } else {
                    (el as HTMLElement).requestFullscreen().catch(() => toast.info('Fullscreen not supported'));
                  }
                }
              }}>
                <Maximize className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Timeline Scrubber with Comment Markers */}
        <div className="bg-card border-t border-border px-6 py-5">
          {/* Timeline Controls - Zoom and Visibility */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-muted-foreground">Timeline View:</span>
              
              {/* Zoom Controls */}
              <div className="flex items-center gap-1 border border-border rounded-md overflow-hidden">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleZoomOut}
                  disabled={zoomLevel <= 1}
                  className="rounded-none h-8 px-2 hover:bg-muted"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </Button>
                <button
                  onClick={handleZoomReset}
                  className="px-3 text-xs font-mono hover:bg-muted transition-colors h-8 min-w-[60px] border-x border-border"
                  title="Reset Zoom (Click)"
                >
                  {Math.round(zoomLevel * 100)}%
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleZoomIn}
                  disabled={zoomLevel >= 5}
                  className="rounded-none h-8 px-2 hover:bg-muted"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Comments Toggle + Add */}
              <div className="flex items-center rounded-md border border-border overflow-hidden">
                <Button
                  variant={showComments ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setShowComments(!showComments)}
                  className="h-8 rounded-none border-0"
                >
                  {showComments ? <Eye className="w-4 h-4 mr-2" /> : <EyeOff className="w-4 h-4 mr-2" />}
                  Comments
                </Button>
                {ctx.actions.canComment && (
                  <>
                    <div className="w-px h-5 bg-border" />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => addComment(currentTime)}
                      className="h-8 rounded-none border-0 px-2"
                      title="Add comment at current time"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </>
                )}
              </div>
              
              {/* Markers Toggle + Add */}
              <div className="flex items-center rounded-md border border-border overflow-hidden">
                <Button
                  variant={showMarkers ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setShowMarkers(!showMarkers)}
                  className="h-8 rounded-none border-0"
                >
                  <Flag className="w-4 h-4 mr-2" />
                  Markers
                </Button>
                <div className="w-px h-5 bg-border" />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {/* Add marker at current time */}}
                  className="h-8 rounded-none border-0 px-2"
                  title="Add marker at current time"
                >
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              
              {/* Annotations Toggle + Annotate */}
              <div className="flex items-center rounded-md border border-border overflow-hidden">
                <Button
                  variant={showAnnotations ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setShowAnnotations(!showAnnotations)}
                  className="h-8 rounded-none border-0"
                >
                  <PenTool className="w-4 h-4 mr-2" />
                  Annotations
                </Button>
                {ctx.actions.canComment && (
                  <>
                    <div className="w-px h-5 bg-border" />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setIsPlaying(false);
                        setIsAnnotating(true);
                        setViewingAnnotation(null);
                      }}
                      className="h-8 rounded-none border-0 px-2"
                      title="Draw annotation on current frame"
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Timeline Container with Zoom Support */}
          <div 
            ref={timelineContainerRef}
            className="relative overflow-x-auto overflow-y-visible"
            style={{
              scrollbarWidth: 'thin',
            }}
          >
            <div
              ref={timelineRef}
              className="relative h-24 bg-muted/50 rounded-lg cursor-pointer shadow-inner"
              style={{
                width: `${zoomLevel * 100}%`,
                minWidth: '100%',
              }}
              onClick={handleTimelineClick}
              onMouseMove={handleTimelineHover}
              onMouseLeave={() => {
                setHoveredTime(null);
                // Clear timeout to prevent state updates after leaving
                if (hoverTimeoutRef.current) {
                  clearTimeout(hoverTimeoutRef.current);
                  hoverTimeoutRef.current = null;
                }
                setHoveredComment(null);
                setCommentTooltipPos(null);
                setHoveredMarker(null);
                setMarkerTooltipPos(null);
                setHoveredAnnotation(null);
                setAnnotationTooltipPos(null);
              }}
            >
              {/* Waveform Background */}
              <div className="absolute inset-0 flex items-end gap-px px-1 rounded-lg overflow-hidden">
                {timelineData.waveformData?.map((amplitude, index) => (
                  <div
                    key={index}
                    className="flex-1 bg-primary/20 rounded-t-sm transition-colors hover:bg-primary/30"
                    style={{ height: `${amplitude * 100}%` }}
                  />
                ))}
              </div>

              {/* Comment Markers */}
              {showComments && filteredComments.map((comment) => {
                const position = (comment.timecode / timelineData.duration) * 100;
                const workflow = WORKFLOW_TABS.find(w => 
                  comment.workflowType?.toLowerCase().includes(w.id.toLowerCase())
                );
                const markerColor = workflow ? workflow.color.replace('text-', 'bg-') : 'bg-yellow-500';
                
                return (
                  <div
                    key={comment.id}
                    className="absolute top-0 bottom-0 cursor-pointer group z-20"
                    style={{ left: `${position}%`, padding: '0 6px', marginLeft: '-6px' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      jumpToMarker(comment.timecode);
                      setSelectedCommentId(comment.id);
                    }}
                    onMouseEnter={(event) => {
                      clearAllTooltips();
                      setHoveredComment(comment);
                      const target = event.currentTarget as HTMLElement;
                      const rect = target.getBoundingClientRect();
                      setCommentTooltipPos({ x: rect.left + rect.width / 2, y: rect.top });
                    }}
                    onMouseLeave={() => {
                      hoverTimeoutRef.current = setTimeout(() => {
                        setHoveredComment(null);
                        setCommentTooltipPos(null);
                      }, 150);
                    }}
                  >
                    {/* Thin solid line for comments - visual only */}
                    <div className={`w-0.5 h-full opacity-80 group-hover:opacity-100 group-hover:w-1 transition-all ${markerColor} shadow-sm pointer-events-none`} />
                  </div>
                );
              })}

              {/* Markers */}
              {showMarkers && filteredMarkers.map((marker) => {
                const position = (marker.timecode / timelineData.duration) * 100;
                return (
                  <div
                    key={marker.id}
                    className="absolute top-0 bottom-0 cursor-pointer group z-10"
                    style={{ left: `${position}%`, padding: '0 6px', marginLeft: '-6px' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      jumpToMarker(marker.timecode);
                    }}
                    onMouseEnter={(event) => {
                      clearAllTooltips();
                      setHoveredMarker(marker);
                      const target = event.currentTarget as HTMLElement;
                      const rect = target.getBoundingClientRect();
                      setMarkerTooltipPos({ x: rect.left + rect.width / 2, y: rect.top });
                    }}
                    onMouseLeave={() => {
                      hoverTimeoutRef.current = setTimeout(() => {
                        setHoveredMarker(null);
                        setMarkerTooltipPos(null);
                      }, 150);
                    }}
                  >
                    {/* Thicker dashed line for markers with flag icon on top - visual only */}
                    <div className="relative h-full flex flex-col items-center pointer-events-none">
                      {/* Flag icon at top */}
                      <div 
                        className="absolute -top-2 transform -translate-x-1/2 opacity-70 group-hover:opacity-100 transition-all group-hover:scale-110"
                        style={{ color: marker.color }}
                      >
                        <Flag className="w-3.5 h-3.5 fill-current" />
                      </div>
                      {/* Dashed line */}
                      <div
                        className="w-1 h-full opacity-50 group-hover:opacity-90 transition-all"
                        style={{ 
                          background: `repeating-linear-gradient(to bottom, ${marker.color} 0px, ${marker.color} 6px, transparent 6px, transparent 10px)`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}

              {/* Annotation Markers — full-height amber dashed lines for annotated store comments */}
              {showAnnotations && storeComments
                .filter(c => c.annotation && c.annotation.strokes.length > 0 && c.timeInSeconds != null)
                .map(c => {
                  const position = ((c.timeInSeconds!) / timelineData.duration) * 100;
                  if (position < 0 || position > 100) return null;
                  const isViewing = viewingAnnotation?.comment.id === c.id;
                  return (
                    <div
                      key={`annot-${c.id}`}
                      className={`absolute top-0 bottom-0 cursor-pointer group z-20`}
                      style={{ left: `${position}%`, padding: '0 6px', marginLeft: '-6px' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCommentClick(c);
                      }}
                      onMouseEnter={(event) => {
                        clearAllTooltips();
                        setHoveredAnnotation(c);
                        const target = event.currentTarget as HTMLElement;
                        const rect = target.getBoundingClientRect();
                        setAnnotationTooltipPos({ x: rect.left + rect.width / 2, y: rect.top });
                      }}
                      onMouseLeave={() => {
                        hoverTimeoutRef.current = setTimeout(() => {
                          setHoveredAnnotation(null);
                          setAnnotationTooltipPos(null);
                        }, 150);
                      }}
                    >
                      {/* Dashed amber line with PenTool icon on top — mirrors marker pattern */}
                      <div className="relative h-full flex flex-col items-center pointer-events-none">
                        {/* PenTool icon at top */}
                        <div
                          className={`absolute -top-2 transform -translate-x-1/2 transition-all ${
                            isViewing
                              ? 'opacity-100 scale-110 text-amber-400'
                              : 'opacity-70 group-hover:opacity-100 group-hover:scale-110 text-amber-500'
                          }`}
                        >
                          <PenTool className="w-3.5 h-3.5" />
                        </div>
                        {/* Dotted amber line — short 2px dots with wider gaps to distinguish from marker dashes */}
                        <div
                          className={`rounded-full h-full transition-all ${
                            isViewing
                              ? 'w-1.5 opacity-90'
                              : 'w-1 opacity-50 group-hover:opacity-90 group-hover:w-1.5'
                          }`}
                          style={{
                            background: `repeating-linear-gradient(to bottom, #f59e0b 0px, #f59e0b 2px, transparent 2px, transparent 8px)`,
                            filter: isViewing ? 'drop-shadow(0 0 3px rgba(245,158,11,0.6))' : undefined,
                          }}
                        />
                        {/* Soft glow behind the dotted line */}
                        <div
                          className={`absolute inset-0 rounded-full transition-opacity ${
                            isViewing
                              ? 'opacity-40'
                              : 'opacity-0 group-hover:opacity-30'
                          }`}
                          style={{
                            background: 'radial-gradient(ellipse at center, rgba(245,158,11,0.5) 0%, transparent 70%)',
                            width: '8px',
                            marginLeft: '-3px',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}

              {/* Progress Bar */}
              <div
                className="absolute top-0 bottom-0 bg-primary/20 pointer-events-none rounded-l-lg"
                style={{ width: `${currentProgress}%` }}
              />

              {/* Playhead */}
              <div
                className={`absolute top-0 bottom-0 w-1 bg-primary pointer-events-none shadow-lg z-30 transition-all ${
                  playheadFlash ? 'w-2' : ''
                }`}
                style={{ left: `${currentProgress}%` }}
              >
                <div className={`absolute -top-3 left-1/2 transform -translate-x-1/2 bg-primary rounded-full shadow-lg border-2 border-white transition-all ${
                  playheadFlash ? 'w-6 h-6 -top-4' : 'w-4 h-4'
                }`} />
                <div className={`absolute left-1/2 transform -translate-x-1/2 bg-primary rounded-full shadow-lg border-2 border-white transition-all ${
                  playheadFlash ? 'w-6 h-6 -bottom-4' : 'w-4 h-4 -bottom-3'
                }`} />
                {/* Flash glow ring */}
                {playheadFlash && (
                  <div
                    className="absolute inset-0 -inset-x-3 bg-primary/30 rounded-lg pointer-events-none animate-pulse"
                  />
                )}
              </div>

              {/* Hover Preview */}
              {hoveredTime !== null && !hoveredComment && !hoveredMarker && !hoveredAnnotation && (
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white/60 pointer-events-none z-10"
                  style={{ left: `${(hoveredTime / timelineData.duration) * 100}%` }}
                >
                  <div className="absolute -top-10 left-1/2 transform -translate-x-1/2 bg-black text-white text-xs px-3 py-1.5 rounded shadow-lg whitespace-nowrap font-mono">
                    {formatTimecode(hoveredTime, timelineData.fps)}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Comments Sidebar */}
      <aside className="w-96 border-l border-border bg-card flex flex-col">
        {/* Workflow Comments Component - Now handles its own header */}
        <div className="flex-1 overflow-hidden">
          <WorkflowComments 
            workflowName={getWorkflowLabel(selectedWorkflow)} 
            workflowId={selectedWorkflow}
            selectedCommentId={selectedCommentId}
            onCommentClick={handleCommentClick}
            deliverableId={deliverableId}
          />
        </div>
      </aside>
      
      {/* Tooltips Portal - Rendered outside overflow containers */}
      {(hoveredComment && commentTooltipPos) && createPortal(
        <div 
          className="fixed z-[9999] pointer-events-none"
          style={{
            left: `${Math.max(16, Math.min(commentTooltipPos.x - 150, window.innerWidth - 316))}px`,
            top: `${commentTooltipPos.y - 120}px`,
          }}
        >
          {(() => {
            const workflow = WORKFLOW_TABS.find(w => 
              hoveredComment.workflowType?.toLowerCase().includes(w.id.toLowerCase())
            );
            return (
              <Card className="p-3 shadow-xl min-w-[250px] max-w-[300px] bg-white dark:bg-slate-900 border-2" style={{ borderColor: workflow ? workflow.color.replace('text-', '') : '#eab308' }}>
                <div className="flex items-start gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                    {hoveredComment.userName.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm">{hoveredComment.userName}</div>
                    <div className={`text-xs ${workflow?.color || 'text-yellow-600'}`}>
                      💬 {hoveredComment.workflowType}
                    </div>
                  </div>
                  {hoveredComment.resolved && (
                    <Badge variant="outline" className="text-xs bg-green-500/10 text-green-600">✓</Badge>
                  )}
                </div>
                <p className="text-sm mb-2">{hoveredComment.content}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono">{formatTimecode(hoveredComment.timecode, timelineData.fps)}</span>
                  <span>{new Date(hoveredComment.timestamp).toLocaleDateString()}</span>
                </div>
              </Card>
            );
          })()}
        </div>,
        document.body
      )}
      
      {/* Marker Tooltip Portal */}
      {(hoveredMarker && markerTooltipPos) && createPortal(
        <div 
          className="fixed z-[9999] pointer-events-none"
          style={{
            left: `${Math.max(16, Math.min(markerTooltipPos.x - 100, window.innerWidth - 216))}px`,
            // If comment tooltip is also showing, position marker tooltip lower to avoid overlap
            top: `${markerTooltipPos.y - (hoveredComment && commentTooltipPos ? 200 : 80)}px`,
          }}
        >
          <div className="bg-black/95 text-white text-xs px-3 py-2 rounded-md whitespace-nowrap shadow-xl border border-white/10">
            <div className="flex items-center gap-1.5 mb-0.5">
              <Flag className="w-3 h-3" />
              <span className="font-semibold">{hoveredMarker.label}</span>
            </div>
            {hoveredMarker.description && (
              <div className="text-white/70 text-[10px]">{hoveredMarker.description}</div>
            )}
            <div className="text-white/50 text-[10px] mt-1 font-mono">
              {formatTimecode(hoveredMarker.timecode, timelineData.fps)}
            </div>
          </div>
        </div>,
        document.body
      )}
      
      {/* Annotation Tooltip Portal */}
      {(hoveredAnnotation && annotationTooltipPos) && createPortal(
        <div 
          className="fixed z-[9999] pointer-events-none"
          style={{
            left: `${Math.max(16, Math.min(annotationTooltipPos.x - 150, window.innerWidth - 316))}px`,
            top: `${annotationTooltipPos.y - 130}px`,
          }}
        >
          {(() => {
            const workflow = WORKFLOW_TABS.find(w =>
              hoveredAnnotation.workflowType?.toLowerCase().includes(w.id.toLowerCase())
            );
            const strokeCount = hoveredAnnotation.annotation?.strokes.length || 0;
            return (
              <Card className="p-3 shadow-xl min-w-[250px] max-w-[300px] bg-white dark:bg-slate-900 border-2 border-amber-400">
                <div className="flex items-start gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                    {hoveredAnnotation.author.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-sm">{hoveredAnnotation.author}</div>
                    <div className="text-xs text-amber-600 flex items-center gap-1">
                      <PenTool className="w-3 h-3" />
                      Frame Annotation
                      {workflow && <span className="text-muted-foreground">· {workflow.label}</span>}
                    </div>
                  </div>
                  {hoveredAnnotation.resolved && (
                    <Badge variant="outline" className="text-xs bg-green-500/10 text-green-600">✓</Badge>
                  )}
                </div>
                <p className="text-sm mb-2">{hoveredAnnotation.message}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono">{hoveredAnnotation.timecode || (hoveredAnnotation.timeInSeconds != null ? formatTimecode(hoveredAnnotation.timeInSeconds, timelineData.fps) : '')}</span>
                  <span className="text-amber-500">{strokeCount} stroke{strokeCount !== 1 ? 's' : ''}</span>
                </div>
              </Card>
            );
          })()}
        </div>,
        document.body
      )}
      
      {/* Export Dialog */}
      {showExportDialog && (
        <ExportDialog
          onClose={() => setShowExportDialog(false)}
          timelineData={timelineData}
        />
      )}
    </div>
  );
}