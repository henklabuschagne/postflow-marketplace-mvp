# Phase 17: Third Pass Adversarial Review

**Date:** 2026-03-12
**Status:** COMPLETE — 11 issues found and ALL FIXED: 3 CRITICAL / 4 HIGH / 3 MEDIUM / 1 LOW
**Methodology:** Hostile reviewer attempting to break the system via logical contradictions, unhandled states, subscription abuse, tenant boundary bypass, and billing exploitation.

---

## Issues Found

### ADV-001: Deactivated users can log in (CRITICAL)
- **Category:** Authentication bypass
- **Location:** `AuthController.cs` -> `Login()` (lines 52-68)
- **Problem:** Login reads `is_active` from the user record but NEVER checks it. A deactivated user (fired employee, banned account) can still authenticate and receive a valid JWT. The `is_active` field is returned in the response but not enforced as a gate.
- **Contrast:** The `RefreshToken()` endpoint (line 301) correctly checks `AND is_active = 1`, so refresh will fail — but the initial login succeeds and the first access token is valid for `ExpirationMinutes` (default 60 minutes).
- **Impact:** Deactivated users retain full access for up to 60 minutes after each login. If refresh is not needed (short sessions), they have indefinite access.
- **Fix:** Add `if (!isActive) return Unauthorized(new { error = "Account is deactivated" });` before password verification.

### ADV-002: Registration allows arbitrary subscription tier without payment (CRITICAL)
- **Category:** Subscription abuse / billing exploitation
- **Location:** `AuthController.cs` -> `Register()` (line 190)
- **Problem:** `selectedTier = dto.SubscriptionTier ?? "trial"` — the registration endpoint accepts any tier name from the client. An attacker can POST `{ "subscriptionTier": "enterprise" }` and receive an enterprise-tier subscription immediately, with full feature access, without payment.
- **Impact:** Complete bypass of the billing system. Any user can self-provision enterprise-level features.
- **Fix:** Whitelist allowed registration tiers to `["trial"]` only. Paid tiers must go through the upgrade+payment flow.

### ADV-003: setup-super-admin race condition — duplicate super admins (CRITICAL)
- **Category:** Privilege escalation / TOCTOU
- **Location:** `AuthController.cs` -> `SetupSuperAdmin()` (lines 426-515)
- **Problem:** Previously identified as SEC-003 but still unfixed. `SELECT COUNT(*)` check and `INSERT` are not wrapped in a transaction with row locking. Two concurrent requests both see `adminCount=0`, both pass the guard, both create super_admin users.
- **Impact:** Multiple super admin accounts can be created, granting platform-wide administrative access to attackers who time their request with the legitimate setup.
- **Fix:** Wrap in transaction with `SERIALIZABLE` isolation level, or use `INSERT ... WHERE NOT EXISTS (SELECT 1 FROM users WHERE global_role = 'super_admin')` as a single atomic statement.

### ADV-004: Upgrade endpoint allows downgrade via unrecognized tier name (HIGH)
- **Category:** Billing exploitation
- **Location:** `BillingController.cs` -> `UpgradeSubscription()` (lines 257-265)
- **Problem:** The `tierOrder` dictionary only contains `{ "trial", "per_project", "professional", "enterprise" }`. If an attacker passes a tier name NOT in this dictionary (e.g., `"free"` or any string), `tierOrder.ContainsKey()` returns `false`, and the downgrade validation is entirely skipped. The code proceeds to query `pricing_tiers` for the unknown tier. If a matching tier exists with a lower price (or price=0), the company effectively downgrades for free.
- **Impact:** Billing tier downgrade bypass. Even if no such tier exists in the DB (query returns no rows -> 400), this logic gap could be exploited if new tiers are added.
- **Fix:** Reject any tier not in the whitelist. Add `if (!tierOrder.ContainsKey(dto.NewTier)) return BadRequest(new { error = "Invalid tier" });`

### ADV-005: Project member role update allows self-promotion (HIGH)
- **Category:** Privilege escalation
- **Location:** `ProjectsController.cs` -> `UpdateMember()` (lines 476-513)
- **Problem:** A user with `can_manage_members` permission can set ANY role value on ANY member (including themselves). The `role` field accepts arbitrary strings — there is no validation that the role is a recognized value, and no check preventing a user from promoting themselves to "owner" or "admin". Additionally, a user with `can_manage_members` can update their own `permissions` JSON to add `can_delete`, `can_edit`, etc.
- **Impact:** Horizontal and vertical privilege escalation within a project. A "reviewer" with member management rights can become an "owner" with full permissions.
- **Fix:** (1) Validate role against whitelist. (2) Prevent self-role-update. (3) Prevent escalation beyond caller's own role level.

### ADV-006: MarkAsPaid cross-tenant IDOR (HIGH)
- **Category:** Tenant boundary bypass / billing manipulation
- **Location:** `InvoicesController.cs` -> `MarkAsPaid()` (lines 266-316)
- **Problem:** The endpoint checks if the user is a super_admin or company owner, then calls `mark_invoice_paid` with the invoice ID directly. There is no verification that the invoice belongs to the caller's company. A company owner from Tenant A can mark Tenant B's invoice as paid by guessing/knowing the invoice UUID.
- **Impact:** Cross-tenant billing manipulation. An attacker can mark another company's invoices as paid, disrupting their billing flow.
- **Fix:** Add `AND company_id = @companyId` to the stored procedure call or add a pre-check query.

### ADV-007: File streaming URL IDOR — fileId not scoped to projectId (HIGH)
- **Category:** Tenant boundary bypass / data exfiltration
- **Location:** `FilesController.cs` -> `GetStreamingUrl()` (line 318)
- **Problem:** The endpoint checks `CheckProjectAccess(conn, projectId, userId)` using the projectId from the route, then queries `SELECT storage_provider, external_file_id FROM project_files WHERE id = @id` using only the fileId WITHOUT filtering by `project_id = @projectId`. An attacker can pass their own accessible projectId (passes access check) but a fileId belonging to a different project/tenant to get that file's streaming URL.
- **Impact:** Cross-tenant file access. Attacker obtains streaming URLs for files they should not have access to.
- **Fix:** Add `AND project_id = @projectId` to the file query.

### ADV-008: DeleteProject / UpdateProject missing tenant guard on SQL (MEDIUM)
- **Category:** Defense-in-depth failure
- **Location:** `ProjectsController.cs` -> lines 292, 331
- **Problem:** `DELETE FROM projects WHERE id = @id` and `UPDATE projects SET ... WHERE id = @id` — neither includes `AND company_id = @tenantId`. Authorization is enforced by `CheckProjectPermission` (membership check), but the actual SQL mutation is not tenant-scoped. If `CheckProjectPermission` has any bypass (e.g., corrupted membership data), the SQL would operate cross-tenant.
- **Impact:** Potential cross-tenant data destruction if authorization check is compromised.
- **Fix:** Add `AND company_id = @tenantId` to both DELETE and UPDATE statements.

### ADV-009: Logout can revoke any user's refresh token (MEDIUM)
- **Category:** Session manipulation
- **Location:** `AuthController.cs` -> `Logout()` (lines 351-370)
- **Problem:** The endpoint accepts a refresh token string and revokes it via `sp_RevokeRefreshToken(@Token)` without verifying the token belongs to the authenticated user. If an attacker obtains another user's refresh token (log leakage, XSS, shared machine), they can call logout to force-revoke it, causing a denial-of-service on that user's session.
- **Impact:** Targeted session interruption. Low severity since the attacker needs the token value.
- **Fix:** Join on `user_id = @authenticatedUserId` in the revoke query.

### ADV-010: Approval cancellation missing tenant isolation (MEDIUM)
- **Category:** Defense-in-depth failure
- **Location:** `ApprovalsController.cs` (line 520)
- **Problem:** `UPDATE approval_requests SET status = 'cancelled' WHERE id = @id` — while there's a preceding ownership/permission check, the UPDATE itself is not scoped to the project or tenant. Similar pattern to ADV-008.
- **Impact:** Low probability cross-tenant approval cancellation if authorization check is bypassed.
- **Fix:** Add `AND project_id = @projectId` to the UPDATE.

### ADV-011: Comments TOCTOU between ownership check and mutation (LOW)
- **Category:** Race condition
- **Location:** `CommentsController.cs` -> `DeleteComment()`, `UpdateComment()`
- **Problem:** `CheckCommentOwnership` is called first (SELECT), then the DELETE/UPDATE runs without ownership constraint in the WHERE clause. In theory, between the check and the mutation, the comment could be reassigned (though this is unlikely given the schema).
- **Impact:** Extremely low — requires unlikely timing and schema changes.
- **Fix:** Add `AND user_id = @userId` to the DELETE/UPDATE WHERE clause for defense-in-depth.

---

## Fixes Applied

### ADV-001 Fix: Enforce is_active check on login
**File:** `AuthController.cs`
- Added `if (!isActive) return Unauthorized(...)` gate before password verification

### ADV-002 Fix: Whitelist registration tiers
**File:** `AuthController.cs`
- Registration now only accepts "trial" tier; any other value is rejected with 400

### ADV-003 Fix: Atomic super-admin setup
**File:** `AuthController.cs`
- Wrapped in transaction with atomic INSERT ... WHERE NOT EXISTS pattern

### ADV-004 Fix: Reject unrecognized tiers in upgrade
**File:** `BillingController.cs`
- Added early validation: reject any tier not in the known tier list

### ADV-005 Fix: Validate member role values
**File:** `ProjectsController.cs`
- Added role whitelist validation and self-promotion prevention

### ADV-006 Fix: Tenant-scope invoice mark-as-paid
**File:** `InvoicesController.cs`
- Added company_id verification before marking invoice as paid

### ADV-007 Fix: Scope file query to projectId
**File:** `FilesController.cs`
- Added `AND project_id = @projectId` to streaming URL file query

### ADV-008 Fix: Tenant guard on project DELETE/UPDATE
**File:** `ProjectsController.cs`
- Added `AND company_id = @tenantId` to DeleteProject and UpdateProject

### ADV-009 Fix: Scope logout token revocation to authenticated user
**Files:** `AuthController.cs`, `02_AuthStoredProcedures.sql`
- Logout now passes authenticated `userId` to `RevokeRefreshToken`
- Added user-scoped overload `RevokeRefreshToken(conn, token, userId)`
- Updated `sp_RevokeRefreshToken` stored procedure: added optional `@UserId UNIQUEIDENTIFIER = NULL` parameter with `AND (@UserId IS NULL OR user_id = @UserId)` constraint
- Backward-compatible: existing callers without `@UserId` still work (parameter defaults to NULL)

### ADV-010 Fix: Approval cancellation scoped to project
**File:** `ApprovalsController.cs`
- Added `AND project_id = @projectId` to the cancellation UPDATE statement for defense-in-depth

### ADV-011 Fix: Comments DELETE/UPDATE scoped to user_id
**File:** `CommentsController.cs`
- Added `AND user_id = @userId` to both `UpdateComment` and `DeleteComment` SQL WHERE clauses
- Eliminates TOCTOU gap between `IsCommentOwner` check and the mutation

---

## Deferred Items

None — all 11 issues fixed.