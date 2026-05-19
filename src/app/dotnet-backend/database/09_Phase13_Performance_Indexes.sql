-- =============================================
-- Phase 13: Performance & Scalability - Compound Indexes
-- PERF-009 fix: Add compound indexes for common query patterns
-- 
-- Run after all previous migrations. All statements are idempotent.
-- =============================================

-- notifications: filter by user + unread status (unread count, notification list)
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_notifications_user_read' AND object_id = OBJECT_ID('notifications'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_notifications_user_read 
    ON notifications(user_id, is_read) 
    INCLUDE (type, title, created_at);
END
GO

-- messages: chat message listing with soft-delete filter
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_messages_chat_deleted_created' AND object_id = OBJECT_ID('messages'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_messages_chat_deleted_created 
    ON messages(chat_id, is_deleted, created_at);
END
GO

-- invoices: billing queries filter by company + status
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_invoices_company_status' AND object_id = OBJECT_ID('invoices'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_invoices_company_status 
    ON invoices(company_id, status) 
    INCLUDE (created_at, total_amount);
END
GO

-- approval_requests: project + status filtering (most common approval queries)
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_approval_requests_project_status' AND object_id = OBJECT_ID('approval_requests'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_approval_requests_project_status 
    ON approval_requests(project_id, status) 
    INCLUDE (created_at);
END
GO

-- review_sessions: project-scoped review listing
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_review_sessions_project_created' AND object_id = OBJECT_ID('review_sessions'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_review_sessions_project_created 
    ON review_sessions(project_id, created_at DESC);
END
GO

-- file_comments: file + parent comment filter (top-level comments for a file)
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_file_comments_file_parent' AND object_id = OBJECT_ID('file_comments'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_file_comments_file_parent 
    ON file_comments(file_id, parent_comment_id) 
    INCLUDE (created_at, user_id);
END
GO

-- project_members: access check queries (project + user + accepted)
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_project_members_access_check' AND object_id = OBJECT_ID('project_members'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_project_members_access_check 
    ON project_members(project_id, user_id, invitation_accepted);
END
GO

-- activities: entity-scoped activity listing
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_activities_entity' AND object_id = OBJECT_ID('activities'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_activities_entity 
    ON activities(entity_type, entity_id, created_at DESC);
END
GO

-- schedule_tasks: status + priority filtering
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_schedule_tasks_project_status' AND object_id = OBJECT_ID('schedule_tasks'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_schedule_tasks_project_status 
    ON schedule_tasks(project_id, status) 
    INCLUDE (start_date, end_date, priority);
END
GO

PRINT 'Phase 13 performance indexes applied successfully.';
GO
