/**
 * WorkflowTemplatesPage — Phase 3
 *
 * Data-driven admin page for viewing, duplicating, and deleting
 * configurable workflow state-machine templates. Shows each template's
 * states as a visual pipeline and its transitions as directed edges.
 */

import { useState, useMemo } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Workflow, Plus, Copy, Trash2, ChevronDown, ChevronUp,
  ArrowRight, Lock, Shield, ClipboardCheck, Zap, Pencil,
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { useAppStore } from '../../hooks/useAppStore';
import type { WorkflowTemplate, WorkflowStateDefinition, WorkflowTransitionRule } from '../../types/workflowTemplate.types';
import { WorkflowStateGraphEditor } from './WorkflowStateGraphEditor';

// ── Editor mode type ────────────────────────────────────────────────

type EditorMode =
  | { kind: 'closed' }
  | { kind: 'create' }
  | { kind: 'edit'; templateId: string };

// ── Category → semantic color mapping ───────────────────────────────

const CATEGORY_STYLES: Record<string, string> = {
  initial:  'bg-gray-500/10 text-gray-600 border-gray-300',
  active:   'bg-blue-500/10 text-blue-600 border-blue-300',
  review:   'bg-amber-500/10 text-amber-600 border-amber-300',
  terminal: 'bg-green-500/10 text-green-600 border-green-300',
  blocked:  'bg-red-500/10 text-red-600 border-red-300',
};

// ── Sub-components ──────────────────────────────────────────────────

/** Visual pipeline strip showing states in order with arrows */
function StatePipeline({ states }: { states: WorkflowStateDefinition[] }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {states.map((state, idx) => (
        <span key={state.id} className="flex items-center gap-1.5">
          <span
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border"
            style={{
              borderColor: state.color,
              color: state.color,
              backgroundColor: `${state.color}12`,
            }}
          >
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: state.color }}
            />
            {state.label}
          </span>
          {idx < states.length - 1 && (
            <ArrowRight className="w-3 h-3 text-muted-foreground/40 flex-shrink-0" />
          )}
        </span>
      ))}
    </div>
  );
}

/** Expanded transition detail table */
function TransitionTable({
  transitions,
  states,
}: {
  transitions: WorkflowTransitionRule[];
  states: WorkflowStateDefinition[];
}) {
  const stateMap = useMemo(
    () => new Map(states.map(s => [s.id, s])),
    [states]
  );

  if (transitions.length === 0) {
    return <p className="text-xs text-muted-foreground">No transitions defined.</p>;
  }

  return (
    <div className="border border-border rounded-lg overflow-hidden">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-muted/50 text-muted-foreground">
            <th className="px-3 py-2 text-left">From</th>
            <th className="px-3 py-2 text-left">To</th>
            <th className="px-3 py-2 text-left">Rules</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {transitions.map(t => {
            const from = stateMap.get(t.fromStateId);
            const to = stateMap.get(t.toStateId);
            return (
              <tr key={t.id} className="hover:bg-muted/30">
                <td className="px-3 py-1.5">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: from?.color || '#6b7280' }}
                    />
                    {from?.label || t.fromStateId}
                  </span>
                </td>
                <td className="px-3 py-1.5">
                  <span className="flex items-center gap-1.5">
                    <ArrowRight className="w-3 h-3 text-muted-foreground/50" />
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: to?.color || '#6b7280' }}
                    />
                    {to?.label || t.toStateId}
                  </span>
                </td>
                <td className="px-3 py-1.5">
                  <div className="flex flex-wrap gap-1">
                    {t.requiredRole && t.requiredRole.length > 0 && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-violet-500/10 text-violet-600 text-[10px]">
                        <Shield className="w-2.5 h-2.5" />
                        {t.requiredRole.join(', ')}
                      </span>
                    )}
                    {t.requiresApproval && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 text-[10px]">
                        <ClipboardCheck className="w-2.5 h-2.5" />
                        Approval
                      </span>
                    )}
                    {t.autoCreateTask && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 text-[10px]">
                        <Zap className="w-2.5 h-2.5" />
                        Auto-task
                      </span>
                    )}
                    {!t.requiredRole?.length && !t.requiresApproval && !t.autoCreateTask && (
                      <span className="text-muted-foreground/50">&mdash;</span>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Template Card ───────────────────────────────────────────────────

function TemplateCard({
  template,
  onDuplicate,
  onDelete,
  onEdit,
}: {
  template: WorkflowTemplate;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const stateCategories = useMemo(() => {
    const counts: Record<string, number> = {};
    template.states.forEach(s => {
      counts[s.category] = (counts[s.category] || 0) + 1;
    });
    return counts;
  }, [template.states]);

  return (
    <Card className="p-0 overflow-hidden">
      {/* Header */}
      <div className="p-5 flex items-start gap-4">
        <div
          className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: template.states[0]?.color + '20' || '#6b728020' }}
        >
          <Workflow className="w-5 h-5" style={{ color: template.states[template.states.length - 1]?.color || '#6b7280' }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-foreground truncate">{template.name}</h3>
            {template.isDefault && (
              <Badge variant="outline" className="text-[10px] gap-0.5 px-1.5">
                <Lock className="w-2.5 h-2.5" /> Default
              </Badge>
            )}
            <Badge variant="secondary" className="text-[10px] px-1.5 capitalize">
              {template.workflowType}
            </Badge>
          </div>
          {template.description && (
            <p className="text-sm text-muted-foreground mb-3">{template.description}</p>
          )}

          {/* State pipeline */}
          <StatePipeline states={template.states} />

          {/* State category summary */}
          <div className="flex flex-wrap gap-2 mt-3 text-xs text-muted-foreground">
            <span>{template.states.length} states</span>
            <span>&middot;</span>
            <span>{template.transitions.length} transitions</span>
            {Object.entries(stateCategories).map(([cat, count]) => (
              <span key={cat}>
                &middot; <span className="capitalize">{cat}</span>: {count}
              </span>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
            title="Show/hide transitions"
          >
            {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onDuplicate(template.id)}
            title="Duplicate template"
          >
            <Copy className="w-4 h-4" />
          </Button>
          {!template.isDefault && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(template.id)}
              title="Delete template"
            >
              <Trash2 className="w-4 h-4 text-red-600" />
            </Button>
          )}
          {!template.isDefault && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(template.id)}
              title="Edit template"
            >
              <Pencil className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Expanded: Transition table */}
      {expanded && (
        <div className="px-5 pb-5 pt-0 border-t border-border bg-muted/20">
          <h4 className="text-xs text-muted-foreground mt-3 mb-2">Transition Rules</h4>
          <TransitionTable transitions={template.transitions} states={template.states} />
        </div>
      )}
    </Card>
  );
}

// ── Main Page ───────────────────────────────────────────────────────

export function WorkflowTemplatesPage() {
  const { workflowTemplates, actions } = useAppStore('workflowTemplates');
  const [filter, setFilter] = useState<'all' | 'default' | 'custom'>('all');
  const [editorMode, setEditorMode] = useState<EditorMode>({ kind: 'closed' });

  const filtered = useMemo(() => {
    if (filter === 'default') return workflowTemplates.filter(t => t.isDefault);
    if (filter === 'custom') return workflowTemplates.filter(t => t.isCustom);
    return workflowTemplates;
  }, [workflowTemplates, filter]);

  const handleDuplicate = async (id: string) => {
    const result = await actions.duplicateWorkflowTemplate(id);
    if (result.success) {
      toast.success(`Template duplicated: "${result.data.name}"`);
    } else {
      toast.error('Failed to duplicate template');
    }
  };

  const handleDelete = async (id: string) => {
    const tpl = workflowTemplates.find(t => t.id === id);
    const result = await actions.deleteWorkflowTemplate(id);
    if (result.success) {
      toast.success(`Template "${tpl?.name}" deleted`);
    } else {
      toast.error(result.success === false ? 'Cannot delete default templates' : 'Delete failed');
    }
  };

  const handleEdit = async (id: string) => {
    setEditorMode({ kind: 'edit', templateId: id });
  };

  const customCount = workflowTemplates.filter(t => t.isCustom).length;
  const defaultCount = workflowTemplates.filter(t => t.isDefault).length;

  // Resolve editor template for edit mode
  const editingTemplate = editorMode.kind === 'edit'
    ? workflowTemplates.find(t => t.id === editorMode.templateId)
    : undefined;

  // ── Editor save handler ────────────────────────────────

  const handleEditorSave = async (data: {
    name: string;
    workflowType: string;
    description: string;
    states: Omit<WorkflowStateDefinition, 'id'>[];
    transitions: Omit<WorkflowTransitionRule, 'id'>[];
  }) => {
    if (editorMode.kind === 'edit' && editingTemplate) {
      // Update existing custom template
      const result = await actions.updateWorkflowTemplate(editingTemplate.id, {
        name: data.name,
        description: data.description,
        states: data.states.map((s, i) => ({ ...s, id: `${editingTemplate.id}-s${i}` })),
        transitions: data.transitions.map((t, i) => ({ ...t, id: `${editingTemplate.id}-t${i}` })),
      });
      if (result.success) {
        toast.success(`Template "${data.name}" updated`);
        setEditorMode({ kind: 'closed' });
      } else {
        toast.error('Failed to update template');
      }
    } else {
      // Create new template
      const result = await actions.createWorkflowTemplate({
        workflowType: data.workflowType,
        name: data.name,
        description: data.description,
        states: data.states,
        transitions: data.transitions,
      });
      if (result.success) {
        toast.success(`Template "${data.name}" created`);
        setEditorMode({ kind: 'closed' });
      } else {
        toast.error('Failed to create template');
      }
    }
  };

  // ── If editor is open, show the editor ─────────────────

  if (editorMode.kind !== 'closed') {
    return (
      <div className="w-full">
        <div className="mb-4">
          <h2 className="text-lg text-foreground" style={{ fontWeight: 600 }}>
            {editorMode.kind === 'edit' ? `Edit: ${editingTemplate?.name}` : 'Create New Template'}
          </h2>
          <p className="text-sm text-muted-foreground">
            Define states and transitions for your custom workflow state machine.
          </p>
        </div>
        <WorkflowStateGraphEditor
          initialStates={editingTemplate?.states}
          initialTransitions={editingTemplate?.transitions}
          templateName={editingTemplate?.name || ''}
          workflowType={editingTemplate?.workflowType || ''}
          onSave={handleEditorSave}
          onCancel={() => setEditorMode({ kind: 'closed' })}
          isEditing={editorMode.kind === 'edit'}
        />
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-sm text-muted-foreground">
              Configure per-workflow state machines with custom states, transitions, and gating rules.
            </p>
            <p className="text-xs text-muted-foreground/70 mt-1">
              {defaultCount} built-in &middot; {customCount} custom template{customCount !== 1 ? 's' : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* Filter tabs */}
            <div className="flex bg-muted rounded-lg p-0.5 text-xs">
              {(['all', 'default', 'custom'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 rounded-md capitalize transition-colors ${
                    filter === f
                      ? 'bg-background text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
            <Button
              onClick={() => setEditorMode({ kind: 'create' })}
            >
              <Plus className="w-4 h-4 mr-2" />
              New Template
            </Button>
          </div>
        </div>

        {/* Template list */}
        <div className="space-y-4">
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Workflow className="w-12 h-12 mb-3 opacity-40" />
              <p className="mb-1">No {filter !== 'all' ? filter : ''} templates found</p>
            </div>
          )}
          {filtered.map(template => (
            <TemplateCard
              key={template.id}
              template={template}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
              onEdit={handleEdit}
            />
          ))}
        </div>
      </div>
    </div>
  );
}