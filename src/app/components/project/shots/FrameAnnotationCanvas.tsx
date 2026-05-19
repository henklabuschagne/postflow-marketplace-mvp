/**
 * FrameAnnotationCanvas — Canvas-based drawing overlay for frame annotations.
 * Used in ShotDetailPanel's Comments tab.
 *
 * Tools: Freehand, Rectangle, Circle, Arrow, Text label
 * Output: data URL (PNG) attached to the comment
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '../../ui/button';
import {
  Pencil,
  Square,
  Circle as CircleIcon,
  ArrowUpRight,
  Type,
  Undo2,
  Trash2,
  Check,
  X,
  Palette,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────

type DrawTool = 'freehand' | 'rectangle' | 'circle' | 'arrow' | 'text';

interface Point {
  x: number;
  y: number;
}

interface DrawAction {
  tool: DrawTool;
  color: string;
  lineWidth: number;
  points?: Point[];  // freehand
  start?: Point;     // rect, circle, arrow
  end?: Point;       // rect, circle, arrow
  text?: string;     // text label
}

interface FrameAnnotationCanvasProps {
  /** Shot code for the frame label */
  shotCode: string;
  /** Background color placeholder for the frame */
  frameColor: string;
  /** Frame range for the label */
  frameStart: number;
  frameEnd: number;
  /** Called when the user saves the annotation */
  onSave: (dataUrl: string) => void;
  /** Called when the user cancels */
  onCancel: () => void;
}

const CANVAS_WIDTH = 480;
const CANVAS_HEIGHT = 270; // 16:9

const COLORS = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ffffff', '#000000'];
const LINE_WIDTHS = [2, 3, 5];

const TOOL_CONFIG: { tool: DrawTool; icon: React.ElementType; label: string }[] = [
  { tool: 'freehand',  icon: Pencil,       label: 'Draw' },
  { tool: 'rectangle', icon: Square,       label: 'Rect' },
  { tool: 'circle',    icon: CircleIcon,   label: 'Circle' },
  { tool: 'arrow',     icon: ArrowUpRight, label: 'Arrow' },
  { tool: 'text',      icon: Type,         label: 'Text' },
];

// ─── Component ───────────────────────────────────────────────────────

export function FrameAnnotationCanvas({
  shotCode,
  frameColor,
  frameStart,
  frameEnd,
  onSave,
  onCancel,
}: FrameAnnotationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);

  const [activeTool, setActiveTool] = useState<DrawTool>('freehand');
  const [activeColor, setActiveColor] = useState(COLORS[0]);
  const [activeLineWidth, setActiveLineWidth] = useState(LINE_WIDTHS[1]);
  const [actions, setActions] = useState<DrawAction[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);

  // ── Draw the base frame ─────────────────────────────

  const drawBaseFrame = useCallback((ctx: CanvasRenderingContext2D) => {
    // Fill with frame color placeholder
    ctx.fillStyle = frameColor;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Crosshatch pattern to indicate it's a placeholder
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    for (let i = -CANVAS_HEIGHT; i < CANVAS_WIDTH; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + CANVAS_HEIGHT, CANVAS_HEIGHT);
      ctx.stroke();
    }

    // Frame info label
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, CANVAS_HEIGHT - 28, CANVAS_WIDTH, 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`${shotCode}  |  Frames ${frameStart}–${frameEnd}`, 10, CANVAS_HEIGHT - 10);

    // Center cross
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(CANVAS_WIDTH / 2, 0);
    ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT);
    ctx.moveTo(0, CANVAS_HEIGHT / 2);
    ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT / 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }, [frameColor, shotCode, frameStart, frameEnd]);

  // ── Draw a single action ─────────────────────────────

  const drawAction = useCallback((ctx: CanvasRenderingContext2D, action: DrawAction) => {
    ctx.strokeStyle = action.color;
    ctx.fillStyle = action.color;
    ctx.lineWidth = action.lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (action.tool) {
      case 'freehand':
        if (!action.points || action.points.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(action.points[0].x, action.points[0].y);
        for (let i = 1; i < action.points.length; i++) {
          ctx.lineTo(action.points[i].x, action.points[i].y);
        }
        ctx.stroke();
        break;

      case 'rectangle':
        if (!action.start || !action.end) return;
        ctx.strokeRect(
          action.start.x, action.start.y,
          action.end.x - action.start.x, action.end.y - action.start.y
        );
        break;

      case 'circle': {
        if (!action.start || !action.end) return;
        const rx = Math.abs(action.end.x - action.start.x) / 2;
        const ry = Math.abs(action.end.y - action.start.y) / 2;
        const cx = (action.start.x + action.end.x) / 2;
        const cy = (action.start.y + action.end.y) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }

      case 'arrow': {
        if (!action.start || !action.end) return;
        const { start, end } = action;
        // Line
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        // Arrowhead
        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        const headLen = 12 + action.lineWidth * 2;
        ctx.beginPath();
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(
          end.x - headLen * Math.cos(angle - Math.PI / 6),
          end.y - headLen * Math.sin(angle - Math.PI / 6)
        );
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(
          end.x - headLen * Math.cos(angle + Math.PI / 6),
          end.y - headLen * Math.sin(angle + Math.PI / 6)
        );
        ctx.stroke();
        break;
      }

      case 'text':
        if (!action.start || !action.text) return;
        ctx.font = `${14 + action.lineWidth * 2}px system-ui, sans-serif`;
        // Text background
        const metrics = ctx.measureText(action.text);
        const textH = 14 + action.lineWidth * 2;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(
          action.start.x - 2,
          action.start.y - textH,
          metrics.width + 6,
          textH + 4
        );
        ctx.fillStyle = action.color;
        ctx.fillText(action.text, action.start.x, action.start.y);
        break;
    }
  }, []);

  // ── Redraw everything ─────────────────────────────────

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawBaseFrame(ctx);
    actions.forEach(a => drawAction(ctx, a));
  }, [actions, drawBaseFrame, drawAction]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  // ── Get canvas-relative position ──────────────────────

  const getCanvasPoint = useCallback((e: React.MouseEvent<HTMLCanvasElement>): Point => {
    const canvas = overlayRef.current || canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }, []);

  // ── Drawing handlers ──────────────────────────────────

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);

    if (activeTool === 'text') {
      const text = prompt('Enter annotation text:');
      if (text) {
        setActions(prev => [...prev, {
          tool: 'text',
          color: activeColor,
          lineWidth: activeLineWidth,
          start: pt,
          text,
        }]);
      }
      return;
    }

    setIsDrawing(true);
    if (activeTool === 'freehand') {
      setCurrentPoints([pt]);
    } else {
      setStartPoint(pt);
    }
  }, [activeTool, activeColor, activeLineWidth, getCanvasPoint]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const pt = getCanvasPoint(e);

    if (activeTool === 'freehand') {
      setCurrentPoints(prev => [...prev, pt]);

      // Draw live preview on overlay
      const overlay = overlayRef.current;
      if (!overlay) return;
      const ctx = overlay.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.strokeStyle = activeColor;
      ctx.lineWidth = activeLineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const pts = [...currentPoints, pt];
      if (pts.length > 1) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        pts.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.stroke();
      }
    } else if (startPoint) {
      // Shape preview on overlay
      const overlay = overlayRef.current;
      if (!overlay) return;
      const ctx = overlay.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      drawAction(ctx, {
        tool: activeTool,
        color: activeColor,
        lineWidth: activeLineWidth,
        start: startPoint,
        end: pt,
      });
    }
  }, [isDrawing, activeTool, activeColor, activeLineWidth, currentPoints, startPoint, getCanvasPoint, drawAction]);

  const handleMouseUp = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const pt = getCanvasPoint(e);
    setIsDrawing(false);

    // Clear overlay
    const overlay = overlayRef.current;
    if (overlay) {
      const ctx = overlay.getContext('2d');
      ctx?.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    if (activeTool === 'freehand') {
      const pts = [...currentPoints, pt];
      if (pts.length > 1) {
        setActions(prev => [...prev, {
          tool: 'freehand',
          color: activeColor,
          lineWidth: activeLineWidth,
          points: pts,
        }]);
      }
      setCurrentPoints([]);
    } else if (startPoint) {
      setActions(prev => [...prev, {
        tool: activeTool,
        color: activeColor,
        lineWidth: activeLineWidth,
        start: startPoint,
        end: pt,
      }]);
      setStartPoint(null);
    }
  }, [isDrawing, activeTool, activeColor, activeLineWidth, currentPoints, startPoint, getCanvasPoint]);

  // ── Undo / Clear ──────────────────────────────────────

  const handleUndo = () => {
    setActions(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setActions([]);
  };

  // ── Save ──────────────────────────────────────────────

  const handleSave = useCallback(() => {
    // Composite: base + all actions
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Redraw to make sure everything is current
    drawBaseFrame(ctx);
    actions.forEach(a => drawAction(ctx, a));

    const dataUrl = canvas.toDataURL('image/png');
    onSave(dataUrl);
  }, [actions, drawBaseFrame, drawAction, onSave]);

  return (
    <div className="space-y-3">
      {/* Canvas area */}
      <div className="relative border rounded-lg overflow-hidden bg-zinc-900" style={{ aspectRatio: '16/9' }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="absolute inset-0 w-full h-full"
        />
        <canvas
          ref={overlayRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="absolute inset-0 w-full h-full cursor-crosshair"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            if (isDrawing) {
              setIsDrawing(false);
              setCurrentPoints([]);
              setStartPoint(null);
              const overlay = overlayRef.current;
              if (overlay) {
                const ctx = overlay.getContext('2d');
                ctx?.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
              }
            }
          }}
        />
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-1 flex-wrap">
        {/* Drawing tools */}
        {TOOL_CONFIG.map(tc => {
          const Icon = tc.icon;
          return (
            <Button
              key={tc.tool}
              variant={activeTool === tc.tool ? 'default' : 'outline'}
              size="sm"
              className="h-7 text-[10px] px-2 gap-1"
              onClick={() => setActiveTool(tc.tool)}
              title={tc.label}
            >
              <Icon className="w-3 h-3" />
              {tc.label}
            </Button>
          );
        })}

        <div className="w-px h-5 bg-border mx-1" />

        {/* Color picker */}
        <div className="relative">
          <button
            className="w-7 h-7 rounded border border-border flex items-center justify-center"
            onClick={() => setShowColorPicker(!showColorPicker)}
            title="Color"
          >
            <div className="w-4 h-4 rounded-sm" style={{ backgroundColor: activeColor }} />
          </button>
          {showColorPicker && (
            <div className="absolute bottom-full mb-1 left-0 bg-popover border border-border rounded-lg shadow-lg p-2 flex gap-1 z-50">
              {COLORS.map(c => (
                <button
                  key={c}
                  className={`w-5 h-5 rounded-full border-2 transition-transform ${
                    c === activeColor ? 'border-primary scale-110' : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                  onClick={() => { setActiveColor(c); setShowColorPicker(false); }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Line width */}
        <div className="flex items-center gap-0.5">
          {LINE_WIDTHS.map(lw => (
            <button
              key={lw}
              className={`w-7 h-7 rounded border flex items-center justify-center transition-colors ${
                lw === activeLineWidth ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted/50'
              }`}
              onClick={() => setActiveLineWidth(lw)}
              title={`${lw}px`}
            >
              <div
                className="rounded-full"
                style={{
                  width: lw + 2,
                  height: lw + 2,
                  backgroundColor: activeColor,
                }}
              />
            </button>
          ))}
        </div>

        <div className="w-px h-5 bg-border mx-1" />

        {/* Undo / Clear */}
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-[10px] px-2"
          onClick={handleUndo}
          disabled={actions.length === 0}
          title="Undo"
        >
          <Undo2 className="w-3 h-3" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-[10px] px-2 text-destructive"
          onClick={handleClear}
          disabled={actions.length === 0}
          title="Clear all"
        >
          <Trash2 className="w-3 h-3" />
        </Button>

        {/* Spacer + Save/Cancel */}
        <div className="flex-1" />
        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={onCancel}>
          <X className="w-3 h-3 mr-1" />
          Cancel
        </Button>
        <Button size="sm" className="h-7 text-xs" onClick={handleSave} disabled={actions.length === 0}>
          <Check className="w-3 h-3 mr-1" />
          Attach Annotation
        </Button>
      </div>
    </div>
  );
}
