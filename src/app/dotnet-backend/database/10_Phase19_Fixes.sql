-- =============================================
-- Phase 19 Fixes
-- DI-002: Add unique constraint on file_versions(file_id, version_number)
-- to prevent duplicate version numbers per file.
-- =============================================

IF NOT EXISTS (
    SELECT 1 FROM sys.indexes 
    WHERE name = 'UQ_file_versions_file_version' 
    AND object_id = OBJECT_ID('file_versions')
)
BEGIN
    CREATE UNIQUE INDEX UQ_file_versions_file_version 
    ON file_versions(file_id, version_number);
    PRINT 'DI-002: Added unique constraint on file_versions(file_id, version_number)';
END
GO
