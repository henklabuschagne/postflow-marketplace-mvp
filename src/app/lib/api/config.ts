/**
 * PostFlow API — Configuration & Transport Layer
 *
 * Provides both mock and real API transports.
 * When `apiConfig.useMockBackend` is true, all API calls go through
 * the in-memory mock handlers (simulated latency + error injection).
 * When false, all calls go through `fetch()` to the real .NET backend.
 *
 * To switch to the real backend:
 *   1. Set `apiConfig.useMockBackend = false`
 *   2. Set `apiConfig.baseUrl` to your .NET API URL
 *   3. Ensure JWT auth is configured (login flow writes to localStorage)
 */

import type { ApiResponse, ApiErrorResponse, ApiResult, PaginatedData } from './types';

// ─── Configuration ──────────────────────────────────────────────────

export const apiConfig = {
  /** Toggle between mock and real backend. Set to false to use real .NET API. */
  useMockBackend: true,

  /** Base URL for real API (e.g., 'http://localhost:5000/api/v1' or '/api/v1') */
  baseUrl: '/api/v1',

  /** Simulated network latency range in ms [min, max] (mock mode only) */
  latency: { min: 80, max: 250 } as { min: number; max: number },

  /**
   * Error simulation rate (0 = never, 1 = always). Mock mode only.
   * Set to 0 for normal development; bump to 0.1–0.3 for resilience testing.
   */
  errorRate: 0,

  /** Whether to log API calls to console (dev only) */
  logging: false,

  /** LocalStorage key for JWT access token */
  tokenKey: 'postflow_access_token',

  /** LocalStorage key for JWT refresh token */
  refreshTokenKey: 'postflow_refresh_token',

  /** Request timeout in ms */
  timeout: 30_000,

  /** RES-007: Retry configuration for transient 5xx errors */
  retry: {
    /** HTTP status codes that should trigger a retry */
    retryableStatuses: [500, 502, 503] as number[],
    /** Maximum number of retry attempts */
    maxRetries: 2,
    /** Base delay between retries in ms (doubled on each attempt) */
    retryDelay: 1000,
  },
};

// ─── JWT Token Management ───────────────────────────────────────────

let cachedToken: string | null = null;

/** Get the current JWT access token */
export function getAccessToken(): string | null {
  if (cachedToken) return cachedToken;
  try {
    cachedToken = localStorage.getItem(apiConfig.tokenKey);
    return cachedToken;
  } catch {
    return null;
  }
}

/** Set the JWT access token (called after login/refresh) */
export function setAccessToken(token: string | null): void {
  cachedToken = token;
  try {
    if (token) {
      localStorage.setItem(apiConfig.tokenKey, token);
    } else {
      localStorage.removeItem(apiConfig.tokenKey);
    }
  } catch {
    // localStorage unavailable (SSR, etc.)
  }
}

/** Get the JWT refresh token */
export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(apiConfig.refreshTokenKey);
  } catch {
    return null;
  }
}

/** Set the JWT refresh token */
export function setRefreshToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(apiConfig.refreshTokenKey, token);
    } else {
      localStorage.removeItem(apiConfig.refreshTokenKey);
    }
  } catch {
    // localStorage unavailable
  }
}

/** Clear all auth tokens (called on logout) */
export function clearTokens(): void {
  cachedToken = null;
  try {
    localStorage.removeItem(apiConfig.tokenKey);
    localStorage.removeItem(apiConfig.refreshTokenKey);
  } catch {
    // localStorage unavailable
  }
}

/** Check if the JWT token is expired */
export function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}

// ─── Token Refresh ──────────────────────────────────────────────────

let refreshPromise: Promise<string | null> | null = null;

/**
 * Attempt to refresh the access token using the refresh token.
 * Deduplicates concurrent refresh attempts.
 */
async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return null;

    try {
      const response = await fetch(`${apiConfig.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        clearTokens();
        return null;
      }

      const data = await response.json();
      if (data.accessToken) {
        setAccessToken(data.accessToken);
        if (data.refreshToken) setRefreshToken(data.refreshToken);
        return data.accessToken;
      }
      return null;
    } catch {
      clearTokens();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// ─── Real API Fetch Wrapper ─────────────────────────────────────────

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface FetchOptions {
  method?: HttpMethod;
  body?: unknown;
  params?: Record<string, unknown>;
  headers?: Record<string, string>;
  /** Skip auth header (for login/register endpoints) */
  noAuth?: boolean;
}

/**
 * Build a URL with query parameters from the base URL + path.
 */
function buildUrl(path: string, params?: FetchOptions['params']): string {
  const url = new URL(
    path.startsWith('http') ? path : `${apiConfig.baseUrl}${path}`,
    window.location.origin
  );

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

/**
 * Core fetch function that handles auth, retries, and response parsing.
 * Returns an ApiResult<T> envelope matching the mock API shape.
 */
export async function fetchApi<T>(
  path: string,
  options: FetchOptions = {}
): Promise<ApiResult<T>> {
  const { method = 'GET', body, params, headers: extraHeaders, noAuth } = options;

  // Build headers
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...extraHeaders,
  };

  // Add auth token (with auto-refresh)
  if (!noAuth) {
    let token = getAccessToken();

    if (token && isTokenExpired(token)) {
      token = await refreshAccessToken();
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const url = buildUrl(path, params);

  // Create abort controller for timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), apiConfig.timeout);

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      credentials: 'include',
    });

    clearTimeout(timeoutId);

    // Handle 401 — attempt token refresh and retry once
    if (response.status === 401 && !noAuth) {
      const newToken = await refreshAccessToken();
      if (newToken) {
        headers['Authorization'] = `Bearer ${newToken}`;
        const retryResponse = await fetch(url, {
          method,
          headers,
          body: body ? JSON.stringify(body) : undefined,
          credentials: 'include',
        });
        return await parseResponse<T>(retryResponse);
      }

      // Refresh failed — redirect to login
      clearTokens();
      window.dispatchEvent(new CustomEvent('postflow:auth-expired'));

      return {
        success: false,
        data: null,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Session expired. Please log in again.',
        },
        timestamp: new Date().toISOString(),
        statusCode: 401,
      } as ApiErrorResponse as unknown as ApiResult<T>;
    }

    // RES-007 fix: Retry transient 5xx errors with exponential backoff
    // SPA-007 fix: Only retry safe/idempotent methods (GET, HEAD) to prevent duplicate resource creation
    if (apiConfig.retry.retryableStatuses.includes(response.status) && (method === 'GET' || method === 'HEAD')) {
      const { maxRetries, retryDelay } = apiConfig.retry;
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        const delay = retryDelay * Math.pow(2, attempt - 1);
        if (apiConfig.logging) {
          console.log(`[API] ${method} ${path} → ${response.status}, retrying in ${delay}ms (attempt ${attempt}/${maxRetries})`);
        }
        await new Promise(resolve => setTimeout(resolve, delay));

        try {
          const retryController = new AbortController();
          const retryTimeoutId = setTimeout(() => retryController.abort(), apiConfig.timeout);
          const retryResponse = await fetch(url, {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined,
            signal: retryController.signal,
            credentials: 'include',
          });
          clearTimeout(retryTimeoutId);

          if (!apiConfig.retry.retryableStatuses.includes(retryResponse.status)) {
            return await parseResponse<T>(retryResponse);
          }
          // If still 5xx on the last attempt, fall through to return the error
          if (attempt === maxRetries) {
            return await parseResponse<T>(retryResponse);
          }
        } catch {
          if (attempt === maxRetries) break;
        }
      }
    }

    return await parseResponse<T>(response);
  } catch (err) {
    clearTimeout(timeoutId);

    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        success: false,
        data: null,
        error: {
          code: 'TIMEOUT',
          message: `Request timed out after ${apiConfig.timeout}ms`,
        },
        timestamp: new Date().toISOString(),
        statusCode: 408,
      } as ApiErrorResponse as unknown as ApiResult<T>;
    }

    if (apiConfig.logging) {
      console.error(`[API] ${method} ${path} → NETWORK ERROR`, err);
    }

    return {
      success: false,
      data: null,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Unable to connect to the server. Please check your connection.',
      },
      timestamp: new Date().toISOString(),
      statusCode: 0,
    } as ApiErrorResponse as unknown as ApiResult<T>;
  }
}

/**
 * Parse a fetch Response into an ApiResult<T>.
 * Handles both the .NET envelope format and raw JSON responses.
 */
async function parseResponse<T>(response: Response): Promise<ApiResult<T>> {
  const timestamp = new Date().toISOString();

  if (response.status === 204) {
    return {
      success: true,
      data: null as unknown as T,
      error: null,
      timestamp,
      statusCode: 204,
    };
  }

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    if (response.ok) {
      return { success: true, data: null as unknown as T, error: null, timestamp, statusCode: response.status };
    }
    return {
      success: false,
      data: null,
      error: { code: 'PARSE_ERROR', message: 'Failed to parse server response' },
      timestamp,
      statusCode: response.status,
    } as ApiErrorResponse as unknown as ApiResult<T>;
  }

  // If the response already matches our envelope format, use it directly
  if (data && typeof data === 'object' && 'success' in data) {
    return data as ApiResult<T>;
  }

  // Wrap raw .NET responses into our envelope format
  if (response.ok) {
    return { success: true, data: data as T, error: null, timestamp, statusCode: response.status };
  }

  // Error responses from .NET (may have { error, message, details } shape)
  const errorData = data as Record<string, unknown>;
  return {
    success: false,
    data: null,
    error: {
      code: (errorData.error as string) || `HTTP_${response.status}`,
      message: (errorData.message as string) || (errorData.error as string) || response.statusText,
      details: errorData.details as Record<string, string[]> | undefined,
    },
    timestamp,
    statusCode: response.status,
  } as ApiErrorResponse as unknown as ApiResult<T>;
}

// ─── Convenience Methods ───────────────────────────────────────────

/** GET request */
export function apiGet<T>(path: string, params?: FetchOptions['params']): Promise<ApiResult<T>> {
  return fetchApi<T>(path, { method: 'GET', params });
}

/** POST request */
export function apiPost<T>(path: string, body?: unknown, params?: FetchOptions['params']): Promise<ApiResult<T>> {
  return fetchApi<T>(path, { method: 'POST', body, params });
}

/** PUT request */
export function apiPut<T>(path: string, body?: unknown): Promise<ApiResult<T>> {
  return fetchApi<T>(path, { method: 'PUT', body });
}

/** PATCH request */
export function apiPatch<T>(path: string, body?: unknown): Promise<ApiResult<T>> {
  return fetchApi<T>(path, { method: 'PATCH', body });
}

/** DELETE request */
export function apiDelete<T>(path: string): Promise<ApiResult<T>> {
  return fetchApi<T>(path, { method: 'DELETE' });
}

// ─── Simulated Latency (mock mode only) ─────────────────────────────

export function simulateLatency(): Promise<void> {
  const { min, max } = apiConfig.latency;
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  return new Promise(resolve => setTimeout(resolve, delay));
}

// ─── Response Builders (used by mock modules) ───────────────────────

export function successResponse<T>(data: T, statusCode: number = 200): ApiResponse<T> {
  return {
    success: true,
    data,
    error: null,
    timestamp: new Date().toISOString(),
    statusCode,
  };
}

export function errorResponse(
  code: string,
  message: string,
  statusCode: number = 400,
  details?: Record<string, string[]>
): ApiErrorResponse {
  return {
    success: false,
    data: null,
    error: { code, message, details },
    timestamp: new Date().toISOString(),
    statusCode,
  };
}

export function notFoundResponse(entity: string, id: string): ApiErrorResponse {
  return errorResponse(
    'NOT_FOUND',
    `${entity} with id '${id}' was not found`,
    404
  );
}

export function validationErrorResponse(
  details: Record<string, string[]>
): ApiErrorResponse {
  return errorResponse(
    'VALIDATION_ERROR',
    'One or more validation errors occurred',
    422,
    details
  );
}

// ─── Pagination Helper ──────────────────────────────────────────────

export function paginateArray<T>(
  items: T[],
  page: number = 1,
  pageSize: number = 25
): PaginatedData<T> {
  const totalCount = items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  const start = (safePage - 1) * pageSize;
  const end = start + pageSize;

  return {
    items: items.slice(start, end),
    totalCount,
    page: safePage,
    pageSize,
    totalPages,
    hasNextPage: safePage < totalPages,
    hasPreviousPage: safePage > 1,
  };
}

// ─── Random Error Injection (mock mode only) ────────────────────────

export function shouldSimulateError(): boolean {
  return Math.random() < apiConfig.errorRate;
}

export function simulatedServerError(): ApiErrorResponse {
  return errorResponse(
    'INTERNAL_SERVER_ERROR',
    'An unexpected error occurred. Please try again.',
    500
  );
}

// ─── Unified Mock API Call Wrapper ──────────────────────────────────

/**
 * Wraps every mock API call with latency simulation, error injection, and logging.
 * Used by all /lib/api/*.ts modules when `apiConfig.useMockBackend` is true.
 *
 * Usage:
 *   return mockApiCall('GET /api/projects', () => {
 *     return successResponse(appStore.projects);
 *   });
 */
export async function mockApiCall<T>(
  endpoint: string,
  handler: () => ApiResult<T>
): Promise<ApiResult<T>> {
  // Simulate network latency
  await simulateLatency();

  // Optionally inject random errors
  if (shouldSimulateError()) {
    const err = simulatedServerError();
    if (apiConfig.logging) {
      console.log(`[MockAPI] ${endpoint} → ERROR (simulated)`, err);
    }
    return err as unknown as ApiResult<T>;
  }

  // Execute handler
  const result = handler();

  if (apiConfig.logging) {
    console.log(`[MockAPI] ${endpoint} →`, result.success ? 'OK' : 'ERROR', result);
  }

  return result;
}

// ─── Dual-Mode API Call Wrapper ─────────────────────────────────────

/**
 * Routes API calls to either the mock handler or the real .NET backend
 * based on `apiConfig.useMockBackend`.
 *
 * Usage:
 *   return apiCall(
 *     'GET /api/v1/projects',      // label for logging
 *     '/projects',                   // real API path (appended to baseUrl)
 *     () => successResponse(mock),   // mock handler
 *     { method: 'GET' }              // fetch options for real mode
 *   );
 *
 * For mutations:
 *   return apiCall(
 *     'POST /api/v1/projects',
 *     '/projects',
 *     () => successResponse(created),
 *     { method: 'POST', body: payload }
 *   );
 *
 * With adapter (Phase 5 — transforms real backend DTOs to FE types):
 *   return apiCall(
 *     'GET /api/v1/projects',
 *     '/projects',
 *     () => successResponse(mockProjects),
 *     { method: 'GET', adapter: adaptProjects }
 *   );
 */
export async function apiCall<T, R = T>(
  endpoint: string,
  realPath: string,
  mockHandler: () => ApiResult<T>,
  options?: Omit<FetchOptions, 'params'> & {
    params?: FetchOptions['params'];
    /** Phase 5 adapter: transforms raw backend DTO (R) → frontend type (T).
     *  Only applied in real-backend mode. Mock handlers already return FE types. */
    adapter?: (raw: R) => T;
  }
): Promise<ApiResult<T>> {
  if (apiConfig.useMockBackend) {
    return mockApiCall(endpoint, mockHandler);
  }

  const { adapter, ...fetchOpts } = options ?? {};
  const result = await fetchApi<R>(realPath, fetchOpts);

  // Apply adapter to transform backend DTOs → frontend types
  if (adapter && result.success && result.data != null) {
    return {
      ...result,
      data: adapter(result.data),
    } as ApiResult<T>;
  }

  return result as unknown as ApiResult<T>;
}