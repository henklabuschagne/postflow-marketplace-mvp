-- =============================================
-- PostFlow Auth & Core Stored Procedures
-- SQL Server 2019+
-- All SPs referenced by AuthController and BillingAutomationService
-- Convention: sp_ prefix (matching controller references)
-- =============================================

USE PostFlowDB;
GO

-- =============================================
-- sp_GetUserByEmail
-- Used by: AuthController.Login
-- =============================================
CREATE OR ALTER PROCEDURE sp_GetUserByEmail
    @Email NVARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        id,
        company_id,
        email,
        password_hash,
        full_name,
        avatar_url,
        global_role,
        salt,
        encrypted_dek,
        is_active,
        last_login_at,
        created_at,
        updated_at
    FROM users
    WHERE email = @Email AND is_active = 1;
END
GO

-- =============================================
-- sp_GetCompanyById
-- Used by: AuthController.Login (get company name for response)
-- =============================================
CREATE OR ALTER PROCEDURE sp_GetCompanyById
    @CompanyId UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        id,
        name,
        slug,
        logo_url,
        salt,
        is_active,
        created_at,
        updated_at
    FROM companies
    WHERE id = @CompanyId;
END
GO

-- =============================================
-- sp_CheckEmailExists
-- Used by: AuthController.Register, AuthController.SetupSuperAdmin
-- =============================================
CREATE OR ALTER PROCEDURE sp_CheckEmailExists
    @Email NVARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT COUNT(*) AS EmailCount
    FROM users
    WHERE email = @Email;
END
GO

-- =============================================
-- sp_CreateCompany
-- Used by: AuthController.Register
-- =============================================
CREATE OR ALTER PROCEDURE sp_CreateCompany
    @Id UNIQUEIDENTIFIER,
    @Name NVARCHAR(255),
    @Salt NVARCHAR(MAX) = NULL,
    @CreatedBy UNIQUEIDENTIFIER = NULL
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO companies (id, name, salt, created_by, created_at, updated_at)
    VALUES (@Id, @Name, @Salt, @CreatedBy, GETUTCDATE(), GETUTCDATE());
END
GO

-- =============================================
-- sp_CreateUser
-- Used by: AuthController.Register
-- =============================================
CREATE OR ALTER PROCEDURE sp_CreateUser
    @Id UNIQUEIDENTIFIER,
    @CompanyId UNIQUEIDENTIFIER,
    @Email NVARCHAR(255),
    @PasswordHash NVARCHAR(MAX),
    @FullName NVARCHAR(255),
    @GlobalRole NVARCHAR(50) = 'member',
    @Salt NVARCHAR(MAX) = NULL,
    @EncryptedDek NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO users (id, company_id, email, password_hash, full_name, global_role, salt, encrypted_dek, is_active, created_at, updated_at)
    VALUES (@Id, @CompanyId, @Email, @PasswordHash, @FullName, @GlobalRole, @Salt, @EncryptedDek, 1, GETUTCDATE(), GETUTCDATE());
END
GO

-- =============================================
-- sp_CreateSubscription
-- Used by: AuthController.Register
-- =============================================
CREATE OR ALTER PROCEDURE sp_CreateSubscription
    @Id UNIQUEIDENTIFIER,
    @CompanyId UNIQUEIDENTIFIER,
    @Tier NVARCHAR(50),
    @BillingPeriod NVARCHAR(20) = 'monthly',
    @IsTrial BIT = 1,
    @TrialEndsAt DATETIME2 = NULL
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO company_subscriptions (id, company_id, tier, billing_period, is_active, is_trial, trial_ends_at, created_at, updated_at)
    VALUES (@Id, @CompanyId, @Tier, @BillingPeriod, 1, @IsTrial, @TrialEndsAt, GETUTCDATE(), GETUTCDATE());
END
GO

-- =============================================
-- sp_ValidateRefreshToken
-- Used by: AuthController.RefreshToken
-- =============================================
CREATE OR ALTER PROCEDURE sp_ValidateRefreshToken
    @Token NVARCHAR(500)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        rt.id,
        rt.user_id,
        rt.token,
        rt.expires_at,
        rt.is_revoked,
        u.email,
        u.full_name,
        u.global_role,
        u.company_id,
        u.is_active
    FROM refresh_tokens rt
    INNER JOIN users u ON u.id = rt.user_id
    WHERE rt.token = @Token
      AND rt.is_revoked = 0
      AND rt.expires_at > GETUTCDATE()
      AND u.is_active = 1;
END
GO

-- =============================================
-- sp_SaveRefreshToken
-- Used by: AuthController (after login/register/refresh)
-- =============================================
CREATE OR ALTER PROCEDURE sp_SaveRefreshToken
    @Id UNIQUEIDENTIFIER,
    @UserId UNIQUEIDENTIFIER,
    @Token NVARCHAR(500),
    @ExpiresAt DATETIME2
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO refresh_tokens (id, user_id, token, expires_at, created_at)
    VALUES (@Id, @UserId, @Token, @ExpiresAt, GETUTCDATE());
END
GO

-- =============================================
-- sp_RevokeRefreshToken
-- Used by: AuthController.Logout
-- ADV-009 fix: Added optional @UserId parameter to scope revocation
-- =============================================
CREATE OR ALTER PROCEDURE sp_RevokeRefreshToken
    @Token NVARCHAR(500),
    @UserId UNIQUEIDENTIFIER = NULL
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE refresh_tokens
    SET is_revoked = 1
    WHERE token = @Token
    AND (@UserId IS NULL OR user_id = @UserId);
END
GO

-- =============================================
-- sp_UpdateLastLogin
-- Used by: AuthController (after successful login)
-- =============================================
CREATE OR ALTER PROCEDURE sp_UpdateLastLogin
    @UserId UNIQUEIDENTIFIER
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE users
    SET last_login_at = GETUTCDATE(),
        updated_at = GETUTCDATE()
    WHERE id = @UserId;
END
GO

-- =============================================
-- update_platform_revenue_stats
-- Used by: BillingAutomationService.UpdatePlatformRevenueStats
-- =============================================
CREATE OR ALTER PROCEDURE update_platform_revenue_stats
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Today DATE = CAST(GETUTCDATE() AS DATE);

    -- Delete existing entry for today (idempotent)
    DELETE FROM platform_revenue_stats WHERE period_date = @Today;

    -- Insert fresh stats
    INSERT INTO platform_revenue_stats (
        id, period_date, total_revenue, new_subscriptions, churned_subscriptions,
        active_companies, active_users, mrr, created_at
    )
    SELECT
        NEWID(),
        @Today,
        ISNULL((SELECT SUM(total_amount) FROM invoices WHERE status = 'paid'), 0),
        ISNULL((SELECT COUNT(*) FROM company_subscriptions WHERE CAST(created_at AS DATE) = @Today), 0),
        ISNULL((SELECT COUNT(*) FROM company_subscriptions WHERE is_active = 0 AND CAST(updated_at AS DATE) = @Today), 0),
        ISNULL((SELECT COUNT(*) FROM companies WHERE is_active = 1), 0),
        ISNULL((SELECT COUNT(*) FROM users WHERE is_active = 1), 0),
        ISNULL((
            SELECT SUM(pt.price)
            FROM company_subscriptions cs
            INNER JOIN pricing_tiers pt ON pt.tier = cs.tier
            WHERE cs.is_active = 1 AND cs.is_trial = 0
        ), 0),
        GETUTCDATE();
END
GO

PRINT 'PostFlow auth and core stored procedures created successfully';
GO