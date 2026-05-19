-- =============================================
-- PostFlow Supplemental Tables
-- Tables for the 14 controllers that were missing from the initial schema
-- Depends on: 01_CoreTables.sql
-- =============================================

USE PostFlowDB;
GO

-- =============================================
-- 1. DELIVERABLES (child of projects, parent of versions)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'deliverables')
BEGIN
    CREATE TABLE deliverables (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        organization_id NVARCHAR(100) NULL,
        name NVARCHAR(500) NOT NULL,
        description NVARCHAR(MAX) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'active',
        thumbnail NVARCHAR(MAX) NULL,
        workflows NVARCHAR(MAX) NULL, -- JSON array of workflow names
        metadata NVARCHAR(MAX) NULL, -- JSON
        order_index INT NOT NULL DEFAULT 0,
        created_by NVARCHAR(255) NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_deliverables_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
    CREATE INDEX IX_deliverables_project_id ON deliverables(project_id);
END
GO

-- =============================================
-- 2. MESSAGING (chats + messages)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'chats')
BEGIN
    CREATE TABLE chats (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        name NVARCHAR(255) NOT NULL,
        type NVARCHAR(50) NOT NULL DEFAULT 'direct', -- 'direct', 'group', 'channel', 'deliverable'
        project_id NVARCHAR(100) NULL,
        deliverable_id NVARCHAR(100) NULL,
        participants NVARCHAR(MAX) NULL, -- JSON array of user IDs
        created_by NVARCHAR(255) NULL,
        is_muted BIT NOT NULL DEFAULT 0,
        is_pinned BIT NOT NULL DEFAULT 0,
        last_message_at DATETIME2 NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE INDEX IX_chats_project_id ON chats(project_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'messages')
BEGIN
    CREATE TABLE messages (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        chat_id UNIQUEIDENTIFIER NOT NULL,
        sender_id NVARCHAR(255) NOT NULL,
        sender_name NVARCHAR(255) NOT NULL,
        sender_avatar NVARCHAR(MAX) NULL,
        content NVARCHAR(MAX) NOT NULL,
        type NVARCHAR(50) NOT NULL DEFAULT 'text',
        reply_to NVARCHAR(255) NULL,
        mentions NVARCHAR(MAX) NULL, -- JSON array
        read_by NVARCHAR(MAX) NULL, -- JSON array
        reactions NVARCHAR(MAX) NULL, -- JSON array
        task_action NVARCHAR(MAX) NULL, -- JSON
        approval_action NVARCHAR(MAX) NULL, -- JSON
        deadline_action NVARCHAR(MAX) NULL, -- JSON
        comment_link_action NVARCHAR(MAX) NULL, -- JSON
        is_edited BIT NOT NULL DEFAULT 0,
        is_deleted BIT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_messages_chats FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
    );
    CREATE INDEX IX_messages_chat_id ON messages(chat_id);
    CREATE INDEX IX_messages_created_at ON messages(created_at DESC);
END
GO

-- =============================================
-- 3. EPISODES & SEQUENCES (production hierarchy)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'episodes')
BEGIN
    CREATE TABLE episodes (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        name NVARCHAR(255) NOT NULL,
        episode_number INT NOT NULL,
        description NVARCHAR(MAX) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'not_started',
        air_date DATETIME2 NULL,
        duration_minutes DECIMAL(8,2) NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_episodes_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
    CREATE INDEX IX_episodes_project_id ON episodes(project_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'sequences')
BEGIN
    CREATE TABLE sequences (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        episode_id UNIQUEIDENTIFIER NOT NULL,
        name NVARCHAR(255) NOT NULL,
        sequence_number INT NOT NULL,
        description NVARCHAR(MAX) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'not_started',
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_sequences_episodes FOREIGN KEY (episode_id) REFERENCES episodes(id) ON DELETE CASCADE
    );
    CREATE INDEX IX_sequences_episode_id ON sequences(episode_id);
END
GO

-- =============================================
-- 4. VERSION CONTROL ASSETS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'version_control_assets')
BEGIN
    CREATE TABLE version_control_assets (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        deliverable_id NVARCHAR(255) NOT NULL,
        name NVARCHAR(500) NOT NULL,
        asset_type NVARCHAR(100) NOT NULL,
        current_version_id NVARCHAR(255) NULL,
        metadata NVARCHAR(MAX) NULL, -- JSON
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE INDEX IX_vc_assets_deliverable ON version_control_assets(deliverable_id);
END
GO

-- =============================================
-- 5. USER AVAILABILITY
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'user_availability')
BEGIN
    CREATE TABLE user_availability (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        user_id NVARCHAR(255) NOT NULL,
        user_name NVARCHAR(255) NOT NULL,
        start_date DATETIME2 NOT NULL,
        end_date DATETIME2 NOT NULL,
        availability_type NVARCHAR(50) NOT NULL, -- 'vacation', 'sick', 'partial', 'unavailable'
        notes NVARCHAR(MAX) NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE INDEX IX_user_availability_user ON user_availability(user_id);
    CREATE INDEX IX_user_availability_dates ON user_availability(start_date, end_date);
END
GO

-- =============================================
-- 6. CHANGE REQUESTS (schedule changes)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'change_requests')
BEGIN
    CREATE TABLE change_requests (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        task_id NVARCHAR(255) NOT NULL,
        task_name NVARCHAR(500) NOT NULL,
        requested_by NVARCHAR(255) NOT NULL,
        change_type NVARCHAR(50) NOT NULL, -- 'reschedule', 'reassign', 'scope_change'
        reason NVARCHAR(MAX) NOT NULL,
        proposed_changes NVARCHAR(MAX) NULL, -- JSON
        status NVARCHAR(50) NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
        reviewed_by NVARCHAR(255) NULL,
        reviewed_at DATETIME2 NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE INDEX IX_change_requests_status ON change_requests(status);
END
GO

-- =============================================
-- 7. CUSTOM TEAMS (org-level, distinct from project teams)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'custom_teams')
BEGIN
    CREATE TABLE custom_teams (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        name NVARCHAR(255) NOT NULL,
        color NVARCHAR(50) NOT NULL DEFAULT '#6B7280',
        department NVARCHAR(100) NULL,
        members NVARCHAR(MAX) NULL, -- JSON array of member objects
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
END
GO

-- =============================================
-- 8. VERSION DEPENDENCIES (graph edges between versions)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'version_dependencies')
BEGIN
    CREATE TABLE version_dependencies (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        version_id NVARCHAR(255) NOT NULL,
        depends_on_version_id NVARCHAR(255) NOT NULL,
        dependency_type NVARCHAR(50) NOT NULL DEFAULT 'requires', -- 'requires', 'optional', 'blocks'
        is_dismissed BIT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE INDEX IX_version_deps_version ON version_dependencies(version_id);
    CREATE INDEX IX_version_deps_depends ON version_dependencies(depends_on_version_id);
END
GO

-- =============================================
-- 9. SHARE LINKS & CLIENT REVIEW
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'share_links')
BEGIN
    CREATE TABLE share_links (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        version_id NVARCHAR(255) NOT NULL,
        deliverable_id NVARCHAR(255) NULL,
        project_id NVARCHAR(255) NULL,
        token NVARCHAR(500) NOT NULL,
        url NVARCHAR(MAX) NOT NULL,
        permissions NVARCHAR(MAX) NULL, -- JSON
        password_hash NVARCHAR(MAX) NULL,
        expires_at DATETIME2 NULL,
        max_views INT NULL,
        view_count INT NOT NULL DEFAULT 0,
        is_active BIT NOT NULL DEFAULT 1,
        created_by NVARCHAR(255) NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE UNIQUE INDEX IX_share_links_token ON share_links(token);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'share_link_access_logs')
BEGIN
    CREATE TABLE share_link_access_logs (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        share_link_id UNIQUEIDENTIFIER NOT NULL,
        accessed_by NVARCHAR(255) NULL,
        ip_address NVARCHAR(45) NULL,
        user_agent NVARCHAR(MAX) NULL,
        accessed_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_share_link_logs_links FOREIGN KEY (share_link_id) REFERENCES share_links(id) ON DELETE CASCADE
    );
    CREATE INDEX IX_share_link_logs_link ON share_link_access_logs(share_link_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'client_review_sessions')
BEGIN
    CREATE TABLE client_review_sessions (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        share_link_id UNIQUEIDENTIFIER NOT NULL,
        reviewer_name NVARCHAR(255) NOT NULL,
        reviewer_email NVARCHAR(255) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'in_progress',
        overall_decision NVARCHAR(50) NULL, -- 'approved', 'changes_requested', 'rejected'
        general_notes NVARCHAR(MAX) NULL,
        started_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        completed_at DATETIME2 NULL,
        CONSTRAINT FK_client_review_share FOREIGN KEY (share_link_id) REFERENCES share_links(id)
    );
    CREATE INDEX IX_client_review_link ON client_review_sessions(share_link_id);
END
GO

-- =============================================
-- 10. EXPORT JOBS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'export_jobs')
BEGIN
    CREATE TABLE export_jobs (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id NVARCHAR(255) NOT NULL,
        deliverable_id NVARCHAR(255) NULL,
        format NVARCHAR(50) NOT NULL, -- 'edl', 'csv', 'pdf', 'xml'
        status NVARCHAR(50) NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
        progress INT NOT NULL DEFAULT 0,
        file_url NVARCHAR(MAX) NULL,
        file_size BIGINT NULL,
        options NVARCHAR(MAX) NULL, -- JSON
        items NVARCHAR(MAX) NULL, -- JSON array
        error_message NVARCHAR(MAX) NULL,
        created_by NVARCHAR(255) NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        completed_at DATETIME2 NULL
    );
    CREATE INDEX IX_export_jobs_project ON export_jobs(project_id);
END
GO

-- =============================================
-- 11. DELIVERY PACKAGES
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'delivery_packages')
BEGIN
    CREATE TABLE delivery_packages (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        deliverable_id NVARCHAR(255) NOT NULL,
        project_id NVARCHAR(255) NULL,
        name NVARCHAR(500) NOT NULL,
        description NVARCHAR(MAX) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'draft', -- 'draft', 'preparing', 'qc_pending', 'ready', 'delivered', 'failed'
        recipient NVARCHAR(255) NULL,
        delivery_date DATETIME2 NULL,
        specs NVARCHAR(MAX) NULL, -- JSON
        created_by NVARCHAR(255) NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE INDEX IX_delivery_packages_deliverable ON delivery_packages(deliverable_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'delivery_assets')
BEGIN
    CREATE TABLE delivery_assets (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        package_id UNIQUEIDENTIFIER NOT NULL,
        version_id NVARCHAR(255) NOT NULL,
        asset_type NVARCHAR(100) NOT NULL,
        file_name NVARCHAR(500) NULL,
        file_size BIGINT NULL,
        format NVARCHAR(100) NULL,
        qc_status NVARCHAR(50) NOT NULL DEFAULT 'pending',
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_delivery_assets_packages FOREIGN KEY (package_id) REFERENCES delivery_packages(id) ON DELETE CASCADE
    );
    CREATE INDEX IX_delivery_assets_package ON delivery_assets(package_id);
END
GO

-- =============================================
-- 12. DOMAIN EVENTS (audit trail)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'domain_events')
BEGIN
    CREATE TABLE domain_events (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        event_type NVARCHAR(100) NOT NULL,
        entity_type NVARCHAR(100) NOT NULL,
        entity_id NVARCHAR(255) NOT NULL,
        actor_id NVARCHAR(255) NULL,
        actor_name NVARCHAR(255) NULL,
        project_id NVARCHAR(255) NULL,
        deliverable_id NVARCHAR(255) NULL,
        payload NVARCHAR(MAX) NULL, -- JSON
        metadata NVARCHAR(MAX) NULL, -- JSON
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE INDEX IX_domain_events_entity ON domain_events(entity_type, entity_id);
    CREATE INDEX IX_domain_events_project ON domain_events(project_id);
    CREATE INDEX IX_domain_events_created ON domain_events(created_at DESC);
    CREATE INDEX IX_domain_events_type ON domain_events(event_type);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'event_subscriptions')
BEGIN
    CREATE TABLE event_subscriptions (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        user_id NVARCHAR(255) NOT NULL,
        event_types NVARCHAR(MAX) NOT NULL, -- JSON array
        entity_filter NVARCHAR(MAX) NULL, -- JSON
        webhook_url NVARCHAR(MAX) NULL,
        is_active BIT NOT NULL DEFAULT 1,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE INDEX IX_event_subs_user ON event_subscriptions(user_id);
END
GO

-- =============================================
-- 13. WORKFLOW STATUSES (per-deliverable workflow state)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'workflow_statuses')
BEGIN
    CREATE TABLE workflow_statuses (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        deliverable_id NVARCHAR(255) NOT NULL,
        workflow_key NVARCHAR(100) NOT NULL,
        status NVARCHAR(100) NOT NULL DEFAULT 'not_started',
        updated_by NVARCHAR(255) NULL,
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT UQ_workflow_statuses UNIQUE (deliverable_id, workflow_key)
    );
    CREATE INDEX IX_workflow_statuses_deliverable ON workflow_statuses(deliverable_id);
END
GO

-- =============================================
-- 14. UNIFIED VERSIONS (Phase 0)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'unified_versions')
BEGIN
    CREATE TABLE unified_versions (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        deliverable_id NVARCHAR(255) NOT NULL,
        project_id NVARCHAR(255) NULL,
        version_number INT NOT NULL,
        name NVARCHAR(500) NOT NULL,
        description NVARCHAR(MAX) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'draft',
        file_url NVARCHAR(MAX) NULL,
        thumbnail_url NVARCHAR(MAX) NULL,
        file_size BIGINT NULL,
        media_type NVARCHAR(100) NULL,
        duration_seconds DECIMAL(12,3) NULL,
        resolution NVARCHAR(50) NULL,
        frame_rate DECIMAL(8,3) NULL,
        codec NVARCHAR(100) NULL,
        created_by NVARCHAR(255) NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE INDEX IX_unified_versions_deliverable ON unified_versions(deliverable_id);
    CREATE INDEX IX_unified_versions_project ON unified_versions(project_id);
END
GO

-- =============================================
-- STORAGE PROVIDERS (merged from legacy /backend/)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'storage_providers')
BEGIN
    CREATE TABLE storage_providers (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        provider_name NVARCHAR(50) NOT NULL,
        display_name NVARCHAR(100) NOT NULL,
        is_active BIT NOT NULL DEFAULT 1,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT UQ_storage_providers_name UNIQUE (provider_name)
    );

    INSERT INTO storage_providers (id, provider_name, display_name, is_active)
    VALUES
        (NEWID(), 'GoogleDrive', 'Google Drive', 1),
        (NEWID(), 'Dropbox', 'Dropbox', 0),
        (NEWID(), 'FrameIO', 'Frame.io', 0);
END
GO

-- =============================================
-- USER STORAGE CONNECTIONS (OAuth tokens per user)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'user_storage_connections')
BEGIN
    CREATE TABLE user_storage_connections (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        user_id UNIQUEIDENTIFIER NOT NULL,
        provider_id UNIQUEIDENTIFIER NULL,       -- FK to storage_providers (legacy, nullable for new rows)
        provider_type NVARCHAR(100) NOT NULL DEFAULT 'GoogleDrive', -- 'GoogleDrive', 'Dropbox', 'FrameIO'
        display_name NVARCHAR(255) NULL,
        access_token NVARCHAR(MAX) NULL,
        refresh_token NVARCHAR(MAX) NULL,
        token_expires_at DATETIME2 NULL,
        scope NVARCHAR(500) NULL,
        is_active BIT NOT NULL DEFAULT 1,
        is_connected BIT NOT NULL DEFAULT 0,
        is_default BIT NOT NULL DEFAULT 0,
        used_storage_bytes BIGINT NOT NULL DEFAULT 0,
        total_storage_bytes BIGINT NOT NULL DEFAULT 0,
        last_sync_at DATETIME2 NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        last_refreshed_at DATETIME2 NULL,
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_user_storage_connections_providers
            FOREIGN KEY (provider_id) REFERENCES storage_providers(id)
    );

    CREATE INDEX IX_user_storage_connections_user ON user_storage_connections(user_id);
    CREATE INDEX IX_user_storage_connections_provider ON user_storage_connections(provider_id);
    CREATE INDEX IX_user_storage_connections_provider_type ON user_storage_connections(provider_type);
END
GO

-- =============================================
-- FILE STREAMING LOGS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'file_streaming_logs')
BEGIN
    CREATE TABLE file_streaming_logs (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        file_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        bytes_streamed BIGINT NULL,
        stream_duration INT NULL,
        client_info NVARCHAR(500) NULL,
        ip_address NVARCHAR(45) NULL,
        error_message NVARCHAR(MAX) NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );

    CREATE INDEX IX_file_streaming_logs_file ON file_streaming_logs(file_id);
    CREATE INDEX IX_file_streaming_logs_user ON file_streaming_logs(user_id);
    CREATE INDEX IX_file_streaming_logs_date ON file_streaming_logs(created_at);
END
GO

-- =============================================
-- GOOGLE DRIVE FILE CACHE
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'google_drive_file_cache')
BEGIN
    CREATE TABLE google_drive_file_cache (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        file_id UNIQUEIDENTIFIER NOT NULL,
        external_file_id NVARCHAR(500) NOT NULL,
        metadata_json NVARCHAR(MAX) NOT NULL,
        cached_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        expires_at DATETIME2 NOT NULL
    );

    CREATE INDEX IX_gdrive_cache_file ON google_drive_file_cache(file_id);
    CREATE INDEX IX_gdrive_cache_external ON google_drive_file_cache(external_file_id);
END
GO

-- =============================================
-- SCHEDULE TASKS (ScheduleController)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'schedule_tasks')
BEGIN
    CREATE TABLE schedule_tasks (
        id NVARCHAR(255) PRIMARY KEY,
        project_id NVARCHAR(255) NOT NULL,
        name NVARCHAR(500) NOT NULL,
        description NVARCHAR(MAX) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'not_started',   -- CCR-001 fix: match [EnumMember] snake_case
        priority NVARCHAR(50) NOT NULL DEFAULT 'medium',       -- CCR-001 fix: match [EnumMember] lowercase
        workflow_type NVARCHAR(100) NULL,
        workflow_color NVARCHAR(50) NULL DEFAULT '#64748b',
        start_date DATETIME2 NOT NULL,
        end_date DATETIME2 NOT NULL,
        duration INT NOT NULL DEFAULT 0,
        progress INT NOT NULL DEFAULT 0,
        assigned_to NVARCHAR(MAX) NULL,      -- JSON array of user IDs
        assigned_team NVARCHAR(255) NULL,
        dependencies NVARCHAR(MAX) NULL,      -- JSON array of {TaskId, Type, Lag}
        blocked_by NVARCHAR(MAX) NULL,        -- JSON array of task IDs
        requires_approval BIT NOT NULL DEFAULT 0,
        approval_id NVARCHAR(255) NULL,
        created_by NVARCHAR(255) NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        completed_at DATETIME2 NULL,
        notes NVARCHAR(MAX) NULL
    );
    CREATE INDEX IX_schedule_tasks_project ON schedule_tasks(project_id);
    CREATE INDEX IX_schedule_tasks_status ON schedule_tasks(status);
    CREATE INDEX IX_schedule_tasks_dates ON schedule_tasks(start_date, end_date);
END
GO

-- =============================================
-- SCHEDULE MILESTONES (ScheduleController)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'schedule_milestones')
BEGIN
    CREATE TABLE schedule_milestones (
        id NVARCHAR(255) PRIMARY KEY,
        project_id NVARCHAR(255) NOT NULL,
        name NVARCHAR(500) NOT NULL,
        description NVARCHAR(MAX) NULL,
        date DATETIME2 NOT NULL,
        completed BIT NOT NULL DEFAULT 0,
        completed_at DATETIME2 NULL,
        task_ids NVARCHAR(MAX) NULL,          -- JSON array of task IDs
        workflow_type NVARCHAR(100) NULL,
        created_by NVARCHAR(255) NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
    CREATE INDEX IX_schedule_milestones_project ON schedule_milestones(project_id);
    CREATE INDEX IX_schedule_milestones_date ON schedule_milestones(date);
END
GO

-- =============================================
-- PLATFORM ADMIN (already defined in 01_CoreTables.sql — kept here as fallback with IF NOT EXISTS)
-- NOTE: If 01_CoreTables.sql runs first, these will be skipped automatically.
-- =============================================

-- (platform_settings, feature_flags, platform_revenue_stats are now in 01_CoreTables.sql)

-- =============================================
-- NOTIFICATIONS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'notifications')
BEGIN
    CREATE TABLE notifications (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        user_id UNIQUEIDENTIFIER NOT NULL,
        type NVARCHAR(100) NOT NULL,              -- 'comment', 'approval', 'review', 'system', 'mention'
        title NVARCHAR(500) NOT NULL,
        message NVARCHAR(MAX) NOT NULL,
        is_read BIT NOT NULL DEFAULT 0,
        read_at DATETIME2 NULL,
        project_id UNIQUEIDENTIFIER NULL,
        entity_type NVARCHAR(100) NULL,            -- 'comment', 'approval', 'file', 'shot'
        entity_id UNIQUEIDENTIFIER NULL,
        action_url NVARCHAR(MAX) NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_notifications_users FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IX_notifications_user ON notifications(user_id);
    CREATE INDEX IX_notifications_unread ON notifications(user_id, is_read) WHERE is_read = 0;
    CREATE INDEX IX_notifications_created ON notifications(created_at DESC);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'notification_preferences')
BEGIN
    CREATE TABLE notification_preferences (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        user_id UNIQUEIDENTIFIER NOT NULL,
        email_notifications BIT NOT NULL DEFAULT 1,
        push_notifications BIT NOT NULL DEFAULT 1,
        comment_notifications BIT NOT NULL DEFAULT 1,
        mention_notifications BIT NOT NULL DEFAULT 1,
        review_notifications BIT NOT NULL DEFAULT 1,
        qc_notifications BIT NOT NULL DEFAULT 1,
        approval_notifications BIT NOT NULL DEFAULT 1,
        system_notifications BIT NOT NULL DEFAULT 1,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_notif_prefs_users FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        CONSTRAINT UQ_notif_prefs_user UNIQUE (user_id)
    );
END
GO

-- =============================================
-- SEARCH
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'search_history')
BEGIN
    CREATE TABLE search_history (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        user_id UNIQUEIDENTIFIER NOT NULL,
        query NVARCHAR(500) NOT NULL,
        searched_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_search_history_users FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IX_search_history_user ON search_history(user_id);
    CREATE INDEX IX_search_history_date ON search_history(searched_at DESC);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'search_index')
BEGIN
    CREATE TABLE search_index (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        entity_type NVARCHAR(100) NOT NULL,
        entity_id UNIQUEIDENTIFIER NOT NULL,
        company_id UNIQUEIDENTIFIER NOT NULL,
        project_id UNIQUEIDENTIFIER NULL,
        title NVARCHAR(500) NOT NULL,
        content NVARCHAR(MAX) NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT UQ_search_index_entity UNIQUE (entity_type, entity_id)
    );
    CREATE INDEX IX_search_index_company ON search_index(company_id);
    CREATE INDEX IX_search_index_project ON search_index(project_id);
END
GO

PRINT 'PostFlow supplemental tables created successfully (including storage + schedule + notifications + search tables)';
GO

-- =============================================
-- PHASE 5: APPROVAL SOURCE TRACKING + VERSION BINDING COLUMNS
-- Adds source_type, source_metadata, version_checksum, checksum_valid, deliverable_id
-- to approval_requests table (non-breaking ALTER)
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('approval_requests') AND name = 'source_type')
BEGIN
    ALTER TABLE approval_requests ADD source_type NVARCHAR(50) NULL;       -- 'workspace' | 'chat' | 'ai' | 'manual'
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('approval_requests') AND name = 'source_metadata')
BEGIN
    ALTER TABLE approval_requests ADD source_metadata NVARCHAR(MAX) NULL;  -- JSON blob { chatId, messageId, etc. }
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('approval_requests') AND name = 'version_checksum')
BEGIN
    ALTER TABLE approval_requests ADD version_checksum NVARCHAR(128) NULL; -- SHA256 at submission time
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('approval_requests') AND name = 'checksum_valid')
BEGIN
    ALTER TABLE approval_requests ADD checksum_valid BIT NULL;             -- NULL = no binding, 1 = valid, 0 = invalidated
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('approval_requests') AND name = 'deliverable_id')
BEGIN
    ALTER TABLE approval_requests ADD deliverable_id UNIQUEIDENTIFIER NULL;
    -- Not adding FK since deliverables table may use NVARCHAR IDs in supplemental schema
END
GO

-- Index for deliverable-scoped queries
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_approval_requests_deliverable_id')
BEGIN
    CREATE INDEX IX_approval_requests_deliverable_id ON approval_requests(deliverable_id);
END
GO

-- Index for source type filtering
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_approval_requests_source_type')
BEGIN
    CREATE INDEX IX_approval_requests_source_type ON approval_requests(source_type);
END
GO

-- Index for priority filtering
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_approval_requests_priority')
BEGIN
    CREATE INDEX IX_approval_requests_priority ON approval_requests(priority);
END
GO

-- Add checksum column to unified_versions for binding validation
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('unified_versions') AND name = 'checksum')
BEGIN
    ALTER TABLE unified_versions ADD checksum NVARCHAR(128) NULL;          -- SHA256 of the version file
END
GO

-- Add lock columns to unified_versions for version locking
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('unified_versions') AND name = 'is_locked')
BEGIN
    ALTER TABLE unified_versions ADD is_locked BIT NOT NULL DEFAULT 0;
    ALTER TABLE unified_versions ADD locked_by NVARCHAR(255) NULL;
    ALTER TABLE unified_versions ADD locked_at DATETIME2 NULL;
END
GO

-- =============================================
-- PHASE 5: WORKFLOW LOCKS TABLE
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'workflow_locks')
BEGIN
    CREATE TABLE workflow_locks (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        deliverable_id UNIQUEIDENTIFIER NOT NULL,
        workflow_type NVARCHAR(100) NOT NULL,          -- 'editing', 'color_grading', etc.
        locked_by UNIQUEIDENTIFIER NOT NULL,
        locked_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        reason NVARCHAR(50) NOT NULL DEFAULT 'manual', -- 'picture-lock' | 'manual' | 'approval'
        is_active BIT NOT NULL DEFAULT 1,
        unlocked_at DATETIME2 NULL,
        unlocked_by UNIQUEIDENTIFIER NULL,
        CONSTRAINT FK_workflow_locks_users FOREIGN KEY (locked_by) REFERENCES users(id)
    );

    CREATE INDEX IX_workflow_locks_deliverable ON workflow_locks(deliverable_id);
    CREATE INDEX IX_workflow_locks_active ON workflow_locks(deliverable_id, workflow_type) WHERE is_active = 1;
END
GO

PRINT 'Phase 5 approval extensions applied successfully (source tracking, version binding, workflow locks)';
GO

-- =============================================
-- PHASE 5b: SCHEDULE TASKS — Source Tracking, Deliverable Isolation, Entity Attachment
-- =============================================

-- Add deliverable_id for deliverable-scoped task isolation
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'deliverable_id')
BEGIN
    ALTER TABLE schedule_tasks ADD deliverable_id NVARCHAR(255) NULL;
    CREATE INDEX IX_schedule_tasks_deliverable ON schedule_tasks(deliverable_id);
    PRINT 'Added deliverable_id to schedule_tasks';
END
GO

-- Add source tracking columns (mirrors approval source awareness)
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'source_type')
BEGIN
    ALTER TABLE schedule_tasks ADD source_type NVARCHAR(50) NULL DEFAULT 'manual';
    -- 'manual' | 'chat' | 'approval' | 'review' | 'ai' | 'qc' | 'workflow'
    PRINT 'Added source_type to schedule_tasks';
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'source_metadata')
BEGIN
    ALTER TABLE schedule_tasks ADD source_metadata NVARCHAR(MAX) NULL;
    -- JSON: { chatId, messageId, approvalId, command, createdBy, etc. }
    PRINT 'Added source_metadata to schedule_tasks';
END
GO

-- Add polymorphic entity attachment columns
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'entity_type')
BEGIN
    ALTER TABLE schedule_tasks ADD entity_type NVARCHAR(50) NULL;
    -- 'deliverable' | 'shot' | 'sequence' | 'asset' | 'version'
    PRINT 'Added entity_type to schedule_tasks';
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'entity_id')
BEGIN
    ALTER TABLE schedule_tasks ADD entity_id NVARCHAR(255) NULL;
    PRINT 'Added entity_id to schedule_tasks';
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('schedule_tasks') AND name = 'department')
BEGIN
    ALTER TABLE schedule_tasks ADD department NVARCHAR(100) NULL;
    PRINT 'Added department to schedule_tasks';
END
GO

-- Composite index for source-based filtering
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_schedule_tasks_source')
BEGIN
    CREATE INDEX IX_schedule_tasks_source ON schedule_tasks(source_type);
    PRINT 'Created IX_schedule_tasks_source index';
END
GO

-- Composite index for entity-based queries
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_schedule_tasks_entity')
BEGIN
    CREATE INDEX IX_schedule_tasks_entity ON schedule_tasks(entity_type, entity_id);
    PRINT 'Created IX_schedule_tasks_entity index';
END
GO

PRINT 'Phase 5b schedule task extensions applied successfully (source tracking, deliverable isolation, entity attachment)';
GO