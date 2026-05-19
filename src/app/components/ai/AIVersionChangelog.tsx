/**
 * AI Version Changelog — renders per-version in VersionHistory.
 * Gated behind useAI().isFeatureEnabled('version_changelog').
 */
import { useState } from 'react';
import { api } from '../../lib/api';
import { isApiSuccess } from '../../lib/api/types';
import type { VersionChangelogResult, ChangelogEntry } from '../../lib/api/aiFeatures';
import { Brain, Loader2, Plus, RefreshCw, Minus, PenLine, FileText, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useAIUsageTracking } from '../../hooks/useAIUsageTracking';

interface AIVersionChangelogProps {
  versionId: string;
  previousVersionId?: string;
}

const TYPE_CONFIG: Record<string, { icon: typeof Plus; color: string; label: string }> = {
  added: { icon: Plus, color: 'text-green-600 bg-green-500/10', label: 'Added' },
  changed: { icon: RefreshCw, color: 'text-blue-600 bg-blue-500/10', label: 'Changed' },
  fixed: { icon: PenLine, color: 'text-amber-600 bg-amber-500/10', label: 'Fixed' },
  removed: { icon: Minus, color: 'text-red-600 bg-red-500/10', label: 'Removed' },
};

export function AIVersionChangelog({ versionId, previousVersionId }: AIVersionChangelogProps) {
  const [result, setResult] = useState<VersionChangelogResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const { trackAICall } = useAIUsageTracking();

  const handleGenerate = async () => {
    setLoading(true);
    const req = { versionId, previousVersionId };
    const res = await trackAICall('version_changelog', () => api.aiFeatures.versionChangelog(req), req);
    if (isApiSuccess(res)) setResult(res.data);
    else toast.error('Changelog generation failed');
    setLoading(false);
  };

  const handleCopy = () => {
    if (!result) return;
    const text = result.entries.map(e => `[${e.type.toUpperCase()}] (${e.category}) ${e.description}`).join('\n');
    navigator.clipboard.writeText(`${result.summary}\n\n${text}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Changelog copied to clipboard');
  };

  if (!result && !loading) {
    return (
      <button
        onClick={handleGenerate}
        className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded bg-violet-600 text-white hover:bg-violet-700 transition-colors"
      >
        <FileText className="w-3.5 h-3.5" />
        AI Changelog
      </button>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-violet-600 px-2 py-1">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Generating changelog...
      </div>
    );
  }

  if (!result) return null;

  return (
    <div className="mt-3 border border-violet-200 rounded-lg overflow-hidden bg-violet-50/30">
      <div className="px-3 py-2 flex items-center justify-between border-b border-violet-100">
        <div className="flex items-center gap-1.5">
          <Brain className="w-3.5 h-3.5 text-violet-600" />
          <span className="text-xs font-medium text-violet-700">AI-Generated Changelog</span>
          <span className="text-[10px] text-violet-400">{result.resolvedComments} comments addressed</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={handleCopy} className="text-violet-400 hover:text-violet-600 p-1">
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          </button>
          <button onClick={handleGenerate} className="text-violet-400 hover:text-violet-600 p-1">
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="px-3 py-2 border-b border-violet-100/50">
        <p className="text-[11px] text-zinc-600 leading-relaxed">{result.summary}</p>
      </div>

      {/* Entries */}
      <div className="p-2 space-y-1">
        {result.entries.map((entry, i) => {
          const cfg = TYPE_CONFIG[entry.type];
          const Ico = cfg.icon;
          return (
            <div key={i} className="flex items-start gap-2 px-2 py-1 rounded hover:bg-violet-50">
              <span className={`text-[10px] px-1.5 py-0.5 rounded shrink-0 mt-0.5 ${cfg.color}`}>
                <Ico className="w-3 h-3 inline mr-0.5" />
                {cfg.label}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-500 shrink-0 mt-0.5">{entry.category}</span>
              <span className="text-xs text-zinc-700 flex-1">{entry.description}</span>
              {entry.sourceCommentIds && entry.sourceCommentIds.length > 0 && (
                <span className="text-[9px] text-violet-400 shrink-0">
                  from {entry.sourceCommentIds.length} comment{entry.sourceCommentIds.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-3 py-1.5 border-t border-violet-100/50">
        <p className="text-[9px] text-violet-400">Generated {new Date(result.generatedAt).toLocaleTimeString()}</p>
      </div>
    </div>
  );
}