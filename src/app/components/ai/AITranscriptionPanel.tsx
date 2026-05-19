/**
 * AI Transcription Panel — renders per-version in VersionHistory.
 * Gated behind useAI().isFeatureEnabled('subtitle_transcription').
 */
import { useState } from 'react';
import { api } from '../../lib/api';
import { isApiSuccess } from '../../lib/api/types';
import type { TranscriptionResult, TranscriptionSegment } from '../../lib/api/aiFeatures';
import { Brain, Loader2, AudioLines, Download, Copy, Check, Languages } from 'lucide-react';
import { toast } from 'sonner';
import { useAI } from '../../contexts/AIContext';
import { AITranslationPanel } from './AITranslationPanel';
import { useAIUsageTracking } from '../../hooks/useAIUsageTracking';

interface AITranscriptionPanelProps {
  versionId: string;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  const ms = Math.floor((seconds % 1) * 10);
  return `${m}:${s}.${ms}`;
}

export function AITranscriptionPanel({ versionId }: AITranscriptionPanelProps) {
  const [result, setResult] = useState<TranscriptionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTranslation, setShowTranslation] = useState(false);
  const { isFeatureEnabled } = useAI();
  const translationEnabled = isFeatureEnabled('subtitle_translation');
  const { trackAICall } = useAIUsageTracking();

  const handleTranscribe = async () => {
    setLoading(true);
    const req = { versionId };
    const res = await trackAICall('subtitle_transcription', () => api.aiFeatures.transcribe(req), req);
    if (isApiSuccess(res)) setResult(res.data);
    else toast.error('Transcription failed');
    setLoading(false);
  };

  const handleCopyAll = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Transcript copied to clipboard');
  };

  if (!result && !loading) {
    return (
      <button
        onClick={handleTranscribe}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-purple-500/10 text-purple-600 rounded-md hover:bg-purple-500/20 transition-colors"
      >
        <AudioLines className="w-3.5 h-3.5" />
        AI Transcribe
      </button>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 text-xs text-purple-600">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Transcribing audio...
      </div>
    );
  }

  return (
    <div className="mt-3 border border-purple-200 rounded-lg bg-purple-50/50 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-purple-200 bg-purple-50">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-purple-600" />
          <span className="text-xs font-medium text-purple-800">AI Transcription</span>
          <span className="text-[10px] text-purple-500">
            {result!.language} · {result!.wordCount} words · {Math.round(result!.confidence * 100)}% confidence
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {translationEnabled && (
            <button
              onClick={() => setShowTranslation(!showTranslation)}
              className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-blue-500/10 text-blue-600 hover:bg-blue-500/20"
            >
              <Languages className="w-3 h-3" />
              Translate
            </button>
          )}
          <button
            onClick={handleCopyAll}
            className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-purple-500/10 text-purple-600 hover:bg-purple-500/20"
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            {copied ? 'Copied' : 'Copy All'}
          </button>
          <button
            onClick={() => {
              const srt = result!.segments.map((seg, i) => {
                const start = formatTime(seg.startTime).replace('.', ',') + '0';
                const end = formatTime(seg.endTime).replace('.', ',') + '0';
                return `${i + 1}\n${start} --> ${end}\n${seg.text}\n`;
              }).join('\n');
              const blob = new Blob([srt], { type: 'text/srt' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `transcription-${versionId}.srt`;
              a.click();
              URL.revokeObjectURL(url);
              toast.success('SRT file downloaded');
            }}
            className="flex items-center gap-1 px-2 py-1 text-[10px] rounded bg-purple-500/10 text-purple-600 hover:bg-purple-500/20"
          >
            <Download className="w-3 h-3" />
            SRT
          </button>
        </div>
      </div>

      {/* Segments */}
      <div className="max-h-60 overflow-y-auto divide-y divide-purple-100">
        {result!.segments.map((seg, i) => (
          <div key={i} className="flex gap-3 px-4 py-2 hover:bg-purple-50 text-xs">
            <span className="text-purple-400 font-mono shrink-0 w-24">
              {formatTime(seg.startTime)} → {formatTime(seg.endTime)}
            </span>
            {seg.speaker && (
              <span className="text-purple-600 font-medium shrink-0 w-20 truncate">{seg.speaker}</span>
            )}
            <span className="text-gray-700 flex-1">{seg.text}</span>
            <span className="text-purple-300 shrink-0">{Math.round(seg.confidence * 100)}%</span>
          </div>
        ))}
      </div>

      {/* Translation sub-panel */}
      {showTranslation && result && (
        <AITranslationPanel
          versionId={versionId}
          sourceLanguage={result.language}
          segments={result.segments}
        />
      )}
    </div>
  );
}
