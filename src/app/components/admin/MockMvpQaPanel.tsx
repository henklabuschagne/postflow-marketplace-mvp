import { useMemo, useState } from 'react';
import { Clipboard, DatabaseZap, RefreshCcw, RotateCcw, ShieldAlert, Trash2 } from 'lucide-react';
import { appStore } from '../../lib/appStore';
import {
  buildMockMvpStateReport,
  clearMockMvpBridgeState,
  getMockMvpStateSummary,
  type MockMvpStateEntry,
} from '../../lib/mockMvpStateService';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function EntryRow({ entry }: { entry: MockMvpStateEntry }) {
  return (
    <div className="rounded-md border border-border/70 bg-background/60 p-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-foreground truncate">{entry.label}</div>
          <div className="text-[10px] text-muted-foreground truncate">{entry.key}</div>
        </div>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${entry.present ? 'bg-emerald-500/10 text-emerald-600' : 'bg-muted text-muted-foreground'}`}>
          {entry.present ? 'active' : 'empty'}
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
        <span>{entry.itemCount === null ? 'count n/a' : `${entry.itemCount} record${entry.itemCount === 1 ? '' : 's'}`}</span>
        <span>{formatBytes(entry.bytes)}</span>
      </div>
      {entry.preview && <div className="mt-1 truncate text-[10px] text-muted-foreground/80">{entry.preview}</div>}
    </div>
  );
}

export function MockMvpQaPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [copied, setCopied] = useState(false);

  const summary = useMemo(() => getMockMvpStateSummary(), [refreshTick]);
  const isActive = summary.activeCount > 0 || appStore.hasPersistedData();

  const refresh = () => setRefreshTick(tick => tick + 1);

  const copyReport = async () => {
    const report = buildMockMvpStateReport();
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt('Copy MVP state report', report);
    }
  };

  const clearMvpOnly = () => {
    if (!window.confirm('Clear only MVP bridge/mock action state? This keeps the core appStore data and current login session.')) return;
    clearMockMvpBridgeState();
    refresh();
  };

  const fullReset = () => {
    if (!window.confirm('Full mock reset? This clears MVP bridge state, appStore persisted data, demo session/profile state, and reloads the app.')) return;
    clearMockMvpBridgeState();
    appStore.resetAllData();
  };

  return (
    <div className="fixed bottom-4 left-4 z-[9990]">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs shadow-lg transition-all ${
          isActive
            ? 'border-violet-500 bg-violet-600 text-white hover:bg-violet-700'
            : 'border-border bg-card text-muted-foreground hover:bg-muted'
        }`}
      >
        <DatabaseZap className="h-3.5 w-3.5" />
        <span>MVP QA</span>
        <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'}`}>
          {summary.activeCount}
        </span>
      </button>

      {isOpen && (
        <div className="absolute bottom-12 left-0 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
          <div className="border-b border-border bg-muted/30 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <DatabaseZap className="h-4 w-4 text-violet-500" />
                <div>
                  <div className="text-sm font-semibold">MVP Mock QA</div>
                  <div className="text-[10px] text-muted-foreground">Dev/Admin-only localStorage control</div>
                </div>
              </div>
              <button onClick={refresh} className="rounded-md border border-border px-2 py-1 text-[10px] hover:bg-muted">
                <RefreshCcw className="mr-1 inline h-3 w-3" /> Refresh
              </button>
            </div>
          </div>

          <div className="max-h-[66vh] overflow-y-auto p-3 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg border border-border bg-background/60 p-2">
                <div className="text-[10px] text-muted-foreground">MVP keys</div>
                <div className="text-lg font-semibold">{summary.activeCount}</div>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-2">
                <div className="text-[10px] text-muted-foreground">MVP bytes</div>
                <div className="text-lg font-semibold">{formatBytes(summary.totalBytes)}</div>
              </div>
              <div className="rounded-lg border border-border bg-background/60 p-2">
                <div className="text-[10px] text-muted-foreground">Core store</div>
                <div className="text-lg font-semibold">{appStore.hasPersistedData() ? 'Saved' : 'Seed'}</div>
              </div>
            </div>

            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2 text-[11px] text-amber-700 dark:text-amber-300">
              <div className="flex items-center gap-2 font-medium">
                <ShieldAlert className="h-3.5 w-3.5" /> Testing helper
              </div>
              <p className="mt-1">Use this when demo data becomes stale after testing applications, production creation, client review, points, or commercial actions.</p>
            </div>

            <div className="space-y-2">
              <button
                onClick={copyReport}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-border px-3 py-2 text-xs hover:bg-muted"
              >
                <Clipboard className="h-3.5 w-3.5" /> {copied ? 'Copied report' : 'Copy state report'}
              </button>
              <button
                onClick={clearMvpOnly}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-violet-300 px-3 py-2 text-xs text-violet-700 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-950/20"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear MVP bridge state only
              </button>
              <button
                onClick={fullReset}
                className="flex w-full items-center justify-center gap-2 rounded-md border border-red-300 px-3 py-2 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Full mock reset + reload
              </button>
            </div>

            <div className="space-y-3">
              {Object.entries(summary.grouped).map(([group, entries]) => (
                <div key={group}>
                  <div className="mb-1 text-[11px] font-semibold text-muted-foreground">{group}</div>
                  <div className="space-y-1.5">
                    {entries.map(entry => <EntryRow key={entry.key} entry={entry} />)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-border bg-muted/30 px-3 py-2 text-[10px] text-muted-foreground">
            Does not run in production builds. Hidden from Producer/Talent/Viewer/Client.
          </div>
        </div>
      )}
    </div>
  );
}
