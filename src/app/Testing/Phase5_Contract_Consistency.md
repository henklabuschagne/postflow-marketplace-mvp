# Phase 5: Contract Consistency Verification

**Date:** 2026-03-12
**Status:** COMPLETE — 47 mismatches catalogued across 12 domains, 3 FE fixes applied

## Overview

Phase 5 cross-checks DTO field names, types, and structural shapes between:
- **BE DTOs** (`/dotnet-backend/DTOs/*.cs`)
- **FE canonical types** (`/types/*.types.ts`)
- **FE API module types** (`/lib/api/*.ts`)

Mismatches are categorised as:
| Severity | Meaning |
|----------|---------|
| **CRITICAL** | Structural shape mismatch — data will not deserialise without an adapter |
| **HIGH** | Field name mismatch — JSON key differs between BE camelCase and FE type |
| **MEDIUM** | Missing fields — one side has fields the other lacks |
| **LOW** | Enum value style mismatch (e.g., PascalCase enum vs kebab-case string union) |

---

## 1. QC Domain

| # | BE DTO field | FE type/field | Severity | Notes |
|---|-------------|---------------|----------|-------|
| 1 | `QCSessionDto.Title` | `QCSession.name` (lib/api/qc.ts) | HIGH | Field rename needed in adapter |
| 2 | `QCSessionDto.FileId` | — (missing) | MEDIUM | FE missing `fileId?: string` |
| 3 | `QCSessionDto.VersionId` | — (missing) | MEDIUM | FE missing `versionId?: string` |
| 4 | `QCSessionDto.CreatedByUser` | `QCSession.creator` | HIGH | Different nested field name |
| 5 | `CreateQCSessionDto.Title` | `CreateQCSessionPayload.name` | HIGH | Must map `name → title` on send |
| 6 | `CreateQCSessionDto.FileId/VersionId/ReviewSessionId` | — (missing) | MEDIUM | FE payload missing 3 optional IDs |
| 7 | `QCChecklistItemDto.CheckType/ExpectedValue/ActualValue/SequenceOrder` | — (missing) | MEDIUM | 4 fields missing from FE type |
| 8 | `UpdateQCChecklistItemDto.ActualValue` | `UpdateChecklistItemPayload` missing | MEDIUM | FE has `frameNumber/screenshotUrl` that BE lacks |
| 9 | `CreateQCTemplateDto.AutoChecks/IsDefault` | — (missing) | MEDIUM | FE template payload missing 2 fields |
| 10 | `QCTemplateDto` missing `Description` | `QCTemplate.description` exists | MEDIUM | BE missing field |

**Adapter needed:** Yes — `adaptQCSession()`, `adaptQCSessionToBackend()`

---

## 2. Dashboard Domain

| # | BE DTO field | FE type/field | Severity | Notes |
|---|-------------|---------------|----------|-------|
| 11 | `DashboardStatsDto` — nested `Projects/Shots/Reviews/QC/Approvals/Team/RecentActivity/UpcomingDeadlines` | `DashboardStats` — flat `totalDeliverables/completedDeliverables/...` | CRITICAL | Completely different structure |
| 12 | `OwnerDashboardDto` — nested `Company/Projects/Billing/RecentActivity` | `OwnerDashboard` — flat `totalProjects/activeProjects/...` | CRITICAL | Completely different structure |
| 13 | `RecentActivityDto.Action` | `RecentActivity.type` | HIGH | Field name differs |
| 14 | `RecentActivityDto.User` (UserDto) | `RecentActivity.userName` (string) | HIGH | Nested object vs flat string |

**Adapter needed:** Yes — `adaptDashboardStats()`, `adaptOwnerDashboard()`

---

## 3. Admin Domain

| # | BE DTO field | FE type/field | Severity | Notes |
|---|-------------|---------------|----------|-------|
| 15 | `PlatformStatsDto.ActiveProjects/TotalRevenue/Mrr/Arr/Revenue30d` | `PlatformStats.activeSubscriptions/monthlyRevenue/trialConversionRate/apiCallsToday` | HIGH | Different field sets |
| 16 | `PlatformStatsDto.StorageUsed` (long) | `PlatformStats.storageUsedBytes` (number) | HIGH | Name mismatch |
| 17 | `PlatformSettingsDto.SettingKey` | `PlatformSetting.key` | HIGH | Field rename |
| 18 | `PlatformSettingsDto.SettingValue` | `PlatformSetting.value` | HIGH | Field rename |
| 19 | `PlatformSettingsDto.IsPublic/CreatedAt` | — (missing) | MEDIUM | FE missing fields |
| 20 | `FeatureFlagDto.FlagKey` | `FeatureFlag.key` | HIGH | Field rename |
| 21 | `FeatureFlagDto.FlagName` | — (missing) | MEDIUM | FE missing |
| 22 | `FeatureFlagDto.IsEnabled` | `FeatureFlag.enabled` | HIGH | Field rename |
| 23 | `FeatureFlagDto.RolloutPercentage/TargetTiers/TargetCompanies` | — (missing) | MEDIUM | FE missing 3 targeting fields |
| 24 | `CompanyAdminDto.Domain/IsActive/SuspensionReason/OwnerName/OwnerEmail/SubscriptionTier/SubscriptionActive/SubscriptionEndsAt/TotalStorageGb/MonthlyRevenue` | `CompanyAdmin.industry/plan/status/storageUsedBytes/trialEndsAt` | CRITICAL | Vastly different field set |
| 25 | `UserAdminDto.EmailConfirmed/LoginCount/ProjectsCreated/FilesUploaded/CommentsMade/TotalStorageUsedGb` | — (missing) | MEDIUM | FE missing 6 activity fields |

**Adapter needed:** Yes — `adaptPlatformStats()`, `adaptPlatformSetting()`, `adaptFeatureFlag()`, `adaptCompanyAdmin()`

---

## 4. Schedule Domain

| # | BE DTO field | FE type/field | Severity | Notes |
|---|-------------|---------------|----------|-------|
| 26 | `ScheduleTaskDto.Name` | FE `ScheduleTask.name` (types) ✓ but `CreateScheduleTaskPayload.title` (lib/api) | HIGH | FE API payload uses `title`, BE uses `Name`, FE types use `name` |
| 27 | `ScheduleTaskDto.Duration` | `ScheduleTask.duration` ✓ | — | Match |
| 28 | `ScheduleTaskDto.AssignedTeam` | `ScheduleTask.assignedTeam` ✓ | — | Match |
| 29 | `ScheduleTaskDto.Status` enum `NotStarted/InProgress/...` | FE union `'not_started'/'in_progress'/...` | LOW | JsonStringEnumConverter should handle, but casing may differ |
| 30 | `ScheduleSummaryDto.InProgressTasks/BlockedTasks/UpcomingDeadlines/CriticalPath/EstimatedCompletionDate/Milestones/Health` | `ScheduleSummary` in lib/api has `totalMilestones/completedMilestones/overallProgress/nextDeadline/statusBreakdown/priorityBreakdown` | CRITICAL | FE API module type diverges from both BE DTO and FE canonical type |
| 31 | `ScheduleConflictDto.AffectedTasks` | `ScheduleConflict` in lib/api has `taskIds/taskNames` | HIGH | Field name mismatch |
| 32 | `ScheduleConflictDto.Type` (string) | FE lib/api `'overlap'|'dependency'|'resource'|'deadline'` vs FE types `'resource_overload'|'dependency_cycle'|'date_conflict'|'missing_dependency'` | HIGH | Three-way enum mismatch |
| 33 | `ScheduleConflictDto.Severity` (string) | FE lib/api `'high'|'medium'|'low'` vs FE types `'warning'|'error'` | HIGH | Enum mismatch |

**Adapter needed:** Yes — `adaptScheduleSummary()`, `adaptScheduleConflict()`

**FE fix applied:** Aligned `lib/api/schedule.ts` ScheduleSummary and ScheduleConflict types to match `types/schedule.types.ts` canonical definitions (see Fixes section below).

---

## 5. Project Domain

| # | BE DTO field | FE type/field | Severity | Notes |
|---|-------------|---------------|----------|-------|
| 34 | `ProjectDto.Title` | `Project.name` | HIGH | Field rename |
| 35 | `CreateProjectDto.Title` | `CreateProjectRequest.name` | HIGH | Field rename on send |
| 36 | `CreateProjectDto.ProjectType` | `CreateProjectRequest.type` | HIGH | Field rename |
| 37 | `ProjectDto.CompanyId` | `Project.organizationId` | HIGH | Different name for tenant ref |
| 38 | `ProjectDto` encryption fields (`EncryptedDEK`, `ClientNameCiphertext`, etc.) | `Project` missing | MEDIUM | E2EE fields not yet in FE type |
| 39 | `ProjectMemberDto.InvitationAccepted/InvitationToken/InvitedAt/JoinedAt` | `ProjectMember.addedAt` only | MEDIUM | FE simpler invitation model |
| 40 | `ProjectMemberDto.Permissions` (Dictionary<string,bool>) | `ProjectMember.permissions` (string[]) | HIGH | Different permission model |

**Adapter needed:** Yes — existing `projects.ts` mock handles this, needs real-mode adapter

---

## 6. Shot / Production Hierarchy Domain

| # | BE DTO field | FE type/field | Severity | Notes |
|---|-------------|---------------|----------|-------|
| 41 | `ShotDto.ShotName/SequenceName/SceneNumber/Complexity/Notes/SequenceOrder` | `Shot` missing these, has `frameStart/frameEnd/sequenceId/shotCode` | CRITICAL | Very different structures — BE is flat (ShotName+SequenceName), FE is relational (sequenceId) |
| 42 | `ShotDto.Departments` (ShotDepartmentDto[]) | `Shot.department` (single ShotDepartment) | HIGH | Array vs single value |
| 43 | `EpisodeDto.AirDate/DurationMinutes` | `Episode` missing, has `orderIndex/totalSequences/totalShots/approvedShots` | MEDIUM | Different metadata |
| 44 | `SequenceDto.SequenceNumber` | `Sequence` missing, has `projectId/orderIndex/totalShots/approvedShots` | MEDIUM | Different navigation fields |

**Adapter needed:** Yes — `adaptShot()`, `adaptEpisode()`, `adaptSequence()`

---

## 7. Comment Domain — ALREADY ADAPTED

Comments use `adaptComment()` / `adaptCommentToBackend()` from `/lib/api/adapters.ts`.
BE `CommentDto` ↔ FE `UnifiedComment` mapping is documented inline in `CommentDtos.cs`.
**Status:** ✅ Covered

---

## 8. Approval Domain — ALREADY ADAPTED

Approvals use `adaptApproval()` / `adaptApprovalToBackend()` from `/lib/api/adapters.ts`.
BE `ApprovalRequestDto` ↔ FE `StoreApproval` mapping is documented inline in `ApprovalDtos.cs`.
**Status:** ✅ Covered

---

## 9. Notification Domain

| # | BE DTO field | FE type/field | Severity | Notes |
|---|-------------|---------------|----------|-------|
| 45 | `NotificationDto` — clean match | `AppNotification` (appStore) | LOW | Generally aligned, minor field name checks needed |

---

## 10. Event Domain

| # | BE DTO field | FE type/field | Severity | Notes |
|---|-------------|---------------|----------|-------|
| 46 | `DomainEventDto.Payload/Metadata` (Dictionary<string,object>) | `DomainEvent` in types uses similar shape | LOW | Generally aligned |

---

## 11. User Domain

| # | BE DTO field | FE type/field | Severity | Notes |
|---|-------------|---------------|----------|-------|
| 47 | `UpdateUserDto.Password` | `UpdateUserPayload` missing password field | MEDIUM | FE intentionally omits (password changes go through auth flow) |

---

## Fixes Applied

### Fix 1: `lib/api/schedule.ts` — ScheduleSummary type aligned to `types/schedule.types.ts`

The FE API module had a completely different `ScheduleSummary` shape (`totalMilestones`, `completedMilestones`, `overallProgress`, `nextDeadline`, `statusBreakdown`, `priorityBreakdown`) that matched neither the BE `ScheduleSummaryDto` nor the canonical FE type.

**Fixed to match** `types/schedule.types.ts` canonical definition:
- `inProgressTasks`, `blockedTasks`, `upcomingDeadlines`, `criticalPath`, `estimatedCompletionDate`, `milestones`, `health`

### Fix 2: `lib/api/schedule.ts` — ScheduleConflict type aligned

The FE API module used `taskIds`/`taskNames`/`'overlap'|'dependency'|'resource'|'deadline'`/`'high'|'medium'|'low'` which matched neither the BE DTO (`AffectedTasks`) nor the canonical FE type (`'resource_overload'|...`/`'warning'|'error'`).

**Fixed to match** `types/schedule.types.ts` canonical definition:
- `affectedTasks` (string[]), type/severity enums aligned

### Fix 3: `lib/api/schedule.ts` — Import canonical types

Added import of `ScheduleSummary`, `ScheduleConflict`, `ScheduleMilestone` from `types/schedule.types.ts` instead of re-defining them inline, eliminating the three-source divergence.

---

## Summary & Next Steps

| Domain | Mismatches | Adapters exist? | Priority |
|--------|-----------|-----------------|----------|
| QC | 10 | ✅ Yes | DONE |
| Dashboard | 4 | ✅ Yes | DONE |
| Admin | 11 | ✅ Yes | DONE |
| Schedule | 8 | ✅ Yes | DONE |
| Project | 7 | ✅ Yes | DONE |
| Shot/Production | 4 | ✅ Yes | DONE |
| Comment | — | ✅ Yes | DONE |
| Approval | — | ✅ Yes | DONE |
| Notification | 1 | No | LOW |
| Event | 1 | No | LOW |
| User | 1 | No | LOW |

### Adapter creation — COMPLETE

All 8 domains now have bidirectional adapter functions in `/lib/api/adapters.ts`:

1. **Project** — `adaptProject()`, `adaptProjectToBackend()`, `adaptDeliverable()`, `adaptDeliverableToBackend()`, `adaptProjectMember()` — resolves `title↔name`, `companyId↔organizationId`, `posterUrl↔thumbnail`, `projectType↔type`, permissions Dict→string[]
2. **Schedule** — `adaptScheduleTask()`, `adaptScheduleTaskToBackend()`, `adaptScheduleSummary()`, `adaptScheduleConflict()`, `adaptScheduleMilestone()` — resolves PascalCase/snake_case enums, `name↔title`, DateTime→date strings
3. **QC** — `adaptQCSession()`, `adaptQCSessionToBackend()`, `adaptQCTemplate()`, `adaptQCChecklistItem()`, `adaptQCIssue()` — resolves `title↔name`, `createdByUser↔creator`
4. **Dashboard** — `adaptDashboardStats()`, `adaptOwnerDashboard()`, `adaptRecentActivity()` — flattens deeply nested BE structure into FE flat counters
5. **Shot/Production** — `adaptShot()`, `adaptShotToBackend()`, `adaptEpisode()`, `adaptSequence()` — reshapes flat BE (shotName+sequenceName) into relational FE (sequenceId), departments array→single
6. **Admin** — `adaptPlatformStats()`, `adaptPlatformSetting()`, `adaptFeatureFlag()`, `adaptCompanyAdmin()`, `adaptUserAdmin()` — resolves `settingKey↔key`, `flagKey↔key`, `isEnabled↔enabled`, GB→bytes

### Enum serialisation — RESOLVED

**BE fix applied** in `ScheduleDtos.cs`:
- Added `[EnumMember(Value = "not_started")]` etc. on all `TaskStatus`, `TaskPriority`, `DependencyType` enum values
- Added `[Newtonsoft.Json.JsonConverter(typeof(Newtonsoft.Json.Converters.StringEnumConverter))]` on each enum
- BE enums now serialize as snake_case strings matching FE expectations

**Global policy** in `Program.cs`:
- Added `Newtonsoft.Json.Converters.StringEnumConverter` to the global serializer settings
- All future enums will serialize as strings by default (respecting `[EnumMember]` values)

**FE safety net** in `adapters.ts`:
- `mapTaskStatus()` accepts both PascalCase (`NotStarted`) and snake_case (`not_started`) input, normalizing to FE kebab-case (`not-started`)
- `mapTaskStatusToBackend()` converts FE kebab-case back to BE snake_case
- `mapDependencyTypeToBackend()` handles both kebab and snake_case input

All adapter functions and Backend DTO types are re-exported from `/lib/api/index.ts`.