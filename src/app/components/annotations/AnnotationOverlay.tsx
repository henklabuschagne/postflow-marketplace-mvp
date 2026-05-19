/**
 * AnnotationOverlay — Canvas-based drawing tool for frame annotations.
 *
 * Renders over the video preview area in EnhancedTimeline, allowing users
 * to draw freehand strokes, arrows, rectangles, circles, and place text
 * directly on a frame. On save, captures a composite snapshot (frame + drawing)
 * and attaches it to a new comment via the API layer.
 *
 * Tools: freehand, arrow, rectangle, circle, text
 * Features: color picker, stroke width, undo/redo, clear
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import type { AnnotationStroke, CommentAnnotation } from '../../lib/appStore';
import {
  Pencil,
  ArrowUpRight,
  Square,
  Circle,
  Type,
  Undo2,
  Redo2,
  Trash2,
  X,
  Check,
  Minus,
  Plus,
  PenTool,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────────────────

type DrawingTool = AnnotationStroke['tool'];

interface AnnotationOverlayProps {
  /** Current frame timecode in seconds */
  frameTimeInSeconds: number;
  /** Formatted timecode string e.g. "00:04:22:15" */
  frameTimecode: string;
  /** Called when user saves; parent creates the comment */
  onSave: (annotation: CommentAnnotation, message: string) => void;
  /** Called when user cancels */
  onCancel: () => void;
  /** Optional existing strokes to render (for viewing an annotation) */
  existingStrokes?: AnnotationStroke[];
  /** If true, overlay is view-only (no drawing tools) */
  viewOnly?: boolean;
  /** Author name shown in view-only dismiss bar */
  viewAuthor?: string;
}

const TOOL_CONFIG: { id: DrawingTool; icon: typeof Pencil; label: string }[] = [
  { id: 'freehand', icon: Pencil, label: 'Freehand' },
  { id: 'arrow', icon: ArrowUpRight, label: 'Arrow' },
  { id: 'rectangle', icon: Square, label: 'Rectangle' },
  { id: 'circle', icon: Circle, label: 'Circle' },
  { id: 'text', icon: Type, label: 'Text' },
];

const COLOR_PALETTE = [
  '#EF4444', // red
  '#F59E0B', // amber
  '#22C55E', // green
  '#3B82F6', // blue
  '#8B5CF6', // violet
  '#EC4899', // pink
  '#FFFFFF', // white
  '#000000', // black
];

const STROKE_WIDTHS = [2, 3, 5, 8];

// ─── Drawing Helpers ────────────────────────────────────────────────

function renderStroke(
  ctx: CanvasRenderingContext2D,
  stroke: AnnotationStroke,
  w: number,
  h: number,
) {
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = stroke.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const pts = stroke.points.map(p => ({ x: p.x * w, y: p.y * h }));

  switch (stroke.tool) {
    case 'freehand': {
      if (pts.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
      break;
    }
    case 'arrow': {
      if (pts.length < 2) return;
      const start = pts[0];
      const end = pts[pts.length - 1];
      // Shaft
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      // Arrowhead
      const angle = Math.atan2(end.y - start.y, end.x - start.x);
      const headLen = 14 + stroke.width * 2;
      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(
        end.x - headLen * Math.cos(angle - Math.PI / 6),
        end.y - headLen * Math.sin(angle - Math.PI / 6),
      );
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(
        end.x - headLen * Math.cos(angle + Math.PI / 6),
        end.y - headLen * Math.sin(angle + Math.PI / 6),
      );
      ctx.stroke();
      break;
    }
    case 'rectangle': {
      if (pts.length < 2) return;
      const rx = Math.min(pts[0].x, pts[1].x);
      const ry = Math.min(pts[0].y, pts[1].y);
      const rw = Math.abs(pts[1].x - pts[0].x);
      const rh = Math.abs(pts[1].y - pts[0].y);
      ctx.strokeRect(rx, ry, rw, rh);
      break;
    }
    case 'circle': {
      if (pts.length < 2) return;
      const cx = (pts[0].x + pts[1].x) / 2;
      const cy = (pts[0].y + pts[1].y) / 2;
      const radiusX = Math.abs(pts[1].x - pts[0].x) / 2;
      const radiusY = Math.abs(pts[1].y - pts[0].y) / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radiusX, radiusY, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'text': {
      if (pts.length < 1 || !stroke.text) return;
      const fontSize = stroke.fontSize || 16;
      ctx.font = `${fontSize}px Inter, system-ui, sans-serif`;
      ctx.fillStyle = stroke.color;
      // Background pill
      const metrics = ctx.measureText(stroke.text);
      const pad = 4;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(
        pts[0].x - pad,
        pts[0].y - fontSize - pad,
        metrics.width + pad * 2,
        fontSize + pad * 2,
      );
      ctx.fillStyle = stroke.color;
      ctx.fillText(stroke.text, pts[0].x, pts[0].y);
      break;
    }
  }
}

function renderAllStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: AnnotationStroke[],
  w: number,
  h: number,
) {
  for (const stroke of strokes) {
    renderStroke(ctx, stroke, w, h);
  }
}

// ─── Component ─────────────────────────────────────────────────────

export function AnnotationOverlay({
  frameTimeInSeconds,
  frameTimecode,
  onSave,
  onCancel,
  existingStrokes,
  viewOnly = false,
  viewAuthor,
}: AnnotationOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Drawing state
  const [activeTool, setActiveTool] = useState<DrawingTool>('freehand');
  const [activeColor, setActiveColor] = useState('#EF4444');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [strokes, setStrokes] = useState<AnnotationStroke[]>(existingStrokes || []);
  const [undoneStrokes, setUndoneStrokes] = useState<AnnotationStroke[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<{ x: number; y: number }[]>([]);
  const [textInput, setTextInput] = useState('');
  const [textInputPos, setTextInputPos] = useState<{ x: number; y: number } | null>(null);
  const [message, setMessage] = useState('');

  // Canvas sizing
  const [canvasSize, setCanvasSize] = useState({ w: 960, h: 540 });

  // Resize observer
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const obs = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setCanvasSize({ w: Math.round(width), h: Math.round(height) });
        }
      }
    });
    obs.observe(container);
    return () => obs.disconnect();
  }, []);

  // Redraw on state changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasSize.w, canvasSize.h);
    renderAllStrokes(ctx, strokes, canvasSize.w, canvasSize.h);

    // Render in-progress stroke
    if (isDrawing && currentPoints.length > 0) {
      const tempStroke: AnnotationStroke = {
        id: 'temp',
        tool: activeTool,
        points: currentPoints,
        color: activeColor,
        width: strokeWidth,
      };
      renderStroke(ctx, tempStroke, canvasSize.w, canvasSize.h);
    }
  }, [strokes, isDrawing, currentPoints, canvasSize, activeTool, activeColor, strokeWidth]);

  // ─── Mouse handlers ──────────────────────────────────────────────

  const getRelativePos = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
      };
    },
    [],
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (viewOnly) return;
      const pos = getRelativePos(e);

      if (activeTool === 'text') {
        // Show text input at click position
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        setTextInputPos({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
        setTextInput('');
        return;
      }

      setIsDrawing(true);
      setCurrentPoints([pos]);
    },
    [activeTool, viewOnly, getRelativePos],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawing || viewOnly) return;
      const pos = getRelativePos(e);

      if (activeTool === 'freehand') {
        setCurrentPoints(prev => [...prev, pos]);
      } else {
        // For shape tools, keep first + last point
        setCurrentPoints(prev => [prev[0], pos]);
      }
    },
    [isDrawing, activeTool, viewOnly, getRelativePos],
  );

  const handleMouseUp = useCallback(() => {
    if (!isDrawing || viewOnly) return;
    setIsDrawing(false);

    if (currentPoints.length < 2 && activeTool !== 'text') {
      setCurrentPoints([]);
      return;
    }

    const newStroke: AnnotationStroke = {
      id: `s-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      tool: activeTool,
      points: [...currentPoints],
      color: activeColor,
      width: strokeWidth,
    };
    setStrokes(prev => [...prev, newStroke]);
    setUndoneStrokes([]);
    setCurrentPoints([]);
  }, [isDrawing, currentPoints, activeTool, activeColor, strokeWidth, viewOnly]);

  // ─── Text input commit ────────────────────────────────────────────

  const commitText = useCallback(() => {
    if (!textInput.trim() || !textInputPos) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    const newStroke: AnnotationStroke = {
      id: `s-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      tool: 'text',
      points: [{ x: textInputPos.x / rect.width, y: textInputPos.y / rect.height }],
      color: activeColor,
      width: strokeWidth,
      text: textInput,
      fontSize: 14 + strokeWidth * 2,
    };
    setStrokes(prev => [...prev, newStroke]);
    setUndoneStrokes([]);
    setTextInputPos(null);
    setTextInput('');
  }, [textInput, textInputPos, activeColor, strokeWidth]);

  // ─── Undo / Redo / Clear ──────────────────────────────────────────

  const undo = useCallback(() => {
    setStrokes(prev => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setUndoneStrokes(u => [...u, last]);
      return prev.slice(0, -1);
    });
  }, []);

  const redo = useCallback(() => {
    setUndoneStrokes(prev => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setStrokes(s => [...s, last]);
      return prev.slice(0, -1);
    });
  }, []);

  const clearAll = useCallback(() => {
    setUndoneStrokes([...strokes]);
    setStrokes([]);
  }, [strokes]);

  // ─── Save ─────────────────────────────────────────────────────────

  const handleSave = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || strokes.length === 0) return;

    // Create composite snapshot: frame bg + drawing
    const compositeCanvas = document.createElement('canvas');
    compositeCanvas.width = canvasSize.w;
    compositeCanvas.height = canvasSize.h;
    const compCtx = compositeCanvas.getContext('2d')!;

    // Draw a frame placeholder background
    const gradient = compCtx.createLinearGradient(0, 0, canvasSize.w, canvasSize.h);
    gradient.addColorStop(0, '#1f2937');
    gradient.addColorStop(1, '#111827');
    compCtx.fillStyle = gradient;
    compCtx.fillRect(0, 0, canvasSize.w, canvasSize.h);

    // Add frame info text
    compCtx.fillStyle = 'rgba(255,255,255,0.15)';
    compCtx.font = '20px Inter, system-ui, sans-serif';
    compCtx.fillText(`Frame @ ${frameTimecode}`, 20, 30);

    // Overlay the drawing strokes
    renderAllStrokes(compCtx, strokes, canvasSize.w, canvasSize.h);

    const snapshotDataUrl = compositeCanvas.toDataURL('image/png');

    // Also capture drawing-only (transparent bg)
    const drawingCanvas = document.createElement('canvas');
    drawingCanvas.width = canvasSize.w;
    drawingCanvas.height = canvasSize.h;
    const drawCtx = drawingCanvas.getContext('2d')!;
    renderAllStrokes(drawCtx, strokes, canvasSize.w, canvasSize.h);
    const drawingOnlyDataUrl = drawingCanvas.toDataURL('image/png');

    const annotation: CommentAnnotation = {
      snapshotDataUrl,
      drawingOnlyDataUrl,
      strokes,
      frameTimeInSeconds,
      canvasWidth: canvasSize.w,
      canvasHeight: canvasSize.h,
    };

    onSave(annotation, message);
  }, [strokes, canvasSize, frameTimeInSeconds, frameTimecode, message, onSave]);

  // ─── Keyboard shortcuts ───────────────────────────────────────────

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (viewOnly) {
        if (e.key === 'Escape') {
          onCancel();
        }
        return;
      }
      if (textInputPos) {
        if (e.key === 'Enter') {
          e.preventDefault();
          commitText();
        }
        if (e.key === 'Escape') {
          setTextInputPos(null);
          setTextInput('');
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [viewOnly, textInputPos, commitText, undo, redo, onCancel]);

  // ─── Render ───────────────────────────────────────────────────────

  return (
    <div className="absolute inset-0 z-40 flex flex-col">
      {/* Semi-transparent overlay with canvas */}
      <div
        ref={containerRef}
        className="relative flex-1"
      >
        <canvas
          ref={canvasRef}
          width={canvasSize.w}
          height={canvasSize.h}
          className="absolute inset-0 w-full h-full cursor-crosshair"
          style={{ touchAction: 'none' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
        />

        {/* Text input floating at click position */}
        {textInputPos && (
          <div
            className="absolute z-50"
            style={{ left: textInputPos.x, top: textInputPos.y }}
          >
            <div className="flex items-center gap-1 bg-black/80 rounded-md border border-white/20 p-1">
              <input
                autoFocus
                value={textInput}
                onChange={e => setTextInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitText();
                  }
                  if (e.key === 'Escape') {
                    setTextInputPos(null);
                    setTextInput('');
                  }
                  e.stopPropagation();
                }}
                className="bg-transparent text-white text-sm px-2 py-1 outline-none w-48"
                placeholder="Type annotation..."
                style={{ color: activeColor }}
              />
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 text-white hover:text-green-400"
                onClick={commitText}
              >
                <Check className="w-3.5 h-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 text-white hover:text-red-400"
                onClick={() => { setTextInputPos(null); setTextInput(''); }}
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}

        {/* Frame info badge */}
        <div className="absolute top-3 left-3 z-50">
          <Badge className="bg-black/70 text-white border-white/20 text-xs font-mono">
            {viewOnly ? 'Viewing' : 'Annotating'} @ {frameTimecode}
          </Badge>
        </div>
      </div>

      {/* View-only dismiss bar */}
      {viewOnly && (
        <div className="bg-gray-900/95 backdrop-blur-sm border-t border-white/10 px-4 py-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <PenTool className="w-4 h-4 text-amber-400" />
              <span className="text-sm text-white/80">
                {viewAuthor ? `${viewAuthor}'s annotation` : 'Frame annotation'} @ <span className="font-mono text-white">{frameTimecode}</span>
              </span>
              <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-[10px]">
                {existingStrokes?.length || 0} stroke{(existingStrokes?.length || 0) !== 1 ? 's' : ''}
              </Badge>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="text-white/60 hover:text-white"
              onClick={onCancel}
            >
              <X className="w-4 h-4 mr-1" />
              Close
            </Button>
          </div>
        </div>
      )}

      {/* Toolbar — only in edit mode */}
      {!viewOnly && (
        <div className="bg-gray-900/95 backdrop-blur-sm border-t border-white/10 px-4 py-3">
          <div className="flex items-center gap-4">
            {/* Drawing tools */}
            <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1">
              {TOOL_CONFIG.map(tool => {
                const Icon = tool.icon;
                const isActive = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    onClick={() => setActiveTool(tool.id)}
                    className={`
                      flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition-all
                      ${isActive
                        ? 'bg-white/20 text-white shadow-sm'
                        : 'text-white/60 hover:text-white hover:bg-white/10'
                      }
                    `}
                    title={tool.label}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="hidden sm:inline">{tool.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Divider */}
            <div className="w-px h-8 bg-white/10" />

            {/* Color palette */}
            <div className="flex items-center gap-1.5">
              {COLOR_PALETTE.map(color => (
                <button
                  key={color}
                  onClick={() => setActiveColor(color)}
                  className={`w-6 h-6 rounded-full border-2 transition-all ${
                    activeColor === color
                      ? 'border-white scale-110 shadow-lg'
                      : 'border-transparent hover:border-white/40'
                  }`}
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>

            {/* Divider */}
            <div className="w-px h-8 bg-white/10" />

            {/* Stroke width */}
            <div className="flex items-center gap-1">
              <Minus className="w-3 h-3 text-white/40" />
              {STROKE_WIDTHS.map(w => (
                <button
                  key={w}
                  onClick={() => setStrokeWidth(w)}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-all ${
                    strokeWidth === w
                      ? 'bg-white/20 text-white'
                      : 'text-white/50 hover:bg-white/10'
                  }`}
                  title={`${w}px`}
                >
                  <div
                    className="rounded-full"
                    style={{
                      width: w + 2,
                      height: w + 2,
                      backgroundColor: activeColor,
                    }}
                  />
                </button>
              ))}
              <Plus className="w-3 h-3 text-white/40" />
            </div>

            {/* Divider */}
            <div className="w-px h-8 bg-white/10" />

            {/* Undo / Redo / Clear */}
            <div className="flex items-center gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="text-white/60 hover:text-white h-8 w-8 p-0"
                onClick={undo}
                disabled={strokes.length === 0}
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-white/60 hover:text-white h-8 w-8 p-0"
                onClick={redo}
                disabled={undoneStrokes.length === 0}
                title="Redo (Ctrl+Shift+Z)"
              >
                <Redo2 className="w-4 h-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-white/60 hover:text-red-400 h-8 w-8 p-0"
                onClick={clearAll}
                disabled={strokes.length === 0}
                title="Clear all"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>

            {/* Spacer */}
            <div className="flex-1" />

            {/* Message input + actions */}
            <div className="flex items-center gap-2">
              <input
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Add a note about this annotation..."
                className="bg-white/10 text-white text-sm px-3 py-1.5 rounded-md border border-white/10 outline-none focus:border-white/30 w-64 placeholder-white/40"
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey && strokes.length > 0) {
                    e.preventDefault();
                    handleSave();
                  }
                  e.stopPropagation();
                }}
              />
              <Button
                size="sm"
                variant="ghost"
                className="text-white/60 hover:text-white"
                onClick={onCancel}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-primary hover:bg-primary/90 text-white"
                onClick={handleSave}
                disabled={strokes.length === 0}
              >
                <Check className="w-4 h-4 mr-1" />
                Save Annotation
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Annotation Thumbnail (for comment cards) ───────────────────────

interface AnnotationThumbnailProps {
  annotation: CommentAnnotation;
  onClick?: (e?: React.MouseEvent) => void;
  className?: string;
}

export function AnnotationThumbnail({
  annotation,
  onClick,
  className = '',
}: AnnotationThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Draw frame placeholder background
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#1f2937');
    gradient.addColorStop(1, '#111827');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Render the strokes
    renderAllStrokes(ctx, annotation.strokes, w, h);
  }, [annotation]);

  return (
    <div
      className={`relative group cursor-pointer rounded-md overflow-hidden border border-border/50 hover:border-primary/50 transition-all ${className}`}
      onClick={onClick}
    >
      <canvas
        ref={canvasRef}
        width={240}
        height={135}
        className="w-full h-auto"
      />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center">
        <Badge
          variant="outline"
          className="opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 text-white border-white/20 text-[10px]"
        >
          Jump to Frame
        </Badge>
      </div>
      {/* Annotation indicator */}
      <div className="absolute top-1 right-1">
        <div className="w-2 h-2 rounded-full bg-amber-400 shadow-sm" />
      </div>
    </div>
  );
}

// ─── Full-size Annotation Viewer Modal ──────────────────────────────

interface AnnotationViewerProps {
  annotation: CommentAnnotation;
  author: string;
  message: string;
  timecode: string;
  onClose: () => void;
}

export function AnnotationViewer({
  annotation,
  author,
  message,
  timecode,
  onClose,
}: AnnotationViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Frame bg
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#1f2937');
    gradient.addColorStop(1, '#111827');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Centre label
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.font = '18px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Frame @ ${timecode}`, w / 2, h / 2);
    ctx.textAlign = 'start';

    // Strokes
    renderAllStrokes(ctx, annotation.strokes, w, h);
  }, [annotation, timecode]);

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-8" onClick={onClose}>
      <div
        className="bg-card rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white text-xs">
              {author.split(' ').map(n => n[0]).join('')}
            </div>
            <div>
              <div className="text-sm">{author}</div>
              <div className="text-xs text-muted-foreground font-mono">@ {timecode}</div>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Canvas */}
        <div className="bg-black">
          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            className="w-full h-auto"
          />
        </div>

        {/* Message */}
        {message && (
          <div className="px-5 py-3 border-t border-border">
            <p className="text-sm">{message}</p>
          </div>
        )}
      </div>
    </div>
  );
}