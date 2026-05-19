# Phase 6: Database Contract Audit

**Date:** 2026-03-12
**Status:** COMPLETE — 16 issues found, migration script created

## Overview

Phase 6 cross-checks table schemas and stored-procedure outputs against the
.NET DTO contracts that controllers return/accept. The audit covers:

- 5 SQL files (`01_CoreTables`, `02_AuthStoredProcedures`, `03_SupplementalTables`, `04_AITables`, `05_AddPreferencesColumn`)
- ~55 tables, 2 views, 9 stored procedures
- ~43 DTO files in `/dotnet-backend/DTOs/`

| Severity | Meaning |
|----------|---------|
| **CRITICAL** | DTO field has no backing column — query will fail or return NULL silently |
| **HIGH** | Column alias / name mismatch — controller must manually map |
| **MEDIUM** | Missing index, nullable discrepancy, or FK gap |
| **LOW** | Inconsistent ID type or cosmetic concern |

---

## 1. Missing Table Columns (DTO fields with no backing column)

### DB-001: `companies` table — missing `domain`, `suspension_reason`

| DTO field | Expected column | Table has? |
|-----------|----------------|------------|
| `CompanyAdminDto.Domain` | `domain` | NO |
| `CompanyAdminDto.SuspensionReason` | `suspension_reason` | NO |

**Impact:** AdminController queries for company admin listing will return NULL for these fields.
**Fix:** `ALTER TABLE companies ADD domain NVARCHAR(255) NULL, suspension_reason NVARCHAR(MAX) NULL;`

---

### DB-002: `qc_sessions` table — missing 5 columns (CRITICAL)

| DTO field | Expected column | Table has? |
|-----------|----------------|------------|
| `QCSessionDto.ShotId` | `shot_id` | NO |
| `QCSessionDto.VersionId` | `version_id` | NO |
| `QCSessionDto.Title` | `title` | NO |
| `QCSessionDto.QCType` | `qc_type` | NO |
| `QCSessionDto.Priority` | `priority` | NO |

**Impact:** QC controller cannot read or write session title, type, priority, or shot/version associations. The entire QC workflow is broken for real-mode queries.
**Fix:** `ALTER TABLE qc_sessions ADD shot_id UNIQUEIDENTIFIER NULL, version_id UNIQUEIDENTIFIER NULL, title NVARCHAR(500) NOT NULL DEFAULT '', qc_type NVARCHAR(50) NOT NULL DEFAULT 'standard', priority NVARCHAR(50) NOT NULL DEFAULT 'normal';`

---

### DB-003: `qc_checklist_items` table — missing `sequence_order`

| DTO field | Expected column | Table has? |
|-----------|----------------|------------|
| `QCChecklistItemDto.SequenceOrder` | `sequence_order` | NO |

**Fix:** `ALTER TABLE qc_checklist_items ADD sequence_order INT NOT NULL DEFAULT 0;`

---

### DB-004: `qc_issues` table — missing 4 columns

| DTO field | Expected column | Table has? |
|-----------|----------------|------------|
| `QCIssueDto.IssueType` | `issue_type` | NO (has `category`) |
| `QCIssueDto.FrameNumber` | `frame_number` | NO |
| `QCIssueDto.ScreenshotUrl` | `screenshot_url` | NO |
| `QCIssueDto.ResolvedBy` | `resolved_by` | NO |

**Fix:** `ALTER TABLE qc_issues ADD issue_type NVARCHAR(100) NULL, frame_number INT NULL, screenshot_url NVARCHAR(MAX) NULL, resolved_by UNIQUEIDENTIFIER NULL;`

---

### DB-005: `schedule_tasks` table — missing 6 columns

| DTO field | Expected column | Table has? |
|-----------|----------------|------------|
| `ScheduleTaskDto.DeliverableId` | `deliverable_id` | NO |
| `ScheduleTaskDto.SourceType` | `source_type` | NO |
| `ScheduleTaskDto.SourceMetadata` | `source_metadata` | NO |
| `ScheduleTaskDto.EntityType` | `entity_type` | NO |
| `ScheduleTaskDto.EntityId` | `entity_id` | NO |
| `ScheduleTaskDto.Department` | `department` | NO |

**Impact:** Phase 5 polymorphic entity attachment and source tracking fields cannot be persisted.
**Fix:** `ALTER TABLE schedule_tasks ADD deliverable_id NVARCHAR(255) NULL, source_type NVARCHAR(50) NULL, source_metadata NVARCHAR(MAX) NULL, entity_type NVARCHAR(50) NULL, entity_id NVARCHAR(255) NULL, department NVARCHAR(100) NULL;`

---

### DB-006: `platform_settings` table — missing `is_public`, `created_at`

| DTO field | Expected column | Table has? |
|-----------|----------------|------------|
| `PlatformSettingsDto.IsPublic` | `is_public` | NO |
| `PlatformSettingsDto.CreatedAt` | `created_at` | NO |

**Fix:** `ALTER TABLE platform_settings ADD is_public BIT NOT NULL DEFAULT 0, created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE();`

---

### DB-007: `feature_flags` table — missing 4 columns

| DTO field | Expected column | Table has? |
|-----------|----------------|------------|
| `FeatureFlagDto.FlagName` | `flag_name` | NO |
| `FeatureFlagDto.RolloutPercentage` | `rollout_percentage` | NO |
| `FeatureFlagDto.TargetTiers` | `target_tiers` | NO |
| `FeatureFlagDto.TargetCompanies` | `target_companies` | NO |
| `FeatureFlagDto.CreatedAt` | `created_at` | NO |

**Fix:** `ALTER TABLE feature_flags ADD flag_name NVARCHAR(255) NOT NULL DEFAULT '', rollout_percentage INT NOT NULL DEFAULT 100, target_tiers NVARCHAR(MAX) NULL, target_companies NVARCHAR(MAX) NULL, created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE();`

---

### DB-008: `approval_requests` table — missing 4 columns

| DTO field | Expected column | Table has? |
|-----------|----------------|------------|
| `ApprovalRequestDto.SourceType` | `source_type` | NO |
| `ApprovalRequestDto.SourceMetadata` | `source_metadata` | NO |
| `ApprovalRequestDto.VersionChecksum` | `version_checksum` | NO |
| `ApprovalRequestDto.DeliverableId` | `deliverable_id` | NO |

**Fix:** `ALTER TABLE approval_requests ADD source_type NVARCHAR(50) NULL, source_metadata NVARCHAR(MAX) NULL, version_checksum NVARCHAR(255) NULL, deliverable_id UNIQUEIDENTIFIER NULL;`

---

## 2. Column Alias / Name Mismatches

### DB-009: `notifications.action_url` vs `NotificationDto.Link`

Table column is `action_url`, DTO field is `Link`. Controller must alias:
```sql
SELECT action_url AS link FROM notifications
```

---

### DB-010: `qc_checklist_items` column naming

Table uses `name` + `category`, DTO uses `ItemName` + `ItemCategory`. Controller must alias:
```sql
SELECT name AS item_name, category AS item_category FROM qc_checklist_items
```

---

### DB-011: `schedule_tasks.status` default value is PascalCase

Table DDL: `DEFAULT 'NotStarted'`
With the Phase 5 `[EnumMember]` fix, the app now sends/expects `not_started`.
Existing rows will have PascalCase values.

**Fix:** Update default + existing data:
```sql
UPDATE schedule_tasks SET status = 'not_started' WHERE status = 'NotStarted';
UPDATE schedule_tasks SET status = 'in_progress' WHERE status = 'InProgress';
ALTER TABLE schedule_tasks ADD DEFAULT 'not_started' FOR status;
```

---

## 3. Nullable Safety Issues

| # | Table.Column | DB Nullable | DTO Nullable | Risk |
|---|-------------|-------------|--------------|------|
| 1 | `platform_settings.setting_value` | NOT NULL | `string?` | DTO allows null but INSERT would fail |
| 2 | `qc_sessions.file_id` | NULL | `Guid?` | ✅ Match |
| 3 | `users.company_id` | NULL | `Guid?` | ✅ Match |
| 4 | `review_feedback.timecode` | NULL | `string` (non-nullable in DTO) | DTO should be `string?` or DB NOT NULL |

---

## 4. Foreign Key & Join Issues

### DB-012: `shot_dependencies` — NO CASCADE on shot FKs

```sql
CONSTRAINT FK_shot_deps_source FOREIGN KEY (source_shot_id) REFERENCES shots(id),
CONSTRAINT FK_shot_deps_target FOREIGN KEY (target_shot_id) REFERENCES shots(id)
```

Deleting a shot will **fail** if it appears in `shot_dependencies`. Should add `ON DELETE CASCADE` or handle in application code.

### DB-013: `file_comments.parent_comment_id` — NO CASCADE self-reference

```sql
CONSTRAINT FK_file_comments_parent FOREIGN KEY (parent_comment_id) REFERENCES file_comments(id)
```

Deleting a parent comment will **fail** if child replies exist. Options:
- Add `ON DELETE CASCADE` (cascading reply deletion)
- Add `ON DELETE SET NULL` (orphan replies)
- Handle in application code (delete children first)

---

## 5. Inconsistent ID Types

### DB-014: Supplemental tables use NVARCHAR(255) for ID columns

Multiple tables in `03_SupplementalTables.sql` use `NVARCHAR(255)` for ID/FK columns instead of `UNIQUEIDENTIFIER`:

| Table | Column | Should be |
|-------|--------|-----------|
| `schedule_tasks.id` | NVARCHAR(255) PK | UNIQUEIDENTIFIER |
| `schedule_tasks.project_id` | NVARCHAR(255) | UNIQUEIDENTIFIER |
| `schedule_milestones.id` | NVARCHAR(255) PK | UNIQUEIDENTIFIER |
| `chats.project_id` | NVARCHAR(100) | UNIQUEIDENTIFIER |
| `messages.sender_id` | NVARCHAR(255) | UNIQUEIDENTIFIER |
| `export_jobs.project_id` | NVARCHAR(255) | UNIQUEIDENTIFIER |
| `delivery_packages.deliverable_id` | NVARCHAR(255) | UNIQUEIDENTIFIER |
| `share_links.version_id` | NVARCHAR(255) | Could be UNIQUEIDENTIFIER |
| `domain_events.entity_id` | NVARCHAR(255) | Could be UNIQUEIDENTIFIER |

**Impact:** No FK enforcement on these columns. GUID format is not validated at the DB level. JOIN performance is worse with string comparison vs native UNIQUEIDENTIFIER.

**Risk:** Medium. Functional — GUIDs fit in NVARCHAR(255). But no referential integrity.

---

## 6. Missing Indexes

### DB-015: Missing indexes for common query patterns

| Table | Missing Index | Query pattern |
|-------|--------------|---------------|
| `qc_sessions` | `(status)` | Filter by session status |
| `qc_sessions` | `(assigned_to)` | "My QC sessions" query |
| `approval_requests` | `(requested_by)` | "My approval requests" query |
| `shots` | `(shot_code)` | Shot lookup by code |
| `schedule_tasks` | `(assigned_team)` | Tasks by team/workflow filter |
| `domain_events` | `(actor_id)` | User activity history |

---

## 7. Performance Risks

### DB-016: JSON columns used for relational data

| Table | Column | Contains | Risk |
|-------|--------|----------|------|
| `schedule_tasks.dependencies` | JSON array of `{TaskId, Type, Lag}` | Cannot index or JOIN efficiently |
| `schedule_tasks.assigned_to` | JSON array of user IDs | "Tasks for user X" requires `JSON_VALUE` scan |
| `schedule_tasks.blocked_by` | JSON array of task IDs | Same issue |
| `chats.participants` | JSON array of user IDs | "Chats for user X" requires full scan |
| `custom_teams.members` | JSON array of member objects | Same issue |
| `shot_departments.dependencies` | JSON array of department names | Same issue |

**Recommendation:** For high-traffic queries (tasks by user, chats by user), consider junction tables. For lower-traffic data, JSON is acceptable with `JSON_VALUE` indexed computed columns on SQL Server 2017+.

---

## 8. Stored Procedure Output Verification

| SP | Used by | Output matches DTO? | Notes |
|----|---------|---------------------|-------|
| `sp_GetUserByEmail` | AuthController.Login | ✅ | Returns all fields needed for AuthResponseDto |
| `sp_GetCompanyById` | AuthController.Login | ⚠️ | Returns core fields. Missing `domain`, `suspension_reason` (see DB-001) |
| `sp_CheckEmailExists` | AuthController.Register | ✅ | Returns count only |
| `sp_CreateCompany` | AuthController.Register | ✅ | Insert only |
| `sp_CreateUser` | AuthController.Register | ✅ | Insert only |
| `sp_CreateSubscription` | AuthController.Register | ✅ | Insert only |
| `sp_ValidateRefreshToken` | AuthController.RefreshToken | ✅ | Returns user+token join |
| `sp_SaveRefreshToken` | AuthController | ✅ | Insert only |
| `sp_RevokeRefreshToken` | AuthController.Logout | ✅ | Update only |
| `sp_UpdateLastLogin` | AuthController | ✅ | Update only |
| `mark_invoice_paid` | StripePaymentService | ✅ | Idempotent UPDATE+INSERT |
| `update_platform_revenue_stats` | BillingAutomationService | ✅ | DELETE+INSERT idempotent |

---

## Migration Script

All critical column gaps are resolved in `/dotnet-backend/database/06_Phase6_Schema_Fixes.sql`.

---

## Summary

| Category | Issues | Critical | Fixed |
|----------|--------|----------|-------|
| Missing columns | DB-001 through DB-008 | 3 (QC, Schedule, Approvals) | ✅ Migration script + controller SQL |
| Column aliases | DB-009, DB-010 | 0 | ✅ Controller fixes applied |
| Default value mismatch | DB-011 | 0 | ✅ Migration script + enum parser |
| Nullable safety | 4 items | 0 | ✅ ReviewFeedbackDto.Timecode fixed |
| FK/cascade gaps | DB-012, DB-013 | 0 | ✅ Migration + sp_DeleteCommentCascade |
| Inconsistent ID types | DB-014 | 0 | Documented (future cleanup) |
| Missing indexes | DB-015 | 0 | ✅ 8 indexes added |
| JSON performance | DB-016 | 0 | Documented (future optimization) |
| SP output verification | 12 SPs | 0 | All verified |

### Files modified in this fix pass:

**SQL:**
- `/dotnet-backend/database/06_Phase6_Schema_Fixes.sql` — 30+ ALTER TABLE, 8 CREATE INDEX, 1 new SP, data migration

**Controllers:**
- `AdminController.cs` — DB-001: company queries now read domain/is_active/suspension_reason; DB-006: settings read is_public/created_at; DB-007: feature flags read flag_name/rollout_percentage/target_tiers/target_companies/created_at; Users query fixed to use actual table columns
- `QCController.cs` — DB-010: checklist query aliases name→item_name, category→item_category; INSERT uses correct column names
- `ScheduleController.cs` — DB-011: added ParseTaskStatus/ParseTaskPriority helpers for snake_case enum parsing; summary queries accept both PascalCase and snake_case

**Services:**
- `NotificationService.cs` — DB-009: SELECT now maps action_url→Link; INSERT now persists action_url, project_id, entity_type, entity_id

**DTOs:**
- `ReviewDtos.cs` — Nullable fix: ReviewFeedbackDto.Timecode changed to `string?`
- `ScheduleDtos.cs` — [EnumMember] attributes for snake_case serialization (from Phase 5)

**Backend config:**
- `Program.cs` — Global StringEnumConverter for Newtonsoft (from Phase 5)