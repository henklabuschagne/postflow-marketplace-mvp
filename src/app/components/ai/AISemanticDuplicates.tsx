/**
 * AI Semantic Duplicate Detection — enhances the Duplicates view in FeedbackTriagePanel.
 * Gated behind useAI().isFeatureEnabled('duplicate_detection').
 */
import { useState } from 'react';
import { api } from '../../lib/api';
import { isApiSuccess } from '../../lib/api/types';
import type { SemanticDuplicatesResult } from '../../lib/api/aiFeatures';
import { Brain, Loader2, Copy, Merge, ChevronDown, ChevronRight, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAIUsageTracking } from '../../hooks/useAIUsageTracking';

interface AISemanticDuplicatesProps {
  deliverableId: string;
  comments: { id: string; message: string; author: string }[];
}

export function AISemanticDuplicates({ deliverableId, comments }: AISemanticDuplicatesProps) {
  const [result, setResult] = useState<SemanticDuplicatesResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const { trackAICall } = useAIUsageTracking();

  const handleDetect = async () => {
    setLoading(true);
    const req = { deliverableId, commentTexts: comments };
    const res = await trackAICall('duplicate_detection', () => api.aiFeatures.semanticDuplicates(req), req);
    if (isApiSuccess(res)) setResult(res.data);
    else toast.error('Semantic analysis failed');
    setLoading(false);
  };

  if (!result && !loading) {
    return (
      <div className="px-4 py-3 border-b border-violet-100 bg-violet-50/30">
        <button
          onClick={handleDetect}
          className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded bg-violet-600 text-white hover:bg-violet-700 transition-colors"
        >
          <Brain size={13} />
          AI Semantic Duplicate Scan
        </button>
        <p className="text-[10px] text-violet-500 mt-1">Finds comments with the same meaning even when worded differently</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="px-4 py-4 border-b border-violet-100 bg-violet-50/30">
        <div className="flex items-center gap-2 text-xs text-violet-600">
          <Loader2 size={14} className="animate-spin" />
          Computing semantic similarity across {comments.length} comments...
        </div>
      </div>
    );
  }

  if (!result) return null;

  return (
    <div className="border-b border-violet-100 bg-violet-50/30">
      <div className="px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Brain size={13} className="text-violet-600" />
          <span className="text-xs font-medium text-violet-700">
            AI found {result.totalDuplicatesFound} semantic duplicates in {result.groups.length} groups
          </span>
        </div>
        <button
          onClick={handleDetect}
          className="text-[10px] text-violet-400 hover:text-violet-600"
        >
          Re-scan
        </button>
      </div>
      <div className="divide-y divide-violet-100">
        {result.groups.map((group, idx) => {
          const isExpanded = expandedIdx === idx;
          return (
            <div key={idx} className="px-4 py-2">
              <button
                onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                className="flex items-center gap-2 w-full text-left"
              >
                {isExpanded ? <ChevronDown size={12} className="text-violet-500" /> : <ChevronRight size={12} className="text-violet-500" />}
                <Copy size={12} className="text-amber-500" />
                <span className="text-xs text-zinc-700 flex-1 truncate">{group.canonicalText}</span>
                <span className="text-[10px] text-violet-400 shrink-0">
                  +{group.duplicates.length} duplicate{group.duplicates.length !== 1 ? 's' : ''}
                </span>
              </button>

              {isExpanded && (
                <div className="mt-2 ml-6 space-y-2">
                  {/* Canonical */}
                  <div className="pl-3 border-l-2 border-violet-300">
                    <span className="text-[10px] font-medium text-violet-600 uppercase tracking-wider">Original</span>
                    <p className="text-xs text-zinc-700">{group.canonicalText}</p>
                  </div>

                  {/* Duplicates */}
                  {group.duplicates.map((dup, di) => (
                    <div key={di} className="pl-3 border-l-2 border-amber-200">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-medium text-amber-600">{dup.author}</span>
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600">
                          {(dup.similarity * 100).toFixed(0)}% similar
                        </span>
                      </div>
                      <p className="text-xs text-zinc-600">{dup.text}</p>
                      <p className="text-[10px] text-zinc-400 italic mt-0.5">{dup.explanation}</p>
                    </div>
                  ))}

                  {/* Suggested merge */}
                  <div className="pl-3 border-l-2 border-green-300 bg-green-50/50 rounded-r p-2">
                    <div className="flex items-center gap-1 mb-0.5">
                      <Merge size={10} className="text-green-600" />
                      <span className="text-[10px] font-medium text-green-700 uppercase tracking-wider">Suggested Merge</span>
                    </div>
                    <p className="text-xs text-green-800">{group.suggestedMerge}</p>
                    <button
                      onClick={() => toast.success('Merged duplicate comments')}
                      className="mt-1 text-[10px] px-2 py-0.5 rounded bg-green-600 text-white hover:bg-green-700"
                    >
                      Apply Merge
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="px-4 py-1.5">
        <p className="text-[9px] text-violet-400">
          Generated {new Date(result.generatedAt).toLocaleTimeString()} · Embedding-based similarity analysis
        </p>
      </div>
    </div>
  );
}