using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/activities")]
    public class ActivitiesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<ActivitiesController> _logger;

        public ActivitiesController(IConfiguration configuration, ILogger<ActivitiesController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/activities
        [HttpGet]
        public async Task<ActionResult<List<RecentActivityDto>>> GetActivities(
            Guid projectId,
            [FromQuery] int limit = 50,
            [FromQuery] string? entityType = null)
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

                var query = @"
                    SELECT 
                        a.*,
                        u.id as user_id, u.email, u.full_name, u.avatar_url
                    FROM activities a
                    LEFT JOIN users u ON u.id = a.user_id
                    WHERE a.project_id = @projectId";

                if (!string.IsNullOrEmpty(entityType))
                {
                    query += " AND a.entity_type = @entityType";
                }

                query += " ORDER BY a.created_at DESC OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("limit", limit);
                if (!string.IsNullOrEmpty(entityType))
                {
                    cmd.Parameters.AddWithValue("entityType", entityType);
                }

                var activities = new List<RecentActivityDto>();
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

                return Ok(activities);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching activities for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch activities" });
            }
        }

        // POST: api/projects/{projectId}/activities (Log activity)
        [HttpPost]
        public async Task<ActionResult> LogActivity(Guid projectId, [FromBody] LogActivityDto dto)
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

                var activityId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO activities (
                        id, project_id, user_id, entity_type, entity_id,
                        action, description, created_at
                    ) VALUES (
                        @id, @projectId, @userId, @entityType, @entityId,
                        @action, @description, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", activityId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("entityType", dto.EntityType);
                cmd.Parameters.AddWithValue("entityId", dto.EntityId);
                cmd.Parameters.AddWithValue("action", dto.Action);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { activityId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error logging activity");
                return StatusCode(500, new { error = "Failed to log activity" });
            }
        }

        // ─── Global endpoints (cross-project) ───────────────────────────

        // POST: api/v1/activities (global activity log — extracts projectId from body)
        [HttpPost("~/api/v1/activities")]
        public async Task<ActionResult> LogGlobalActivity([FromBody] LogActivityDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                if (dto.ProjectId == null || dto.ProjectId == Guid.Empty)
                {
                    return BadRequest(new { error = "projectId is required in the request body" });
                }

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, dto.ProjectId.Value, userId))
                {
                    return Forbid();
                }

                var activityId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO activities (
                        id, project_id, user_id, entity_type, entity_id,
                        action, description, created_at
                    ) VALUES (
                        @id, @projectId, @userId, @entityType, @entityId,
                        @action, @description, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", activityId);
                cmd.Parameters.AddWithValue("projectId", dto.ProjectId.Value);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("entityType", dto.EntityType);
                cmd.Parameters.AddWithValue("entityId", dto.EntityId);
                cmd.Parameters.AddWithValue("action", dto.Action);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { activityId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error logging activity (global endpoint)");
                return StatusCode(500, new { error = "Failed to log activity" });
            }
        }

        // GET: api/v1/activities (all projects the user belongs to)
        [HttpGet("~/api/v1/activities")]
        public async Task<ActionResult<List<RecentActivityDto>>> GetGlobalActivities(
            [FromQuery] int limit = 50,
            [FromQuery] string? entityType = null)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT 
                        a.*,
                        u.id as user_id, u.email, u.full_name, u.avatar_url
                    FROM activities a
                    LEFT JOIN users u ON u.id = a.user_id
                    INNER JOIN project_members pm ON pm.project_id = a.project_id
                    INNER JOIN projects p ON p.id = a.project_id
                    WHERE pm.user_id = @userId AND pm.invitation_accepted = 1
                    AND (@tenantId IS NULL OR p.company_id = @tenantId)";

                if (!string.IsNullOrEmpty(entityType))
                {
                    query += " AND a.entity_type = @entityType";
                }

                query += " ORDER BY a.created_at DESC OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("limit", limit);
                cmd.AddTenantParameter(HttpContext);
                if (!string.IsNullOrEmpty(entityType))
                {
                    cmd.Parameters.AddWithValue("entityType", entityType);
                }

                var activities = new List<RecentActivityDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    activities.Add(MapActivityFromReader(reader));
                }

                return Ok(activities);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching global activities");
                return StatusCode(500, new { error = "Failed to fetch activities" });
            }
        }

        // ─── Deliverable-scoped activity ────────────────────────────────

        // GET: api/v1/deliverables/{deliverableId}/activities
        [HttpGet("~/api/v1/deliverables/{deliverableId}/activities")]
        public async Task<ActionResult<List<RecentActivityDto>>> GetDeliverableActivities(
            Guid deliverableId,
            [FromQuery] int limit = 50)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Verify user has access to the project this deliverable belongs to
                var accessQuery = @"
                    SELECT d.project_id FROM deliverables d
                    INNER JOIN project_members pm ON pm.project_id = d.project_id
                    WHERE d.id = @deliverableId AND pm.user_id = @userId AND pm.invitation_accepted = 1";
                
                await using var accessCmd = new SqlCommand(accessQuery, conn);
                accessCmd.Parameters.AddWithValue("deliverableId", deliverableId);
                accessCmd.Parameters.AddWithValue("userId", userId);
                var projectId = await accessCmd.ExecuteScalarAsync();
                
                if (projectId == null)
                {
                    return Forbid();
                }

                var query = @"
                    SELECT 
                        a.*,
                        u.id as user_id, u.email, u.full_name, u.avatar_url
                    FROM activities a
                    LEFT JOIN users u ON u.id = a.user_id
                    WHERE a.entity_id = @deliverableId
                       OR (a.entity_type = 'deliverable' AND a.entity_id = @deliverableId)
                    ORDER BY a.created_at DESC
                    OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("deliverableId", deliverableId);
                cmd.Parameters.AddWithValue("limit", limit);

                var activities = new List<RecentActivityDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    activities.Add(MapActivityFromReader(reader));
                }

                return Ok(activities);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching activities for deliverable {deliverableId}");
                return StatusCode(500, new { error = "Failed to fetch activities" });
            }
        }

        // ─── Helpers ────────────────────────────────────────────────────

        private RecentActivityDto MapActivityFromReader(SqlDataReader reader)
        {
            return new RecentActivityDto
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
            };
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }

    public class LogActivityDto
    {
        public string EntityType { get; set; }
        public Guid EntityId { get; set; }
        public string Action { get; set; }
        public string Description { get; set; }
        public Guid? ProjectId { get; set; }
    }
}