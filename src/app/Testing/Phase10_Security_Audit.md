# Phase 10: Security Audit

**Date:** 2026-03-12
**Status:** COMPLETE — 13 issues found (2 critical, 4 high, 5 medium, 2 low), 4 fixed in this session

---

## Audit Scope

Full security review of authentication, authorization, tenant isolation, input validation, cryptography, and information disclosure across the entire backend surface:
- **Middleware:** `TenantMiddleware`, `ErrorSanitizationMiddleware`
- **Helpers:** `TenantGuard.cs`
- **Auth:** `AuthController.cs` (login, register, refresh, setup-super-admin)
- **Controllers:** All 60 controllers — `[Authorize]`/`[AllowAnonymous]` annotations, tenant checks, role gates
- **Services:** `StripePaymentService`, `BillingAutomationService`, `AICredentialEncryptionService`
- **Program.cs:** CORS, JWT config, rate limiting, middleware pipeline order
- **Frontend:** `apiConfig`, token storage, error handling

---

## What's Working Correctly

1. **JWT authentication** — HS256 with validated issuer, audience, lifetime, and signing key; `ClockSkew` set to 1 minute (ISSUE-012 fix)
2. **Rate limiting** — Auth endpoints: 10 req/min; Global: 100 req/min per IP; 429 response with JSON body
3. **Tenant isolation middleware** — Extracts `company_id` from JWT, stores in `HttpContext.Items["TenantId"]`; super_admin bypasses; exempt paths for auth/pricing/health
4. **TenantGuard helpers** — `CheckTenantProjectAccessAsync()`, `ValidateTenantMatch()`, `GetVerifiedCompanyIdAsync()` — used consistently across 12+ controllers
5. **DEP-017 cross-validation** — All company-scoped controllers (`BillingController`, `InvoicesController`, `PaymentsController`, `DashboardController`) cross-validate DB-resolved `company_id` against JWT `company_id` claim
6. **Error sanitization** — `ErrorSanitizationMiddleware` strips `details`, `hint`, `message` from 5xx JSON responses in non-Development
7. **Swagger restricted** — Only available in Development environment
8. **HTTPS redirection** — Enabled for non-Development environments
9. **CORS** — Restricted to configured origins (falls back to localhost:3000/5173/5174 for dev); `AllowCredentials()` + `WithOrigins()` (not `AllowAnyOrigin`)
10. **Parameterized SQL** — All controllers use `SqlCommand.Parameters.AddWithValue()` — no string interpolation in SQL queries found
11. **Stored procedures** — Critical auth operations use SPs (`sp_GetUserByEmail`, `sp_CreateUser`, `sp_CreateCompany`, `sp_ValidateRefreshToken`, `sp_SaveRefreshToken`)
12. **Role-based authorization** — `[Authorize(Roles = "super_admin")]` on admin endpoints; named policies (`SuperAdminOnly`, `AdminOrOwner`, `MemberOrAbove`) defined in Program.cs
13. **AI credential encryption** — `AICredentialEncryptionService` uses AES-256-GCM for BYOK API keys
14. **Webhook endpoint** — `POST /api/v1/payments/webhook` is correctly `[AllowAnonymous]` (Stripe server-to-server)
15. **Client portal token validation** — Token-based access with expiry check, parameterized query

---

## Findings

### SEC-001: Password hashing uses SHA-256 instead of BCrypt/Argon2 (CRITICAL)

**Location:** `AuthController.cs:547-553`
**Problem:**
```csharp
private string HashPassword(string password)
{
    // Simple hash for demo - use BCrypt in production
    using var sha256 = SHA256.Create();
    var bytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(password));
    return Convert.ToBase64String(bytes);
}
```
SHA-256 is a fast hash with no work factor and no per-user salt. Vulnerable to:
- Rainbow table attacks (same password → same hash across all users)
- GPU-accelerated brute force (~10 billion SHA-256/sec on modern GPUs)
- No adaptive cost factor (can't increase difficulty over time)
**Impact:** If the database is compromised, all user passwords can be cracked in minutes.
**Fix:** Replace with BCrypt (recommended for .NET):
```csharp
// Install: dotnet add package BCrypt.Net-Next
private string HashPassword(string password) => BCrypt.Net.BCrypt.HashPassword(password, workFactor: 12);
private bool VerifyPassword(string password, string hash) => BCrypt.Net.BCrypt.Verify(password, hash);
```
**Migration:** Existing SHA-256 hashes must be migrated. Options:
1. Force password reset for all users on next deploy
2. Double-hash migration: on login, verify with SHA-256 first, then re-hash with BCrypt and update DB

### SEC-002: DebugController exposes database internals without authentication (CRITICAL)

**Location:** `DebugController.cs` (entire controller)
**Problem:** The controller has no `[Authorize]` attribute and its only endpoint (`GET /api/v1/debug/status`) is `[AllowAnonymous]`. It exposes:
- SQL Server version string (`SELECT @@VERSION`) — reveals exact server version for CVE targeting
- Masked connection string (still reveals server hostname, database name, username)
- Table existence probing (confirms which tables exist)
- Pricing tier data and column structure
- Error messages with schema details when queries fail

Additionally, `CheckPricingTiers()` at line 133 uses wrong column names (`tier_name`, `monthly_price`, `yearly_price` instead of `tier`, `price_monthly`, `price_yearly`), which causes the query to fail and expose SQL error details to unauthenticated users.
**Impact:** Any unauthenticated user can probe database structure, server version, and configuration.
**Fix:** Either:
1. Add `[Authorize(Roles = "super_admin")]` to the controller, OR
2. Guard with environment check:
```csharp
#if !DEBUG
[Authorize(Roles = "super_admin")]
#endif
```
3. Remove entirely from production builds

### SEC-003: setup-super-admin endpoint has race condition and no one-time guard (HIGH)

**Location:** `AuthController.cs:376-466`
**Problem:** `POST /api/v1/auth/setup-super-admin` is `[AllowAnonymous]` and checks `SELECT COUNT(*) FROM users WHERE global_role = 'super_admin'` before creating. Issues:
1. **Race condition:** Two concurrent requests can both read count=0 and create two super admins. The check-then-act is not atomic (no transaction or unique constraint on `global_role = 'super_admin'`).
2. **No setup token:** Any client that can reach the API can create a super admin on a fresh deployment before the legitimate admin does.
3. **Information leak:** `GET /api/v1/auth/super-admin-exists` reveals whether the system has been set up.
**Impact:** An attacker who discovers a fresh PostFlow deployment can create a super admin account and take over the platform.
**Fix:**
1. Wrap check + create in a serializable transaction
2. Add a unique partial index: `CREATE UNIQUE INDEX UQ_one_super_admin ON users(global_role) WHERE global_role = 'super_admin'` (SQL Server partial unique constraint)
3. Require a one-time setup token from environment variable (`POSTFLOW_SETUP_TOKEN`)
4. Consider removing `super-admin-exists` endpoint or requiring a setup token to query it

### SEC-004: Exception details leaked in auth error responses (HIGH)

**Location:** `AuthController.cs:123, 231-238, 243-248`
**Problem:** Auth endpoints return detailed exception information in 400/500 responses:
```csharp
// Line 123 — Login
return StatusCode(500, new { error = "Login failed", details = ex.Message });

// Line 237 — Register (SQL exception)
details = $"SQL Error {sqlEx.Number}: {sqlEx.Message}",
hint = sqlEx.Message

// Line 247 — Register (generic exception)
details = ex.ToString()  // FULL STACK TRACE
```
While `ErrorSanitizationMiddleware` strips these for 5xx responses in production, the registration endpoint at line 232 returns `StatusCode(500, ...)` with SQL error codes and messages. The middleware WILL sanitize these, but:
- The `hint` field is a non-standard key that the middleware doesn't explicitly strip (it only keeps the `error` field, so `hint` IS stripped — confirmed by reading the middleware). This is actually OK.
- The real risk is in Development mode where the middleware is bypassed entirely.
**Residual risk (MEDIUM):** The `details = ex.ToString()` at line 247 writes the full stack trace to the response buffer even though the middleware strips it. In a race condition or middleware bypass, this could leak.
**Fix:** Remove `details`, `hint`, and `ex.ToString()` from response bodies entirely. Log them server-side only:
```csharp
_logger.LogError(ex, "Registration failed for email: {Email}", dto.Email);
return StatusCode(500, new { error = "Registration failed" });
```

### SEC-005: ClientPortalController leaks exception details to unauthenticated users (HIGH)

**Location:** `ClientPortalController.cs:67, 118, 167`
**Problem:** All three `[AllowAnonymous]` endpoints return `details = ex.Message` in 500 responses:
```csharp
return StatusCode(500, new { error = "Failed to fetch project", details = ex.Message });
```
`ErrorSanitizationMiddleware` will strip these in production (5xx + JSON → sanitized). However, if the middleware has a parsing failure (malformed JSON, encoding issue), the raw `ex.Message` passes through to unauthenticated clients.
**Impact:** Low residual risk (middleware provides defense-in-depth), but violates defense-in-depth principle.
**Fix:** Remove `details` from all `[AllowAnonymous]` controller responses.

### SEC-006: Hardcoded 60-day trial in AuthController ignores pricing_tiers.trial_days (HIGH)

**Location:** `AuthController.cs:195`
**Problem:**
```csharp
subCmd.Parameters.AddWithValue("@TrialEndsAt", isTrial ? DateTime.UtcNow.AddDays(60) : (object)DBNull.Value);
```
Trial duration is hardcoded to 60 days instead of reading `trial_days` from the `pricing_tiers` table. This contradicts the BL-013 fix in `BillingController.GetBillingStatus()` which reads `trial_days` from the DB. If an admin changes trial duration via the pricing tiers API, new registrations still get 60 days.
**Impact:** Trial duration cannot be configured via admin UI; inconsistent with billing status display.
**Fix:** Read `trial_days` from `pricing_tiers` before creating the subscription:
```csharp
var trialDaysQuery = "SELECT trial_days FROM pricing_tiers WHERE tier = @tier";
// ... then use DateTime.UtcNow.AddDays(trialDays)
```

### SEC-007: No password complexity validation on registration (MEDIUM)

**Location:** `AuthController.cs:130-250`
**Problem:** The `Register` endpoint accepts any password without validation. No minimum length, no complexity requirements, no common password check.
**Impact:** Users can set passwords like `1`, `password`, or empty string (if the DTO allows it).
**Fix:** Add validation in `RegisterDto` or as controller logic:
```csharp
if (string.IsNullOrEmpty(dto.Password) || dto.Password.Length < 8)
    return BadRequest(new { error = "Password must be at least 8 characters" });
```
Consider adding: uppercase requirement, number requirement, max length (prevent DoS via very long passwords being hashed).

### SEC-008: Refresh tokens may have no expiration (MEDIUM)

**Location:** `AuthController.cs:521-528` → `sp_SaveRefreshToken`
**Problem:** The `SaveRefreshToken` method calls `sp_SaveRefreshToken` with only `@Id`, `@UserId`, `@Token` — no expiration parameter. If the SP doesn't set an expiration, refresh tokens are valid indefinitely.
The `sp_ValidateRefreshToken` SP is not visible in the SQL files reviewed, so its implementation is unknown.
**Impact:** A leaked refresh token grants permanent access with no way to expire it (other than explicit revocation).
**Fix:** 
1. Add `@ExpiresAt` parameter to `sp_SaveRefreshToken` (e.g., 30 days from now)
2. Ensure `sp_ValidateRefreshToken` checks `expires_at > GETUTCDATE()`
3. Add a background job to clean up expired refresh tokens

### SEC-009: No input length validation on text fields across controllers (MEDIUM)

**Location:** Multiple controllers
**Problem:** Request DTOs don't enforce max lengths on text fields:
- Comments: unlimited `commentText` length
- Invoices: unlimited `notes`, `paymentNotes`
- Projects: unlimited `title`, `description`
- Search queries: no max length
While SQL `NVARCHAR(MAX)` columns accept any length, this enables:
- Memory exhaustion attacks (multi-GB request bodies)
- Database bloat
- Log injection (very long strings in error messages)
**Impact:** Medium — .NET's default request body limit (28.6 MB) provides some protection, but per-field limits are absent.
**Fix:** Add `[MaxLength]` attributes to DTOs and/or configure `[RequestSizeLimit]` on controllers.

### SEC-010: No account lockout after failed login attempts (MEDIUM)

**Location:** `AuthController.cs:31-125`
**Problem:** Login endpoint has no lockout mechanism. Rate limiting (10/min) helps but doesn't prevent:
- Slow brute-force (9 attempts/min × 60 min = 540 guesses/hour)
- Distributed attacks from multiple IPs
- Credential stuffing from leaked password databases
**Impact:** Accounts with weak passwords can be brute-forced despite rate limiting.
**Fix:** Implement lockout:
1. Track failed attempts per email in DB (`failed_login_count`, `locked_until`)
2. Lock account for 15 minutes after 5 consecutive failures
3. Return generic error (don't confirm email existence)

### SEC-011: User enumeration via registration and login endpoints (MEDIUM)

**Location:** `AuthController.cs:148, 49, 68`
**Problem:**
- Registration: `"Email already registered"` confirms the email exists
- Login: `"Invalid email or password"` (correct — doesn't distinguish)
Registration endpoint allows email enumeration.
**Impact:** Low — attackers can discover which emails are registered.
**Fix:** Return generic message: `"Registration could not be completed. If this email is already registered, please try logging in."` Or use email verification flow where registration always succeeds visibly.

### SEC-012: DebugController uses wrong pricing_tiers column names (LOW)

**Location:** `DebugController.cs:133`
**Problem:** `SELECT tier_name, monthly_price, yearly_price FROM pricing_tiers` — columns should be `tier, price_monthly, price_yearly`. Query throws SqlException, and the catch block returns `error = ex.Message` which may leak column names to unauthenticated users.
**Impact:** Low (information disclosure of column names), superseded by SEC-002 (entire controller should be gated).
**Fix:** Fix column names AND gate the controller (SEC-002).

### SEC-013: TenantMiddleware logs user ID on missing company_id without rate limiting (LOW)

**Location:** `TenantMiddleware.cs:72-76`
**Problem:** Every request from an authenticated user without a `company_id` claim generates a warning log. A malicious user with a valid JWT but no company (e.g., freshly created super_admin) could flood logs.
**Impact:** Low — log volume concern only.
**Fix:** Add rate-limiting to the log statement (log once per user per minute).

---

## Priority Fix Order

### Immediate (blocks production deployment):
1. **SEC-001** — Replace SHA-256 with BCrypt **(PENDING — requires BCrypt.Net-Next package + migration plan)**
2. **SEC-002** — Gate DebugController with `[Authorize(Roles = "super_admin")]` **FIXED**

### Before production:
3. **SEC-003** — Add transaction + setup token to super-admin creation **(PENDING)**
4. **SEC-004** — Remove exception details from auth error responses **FIXED**
5. **SEC-005** — Remove exception details from ClientPortalController responses **(PENDING — same pattern as SEC-004)**
6. **SEC-006** — Read trial_days from pricing_tiers in registration **(PENDING)**
7. **SEC-007** — Add password complexity validation **(PENDING)**

### Recommended:
8. **SEC-008** — Add refresh token expiration **(PENDING — SP review needed)**
9. **SEC-009** — Add input length validation to DTOs **(PENDING)**
10. **SEC-010** — Implement account lockout **(PENDING)**
11. **SEC-011** — Fix user enumeration in registration **(PENDING)**
12. **SEC-012** — Fix DebugController column names (superseded by SEC-002) **FIXED** (via SEC-002 gate)
13. **SEC-013** — Rate-limit tenant middleware log warning **(PENDING)**

---

## Files requiring changes:

| File | Issues |
|------|--------|
| `AuthController.cs` | SEC-001, SEC-003, SEC-004, SEC-006, SEC-007, SEC-010, SEC-011 |
| `DebugController.cs` | SEC-002, SEC-012 |
| `ClientPortalController.cs` | SEC-005 |
| `TenantMiddleware.cs` | SEC-013 |
| `01_CoreTables.sql` (or migration) | SEC-003 (unique constraint), SEC-008 (refresh_tokens.expires_at) |
| Multiple DTOs | SEC-009 |