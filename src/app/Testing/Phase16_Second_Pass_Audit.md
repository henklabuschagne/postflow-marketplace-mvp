# Phase 16: Second Pass Audit

**Date:** 2026-03-12
**Status:** COMPLETE — 11 NEW issues found, 4 HIGH / 4 MEDIUM / 3 LOW, fixes applied for 7 of 11 (SPA-001 through SPA-007)

---

## Audit Methodology

Searched specifically for:
- Hidden edge cases
- Race conditions / TOCTOU vulnerabilities
- Concurrency bugs
- Async ordering problems
- Inconsistent validation
- Incomplete flows

All issues below are **NEW** — not previously identified in Phases 1–15.

---

## Issues Found

### SPA-001: Registration multi-table write without transaction (HIGH)
- **Category:** Race condition + incomplete flow
- **Location:** `AuthController.cs` → `Register()` (lines 131–248)
- **Problem:** Registration creates 3 resources sequentially (company → user → subscription) with no transaction wrapper. Two problems:
  1. **TOCTOU on email uniqueness:** Two concurrent registrations with the same email both pass the `sp_CheckEmailExists` check, then both try to insert. Only one succeeds if there's a UNIQUE constraint, but the first request already created a company record that becomes orphaned.
  2. **Partial failure:** If user creation succeeds but subscription creation fails, the system has a company + user with no subscription — a broken state.
- **Fix:** Wrap in `SqlTransaction`. Applied below.

### SPA-002: Token refresh TOCTOU — concurrent refresh produces duplicate sessions (HIGH)
- **Category:** Race condition
- **Location:** `AuthController.cs` → `RefreshToken()` (lines 252–297)
- **Problem:** Two concurrent refresh requests with the same token: both call `sp_ValidateRefreshToken` (SELECT) before either calls `RevokeRefreshToken` (UPDATE). Both succeed, producing two new valid access tokens and two new refresh tokens. The old token gets revoked twice (harmless) but the user now has two valid sessions.
- **Fix:** Use `sp_ValidateAndRevokeRefreshToken` as a single atomic operation (SELECT + UPDATE in one stored procedure with row locking). Applied below as inline SQL with `OUTPUT` clause.

### SPA-003: Billing upgrade — invoice + subscription update without transaction (HIGH)
- **Category:** Race condition + financial integrity
- **Location:** `BillingController.cs` → `UpgradeSubscription()` (lines 197–368)
- **Problem:** Creates a prorated invoice (INSERT), then updates subscription (UPDATE) — no transaction. Two concurrent upgrade requests can both pass tier validation, both create invoices, and both update the subscription. The last UPDATE wins, but both invoices exist → double billing.
- **Fix:** Wrap in `SqlTransaction`. Applied below.

### SPA-004: SEC-004 incomplete — `ex.Message` leaked in 50+ controller catch blocks (HIGH)
- **Category:** Security / information disclosure
- **Location:** 8+ controllers: Activities, Admin, Analytics, Approvals, Assets, Automation, Billing, ClientPortal (50+ catch blocks total)
- **Problem:** Phase 10 SEC-004 only fixed `AuthController.cs`. All other controllers still return `details = ex.Message` in 500 responses, leaking SQL error details, connection strings fragments, stack info to clients.
- **Fix:** Global sweep — strip `details = ex.Message` from all non-Auth controllers. Applied below.

### SPA-005: Approval decision allows re-submission — no idempotency guard (MEDIUM)
- **Category:** Concurrency bug
- **Location:** `ApprovalsController.cs` → `SubmitDecision()` (lines 401–458)
- **Problem:** The UPDATE at line 433 sets `status = 'completed'` without checking `WHERE status != 'completed'`. An approver who already submitted a decision can call the endpoint again and overwrite their previous decision + reset the `decision_date`.
- **Fix:** Add `AND status = 'pending'` to the UPDATE WHERE clause, return 409 if no rows affected. Applied below.

### SPA-006: Workflow transition TOCTOU — concurrent transitions bypass state machine (MEDIUM)
- **Category:** Race condition
- **Location:** `WorkflowStatusesController.cs` → `TransitionStatus()` (lines 115–175)
- **Problem:** SELECT current status → validate → MERGE upsert. The MERGE doesn't check `target.status = @currentStatus` in its WHEN MATCHED clause, so two concurrent transitions from "not_started" can both succeed (e.g., "not_started" → "in_progress" AND "not_started" → "on_hold").
- **Fix:** Add `AND target.status = @currentStatus` to the MERGE WHEN MATCHED clause. If 0 rows affected, return 409 Conflict. Applied below.

### SPA-007: FE retries unsafe POST/PUT/DELETE on 5xx (MEDIUM)
- **Category:** Async ordering / duplicate creation
- **Location:** `config.ts` → `fetchApi()` (lines 286–318)
- **Problem:** The retry logic retries ALL HTTP methods on 500/502/503. POST requests (create operations) retried on transient 500 can create duplicate resources if the server completed the operation before returning the error.
- **Fix:** Only retry GET and HEAD requests. Non-idempotent methods (POST) should not be retried. Applied below.

### SPA-008: Guid.Parse on nullable JWT claims — unguarded FormatException (MEDIUM)
- **Category:** Hidden edge case
- **Location:** 15+ controllers use `Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value)`
- **Problem:** If both JWT claims are null (malformed token that passes validation), `Guid.Parse(null)` throws `ArgumentNullException`. If the claim value is not a valid GUID, `FormatException` is thrown. Both are caught by the generic 500 handler and exposed to the client.
- **Fix:** Extract to a shared helper `GetCurrentUserId()` that uses `Guid.TryParse` and returns 401 on failure. (Pattern already exists in ApprovalsController but not used elsewhere.) Documented — full refactor deferred.

### SPA-009: No DataAnnotation validation on any DTOs (LOW)
- **Category:** Inconsistent validation
- **Location:** All files in `/dotnet-backend/DTOs/`
- **Problem:** Zero DTOs use `[Required]`, `[StringLength]`, `[Range]`, or any DataAnnotation attributes. All string properties default to `string.Empty`. This means:
  - Empty strings pass as valid titles, names, emails
  - No max-length enforcement → potential for oversized payloads
  - Validation is done inconsistently in controllers (some check, most don't)
- **Impact:** Low — most inputs work due to DB constraints, but attack surface for oversized payloads and invalid data exists.
- **Fix:** Deferred — requires adding annotations to ~60 DTO classes. Documented for next sprint.

### SPA-010: Project delete with no cascade verification or soft-delete (LOW)
- **Category:** Incomplete flow
- **Location:** `ProjectsController.cs` → `DeleteProject()` (line 331)
- **Problem:** `DELETE FROM projects WHERE id = @id` — no pre-check for child resources (deliverables, shots, files, approvals, etc.). If FK constraints are CASCADE DELETE, all children are silently destroyed. If RESTRICT, the DELETE fails with a SQL error exposed to the client.
- **Fix:** Deferred — needs decision on soft-delete vs. cascade policy. Documented.

### SPA-011: Only 2 of 60 controllers use transactions (LOW)
- **Category:** Systemic concurrency gap
- **Location:** `ShotsController.cs` (bulk create) and `VersionControlController.cs` are the only controllers using `SqlTransaction`
- **Problem:** All other multi-step write operations execute sequential SQL commands without transaction isolation. This affects registration, billing, approval creation, deliverable creation with workflow setup, etc.
- **Impact:** Low for read-heavy operations, HIGH for financial (billing) and auth flows. SPA-001/002/003 are the highest-risk manifestations.
- **Fix:** SPA-001/002/003 fixed individually. Full transaction audit deferred.

---

## Fixes Applied

### SPA-001 Fix: Registration transaction wrapper
**File:** `AuthController.cs`

### SPA-002 Fix: Atomic token refresh (validate + revoke in single query)
**File:** `AuthController.cs`
- Replaced sequential validate → revoke → save with atomic `UPDATE ... OUTPUT` in a transaction
- Only the first concurrent refresh request succeeds; second gets 401
- Added `SaveRefreshToken` transaction-aware overload

### SPA-003 Fix: Billing upgrade transaction wrapper
**File:** `BillingController.cs`
- Wrapped invoice creation + subscription update in `SqlTransaction`
- Added optimistic concurrency check (`WHERE tier = @currentTier`) to prevent double-billing
- Returns 409 Conflict if subscription was modified by another request

### SPA-004 Fix: Strip `ex.Message` from ALL controllers (COMPLETE)
**Files:** All 60 production controllers (DebugController intentionally excluded)
- Removed `details = ex.Message` from 157+ catch blocks across:
  - ActivitiesController, AdminController, AnalyticsController, ApprovalsController
  - AssetsController, AutomationController, BillingController, ClientPortalController
  - CollaborationController, CommentsController, DashboardController, DependenciesController
  - FilesController, IntegrationsController, InvoicesController, MediaController
  - PaymentsController, PricingController, ProjectsController, QCController
  - ReviewsController, ShotsController, SubtitlesController, TeamsController
  - TimeTrackingController, TimelineController, TrialController, UsageController
  - UsersController, WorkflowsController, ScheduleController, DeliverablesController
  - MessagingController, EpisodesController, SequencesController, VersionControlController
  - ExportsController, DeliveryController, EventsController, WorkflowStatusesController
  - GoogleDriveController, FeatureFlagsController, PreferencesController
  - ShareLinksController, AIConfigurationController, AIUsageController, AIFeaturesController
  - UserAvailabilityController, ChangeRequestsController, CustomTeamsController
  - VersionDependenciesController
- All error responses now use generic messages; exception details logged server-side only

### SPA-005 Fix: Approval decision idempotency guard
**File:** `ApprovalsController.cs`

### SPA-006 Fix: Workflow transition optimistic concurrency
**File:** `WorkflowStatusesController.cs`

### SPA-007 Fix: FE retry only on safe methods
**File:** `config.ts`

---

## Deferred Items

| Issue | Reason | Effort |
|-------|--------|--------|
| SPA-008 | Requires refactoring 15+ controllers to use shared helper | Medium |
| SPA-009 | Requires adding DataAnnotations to ~60 DTO classes | High |
| SPA-010 | Requires architectural decision on soft-delete vs cascade | Medium |
| SPA-011 | SPA-001/002/003 cover the highest-risk cases | High |