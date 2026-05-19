-- ============================================================================
-- Add preferences column to users table
-- Stores per-user UI/notification preferences as JSON
-- ============================================================================

IF NOT EXISTS (
    SELECT 1 FROM sys.columns 
    WHERE object_id = OBJECT_ID('users') AND name = 'preferences'
)
BEGIN
    ALTER TABLE users ADD preferences NVARCHAR(MAX) NULL;
END
GO
