using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using PostFlow.API.Helpers;
using System;
using System.Threading.Tasks;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/usage")]
    public class UsageController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<UsageController> _logger;

        public UsageController(IConfiguration configuration, ILogger<UsageController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/v1/usage/check
        [HttpGet("check")]
        public async Task<ActionResult> CheckUsageLimits()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var companyId = await GetUserCompanyId(conn, userId);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                var query = "SELECT check_usage_limits(@companyId)";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                var result = await cmd.ExecuteScalarAsync();
                
                if (result == null || result == DBNull.Value)
                {
                    return NotFound(new { error = "Usage data not found" });
                }

                return Ok(JsonConvert.DeserializeObject(result.ToString()));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking usage limits");
                return StatusCode(500, new { error = "Failed to check usage limits" });
            }
        }

        // GET: api/v1/usage/can-create-project
        [HttpGet("can-create-project")]
        public async Task<ActionResult> CanCreateProject()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var companyId = await GetUserCompanyId(conn, userId);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                var query = @"
                    SELECT 
                        cs.projects_used,
                        pt.max_projects
                    FROM company_subscriptions cs
                    JOIN pricing_tiers pt ON pt.tier = cs.tier
                    WHERE cs.company_id = @companyId
                    AND cs.is_active = 1";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                await using var reader = await cmd.ExecuteReaderAsync();
                
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "No active subscription found" });
                }

                var projectsUsed = reader.GetInt32(0);
                var maxProjects = reader.IsDBNull(1) ? (int?)null : reader.GetInt32(1);

                var canCreate = maxProjects == null || projectsUsed < maxProjects;

                return Ok(new
                {
                    can_create = canCreate,
                    projects_used = projectsUsed,
                    max_projects = maxProjects,
                    message = canCreate 
                        ? "You can create a project" 
                        : "Project limit reached. Please upgrade your plan to create more projects."
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking project creation limit");
                return StatusCode(500, new { error = "Failed to check project limit" });
            }
        }

        // GET: api/v1/usage/can-add-user
        [HttpGet("can-add-user")]
        public async Task<ActionResult> CanAddUser()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var companyId = await GetUserCompanyId(conn, userId);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                var query = @"
                    SELECT 
                        cs.users_used,
                        pt.max_users
                    FROM company_subscriptions cs
                    JOIN pricing_tiers pt ON pt.tier = cs.tier
                    WHERE cs.company_id = @companyId
                    AND cs.is_active = 1";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                await using var reader = await cmd.ExecuteReaderAsync();
                
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "No active subscription found" });
                }

                var usersUsed = reader.GetInt32(0);
                var maxUsers = reader.IsDBNull(1) ? (int?)null : reader.GetInt32(1);

                var canAdd = maxUsers == null || usersUsed < maxUsers;

                return Ok(new
                {
                    can_add = canAdd,
                    users_used = usersUsed,
                    max_users = maxUsers,
                    message = canAdd 
                        ? "You can add a user" 
                        : "User limit reached. Please upgrade your plan to add more users."
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking user addition limit");
                return StatusCode(500, new { error = "Failed to check user limit" });
            }
        }

        // POST: api/v1/usage/refresh
        [HttpPost("refresh")]
        public async Task<ActionResult> RefreshUsageStats()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var companyId = await GetUserCompanyId(conn, userId);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                // Recalculate usage
                var query = @"
                    UPDATE company_subscriptions cs
                    SET 
                        projects_used = (SELECT COUNT(*) FROM projects WHERE company_id = cs.company_id),
                        users_used = (SELECT COUNT(*) FROM users WHERE company_id = cs.company_id AND is_active = 1),
                        updated_at = GETUTCDATE()
                    WHERE cs.company_id = @companyId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Usage stats refreshed successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error refreshing usage stats");
                return StatusCode(500, new { error = "Failed to refresh usage stats" });
            }
        }

        // Helper method
        private async Task<Guid> GetUserCompanyId(SqlConnection conn, Guid userId)
        {
            var query = "SELECT company_id FROM users WHERE id = @userId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("userId", userId);

            var result = await cmd.ExecuteScalarAsync();
            var companyId = result != DBNull.Value && result != null ? (Guid)result : Guid.Empty;

            // DEP-017: Cross-validate against JWT tenant claim
            if (companyId != Guid.Empty && !TenantGuard.ValidateTenantMatch(HttpContext, companyId))
            {
                _logger.LogWarning("Tenant mismatch: user {UserId} company_id {CompanyId} does not match JWT tenant", userId, companyId);
                return Guid.Empty;
            }

            return companyId;
        }
    }
}