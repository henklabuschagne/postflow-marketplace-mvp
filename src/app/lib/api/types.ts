/**
 * PostFlow Mock API — Response Types
 *
 * These types mirror the shape of a .NET 8 Web API response envelope.
 * When the real backend is built, these same types are used by the
 * frontend — only the transport layer (fetch vs appStore) changes.
 *
 * .NET equivalent:
 *   public class ApiResponse<T> {
 *     public bool Success { get; set; }
 *     public T? Data { get; set; }
 *     public ApiError? Error { get; set; }
 *     public DateTime Timestamp { get; set; }
 *   }
 */

// ─── Standard API Envelope ──────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error: null;
  timestamp: string;
  /** Simulated HTTP status code */
  statusCode: number;
}

export interface ApiErrorResponse {
  success: false;
  data: null;
  error: ApiError;
  timestamp: string;
  statusCode: number;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, string[]>;
}

/** Discriminated union — every API call returns one of these */
export type ApiResult<T> = ApiResponse<T> | ApiErrorResponse;

// ─── Paginated Response ─────────────────────────────────────────────

export interface PaginatedData<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export type PaginatedResponse<T> = ApiResult<PaginatedData<T>>;

// ─── Query Parameters ───────────────────────────────────────────────

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface SortParams {
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface FilterParams {
  search?: string;
  status?: string;
  [key: string]: string | undefined;
}

export type ListParams = PaginationParams & SortParams & FilterParams;

// ─── Helper: type guard ─────────────────────────────────────────────

export function isApiError(result: ApiResult<unknown>): result is ApiErrorResponse {
  return !result.success;
}

export function isApiSuccess<T>(result: ApiResult<T>): result is ApiResponse<T> {
  return result.success;
}
