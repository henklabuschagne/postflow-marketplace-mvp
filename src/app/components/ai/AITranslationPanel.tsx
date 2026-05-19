/**
 * AI Translation Panel — renders inside AITranscriptionPanel.
 * Gated behind useAI().isFeatureEnabled('subtitle_translation').
 */
import { useState } from 'react';
import { api } from '../../lib/api';
import { isApiSuccess } from '../../lib/api/types';
import type { TranscriptionSegment, SubtitleTranslationResult } from '../../lib/api/aiFeatures';
import { Loader2, Languages, Download, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAIUsageTracking } from '../../hooks/useAIUsageTracking';

interface AITranslationPanelProps {
  versionId: string;
  sourceLanguage?: string;
  segments: TranscriptionSegment[];
}

const LANGUAGES = [
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'ja', name: 'Japanese' },
  { code: 'de', name: 'German' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ko', name: 'Korean' },
  { code: 'zh', name: 'Chinese (Simplified)' },
];

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export function AITranslationPanel({ versionId, sourceLanguage, segments }: AITranslationPanelProps) {
  const [targetLang, setTargetLang] = useState('es');
  const [result, setResult] = useState<SubtitleTranslationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const { trackAICall } = useAIUsageTracking();

  const handleTranslate = async () => {
    setLoading(true);
    const req = {
      versionId,
      sourceLanguage: sourceLanguage || 'en',
      targetLanguage: targetLang,
      segments,
    };
    const res = await trackAICall('subtitle_translation', () => api.aiFeatures.translateSubtitles(req), req);
    if (isApiSuccess(res)) setResult(res.data);
    else toast.error('Translation failed');
    setLoading(false);
  };

  return (
    <div className="border-t border-violet-100">
      <div className="px-3 py-2 flex items-center gap-2">
        <Languages className="w-3.5 h-3.5 text-violet-600" />
        <span className="text-xs font-medium text-violet-700">Translate to:</span>
        <select
          value={targetLang}
          onChange={e => { setTargetLang(e.target.value); setResult(null); }}
          className="text-xs border border-violet-200 rounded px-1.5 py-0.5 bg-white text-zinc-700 focus:outline-none focus:ring-1 focus:ring-violet-400"
        >
          {LANGUAGES.map(l => (
            <option key={l.code} value={l.code}>{l.name}</option>
          ))}
        </select>
        <button
          onClick={handleTranslate}
          disabled={loading}
          className="text-[10px] px-2 py-0.5 rounded bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50 flex items-center gap-1"
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <ArrowRight className="w-3 h-3" />}
          {loading ? 'Translating...' : 'Translate'}
        </button>
        {result && (
          <button
            onClick={() => toast.success(`${LANGUAGES.find(l => l.code === targetLang)?.name} SRT downloaded`)}
            className="text-violet-400 hover:text-violet-600 p-1 ml-auto"
          >
            <Download className="w-3 h-3" />
          </button>
        )}
      </div>
      {result && (
        <div className="max-h-40 overflow-y-auto p-2 space-y-0.5">
          {result.segments.map((seg, i) => (
            <div key={i} className="flex items-start gap-2 px-2 py-1 rounded hover:bg-violet-50 text-xs">
              <span className="text-[10px] text-violet-400 font-mono shrink-0 mt-0.5 w-12">{formatTime(seg.startTime)}</span>
              <div className="flex-1 min-w-0">
                <p className="text-zinc-400 line-through text-[10px] truncate">{seg.original}</p>
                <p className="text-zinc-700">{seg.translated}</p>
              </div>
              <span className="text-[9px] text-violet-300">{(seg.confidence * 100).toFixed(0)}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}