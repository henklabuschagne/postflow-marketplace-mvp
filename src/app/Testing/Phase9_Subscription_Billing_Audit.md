# Phase 9: Subscription & Billing Audit

**Date:** 2026-03-12
**Status:** COMPLETE -- 17 issues found (5 critical, 6 high, 4 medium, 2 low), 13 fixed

---

## Audit Scope

Full cross-layer audit of the subscription and billing subsystem:
- **Database:** `pricing_tiers`, `company_subscriptions`, `invoices`, `payment_history` tables + SPs
- **Backend Services:** `BillingAutomationService`, `TrialManagementService`, `StripePaymentService`
- **Controllers:** `BillingController`, `InvoicesController(+Extended)`, `PaymentsController`, `PricingController`, `TrialController`, `AutomationController`
- **Background Jobs:** `BillingBackgroundJob`
- **Frontend API:** `billing.ts`, `invoices.ts`, `payments.ts`, `pricing.ts`, `platformAnalytics.ts`
- **Frontend Types:** `billing.types.ts`

---

## Findings

### SUB-001: InvoicesController.CreateInvoice uses non-existent SP with PostgreSQL syntax (CRITICAL)

**Location:** `InvoicesController.cs:199`
**Problem:** `SELECT create_subscription_invoice(@companyId, @subscriptionId, @periodStart, @periodEnd)` -- This is PostgreSQL function-call syntax. SQL Server requires `EXEC dbo.create_subscription_invoice ...`. Additionally, the stored procedure `create_subscription_invoice` does not exist in any `.sql` file.
**Impact:** `POST /api/v1/invoices` will throw `SqlException` at runtime -- invoice creation is completely broken.
**Fix:** Either (a) create the `create_subscription_invoice` SP in `01_CoreTables.sql` or a new migration, or (b) rewrite as inline INSERT (matching the pattern in `BillingAutomationService.GenerateInvoiceForSubscription`). Use `EXEC` or `CommandType.StoredProcedure`.

### SUB-002: InvoicesController helper methods use PostgreSQL EXISTS syntax (CRITICAL)

**Location:** `InvoicesController.cs:596, 604`
**Problem:**
```sql
SELECT EXISTS (SELECT 1 FROM users WHERE id = @userId AND global_role = 'super_admin')
```
SQL Server does not support `SELECT EXISTS(...)` as a standalone expression. This will throw a syntax error.
**Impact:** `IsSuperAdmin()` and `IsCompanyOwner()` will fail, breaking `GetInvoice`, `MarkAsPaid`, `GetPlatformStats`, `GetAllInvoices`, `DownloadInvoicePdf`.
**Fix:** Replace with:
```sql
SELECT CASE WHEN EXISTS (SELECT 1 FROM users WHERE id = @userId AND global_role = 'super_admin') THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT) END
```

### SUB-003: InvoicesController.MarkAsPaid SP call has wrong syntax and wrong parameters (CRITICAL)

**Location:** `InvoicesController.cs:241`
**Problem:**
```csharp
"SELECT mark_invoice_paid(@invoiceId, @paymentMethod, @reference, @paidDate, @processedBy)"
```
Two issues:
1. PostgreSQL function-call syntax -- should be `EXEC dbo.mark_invoice_paid` or `CommandType.StoredProcedure`
2. Wrong parameter count: passes 5 params (`@invoiceId, @paymentMethod, @reference, @paidDate, @processedBy`) but the SP `dbo.mark_invoice_paid` only accepts 4 (`@invoiceId, @paymentMethod, @paymentReference, @paymentNotes`)
**Impact:** Invoice payment via `POST /api/v1/invoices/{id}/pay` will throw `SqlException`.
**Fix:** Use `EXEC dbo.mark_invoice_paid @invoiceId, @paymentMethod, @paymentReference, @paymentNotes` matching the 07_Phase7_SP_Fixes.sql SP signature.

### SUB-004: InvoicesController.GetPlatformStats references wrong column names (CRITICAL)

**Location:** `InvoicesController.cs:366-369`
**Problem:**
```sql
SELECT COUNT(*) FROM subscriptions WHERE tier_id = (SELECT id FROM pricing_tiers WHERE tier_name = 'per_project')
```
- `subscriptions` view aliases `tier AS tier_id`, so `tier_id` is a string (tier slug), not a GUID
- `pricing_tiers.tier_name` doesn't exist -- the column is `pricing_tiers.tier`
- The subquery `SELECT id FROM pricing_tiers WHERE tier_name = '...'` returns a GUID, compared to a string `tier_id`
**Impact:** `GET /api/v1/invoices/platform/stats` will throw `SqlException` -- platform stats dashboard is broken for super admins.
**Fix:** Replace with:
```sql
(SELECT COUNT(*) FROM company_subscriptions WHERE tier = 'per_project') as per_project_subscriptions,
(SELECT COUNT(*) FROM company_subscriptions WHERE tier = 'professional') as professional_subscriptions,
(SELECT COUNT(*) FROM company_subscriptions WHERE tier = 'enterprise') as enterprise_subscriptions
```

### SUB-005: BillingAutomationService.GenerateInvoiceForSubscription variable shadowing (CRITICAL)

**Location:** `BillingAutomationService.cs:123, 171`
**Problem:** Line 123 declares `var invoiceNumber = $"INV-..."`, then line 171 declares `var invoiceNumber = reader.GetString(0)` inside the same method. C# does not allow shadowing in the same scope -- this is a **compile error**.
**Impact:** The entire `BillingAutomationService` will fail to compile, breaking monthly invoice generation, overdue checks, payment reminders, and platform stats updates.
**Fix:** Rename the inner variable (e.g., `var fetchedInvoiceNumber = reader.GetString(0)`) or remove the redundant fetch since `invoiceNumber` is already known.

### SUB-006: Missing `invoice_line_items` table (HIGH)

**Location:** `InvoicesController.cs:147, 537`
**Problem:** `InvoicesController.GetInvoice` and `DownloadInvoicePdf` both query:
```sql
SELECT * FROM invoice_line_items WHERE invoice_id = @invoiceId
```
But `invoice_line_items` is not defined in `01_CoreTables.sql` or any migration file. The `BillingController` stores line items as JSON in `invoices.line_items`, but `InvoicesController` expects a separate normalized table.
**Impact:** Detailed invoice view and PDF download will throw `SqlException`.
**Fix:** Add `invoice_line_items` table to schema:
```sql
CREATE TABLE invoice_line_items (
    id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    invoice_id UNIQUEIDENTIFIER NOT NULL REFERENCES invoices(id),
    description NVARCHAR(500) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 1,
    unit_price DECIMAL(18,2) NOT NULL,
    amount DECIMAL(18,2) NOT NULL,
    metadata NVARCHAR(MAX),
    created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
);
```
OR unify with `BillingController`'s JSON approach.

### SUB-007: Missing `companies.owner_email` column (HIGH)

**Location:** `InvoicesController.cs:497`
**Problem:** `DownloadInvoicePdf` references `c.owner_email as billing_email`, but the `companies` table has no `owner_email` column.
**Impact:** PDF invoice download will throw `SqlException`.
**Fix:** Either add `owner_email NVARCHAR(255)` to `companies` table, or JOIN to `users` table to get the owner's email:
```sql
JOIN users u ON u.company_id = c.id AND u.global_role = 'owner'
```

### SUB-008: No downgrade endpoint (HIGH)

**Location:** `BillingController.cs:264`
**Problem:** `UpgradeSubscription` validates against downgrade and returns:
```
"Cannot downgrade from '{currentTier}' to '{dto.NewTier}' via upgrade endpoint. Use the downgrade endpoint instead."
```
But no downgrade endpoint exists anywhere in the codebase. FE `billing.ts` only has `upgradeSubscription()`.
**Impact:** Users cannot downgrade their subscription tier -- they can only upgrade or cancel entirely.
**Fix:** Add `POST /api/v1/billing/downgrade` endpoint with:
- Validate it's actually a downgrade (lower tier order)
- Handle end-of-billing-period downgrade (don't immediately change, schedule for period end)
- Create credit note or adjust next invoice
- Add corresponding FE `downgradeSubscription()` function

### SUB-009: FE billing.ts ↔ BE BillingStatusDto shape mismatch (HIGH)

**Location:** `lib/api/billing.ts:21-29` vs `BillingController.cs:515-528`
**Problem:**
| FE field | BE field | Notes |
|----------|----------|-------|
| `plan: string` | `Tier: string` | Different name |
| `status: string` | (derived from `Subscription.IsActive` + `Subscription.IsTrial`) | No direct field |
| `currentPeriodStart` | `BillingStartsAt` | Different name |
| `currentPeriodEnd` | `NextBillingDate` | Different name |
| `cancelAtPeriodEnd` | `Subscription.AutoRenew` (inverted) | Semantically inverted |
| `seats: {used, total}` | `Usage.Users` / `Limits.MaxUsers` | Nested differently |
| `storage: {usedGb, totalGb}` | `Usage.StorageUsedBytes` / `Limits.StorageGB` | Different units (bytes vs GB) |
| -- | `IsTrial, TrialDaysRemaining, TrialEndsAt` | FE missing |
| -- | `CanCreateProject, CanInviteUser` | FE missing |
| -- | `Limits` (full tier info) | FE missing |
**Impact:** When `useMockBackend = false`, billing status page will display incorrect data.
**Fix:** Add `adaptBillingStatus()` adapter in `/lib/api/adapters.ts` and wire into `billing.ts`.

### SUB-010: FE invoices.ts ↔ BE InvoiceDto shape mismatch (HIGH)

**Location:** `lib/api/invoices.ts:21-35` vs `InvoicesController.cs:610+`
**Problem:**
| FE field | BE field |
|----------|----------|
| `number` | `InvoiceNumber` |
| `date` | `IssueDate` |
| `dueDate` | `DueDate` |
| `amount` | `TotalAmount` |
| `total` | `TotalAmount` |
| `paidAt` | `PaidDate` |
| -- | `CompanyId, SubscriptionId, BillingPeriodStart, BillingPeriodEnd` (FE missing) |
| -- | `Subtotal, TaxRate, TaxAmount, DiscountAmount` (FE missing) |
| `lineItems` (inline) | Separate `InvoiceDetailDto.LineItems` query |
**Impact:** Invoice listing and detail views will show wrong/missing data in real-backend mode.
**Fix:** Add `adaptInvoice()` / `adaptInvoices()` adapters.

### SUB-011: FE payments.ts ↔ BE PaymentsController DTO mismatch (HIGH)

**Location:** `lib/api/payments.ts` vs `PaymentsController.cs`
**Problem:**
- FE `CreatePaymentIntentPayload`: `{ amount, currency?, invoiceId? }` -- BE `CreatePaymentIntentRequest`: `{ InvoiceId }` (required Guid). FE sends `amount` which BE ignores.
- FE `ProcessPaymentPayload`: `{ intentId, paymentMethodId }` -- BE `ProcessPaymentRequest`: `{ InvoiceId, PaymentMethod, PaymentReference, Notes }`. Completely different shapes.
- FE `PaymentRecord`: `{ id, amount, currency, status, method, invoiceId?, createdAt }` -- BE `PaymentHistoryRecord`: `{ Id, InvoiceId, InvoiceNumber, Amount, PaymentMethod, PaymentReference, PaymentDate, Notes }`. Different field names.
- BE has `POST /api/v1/payments/webhook` (Stripe webhook) -- FE has no corresponding function (correctly, since webhooks are server-to-server).
- BE `POST /api/v1/payments/refund` requires `Authorize(Roles = "super_admin")` -- FE `refundPayment()` has no role check.
**Impact:** Payment flow will fail completely in real-backend mode.
**Fix:** Add payment adapters + align request DTOs.

### SUB-012: ProcessExpiredSubscriptions never called from background job (MEDIUM)

**Location:** `BillingBackgroundJob.cs`, `BillingAutomationService.cs:190`
**Problem:** `BillingAutomationService.ProcessExpiredSubscriptions()` exists (deactivates cancelled subscriptions past `subscription_ends_at`) but is never invoked from `BillingBackgroundJob.ExecuteAsync()`.
**Impact:** Cancelled subscriptions with `auto_renew = 0` will remain `is_active = 1` indefinitely -- users retain access after cancellation.
**Fix:** Add to `BillingBackgroundJob` at a suitable daily hour (e.g., 5 AM UTC):
```csharp
if (now.Hour == 5)
{
    await billingService.ProcessExpiredSubscriptions();
}
```

### SUB-013: No idempotency on monthly invoice generation (MEDIUM)

**Location:** `BillingAutomationService.cs:34-55`
**Problem:** `GenerateMonthlyInvoices()` selects subscriptions where `subscription_ends_at <= DATEADD(DAY, 7, GETUTCDATE())` and generates invoices without checking if one already exists for the current period. If the background job runs twice (restart, retry, overlapping hour), duplicate invoices will be created.
**Impact:** Customers charged twice. Financial reporting inaccurate.
**Fix:** Add idempotency check:
```sql
AND NOT EXISTS (
    SELECT 1 FROM invoices inv
    WHERE inv.company_id = cs.company_id
    AND inv.billing_period_end > GETUTCDATE()
    AND inv.status IN ('pending', 'paid')
)
```

### SUB-014: Webhook handler is a stub/no-op (MEDIUM)

**Location:** `StripePaymentService.cs:176-206`
**Problem:** `HandleWebhook()` logs "Received Stripe webhook" and returns `{ Success: true }` without parsing or processing the event payload. Critical webhook events like `invoice.paid`, `invoice.payment_failed`, `customer.subscription.deleted` are silently ignored.
**Impact:** If Stripe is the payment gateway, actual payment confirmations won't update the database. Subscription status won't sync with Stripe.
**Fix:** Implement at minimum:
1. Signature verification with `_webhookSecret`
2. Event type parsing
3. Handlers for: `invoice.paid` (mark invoice paid), `invoice.payment_failed` (mark overdue), `customer.subscription.deleted` (cancel subscription), `customer.subscription.updated` (sync tier changes)

### SUB-015: BillingBackgroundJob hour-matching can drift (MEDIUM)

**Location:** `BillingBackgroundJob.cs:31-134`
**Problem:** The job checks `now.Hour == 2` etc., but uses `Task.Delay(TimeSpan.FromHours(1))` between iterations. If the process starts at 2:30 UTC, it will check at 2:30, 3:30, 4:30... and never hit `Hour == 2` again. Tasks scheduled for specific hours may be skipped.
**Impact:** Daily billing operations (invoice generation, overdue checks, trial processing) may be skipped if the app starts mid-hour.
**Fix:** Use `DateTime.UtcNow.Minute < 59` range check, or track last-run timestamps, or use a proper scheduler (Hangfire, Quartz.NET). Alternatively, delay until the next hour boundary:
```csharp
var now = DateTime.UtcNow;
var nextHour = now.Date.AddHours(now.Hour + 1);
await Task.Delay(nextHour - now, stoppingToken);
```

### SUB-016: FE billing adapters not wired (LOW)

**Location:** `lib/api/billing.ts`, `lib/api/invoices.ts`, `lib/api/payments.ts`, `lib/api/pricing.ts`
**Problem:** None of the billing-related FE API modules have adapters wired. They use static mock data and will return mock shapes even in real-backend mode (the `apiCall` adapter parameter is not set).
**Impact:** Blocked on SUB-009/010/011 adapter creation first.
**Fix:** After creating billing adapters in `adapters.ts`, wire them into each module following the same pattern as `projects.ts`, `shots.ts`, etc.

### SUB-017: FE pricing.ts ↔ BE PricingTierDto field name mismatches (LOW)

**Location:** `lib/api/pricing.ts:18-30` vs `PricingController.cs:84-97`
**Problem:**
| FE field | BE field |
|----------|----------|
| `monthlyPrice` | `PriceMonthly` |
| `annualPrice` | `PriceYearly` |
| `storageGb` | `MaxStorageGb` |
| `isPopular` | (not present in BE) |
| `features: string[]` | `Features: string[]` (same) |
**Impact:** Pricing page will display wrong data in real-backend mode.
**Fix:** Add `adaptPricingTier()` adapter.

---

## What's Working Correctly

1. **Plan activation (trial):** `TrialManagementService` correctly creates trials via `company_subscriptions` with `is_trial = 1`, `trial_ends_at` set from `pricing_tiers.trial_days`
2. **Trial expiration flow:** `ProcessExpiredTrials()` deactivates expired trials, `SendTrialExpirationNotifications()` sends warnings at 7/3/1 days
3. **Trial extension:** `ExtendTrial()` validates active trial state (BL-011 fix) before extending
4. **Upgrade proration:** `BillingController.UpgradeSubscription` correctly calculates prorated credit based on remaining days in current period
5. **Upgrade validation:** BL-010 tier order validation prevents downgrade via upgrade endpoint
6. **Role-based billing access:** BL-017 fix ensures only owner/admin/super_admin can upgrade or cancel
7. **Cancellation grace period:** Sets `auto_renew = 0` without deactivating -- user retains access until `subscription_ends_at`
8. **Invoice payment flow (SP):** `mark_invoice_paid` (BL-022) correctly updates invoice status, records payment history, AND extends subscription period
9. **Overdue detection:** `check_overdue_invoices` SP transitions pending invoices past due date
10. **Payment reminders:** 7-day-before reminders + overdue notifications via email service
11. **Tenant isolation:** All billing controllers use `GetUserCompanyId()` with DEP-017 JWT tenant cross-validation
12. **Pricing tiers:** CRUD operations with super_admin-only access for mutations, AllowAnonymous for reads
13. **PricingController features parsing:** Handles both JSON array and object formats for backward compatibility

---

## Priority Fix Order

### Immediate (blocks deployment):
1. **SUB-005** -- Compile error in BillingAutomationService (variable shadowing) **FIXED**
2. **SUB-001** -- CreateInvoice uses missing SP + wrong syntax **FIXED**
3. **SUB-002** -- IsSuperAdmin/IsCompanyOwner PostgreSQL EXISTS syntax **FIXED**
4. **SUB-003** -- MarkAsPaid wrong SP call + wrong params **FIXED**
5. **SUB-004** -- GetPlatformStats wrong column references **FIXED**

### Before real-backend testing:
6. **SUB-006** -- Create `invoice_line_items` table **FIXED** (08_Phase9_Billing_Fixes.sql)
7. **SUB-007** -- Fix `companies.owner_email` reference **FIXED** (08_Phase9_Billing_Fixes.sql)
8. **SUB-009** -- Create billing status adapter **FIXED** (adapters.ts + billing.ts)
9. **SUB-010** -- Create invoice adapter **FIXED** (adapters.ts + invoices.ts)
10. **SUB-011** -- Create payment adapter **FIXED** (adapters.ts + payments.ts)
11. **SUB-012** -- Wire `ProcessExpiredSubscriptions` into background job **FIXED**

### Before production:
12. **SUB-008** -- Implement downgrade endpoint (PENDING)
13. **SUB-013** -- Add invoice generation idempotency **FIXED**
14. **SUB-014** -- Implement Stripe webhook handler (PENDING -- requires Stripe SDK integration)
15. **SUB-015** -- Fix background job scheduling drift (PENDING)
16. **SUB-016** -- Wire FE billing adapters **FIXED** (billing.ts, invoices.ts, payments.ts, pricing.ts)
17. **SUB-017** -- Create pricing tier adapter **FIXED** (adapters.ts + pricing.ts)

---

## Files requiring changes:

| File | Issues |
|------|--------|
| `InvoicesController.cs` | SUB-001, SUB-002, SUB-003, SUB-004, SUB-007 |
| `BillingAutomationService.cs` | SUB-005, SUB-013 |
| `01_CoreTables.sql` (or new migration) | SUB-006 |
| `BillingController.cs` | SUB-008 |
| `BillingBackgroundJob.cs` | SUB-012, SUB-015 |
| `StripePaymentService.cs` | SUB-014 |
| `/lib/api/adapters.ts` | SUB-009, SUB-010, SUB-011, SUB-017 |
| `/lib/api/billing.ts` | SUB-009, SUB-016 |
| `/lib/api/invoices.ts` | SUB-010, SUB-016 |
| `/lib/api/payments.ts` | SUB-011, SUB-016 |
| `/lib/api/pricing.ts` | SUB-017, SUB-016 |