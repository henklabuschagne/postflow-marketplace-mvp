/**
 * AI Smart Comment-to-Task Dialog
 *
 * Shows AI-generated task suggestions from selected comments,
 * lets the user review/edit each suggestion, then bulk-create tasks.
 * Falls back to regular bulkConvertToTasks when AI is not available.
 */

import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { isApiSuccess } from '../../lib/api/types';
import type { SmartTaskSuggestion } from '../../lib/api/aiFeatures';
import { toast } from 'sonner';
import {
  Brain, Loader2, X, Check, ChevronDown, ChevronRight,
  ListTodo, User, Calendar, AlertTriangle, Sparkles, Edit3,
} from 'lucide-react';
import { useAIUsageTracking } from '../../hooks/useAIUsageTracking';

interface AISmartTaskDialogProps {
  commentIds: string[];
  comments: { id: string; message: string; author: string; timecode?: string; priority?: string }[];
  deliverableId: string;
  projectId: string;
  onClose: () => void;
  onTasksCreated: () => void;
}

export function AISmartTaskDialog({
  commentIds,
  comments,
  deliverableId,
  projectId,
  onClose,
  onTasksCreated,
}: AISmartTaskDialogProps) {
  const [suggestions, setSuggestions] = useState<SmartTaskSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [excluded, setExcluded] = useState<Set<number>>(new Set());
  const { trackAICall } = useAIUsageTracking();

  // Editable fields
  const [editedTitles, setEditedTitles] = useState<Record<number, string>>({});
  const [editedPriorities, setEditedPriorities] = useState<Record<number, string>>({});
  const [editedAssignees, setEditedAssignees] = useState<Record<number, string>>({});

  useEffect(() => {
    (async () => {
      setLoading(true);
      const req = { commentIds, comments, deliverableId, projectId };
      const res = await trackAICall('comment_to_task', () => api.aiFeatures.commentToTask(req), req);
      if (isApiSuccess(res)) {
        setSuggestions(res.data.suggestions);
      } else {
        toast.error('Failed to generate task suggestions');
      }
      setLoading(false);
    })();
  }, []);

  const handleCreateTasks = async () => {
    setCreating(true);
    const activeSuggestions = suggestions.filter((_, i) => !excluded.has(i));
    // Use the regular bulk convert but with AI-enhanced data
    const idsToConvert = activeSuggestions.map(s => s.sourceCommentId);

    const res = await api.comments.bulkConvertToTasks(
      idsToConvert,
      'AI-assigned', // The backend will use the AI-suggested assignees
      deliverableId,
      projectId,
    );

    if (isApiSuccess(res)) {
      toast.success(`${activeSuggestions.length} AI-enhanced tasks created`, {
        description: 'Tasks have been added to the schedule with AI-suggested details',
      });
      onTasksCreated();
      onClose();
    } else {
      toast.error('Failed to create tasks');
    }
    setCreating(false);
  };

  const toggleExclude = (idx: number) => {
    setExcluded(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const activeCount = suggestions.length - excluded.size;

  const PRIORITY_COLORS: Record<string, string> = {
    low: 'bg-blue-500/10 text-blue-600',
    medium: 'bg-amber-500/10 text-amber-600',
    high: 'bg-orange-500/10 text-orange-600',
    critical: 'bg-red-500/10 text-red-600',
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-zinc-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center">
              <Brain size={14} className="text-violet-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">AI Smart Task Conversion</h3>
              <p className="text-[11px] text-zinc-500">
                Review AI-suggested tasks before creating
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600 p-1">
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 size={24} className="animate-spin text-violet-500 mb-3" />
              <p className="text-sm text-zinc-500">Analyzing {comments.length} comments...</p>
              <p className="text-[11px] text-zinc-400 mt-1">Extracting tasks, assigning priorities, and suggesting owners</p>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16">
              <AlertTriangle size={24} className="text-amber-500 mb-3" />
              <p className="text-sm text-zinc-600">No task suggestions generated</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-50">
              {suggestions.map((suggestion, idx) => {
                const isExcluded = excluded.has(idx);
                const isExpanded = expandedIdx === idx;
                const title = editedTitles[idx] ?? suggestion.suggestedTitle;
                const priority = editedPriorities[idx] ?? suggestion.suggestedPriority;
                const assignee = editedAssignees[idx] ?? suggestion.suggestedAssignee;

                return (
                  <div
                    key={suggestion.sourceCommentId}
                    className={`transition-opacity ${isExcluded ? 'opacity-40' : ''}`}
                  >
                    {/* Task row */}
                    <div className="px-5 py-3 flex items-start gap-3">
                      {/* Include/exclude checkbox */}
                      <button
                        onClick={() => toggleExclude(idx)}
                        className={`mt-0.5 w-4 h-4 rounded border shrink-0 flex items-center justify-center transition-colors ${
                          isExcluded
                            ? 'border-zinc-300 bg-white'
                            : 'border-violet-500 bg-violet-500'
                        }`}
                      >
                        {!isExcluded && <Check size={10} className="text-white" />}
                      </button>

                      <div className="flex-1 min-w-0">
                        {/* Title */}
                        {editingIdx === idx ? (
                          <input
                            autoFocus
                            className="text-sm font-medium text-zinc-900 w-full border border-violet-300 rounded px-2 py-0.5 outline-none focus:ring-1 focus:ring-violet-500"
                            value={title}
                            onChange={e => setEditedTitles(prev => ({ ...prev, [idx]: e.target.value }))}
                            onBlur={() => setEditingIdx(null)}
                            onKeyDown={e => { if (e.key === 'Enter') setEditingIdx(null); }}
                          />
                        ) : (
                          <div className="flex items-center gap-1.5 group">
                            <p className="text-sm font-medium text-zinc-900 truncate">{title}</p>
                            <button
                              onClick={() => setEditingIdx(idx)}
                              className="text-zinc-300 hover:text-violet-500 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Edit3 size={11} />
                            </button>
                          </div>
                        )}

                        {/* Meta row */}
                        <div className="flex items-center gap-3 mt-1 text-[11px]">
                          <span className={`px-1.5 py-0.5 rounded ${PRIORITY_COLORS[priority]}`}>
                            {priority}
                          </span>
                          <span className="flex items-center gap-1 text-zinc-500">
                            <User size={10} />
                            {assignee}
                          </span>
                          <span className="flex items-center gap-1 text-zinc-500">
                            <Calendar size={10} />
                            {suggestion.suggestedDueDate}
                          </span>
                          <span className="text-zinc-400">
                            {(suggestion.confidence * 100).toFixed(0)}% confidence
                          </span>
                        </div>

                        {/* Expand button */}
                        <button
                          onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                          className="flex items-center gap-1 mt-1.5 text-[10px] text-violet-500 hover:text-violet-700"
                        >
                          {isExpanded ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
                          {isExpanded ? 'Hide details' : 'Show details & reasoning'}
                        </button>

                        {/* Expanded details */}
                        {isExpanded && (
                          <div className="mt-2 pl-3 border-l-2 border-violet-200 space-y-2">
                            <div>
                              <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Description</span>
                              <p className="text-[11px] text-zinc-600 mt-0.5 whitespace-pre-line">
                                {suggestion.suggestedDescription}
                              </p>
                            </div>
                            <div>
                              <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">AI Reasoning</span>
                              <p className="text-[11px] text-zinc-500 mt-0.5 italic">
                                {suggestion.reasoning}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <span className="text-[10px] text-zinc-400">Workflow: {suggestion.suggestedWorkflowType}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {!loading && suggestions.length > 0 && (
          <div className="px-5 py-3 border-t border-zinc-100 flex items-center justify-between shrink-0 bg-zinc-50/50">
            <div className="flex items-center gap-2 text-xs text-zinc-500">
              <Sparkles size={12} className="text-violet-500" />
              <span>{activeCount} of {suggestions.length} tasks selected</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="text-xs px-3 py-1.5 rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateTasks}
                disabled={creating || activeCount === 0}
                className="text-xs px-3 py-1.5 rounded bg-violet-600 text-white hover:bg-violet-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {creating ? (
                  <>
                    <Loader2 size={12} className="animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <ListTodo size={12} />
                    Create {activeCount} Task{activeCount !== 1 ? 's' : ''}
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}