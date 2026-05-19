import { useState, useEffect, useRef, useCallback } from 'react';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';
import { api } from '../../lib/api';
import { isApiSuccess } from '../../lib/api/types';
import { useAI } from '../../contexts/AIContext';
import type { AISearchResult, AISearchHit } from '../../lib/api/aiFeatures';
import { 
  Search, 
  Zap,
  FileVideo,
  MessageSquare,
  CheckCircle2,
  Clock,
  User,
  Folder,
  Settings,
  Brain,
  Loader2,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { useAIUsageTracking } from '../../hooks/useAIUsageTracking';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Command {
  id: string;
  title: string;
  subtitle?: string;
  icon: any;
  category: 'ai-results' | 'search' | 'navigation' | 'actions';
  action: () => void;
}

const TYPE_ICONS: Record<string, typeof Search> = {
  comment: MessageSquare,
  task: CheckCircle2,
  deliverable: FileVideo,
  version: FileVideo,
  approval: CheckCircle2,
};

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  // AI search state
  const { isFeatureEnabled } = useAI();
  const aiSearchEnabled = isFeatureEnabled('smart_search');
  const [aiResult, setAiResult] = useState<AISearchResult | null>(null);
  const [aiSearching, setAiSearching] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const { trackAICall } = useAIUsageTracking();

  // Debounced AI search
  const performAISearch = useCallback(async (searchQuery: string) => {
    if (!aiSearchEnabled || searchQuery.length < 2) {
      setAiResult(null);
      return;
    }
    setAiSearching(true);
    try {
      const req = { query: searchQuery, limit: 5 };
      const res = await trackAICall('smart_search', () => api.aiFeatures.smartSearch(req), req);
      if (isApiSuccess(res)) {
        setAiResult(res.data);
      }
    } catch {
      // Silently fail — fall back to regular search
    } finally {
      setAiSearching(false);
    }
  }, [aiSearchEnabled, trackAICall]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.length >= 2 && aiSearchEnabled) {
      debounceRef.current = setTimeout(() => performAISearch(query), 300);
    } else {
      setAiResult(null);
    }
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, performAISearch, aiSearchEnabled]);

  // Static commands (always available)
  const staticCommands: Command[] = [
    // Search Results (non-AI fallback)
    {
      id: 'result-1',
      title: 'Client feedback on Scene 12 color grading',
      subtitle: 'Color Grading | Unresolved',
      icon: MessageSquare,
      category: 'search',
      action: () => toast.info('Navigating to comment', { description: 'Client feedback on Scene 12 color grading' }),
    },
    {
      id: 'result-2',
      title: 'VFX Shot 47B pending approval',
      subtitle: 'VFX | Urgent',
      icon: CheckCircle2,
      category: 'search',
      action: () => toast.info('Navigating to approval', { description: 'VFX Shot 47B pending approval' }),
    },
    {
      id: 'result-3',
      title: 'Sound Mix v3',
      subtitle: 'Sound Design | Version',
      icon: FileVideo,
      category: 'search',
      action: () => toast.info('Navigating to version', { description: 'Sound Mix v3' }),
    },
    // Quick Navigation
    {
      id: 'nav-1',
      title: 'Go to Workspace',
      subtitle: 'Main workflows view',
      icon: Folder,
      category: 'navigation',
      action: () => toast.info('Navigating to Workspace'),
    },
    {
      id: 'nav-2',
      title: 'Go to Dashboard',
      subtitle: 'Project health & status',
      icon: Zap,
      category: 'navigation',
      action: () => toast.info('Navigating to Dashboard'),
    },
    {
      id: 'nav-3',
      title: 'View My Tasks',
      subtitle: 'Assigned to you',
      icon: Clock,
      category: 'navigation',
      action: () => toast.info('Navigating to My Tasks'),
    },
    // Quick Actions
    {
      id: 'action-1',
      title: 'Create New Comment',
      subtitle: 'Add feedback',
      icon: MessageSquare,
      category: 'actions',
      action: () => toast.info('Comment creation', { description: 'Navigate to a deliverable to add comments' }),
    },
    {
      id: 'action-2',
      title: 'Upload New Version',
      subtitle: 'Add new file',
      icon: FileVideo,
      category: 'actions',
      action: () => toast.info('Version upload', { description: 'Navigate to a deliverable\'s Versions tab to upload' }),
    },
    {
      id: 'action-3',
      title: 'Open Settings',
      subtitle: 'Project settings',
      icon: Settings,
      category: 'actions',
      action: () => toast.info('Opening Settings', { description: 'Navigate to project Settings tab' }),
    },
  ];

  // Build AI search commands from results
  const aiCommands: Command[] = aiResult
    ? aiResult.results.map((hit: AISearchHit) => ({
        id: `ai-${hit.id}`,
        title: hit.title,
        subtitle: hit.snippet,
        icon: TYPE_ICONS[hit.type] || Search,
        category: 'ai-results' as const,
        action: () => toast.info(`Opening ${hit.type}`, { description: hit.title }),
      }))
    : [];

  // When AI search has results, show AI results first, then static nav/actions
  // When no AI, show regular search results + nav/actions
  const allCommands: Command[] = aiResult && aiCommands.length > 0
    ? [
        ...aiCommands,
        ...staticCommands.filter(c => c.category === 'navigation' || c.category === 'actions'),
      ]
    : staticCommands;

  const filteredCommands = allCommands.filter(cmd =>
    cmd.title.toLowerCase().includes(query.toLowerCase()) ||
    (cmd.subtitle && cmd.subtitle.toLowerCase().includes(query.toLowerCase())) ||
    cmd.category === 'ai-results' // AI results are already filtered server-side
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, filteredCommands.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, filteredCommands, onClose]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Reset state when closed
  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setAiResult(null);
      setAiSearching(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const categories = aiResult && aiCommands.length > 0
    ? ['ai-results', 'navigation', 'actions']
    : ['search', 'navigation', 'actions'];

  const categoryLabels: Record<string, string> = {
    'ai-results': 'AI Search Results',
    search: 'Search Results',
    navigation: 'Quick Navigation',
    actions: 'Quick Actions',
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-start justify-center pt-[20vh]">
      <div className="w-full max-w-2xl bg-card border-2 border-border rounded-xl shadow-2xl overflow-hidden">
        {/* Search Input */}
        <div className="p-4 border-b border-border">
          <div className="relative">
            {aiSearchEnabled ? (
              <Brain className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-violet-500" />
            ) : (
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            )}
            <Input
              autoFocus
              placeholder={aiSearchEnabled
                ? 'Ask anything... "unresolved color grading notes" or "who is working on audio?"'
                : 'Search anything... (projects, comments, tasks, versions)'
              }
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-10 h-12 text-base border-none focus-visible:ring-0"
            />
            {aiSearching && (
              <Loader2 className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-violet-500 animate-spin" />
            )}
          </div>
          {/* AI intent interpretation */}
          {aiResult && query.length >= 2 && (
            <div className="flex items-center gap-1.5 mt-2 px-1">
              <Sparkles className="w-3 h-3 text-violet-500 shrink-0" />
              <span className="text-xs text-violet-600">{aiResult.interpretedIntent}</span>
              <span className="text-[10px] text-muted-foreground ml-auto">
                {aiResult.searchTimeMs}ms
              </span>
            </div>
          )}
        </div>

        {/* Results */}
        <div className="max-h-[400px] overflow-y-auto">
          {filteredCommands.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No results found for "{query}"</p>
            </div>
          ) : (
            <div>
              {categories.map((category) => {
                const categoryCommands = filteredCommands.filter(cmd => cmd.category === category);
                if (categoryCommands.length === 0) return null;

                return (
                  <div key={category}>
                    <div className={`px-4 py-2 text-xs font-semibold uppercase flex items-center gap-1.5 ${
                      category === 'ai-results'
                        ? 'text-violet-600 bg-violet-500/5'
                        : 'text-muted-foreground bg-muted/30'
                    }`}>
                      {category === 'ai-results' && <Brain className="w-3 h-3" />}
                      {categoryLabels[category]}
                      {category === 'ai-results' && (
                        <Badge variant="secondary" className="text-[9px] px-1.5 py-0 bg-violet-500/10 text-violet-600 ml-1">
                          AI
                        </Badge>
                      )}
                    </div>
                    {categoryCommands.map((command) => {
                      const globalIndex = filteredCommands.indexOf(command);
                      const Icon = command.icon;
                      const isAI = command.category === 'ai-results';
                      return (
                        <button
                          key={command.id}
                          onClick={() => {
                            command.action();
                            onClose();
                          }}
                          className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                            globalIndex === selectedIndex
                              ? isAI
                                ? 'bg-violet-500/10 border-l-4 border-violet-500'
                                : 'bg-primary/10 border-l-4 border-primary'
                              : 'hover:bg-muted/50'
                          }`}
                        >
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            globalIndex === selectedIndex
                              ? isAI
                                ? 'bg-violet-500/20 text-violet-600'
                                : 'bg-primary/20 text-primary'
                              : 'bg-muted text-muted-foreground'
                          }`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">{command.title}</div>
                            {command.subtitle && (
                              <div className="text-sm text-muted-foreground truncate">{command.subtitle}</div>
                            )}
                          </div>
                          {isAI && (
                            <ArrowRight className="w-4 h-4 text-muted-foreground/50 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {/* AI search suggestions */}
          {aiResult && aiResult.suggestions.length > 0 && query.length >= 2 && (
            <div className="px-4 py-2 border-t border-border bg-violet-500/5">
              <span className="text-[10px] font-medium text-violet-600 uppercase tracking-wider">Try asking</span>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {aiResult.suggestions.map((suggestion, i) => (
                  <button
                    key={i}
                    onClick={() => setQuery(suggestion.replace('Try: "', '').replace('"', ''))}
                    className="text-[11px] px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-600 hover:bg-violet-500/20 transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-border bg-muted/30 flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <kbd className="px-2 py-1 bg-background border border-border rounded">↑↓</kbd>
              <span>Navigate</span>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="px-2 py-1 bg-background border border-border rounded">↵</kbd>
              <span>Select</span>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="px-2 py-1 bg-background border border-border rounded">Esc</kbd>
              <span>Close</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {aiSearchEnabled && (
              <Badge variant="secondary" className="text-[9px] bg-violet-500/10 text-violet-600 gap-0.5">
                <Brain className="w-2.5 h-2.5" />
                AI Search
              </Badge>
            )}
            <span>
              Press <kbd className="px-2 py-1 bg-background border border-border rounded">⌘K</kbd> anytime
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}