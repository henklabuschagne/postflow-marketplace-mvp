/**
 * Phase 4: Feedback Triage Panel
 * Producer-facing panel for comment triage: priority tagging, grouping,
 * duplicate detection, and bulk-convert-to-tasks.
 */
import React, { useState, useMemo } from 'react';
import { useAppStore } from '../../hooks/useAppStore';
import { CommentPriorityBadge } from './CommentPriorityBadge';
import { CommentVisibilityBadge } from './CommentVisibilityBadge';
import { AICommentSummary } from './AICommentSummary';
import { AISmartTaskDialog } from './AISmartTaskDialog';
import { AISemanticDuplicates } from '../ai/AISemanticDuplicates';
import { useAI } from '../../contexts/AIContext';
import {
  ArrowDown, ArrowUp, AlertTriangle, Minus,
  Layers, Copy, ListTodo, CheckSquare, Square,
  Clock, User, Tag, Brain,
} from 'lucide-react';

interface FeedbackTriagePanelProps {
  deliverableId: string;
  projectId: string;
}

type TriageView = 'all' | 'by-priority' | 'duplicates' | 'groups';

export function FeedbackTriagePanel({ deliverableId, projectId }: FeedbackTriagePanelProps) {
  const { comments, actions, reads } = useAppStore('comments', 'schedule');
  const [view, setView] = useState<TriageView>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  // AI context — features are only available when AI is connected + feature enabled
  const { isFeatureEnabled } = useAI();
  const aiSummarizationEnabled = isFeatureEnabled('comment_summarization');
  const aiSmartTaskEnabled = isFeatureEnabled('comment_to_task');
  const aiDuplicateDetectionEnabled = isFeatureEnabled('duplicate_detection');
  const [showSmartTaskDialog, setShowSmartTaskDialog] = useState(false);

  const deliverableComments = useMemo(() =>
    comments.filter(c => c.deliverableId === deliverableId && !c.resolved),
    [comments, deliverableId]
  );

  const filteredComments = useMemo(() => {
    if (priorityFilter === 'all') return deliverableComments;
    return deliverableComments.filter(c => c.priority === priorityFilter);
  }, [deliverableComments, priorityFilter]);

  const duplicates = useMemo(() =>
    reads.findDuplicateComments(deliverableId, 10),
    [deliverableId, comments]
  );

  const groups = useMemo(() =>
    reads.getCommentGroups(deliverableId),
    [deliverableId, comments]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === filteredComments.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredComments.map(c => c.id)));
    }
  };

  const handleSetPriority = async (priority: 'low' | 'medium' | 'high' | 'critical') => {
    for (const id of selectedIds) {
      await actions.updateCommentPriority(id, priority);
    }
    setSelectedIds(new Set());
  };

  const handleBulkToTasks = async () => {
    if (selectedIds.size === 0) return;
    await actions.bulkConvertCommentsToTasks(
      Array.from(selectedIds),
      'Unassigned',
      deliverableId,
      projectId
    );
    setSelectedIds(new Set());
  };

  const handleAutoGroup = async () => {
    await actions.autoGroupByTimecodeProximity(deliverableId, 5, 'Producer');
  };

  const priorityCounts = useMemo(() => ({
    critical: deliverableComments.filter(c => c.priority === 'critical').length,
    high: deliverableComments.filter(c => c.priority === 'high').length,
    medium: deliverableComments.filter(c => c.priority === 'medium').length,
    low: deliverableComments.filter(c => c.priority === 'low').length,
    none: deliverableComments.filter(c => !c.priority).length,
  }), [deliverableComments]);

  const views: { key: TriageView; label: string; icon: React.ElementType }[] = [
    { key: 'all', label: 'All', icon: Tag },
    { key: 'by-priority', label: 'Priority', icon: ArrowUp },
    { key: 'duplicates', label: `Duplicates (${duplicates.length})`, icon: Copy },
    { key: 'groups', label: `Groups (${groups.length})`, icon: Layers },
  ];

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
        <h3 className="text-zinc-900 flex items-center gap-2">
          <ListTodo size={16} className="text-zinc-500" />
          Feedback Triage
          <span className="text-xs text-zinc-400">({deliverableComments.length} open)</span>
        </h3>
        <div className="flex items-center gap-2">
          {selectedIds.size > 0 && (
            <>
              <span className="text-xs text-zinc-500">{selectedIds.size} selected</span>
              {/* Priority quick actions */}
              <div className="flex items-center gap-0.5 border border-zinc-200 rounded px-1">
                {(['low', 'medium', 'high', 'critical'] as const).map(p => (
                  <button
                    key={p}
                    onClick={() => handleSetPriority(p)}
                    title={`Set ${p} priority`}
                    className="p-1 hover:bg-zinc-100 rounded transition-colors"
                  >
                    <CommentPriorityBadge priority={p} size="sm" showLabel={false} />
                  </button>
                ))}
              </div>
              <button
                onClick={handleBulkToTasks}
                className="text-xs px-2.5 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors"
              >
                Convert to Tasks
              </button>
              {/* AI Smart Task — only when AI is active and feature enabled */}
              {aiSmartTaskEnabled && (
                <button
                  onClick={() => setShowSmartTaskDialog(true)}
                  className="text-xs px-2.5 py-1 rounded bg-violet-600 text-white hover:bg-violet-700 transition-colors flex items-center gap-1"
                >
                  <Brain size={11} />
                  Smart Convert
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* View tabs */}
      <div className="flex border-b border-zinc-100">
        {views.map(v => {
          const VIcon = v.icon;
          return (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              className={`flex items-center gap-1 px-3 py-2 text-xs transition-colors ${
                view === v.key
                  ? 'text-zinc-900 border-b-2 border-zinc-900 bg-zinc-50'
                  : 'text-zinc-500 hover:text-zinc-700'
              }`}
            >
              <VIcon size={13} />
              {v.label}
            </button>
          );
        })}
        <div className="ml-auto px-2 py-1 flex items-center gap-2">
          <button
            onClick={handleAutoGroup}
            className="text-xs px-2 py-1 rounded border border-zinc-200 text-zinc-600 hover:bg-zinc-50 transition-colors"
            title="Auto-group by timecode proximity"
          >
            Auto Group
          </button>
        </div>
      </div>

      {/* Priority summary bar */}
      {view === 'by-priority' && (
        <div className="px-4 py-2 flex items-center gap-3 border-b border-zinc-50 bg-zinc-50/50">
          {(['critical', 'high', 'medium', 'low'] as const).map(p => (
            <button
              key={p}
              onClick={() => setPriorityFilter(priorityFilter === p ? 'all' : p)}
              className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${
                priorityFilter === p ? 'bg-white border border-zinc-300 shadow-sm' : 'hover:bg-zinc-100'
              }`}
            >
              <CommentPriorityBadge priority={p} size="sm" />
              <span className="text-zinc-500">({priorityCounts[p]})</span>
            </button>
          ))}
          <span className="text-xs text-zinc-400">{priorityCounts.none} untagged</span>
        </div>
      )}

      {/* AI Comment Summary — only when AI is active and feature enabled */}
      {aiSummarizationEnabled && deliverableComments.length > 0 && (
        <AICommentSummary
          deliverableId={deliverableId}
          commentIds={filteredComments.map(c => c.id)}
        />
      )}

      {/* Comment list */}
      <div className="max-h-96 overflow-y-auto">
        {view === 'all' || view === 'by-priority' ? (
          <>
            <div className="px-4 py-1.5 flex items-center gap-2 border-b border-zinc-50 bg-zinc-50/30">
              <button onClick={selectAll} className="text-zinc-400 hover:text-zinc-600">
                {selectedIds.size === filteredComments.length && filteredComments.length > 0
                  ? <CheckSquare size={14} />
                  : <Square size={14} />}
              </button>
              <span className="text-xs text-zinc-400">
                {filteredComments.length} comment{filteredComments.length !== 1 ? 's' : ''}
              </span>
            </div>
            {filteredComments.map(comment => (
              <div
                key={comment.id}
                className={`flex items-start gap-2 px-4 py-2.5 border-b border-zinc-50 hover:bg-zinc-50 transition-colors ${
                  selectedIds.has(comment.id) ? 'bg-blue-50/50' : ''
                }`}
              >
                <button
                  onClick={() => toggleSelect(comment.id)}
                  className="mt-0.5 text-zinc-400 hover:text-zinc-600"
                >
                  {selectedIds.has(comment.id)
                    ? <CheckSquare size={14} className="text-blue-600" />
                    : <Square size={14} />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-sm text-zinc-900">{comment.author}</span>
                    <span className="text-xs text-zinc-400">{comment.role}</span>
                    {comment.timecode && (
                      <span className="text-xs text-blue-600 font-mono">{comment.timecode}</span>
                    )}
                    <CommentPriorityBadge priority={comment.priority} size="sm" />
                    <CommentVisibilityBadge visibility={comment.visibility} department={comment.department} size="sm" />
                  </div>
                  <p className="text-xs text-zinc-600 truncate">{comment.message}</p>
                </div>
                <span className="text-[10px] text-zinc-400 shrink-0">{comment.timestamp}</span>
              </div>
            ))}
          </>
        ) : view === 'duplicates' ? (
          <>
            {/* AI Semantic Duplicate Detection — only when AI is active and feature enabled */}
            {aiDuplicateDetectionEnabled && deliverableComments.length > 0 && (
              <AISemanticDuplicates
                deliverableId={deliverableId}
                comments={deliverableComments.map(c => ({ id: c.id, message: c.message, author: c.author }))}
              />
            )}
            {duplicates.length === 0 ? (
              <div className="px-4 py-8 text-center text-zinc-400 text-sm">
                No duplicate comments detected
              </div>
            ) : (
              duplicates.map((dup, i) => {
                const repComment = comments.find(c => c.id === dup.representativeId);
                const dupComments = dup.duplicateIds.map(id => comments.find(c => c.id === id)).filter((c): c is NonNullable<typeof c> => c != null);
                return (
                  <div key={i} className="border-b border-zinc-100 px-4 py-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Copy size={14} className="text-amber-500" />
                      <span className="text-xs text-amber-700">
                        {1 + dup.duplicateIds.length} similar comments
                      </span>
                      <span className="text-xs text-zinc-400">
                        ({dup.timecodeRange.start.toFixed(0)}s – {dup.timecodeRange.end.toFixed(0)}s)
                      </span>
                    </div>
                    {repComment && (
                      <div className="pl-4 border-l-2 border-amber-200 mb-1">
                        <span className="text-xs text-zinc-500">{repComment.author}:</span>
                        <p className="text-xs text-zinc-700 truncate">{repComment.message}</p>
                      </div>
                    )}
                    {dupComments.map(dc => (
                      <div key={dc.id} className="pl-4 border-l-2 border-amber-100 mt-1">
                        <span className="text-xs text-zinc-500">{dc.author}:</span>
                        <p className="text-xs text-zinc-600 truncate">{dc.message}</p>
                      </div>
                    ))}
                  </div>
                );
              })
            )}
          </>
        ) : (
          // Groups view
          groups.length === 0 ? (
            <div className="px-4 py-8 text-center text-zinc-400 text-sm">
              No comment groups yet. Use "Auto Group" to create groups by timecode.
            </div>
          ) : (
            groups.map(group => {
              const groupComments = group.commentIds
                .map(id => comments.find(c => c.id === id))
                .filter((c): c is NonNullable<typeof c> => c != null);
              return (
                <div key={group.id} className="border-b border-zinc-100 px-4 py-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Layers size={14} className="text-blue-500" />
                    <span className="text-sm text-zinc-900">{group.name}</span>
                    <span className="text-xs text-zinc-400">
                      ({groupComments.length} comments)
                    </span>
                    <span className="text-xs px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500 capitalize">
                      {group.groupType.replace('-', ' ')}
                    </span>
                  </div>
                  {groupComments.map(gc => (
                    <div key={gc.id} className="pl-4 border-l-2 border-blue-100 mt-1">
                      <span className="text-xs text-zinc-500">{gc.author}:</span>
                      <p className="text-xs text-zinc-600 truncate">{gc.message}</p>
                    </div>
                  ))}
                </div>
              );
            })
          )
        )}
      </div>

      {/* AI Smart Task Dialog */}
      {showSmartTaskDialog && (
        <AISmartTaskDialog
          commentIds={Array.from(selectedIds)}
          comments={Array.from(selectedIds).map(id => {
            const c = comments.find(cm => cm.id === id);
            return c ? { id: c.id, message: c.message, author: c.author, timecode: c.timecode, priority: c.priority } : null;
          }).filter((c): c is NonNullable<typeof c> => c !== null)}
          deliverableId={deliverableId}
          projectId={projectId}
          onClose={() => setShowSmartTaskDialog(false)}
          onTasksCreated={() => setSelectedIds(new Set())}
        />
      )}
    </div>
  );
}