/**
 * WorkflowStateGraphEditor — Phase 3
 *
 * Visual editor for creating / editing workflow template state machines.
 * Shows states as draggable nodes and transitions as directed edges.
 * Supports adding/removing states and transitions, editing state properties,
 * and previewing the template before saving.
 */

import { useState, useCallback, useMemo } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import {
  Plus, Trash2, ArrowRight, Save, X,
  Circle, CheckCircle2, AlertCircle,
  Zap, Shield, ClipboardCheck, Eye, Link2,
} from 'lucide-react';
import type {
  WorkflowStateDefinition,
  WorkflowTransitionRule,
  WorkflowStateCategory,
} from '../../types/workflowTemplate.types';

// ─── Constants ──────────────────────────────────────────────────────

const CATEGORY_OPTIONS: { value: WorkflowStateCategory; label: string; icon: React.ReactNode; color: string }[] = [
  { value: 'initial',  label: 'Initial',  icon: <Circle className="w-3 h-3" />,        color: '#6b7280' },
  { value: 'active',   label: 'Active',   icon: <Zap className="w-3 h-3" />,           color: '#3b82f6' },
  { value: 'review',   label: 'Review',   icon: <Eye className="w-3 h-3" />,           color: '#f59e0b' },
  { value: 'terminal', label: 'Terminal', icon: <CheckCircle2 className="w-3 h-3" />, color: '#10b981' },
  { value: 'blocked',  label: 'Blocked',  icon: <AlertCircle className="w-3 h-3" />,  color: '#ef4444' },
];

const PRESET_COLORS = [
  '#6b7280', '#3b82f6', '#8b5cf6', '#06b6d4', '#10b981',
  '#84cc16', '#f59e0b', '#f97316', '#ef4444', '#ec4899',
];

// ─── Types ──────────────────────────────────────────────────────────

export interface WorkflowStateGraphEditorProps {
  initialStates?: WorkflowStateDefinition[];
  initialTransitions?: WorkflowTransitionRule[];
  templateName?: string;
  workflowType?: string;
  onSave: (data: {
    name: string;
    workflowType: string;
    description: string;
    states: Omit<WorkflowStateDefinition, 'id'>[];
    transitions: Omit<WorkflowTransitionRule, 'id'>[];
  }) => void;
  onCancel: () => void;
  isEditing?: boolean;
}

// ─── Editor State Types ─────────────────────────────────────────────

interface EditorState {
  id: string;
  name: string;
  label: string;
  color: string;
  category: WorkflowStateCategory;
  isInitialState: boolean;
  isTerminalState: boolean;
}

interface EditorTransition {
  id: string;
  fromStateId: string;
  toStateId: string;
  requiredRole: string[];
  requiresApproval: boolean;
  autoCreateTask: boolean;
}

let _idSeq = 0;
function tempId(): string { return `tmp-${Date.now()}-${++_idSeq}`; }

// ─── State Node ─────────────────────────────────────────────────────

function StateNode({
  state,
  isSelected,
  isLinkSource,
  onSelect,
  onUpdate,
  onDelete,
  onStartLink,
  incomingCount,
  outgoingCount,
}: {
  state: EditorState;
  isSelected: boolean;
  isLinkSource: boolean;
  onSelect: () => void;
  onUpdate: (updates: Partial<EditorState>) => void;
  onDelete: () => void;
  onStartLink: () => void;
  incomingCount: number;
  outgoingCount: number;
}) {
  const categoryInfo = CATEGORY_OPTIONS.find(c => c.value === state.category);

  return (
    <div
      className={`group relative p-3 rounded-xl border-2 transition-all cursor-pointer select-none min-w-[160px] ${
        isSelected
          ? 'ring-2 ring-primary shadow-lg border-primary/50 bg-card'
          : isLinkSource
            ? 'ring-2 ring-blue-400 border-blue-300 bg-blue-50/30'
            : 'border-border bg-card hover:border-primary/30 hover:shadow-md'
      }`}
      onClick={onSelect}
    >
      {/* Color bar */}
      <div
        className="absolute top-0 left-3 right-3 h-1 rounded-b-full"
        style={{ backgroundColor: state.color }}
      />

      <div className="flex items-start gap-2 mt-1">
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
          style={{ backgroundColor: state.color + '20', color: state.color }}
        >
          {categoryInfo?.icon || <Circle className="w-3 h-3" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-foreground truncate" style={{ fontWeight: 500 }}>
            {state.label || state.name || 'Unnamed'}
          </p>
          <p className="text-xs text-muted-foreground truncate">{state.name}</p>
        </div>
      </div>

      {/* Category badge */}
      <div className="flex items-center gap-1 mt-2">
        <Badge
          variant="outline"
          className="text-[10px] px-1.5 capitalize"
          style={{ borderColor: state.color + '60', color: state.color }}
        >
          {state.category}
        </Badge>
        {state.isInitialState && (
          <Badge variant="secondary" className="text-[10px] px-1.5">Start</Badge>
        )}
        {state.isTerminalState && (
          <Badge variant="secondary" className="text-[10px] px-1.5">End</Badge>
        )}
      </div>

      {/* Edge counts */}
      <div className="flex items-center justify-between mt-2 text-[10px] text-muted-foreground">
        <span>{incomingCount} in</span>
        <span>{outgoingCount} out</span>
      </div>

      {/* Floating action buttons */}
      <div className="absolute -top-2 -right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={(e) => { e.stopPropagation(); onStartLink(); }}
          className="w-6 h-6 rounded-full bg-blue-500 text-white flex items-center justify-center shadow-sm hover:bg-blue-600"
          title="Create transition from this state"
        >
          <Link2 className="w-3 h-3" />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow-sm hover:bg-red-600"
          title="Delete state"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

// ─── State Property Editor ──────────────────────────────────────────

function StatePropertyEditor({
  state,
  onUpdate,
}: {
  state: EditorState;
  onUpdate: (updates: Partial<EditorState>) => void;
}) {
  return (
    <div className="space-y-3 p-4 bg-muted/30 rounded-lg border border-border">
      <h4 className="text-sm text-foreground" style={{ fontWeight: 500 }}>Edit State</h4>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Machine Name</label>
          <Input
            value={state.name}
            onChange={e => onUpdate({ name: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })}
            placeholder="e.g. rough-cut"
            className="h-8 text-sm"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Display Label</label>
          <Input
            value={state.label}
            onChange={e => onUpdate({ label: e.target.value })}
            placeholder="e.g. Rough Cut"
            className="h-8 text-sm"
          />
        </div>
      </div>

      {/* Category */}
      <div>
        <label className="text-xs text-muted-foreground mb-1 block">Category</label>
        <div className="flex flex-wrap gap-1">
          {CATEGORY_OPTIONS.map(cat => (
            <button
              key={cat.value}
              onClick={() => onUpdate({
                category: cat.value,
                isInitialState: cat.value === 'initial',
                isTerminalState: cat.value === 'terminal',
              })}
              className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs border transition-colors ${
                state.category === cat.value
                  ? 'bg-primary/10 border-primary text-primary'
                  : 'bg-card border-border text-muted-foreground hover:border-primary/40'
              }`}
            >
              {cat.icon}
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div>
        <label className="text-xs text-muted-foreground mb-1 block">Color</label>
        <div className="flex gap-1.5">
          {PRESET_COLORS.map(color => (
            <button
              key={color}
              onClick={() => onUpdate({ color })}
              className={`w-6 h-6 rounded-full border-2 transition-transform ${
                state.color === color ? 'scale-125 border-foreground' : 'border-transparent hover:scale-110'
              }`}
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
        </div>
      </div>

      {/* Flags */}
      <div className="flex gap-3">
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={state.isInitialState}
            onChange={e => onUpdate({ isInitialState: e.target.checked, category: e.target.checked ? 'initial' : state.category })}
            className="rounded"
          />
          Initial state
        </label>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={state.isTerminalState}
            onChange={e => onUpdate({ isTerminalState: e.target.checked, category: e.target.checked ? 'terminal' : state.category })}
            className="rounded"
          />
          Terminal state
        </label>
      </div>
    </div>
  );
}

// ─── Transition Editor Row ──────────────────────────────────────────

function TransitionRow({
  transition,
  states,
  onUpdate,
  onDelete,
}: {
  transition: EditorTransition;
  states: EditorState[];
  onUpdate: (updates: Partial<EditorTransition>) => void;
  onDelete: () => void;
}) {
  const fromState = states.find(s => s.id === transition.fromStateId);
  const toState = states.find(s => s.id === transition.toStateId);
  const [roleInput, setRoleInput] = useState('');

  return (
    <div className="flex items-center gap-2 p-2 rounded-lg border border-border bg-card hover:bg-muted/30 group">
      {/* From */}
      <div className="flex items-center gap-1.5 min-w-[120px]">
        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: fromState?.color || '#6b7280' }} />
        <select
          value={transition.fromStateId}
          onChange={e => onUpdate({ fromStateId: e.target.value })}
          className="text-xs bg-transparent border-none focus:ring-0 text-foreground cursor-pointer p-0"
        >
          {states.map(s => (
            <option key={s.id} value={s.id}>{s.label || s.name}</option>
          ))}
        </select>
      </div>

      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />

      {/* To */}
      <div className="flex items-center gap-1.5 min-w-[120px]">
        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: toState?.color || '#6b7280' }} />
        <select
          value={transition.toStateId}
          onChange={e => onUpdate({ toStateId: e.target.value })}
          className="text-xs bg-transparent border-none focus:ring-0 text-foreground cursor-pointer p-0"
        >
          {states.map(s => (
            <option key={s.id} value={s.id}>{s.label || s.name}</option>
          ))}
        </select>
      </div>

      {/* Rule toggles */}
      <div className="flex items-center gap-1 flex-1">
        <button
          onClick={() => onUpdate({ requiresApproval: !transition.requiresApproval })}
          className={`p-1 rounded transition-colors ${transition.requiresApproval ? 'bg-amber-100 text-amber-600' : 'text-muted-foreground/40 hover:text-muted-foreground'}`}
          title="Requires approval"
        >
          <ClipboardCheck className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onUpdate({ autoCreateTask: !transition.autoCreateTask })}
          className={`p-1 rounded transition-colors ${transition.autoCreateTask ? 'bg-blue-100 text-blue-600' : 'text-muted-foreground/40 hover:text-muted-foreground'}`}
          title="Auto-create task"
        >
          <Zap className="w-3.5 h-3.5" />
        </button>

        {/* Role badges */}
        {transition.requiredRole.map((role, i) => (
          <Badge
            key={i}
            variant="outline"
            className="text-[10px] px-1 gap-0.5 bg-violet-50 text-violet-600 border-violet-200"
          >
            <Shield className="w-2.5 h-2.5" />
            {role}
            <button
              onClick={() => onUpdate({ requiredRole: transition.requiredRole.filter((_, j) => j !== i) })}
              className="ml-0.5 hover:text-red-500"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          </Badge>
        ))}
        <div className="flex items-center gap-0.5">
          <Input
            value={roleInput}
            onChange={e => setRoleInput(e.target.value)}
            placeholder="+role"
            className="h-5 w-16 text-[10px] px-1 border-dashed"
            onKeyDown={e => {
              if (e.key === 'Enter' && roleInput.trim()) {
                onUpdate({ requiredRole: [...transition.requiredRole, roleInput.trim()] });
                setRoleInput('');
              }
            }}
          />
        </div>
      </div>

      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-600 transition-opacity"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

// ─── Visual Graph Canvas (SVG edges) ────────────────────────────────

function GraphCanvas({
  states,
  transitions,
}: {
  states: EditorState[];
  transitions: EditorTransition[];
}) {
  // Simple horizontal layout: states as columns
  const nodeWidth = 150;
  const nodeHeight = 70;
  const gapX = 50;
  const paddingX = 20;
  const paddingY = 30;

  const totalWidth = states.length * (nodeWidth + gapX) - gapX + paddingX * 2;
  const totalHeight = nodeHeight + paddingY * 2 + 40;

  const statePositions = useMemo(() => {
    const positions = new Map<string, { x: number; y: number }>();
    states.forEach((s, i) => {
      positions.set(s.id, {
        x: paddingX + i * (nodeWidth + gapX),
        y: paddingY,
      });
    });
    return positions;
  }, [states]);

  return (
    <div className="overflow-x-auto bg-muted/20 rounded-lg border border-border">
      <svg width={Math.max(totalWidth, 400)} height={totalHeight} className="block">
        <defs>
          <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="currentColor" className="text-muted-foreground" />
          </marker>
          <marker id="arrowhead-back" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="currentColor" className="text-orange-400" />
          </marker>
        </defs>

        {/* Transition edges */}
        {transitions.map(t => {
          const fromPos = statePositions.get(t.fromStateId);
          const toPos = statePositions.get(t.toStateId);
          if (!fromPos || !toPos) return null;

          const fromIdx = states.findIndex(s => s.id === t.fromStateId);
          const toIdx = states.findIndex(s => s.id === t.toStateId);
          const isBackward = toIdx < fromIdx;

          const x1 = fromPos.x + nodeWidth / 2;
          const y1 = fromPos.y + nodeHeight;
          const x2 = toPos.x + nodeWidth / 2;
          const y2 = toPos.y + nodeHeight;

          if (isBackward) {
            // Draw backward arc below
            const arcY = y1 + 15 + Math.abs(fromIdx - toIdx) * 5;
            return (
              <path
                key={t.id}
                d={`M ${x1} ${y1} C ${x1} ${arcY}, ${x2} ${arcY}, ${x2} ${y2}`}
                fill="none"
                stroke="currentColor"
                className="text-orange-300"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                markerEnd="url(#arrowhead-back)"
              />
            );
          }

          // Forward arrow: top-to-top
          const fy1 = fromPos.y;
          const fy2 = toPos.y;
          const midY = fy1 - 15 - (Math.abs(fromIdx - toIdx) > 1 ? 8 : 0);

          return (
            <path
              key={t.id}
              d={`M ${x1} ${fy1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${fy2}`}
              fill="none"
              stroke="currentColor"
              className="text-muted-foreground/60"
              strokeWidth="1.5"
              markerEnd="url(#arrowhead)"
            />
          );
        })}

        {/* State nodes */}
        {states.map(state => {
          const pos = statePositions.get(state.id);
          if (!pos) return null;
          return (
            <g key={state.id}>
              <rect
                x={pos.x}
                y={pos.y}
                width={nodeWidth}
                height={nodeHeight}
                rx={10}
                ry={10}
                fill="var(--color-card, #fff)"
                stroke={state.color}
                strokeWidth="2"
              />
              {/* Color bar */}
              <rect
                x={pos.x + 10}
                y={pos.y}
                width={nodeWidth - 20}
                height={4}
                rx={2}
                fill={state.color}
              />
              {/* Label */}
              <text
                x={pos.x + nodeWidth / 2}
                y={pos.y + 32}
                textAnchor="middle"
                className="text-xs fill-foreground"
                style={{ fontWeight: 500 }}
              >
                {state.label || state.name}
              </text>
              {/* Category */}
              <text
                x={pos.x + nodeWidth / 2}
                y={pos.y + 50}
                textAnchor="middle"
                className="text-[10px] fill-muted-foreground"
              >
                {state.category}
              </text>
              {/* Initial/Terminal markers */}
              {state.isInitialState && (
                <circle cx={pos.x + 12} cy={pos.y + nodeHeight - 12} r={4} fill="#3b82f6" />
              )}
              {state.isTerminalState && (
                <>
                  <circle cx={pos.x + nodeWidth - 12} cy={pos.y + nodeHeight - 12} r={5} fill="none" stroke="#10b981" strokeWidth="2" />
                  <circle cx={pos.x + nodeWidth - 12} cy={pos.y + nodeHeight - 12} r={2.5} fill="#10b981" />
                </>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ─── Main Editor ────────────────────────────────────────────────────

export function WorkflowStateGraphEditor({
  initialStates = [],
  initialTransitions = [],
  templateName = '',
  workflowType = '',
  onSave,
  onCancel,
  isEditing = false,
}: WorkflowStateGraphEditorProps) {
  const [name, setName] = useState(templateName);
  const [type, setType] = useState(workflowType);
  const [description, setDescription] = useState('');
  const [states, setStates] = useState<EditorState[]>(() =>
    initialStates.length > 0
      ? initialStates.map(s => ({ ...s }))
      : [
          { id: tempId(), name: 'not-started', label: 'Not Started', color: '#6b7280', category: 'initial' as const, isInitialState: true, isTerminalState: false },
          { id: tempId(), name: 'in-progress', label: 'In Progress', color: '#3b82f6', category: 'active' as const, isInitialState: false, isTerminalState: false },
          { id: tempId(), name: 'approved', label: 'Approved', color: '#10b981', category: 'terminal' as const, isInitialState: false, isTerminalState: true },
        ]
  );
  const [transitions, setTransitions] = useState<EditorTransition[]>(() =>
    initialTransitions.length > 0
      ? initialTransitions.map(t => ({
          ...t,
          requiredRole: t.requiredRole || [],
          requiresApproval: t.requiresApproval || false,
          autoCreateTask: t.autoCreateTask || false,
        }))
      : []
  );
  const [selectedStateId, setSelectedStateId] = useState<string | null>(null);
  const [linkSourceId, setLinkSourceId] = useState<string | null>(null);

  const selectedState = states.find(s => s.id === selectedStateId);

  // ── State CRUD ─────────────────────────────────────────

  const addState = useCallback(() => {
    const id = tempId();
    const newState: EditorState = {
      id,
      name: `state-${states.length + 1}`,
      label: `State ${states.length + 1}`,
      color: PRESET_COLORS[states.length % PRESET_COLORS.length],
      category: 'active',
      isInitialState: false,
      isTerminalState: false,
    };
    setStates(prev => [...prev, newState]);
    setSelectedStateId(id);
  }, [states.length]);

  const updateState = useCallback((id: string, updates: Partial<EditorState>) => {
    setStates(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  }, []);

  const deleteState = useCallback((id: string) => {
    setStates(prev => prev.filter(s => s.id !== id));
    setTransitions(prev => prev.filter(t => t.fromStateId !== id && t.toStateId !== id));
    if (selectedStateId === id) setSelectedStateId(null);
    if (linkSourceId === id) setLinkSourceId(null);
  }, [selectedStateId, linkSourceId]);

  // ── Transition linking ─────────────────────────────────

  const handleStartLink = useCallback((stateId: string) => {
    if (linkSourceId === stateId) {
      setLinkSourceId(null);
    } else if (linkSourceId) {
      // Complete the link
      const newTransition: EditorTransition = {
        id: tempId(),
        fromStateId: linkSourceId,
        toStateId: stateId,
        requiredRole: [],
        requiresApproval: false,
        autoCreateTask: false,
      };
      setTransitions(prev => [...prev, newTransition]);
      setLinkSourceId(null);
    } else {
      setLinkSourceId(stateId);
    }
  }, [linkSourceId]);

  const addTransition = useCallback(() => {
    if (states.length < 2) return;
    const newTransition: EditorTransition = {
      id: tempId(),
      fromStateId: states[0].id,
      toStateId: states[1].id,
      requiredRole: [],
      requiresApproval: false,
      autoCreateTask: false,
    };
    setTransitions(prev => [...prev, newTransition]);
  }, [states]);

  const updateTransition = useCallback((id: string, updates: Partial<EditorTransition>) => {
    setTransitions(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  }, []);

  const deleteTransition = useCallback((id: string) => {
    setTransitions(prev => prev.filter(t => t.id !== id));
  }, []);

  // ── Validation ─────────────────────────────────────────

  const validation = useMemo(() => {
    const errors: string[] = [];
    if (!name.trim()) errors.push('Template name is required');
    if (!type.trim()) errors.push('Workflow type is required');
    if (states.length < 2) errors.push('At least 2 states are required');
    if (!states.some(s => s.isInitialState)) errors.push('One state must be marked as initial');
    if (!states.some(s => s.isTerminalState)) errors.push('One state must be marked as terminal');
    if (transitions.length === 0) errors.push('At least one transition is required');
    const dupNames = states.map(s => s.name).filter((n, i, arr) => arr.indexOf(n) !== i);
    if (dupNames.length > 0) errors.push(`Duplicate state names: ${dupNames.join(', ')}`);
    return errors;
  }, [name, type, states, transitions]);

  // ── Edge counts ────────────────────────────────────────

  const edgeCounts = useMemo(() => {
    const incoming = new Map<string, number>();
    const outgoing = new Map<string, number>();
    transitions.forEach(t => {
      incoming.set(t.toStateId, (incoming.get(t.toStateId) || 0) + 1);
      outgoing.set(t.fromStateId, (outgoing.get(t.fromStateId) || 0) + 1);
    });
    return { incoming, outgoing };
  }, [transitions]);

  // ── Save ───────────────────────────────────────────────

  const handleSave = () => {
    if (validation.length > 0) return;
    onSave({
      name: name.trim(),
      workflowType: type.trim().toLowerCase().replace(/\s+/g, '-'),
      description: description.trim(),
      states: states.map(s => ({
        name: s.name,
        label: s.label,
        color: s.color,
        category: s.category,
        isInitialState: s.isInitialState,
        isTerminalState: s.isTerminalState,
      })),
      transitions: transitions.map(t => ({
        fromStateId: t.fromStateId,
        toStateId: t.toStateId,
        requiredRole: t.requiredRole.length > 0 ? t.requiredRole : undefined,
        requiresApproval: t.requiresApproval || undefined,
        autoCreateTask: t.autoCreateTask || undefined,
      })),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header / Meta */}
      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Template Name</label>
            <Input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Documentary Post"
              className="h-9"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Workflow Type</label>
            <Input
              value={type}
              onChange={e => setType(e.target.value)}
              placeholder="e.g. documentary"
              className="h-9"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Description</label>
            <Input
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Brief description"
              className="h-9"
            />
          </div>
        </div>
      </Card>

      {/* Visual Graph Preview */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm text-foreground" style={{ fontWeight: 500 }}>
            State Graph Preview
          </h3>
          {linkSourceId && (
            <Badge variant="secondary" className="text-xs animate-pulse">
              Click another state to complete the transition link, or click the same state to cancel
            </Badge>
          )}
        </div>
        <GraphCanvas states={states} transitions={transitions} />
      </div>

      {/* States */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm text-foreground" style={{ fontWeight: 500 }}>
            States ({states.length})
          </h3>
          <Button variant="outline" size="sm" onClick={addState}>
            <Plus className="w-3.5 h-3.5 mr-1" />
            Add State
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {states.map(state => (
            <StateNode
              key={state.id}
              state={state}
              isSelected={selectedStateId === state.id}
              isLinkSource={linkSourceId === state.id}
              onSelect={() => {
                if (linkSourceId && linkSourceId !== state.id) {
                  // Complete link
                  handleStartLink(state.id);
                } else {
                  setSelectedStateId(selectedStateId === state.id ? null : state.id);
                }
              }}
              onUpdate={updates => updateState(state.id, updates)}
              onDelete={() => deleteState(state.id)}
              onStartLink={() => handleStartLink(state.id)}
              incomingCount={edgeCounts.incoming.get(state.id) || 0}
              outgoingCount={edgeCounts.outgoing.get(state.id) || 0}
            />
          ))}
        </div>

        {/* Property editor for selected state */}
        {selectedState && (
          <div className="mt-4">
            <StatePropertyEditor
              state={selectedState}
              onUpdate={updates => updateState(selectedState.id, updates)}
            />
          </div>
        )}
      </div>

      {/* Transitions */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm text-foreground" style={{ fontWeight: 500 }}>
            Transitions ({transitions.length})
          </h3>
          <div className="flex gap-2">
            <p className="text-xs text-muted-foreground self-center mr-2">
              Tip: Click the <Link2 className="w-3 h-3 inline" /> button on a state node to visually link states
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={addTransition}
              disabled={states.length < 2}
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add Transition
            </Button>
          </div>
        </div>

        <div className="space-y-1.5">
          {transitions.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">
              No transitions yet. Add transitions to define how states connect.
            </p>
          )}
          {transitions.map(t => (
            <TransitionRow
              key={t.id}
              transition={t}
              states={states}
              onUpdate={updates => updateTransition(t.id, updates)}
              onDelete={() => deleteTransition(t.id)}
            />
          ))}
        </div>
      </div>

      {/* Validation errors */}
      {validation.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <p className="text-sm text-red-700" style={{ fontWeight: 500 }}>Fix before saving:</p>
          <ul className="list-disc list-inside text-xs text-red-600 mt-1 space-y-0.5">
            {validation.map((err, i) => <li key={i}>{err}</li>)}
          </ul>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
        <Button variant="ghost" onClick={onCancel}>
          <X className="w-4 h-4 mr-1" />
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          disabled={validation.length > 0}
        >
          <Save className="w-4 h-4 mr-1" />
          {isEditing ? 'Update Template' : 'Create Template'}
        </Button>
      </div>
    </div>
  );
}