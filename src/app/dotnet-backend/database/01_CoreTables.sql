-- =============================================
-- PostFlow Core Database Schema
-- SQL Server 2019+
-- All tables referenced by dotnet-backend controllers
-- Convention: snake_case naming throughout
-- =============================================

USE PostFlowDB;
GO

-- =============================================
-- 1. USERS & COMPANIES
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'companies')
BEGIN
    CREATE TABLE companies (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        name NVARCHAR(255) NOT NULL,
        slug NVARCHAR(100) NULL,
        logo_url NVARCHAR(MAX) NULL,
        salt NVARCHAR(MAX) NULL,
        created_by UNIQUEIDENTIFIER NULL,
        is_active BIT NOT NULL DEFAULT 1,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'users')
BEGIN
    CREATE TABLE users (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        company_id UNIQUEIDENTIFIER NULL,
        email NVARCHAR(255) NOT NULL,
        password_hash NVARCHAR(MAX) NOT NULL,
        full_name NVARCHAR(255) NOT NULL,
        avatar_url NVARCHAR(MAX) NULL,
        global_role NVARCHAR(50) NOT NULL DEFAULT 'member', -- 'super_admin', 'admin', 'member'
        salt NVARCHAR(MAX) NULL,
        encrypted_dek NVARCHAR(MAX) NULL,
        is_active BIT NOT NULL DEFAULT 1,
        last_login_at DATETIME2 NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT UQ_users_email UNIQUE (email),
        CONSTRAINT FK_users_companies FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE INDEX IX_users_company_id ON users(company_id);
    CREATE INDEX IX_users_email ON users(email);
    CREATE INDEX IX_users_global_role ON users(global_role);
END
GO

-- =============================================
-- 2. AUTH & TOKENS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'refresh_tokens')
BEGIN
    CREATE TABLE refresh_tokens (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        user_id UNIQUEIDENTIFIER NOT NULL,
        token NVARCHAR(500) NOT NULL,
        expires_at DATETIME2 NOT NULL,
        is_revoked BIT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_refresh_tokens_users FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IX_refresh_tokens_token ON refresh_tokens(token);
    CREATE INDEX IX_refresh_tokens_user_id ON refresh_tokens(user_id);
END
GO

-- =============================================
-- 3. PROJECTS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'projects')
BEGIN
    CREATE TABLE projects (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        company_id UNIQUEIDENTIFIER NOT NULL,
        title NVARCHAR(500) NOT NULL,
        description NVARCHAR(MAX) NULL,
        poster_url NVARCHAR(MAX) NULL,
        project_type NVARCHAR(50) NOT NULL DEFAULT 'movie', -- 'movie', 'episode', 'music_video', 'album', 'song'
        status NVARCHAR(50) NOT NULL DEFAULT 'planning',
        metadata NVARCHAR(MAX) NULL, -- JSON

        -- Zero-knowledge encrypted fields
        encrypted_dek NVARCHAR(MAX) NULL,
        client_name_ciphertext NVARCHAR(MAX) NULL,
        client_name_iv NVARCHAR(MAX) NULL,
        budget_ciphertext NVARCHAR(MAX) NULL,
        budget_iv NVARCHAR(MAX) NULL,
        notes_ciphertext NVARCHAR(MAX) NULL,
        notes_iv NVARCHAR(MAX) NULL,
        salt NVARCHAR(MAX) NULL,

        created_by UNIQUEIDENTIFIER NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_projects_companies FOREIGN KEY (company_id) REFERENCES companies(id),
        CONSTRAINT FK_projects_created_by FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE INDEX IX_projects_company_id ON projects(company_id);
    CREATE INDEX IX_projects_status ON projects(status);
    CREATE INDEX IX_projects_created_by ON projects(created_by);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'project_members')
BEGIN
    CREATE TABLE project_members (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        role NVARCHAR(50) NOT NULL DEFAULT 'member',
        permissions NVARCHAR(MAX) NULL, -- JSON: { "can_view": true, "can_edit": true, ... }
        invitation_token NVARCHAR(500) NULL,
        invitation_accepted BIT NOT NULL DEFAULT 0,
        invited_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        accepted_at DATETIME2 NULL,
        CONSTRAINT FK_project_members_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_project_members_users FOREIGN KEY (user_id) REFERENCES users(id),
        CONSTRAINT UQ_project_members_unique UNIQUE (project_id, user_id)
    );

    CREATE INDEX IX_project_members_project_id ON project_members(project_id);
    CREATE INDEX IX_project_members_user_id ON project_members(user_id);
    CREATE INDEX IX_project_members_invitation_token ON project_members(invitation_token);
END
GO

-- =============================================
-- 4. FILES & VERSIONS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'project_files')
BEGIN
    CREATE TABLE project_files (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        file_name NVARCHAR(500) NOT NULL,
        file_type NVARCHAR(100) NOT NULL,
        mime_type NVARCHAR(100) NOT NULL,
        file_size BIGINT NULL,
        thumbnail_url NVARCHAR(MAX) NULL,
        streaming_url NVARCHAR(MAX) NULL,
        storage_provider NVARCHAR(50) NOT NULL DEFAULT 'GoogleDrive',
        external_file_id NVARCHAR(500) NOT NULL,
        external_path NVARCHAR(MAX) NULL,
        storage_path NVARCHAR(MAX) NULL,
        asset_category NVARCHAR(100) NULL,

        -- Media metadata
        duration_seconds DECIMAL(12,3) NULL,
        resolution NVARCHAR(50) NULL,
        frame_rate DECIMAL(8,3) NULL,
        codec NVARCHAR(100) NULL,
        bitrate NVARCHAR(100) NULL,
        audio_channels INT NULL,

        uploaded_by UNIQUEIDENTIFIER NOT NULL,
        uploaded_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        is_active BIT NOT NULL DEFAULT 1,
        CONSTRAINT FK_project_files_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_project_files_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES users(id)
    );

    CREATE INDEX IX_project_files_project_id ON project_files(project_id);
    CREATE INDEX IX_project_files_external_file_id ON project_files(external_file_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'file_versions')
BEGIN
    CREATE TABLE file_versions (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        file_id UNIQUEIDENTIFIER NOT NULL,
        version_number INT NOT NULL,
        external_file_id NVARCHAR(500) NOT NULL,
        external_path NVARCHAR(MAX) NULL,
        file_size BIGINT NULL,
        change_description NVARCHAR(MAX) NULL,
        created_by UNIQUEIDENTIFIER NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_file_versions_files FOREIGN KEY (file_id) REFERENCES project_files(id) ON DELETE CASCADE,
        CONSTRAINT FK_file_versions_created_by FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE INDEX IX_file_versions_file_id ON file_versions(file_id);
END
GO

-- =============================================
-- 5. COMMENTS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'file_comments')
BEGIN
    CREATE TABLE file_comments (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        file_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        parent_comment_id UNIQUEIDENTIFIER NULL,
        timecode NVARCHAR(50) NULL,
        frame_number INT NULL,
        comment_text NVARCHAR(MAX) NULL,
        annotation_data NVARCHAR(MAX) NULL, -- JSON
        stem_id NVARCHAR(100) NULL,
        is_resolved BIT NOT NULL DEFAULT 0,
        resolved_by UNIQUEIDENTIFIER NULL,
        resolved_at DATETIME2 NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_file_comments_files FOREIGN KEY (file_id) REFERENCES project_files(id) ON DELETE CASCADE,
        CONSTRAINT FK_file_comments_users FOREIGN KEY (user_id) REFERENCES users(id),
        CONSTRAINT FK_file_comments_parent FOREIGN KEY (parent_comment_id) REFERENCES file_comments(id),
        CONSTRAINT FK_file_comments_resolved_by FOREIGN KEY (resolved_by) REFERENCES users(id)
    );

    CREATE INDEX IX_file_comments_file_id ON file_comments(file_id);
    CREATE INDEX IX_file_comments_user_id ON file_comments(user_id);
    CREATE INDEX IX_file_comments_parent_comment_id ON file_comments(parent_comment_id);
END
GO

-- General comments table (used by ClientPortalController for client review comments)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'comments')
BEGIN
    CREATE TABLE comments (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        file_id UNIQUEIDENTIFIER NULL,
        user_id UNIQUEIDENTIFIER NULL,
        author_name NVARCHAR(255) NULL, -- For client/guest comments
        timecode NVARCHAR(50) NULL,
        comment_text NVARCHAR(MAX) NOT NULL,
        is_client_comment BIT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_comments_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_comments_files FOREIGN KEY (file_id) REFERENCES project_files(id)
    );

    CREATE INDEX IX_comments_project_id ON comments(project_id);
END
GO

-- =============================================
-- 6. SHOTS & VFX PIPELINE
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'shots')
BEGIN
    CREATE TABLE shots (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        shot_code NVARCHAR(100) NOT NULL,
        shot_name NVARCHAR(255) NOT NULL,
        sequence_name NVARCHAR(255) NULL,
        scene_number NVARCHAR(50) NULL,
        description NVARCHAR(MAX) NULL,
        frame_in INT NULL,
        frame_out INT NULL,
        duration_frames INT NULL,
        frame_rate DECIMAL(8,3) NOT NULL DEFAULT 24.0,
        priority NVARCHAR(50) NOT NULL DEFAULT 'normal',
        complexity NVARCHAR(50) NOT NULL DEFAULT 'medium',
        status NVARCHAR(50) NOT NULL DEFAULT 'not_started',
        due_date DATETIME2 NULL,
        sequence_order INT NOT NULL DEFAULT 0,
        notes NVARCHAR(MAX) NULL,
        created_by UNIQUEIDENTIFIER NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_shots_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_shots_created_by FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE INDEX IX_shots_project_id ON shots(project_id);
    CREATE INDEX IX_shots_status ON shots(status);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'shot_departments')
BEGIN
    CREATE TABLE shot_departments (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        shot_id UNIQUEIDENTIFIER NOT NULL,
        department NVARCHAR(100) NOT NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'not_started',
        assigned_to UNIQUEIDENTIFIER NULL,
        current_version_id UNIQUEIDENTIFIER NULL,
        approved_version_id UNIQUEIDENTIFIER NULL,
        dependencies NVARCHAR(MAX) NULL, -- JSON array of department names
        started_at DATETIME2 NULL,
        completed_at DATETIME2 NULL,
        CONSTRAINT FK_shot_departments_shots FOREIGN KEY (shot_id) REFERENCES shots(id) ON DELETE CASCADE,
        CONSTRAINT FK_shot_departments_assigned_to FOREIGN KEY (assigned_to) REFERENCES users(id)
    );

    CREATE INDEX IX_shot_departments_shot_id ON shot_departments(shot_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'shot_tags')
BEGIN
    CREATE TABLE shot_tags (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        shot_id UNIQUEIDENTIFIER NOT NULL,
        tag NVARCHAR(100) NOT NULL,
        color NVARCHAR(50) NOT NULL DEFAULT '#6B7280',
        CONSTRAINT FK_shot_tags_shots FOREIGN KEY (shot_id) REFERENCES shots(id) ON DELETE CASCADE
    );

    CREATE INDEX IX_shot_tags_shot_id ON shot_tags(shot_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'shot_dependencies')
BEGIN
    CREATE TABLE shot_dependencies (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        source_shot_id UNIQUEIDENTIFIER NOT NULL,
        target_shot_id UNIQUEIDENTIFIER NOT NULL,
        dependency_type NVARCHAR(50) NOT NULL DEFAULT 'finish_to_start',
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_shot_deps_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_shot_deps_source FOREIGN KEY (source_shot_id) REFERENCES shots(id),
        CONSTRAINT FK_shot_deps_target FOREIGN KEY (target_shot_id) REFERENCES shots(id)
    );

    CREATE INDEX IX_shot_dependencies_project_id ON shot_dependencies(project_id);
END
GO

-- =============================================
-- 7. APPROVALS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'approval_requests')
BEGIN
    CREATE TABLE approval_requests (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        title NVARCHAR(500) NOT NULL,
        description NVARCHAR(MAX) NULL,
        request_type NVARCHAR(100) NOT NULL,
        shot_id UNIQUEIDENTIFIER NULL,
        file_id UNIQUEIDENTIFIER NULL,
        version_id UNIQUEIDENTIFIER NULL,
        qc_session_id UNIQUEIDENTIFIER NULL,
        requires_qc_pass BIT NOT NULL DEFAULT 0,
        qc_status NVARCHAR(50) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'pending',
        priority NVARCHAR(50) NOT NULL DEFAULT 'normal',
        total_stages INT NOT NULL DEFAULT 1,
        current_stage INT NOT NULL DEFAULT 1,
        requested_by UNIQUEIDENTIFIER NOT NULL,
        rejected_at DATETIME2 NULL,
        approved_at DATETIME2 NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_approval_requests_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_approval_requests_requested_by FOREIGN KEY (requested_by) REFERENCES users(id)
    );

    CREATE INDEX IX_approval_requests_project_id ON approval_requests(project_id);
    CREATE INDEX IX_approval_requests_status ON approval_requests(status);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'approval_stages')
BEGIN
    CREATE TABLE approval_stages (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        approval_request_id UNIQUEIDENTIFIER NOT NULL,
        stage_name NVARCHAR(255) NOT NULL,
        stage_number INT NOT NULL,
        approval_type NVARCHAR(50) NOT NULL DEFAULT 'all', -- 'all', 'any', 'majority'
        status NVARCHAR(50) NOT NULL DEFAULT 'pending',
        completed_at DATETIME2 NULL,
        CONSTRAINT FK_approval_stages_requests FOREIGN KEY (approval_request_id) REFERENCES approval_requests(id) ON DELETE CASCADE
    );

    CREATE INDEX IX_approval_stages_request_id ON approval_stages(approval_request_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'approval_stage_approvers')
BEGIN
    CREATE TABLE approval_stage_approvers (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        approval_stage_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        role NVARCHAR(50) NOT NULL DEFAULT 'approver',
        status NVARCHAR(50) NOT NULL DEFAULT 'pending',
        decision NVARCHAR(50) NULL,
        decision_date DATETIME2 NULL,
        notes NVARCHAR(MAX) NULL,
        can_delegate BIT NOT NULL DEFAULT 0,
        delegated_to UNIQUEIDENTIFIER NULL,
        CONSTRAINT FK_approval_approvers_stages FOREIGN KEY (approval_stage_id) REFERENCES approval_stages(id) ON DELETE CASCADE,
        CONSTRAINT FK_approval_approvers_users FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IX_approval_approvers_stage_id ON approval_stage_approvers(approval_stage_id);
    CREATE INDEX IX_approval_approvers_user_id ON approval_stage_approvers(user_id);
END
GO

-- =============================================
-- 8. REVIEWS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'review_sessions')
BEGIN
    CREATE TABLE review_sessions (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        title NVARCHAR(500) NOT NULL,
        description NVARCHAR(MAX) NULL,
        workflow_type NVARCHAR(100) NOT NULL,
        approval_type NVARCHAR(50) NOT NULL DEFAULT 'all',
        status NVARCHAR(50) NOT NULL DEFAULT 'pending',
        due_date DATETIME2 NULL,
        total_stages INT NOT NULL DEFAULT 1,
        current_stage INT NOT NULL DEFAULT 1,
        created_by UNIQUEIDENTIFIER NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_review_sessions_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_review_sessions_created_by FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE INDEX IX_review_sessions_project_id ON review_sessions(project_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'review_items')
BEGIN
    CREATE TABLE review_items (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        session_id UNIQUEIDENTIFIER NOT NULL,
        file_id UNIQUEIDENTIFIER NULL,
        version_id UNIQUEIDENTIFIER NULL,
        sequence_order INT NOT NULL DEFAULT 0,
        CONSTRAINT FK_review_items_sessions FOREIGN KEY (session_id) REFERENCES review_sessions(id) ON DELETE CASCADE,
        CONSTRAINT FK_review_items_files FOREIGN KEY (file_id) REFERENCES project_files(id)
    );

    CREATE INDEX IX_review_items_session_id ON review_items(session_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'review_approvers')
BEGIN
    CREATE TABLE review_approvers (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        session_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        role NVARCHAR(50) NOT NULL DEFAULT 'reviewer',
        stage_number INT NOT NULL DEFAULT 1,
        status NVARCHAR(50) NOT NULL DEFAULT 'pending',
        decision_date DATETIME2 NULL,
        notes NVARCHAR(MAX) NULL,
        notified_at DATETIME2 NULL,
        CONSTRAINT FK_review_approvers_sessions FOREIGN KEY (session_id) REFERENCES review_sessions(id) ON DELETE CASCADE,
        CONSTRAINT FK_review_approvers_users FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IX_review_approvers_session_id ON review_approvers(session_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'review_feedback')
BEGIN
    CREATE TABLE review_feedback (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        review_item_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        feedback_type NVARCHAR(100) NOT NULL,
        severity NVARCHAR(50) NOT NULL,
        timecode NVARCHAR(50) NULL,
        description NVARCHAR(MAX) NOT NULL,
        suggested_action NVARCHAR(MAX) NULL,
        is_resolved BIT NOT NULL DEFAULT 0,
        resolved_by UNIQUEIDENTIFIER NULL,
        resolved_at DATETIME2 NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_review_feedback_items FOREIGN KEY (review_item_id) REFERENCES review_items(id) ON DELETE CASCADE,
        CONSTRAINT FK_review_feedback_users FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IX_review_feedback_item_id ON review_feedback(review_item_id);
END
GO

-- =============================================
-- 9. QC
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'qc_templates')
BEGIN
    CREATE TABLE qc_templates (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        name NVARCHAR(255) NOT NULL,
        category NVARCHAR(100) NOT NULL DEFAULT 'general',
        checklist_items NVARCHAR(MAX) NULL, -- JSON
        auto_checks NVARCHAR(MAX) NULL, -- JSON
        is_default BIT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_qc_templates_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE INDEX IX_qc_templates_project_id ON qc_templates(project_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'qc_sessions')
BEGIN
    CREATE TABLE qc_sessions (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        template_id UNIQUEIDENTIFIER NULL,
        file_id UNIQUEIDENTIFIER NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'pending',
        assigned_to UNIQUEIDENTIFIER NULL,
        created_by UNIQUEIDENTIFIER NOT NULL,
        started_at DATETIME2 NULL,
        completed_at DATETIME2 NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_qc_sessions_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_qc_sessions_templates FOREIGN KEY (template_id) REFERENCES qc_templates(id),
        CONSTRAINT FK_qc_sessions_created_by FOREIGN KEY (created_by) REFERENCES users(id),
        CONSTRAINT FK_qc_sessions_assigned_to FOREIGN KEY (assigned_to) REFERENCES users(id)
    );

    CREATE INDEX IX_qc_sessions_project_id ON qc_sessions(project_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'qc_checklist_items')
BEGIN
    CREATE TABLE qc_checklist_items (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        session_id UNIQUEIDENTIFIER NOT NULL,
        name NVARCHAR(255) NOT NULL,
        category NVARCHAR(100) NOT NULL,
        check_type NVARCHAR(50) NOT NULL DEFAULT 'manual',
        expected_value NVARCHAR(500) NULL,
        actual_value NVARCHAR(500) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'pending',
        checked_by UNIQUEIDENTIFIER NULL,
        checked_at DATETIME2 NULL,
        notes NVARCHAR(MAX) NULL,
        CONSTRAINT FK_qc_checklist_sessions FOREIGN KEY (session_id) REFERENCES qc_sessions(id) ON DELETE CASCADE
    );

    CREATE INDEX IX_qc_checklist_session_id ON qc_checklist_items(session_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'qc_issues')
BEGIN
    CREATE TABLE qc_issues (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        session_id UNIQUEIDENTIFIER NOT NULL,
        title NVARCHAR(500) NOT NULL,
        description NVARCHAR(MAX) NULL,
        severity NVARCHAR(50) NOT NULL DEFAULT 'minor',
        category NVARCHAR(100) NULL,
        timecode NVARCHAR(50) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'open',
        reported_by UNIQUEIDENTIFIER NOT NULL,
        assigned_to UNIQUEIDENTIFIER NULL,
        resolved_at DATETIME2 NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_qc_issues_sessions FOREIGN KEY (session_id) REFERENCES qc_sessions(id) ON DELETE CASCADE,
        CONSTRAINT FK_qc_issues_reported_by FOREIGN KEY (reported_by) REFERENCES users(id)
    );

    CREATE INDEX IX_qc_issues_session_id ON qc_issues(session_id);
END
GO

-- =============================================
-- 10. TEAMS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'teams')
BEGIN
    CREATE TABLE teams (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NULL, -- NULL for org-level teams
        company_id UNIQUEIDENTIFIER NULL,
        name NVARCHAR(255) NOT NULL,
        department NVARCHAR(100) NULL,
        description NVARCHAR(MAX) NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_teams_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_teams_companies FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE INDEX IX_teams_project_id ON teams(project_id);
    CREATE INDEX IX_teams_company_id ON teams(company_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'team_members')
BEGIN
    CREATE TABLE team_members (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        team_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        role NVARCHAR(50) NOT NULL DEFAULT 'member',
        added_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_team_members_teams FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE,
        CONSTRAINT FK_team_members_users FOREIGN KEY (user_id) REFERENCES users(id),
        CONSTRAINT UQ_team_members_unique UNIQUE (team_id, user_id)
    );

    CREATE INDEX IX_team_members_team_id ON team_members(team_id);
    CREATE INDEX IX_team_members_user_id ON team_members(user_id);
END
GO

-- =============================================
-- 11. COLLABORATION & PRESENCE
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'collaboration_sessions')
BEGIN
    CREATE TABLE collaboration_sessions (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        file_id UNIQUEIDENTIFIER NULL,
        session_type NVARCHAR(50) NOT NULL DEFAULT 'review',
        host_user_id UNIQUEIDENTIFIER NOT NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'active',
        started_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        ended_at DATETIME2 NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_collab_sessions_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_collab_sessions_host FOREIGN KEY (host_user_id) REFERENCES users(id)
    );

    CREATE INDEX IX_collab_sessions_project_id ON collaboration_sessions(project_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'collaboration_participants')
BEGIN
    CREATE TABLE collaboration_participants (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        session_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        role NVARCHAR(50) NOT NULL DEFAULT 'viewer',
        is_present BIT NOT NULL DEFAULT 1,
        joined_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_collab_participants_sessions FOREIGN KEY (session_id) REFERENCES collaboration_sessions(id) ON DELETE CASCADE,
        CONSTRAINT FK_collab_participants_users FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IX_collab_participants_session_id ON collaboration_participants(session_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'collaboration_annotations')
BEGIN
    CREATE TABLE collaboration_annotations (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        session_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        annotation_type NVARCHAR(50) NOT NULL,
        annotation_data NVARCHAR(MAX) NOT NULL, -- JSON
        timecode NVARCHAR(50) NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_collab_annotations_sessions FOREIGN KEY (session_id) REFERENCES collaboration_sessions(id) ON DELETE CASCADE,
        CONSTRAINT FK_collab_annotations_users FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IX_collab_annotations_session_id ON collaboration_annotations(session_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'user_presence')
BEGIN
    CREATE TABLE user_presence (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        user_id UNIQUEIDENTIFIER NOT NULL,
        project_id UNIQUEIDENTIFIER NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'online',
        current_file_id UNIQUEIDENTIFIER NULL,
        current_timecode NVARCHAR(50) NULL,
        cursor_position NVARCHAR(MAX) NULL, -- JSON
        last_heartbeat DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_user_presence_users FOREIGN KEY (user_id) REFERENCES users(id),
        CONSTRAINT UQ_user_presence_user UNIQUE (user_id)
    );

    CREATE INDEX IX_user_presence_project_id ON user_presence(project_id);
END
GO

-- =============================================
-- 12. BILLING & SUBSCRIPTIONS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'pricing_tiers')
BEGIN
    CREATE TABLE pricing_tiers (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        tier NVARCHAR(50) NOT NULL, -- 'trial', 'per_project', 'professional', 'enterprise'
        name NVARCHAR(100) NOT NULL,
        price DECIMAL(10,2) NOT NULL DEFAULT 0,             -- base price (monthly default)
        price_monthly DECIMAL(10,2) NOT NULL DEFAULT 0,     -- explicit monthly price (BillingController reads this)
        price_yearly DECIMAL(10,2) NOT NULL DEFAULT 0,      -- explicit yearly price
        billing_period NVARCHAR(20) NULL,
        max_projects INT NULL,
        max_users INT NULL,
        storage_gb INT NULL,
        max_storage_gb INT NULL,                            -- BillingController reads this alias
        trial_days INT NOT NULL DEFAULT 14,
        features NVARCHAR(MAX) NULL, -- JSON
        is_active BIT NOT NULL DEFAULT 1,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT UQ_pricing_tiers_tier UNIQUE (tier)
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'company_subscriptions')
BEGIN
    CREATE TABLE company_subscriptions (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        company_id UNIQUEIDENTIFIER NOT NULL,
        tier NVARCHAR(50) NOT NULL,
        billing_period NVARCHAR(20) NOT NULL DEFAULT 'monthly',
        is_active BIT NOT NULL DEFAULT 1,
        is_trial BIT NOT NULL DEFAULT 1,
        trial_ends_at DATETIME2 NULL,
        subscription_starts_at DATETIME2 NULL,
        subscription_ends_at DATETIME2 NULL,
        auto_renew BIT NOT NULL DEFAULT 1,
        payment_method NVARCHAR(100) NULL,
        projects_used INT NOT NULL DEFAULT 0,
        users_used INT NOT NULL DEFAULT 0,
        storage_used_bytes BIGINT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_company_subs_companies FOREIGN KEY (company_id) REFERENCES companies(id),
        CONSTRAINT FK_company_subs_tiers FOREIGN KEY (tier) REFERENCES pricing_tiers(tier)
    );

    CREATE INDEX IX_company_subs_company_id ON company_subscriptions(company_id);
END
GO

-- Alias view for controllers that reference 'subscriptions' instead of 'company_subscriptions'
IF NOT EXISTS (SELECT * FROM sys.views WHERE name = 'subscriptions')
BEGIN
    EXEC('CREATE VIEW subscriptions AS SELECT *, tier AS tier_id FROM company_subscriptions');
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'invoices')
BEGIN
    CREATE TABLE invoices (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        company_id UNIQUEIDENTIFIER NOT NULL,
        invoice_number NVARCHAR(50) NOT NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'pending', -- 'pending', 'paid', 'overdue', 'cancelled'
        total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
        tax_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
        currency NVARCHAR(10) NOT NULL DEFAULT 'USD',
        line_items NVARCHAR(MAX) NULL,  -- JSON array of line items (used by BillingController inline deserialization)
        billing_period_start DATETIME2 NULL,
        billing_period_end DATETIME2 NULL,
        due_date DATETIME2 NULL,
        paid_at DATETIME2 NULL,
        payment_method NVARCHAR(50) NULL,
        payment_reference NVARCHAR(255) NULL,
        payment_notes NVARCHAR(MAX) NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_invoices_companies FOREIGN KEY (company_id) REFERENCES companies(id)
    );

    CREATE INDEX IX_invoices_company_id ON invoices(company_id);
    CREATE INDEX IX_invoices_status ON invoices(status);
END
GO

-- Computed column alias: BillingController reads 'amount' but schema column is 'total_amount'
-- Add a view that exposes both names for backward compatibility
IF NOT EXISTS (SELECT * FROM sys.views WHERE name = 'v_invoices')
BEGIN
    EXEC('CREATE VIEW v_invoices AS SELECT *, total_amount AS amount FROM invoices');
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'payment_history')
BEGIN
    CREATE TABLE payment_history (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        invoice_id UNIQUEIDENTIFIER NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        payment_method NVARCHAR(100) NULL,
        payment_reference NVARCHAR(255) NULL,
        stripe_payment_id NVARCHAR(255) NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'completed',
        notes NVARCHAR(MAX) NULL,
        payment_date DATETIME2 NOT NULL DEFAULT GETUTCDATE(),   -- StripePaymentService reads this
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_payment_history_invoices FOREIGN KEY (invoice_id) REFERENCES invoices(id)
    );

    CREATE INDEX IX_payment_history_invoice_id ON payment_history(invoice_id);
END
GO

-- =============================================
-- 13. WORKFLOWS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'workflow_templates')
BEGIN
    CREATE TABLE workflow_templates (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NULL,
        name NVARCHAR(255) NOT NULL,
        category NVARCHAR(100) NULL,
        description NVARCHAR(MAX) NULL,
        is_default BIT NOT NULL DEFAULT 0,
        stages NVARCHAR(MAX) NULL, -- JSON
        automation_rules NVARCHAR(MAX) NULL, -- JSON
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_workflow_templates_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE INDEX IX_workflow_templates_project_id ON workflow_templates(project_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'workflow_instances')
BEGIN
    CREATE TABLE workflow_instances (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        template_id UNIQUEIDENTIFIER NOT NULL,
        shot_id UNIQUEIDENTIFIER NULL,
        status NVARCHAR(50) NOT NULL DEFAULT 'active',
        current_stage_index INT NOT NULL DEFAULT 0,
        started_at DATETIME2 NULL,
        completed_at DATETIME2 NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_workflow_instances_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_workflow_instances_templates FOREIGN KEY (template_id) REFERENCES workflow_templates(id)
    );

    CREATE INDEX IX_workflow_instances_project_id ON workflow_instances(project_id);
END
GO

-- =============================================
-- 14. SUBTITLES
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'subtitle_tracks')
BEGIN
    CREATE TABLE subtitle_tracks (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        file_id UNIQUEIDENTIFIER NOT NULL,
        language NVARCHAR(10) NOT NULL DEFAULT 'en',
        label NVARCHAR(255) NULL,
        is_default BIT NOT NULL DEFAULT 0,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_subtitle_tracks_files FOREIGN KEY (file_id) REFERENCES project_files(id) ON DELETE CASCADE
    );

    CREATE INDEX IX_subtitle_tracks_file_id ON subtitle_tracks(file_id);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'subtitle_cues')
BEGIN
    CREATE TABLE subtitle_cues (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        track_id UNIQUEIDENTIFIER NOT NULL,
        sequence_order INT NOT NULL,
        start_time DECIMAL(12,3) NOT NULL, -- seconds
        end_time DECIMAL(12,3) NOT NULL,
        text NVARCHAR(MAX) NOT NULL,
        style NVARCHAR(MAX) NULL, -- JSON
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_subtitle_cues_tracks FOREIGN KEY (track_id) REFERENCES subtitle_tracks(id) ON DELETE CASCADE
    );

    CREATE INDEX IX_subtitle_cues_track_id ON subtitle_cues(track_id);
END
GO

-- =============================================
-- 15. CLIENT PORTAL
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'client_portal_access')
BEGIN
    CREATE TABLE client_portal_access (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        token NVARCHAR(500) NOT NULL,
        client_name NVARCHAR(255) NOT NULL,
        client_email NVARCHAR(255) NULL,
        permissions NVARCHAR(MAX) NULL, -- JSON
        expires_at DATETIME2 NULL,
        is_active BIT NOT NULL DEFAULT 1,
        created_by UNIQUEIDENTIFIER NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_client_portal_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_client_portal_created_by FOREIGN KEY (created_by) REFERENCES users(id)
    );

    CREATE UNIQUE INDEX IX_client_portal_token ON client_portal_access(token);
END
GO

-- =============================================
-- 16. ACTIVITY LOG
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'activities')
BEGIN
    CREATE TABLE activities (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        entity_type NVARCHAR(100) NOT NULL,
        entity_id UNIQUEIDENTIFIER NOT NULL,
        action NVARCHAR(100) NOT NULL,
        description NVARCHAR(MAX) NULL,
        metadata NVARCHAR(MAX) NULL, -- JSON
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_activities_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_activities_users FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IX_activities_project_id ON activities(project_id);
    CREATE INDEX IX_activities_user_id ON activities(user_id);
    CREATE INDEX IX_activities_created_at ON activities(created_at DESC);
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'user_activity_summary')
BEGIN
    CREATE TABLE user_activity_summary (
        user_id UNIQUEIDENTIFIER PRIMARY KEY,
        total_actions INT NOT NULL DEFAULT 0,
        last_active_at DATETIME2 NULL,
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_user_activity_summary_users FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
END
GO

-- =============================================
-- 17. PLATFORM ADMIN
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'platform_settings')
BEGIN
    CREATE TABLE platform_settings (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        setting_key NVARCHAR(255) NOT NULL,
        setting_value NVARCHAR(MAX) NOT NULL,
        category NVARCHAR(100) NULL,
        description NVARCHAR(MAX) NULL,
        updated_by UNIQUEIDENTIFIER NULL,
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT UQ_platform_settings_key UNIQUE (setting_key)
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'feature_flags')
BEGIN
    CREATE TABLE feature_flags (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        flag_key NVARCHAR(255) NOT NULL,
        is_enabled BIT NOT NULL DEFAULT 0,
        description NVARCHAR(MAX) NULL,
        updated_by UNIQUEIDENTIFIER NULL,
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT UQ_feature_flags_key UNIQUE (flag_key)
    );
END
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'platform_revenue_stats')
BEGIN
    CREATE TABLE platform_revenue_stats (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        period_date DATE NOT NULL,
        total_revenue DECIMAL(12,2) NOT NULL DEFAULT 0,
        new_subscriptions INT NOT NULL DEFAULT 0,
        churned_subscriptions INT NOT NULL DEFAULT 0,
        active_companies INT NOT NULL DEFAULT 0,
        active_users INT NOT NULL DEFAULT 0,
        mrr DECIMAL(12,2) NOT NULL DEFAULT 0, -- Monthly Recurring Revenue
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE()
    );

    CREATE INDEX IX_platform_revenue_period ON platform_revenue_stats(period_date DESC);
END
GO

-- =============================================
-- 18. INTEGRATIONS
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'integrations')
BEGIN
    CREATE TABLE integrations (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        user_id UNIQUEIDENTIFIER NOT NULL,
        provider NVARCHAR(100) NOT NULL,
        name NVARCHAR(255) NOT NULL,
        config NVARCHAR(MAX) NULL, -- JSON (encrypted in production)
        is_active BIT NOT NULL DEFAULT 1,
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_integrations_users FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IX_integrations_user_id ON integrations(user_id);
END
GO

-- =============================================
-- 19. TIME TRACKING
-- =============================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'time_entries')
BEGIN
    CREATE TABLE time_entries (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        project_id UNIQUEIDENTIFIER NOT NULL,
        user_id UNIQUEIDENTIFIER NOT NULL,
        shot_id UNIQUEIDENTIFIER NULL,
        task_name NVARCHAR(500) NULL,
        department NVARCHAR(100) NULL,
        entry_date DATE NOT NULL DEFAULT CAST(GETUTCDATE() AS DATE),
        hours_worked DECIMAL(5,2) NOT NULL DEFAULT 0,
        description NVARCHAR(MAX) NULL,
        -- Legacy columns kept for migration compatibility
        start_time DATETIME2 NULL,
        end_time DATETIME2 NULL,
        duration_minutes AS CAST(hours_worked * 60 AS INT), -- computed from hours_worked
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_time_entries_projects FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        CONSTRAINT FK_time_entries_users FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE INDEX IX_time_entries_project_id ON time_entries(project_id);
    CREATE INDEX IX_time_entries_user_id ON time_entries(user_id);
    CREATE INDEX IX_time_entries_entry_date ON time_entries(entry_date);
END
GO

-- =============================================
-- 20. STORED PROCEDURES — Invoice Payment
-- =============================================

-- mark_invoice_paid: called by StripePaymentService.ProcessPayment
-- Updates invoice status to 'paid' and records payment in payment_history
IF OBJECT_ID('dbo.mark_invoice_paid', 'P') IS NOT NULL
    DROP PROCEDURE dbo.mark_invoice_paid;
GO

CREATE PROCEDURE dbo.mark_invoice_paid
    @invoiceId UNIQUEIDENTIFIER,
    @paymentMethod NVARCHAR(100),
    @paymentReference NVARCHAR(255) = NULL,
    @paymentNotes NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @success BIT = 0;

    -- Only mark as paid if currently pending or overdue
    UPDATE invoices
    SET status = 'paid',
        paid_at = GETUTCDATE(),
        payment_method = @paymentMethod,
        payment_reference = @paymentReference,
        payment_notes = @paymentNotes,
        updated_at = GETUTCDATE()
    WHERE id = @invoiceId
      AND status IN ('pending', 'overdue');

    IF @@ROWCOUNT > 0
    BEGIN
        -- Record in payment history
        INSERT INTO payment_history (invoice_id, amount, payment_method, payment_reference, notes, payment_date, created_at)
        SELECT @invoiceId, total_amount, @paymentMethod, @paymentReference, @paymentNotes, GETUTCDATE(), GETUTCDATE()
        FROM invoices WHERE id = @invoiceId;

        SET @success = 1;
    END

    SELECT @success AS result;
END
GO

-- NOTE: update_platform_revenue_stats SP has been removed from this file.
-- The authoritative version lives in 02_AuthStoredProcedures.sql (DELETE+INSERT, idempotent).
-- The MERGE-based version previously here calculated total_revenue differently
-- (daily-only vs all-time) and was superseded.

PRINT 'PostFlow core database tables created successfully';
GO