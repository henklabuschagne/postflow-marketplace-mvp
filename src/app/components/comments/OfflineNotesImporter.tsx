/**
 * Phase 4: Offline Notes Importer
 * Parse pasted text for timecode patterns (HH:MM:SS, MM:SS), preview
 * extracted entries, allow editing, then bulk-create timeline comments.
 */
import React, { useState, useMemo } from 'react';
import { useAppStore } from '../../hooks/useAppStore';
import type { OfflineNoteParsedEntry } from '../../types/comment.types';
import {
  Upload, FileText, Clock, Check, X, AlertCircle, Trash2,
} from 'lucide-react';

interface OfflineNotesImporterProps {
  deliverableId: string;
  workflowType?: string;
  onClose: () => void;
  onImported?: (count: number) => void;
}

// Timecode regex: HH:MM:SS, H:MM:SS, MM:SS, M:SS (with optional frame suffix :FF)
const TIMECODE_REGEX = /(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?::(\d{2}))?/;

function parseTimecodeToSeconds(tc: string): number | undefined {
  const match = tc.match(TIMECODE_REGEX);
  if (!match) return undefined;
  const hours = match[1] ? parseInt(match[1], 10) : 0;
  const minutes = parseInt(match[2], 10);
  const seconds = parseInt(match[3], 10);
  return hours * 3600 + minutes * 60 + seconds;
}

function parseNotes(text: string): OfflineNoteParsedEntry[] {
  const lines = text.split('\n').filter(l => l.trim());
  return lines.map((line, i) => {
    const trimmed = line.trim();
    const match = trimmed.match(TIMECODE_REGEX);
    if (match) {
      const tc = match[0];
      const timeInSeconds = parseTimecodeToSeconds(tc);
      const content = trimmed.replace(tc, '').replace(/^[\s\-–:]+/, '').trim();
      return {
        lineNumber: i + 1,
        rawText: trimmed,
        timecode: tc,
        timeInSeconds,
        content: content || trimmed,
        isValid: true,
      };
    }
    return {
      lineNumber: i + 1,
      rawText: trimmed,
      content: trimmed,
      isValid: false,
    };
  });
}

export function OfflineNotesImporter({ deliverableId, workflowType, onClose, onImported }: OfflineNotesImporterProps) {
  const { actions } = useAppStore('comments');
  const [rawText, setRawText] = useState('');
  const [step, setStep] = useState<'paste' | 'preview' | 'done'>('paste');
  const [entries, setEntries] = useState<OfflineNoteParsedEntry[]>([]);
  const [importing, setImporting] = useState(false);

  const validEntries = useMemo(() => entries.filter(e => e.isValid), [entries]);
  const invalidEntries = useMemo(() => entries.filter(e => !e.isValid), [entries]);

  const handleParse = () => {
    if (!rawText.trim()) return;
    const parsed = parseNotes(rawText);
    setEntries(parsed);
    setStep('preview');
  };

  const handleRemoveEntry = (lineNumber: number) => {
    setEntries(entries.filter(e => e.lineNumber !== lineNumber));
  };

  const handleEditContent = (lineNumber: number, newContent: string) => {
    setEntries(entries.map(e =>
      e.lineNumber === lineNumber ? { ...e, content: newContent } : e
    ));
  };

  const handleImport = async () => {
    setImporting(true);
    let count = 0;
    for (const entry of validEntries) {
      await actions.addComment({
        deliverableId,
        author: 'You',
        role: 'Editor',
        message: entry.content,
        timestamp: 'Just now',
        timecode: entry.timecode,
        timeInSeconds: entry.timeInSeconds,
        workflowType,
      });
      count++;
    }
    // Also import invalid entries (no timecode) as general comments
    for (const entry of invalidEntries) {
      await actions.addComment({
        deliverableId,
        author: 'You',
        role: 'Editor',
        message: entry.content,
        timestamp: 'Just now',
        workflowType,
      });
      count++;
    }
    setImporting(false);
    setStep('done');
    onImported?.(count);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-zinc-500" />
            <h2 className="text-zinc-900">Import Offline Notes</h2>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-600">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {step === 'paste' && (
            <div className="space-y-3">
              <p className="text-sm text-zinc-600">
                Paste your notes below. Lines with timecodes (e.g., <code className="text-xs bg-zinc-100 px-1 rounded">00:02:15</code> or <code className="text-xs bg-zinc-100 px-1 rounded">2:15</code>) will be imported as timeline comments.
              </p>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder={`Example:\n00:01:30 - Scene transition too abrupt\n02:15 Fix color cast in wide shot\n5:00 Audio sync off by 2 frames\nGeneral note without timecode`}
                className="w-full h-48 px-3 py-2 text-sm border border-zinc-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono"
              />
              <div className="text-xs text-zinc-400">
                Supported formats: HH:MM:SS, MM:SS, H:MM:SS
              </div>
            </div>
          )}

          {step === 'preview' && (
            <div className="space-y-3">
              <div className="flex items-center gap-4 text-sm">
                <span className="flex items-center gap-1 text-emerald-600">
                  <Clock size={14} />
                  {validEntries.length} with timecodes
                </span>
                {invalidEntries.length > 0 && (
                  <span className="flex items-center gap-1 text-amber-600">
                    <AlertCircle size={14} />
                    {invalidEntries.length} without timecodes
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                {entries.map(entry => (
                  <div
                    key={entry.lineNumber}
                    className={`flex items-start gap-2 px-3 py-2 rounded border ${
                      entry.isValid ? 'border-emerald-200 bg-emerald-50/50' : 'border-amber-200 bg-amber-50/50'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      {entry.isValid && entry.timecode && (
                        <span className="text-xs font-mono text-blue-600 mr-2">{entry.timecode}</span>
                      )}
                      <input
                        type="text"
                        value={entry.content}
                        onChange={(e) => handleEditContent(entry.lineNumber, e.target.value)}
                        className="text-sm text-zinc-700 bg-transparent border-none outline-none w-full"
                      />
                    </div>
                    <button
                      onClick={() => handleRemoveEntry(entry.lineNumber)}
                      className="text-zinc-400 hover:text-red-500 shrink-0 mt-0.5"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 'done' && (
            <div className="flex flex-col items-center justify-center py-8 gap-3">
              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center">
                <Check size={24} className="text-emerald-600" />
              </div>
              <p className="text-zinc-900">
                Imported {validEntries.length + invalidEntries.length} notes
              </p>
              <p className="text-sm text-zinc-500">
                {validEntries.length} with timecodes, {invalidEntries.length} as general notes
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-200 flex items-center justify-end gap-2">
          {step === 'paste' && (
            <>
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50 rounded transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleParse}
                disabled={!rawText.trim()}
                className="flex items-center gap-1.5 px-4 py-2 text-sm rounded bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Upload size={14} />
                Parse Notes
              </button>
            </>
          )}
          {step === 'preview' && (
            <>
              <button
                onClick={() => setStep('paste')}
                className="px-4 py-2 text-sm text-zinc-600 hover:bg-zinc-50 rounded transition-colors"
              >
                Back
              </button>
              <button
                onClick={handleImport}
                disabled={importing || entries.length === 0}
                className="flex items-center gap-1.5 px-4 py-2 text-sm rounded bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors"
              >
                {importing ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Check size={14} />
                    Import {entries.length} Notes
                  </>
                )}
              </button>
            </>
          )}
          {step === 'done' && (
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm rounded bg-zinc-900 text-white hover:bg-zinc-800 transition-colors"
            >
              Done
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
