# Phase 7: Business Logic Validation

**Date:** 2026-03-12
**Status:** COMPLETE — 22 issues found, 7 critical fixes applied

## Overview

Phase 7 evaluates correctness of workflow states, validation rules, subscription
lifecycle, tenant permissions, and billing calculations across all controllers,
services, and stored procedures.

---

## 1. Workflow State Machines

### BL-001: Approval stage — missing 'any' and 'majority' approval type handling (CRITICAL)

`ApprovalsController.UpdateStageStatus()` only handles the `"all"` approval type.
The `approval_stages.approval_type` column supports `'all'`, `'any'`, `'majority'`,
but only `"all"` (plus early rejection) is implemented:

```csharp
// BEFORE: only handles "all"
else if (approvalType == "all")
{
    stageComplete = decisions.Count(d => d == "approved") == total;
}
// "any" and "majority" fall through — stageComplete stays false forever
```

**Fix:** Added `"any"` and `"majority"` branches.

---

### BL-002: Multi-stage approval advancement — next stage not activated (MEDIUM)

`UpdateApprovalRequestStatus` sets `current_stage = approved + 1` but does not
activate/notify approvers for the next stage. In a 3-stage approval, stage 2
approvers are never told to act.

**Recommendation:** Add a notification trigger when `current_stage` advances. Not
blocking for Phase 7 since the core state machine is correct.

---

### BL-003: Cancel approval sets `rejected_at` instead of leaving it NULL (HIGH)

When cancelling an approval:
```csharp
UPDATE approval_requests SET status = 'cancelled', rejected_at = GETUTCDATE()
```
This is semantically wrong — cancelled is not the same as rejected.

**Fix:** Changed to leave `rejected_at` NULL for cancellations.

---

### BL-004: QC session completion — no pass/fail distinction (MEDIUM)

`UpdateSessionStatus()` marks a session as 'completed' when all items are checked,
regardless of whether items passed or failed. A session with failed checklist
items should be marked 'failed', not 'completed'.

**Fix:** Added pass/fail logic based on checklist item statuses.

---

### BL-005: Shot status — no state transition enforcement (LOW)

`ShotsController.UpdateShot()` allows arbitrary status changes (e.g., `not_started`
directly to `final`). No pipeline enforcement. Acceptable for an MVP but should
be enforced in production.

---

### BL-006: Schedule task — no state transition enforcement (LOW)

Same as BL-005. Tasks can go from `completed` back to `not_started` without
restriction.

---

### BL-007: Task completion without approval check (MEDIUM)

When a task with `requires_approval = true` is completed, the system doesn't verify
that the linked approval has actually been granted. The controller just sets
`status = 'completed'` and `progress = 100`.

**Fix:** Added approval status check before allowing completion of tasks that require approval.

---

## 2. Validation Rules

### BL-008: No StartDate < EndDate validation on task creation (HIGH)

`ScheduleController.CreateTask()` doesn't validate that `StartDate <= EndDate`.
A task could be created with `EndDate` before `StartDate`, resulting in negative
duration.

**Fix:** Added validation in CreateTask.

---

### BL-009: Approval stages — no sequential stage number validation (LOW)

`CreateApprovalRequestDto.Stages` doesn't validate that stage numbers are
sequential or unique. Duplicate or out-of-order stage numbers could cause the
multi-stage advancement logic (BL-002) to behave incorrectly.

---

### BL-010: UpgradeSubscription allows downgrade without validation (HIGH)

`BillingController.UpgradeSubscription()` accepts any target tier, including
tiers that are lower than the current one. A user on `enterprise` could
"upgrade" to `trial`.

**Fix:** Added tier ordering validation.

---

### BL-011: ExtendTrial doesn't validate trial state (MEDIUM)

`TrialManagementService.ExtendTrial()` runs `DATEADD(DAY, @additionalDays, trial_ends_at)`
but if `trial_ends_at` is NULL or `is_trial = 0`, this produces incorrect results.

**Fix:** Added `AND trial_ends_at IS NOT NULL AND is_active = 1` to the WHERE clause.

---

### BL-012: Approval delegation — no circular delegation prevention (LOW)

Nothing prevents A delegating to B, and B delegating back to A. Not critical
but could cause infinite loops in notification flows.

---

## 3. Subscription Lifecycle

### BL-013: Trial days contradiction — DB says 14, BillingController says 60 (HIGH)

- `pricing_tiers.trial_days` defaults to `14` (01_CoreTables.sql line 733)
- `BillingController.GetBillingStatus()` hardcodes `TrialDays = 60` (line 460)
- `AuthController.Register` calculates `trial_ends_at` from the pricing_tiers row

**Fix:** Changed BillingController to read `trial_days` from the pricing_tiers table.

---

### BL-014: No background job to deactivate expired paid subscriptions (MEDIUM)

`CancelSubscription()` sets `auto_renew = 0` and relies on a background job to
deactivate the subscription after `subscription_ends_at`. But
`BillingAutomationService` only processes expired trials, not expired paid
subscriptions with `auto_renew = 0`.

**Fix:** Added `ProcessExpiredSubscriptions()` method to BillingAutomationService.

---

### BL-015: Downgrade doesn't validate current usage against new limits (MEDIUM)

If a company has 10 projects but downgrades to a tier with `max_projects = 5`,
the system allows it. The company retains existing projects but can't create
new ones, which is acceptable "soft-enforce" behavior. Documented, no fix needed.

---

### BL-016: Prorated credit calculation (OK)

The proration logic correctly skips credit for trial subscriptions (`wasTrial`
check) and handles edge cases where period dates are NULL. No issues found.

---

## 4. Tenant Permissions

### BL-017: No billing permission check — any company user can upgrade/cancel (HIGH)

`BillingController.UpgradeSubscription()` and `CancelSubscription()` only check
that the user belongs to a company, not that they have owner/admin permissions.
Any `member` can upgrade the company to enterprise or cancel the subscription.

**Fix:** Added owner/admin role check.

---

### BL-018: QC assignment — no project access validation for assigned user (LOW)

`QCController.CreateSession()` doesn't verify that `dto.AssignedTo` has access
to the project. An assignee could be a user from a different company/project.

---

### BL-019: JWT role claim alignment (OK)

Verified: `AuthController.GenerateJwtToken()` includes the `global_role` as a
`ClaimTypes.Role` claim, and `[Authorize(Roles = "super_admin")]` on
TrialController correctly matches. No issue.

---

## 5. Billing Calculations

### BL-020: BillingAutomationService references non-existent stored procedure (CRITICAL)

`GenerateInvoiceForSubscription()` calls:
```csharp
var query = "SELECT create_subscription_invoice(@companyId, ...)";
```
This stored procedure does not exist in any SQL file. Additionally, this is a
function-call syntax, not proper `EXEC` syntax for SQL Server.

**Fix:** Replaced with inline INSERT.

---

### BL-021: No tax calculation (LOW)

Invoice `tax_amount` is always 0. No tax logic exists. This is a compliance
gap but acceptable for MVP.

---

### BL-022: mark_invoice_paid doesn't extend subscription period (MEDIUM)

When an invoice is paid via `mark_invoice_paid`, the subscription's
`subscription_ends_at` is not extended. Payment processing should renew the
subscription period.

**Fix:** Updated `mark_invoice_paid` SP to also extend the subscription period.

---

## Summary

| Category | Total | Critical | High | Medium | Low |
|----------|-------|----------|------|--------|-----|
| Workflow States | 7 | 1 | 1 | 3 | 2 |
| Validation Rules | 5 | 0 | 2 | 1 | 2 |
| Subscription Lifecycle | 4 | 0 | 1 | 2 | 0 |
| Tenant Permissions | 3 | 0 | 1 | 0 | 2 |
| Billing Calculations | 3 | 1 | 0 | 1 | 1 |
| **Total** | **22** | **2** | **5** | **7** | **7** |

### Files modified:

- `ApprovalsController.cs` — BL-001: 'any'/'majority' approval types; BL-003: cancel semantics
- `ScheduleController.cs` — BL-007: approval check on completion; BL-008: date validation
- `BillingController.cs` — BL-010: downgrade prevention; BL-013: trial days from DB; BL-017: role check
- `BillingAutomationService.cs` — BL-014: expired subscription processing; BL-020: inline invoice generation
- `QCController.cs` — BL-004: pass/fail session status
- `TrialManagementService.cs` — BL-011: trial state validation
- `06_Phase6_Schema_Fixes.sql` → `07_Phase7_SP_Fixes.sql` — BL-022: mark_invoice_paid renewal
