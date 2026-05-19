-- ============================================================================
-- Phase 6: Database Contract Fixes
-- Adds missing columns identified by the DB-DTO audit (Phase6_Database_Contract_Audit.md)
-- Depends on: 01_CoreTables.sql, 03_SupplementalTables.sql
-- Safe to re-run (all operations guarded with IF NOT EXISTS)
-- ============================================================================

USE PostFlowDB;
GO

PRINT '=== Phase 6: Schema fixes starting ===';

-- ============================================================================
-- DB-001: companies — add domain, suspension_reason
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('companies') AND name = 'domain')
BEGIN
    ALTER TABLE companies ADD domain NVARCHAR(255) NULL;
    PRINT 'Added companies.domain';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('companies') AND name = 'suspension_reason')
BEGIN
    ALTER TABLE companies ADD suspension_reason NVARCHAR(MAX) NULL;
    PRINT 'Added companies.suspension_reason';
END
GO

-- ============================================================================
-- DB-002: qc_sessions — add shot_id, version_id, title, qc_type, priority
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('qc_sessions') AND name = 'shot_id')
BEGIN
    ALTER TABLE qc_sessions ADD shot_id UNIQUEIDENTIFIER NULL;
    PRINT 'Added qc_sessions.shot_id';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('qc_sessions') AND name = 'version_id')
BEGIN
    ALTER TABLE qc_sessions ADD version_id UNIQUEIDENTIFIER NULL;
    PRINT 'Added qc_sessions.version_id';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('qc_sessions') AND name = 'title')
BEGIN
    ALTER TABLE qc_sessions ADD title NVARCHAR(500) NOT NULL DEFAULT '';
    PRINT 'Added qc_sessions.title';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('qc_sessions') AND name = 'qc_type')
BEGIN
    ALTER TABLE qc_sessions ADD qc_type NVARCHAR(50) NOT NULL DEFAULT 'standard';
    PRINT 'Added qc_sessions.qc_type';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('qc_sessions') AND name = 'priority')
BEGIN
    ALTER TABLE qc_sessions ADD priority NVARCHAR(50) NOT NULL DEFAULT 'normal';
    PRINT 'Added qc_sessions.priority';
END
GO

-- FK for shot_id (optional — shots may not exist in all projects)
IF NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_qc_sessions_shots')
BEGIN
    ALTER TABLE qc_sessions ADD CONSTRAINT FK_qc_sessions_shots
        FOREIGN KEY (shot_id) REFERENCES shots(id);
    PRINT 'Added FK qc_sessions.shot_id -> shots.id';
END
GO

-- review_session_id (QCController INSERT references this column)
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('qc_sessions') AND name = 'review_session_id')
BEGIN
    ALTER TABLE qc_sessions ADD review_session_id UNIQUEIDENTIFIER NULL;
    ALTER TABLE qc_sessions ADD CONSTRAINT FK_qc_sessions_reviews
        FOREIGN KEY (review_session_id) REFERENCES review_sessions(id);
    PRINT 'Added qc_sessions.review_session_id';
END
GO

-- ============================================================================
-- DB-003: qc_checklist_items — add sequence_order
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('qc_checklist_items') AND name = 'sequence_order')
BEGIN
    ALTER TABLE qc_checklist_items ADD sequence_order INT NOT NULL DEFAULT 0;
    PRINT 'Added qc_checklist_items.sequence_order';
END
GO

-- ============================================================================
-- DB-004: qc_issues — add issue_type, frame_number, screenshot_url, resolved_by
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('qc_issues') AND name = 'issue_type')
BEGIN
    ALTER TABLE qc_issues ADD issue_type NVARCHAR(100) NULL;
    -- Backfill from existing category column
    UPDATE qc_issues SET issue_type = category WHERE issue_type IS NULL AND category IS NOT NULL;
    PRINT 'Added qc_issues.issue_type (backfilled from category)';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('qc_issues') AND name = 'frame_number')
BEGIN
    ALTER TABLE qc_issues ADD frame_number INT NULL;
    PRINT 'Added qc_issues.frame_number';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('qc_issues') AND name = 'screenshot_url')
BEGIN
    ALTER TABLE qc_issues ADD screenshot_url NVARCHAR(MAX) NULL;
    PRINT 'Added qc_issues.screenshot_url';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('qc_issues') AND name = 'resolved_by')
BEGIN
    ALTER TABLE qc_issues ADD resolved_by UNIQUEIDENTIFIER NULL;
    PRINT 'Added qc_issues.resolved_by';
END
GO

-- ============================================================================
-- DB-005: schedule_tasks — add deliverable_id, source_type, source_metadata,
--         entity_type, entity_id, department
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'deliverable_id')
BEGIN
    ALTER TABLE schedule_tasks ADD deliverable_id NVARCHAR(255) NULL;
    PRINT 'Added schedule_tasks.deliverable_id';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'source_type')
BEGIN
    ALTER TABLE schedule_tasks ADD source_type NVARCHAR(50) NULL;
    PRINT 'Added schedule_tasks.source_type';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'source_metadata')
BEGIN
    ALTER TABLE schedule_tasks ADD source_metadata NVARCHAR(MAX) NULL;
    PRINT 'Added schedule_tasks.source_metadata';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'entity_type')
BEGIN
    ALTER TABLE schedule_tasks ADD entity_type NVARCHAR(50) NULL;
    PRINT 'Added schedule_tasks.entity_type';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'entity_id')
BEGIN
    ALTER TABLE schedule_tasks ADD entity_id NVARCHAR(255) NULL;
    PRINT 'Added schedule_tasks.entity_id';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'department')
BEGIN
    ALTER TABLE schedule_tasks ADD department NVARCHAR(100) NULL;
    PRINT 'Added schedule_tasks.department';
END
GO

-- ============================================================================
-- DB-006: platform_settings — add is_public, created_at
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('platform_settings') AND name = 'is_public')
BEGIN
    ALTER TABLE platform_settings ADD is_public BIT NOT NULL DEFAULT 0;
    PRINT 'Added platform_settings.is_public';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('platform_settings') AND name = 'created_at')
BEGIN
    ALTER TABLE platform_settings ADD created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE();
    PRINT 'Added platform_settings.created_at';
END
GO

-- ============================================================================
-- DB-007: feature_flags — add flag_name, rollout_percentage, target_tiers,
--         target_companies, created_at
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('feature_flags') AND name = 'flag_name')
BEGIN
    ALTER TABLE feature_flags ADD flag_name NVARCHAR(255) NOT NULL DEFAULT '';
    -- Backfill flag_name from flag_key (human-readable version)
    UPDATE feature_flags SET flag_name = REPLACE(REPLACE(flag_key, '_', ' '), '-', ' ') WHERE flag_name = '';
    PRINT 'Added feature_flags.flag_name (backfilled from flag_key)';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('feature_flags') AND name = 'rollout_percentage')
BEGIN
    ALTER TABLE feature_flags ADD rollout_percentage INT NOT NULL DEFAULT 100;
    PRINT 'Added feature_flags.rollout_percentage';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('feature_flags') AND name = 'target_tiers')
BEGIN
    ALTER TABLE feature_flags ADD target_tiers NVARCHAR(MAX) NULL; -- JSON array of tier names
    PRINT 'Added feature_flags.target_tiers';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('feature_flags') AND name = 'target_companies')
BEGIN
    ALTER TABLE feature_flags ADD target_companies NVARCHAR(MAX) NULL; -- JSON array of company GUIDs
    PRINT 'Added feature_flags.target_companies';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('feature_flags') AND name = 'created_at')
BEGIN
    ALTER TABLE feature_flags ADD created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE();
    PRINT 'Added feature_flags.created_at';
END
GO

-- ============================================================================
-- DB-008: approval_requests — add source_type, source_metadata,
--         version_checksum, deliverable_id
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('approval_requests') AND name = 'source_type')
BEGIN
    ALTER TABLE approval_requests ADD source_type NVARCHAR(50) NULL;
    PRINT 'Added approval_requests.source_type';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('approval_requests') AND name = 'source_metadata')
BEGIN
    ALTER TABLE approval_requests ADD source_metadata NVARCHAR(MAX) NULL;
    PRINT 'Added approval_requests.source_metadata';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('approval_requests') AND name = 'version_checksum')
BEGIN
    ALTER TABLE approval_requests ADD version_checksum NVARCHAR(255) NULL;
    PRINT 'Added approval_requests.version_checksum';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id = OBJECT_ID('approval_requests') AND name = 'deliverable_id')
BEGIN
    ALTER TABLE approval_requests ADD deliverable_id UNIQUEIDENTIFIER NULL;
    PRINT 'Added approval_requests.deliverable_id';
END
GO

-- ============================================================================
-- DB-011: schedule_tasks — fix PascalCase default values to snake_case
-- ============================================================================

-- Update existing PascalCase status values to snake_case
UPDATE schedule_tasks SET status = 'not_started' WHERE status = 'NotStarted';
UPDATE schedule_tasks SET status = 'in_progress' WHERE status = 'InProgress';
UPDATE schedule_tasks SET status = 'completed'   WHERE status = 'Completed';
UPDATE schedule_tasks SET status = 'blocked'     WHERE status = 'Blocked';
UPDATE schedule_tasks SET status = 'review'      WHERE status = 'Review';
UPDATE schedule_tasks SET status = 'cancelled'   WHERE status = 'Cancelled';
GO

-- Update existing PascalCase priority values to lowercase
UPDATE schedule_tasks SET priority = 'low'      WHERE priority = 'Low';
UPDATE schedule_tasks SET priority = 'medium'   WHERE priority = 'Medium';
UPDATE schedule_tasks SET priority = 'high'     WHERE priority = 'High';
UPDATE schedule_tasks SET priority = 'critical' WHERE priority = 'Critical';
GO

PRINT 'Migrated schedule_tasks status/priority from PascalCase to snake_case';

-- Drop old defaults and add new ones
-- (SQL Server requires dropping default constraints by name before re-adding)
DECLARE @dfStatus NVARCHAR(255), @dfPriority NVARCHAR(255);

SELECT @dfStatus = dc.name
FROM sys.default_constraints dc
JOIN sys.columns c ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
WHERE dc.parent_object_id = OBJECT_ID('schedule_tasks') AND c.name = 'status';

SELECT @dfPriority = dc.name
FROM sys.default_constraints dc
JOIN sys.columns c ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
WHERE dc.parent_object_id = OBJECT_ID('schedule_tasks') AND c.name = 'priority';

IF @dfStatus IS NOT NULL EXEC('ALTER TABLE schedule_tasks DROP CONSTRAINT [' + @dfStatus + ']');
IF @dfPriority IS NOT NULL EXEC('ALTER TABLE schedule_tasks DROP CONSTRAINT [' + @dfPriority + ']');
GO

ALTER TABLE schedule_tasks ADD DEFAULT 'not_started' FOR status;
ALTER TABLE schedule_tasks ADD DEFAULT 'medium' FOR priority;
GO

PRINT 'Updated schedule_tasks defaults to snake_case';

-- ============================================================================
-- DB-012: shot_dependencies — add CASCADE on shot FKs
-- ============================================================================

-- Drop and recreate FKs with CASCADE
IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_shot_deps_source')
BEGIN
    ALTER TABLE shot_dependencies DROP CONSTRAINT FK_shot_deps_source;
    ALTER TABLE shot_dependencies ADD CONSTRAINT FK_shot_deps_source
        FOREIGN KEY (source_shot_id) REFERENCES shots(id) ON DELETE NO ACTION;
    -- NOTE: Cannot use CASCADE here due to multiple cascade paths (project_id also cascades).
    -- Application code must delete shot_dependencies before deleting a shot.
    PRINT 'Verified shot_dependencies FK constraints (NO ACTION — app-level cleanup required)';
END
GO

-- ============================================================================
-- DB-013: file_comments — self-referential FK needs SET NULL on delete
-- Without this, deleting a parent comment fails if child replies exist
-- ============================================================================

IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_file_comments_parent')
BEGIN
    ALTER TABLE file_comments DROP CONSTRAINT FK_file_comments_parent;
    ALTER TABLE file_comments ADD CONSTRAINT FK_file_comments_parent
        FOREIGN KEY (parent_comment_id) REFERENCES file_comments(id) ON DELETE NO ACTION;
    -- NOTE: SQL Server does not allow ON DELETE SET NULL on self-referential FKs.
    -- Application code must either:
    --   (a) Delete child replies first (recursive delete), or
    --   (b) SET parent_comment_id = NULL on children before deleting parent
    PRINT 'Verified file_comments self-ref FK (NO ACTION — app-level cascade required)';
END
GO

-- Create a helper stored procedure for safe comment deletion with child cleanup
IF OBJECT_ID('dbo.sp_DeleteCommentCascade', 'P') IS NOT NULL
    DROP PROCEDURE dbo.sp_DeleteCommentCascade;
GO

CREATE PROCEDURE dbo.sp_DeleteCommentCascade
    @CommentId UNIQUEIDENTIFIER,
    @UserId UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    -- Orphan child replies by clearing their parent pointer
    UPDATE file_comments
    SET parent_comment_id = NULL
    WHERE parent_comment_id = @CommentId;

    -- Delete the target comment
    DELETE FROM file_comments
    WHERE id = @CommentId AND user_id = @UserId;

    SELECT @@ROWCOUNT AS deleted;
END
GO

PRINT 'Created sp_DeleteCommentCascade for safe comment deletion';
GO

-- ============================================================================
-- DB-015: Missing indexes for common query patterns
-- ============================================================================

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_qc_sessions_status' AND object_id = OBJECT_ID('qc_sessions'))
BEGIN
    CREATE INDEX IX_qc_sessions_status ON qc_sessions(status);
    PRINT 'Added index IX_qc_sessions_status';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_qc_sessions_assigned_to' AND object_id = OBJECT_ID('qc_sessions'))
BEGIN
    CREATE INDEX IX_qc_sessions_assigned_to ON qc_sessions(assigned_to);
    PRINT 'Added index IX_qc_sessions_assigned_to';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_approval_requests_requested_by' AND object_id = OBJECT_ID('approval_requests'))
BEGIN
    CREATE INDEX IX_approval_requests_requested_by ON approval_requests(requested_by);
    PRINT 'Added index IX_approval_requests_requested_by';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_shots_shot_code' AND object_id = OBJECT_ID('shots'))
BEGIN
    CREATE INDEX IX_shots_shot_code ON shots(shot_code);
    PRINT 'Added index IX_shots_shot_code';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_schedule_tasks_assigned_team' AND object_id = OBJECT_ID('schedule_tasks'))
BEGIN
    CREATE INDEX IX_schedule_tasks_assigned_team ON schedule_tasks(assigned_team);
    PRINT 'Added index IX_schedule_tasks_assigned_team';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_schedule_tasks_entity' AND object_id = OBJECT_ID('schedule_tasks'))
BEGIN
    CREATE INDEX IX_schedule_tasks_entity ON schedule_tasks(entity_type, entity_id);
    PRINT 'Added index IX_schedule_tasks_entity';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_domain_events_actor' AND object_id = OBJECT_ID('domain_events'))
BEGIN
    CREATE INDEX IX_domain_events_actor ON domain_events(actor_id);
    PRINT 'Added index IX_domain_events_actor';
END
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_qc_sessions_priority' AND object_id = OBJECT_ID('qc_sessions'))
BEGIN
    CREATE INDEX IX_qc_sessions_priority ON qc_sessions(priority);
    PRINT 'Added index IX_qc_sessions_priority';
END
GO

PRINT '=== Phase 6: Schema fixes completed successfully ===';
GO