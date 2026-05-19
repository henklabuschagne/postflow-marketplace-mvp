/**
 * PostFlow — useApi Hook
 *
 * Generic hook for calling mock API endpoints with automatic
 * loading, error, and data state management.
 *
 * Usage:
 *   const { data, loading, error, execute } = useApiCall(
 *     () => api.projects.getProjects()
 *   );
 *
 *   // For mutations:
 *   const { loading, error, execute } = useApiMutation(
 *     (data) => api.projects.createProject(data)
 *   );
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import type { ApiResult } from '../lib/api/types';
import { isApiError } from '../lib/api/types';

// ─── Types ──────────────────────────────────────────────────────────

export interface UseApiCallResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  /** Re-execute the query */
  refetch: () => Promise<void>;
  /** Manually set data (optimistic updates) */
  setData: (data: T | null) => void;
}

export interface UseApiMutationResult<TInput, TOutput> {
  data: TOutput | null;
  loading: boolean;
  error: string | null;
  /** Execute the mutation */
  execute: (...args: TInput extends void ? [] : [TInput]) => Promise<TOutput | null>;
  /** Reset mutation state */
  reset: () => void;
}

// ─── useApiCall (for queries — auto-fires on mount) ─────────────────

export function useApiCall<T>(
  apiFn: () => Promise<ApiResult<T>>,
  options?: {
    /** Skip auto-fetch on mount */
    skip?: boolean;
    /** Dependencies that trigger refetch */
    deps?: any[];
  }
): UseApiCallResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!options?.skip);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const apiFnRef = useRef(apiFn);
  apiFnRef.current = apiFn;

  const refetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await apiFnRef.current();
      if (!mountedRef.current) return;
      if (isApiError(result)) {
        setError(result.error.message);
        setData(null);
      } else {
        setData(result.data);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err instanceof Error ? err.message : 'Unknown error');
      setData(null);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (!options?.skip) {
      refetch();
    }
  }, [...(options?.deps || []), options?.skip]);

  return { data, loading, error, refetch, setData };
}

// ─── useApiMutation (for writes — fires on demand) ──────────────────

export function useApiMutation<TInput = void, TOutput = unknown>(
  apiFn: (...args: TInput extends void ? [] : [TInput]) => Promise<ApiResult<TOutput>>
): UseApiMutationResult<TInput, TOutput> {
  const [data, setData] = useState<TOutput | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const execute = useCallback(
    async (...args: TInput extends void ? [] : [TInput]): Promise<TOutput | null> => {
      setLoading(true);
      setError(null);
      try {
        const result = await (apiFn as Function)(...args);
        if (!mountedRef.current) return null;
        if (isApiError(result)) {
          setError(result.error.message);
          setData(null);
          return null;
        }
        setData(result.data);
        return result.data;
      } catch (err) {
        if (!mountedRef.current) return null;
        const msg = err instanceof Error ? err.message : 'Unknown error';
        setError(msg);
        setData(null);
        return null;
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    },
    [apiFn]
  );

  const reset = useCallback(() => {
    setData(null);
    setLoading(false);
    setError(null);
  }, []);

  return { data, loading, error, execute, reset };
}
