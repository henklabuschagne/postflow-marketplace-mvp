/**
 * useAIUsageTracking — Frontend usage tracking hook for AI features.
 *
 * Wraps AI API calls with:
 *   - Timing (latency measurement)
 *   - Token estimation (mirrors backend's 1 token ≈ 4 chars heuristic)
 *   - Session-level usage accumulation
 *   - Automatic recording to the backend via POST /api/v1/ai/usage/record
 *
 * The backend's RecordUsage() already records every call server-side.
 * This hook provides the *frontend* with real-time visibility into usage
 * and feeds the AIUsageDashboard with session-level metrics.
 *
 * Usage:
 *   const { trackAICall, sessionUsage, resetSession } = useAIUsageTracking();
 *   const result = await trackAICall('subtitle_transcription', () => api.aiFeatures.transcribe(req));
 */

import { useState, useCallback, useRef } from 'react';
import { api } from '../lib/api';
import { isApiSuccess, isApiError } from '../lib/api/types';
import type { AIFeatureId } from '../types/ai.types';
import type { ApiResult } from '../lib/api/types';

// ─── Types ──────────────────────────────────────────────────────────

export interface AIUsageEntry {
  featureId: AIFeatureId;
  timestamp: string;
  latencyMs: number;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  estimatedCostUsd: number;
  success: boolean;
  error?: string;
}

export interface AISessionUsage {
  totalCalls: number;
  totalTokens: number;
  totalCostUsd: number;
  avgLatencyMs: number;
  byFeature: Record<string, { calls: number; tokens: number; costUsd: number; avgLatencyMs: number }>;
  entries: AIUsageEntry[];
}

// ─── Token estimation ───────────────────────────────────────────────

// Fix #12: Improved token estimation with model-aware heuristics
// GPT/Claude tokenizers average ~3.5-4 chars/token for English,
// but CJK languages, code, and structured JSON differ significantly
function estimateTokens(text: string): number {
  if (!text) return 0;
  const len = text.length;

  // Detect high-entropy content (JSON, code) — typically fewer chars per token
  const jsonLike = text.startsWith('{') || text.startsWith('[');
  const codeLike = (text.match(/[{}();=<>]/g)?.length || 0) > len * 0.05;

  // CJK characters use ~1-2 tokens per character
  const cjkChars = (text.match(/[\u3000-\u9fff\uac00-\ud7af]/g)?.length || 0);
  const cjkTokens = cjkChars * 1.5;
  const nonCjkLen = len - cjkChars;

  const charsPerToken = jsonLike || codeLike ? 3.0 : 3.7;
  return Math.ceil(cjkTokens + nonCjkLen / charsPerToken);
}

// Cost estimation using provider-specific pricing
// Falls back to Claude-class pricing if model is unknown
const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  'gpt-4o': { input: 0.0025, output: 0.01 },
  'gpt-4o-mini': { input: 0.00015, output: 0.0006 },
  'claude-sonnet-4-20250514': { input: 0.003, output: 0.015 },
  'claude-3-5-sonnet-20241022': { input: 0.003, output: 0.015 },
  'claude-3-haiku-20240307': { input: 0.00025, output: 0.00125 },
  'gemini-2.0-flash': { input: 0.0001, output: 0.0004 },
  'grok-3': { input: 0.003, output: 0.015 },
};

function estimateCost(inputTokens: number, outputTokens: number, modelId?: string): number {
  const pricing = modelId ? MODEL_PRICING[modelId] : undefined;
  const inputRate = pricing?.input ?? 0.003;
  const outputRate = pricing?.output ?? 0.015;
  return (inputTokens * inputRate + outputTokens * outputRate) / 1000;
}

// Fix #11: Cooldown tracking to prevent rapid-fire AI calls
const COOLDOWN_MS = 2000; // 2-second cooldown between calls to the same feature
const lastCallTimestamps: Map<string, number> = new Map();

function isCoolingDown(featureId: string): boolean {
  const lastCall = lastCallTimestamps.get(featureId);
  if (!lastCall) return false;
  return Date.now() - lastCall < COOLDOWN_MS;
}

function recordCallTimestamp(featureId: string): void {
  lastCallTimestamps.set(featureId, Date.now());
}

// ─── Hook ───────────────────────────────────────────────────────────

export function useAIUsageTracking() {
  const [sessionUsage, setSessionUsage] = useState<AISessionUsage>({
    totalCalls: 0,
    totalTokens: 0,
    totalCostUsd: 0,
    avgLatencyMs: 0,
    byFeature: {},
    entries: [],
  });

  // Ref to avoid stale closure in trackAICall
  const sessionRef = useRef(sessionUsage);
  sessionRef.current = sessionUsage;

  /**
   * Wrap an AI API call with usage tracking.
   * Returns the same ApiResult<T> as the underlying call.
   */
  const trackAICall = useCallback(async <T,>(
    featureId: AIFeatureId,
    apiCallFn: () => Promise<ApiResult<T>>,
    /** Optional: pass the request object to estimate input tokens */
    requestPayload?: unknown,
  ): Promise<ApiResult<T>> => {
    // Fix #11: Check cooldown to prevent rapid-fire duplicate calls
    if (isCoolingDown(featureId)) {
      return {
        success: false,
        error: { code: 'COOLDOWN', message: `Please wait before making another ${featureId} request`, statusCode: 429 },
      } as ApiResult<T>;
    }
    recordCallTimestamp(featureId);

    const startTime = performance.now();
    let success = false;
    let result: ApiResult<T>;
    let errorMsg: string | undefined;

    try {
      result = await apiCallFn();
      success = isApiSuccess(result);
      if (!success) {
        errorMsg = isApiError(result) ? result.error?.message || 'API call failed' : 'API call failed';
      }
    } catch (err) {
      const latencyMs = Math.round(performance.now() - startTime);
      errorMsg = err instanceof Error ? err.message : 'Unknown error';

      // Record the failed call
      const entry: AIUsageEntry = {
        featureId,
        timestamp: new Date().toISOString(),
        latencyMs,
        estimatedInputTokens: 0,
        estimatedOutputTokens: 0,
        estimatedCostUsd: 0,
        success: false,
        error: errorMsg,
      };
      updateSession(entry);

      throw err;
    }

    const latencyMs = Math.round(performance.now() - startTime);
    const inputTokens = estimateTokens(requestPayload ? JSON.stringify(requestPayload) : '');
    const outputTokens = success && isApiSuccess(result!) ? estimateTokens(JSON.stringify(result!.data || '')) : 0;
    const costUsd = estimateCost(inputTokens, outputTokens);

    const entry: AIUsageEntry = {
      featureId,
      timestamp: new Date().toISOString(),
      latencyMs,
      estimatedInputTokens: inputTokens,
      estimatedOutputTokens: outputTokens,
      estimatedCostUsd: costUsd,
      success,
      error: errorMsg,
    };

    updateSession(entry);

    // Fire-and-forget: record usage to the backend for analytics
    // (the backend also records server-side, this is supplementary client-side tracking)
    if (success) {
      recordUsageToBackend(featureId, inputTokens, outputTokens, costUsd, latencyMs).catch(() => {
        // Non-fatal — usage recording should never break the UX
      });
    }

    return result;
  }, []);

  const updateSession = useCallback((entry: AIUsageEntry) => {
    setSessionUsage(prev => {
      const totalTokens = entry.estimatedInputTokens + entry.estimatedOutputTokens;
      const newEntries = [...prev.entries, entry];
      const newTotalCalls = prev.totalCalls + 1;
      const newTotalTokens = prev.totalTokens + totalTokens;
      const newTotalCost = prev.totalCostUsd + entry.estimatedCostUsd;
      const newAvgLatency = Math.round(
        (prev.avgLatencyMs * prev.totalCalls + entry.latencyMs) / newTotalCalls
      );

      // Update per-feature stats
      const featureKey = entry.featureId;
      const prevFeature = prev.byFeature[featureKey] || { calls: 0, tokens: 0, costUsd: 0, avgLatencyMs: 0 };
      const newFeatureCalls = prevFeature.calls + 1;
      const byFeature = {
        ...prev.byFeature,
        [featureKey]: {
          calls: newFeatureCalls,
          tokens: prevFeature.tokens + totalTokens,
          costUsd: prevFeature.costUsd + entry.estimatedCostUsd,
          avgLatencyMs: Math.round(
            (prevFeature.avgLatencyMs * prevFeature.calls + entry.latencyMs) / newFeatureCalls
          ),
        },
      };

      return {
        totalCalls: newTotalCalls,
        totalTokens: newTotalTokens,
        totalCostUsd: newTotalCost,
        avgLatencyMs: newAvgLatency,
        byFeature,
        entries: newEntries,
      };
    });
  }, []);

  const resetSession = useCallback(() => {
    setSessionUsage({
      totalCalls: 0,
      totalTokens: 0,
      totalCostUsd: 0,
      avgLatencyMs: 0,
      byFeature: {},
      entries: [],
    });
  }, []);

  return {
    /** Wrap an AI API call to automatically track usage */
    trackAICall,
    /** Current session's accumulated usage stats */
    sessionUsage,
    /** Reset the session counters */
    resetSession,
  };
}

// ─── Backend recording ──────────────────────────────────────────────

/**
 * Record usage to the backend analytics endpoint.
 * This is supplementary to the server-side RecordUsage() that already
 * fires inside AIFeaturesController — it provides client-side timing
 * and helps populate the usage dashboard in real-time.
 */
async function recordUsageToBackend(
  featureId: string,
  inputTokens: number,
  outputTokens: number,
  estimatedCostUsd: number,
  latencyMs: number,
): Promise<void> {
  try {
    await api.aiFeatures.recordUsage({
      featureId,
      inputTokens,
      outputTokens,
      estimatedCostUsd,
      latencyMs,
      success: true,
    });
  } catch {
    // Silently fail — usage recording is non-critical
  }
}