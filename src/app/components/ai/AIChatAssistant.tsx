/**
 * AI Chat Assistant — Global floating widget.
 * Gated behind useAI().isFeatureEnabled('chat_assistant').
 * Renders in AppContent only when AI is active.
 */
import { useState, useRef, useEffect } from 'react';
import { api } from '../../lib/api';
import { isApiSuccess } from '../../lib/api/types';
import type { ChatMessage } from '../../lib/api/aiFeatures';
import { Brain, X, Send, Loader2, MessageSquare, Minimize2, Maximize2, Sparkles } from 'lucide-react';
import { useAIUsageTracking } from '../../hooks/useAIUsageTracking';

export function AIChatAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { trackAICall } = useAIUsageTracking();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || loading) return;

    const userMessage: ChatMessage = { role: 'user', content: msg, timestamp: new Date().toISOString() };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    // Fix #13: Attempt streaming first, fall back to regular API call
    const req = { message: msg, history: messages, projectContext: {} };
    const streamUrl = `/api/v1/ai/features/chat/stream`;
    let streamed = false;

    try {
      // Try SSE streaming for real-time token display
      const response = await fetch(streamUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token') || ''}`,
        },
        body: JSON.stringify(req),
      });

      if (response.ok && response.headers.get('content-type')?.includes('text/event-stream')) {
        streamed = true;
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let accumulated = '';
        const streamTimestamp = new Date().toISOString();

        // Add empty assistant message to stream into
        setMessages(prev => [...prev, { role: 'assistant', content: '', timestamp: streamTimestamp }]);

        if (reader) {
          let done = false;
          while (!done) {
            const { value, done: readerDone } = await reader.read();
            done = readerDone;
            if (value) {
              const chunk = decoder.decode(value, { stream: true });
              // Parse SSE events: "data: ..." lines
              const lines = chunk.split('\n');
              for (const line of lines) {
                if (line.startsWith('data: ')) {
                  const data = line.slice(6);
                  if (data === '[DONE]') break;
                  try {
                    const parsed = JSON.parse(data);
                    if (parsed.token) {
                      accumulated += parsed.token;
                      setMessages(prev => {
                        const updated = [...prev];
                        updated[updated.length - 1] = {
                          role: 'assistant',
                          content: accumulated,
                          timestamp: streamTimestamp,
                        };
                        return updated;
                      });
                    }
                  } catch { /* skip malformed SSE data */ }
                }
              }
            }
          }
        }
      }
    } catch {
      // Streaming not available — fall back to regular call
    }

    if (!streamed) {
      // Fallback: standard non-streaming API call
      const res = await trackAICall('chat_assistant', () => api.aiFeatures.chat(req), req);
      if (isApiSuccess(res)) {
        const assistantMessage: ChatMessage = {
          role: 'assistant',
          content: res.data.response,
          timestamp: res.data.generatedAt,
        };
        setMessages(prev => [...prev, assistantMessage]);
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: 'Sorry, I encountered an error processing your request. Please try again.',
          timestamp: new Date().toISOString(),
        }]);
      }
    }

    setLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Floating button when closed
  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 w-12 h-12 rounded-full bg-violet-600 text-white shadow-lg hover:bg-violet-700 transition-all hover:scale-105 flex items-center justify-center group"
        title="AI Assistant"
      >
        <Brain className="w-5 h-5" />
        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-green-500 border-2 border-white" />
      </button>
    );
  }

  return (
    <div className={`fixed z-40 bg-white border border-zinc-200 shadow-2xl rounded-xl overflow-hidden flex flex-col transition-all ${
      isMinimized
        ? 'bottom-6 right-6 w-72 h-12'
        : 'bottom-6 right-6 w-96 h-[500px]'
    }`}>
      {/* Header */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-violet-600 to-violet-700 text-white flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4" />
          <span className="text-sm font-medium">PostFlow AI</span>
          <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded">Assistant</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 hover:bg-white/10 rounded"
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 hover:bg-white/10 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="w-12 h-12 rounded-full bg-violet-500/10 flex items-center justify-center mb-3">
                  <Sparkles className="w-6 h-6 text-violet-500" />
                </div>
                <p className="text-sm font-medium text-zinc-700">Hi! I'm your PostFlow AI assistant.</p>
                <p className="text-xs text-zinc-400 mt-1 max-w-[250px]">
                  Ask me about project status, tasks, comments, schedules, or versions.
                </p>
                <div className="flex flex-wrap justify-center gap-1.5 mt-4">
                  {[
                    'What\'s the project status?',
                    'Are we on track?',
                    'Summarize feedback',
                    'What changed in v5?',
                  ].map(suggestion => (
                    <button
                      key={suggestion}
                      onClick={() => { setInput(suggestion); }}
                      className="text-[10px] px-2.5 py-1 rounded-full bg-violet-50 text-violet-600 hover:bg-violet-100 transition-colors border border-violet-200"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-lg px-3 py-2 ${
                  msg.role === 'user'
                    ? 'bg-violet-600 text-white'
                    : 'bg-zinc-100 text-zinc-800'
                }`}>
                  {msg.role === 'assistant' ? (
                    <div className="text-xs whitespace-pre-line leading-relaxed">
                      {msg.content.split('\n').map((line, li) => {
                        // Simple markdown-like rendering
                        const bolded = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                        return <p key={li} className={li > 0 ? 'mt-1' : ''} dangerouslySetInnerHTML={{ __html: bolded }} />;
                      })}
                    </div>
                  ) : (
                    <p className="text-xs">{msg.content}</p>
                  )}
                  <p className={`text-[9px] mt-1 ${msg.role === 'user' ? 'text-violet-200' : 'text-zinc-400'}`}>
                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-zinc-100 rounded-lg px-3 py-2 flex items-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin text-violet-500" />
                  <span className="text-xs text-zinc-500">Thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-zinc-100 shrink-0">
            <div className="flex items-end gap-2">
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about your project..."
                rows={1}
                className="flex-1 text-xs border border-zinc-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-violet-400 max-h-20"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || loading}
                className="p-2 rounded-lg bg-violet-600 text-white hover:bg-violet-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[9px] text-zinc-400 mt-1">Press Enter to send · Shift+Enter for new line</p>
          </div>
        </>
      )}
    </div>
  );
}