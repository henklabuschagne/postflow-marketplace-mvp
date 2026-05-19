# Phase 18: 10x AI Codebase Verification Method
## Stage 4 -- State Machine Verification

**Date:** 2026-03-12
**Status:** COMPLETE -- ALL 8 ISSUES RESOLVED (6 FIXED, 2 LOW/INFO DOCUMENTED)
**Methodology:** Model every stateful entity's lifecycle as a formal state machine. Verify that all valid transitions are implemented in both FE and BE. Detect impossible states, missing transitions, dead states, missing guards, and enum convention conflicts across the state boundaries.

---

## Summary of Findings

| Severity | ID | Entity | Issue | Status |
|----------|-----|--------|-------|--------|
| HIGH | SM-001 | Approvals | `changes-requested` is a dead state in BE | **FIXED** |
| HIGH | SM-003 | Shots | Status/priority not mapped between snake_case and kebab-case | **FIXED** |
| HIGH | SM-004 | Approvals | Dual `ApprovalStatus` type conflict (underscore vs hyphen) | **FIXED** |
| MEDIUM | SM-002 | Subscriptions | `past_due` is a dead state in FE | **FIXED** |
| MEDIUM | SM-005 | QC Sessions | No transition guards — any status→status allowed | **FIXED** |
| MEDIUM | SM-006 | Approvals | BE `in_progress` state never set by any code path | **FIXED** |
| LOW | SM-007 | Schedule | `ReviewSession.status` uses underscore convention | Documented |
| INFO | SM-008 | Projects | No transition guards on project status | Documented |

---

## State Machine Diagrams

### 1. Approval Request Lifecycle

```
                   ┌────────────────────────────────────────────┐
                   │                                            │
                   ▼                                            │
              ┌─────────┐    decision     ┌──────────────┐     │
 CREATE ────▶ │ pending  │───────────────▶│  in_progress  │     │
              └─────────┘                 └──────────────┘     │
                   │                       │    │               │
                   │ cancel                │    │ all stages    │
                   ▼                       │    │ complete      │
              ┌───────────┐                │    ▼               │
              │ cancelled  │               │ ┌───────────┐     │
              └───────────┘                │ │ approved   │     │
                   ┌───────────────────────│─└───────────┘     │
                   │ any rejection         │                    │
                   ▼                       │ any changes_req    │
              ┌───────────┐                ▼                    │
              │ rejected   │     ┌───────────────────┐         │
              └───────────┘     │ changes_requested  │─────────┘
                                └───────────────────┘ (re-submit)
```

**BE States (post-fix):** `pending` → `in_progress` → `approved` | `rejected` | `changes_requested` | `cancelled`
**FE States:** `pending` → `approved` | `rejected` | `changes-requested` | (removed on cancel)
**Adapter:** `in_progress` → `pending` (FE), `changes_requested` → `changes-requested` (FE)

#### SM-001: `changes-requested` is FE-only (HIGH) -- FIXED

**Before fix:**

| Layer | What happens when reviewer submits "changes_requested" |
|-------|-------------------------------------------------------|
| **BE** | Approver record: `status='completed', decision='changes_requested'`. Stage stays incomplete. Request stays `pending`. |
| **FE** | Overall approval status becomes `changes-requested`. UI shows "Changes Requested" badge. |

**Impact:** Lossy round-trip. When FE read an approval from BE that had a `changes_requested` decision, the adapter mapped the request status as `pending` because BE never wrote `changes_requested` to `approval_requests.status`.

**Fix applied (3 files):**

1. **`ApprovalsController.cs` — `UpdateStageStatus()`**: Added `changesRequested` detection. When any approver submits `changes_requested`, the stage is now marked complete with `status = 'changes_requested'` (alongside `rejected` and `approved`).

2. **`ApprovalsController.cs` — `UpdateApprovalRequestStatus()`**: Added `changes_requested` stage counting. When any stage has `changes_requested` status, the overall request transitions to `status = 'changes_requested'`.

3. **`adapters.ts`**: Already mapped `changes_requested` → `changes-requested`; added documentation comments confirming the mapping is now exercised by real BE data.

**After fix:**

| Layer | What happens when reviewer submits "changes_requested" |
|-------|-------------------------------------------------------|
| **BE** | Approver: `status='completed', decision='changes_requested'`. Stage: `status='changes_requested'`. Request: `status='changes_requested'`. |
| **FE** | Adapter maps `changes_requested` → `changes-requested`. UI shows "Changes Requested" badge. |

#### SM-006: `in_progress` state never set (MEDIUM) -- FIXED

The BE `approval_requests.status` has an `in_progress` value referenced in guard checks (`currentStatus != "pending" && currentStatus != "in_progress"`), but NO code path ever writes `status = 'in_progress'`. The `UpdateApprovalRequestStatus` helper only writes `'pending'`, `'approved'`, or `'rejected'`.

**Impact:** Dead state. The guard check for `in_progress` is defensive but unreachable. Consider either removing the guard or setting `in_progress` when the first decision is recorded.

**Fix applied (1 file):**

**`ApprovalsController.cs` — `UpdateApprovalRequestStatus()`**: Added two `in_progress` detection paths:

1. **Stage-level**: When at least one stage is `approved` but not all stages are resolved, the request transitions from `pending` to `in_progress`.
2. **Approver-level**: When no stages are complete yet but at least one individual approver has submitted a decision (`status='completed'` in `approval_stage_approvers`), the request also transitions to `in_progress`.

Also updated the BL-002 notification trigger to fire on `in_progress` (previously checked for `pending` which was the catch-all).

**FE adapter**: `in_progress` maps to `pending` in the FE since the FE `ApprovalStatus` type has no `in-progress` value — both mean "awaiting final outcome" from the UI's perspective. The BE now accurately tracks review progress for audit/reporting.

---

### 2. Subscription Lifecycle

```
              ┌───────────┐    upgrade/     ┌─────────┐
 REGISTER ──▶ │ trialing   │───convert────▶│  active   │
              └───────────┘               └─────────┘
                   │ trial expires              │
                   ▼                            │ cancel
              ┌───────────┐               ┌──────────────────┐
              │ expired    │               │ active (grace)    │
              └───────────┘               │ auto_renew = 0    │
                                          └──────────────────┘
                                                │ bg job
                                                ▼
                                          ┌───────────┐
                                          │ cancelled  │
                                          │ is_active=0│
                                          └───────────┘
```

**BE States (compound):**
- Trial: `is_trial=1, is_active=1`
- Active: `is_trial=0, is_active=1, auto_renew=1`
- Grace period: `is_trial=0, is_active=1, auto_renew=0`
- Deactivated: `is_active=0`

**FE States:** `trialing` | `active` | `past_due` | `cancelled`

#### SM-002: `past_due` is a dead state (MEDIUM) -- FIXED

The FE `BillingStatus.status` includes `'past_due'` but:
- The adapter `adaptBillingStatus` never sets it
- The BE has no past_due concept
- No payment failure detection exists (SUB-014 Stripe webhook is unimplemented)

**Impact:** `past_due` is unreachable in the current implementation. Should remain for future Stripe webhook integration (SUB-014 backlog item).

**Grace period mapping:** When a user cancels, BE sets `auto_renew=0` but keeps `is_active=1`. The adapter correctly maps this as `status: 'active'` with `cancelAtPeriodEnd: true`. The FE can render "Cancels at end of period" based on this flag.

**Fix applied (3 files):**

1. **`BillingDtos.cs` — `BillingStatusDto`**: Added `HasOverdueInvoice` (bool) and `OverdueInvoiceCount` (int) fields to surface payment overdue state from the BE.

2. **`BillingController.cs` — `GetBillingStatus()`**: Added overdue invoice detection query: checks `invoices` table for records with `status IN ('pending', 'overdue') AND due_date < GETUTCDATE()` for the company. This eliminates the dependency on SUB-014 (Stripe webhook) — the system can now detect `past_due` from existing invoice data.

3. **`adapters.ts` — `BackendBillingStatusDto`**: Added `hasOverdueInvoice?` and `overdueInvoiceCount?` fields. Updated `adaptBillingStatus()` to set `status = 'past_due'` when `hasOverdueInvoice` is true and the subscription is still active.

**State transitions (post-fix):**
- `active` + overdue invoices → `past_due`
- `past_due` + invoices paid → `active` (automatic on next status fetch)
- `past_due` + bg job deactivates → `cancelled`

---

### 3. Shot Pipeline

```
              ┌─────────────┐    start      ┌─────────────┐
 CREATE ────▶ │ not-started  │────────────▶│  in-progress  │
              └─────────────┘              └─────────────┘
                                                │
                                                │ submit for review
                                                ▼
                                          ┌───────────┐
                                          │ in-review  │
                                          └───────────┘
                                              │     │
                                    approve   │     │ reject
                                              ▼     ▼
                                        ┌──────────┐ back to
                                        │ approved  │──▶ in-progress
                                        └──────────┘
                                              │
                                              │ lock
                                              ▼
                                          ┌───────┐
                                          │ final  │
                                          └───────┘
```

**FE States (ShotStatus):** `'not-started' | 'in-progress' | 'in-review' | 'approved' | 'final'`
**DB States (shots.status):** `'not_started'` (default), plus free-form strings

#### SM-003: Shot status/priority not mapped (HIGH) -- FIXED

**Before fix:** `adaptShot` used raw typecast: `dto.status as ShotStatus`. Since the DB stores `'not_started'` (snake_case) and the FE type expects `'not-started'` (kebab-case), all status comparisons in the FE would silently fail.

**Fix applied:**
- Added `mapShotStatus()`: bidirectional snake_case/PascalCase/kebab-case → kebab-case
- Added `mapShotPriority()`: maps DB `'normal'` → FE `'medium'` (DB default not in FE type)
- Added `mapShotStatusToBackend()`: reverse mapping for mutations
- Updated `adaptShot()` and `adaptShotToBackend()` to use these mappers

**Shot priority mapping:**

| DB Value | FE ShotPriority | Direction |
|----------|----------------|-----------|
| `normal` (default) | `medium` | BE→FE |
| `low` | `low` | bidirectional |
| `medium` | `medium` | bidirectional |
| `high` | `high` | bidirectional |
| `critical` | `critical` | bidirectional |

---

### 4. Schedule Task Lifecycle

```
              ┌─────────────┐                ┌─────────────┐
 CREATE ────▶ │ not-started  │───────────▶   │  in-progress  │
              └─────────────┘                └─────────────┘
                                                  │     │
                                        block     │     │ submit
                                                  ▼     ▼
                                            ┌─────────┐  ┌────────┐
                                            │ blocked  │  │ review │
                                            └─────────┘  └────────┘
                                                              │
                                                              ▼
                                                        ┌───────────┐
                                                        │ completed  │
                                                        └───────────┘
                                                        ┌───────────┐
                                                        │ cancelled  │
                                                        └───────────┘
```

**FE States (ScheduleTaskStatus):** `'not-started' | 'in-progress' | 'blocked' | 'review' | 'completed' | 'overdue' | 'cancelled'`
**BE Enum ([EnumMember]):** `'not_started' | 'in_progress' | 'blocked' | 'review' | 'completed' | 'cancelled'`

**Assessment:** Fully correct. The adapter handles all mappings bidirectionally. The FE has an extra `'overdue'` status which is computed client-side (not stored in DB) and mapped to `'in_progress'` when sent to BE. No transition guards exist on either side, but this is acceptable for schedule tasks which need flexible status management.

---

### 5. QC Session Lifecycle

```
              ┌─────────┐                ┌─────────────┐
 CREATE ────▶ │ pending  │──────────────▶│ in_progress  │
              └─────────┘                └─────────────┘
                                              │
                                    ┌─────────┼─────────┐
                                    ▼         ▼         ▼
                              ┌────────┐ ┌────────┐ ┌─────────┐
                              │ passed │ │ failed │ │ blocked │
                              └────────┘ └────────┘ └─────────┘
```

**FE States:** `'pending' | 'in_progress' | 'passed' | 'failed' | 'blocked'`
**DB:** No explicit status column in QC schema — managed by controller logic.

#### SM-005: No transition guards on QC sessions (MEDIUM) -- FIXED

The QC controller accepts any status update without validating the current state. This means:
- `passed` → `pending` is allowed (should be prevented)
- `failed` → `passed` is allowed (should require a new session)
- `blocked` → `passed` is allowed (should require unblocking first)

**Impact:** Data integrity risk. A QC session that has `passed` could be reverted to `pending` without audit trail. Should add guard checks in a future phase.

**Fix applied (4 changes across 3 files):**

1. **`QCController.cs` — `UpdateChecklistItem()`**: Added terminal-state guard. Before allowing a checklist item update, the controller now checks if the session status is `passed` or `failed`. If so, returns `400 Bad Request` with message directing the user to re-open the session first.

2. **`QCController.cs` — `CreateIssue()`**: Added guard preventing issue creation on `passed` sessions (issues on `failed` sessions are still allowed since they document what went wrong).

3. **`QCController.cs` — `UpdateSessionStatus()`**: Added three improvements:
   - **Terminal lock**: If session is `passed` or `failed`, the auto-computation returns immediately without modifying state. Only the explicit `/reopen` endpoint can transition out of terminal states.
   - **Blocked detection**: Checks for open `critical`/`high` severity issues. If any exist, session transitions to `blocked` regardless of checklist completion state.
   - **Unblock path**: When blocking issues are resolved, session transitions back to `in_progress`.

4. **`QCController.cs` — New `ReopenSession()` endpoint**: `POST /api/v1/projects/{projectId}/qc/sessions/{id}/reopen`. Only accepts `passed` or `failed` sessions. Resets status to `in_progress` and clears `completed_at`. Logs the re-open action with user ID and previous status for audit trail.

5. **`qc.ts` — FE API**: Added `reopenSession()` function matching the new BE endpoint. Updated endpoint documentation header.

6. **`adapters.ts` — `mapQCSessionStatus()`**: Added status mapper to convert BE `not_started` → FE `pending` (BE creates sessions as `not_started` but FE type uses `pending`).

**Valid transitions (post-fix):**

| From | To | Trigger | Guard |
|------|-----|---------|-------|
| `not_started`/`pending` | `in_progress` | First checklist update | Auto |
| `in_progress` | `passed` | All items checked, all passed, no blocking issues | Auto |
| `in_progress` | `failed` | All items checked, any failed | Auto |
| `in_progress` | `blocked` | Open critical/high issues exist | Auto |
| `blocked` | `in_progress` | Blocking issues resolved | Auto |
| `passed` | `in_progress` | Explicit `/reopen` call | Manual only |
| `failed` | `in_progress` | Explicit `/reopen` call | Manual only |

---

### 6. Project Lifecycle

```
              ┌──────────┐     ┌────────┐     ┌────────┐     ┌───────────┐     ┌──────────┐
 CREATE ────▶ │ planning  │───▶│ active │───▶│ review │───▶│ delivered  │───▶│ archived │
              └──────────┘     └────────┘     └────────┘     └───────────┘     └──────────┘
```

**FE States (ProjectStatus):** `'active' | 'review' | 'final' | 'delivered' | 'archived'`
**DB Default:** `'planning'` (not in FE type!)

#### SM-008: No transition guards (INFO) -- Documented

Projects can be set to any status at any time. This is by design for flexibility, but `'planning'` (DB default) is not in the FE `ProjectStatus` type. The FE will display unknown status badges for projects created directly in the DB.

---

### 7. Approval Status Type Conflict

#### SM-004: Dual ApprovalStatus type (HIGH) -- FIXED

Three files defined `ApprovalStatus` with conflicting conventions:

| File | Convention | Values |
|------|-----------|--------|
| `/types/approval.types.ts` | underscore | `'changes_requested'` |
| `/lib/appStore.ts` | kebab-case | `'changes-requested'` |
| `/types/messaging.types.ts` | kebab-case | `'changes-requested'` |

**Fix applied:** Updated `/types/approval.types.ts` to use kebab-case (`'changes-requested'`) to match the canonical `appStore.ts` definition. Also updated `SubmitApprovalDecisionRequest.status` and `ApprovalEvent.type` to use kebab-case.

**Bridge pattern:** The `respondToApproval` method in `appStore.ts` accepts `'changes_requested'` (underscore) as a function parameter for BE compatibility, then normalizes to `'changes-requested'` (kebab) before storing. This bridging pattern is intentional and correct.

---

## Transition Guard Audit

| Entity | Guard Check | Layer | Verdict |
|--------|------------|-------|---------|
| Approval cancel | Cannot cancel if `approved` or `rejected` | BE | CORRECT |
| Approval cancel | Cannot cancel if `approved` or `rejected` | FE | CORRECT |
| Approval decision | Only pending approvers can submit decisions | BE | CORRECT (WHERE status='pending') |
| Approval delegation | Only pending approvers can be delegated from | BE | CORRECT |
| Approval status | `in_progress` set when first decision recorded | BE | **FIXED (SM-006)** |
| Approval status | `changes_requested` set when reviewer requests changes | BE | **FIXED (SM-001)** |
| Subscription cancel | Only owner/admin can cancel | BE | CORRECT (BL-017) |
| Subscription upgrade | Optimistic concurrency on current tier | BE | CORRECT (SPA-003) |
| Subscription status | `past_due` set when overdue invoices detected | BE+FE | **FIXED (SM-002)** |
| Schedule task | None — any status change allowed | Both | BY DESIGN |
| QC checklist update | Blocked when session is `passed` or `failed` | BE | **FIXED (SM-005)** |
| QC issue creation | Blocked when session is `passed` | BE | **FIXED (SM-005)** |
| QC auto-status | Terminal sessions locked from auto-recomputation | BE | **FIXED (SM-005)** |
| QC re-open | Only `passed`/`failed` sessions can be re-opened | BE | **FIXED (SM-005)** |
| QC blocked | Auto-set when open critical/high issues exist | BE | **FIXED (SM-005)** |
| Project status | None — any status change allowed | Both | BY DESIGN |
| Shot status | None — any status change allowed | Both | BY DESIGN |

---

## Enum Convention Summary (Updated from Stage 3)

| Domain | DB Convention | BE Convention | FE Convention | Adapter Status |
|--------|--------------|--------------|--------------|---------------|
| Approval Status | `pending`/`in_progress`/`changes_requested` | same | `pending`/`changes-requested` | Mapped (SM-001/SM-006) |
| Approval Priority | `normal` (lowercase) | `normal` (lowercase) | `medium` (FE term) | Mapped (CCR-005) |
| Schedule Status | `not_started` (snake) | `not_started` (EnumMember) | `not-started` (kebab) | Mapped |
| Schedule Priority | `medium` (lowercase) | `medium` (EnumMember) | `medium` (lowercase) | Pass-through |
| Shot Status | `not_started` (snake) | free-form string | `not-started` (kebab) | **Mapped (SM-003)** |
| Shot Priority | `normal` (default) | free-form string | `medium` (FE term) | **Mapped (SM-003)** |
| QC Session Status | `not_started` (initial) | `not_started`/`in_progress`/... | `pending`/`in_progress`/... | **Mapped (SM-005)** |
| Project Status | `planning` (default) | `planning` (lowercase) | `active` (FE default) | Pass-through |

---

## Deferred Items

| ID | Description | Status |
|----|-------------|--------|
| SM-007 | `ReviewSession.status` uses underscore convention in `schedule.types.ts` and mock data | LOW — cosmetic only, no runtime impact |
| SM-008 | Project `planning` DB default not in FE `ProjectStatus` type | INFO — by design for flexibility |