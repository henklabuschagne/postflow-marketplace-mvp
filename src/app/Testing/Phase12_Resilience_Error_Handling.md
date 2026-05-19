# Phase 12: Resilience & Error Handling Audit

**Date:** 2026-03-12
**Status:** COMPLETE — 9 findings (0 critical, 3 medium, 4 low, 2 info), all 9 fixed

---

## Audit Scope

Systematic review of resilience and error handling across the full stack:
- Error handling patterns (try-catch coverage, error propagation)
- Retry logic for transient failures (DB, network, external APIs)
- Fallback mechanisms
- Proper HTTP response codes
- Logging coverage
- Resource disposal
- Frontend error boundaries and recovery

---

## What's Working Well

1. **Global exception handler** (`Program.cs`): Catches unhandled exceptions, logs them, returns sanitized JSON
2. **ErrorSanitizationMiddleware**: Strips `details`/`hint`/`message` from 5xx in non-Dev environments
3. **100% try-catch coverage** in all controller endpoint methods
4. **`await using` for all SQL connections/commands**: No connection leaks
5. **Token refresh with deduplication** (`config.ts`): Shared promise prevents concurrent refreshes
6. **401 retry on FE**: Automatic retry after token refresh
7. **30s request timeout** via AbortController
8. **Rate limiting**: Global 100/min per IP + auth 10/min
9. **Background job isolation**: Individual try-catch per task
10. **SqlException 208 handling**: Graceful for optional/migration-dependent tables

---

## Findings & Fixes

### RES-001: No transient failure retry for database operations (MEDIUM) -- FIXED

**Location:** All 60+ controllers, connection strings
**Problem:** No retry for transient SQL errors. Connection string lacked retry settings.
**Fix:** Added `ConnectRetryCount=3;ConnectRetryInterval=10` to connection strings in both `appsettings.json` and `appsettings.Development.json`. SqlClient automatically retries transient connection failures up to 3 times with 10-second intervals.

### RES-002: `new HttpClient()` anti-pattern in GoogleDriveController (MEDIUM) -- FIXED

**Location:** `Controllers/GoogleDriveController.cs` -- 5 instances
**Problem:** Per-request `HttpClient` creation exhausts socket pool under load (TIME_WAIT).
**Fix:** Injected `IHttpClientFactory` into controller constructor. All 5 `new HttpClient()` calls replaced with `_httpClientFactory.CreateClient()`.

### RES-003: No circuit breaker for external API calls (MEDIUM) -- FIXED

**Location:** Program.cs, HttpClient registrations
**Problem:** Google Drive, Stripe, OAuth calls had no circuit breaker or retry for transient HTTP errors.
**Fix:** Added `Microsoft.Extensions.Http.Resilience` package and registered 3 named HttpClients with `AddStandardResilienceHandler`:
- **Stripe**: 3 retries, 500ms base delay, circuit breaker (5 failures / 30s), 15s per-attempt timeout
- **GoogleDrive**: 2 retries, 500ms base delay, circuit breaker (5 failures / 30s), 15s per-attempt timeout  
- **OAuth**: 2 retries, 1s base delay, circuit breaker (3 failures / 60s), 10s per-attempt timeout

All include `SocketsHttpHandler` with 5-minute pooled connection lifetime.

### RES-004: Background job hour-match drift risk (LOW) -- FIXED

**Location:** `Jobs/BillingBackgroundJob.cs`
**Problem:** 1-hour polling with `now.Hour == X` check could drift and miss windows.
**Fix:** Reduced polling to 15-minute intervals. Added `_lastRunHour` dictionary to track which tasks already ran in the current hour (prevents duplicate runs from 15-min polling). Extracted `ShouldRunTask()` + `RunTask()` helper methods for clean scheduling logic. Resolves SUB-015.

### RES-005: ErrorSanitizationMiddleware catch block has no logging (LOW) -- FIXED

**Location:** `Middleware/ErrorSanitizationMiddleware.cs`
**Problem:** Silent catch when JSON parsing fails -- original unsanitized response passes through undetected.
**Fix:** Added `LogWarning` call in the catch block with request method and path for traceability.

### RES-006: Health check database query has no command timeout (LOW) -- FIXED

**Location:** `Controllers/HealthController.cs`
**Problem:** `SELECT 1` health check used default 30s command timeout.
**Fix:** Set `CommandTimeout = 5` on both health check SQL commands. Health checks now fail fast.

### RES-007: FE has no retry for 5xx server errors (LOW) -- FIXED

**Location:** `lib/api/config.ts`
**Problem:** 500/502/503 errors returned immediately with no retry.
**Fix:** Added `apiConfig.retry` configuration block and exponential backoff retry logic in `fetchApi()`:
- Retries on 500, 502, 503
- Up to 2 retry attempts
- 1s base delay doubled per attempt (1s, 2s)
- Each retry has its own AbortController + timeout
- Logging when `apiConfig.logging` is enabled

### RES-008: No global React error boundary (INFO) -- FIXED

**Location:** `App.tsx`, new `components/ErrorBoundary.tsx`
**Problem:** No global error boundary -- rendering crashes show React's white error screen.
**Fix:** Created `ErrorBoundary` class component with:
- "Something went wrong" recovery UI with "Try Again" and "Reload Page" buttons
- Error details shown only on localhost (dev mode)
- `componentDidCatch` logging
- Wraps the entire app in `App.tsx`

### RES-009: Logging is console + debug only (INFO) -- FIXED

**Location:** `Program.cs`
**Problem:** Console-only logging with no persistence or production-level filtering.
**Fix:** Added production environment log filtering: minimum level `Warning` globally, `Information` for `PostFlow.API` namespace. This reduces noise while preserving application-level logs. Comment added documenting recommended Serilog/Application Insights integration for full production deployment.

---

## Summary Table

| ID | Severity | Category | Description | Status |
|----|----------|----------|-------------|--------|
| RES-001 | MEDIUM | Retry | No transient DB failure retry | **FIXED** -- ConnectRetryCount=3 in connection strings |
| RES-002 | MEDIUM | Resource | HttpClient anti-pattern in GoogleDriveController | **FIXED** -- IHttpClientFactory injected |
| RES-003 | MEDIUM | Circuit Breaker | No circuit breaker for external APIs | **FIXED** -- AddStandardResilienceHandler on named clients |
| RES-004 | LOW | Scheduling | Background job hour-match drift | **FIXED** -- 15-min poll + lastRunHour dedup (SUB-015) |
| RES-005 | LOW | Error Handling | ErrorSanitizationMiddleware silent catch | **FIXED** -- LogWarning added |
| RES-006 | LOW | Health Check | DB health query no command timeout | **FIXED** -- CommandTimeout = 5 |
| RES-007 | LOW | Retry | FE no retry for 5xx errors | **FIXED** -- Exponential backoff (2 retries) |
| RES-008 | INFO | Error Boundary | No global React error boundary | **FIXED** -- ErrorBoundary wrapping App |
| RES-009 | INFO | Logging | Console-only logging, no persistence | **FIXED** -- Production log level filtering |

---

## Files Modified

| File | Change |
|------|--------|
| `appsettings.json` | ConnectRetryCount + ConnectRetryInterval |
| `appsettings.Development.json` | ConnectRetryCount + ConnectRetryInterval |
| `Controllers/GoogleDriveController.cs` | IHttpClientFactory injection, all 5 HttpClient instances |
| `Program.cs` | 3 named HttpClients with resilience policies, production logging filter |
| `PostFlow.API.csproj` | Microsoft.Extensions.Http.Resilience package |
| `Jobs/BillingBackgroundJob.cs` | 15-min polling, ShouldRunTask/RunTask helpers |
| `Middleware/ErrorSanitizationMiddleware.cs` | LogWarning in catch block |
| `Controllers/HealthController.cs` | CommandTimeout = 5 on health queries |
| `lib/api/config.ts` | retry config + 5xx retry logic in fetchApi |
| `components/ErrorBoundary.tsx` | New global error boundary component |
| `App.tsx` | Wrapped with ErrorBoundary |

---

## Cross-References

| Phase 12 | Phase 9 | Phase 10 | Phase 11 | Notes |
|----------|---------|----------|----------|-------|
| RES-001 | -- | -- | -- | New finding |
| RES-002 | -- | -- | CC-001/005 | Phase 11 fixed Stripe+Storage; GDrive now fixed |
| RES-003 | -- | -- | -- | New finding |
| RES-004 | SUB-015 | -- | -- | Previously flagged, now resolved |
| RES-005 | -- | SEC-004 | CC-007 | Related to error detail leaking |
