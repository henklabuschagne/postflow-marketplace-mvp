/**
 * AI Comment Summary Panel
 *
 * Shows an AI-generated summary of feedback comments for a deliverable.
 * Only renders when AI is connected and comment_summarization is enabled.
 */

import { useState } from 'react';
import { api } from '../../lib/api';
import { isApiSuccess } from '../../lib/api/types';
import type { CommentSummaryResult } from '../../lib/api/aiFeatures';
import {
  Brain, Loader2, ChevronDown, ChevronUp, RefreshCw,
  ThumbsUp, Minus, ThumbsDown, ListChecks, Sparkles, Tag,
} from 'lucide-react';
import { useAIUsageTracking } from '../../hooks/useAIUsageTracking';

interface AICommentSummaryProps {
  deliverableId: string;
  commentIds?: string[];
}

const SENTIMENT_COLORS = {
  positive: 'text-green-600 bg-green-500/10',
  neutral: 'text-zinc-500 bg-zinc-500/10',
  negative: 'text-red-600 bg-red-500/10',
  mixed: 'text-amber-600 bg-amber-500/10',
};

const SENTIMENT_ICONS = {
  positive: ThumbsUp,
  neutral: Minus,
  negative: ThumbsDown,
  mixed: Sparkles,
};

export function AICommentSummary({ deliverableId, commentIds }: AICommentSummaryProps) {
  const [summary, setSummary] = useState<CommentSummaryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { trackAICall } = useAIUsageTracking();

  const handleSummarize = async () => {
    setLoading(true);
    setError(null);
    try {
      const req = { deliverableId, commentIds };
      const res = await trackAICall('comment_summarization', () => api.aiFeatures.summarizeComments(req), req);
      if (isApiSuccess(res)) {
        setSummary(res.data);
      } else {
        setError('Failed to generate summary');
      }
    } catch {
      setError('AI service unavailable');
    } finally {
      setLoading(false);
    }
  };

  // Initial state — show generate button
  if (!summary && !loading) {
    return (
      <div className="px-4 py-3 border-b border-zinc-100 bg-gradient-to-r from-violet-50/50 to-blue-50/50">
        <button
          onClick={handleSummarize}
          className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-md bg-violet-600 text-white hover:bg-violet-700 transition-colors"
        >
          <Brain size={13} />
          Summarize with AI
        </button>
        {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="px-4 py-4 border-b border-zinc-100 bg-gradient-to-r from-violet-50/50 to-blue-50/50">
        <div className="flex items-center gap-2 text-xs text-violet-600">
          <Loader2 size={14} className="animate-spin" />
          <span>Analyzing {commentIds?.length || 'all'} comments...</span>
        </div>
      </div>
    );
  }

  if (!summary) return null;

  const OverallIcon = SENTIMENT_ICONS[summary.sentimentBreakdown.overall];

  return (
    <div className="border-b border-zinc-100 bg-gradient-to-r from-violet-50/50 to-blue-50/50">
      {/* Header */}
      <div className="px-4 py-2.5 flex items-center justify-between">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-2 text-xs text-violet-700 hover:text-violet-900"
        >
          <Brain size={13} />
          <span className="font-medium">AI Summary</span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] ${SENTIMENT_COLORS[summary.sentimentBreakdown.overall]}`}>
            <OverallIcon size={10} className="inline mr-0.5" />
            {summary.sentimentBreakdown.overall}
          </span>
          {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>
        <button
          onClick={handleSummarize}
          className="text-violet-400 hover:text-violet-600 transition-colors p-1"
          title="Regenerate summary"
        >
          <RefreshCw size={12} />
        </button>
      </div>

      {/* Expanded content */}
      {expanded && (
        <div className="px-4 pb-3 space-y-3">
          {/* Summary text */}
          <p className="text-xs text-zinc-700 leading-relaxed">
            {summary.summary}
          </p>

          {/* Key themes */}
          <div>
            <div className="flex items-center gap-1 mb-1.5">
              <Tag size={11} className="text-zinc-400" />
              <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Key Themes</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {summary.keyThemes.map((theme, i) => (
                <span
                  key={i}
                  className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full ${SENTIMENT_COLORS[theme.sentiment]}`}
                >
                  {theme.theme}
                  <span className="opacity-60">({theme.count})</span>
                </span>
              ))}
            </div>
          </div>

          {/* Sentiment breakdown bar */}
          <div>
            <div className="flex items-center gap-1 mb-1">
              <Sparkles size={11} className="text-zinc-400" />
              <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Sentiment</span>
            </div>
            <div className="flex h-2 rounded-full overflow-hidden bg-zinc-100">
              <div
                className="bg-green-500 transition-all"
                style={{ width: `${summary.sentimentBreakdown.positive}%` }}
                title={`Positive: ${summary.sentimentBreakdown.positive}%`}
              />
              <div
                className="bg-zinc-400 transition-all"
                style={{ width: `${summary.sentimentBreakdown.neutral}%` }}
                title={`Neutral: ${summary.sentimentBreakdown.neutral}%`}
              />
              <div
                className="bg-red-500 transition-all"
                style={{ width: `${summary.sentimentBreakdown.negative}%` }}
                title={`Negative: ${summary.sentimentBreakdown.negative}%`}
              />
            </div>
            <div className="flex justify-between mt-0.5">
              <span className="text-[9px] text-green-600">{summary.sentimentBreakdown.positive}% positive</span>
              <span className="text-[9px] text-zinc-500">{summary.sentimentBreakdown.neutral}% neutral</span>
              <span className="text-[9px] text-red-600">{summary.sentimentBreakdown.negative}% negative</span>
            </div>
          </div>

          {/* Action items */}
          {summary.actionItems.length > 0 && (
            <div>
              <div className="flex items-center gap-1 mb-1">
                <ListChecks size={11} className="text-zinc-400" />
                <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Action Items</span>
              </div>
              <ul className="space-y-1">
                {summary.actionItems.map((item, i) => (
                  <li key={i} className="flex items-start gap-1.5 text-[11px] text-zinc-600">
                    <span className="text-violet-400 mt-0.5 shrink-0">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-[9px] text-zinc-400">
            Generated {new Date(summary.generatedAt).toLocaleTimeString()} · {summary.commentCount} comments analyzed
          </p>
        </div>
      )}
    </div>
  );
}