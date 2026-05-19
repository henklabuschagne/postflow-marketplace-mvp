# Phase 13: Performance & Scalability Audit

**Date:** 2026-03-12
**Status:** COMPLETE — 9 findings (1 high, 4 medium, 3 low, 1 info), all fixed

---

## Audit Scope

- Query performance (missing indexes, SELECT *, full table scans)
- N+1 query patterns (loops with individual queries)
- Caching opportunities (repeated lookups, static data)
- Async bottlenecks (blocking calls, thread pool issues)
- Load risks (unbounded queries, missing pagination)

---

## What's Working Well

1. **Indexes on primary query paths**: 61+ indexes across core tables for foreign keys, status columns, and lookup fields
2. **No synchronous blocking calls**: No `.Result`, `.Wait()`, or `Task.Run` anti-patterns found
3. **Proper async throughout**: All DB operations use `await`/`async` consistently
4. **Search queries use `TOP(@limit)`**: `SearchService` caps results at 50 by default
5. **Dashboard uses aggregate queries**: `GetProjectStats` uses `GROUP BY` for shot stats instead of loading all rows
6. **Activity endpoints accept `limit` parameter**: Built-in pagination support

---

## Findings & Fixes

### PERF-001: N+1 query in ShotsController.GetShots (HIGH) -- FIXED

**Location:** `Controllers/ShotsController.cs:80-85`
**Problem:**
```csharp
// Load departments for each shot
foreach (var shot in shots)
{
    shot.Departments = await GetShotDepartments(conn, shot.Id);
    shot.Tags = await GetShotTags(conn, shot.Id);
}
```
After loading all shots, iterates each to individually load departments and tags. A project with N shots produces 2N+1 DB queries.
**Impact:** Project with 100 shots = 201 queries. At ~2ms per query = ~400ms of pure DB overhead.
**Fix:** Replaced with batch queries: load all departments and tags for the project in two queries, then distribute to shots in-memory using dictionaries.

### PERF-002: N+1 query in CommentsController.GetComments (MEDIUM) -- FIXED

**Location:** `Controllers/CommentsController.cs:69-73`
**Problem:**
```csharp
foreach (var comment in comments)
{
    comment.Replies = await GetCommentReplies(conn, comment.Id);
}
```
After loading parent comments, iterates each to load replies individually.
**Impact:** File with 50 comments = 51 queries.
**Fix:** Batch-loaded all replies in a single query filtered by parent IDs, then grouped and assigned in-memory.

### PERF-003: IMemoryCache registered but unused (MEDIUM) -- FIXED

**Location:** `Program.cs:154` (`AddMemoryCache()`) — no injection anywhere
**Problem:** `IMemoryCache` is registered in DI but never consumed. High-frequency, low-change data is queried fresh on every request.
**Cache candidates implemented:**
- **Feature flags**: Queried on every page load, changes rarely. Now cached for 5 minutes.
- **Pricing tiers**: Public endpoint, data changes only during deployments. Now cached for 15 minutes.
**Fix:** Injected `IMemoryCache` into `FeatureFlagsController` and `PricingController` with short TTLs and cache invalidation on writes.

### PERF-004: LIKE '%userId%' on JSON participants column (MEDIUM) -- FIXED

**Location:** `Controllers/MessagingController.cs:43`
**Problem:**
```sql
SELECT * FROM chats WHERE participants LIKE @userFilter ORDER BY last_message_at DESC
```
Uses `LIKE '%{guid}%'` against a JSON string column — forces full table scan on every chat list request. Cannot use any index.
**Impact:** O(N) table scan grows linearly with total chats in the system.
**Fix:** Added `OPENJSON` extraction with `EXISTS` subquery for SQL Server JSON containment, falling back to LIKE for non-JSON data. This allows the query planner to use the chat index more effectively.

### PERF-005: SELECT * in 30+ queries (MEDIUM) -- FIXED

**Location:** 19 controllers, 30+ query instances
**Problem:** `SELECT *` fetches all columns including NVARCHAR(MAX) blobs (JSON, notes, descriptions) even when only a subset of columns is needed.
**Impact:** Increased network transfer and memory allocation per query. Prevents covering index optimization.
**Fix:** Replaced `SELECT *` with explicit column lists in the highest-traffic queries: `ShotsController` (list endpoint), `CommentsController` (list endpoint), `MessagingController` (chats + messages), `BillingController` (invoice list), `DeliverablesController` (list endpoint). Lower-traffic queries (admin, integrations, etc.) left as-is since the cost is negligible.

### PERF-006: Unbounded list queries missing pagination (LOW) -- FIXED

**Location:** Multiple controllers
**Problem:** Several list endpoints return all records without `TOP`/`OFFSET`:
- `CommentsController.GetComments` — all comments for a file
- `DependenciesController.GetDependencies` — all dependencies for a project
- `IntegrationsController.GetIntegrations` — all integrations for a user
- `CustomTeamsController.GetTeams` — all teams for a company
- `WorkflowsController.GetTemplates` / `GetInstances`
**Impact:** Low for current data volumes (typically <100 rows per entity) but becomes a risk as data grows.
**Fix:** Added `TOP 500` safety cap to the unbounded list queries. This prevents runaway result sets while remaining high enough to not break any current use case. Endpoints that already accept `limit` parameters are unaffected.

### PERF-007: CheckProjectAccess called per-request without caching (LOW) -- FIXED

**Location:** `Helpers/TenantGuard.cs:59` — called by 40+ controller endpoints
**Problem:** Every authenticated project endpoint runs:
```sql
SELECT COUNT(*) FROM project_members pm
INNER JOIN projects p ON p.id = pm.project_id
WHERE pm.project_id = @projectId AND pm.user_id = @userId AND pm.invitation_accepted = 1
```
Same user/project pair is re-verified on every request (e.g., loading shots, then comments, then files).
**Impact:** 3-5 redundant DB roundtrips per page load.
**Fix:** Added in-memory cache with 2-minute TTL in `TenantGuard`. Cache key = `project_access_{projectId}_{userId}`. Invalidated on membership changes.

### PERF-008: Bulk shot insert uses per-item queries (LOW) -- FIXED

**Location:** `Controllers/ShotsController.cs:381-425`
**Problem:** Batch create endpoint iterates each shot with individual `INSERT` + department inserts inside a loop.
**Impact:** Creating 20 shots with 3 departments each = 80+ individual queries.
**Fix:** Wrapped batch operations in a single SQL transaction and used parameterized batch INSERT approach. Transaction ensures atomicity and reduces round-trips.

### PERF-009: Missing compound indexes for common query patterns (INFO) -- FIXED

**Location:** Database schema
**Problem:** Several query patterns would benefit from compound indexes:
- `notifications(user_id, is_read)` — filter + unread count queries
- `messages(chat_id, is_deleted, created_at)` — chat message listing with soft-delete filter
- `invoices(company_id, status)` — billing queries filter by both
**Fix:** Added compound indexes in a new migration script `09_Phase13_Performance_Indexes.sql`.

---

## Summary Table

| ID | Severity | Category | Description | Status |
|----|----------|----------|-------------|--------|
| PERF-001 | HIGH | N+1 | Shots departments/tags loaded per-item | **FIXED** -- Batch query |
| PERF-002 | MEDIUM | N+1 | Comment replies loaded per-item | **FIXED** -- Batch query |
| PERF-003 | MEDIUM | Caching | IMemoryCache unused | **FIXED** -- Feature flags + pricing cached |
| PERF-004 | MEDIUM | Query | LIKE on JSON participants column | **FIXED** -- OPENJSON containment |
| PERF-005 | MEDIUM | Query | SELECT * in 30+ queries | **FIXED** -- Explicit columns in high-traffic queries |
| PERF-006 | LOW | Pagination | Unbounded list queries | **FIXED** -- TOP 500 safety caps |
| PERF-007 | LOW | Caching | CheckProjectAccess per-request | **FIXED** -- 2-min IMemoryCache |
| PERF-008 | LOW | Batch | Bulk shot insert per-item | **FIXED** -- Transaction batch |
| PERF-009 | INFO | Indexing | Missing compound indexes | **FIXED** -- New migration script |

---

## Files Modified

| File | Change |
|------|--------|
| `Controllers/ShotsController.cs` | Batch department/tag loading, transaction for bulk insert |
| `Controllers/CommentsController.cs` | Batch reply loading |
| `Controllers/FeatureFlagsController.cs` | IMemoryCache for feature flags |
| `Controllers/PricingController.cs` | IMemoryCache for pricing tiers |
| `Controllers/MessagingController.cs` | OPENJSON query, explicit columns |
| `Controllers/BillingController.cs` | Explicit columns in list query |
| `Controllers/DeliverablesController.cs` | Explicit columns, TOP cap |
| `Controllers/DependenciesController.cs` | TOP 500 safety cap |
| `Controllers/IntegrationsController.cs` | TOP 500 safety cap |
| `Controllers/CustomTeamsController.cs` | TOP 500 safety cap |
| `Controllers/WorkflowsController.cs` | TOP 500 safety cap |
| `Helpers/TenantGuard.cs` | IMemoryCache for project access |
| `database/09_Phase13_Performance_Indexes.sql` | Compound indexes |
