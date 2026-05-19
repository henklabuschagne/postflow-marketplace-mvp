using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/time-tracking")]
    public class TimeTrackingController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<TimeTrackingController> _logger;

        public TimeTrackingController(IConfiguration configuration, ILogger<TimeTrackingController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/time-tracking/entries
        [HttpGet("entries")]
        public async Task<ActionResult<List<object>>> GetEntries(
            Guid projectId,
            [FromQuery] Guid? userId = null,
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null)
        {
            try
            {
                var currentUserId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, currentUserId))
                {
                    return Forbid();
                }

                // Note: This requires time_entries table to be created
                var query = @"
                    SELECT te.*, u.email, u.full_name
                    FROM time_entries te
                    LEFT JOIN users u ON u.id = te.user_id
                    WHERE te.project_id = @projectId";

                if (userId.HasValue)
                {
                    query += " AND te.user_id = @userId";
                }

                if (startDate.HasValue)
                {
                    query += " AND te.entry_date >= @startDate";
                }

                if (endDate.HasValue)
                {
                    query += " AND te.entry_date <= @endDate";
                }

                query += " ORDER BY te.entry_date DESC, te.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                if (userId.HasValue)
                {
                    cmd.Parameters.AddWithValue("userId", userId.Value);
                }
                if (startDate.HasValue)
                {
                    cmd.Parameters.AddWithValue("startDate", startDate.Value);
                }
                if (endDate.HasValue)
                {
                    cmd.Parameters.AddWithValue("endDate", endDate.Value);
                }

                var entries = new List<object>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    entries.Add(new
                    {
                        id = reader.GetGuid(reader.GetOrdinal("id")),
                        userId = reader.GetGuid(reader.GetOrdinal("user_id")),
                        shotId = reader.IsDBNull(reader.GetOrdinal("shot_id")) ? null : (Guid?)reader.GetGuid(reader.GetOrdinal("shot_id")),
                        entryDate = reader.GetDateTime(reader.GetOrdinal("entry_date")),
                        hoursWorked = reader.GetDecimal(reader.GetOrdinal("hours_worked")),
                        description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                        userEmail = reader.GetString(reader.GetOrdinal("email")),
                        userFullName = reader.GetString(reader.GetOrdinal("full_name"))
                    });
                }

                return Ok(entries);
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                // Table doesn't exist
                return Ok(new List<object>());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching time entries for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch time entries" });
            }
        }

        // POST: api/projects/{projectId}/time-tracking/entries
        [HttpPost("entries")]
        public async Task<ActionResult> CreateEntry(Guid projectId, [FromBody] CreateTimeEntryDto dto)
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

                var entryId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO time_entries (
                        id, project_id, user_id, shot_id, entry_date,
                        hours_worked, description, created_at
                    ) VALUES (
                        @id, @projectId, @userId, @shotId, @entryDate,
                        @hoursWorked, @description, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", entryId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("shotId", (object)dto.ShotId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("entryDate", dto.EntryDate);
                cmd.Parameters.AddWithValue("hoursWorked", dto.HoursWorked);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { entryId });
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                return BadRequest(new { error = "Time tracking feature requires database migration. Contact administrator." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating time entry");
                return StatusCode(500, new { error = "Failed to create time entry" });
            }
        }

        // GET: api/projects/{projectId}/time-tracking/summary
        [HttpGet("summary")]
        public async Task<ActionResult<object>> GetSummary(
            Guid projectId,
            [FromQuery] DateTime? startDate = null,
            [FromQuery] DateTime? endDate = null)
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
                        SUM(hours_worked) as total_hours,
                        COUNT(DISTINCT user_id) as unique_users,
                        COUNT(*) as total_entries
                    FROM time_entries
                    WHERE project_id = @projectId";

                if (startDate.HasValue)
                {
                    query += " AND entry_date >= @startDate";
                }

                if (endDate.HasValue)
                {
                    query += " AND entry_date <= @endDate";
                }

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                if (startDate.HasValue)
                {
                    cmd.Parameters.AddWithValue("startDate", startDate.Value);
                }
                if (endDate.HasValue)
                {
                    cmd.Parameters.AddWithValue("endDate", endDate.Value);
                }

                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    return Ok(new
                    {
                        totalHours = reader.IsDBNull(0) ? 0 : reader.GetDecimal(0),
                        uniqueUsers = reader.IsDBNull(1) ? 0 : Convert.ToInt32(reader.GetInt64(1)),
                        totalEntries = reader.IsDBNull(2) ? 0 : Convert.ToInt32(reader.GetInt64(2))
                    });
                }

                return Ok(new { totalHours = 0, uniqueUsers = 0, totalEntries = 0 });
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                return Ok(new { totalHours = 0, uniqueUsers = 0, totalEntries = 0 });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching time tracking summary for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch summary" });
            }
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }

    public class CreateTimeEntryDto
    {
        public Guid? ShotId { get; set; }
        public DateTime EntryDate { get; set; }
        public decimal HoursWorked { get; set; }
        public string Description { get; set; }
    }
}