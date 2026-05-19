using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1")]
    public class DashboardController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<DashboardController> _logger;

        public DashboardController(IConfiguration configuration, ILogger<DashboardController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/dashboard/stats
        [HttpGet("projects/{projectId}/dashboard/stats")]
        public async Task<ActionResult<DashboardStatsDto>> GetProjectStats(Guid projectId)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                var stats = new DashboardStatsDto
                {
                    Projects = new DashboardProjectStatsDto { Total = 0, ByStatus = new Dictionary<string, int>(), ByType = new Dictionary<string, int>() },
                    Shots = new ShotStatsDto { ByStatus = new Dictionary<string, int>(), ByPriority = new Dictionary<string, int>(), BySequence = new Dictionary<string, int>(), ByDepartment = new Dictionary<string, DepartmentStatsDto>() },
                    Reviews = new ReviewStatsDto { ByStatus = new Dictionary<string, int>(), ByWorkflowType = new Dictionary<string, int>() },
                    QC = new QCStatsDto { ByStatus = new Dictionary<string, int>(), ByType = new Dictionary<string, int>(), Issues = new QCIssueStatsDto { BySeverity = new Dictionary<string, int>() } },
                    Approvals = new ApprovalStatsDto { ByStatus = new Dictionary<string, int>() },
                    Team = new TeamStatsDto { TopContributors = new List<TeamMemberActivityDto>() },
                    RecentActivity = new List<RecentActivityDto>(),
                    UpcomingDeadlines = new List<UpcomingDeadlineDto>()
                };

                // Shot stats
                var shotQuery = @"
                    SELECT 
                        COUNT(*) as total,
                        status,
                        priority
                    FROM shots 
                    WHERE project_id = @projectId 
                    GROUP BY status, priority";

                await using var shotCmd = new SqlCommand(shotQuery, conn);
                shotCmd.Parameters.AddWithValue("projectId", projectId);
                await using var shotReader = await shotCmd.ExecuteReaderAsync();
                while (await shotReader.ReadAsync())
                {
                    var status = shotReader.GetString(shotReader.GetOrdinal("status"));
                    var priority = shotReader.GetString(shotReader.GetOrdinal("priority"));
                    var count = Convert.ToInt32(shotReader.GetInt64(0));

                    if (!stats.Shots.ByStatus.ContainsKey(status))
                        stats.Shots.ByStatus[status] = 0;
                    stats.Shots.ByStatus[status] += count;

                    if (!stats.Shots.ByPriority.ContainsKey(priority))
                        stats.Shots.ByPriority[priority] = 0;
                    stats.Shots.ByPriority[priority] += count;
                }
                await shotReader.CloseAsync();

                // Recent activity
                stats.RecentActivity = await GetRecentActivity(conn, projectId);

                // Upcoming deadlines
                stats.UpcomingDeadlines = await GetUpcomingDeadlines(conn, projectId);

                return Ok(stats);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching dashboard stats for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch dashboard stats" });
            }
        }

        // GET: api/dashboard/owner
        [HttpGet("dashboard/owner")]
        public async Task<ActionResult<OwnerDashboardDto>> GetOwnerDashboard()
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

                var dashboard = new OwnerDashboardDto
                {
                    Company = await GetCompanyStats(conn, companyId),
                    Projects = await GetProjectSummaries(conn, companyId),
                    RecentActivity = await GetCompanyActivity(conn, companyId)
                };

                return Ok(dashboard);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching owner dashboard");
                return StatusCode(500, new { error = "Failed to fetch owner dashboard" });
            }
        }

        // GET: api/dashboard/recent-activity
        [HttpGet("dashboard/recent-activity")]
        public async Task<ActionResult<List<RecentActivityDto>>> GetActivity([FromQuery] Guid? projectId = null)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                List<RecentActivityDto> activity;

                if (projectId.HasValue)
                {
                    if (!await CheckProjectAccess(conn, projectId.Value, userId))
                    {
                        return Forbid();
                    }
                    activity = await GetRecentActivity(conn, projectId.Value);
                }
                else
                {
                    var companyId = await GetUserCompanyId(conn, userId);
                    activity = await GetCompanyActivity(conn, companyId);
                }

                return Ok(activity);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching recent activity");
                return StatusCode(500, new { error = "Failed to fetch recent activity" });
            }
        }

        // Helper methods
        private async Task<List<RecentActivityDto>> GetRecentActivity(SqlConnection conn, Guid projectId)
        {
            var activities = new List<RecentActivityDto>();

            try
            {
                // Check if activities table exists
                var checkTableQuery = @"
                    SELECT COUNT(*) 
                    FROM INFORMATION_SCHEMA.TABLES 
                    WHERE TABLE_NAME = 'activities'";
                
                await using var checkCmd = new SqlCommand(checkTableQuery, conn);
                var tableExists = (int)await checkCmd.ExecuteScalarAsync() > 0;
                
                if (!tableExists)
                {
                    _logger.LogWarning("Activities table does not exist. Returning empty activity list.");
                    return activities;
                }

                var query = @"
                    SELECT 
                        a.*,
                        u.id as user_id, u.email, u.full_name, u.avatar_url
                    FROM activities a
                    LEFT JOIN users u ON u.id = a.user_id
                    WHERE a.project_id = @projectId
                    ORDER BY a.created_at DESC
                    OFFSET 0 ROWS FETCH NEXT 20 ROWS ONLY";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    activities.Add(new RecentActivityDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        EntityType = reader.GetString(reader.GetOrdinal("entity_type")),
                        EntityId = reader.GetGuid(reader.GetOrdinal("entity_id")),
                        Action = reader.GetString(reader.GetOrdinal("action")),
                        Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                        UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        User = new UserDto
                        {
                            Id = reader.GetGuid(reader.GetOrdinal("user_id")),
                            Email = reader.GetString(reader.GetOrdinal("email")),
                            FullName = reader.GetString(reader.GetOrdinal("full_name")),
                            AvatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url"))
                        }
                    });
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching recent activity for project {ProjectId}", projectId);
            }

            return activities;
        }

        private async Task<List<RecentActivityDto>> GetCompanyActivity(SqlConnection conn, Guid companyId)
        {
            var activities = new List<RecentActivityDto>();

            try
            {
                // Check if activities table exists
                var checkTableQuery = @"
                    SELECT COUNT(*) 
                    FROM INFORMATION_SCHEMA.TABLES 
                    WHERE TABLE_NAME = 'activities'";
                
                await using var checkCmd = new SqlCommand(checkTableQuery, conn);
                var tableExists = (int)await checkCmd.ExecuteScalarAsync() > 0;
                
                if (!tableExists)
                {
                    _logger.LogWarning("Activities table does not exist. Returning empty activity list.");
                    return activities;
                }

                var query = @"
                    SELECT 
                        a.*,
                        u.id as user_id, u.email, u.full_name, u.avatar_url
                    FROM activities a
                    INNER JOIN projects p ON p.id = a.project_id
                    LEFT JOIN users u ON u.id = a.user_id
                    WHERE p.company_id = @companyId
                    ORDER BY a.created_at DESC
                    OFFSET 0 ROWS FETCH NEXT 50 ROWS ONLY";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    activities.Add(new RecentActivityDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        EntityType = reader.GetString(reader.GetOrdinal("entity_type")),
                        EntityId = reader.GetGuid(reader.GetOrdinal("entity_id")),
                        Action = reader.GetString(reader.GetOrdinal("action")),
                        Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                        UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        User = new UserDto
                        {
                            Id = reader.GetGuid(reader.GetOrdinal("user_id")),
                            Email = reader.GetString(reader.GetOrdinal("email")),
                            FullName = reader.GetString(reader.GetOrdinal("full_name")),
                            AvatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url"))
                        }
                    });
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching company activity for company {CompanyId}", companyId);
            }

            return activities;
        }

        private async Task<List<UpcomingDeadlineDto>> GetUpcomingDeadlines(SqlConnection conn, Guid projectId)
        {
            var deadlines = new List<UpcomingDeadlineDto>();

            // Get shot deadlines
            var shotQuery = @"
                SELECT id, shot_name as title, 'shot' as type, status, due_date
                FROM shots
                WHERE project_id = @projectId AND due_date IS NOT NULL AND due_date > GETUTCDATE()
                ORDER BY due_date ASC
                OFFSET 0 ROWS FETCH NEXT 10 ROWS ONLY";

            await using var cmd = new SqlCommand(shotQuery, conn);
            cmd.Parameters.AddWithValue("projectId", projectId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var dueDate = reader.GetDateTime(reader.GetOrdinal("due_date"));
                var daysUntilDue = (dueDate - DateTime.UtcNow).Days;

                deadlines.Add(new UpcomingDeadlineDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    Type = reader.GetString(reader.GetOrdinal("type")),
                    Title = reader.GetString(reader.GetOrdinal("title")),
                    DueDate = dueDate,
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    DaysUntilDue = daysUntilDue
                });
            }

            return deadlines;
        }

        private async Task<CompanyStatsDto> GetCompanyStats(SqlConnection conn, Guid companyId)
        {
            var stats = new CompanyStatsDto();

            // Total projects
            var projectQuery = "SELECT COUNT(*) FROM projects WHERE company_id = @companyId";
            await using var projectCmd = new SqlCommand(projectQuery, conn);
            projectCmd.Parameters.AddWithValue("companyId", companyId);
            stats.TotalProjects = Convert.ToInt32(await projectCmd.ExecuteScalarAsync());

            // Total users
            var userQuery = "SELECT COUNT(*) FROM users WHERE company_id = @companyId";
            await using var userCmd = new SqlCommand(userQuery, conn);
            userCmd.Parameters.AddWithValue("companyId", companyId);
            stats.TotalUsers = Convert.ToInt32(await userCmd.ExecuteScalarAsync());

            // Active projects
            var activeQuery = "SELECT COUNT(*) FROM projects WHERE company_id = @companyId AND status IN ('planning', 'in_progress')";
            await using var activeCmd = new SqlCommand(activeQuery, conn);
            activeCmd.Parameters.AddWithValue("companyId", companyId);
            stats.ActiveProjects = Convert.ToInt32(await activeCmd.ExecuteScalarAsync());

            // Storage used
            var storageQuery = @"
                SELECT COALESCE(SUM(f.file_size), 0)
                FROM project_files f
                INNER JOIN projects p ON p.id = f.project_id
                WHERE p.company_id = @companyId";
            await using var storageCmd = new SqlCommand(storageQuery, conn);
            storageCmd.Parameters.AddWithValue("companyId", companyId);
            stats.StorageUsed = Convert.ToInt64(await storageCmd.ExecuteScalarAsync());

            return stats;
        }

        private async Task<List<ProjectSummaryDto>> GetProjectSummaries(SqlConnection conn, Guid companyId)
        {
            var summaries = new List<ProjectSummaryDto>();

            var query = @"
                
                SELECT 
                            p.*,
                            COUNT(DISTINCT s.id) as total_shots,
                            COUNT(DISTINCT CASE WHEN s.status = 'approved' THEN s.id END) as completed_shots,
                            ISNULL((SELECT COUNT(*) FROM qc_issues qi JOIN qc_sessions qs ON qs.id = qi.session_id JOIN project_files pf ON pf.id = qs.file_id WHERE pf.project_id = p.id AND qi.status = 'open'), 0) as open_issues,
                            ISNULL((SELECT COUNT(*) FROM review_sessions rs JOIN project_files rpf ON rpf.id = rs.file_id WHERE rpf.project_id = p.id AND rs.status = 'pending'), 0) as pending_reviews
                        FROM projects p
                        LEFT JOIN shots s ON s.project_id = p.id
                        WHERE p.company_id = @companyid
                        GROUP BY p.id, p.title, p.project_type, p.status, p.updated_at, p.company_id, p.description, p.external_storage_path, p.storage_integration_type, p.metadata, p.created_at, p.created_by
                        , p.encrypted_dek, p.Poster_url, P.salt,p.client_name_ciphertext,p.client_name_iv, p.budget_ciphertext, p.budget_iv, p.notes_ciphertext, p.notes_iv
                        ORDER BY p.updated_at DESC";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("companyId", companyId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var totalShotsOrdinal = reader.GetOrdinal("total_shots");
                var completedShotsOrdinal = reader.GetOrdinal("completed_shots");
                
                summaries.Add(new ProjectSummaryDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    Title = reader.GetString(reader.GetOrdinal("title")),
                    Type = reader.GetString(reader.GetOrdinal("project_type")),
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    TotalShots = reader.IsDBNull(totalShotsOrdinal) ? 0 : Convert.ToInt32(reader.GetValue(totalShotsOrdinal)),
                    CompletedShots = reader.IsDBNull(completedShotsOrdinal) ? 0 : Convert.ToInt32(reader.GetValue(completedShotsOrdinal)),
                    OpenIssues = reader.IsDBNull(reader.GetOrdinal("open_issues")) ? 0 : Convert.ToInt32(reader.GetValue(reader.GetOrdinal("open_issues"))),
                    PendingReviews = reader.IsDBNull(reader.GetOrdinal("pending_reviews")) ? 0 : Convert.ToInt32(reader.GetValue(reader.GetOrdinal("pending_reviews"))),
                    UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at"))
                });
            }

            return summaries;
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }

        private async Task<Guid> GetUserCompanyId(SqlConnection conn, Guid userId)
        {
            var query = "SELECT company_id FROM users WHERE id = @userId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("userId", userId);

            var result = await cmd.ExecuteScalarAsync();
            var companyId = result != null && result != DBNull.Value ? (Guid)result : Guid.Empty;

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