using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Newtonsoft.Json;
using PostFlow.API.DTOs;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    /// <summary>
    /// Admin Controller with SQL Server implementation
    /// Provides comprehensive super admin functionality
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/v1/admin")]
    public partial class AdminController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<AdminController> _logger;

        public AdminController(IConfiguration configuration, ILogger<AdminController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("DefaultConnection string is not configured");
            _logger = logger;
        }

        // ============================================
        // PLATFORM STATISTICS
        // ============================================

        /// <summary>
        /// Get comprehensive platform statistics
        /// GET /api/v1/admin/stats
        /// </summary>
        [HttpGet("stats")]
        public async Task<ActionResult<PlatformStatsDto>> GetPlatformStats()
        {
            try
            {
                var userId = GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check if user is super admin
                if (!await IsSuperAdmin(conn, userId))
                {
                    return Forbid();
                }

                var stats = new PlatformStatsDto();

                // Get total companies
                var companiesQuery = "SELECT COUNT(*) FROM companies";
                await using (var cmd = new SqlCommand(companiesQuery, conn))
                {
                    stats.TotalCompanies = (int)await cmd.ExecuteScalarAsync();
                }

                // Get total users
                var usersQuery = "SELECT COUNT(*) FROM users";
                await using (var cmd = new SqlCommand(usersQuery, conn))
                {
                    stats.TotalUsers = (int)await cmd.ExecuteScalarAsync();
                }

                // Get total and active projects
                var projectsQuery = @"
                    SELECT 
                        COUNT(*) as total,
                        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active
                    FROM projects";
                await using (var cmd = new SqlCommand(projectsQuery, conn))
                await using (var reader = await cmd.ExecuteReaderAsync())
                {
                    if (await reader.ReadAsync())
                    {
                        stats.TotalProjects = reader.GetInt32(0);
                        stats.ActiveProjects = reader.IsDBNull(1) ? 0 : reader.GetInt32(1);
                    }
                }

                // Get subscription stats and revenue
                var subQuery = @"
                    SELECT 
                        COUNT(*) as active_subs,
                        SUM(CASE 
                            WHEN cs.billing_period = 'monthly' THEN pt.price_monthly
                            WHEN cs.billing_period = 'yearly' THEN pt.price_yearly / 12
                            ELSE 0 
                        END) as mrr
                    FROM company_subscriptions cs
                    LEFT JOIN pricing_tiers pt ON cs.tier = pt.tier
                    WHERE cs.is_active = 1 AND cs.is_trial = 0";
                    
                await using (var cmd = new SqlCommand(subQuery, conn))
                await using (var reader = await cmd.ExecuteReaderAsync())
                {
                    if (await reader.ReadAsync())
                    {
                        stats.ActiveSubscriptions = reader.GetInt32(0);
                        stats.Mrr = reader.IsDBNull(1) ? 0 : reader.GetDecimal(1);
                        stats.Arr = stats.Mrr * 12;
                    }
                }

                // Get 30-day revenue from invoices
                var revenueQuery = @"
                    SELECT COALESCE(SUM(total_amount), 0)
                    FROM invoices
                    WHERE status = 'paid' 
                    AND paid_date >= DATEADD(day, -30, GETUTCDATE())";
                    
                await using (var cmd = new SqlCommand(revenueQuery, conn))
                {
                    var result = await cmd.ExecuteScalarAsync();
                    stats.Revenue30d = result != null ? Convert.ToDecimal(result) : 0;
                }

                return Ok(stats);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching platform stats");
                return StatusCode(500, new { error = "Failed to fetch platform statistics" });
            }
        }

        // ============================================
        // COMPANY MANAGEMENT
        // ============================================

        /// <summary>
        /// Get all companies with detailed information
        /// GET /api/v1/admin/companies?page=1&pageSize=50
        /// </summary>
        [HttpGet("companies")]
        public async Task<ActionResult<List<CompanyAdminDto>>> GetAllCompanies(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50)
        {
            try
            {
                var userId = GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await IsSuperAdmin(conn, userId))
                {
                    return Forbid();
                }

                var query = @"
                    SELECT 
                        c.id,
                        c.name,
                        c.created_by,
                        c.created_at,
                        u.email as owner_email,
                        u.full_name as owner_name,
                        (SELECT COUNT(*) FROM projects WHERE company_id = c.id) as total_projects,
                        (SELECT COUNT(*) FROM team_members WHERE team_id IN (SELECT id FROM teams WHERE company_id = c.id)) as total_users,
                        c.domain,
                        c.is_active,
                        c.suspension_reason
                    FROM companies c
                    LEFT JOIN users u ON c.created_by = u.id
                    ORDER BY c.created_at DESC";

                var companies = new List<CompanyAdminDto>();

                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    companies.Add(new CompanyAdminDto
                    {
                        Id = reader.GetGuid(0),
                        Name = reader.GetString(1),
                        CreatedBy = reader.GetGuid(2),
                        CreatedAt = reader.GetDateTime(3),
                        OwnerEmail = reader.IsDBNull(4) ? null : reader.GetString(4),
                        OwnerName = reader.IsDBNull(5) ? null : reader.GetString(5),
                        TotalProjects = reader.IsDBNull(6) ? 0 : reader.GetInt32(6),
                        TotalUsers = reader.IsDBNull(7) ? 0 : reader.GetInt32(7),
                        // DB-001 fix: read new columns
                        Domain = reader.IsDBNull(8) ? null : reader.GetString(8),
                        IsActive = reader.GetBoolean(9),
                        SuspensionReason = reader.IsDBNull(10) ? null : reader.GetString(10),
                    });
                }

                return Ok(companies);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching companies");
                return StatusCode(500, new { error = "Failed to fetch companies" });
            }
        }

        /// <summary>
        /// Get detailed company information
        /// GET /api/v1/admin/companies/{companyId}
        /// </summary>
        [HttpGet("companies/{companyId}")]
        public async Task<ActionResult<CompanyAdminDto>> GetCompanyDetails(Guid companyId)
        {
            try
            {
                var userId = GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await IsSuperAdmin(conn, userId))
                {
                    return Forbid();
                }

                var query = @"
                    SELECT 
                        c.id,
                        c.name,
                        c.created_by,
                        c.created_at,
                        u.email as owner_email,
                        u.full_name as owner_name,
                        (SELECT COUNT(*) FROM projects WHERE company_id = c.id) as total_projects,
                        (SELECT COUNT(*) FROM projects WHERE company_id = c.id AND status = 'active') as active_projects,
                        (SELECT COUNT(*) FROM team_members WHERE team_id IN (SELECT id FROM teams WHERE company_id = c.id)) as total_users,
                        cs.tier,
                        cs.is_active as sub_active,
                        cs.subscription_ends_at,
                        c.domain,
                        c.is_active,
                        c.suspension_reason
                    FROM companies c
                    LEFT JOIN users u ON c.created_by = u.id
                    LEFT JOIN company_subscriptions cs ON c.id = cs.company_id
                    WHERE c.id = @companyId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("@companyId", companyId);
                
                await using var reader = await cmd.ExecuteReaderAsync();

                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Company not found" });
                }

                var company = new CompanyAdminDto
                {
                    Id = reader.GetGuid(0),
                    Name = reader.GetString(1),
                    CreatedBy = reader.GetGuid(2),
                    CreatedAt = reader.GetDateTime(3),
                    OwnerEmail = reader.IsDBNull(4) ? null : reader.GetString(4),
                    OwnerName = reader.IsDBNull(5) ? null : reader.GetString(5),
                    TotalProjects = reader.IsDBNull(6) ? 0 : reader.GetInt32(6),
                    ActiveProjects = reader.IsDBNull(7) ? 0 : reader.GetInt32(7),
                    TotalUsers = reader.IsDBNull(8) ? 0 : reader.GetInt32(8),
                    SubscriptionTier = reader.IsDBNull(9) ? null : reader.GetString(9),
                    SubscriptionActive = reader.IsDBNull(10) ? null : reader.GetBoolean(10),
                    SubscriptionEndsAt = reader.IsDBNull(11) ? null : reader.GetDateTime(11),
                    // DB-001 fix: read new columns
                    Domain = reader.IsDBNull(12) ? null : reader.GetString(12),
                    IsActive = reader.GetBoolean(13),
                    SuspensionReason = reader.IsDBNull(14) ? null : reader.GetString(14),
                };

                return Ok(company);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching company details");
                return StatusCode(500, new { error = "Failed to fetch company details" });
            }
        }

        // ============================================
        // USER MANAGEMENT
        // ============================================

        /// <summary>
        /// Get all platform users
        /// GET /api/v1/admin/users?page=1&pageSize=50
        /// </summary>
        [HttpGet("users")]
        public async Task<ActionResult<List<UserAdminDto>>> GetAllUsers(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50)
        {
            try
            {
                var userId = GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await IsSuperAdmin(conn, userId))
                {
                    return Forbid();
                }

                var offset = (page - 1) * pageSize;

                var query = @"
                    SELECT 
                        u.id,
                        u.email,
                        u.full_name,
                        u.global_role,
                        u.is_active,
                        u.created_at,
                        u.last_login_at,
                        u.company_id,
                        c.name as company_name,
                        (SELECT COUNT(*) FROM projects WHERE created_by = u.id) as projects_created,
                        (SELECT COUNT(*) FROM file_comments WHERE user_id = u.id) as comments_made
                    FROM users u
                    LEFT JOIN companies c ON u.company_id = c.id
                    ORDER BY u.created_at DESC
                    OFFSET @offset ROWS
                    FETCH NEXT @pageSize ROWS ONLY";

                var users = new List<UserAdminDto>();

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("@offset", offset);
                cmd.Parameters.AddWithValue("@pageSize", pageSize);
                
                await using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    users.Add(new UserAdminDto
                    {
                        Id = reader.GetGuid(0),
                        Email = reader.GetString(1),
                        FullName = reader.GetString(2),
                        GlobalRole = reader.GetString(3),
                        IsActive = reader.GetBoolean(4),
                        EmailConfirmed = true, // DB has no email_confirmed column; default true for existing users
                        CreatedAt = reader.GetDateTime(5),
                        LastLoginAt = reader.IsDBNull(6) ? null : reader.GetDateTime(6),
                        CompanyId = reader.IsDBNull(7) ? null : reader.GetGuid(7),
                        CompanyName = reader.IsDBNull(8) ? null : reader.GetString(8),
                        LoginCount = 0, // Would require audit log counting; not tracked in DB
                        ProjectsCreated = reader.IsDBNull(9) ? 0 : reader.GetInt32(9),
                        FilesUploaded = 0, // Would require project_files counting; expensive subquery
                        CommentsMade = reader.IsDBNull(10) ? 0 : reader.GetInt32(10),
                        TotalStorageUsedGb = 0 // Would require storage aggregation; not tracked per-user
                    });
                }

                return Ok(users);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching users");
                return StatusCode(500, new { error = "Failed to fetch users" });
            }
        }

        // ============================================
        // PLATFORM SETTINGS
        // ============================================

        /// <summary>
        /// Get all platform settings
        /// GET /api/v1/admin/settings
        /// </summary>
        [HttpGet("settings")]
        public async Task<ActionResult<List<PlatformSettingsDto>>> GetSettings([FromQuery] string? category = null)
        {
            try
            {
                var userId = GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await IsSuperAdmin(conn, userId))
                {
                    return Forbid();
                }

                var query = @"
                    SELECT id, setting_key, setting_value, category, description, is_public, created_at, updated_at
                    FROM platform_settings" +
                    (category != null ? " WHERE category = @category" : "") +
                    " ORDER BY category, setting_key";

                var settings = new List<PlatformSettingsDto>();

                await using var cmd = new SqlCommand(query, conn);
                if (category != null)
                {
                    cmd.Parameters.AddWithValue("@category", category);
                }
                
                await using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    settings.Add(new PlatformSettingsDto
                    {
                        Id = reader.GetGuid(0),
                        SettingKey = reader.GetString(1),
                        SettingValue = reader.IsDBNull(2) ? null : reader.GetString(2),
                        Category = reader.GetString(3),
                        Description = reader.IsDBNull(4) ? null : reader.GetString(4),
                        IsPublic = reader.GetBoolean(5),
                        CreatedAt = reader.GetDateTime(6),
                        UpdatedAt = reader.GetDateTime(7)
                    });
                }

                return Ok(settings);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching settings");
                return StatusCode(500, new { error = "Failed to fetch settings" });
            }
        }

        /// <summary>
        /// Update a platform setting
        /// PATCH /api/v1/admin/settings/{key}
        /// </summary>
        [HttpPatch("settings/{key}")]
        public async Task<ActionResult<PlatformSettingsDto>> UpdateSetting(
            string key,
            [FromBody] UpdatePlatformSettingDto dto)
        {
            try
            {
                var userId = GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await IsSuperAdmin(conn, userId))
                {
                    return Forbid();
                }

                var query = @"
                    UPDATE platform_settings
                    SET setting_value = @value, updated_at = GETUTCDATE()
                    WHERE setting_key = @key;
                    
                    SELECT id, setting_key, setting_value, category, description, is_public, created_at, updated_at
                    FROM platform_settings
                    WHERE setting_key = @key";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("@key", key);
                cmd.Parameters.AddWithValue("@value", (object?)dto.SettingValue ?? DBNull.Value);
                
                await using var reader = await cmd.ExecuteReaderAsync();

                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Setting not found" });
                }

                var setting = new PlatformSettingsDto
                {
                    Id = reader.GetGuid(0),
                    SettingKey = reader.GetString(1),
                    SettingValue = reader.IsDBNull(2) ? null : reader.GetString(2),
                    Category = reader.GetString(3),
                    Description = reader.IsDBNull(4) ? null : reader.GetString(4),
                    IsPublic = reader.GetBoolean(5),
                    CreatedAt = reader.GetDateTime(6),
                    UpdatedAt = reader.GetDateTime(7)
                };

                return Ok(setting);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating setting");
                return StatusCode(500, new { error = "Failed to update setting" });
            }
        }

        // ============================================
        // FEATURE FLAGS
        // ============================================

        /// <summary>
        /// Get all feature flags
        /// GET /api/v1/admin/feature-flags
        /// </summary>
        [HttpGet("feature-flags")]
        public async Task<ActionResult<List<FeatureFlagDto>>> GetFeatureFlags()
        {
            try
            {
                var userId = GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await IsSuperAdmin(conn, userId))
                {
                    return Forbid();
                }

                var query = @"
                    SELECT id, flag_key, flag_name, description, is_enabled, rollout_percentage, 
                           target_tiers, target_companies, created_at, updated_at
                    FROM feature_flags
                    ORDER BY flag_name";

                var flags = new List<FeatureFlagDto>();

                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    List<string>? targetTiers = null;
                    if (!reader.IsDBNull(6))
                    {
                        try
                        {
                            targetTiers = JsonConvert.DeserializeObject<List<string>>(reader.GetString(6));
                        }
                        catch { }
                    }

                    List<Guid>? targetCompanies = null;
                    if (!reader.IsDBNull(7))
                    {
                        try
                        {
                            targetCompanies = JsonConvert.DeserializeObject<List<Guid>>(reader.GetString(7));
                        }
                        catch { }
                    }

                    flags.Add(new FeatureFlagDto
                    {
                        Id = reader.GetGuid(0),
                        FlagKey = reader.GetString(1),
                        FlagName = reader.GetString(2),
                        Description = reader.IsDBNull(3) ? null : reader.GetString(3),
                        IsEnabled = reader.GetBoolean(4),
                        RolloutPercentage = reader.GetInt32(5),
                        TargetTiers = targetTiers,
                        TargetCompanies = targetCompanies,
                        CreatedAt = reader.GetDateTime(8),
                        UpdatedAt = reader.GetDateTime(9)
                    });
                }

                return Ok(flags);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching feature flags");
                return StatusCode(500, new { error = "Failed to fetch feature flags" });
            }
        }

        /// <summary>
        /// Toggle feature flag
        /// PATCH /api/v1/admin/feature-flags/{key}/toggle
        /// </summary>
        [HttpPatch("feature-flags/{key}/toggle")]
        public async Task<ActionResult> ToggleFeatureFlag(string key, [FromBody] ToggleFeatureFlagDto dto)
        {
            try
            {
                var userId = GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await IsSuperAdmin(conn, userId))
                {
                    return Forbid();
                }

                var query = @"
                    UPDATE feature_flags
                    SET is_enabled = @enabled, updated_at = GETUTCDATE()
                    WHERE flag_key = @key";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("@key", key);
                cmd.Parameters.AddWithValue("@enabled", dto.Enabled);
                
                var rowsAffected = await cmd.ExecuteNonQueryAsync();

                if (rowsAffected == 0)
                {
                    return NotFound(new { error = "Feature flag not found" });
                }

                return Ok(new { message = "Feature flag updated", enabled = dto.Enabled });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error toggling feature flag");
                return StatusCode(500, new { error = "Failed to toggle feature flag" });
            }
        }

        // ============================================
        // HELPER METHODS
        // ============================================

        private Guid GetUserId()
        {
            var userIdClaim = User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value;
            if (string.IsNullOrEmpty(userIdClaim))
            {
                throw new UnauthorizedAccessException("User ID not found in token");
            }
            return Guid.Parse(userIdClaim);
        }

        private async Task<bool> IsSuperAdmin(SqlConnection conn, Guid userId)
        {
            var query = @"
                SELECT COUNT(*) FROM users 
                WHERE id = @userId 
                AND global_role = 'super_admin'";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("@userId", userId);

            var result = await cmd.ExecuteScalarAsync();
            var count = result != null ? (int)result : 0;
            return count > 0;
        }
    }
}