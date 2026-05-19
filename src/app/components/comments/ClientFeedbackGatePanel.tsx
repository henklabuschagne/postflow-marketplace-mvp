/**
 * Phase 4: Client Feedback Gate Panel
 * Producer-facing panel for reviewing client comments before they become
 * visible to editors. Comments start as 'draft' and can be promoted to
 * 'published' or marked 'reviewed' (ignored).
 */
import React, { useState } from 'react';
import { useAppStore } from '../../hooks/useAppStore';
import { CommentPriorityBadge } from './CommentPriorityBadge';
import {
  CheckCircle2, XCircle, Clock, Eye, MessageSquare,
  ChevronDown, ChevronUp, Filter,
} from 'lucide-react';

interface ClientFeedbackGatePanelProps {
  deliverableId?: string;
}

type GateTab = 'pending' | 'published' | 'ignored';

export function ClientFeedbackGatePanel({ deliverableId }: ClientFeedbackGatePanelProps) {
  const { comments, actions } = useAppStore('comments');
  const [activeTab, setActiveTab] = useState<GateTab>('pending');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Filter comments by feedback gate status
  const pendingComments = comments.filter(c => {
    if (deliverableId && c.deliverableId !== deliverableId) return false;
    return c.feedbackGateStatus === 'draft';
  });

  const publishedComments = comments.filter(c => {
    if (deliverableId && c.deliverableId !== deliverableId) return false;
    return c.feedbackGateStatus === 'published';
  });

  const ignoredComments = comments.filter(c => {
    if (deliverableId && c.deliverableId !== deliverableId) return false;
    return c.feedbackGateStatus === 'reviewed' && c.status === 'ignored';
  });

  const tabComments = activeTab === 'pending' ? pendingComments
    : activeTab === 'published' ? publishedComments
    : ignoredComments;

  const handlePublish = async (commentId: string) => {
    await actions.updateFeedbackGate(commentId, 'published', 'Producer');
  };

  const handleIgnore = async (commentId: string) => {
    await actions.updateFeedbackGate(commentId, 'reviewed', 'Producer');
    await actions.updateCommentStatus(commentId, 'ignored', 'Producer');
  };

  const handlePublishAll = async () => {
    for (const c of pendingComments) {
      await actions.updateFeedbackGate(c.id, 'published', 'Producer');
    }
  };

  const tabs: { key: GateTab; label: string; count: number; icon: React.ElementType }[] = [
    { key: 'pending', label: 'Pending Review', count: pendingComments.length, icon: Clock },
    { key: 'published', label: 'Published', count: publishedComments.length, icon: CheckCircle2 },
    { key: 'ignored', label: 'Ignored', count: ignoredComments.length, icon: XCircle },
  ];

  return (
    <div className="bg-white border border-zinc-200 rounded-lg overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-zinc-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-zinc-500" />
          <h3 className="text-zinc-900">Client Feedback Gate</h3>
        </div>
        {activeTab === 'pending' && pendingComments.length > 0 && (
          <button
            onClick={handlePublishAll}
            className="text-xs px-2.5 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
          >
            Publish All ({pendingComments.length})
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-zinc-100">
        {tabs.map(tab => {
          const TabIcon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs transition-colors ${
                activeTab === tab.key
                  ? 'text-zinc-900 border-b-2 border-zinc-900 bg-zinc-50'
                  : 'text-zinc-500 hover:text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              <TabIcon size={14} />
              {tab.label}
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                activeTab === tab.key ? 'bg-zinc-200 text-zinc-800' : 'bg-zinc-100 text-zinc-500'
              }`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Comment list */}
      <div className="max-h-96 overflow-y-auto">
        {tabComments.length === 0 ? (
          <div className="px-4 py-8 text-center text-zinc-400 text-sm">
            {activeTab === 'pending' ? 'No pending client feedback' :
             activeTab === 'published' ? 'No published feedback yet' :
             'No ignored feedback'}
          </div>
        ) : (
          tabComments.map(comment => (
            <div
              key={comment.id}
              className="border-b border-zinc-50 last:border-b-0"
            >
              <div
                className="px-4 py-3 hover:bg-zinc-50 cursor-pointer flex items-start gap-3"
                onClick={() => setExpandedId(expandedId === comment.id ? null : comment.id)}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm text-zinc-900">{comment.author}</span>
                    <span className="text-xs text-zinc-400">{comment.role}</span>
                    {comment.timecode && (
                      <span className="text-xs text-blue-600 font-mono">{comment.timecode}</span>
                    )}
                    <CommentPriorityBadge priority={comment.priority} size="sm" />
                  </div>
                  <p className="text-sm text-zinc-600 truncate">{comment.message}</p>
                  <span className="text-xs text-zinc-400 mt-1 block">{comment.timestamp}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {expandedId === comment.id ? (
                    <ChevronUp size={16} className="text-zinc-400" />
                  ) : (
                    <ChevronDown size={16} className="text-zinc-400" />
                  )}
                </div>
              </div>

              {expandedId === comment.id && (
                <div className="px-4 pb-3 space-y-2">
                  <p className="text-sm text-zinc-700 bg-zinc-50 rounded p-2">
                    {comment.message}
                  </p>
                  {comment.reviewedBy && (
                    <div className="text-xs text-zinc-400">
                      Reviewed by {comment.reviewedBy}
                      {comment.reviewedAt && ` on ${new Date(comment.reviewedAt).toLocaleDateString()}`}
                    </div>
                  )}
                  {activeTab === 'pending' && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePublish(comment.id);
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs rounded bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                      >
                        <Eye size={12} />
                        Publish to Team
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleIgnore(comment.id);
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 text-xs rounded border border-zinc-300 text-zinc-600 hover:bg-zinc-50 transition-colors"
                      >
                        <XCircle size={12} />
                        Ignore
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
