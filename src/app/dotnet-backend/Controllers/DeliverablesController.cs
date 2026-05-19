using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using PostFlow.API.DTOs;
using PostFlow.API.Services;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1")]
    public class DeliverablesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<DeliverablesController> _logger;
        private readonly IActivityLoggingService _activityLogger;

        public DeliverablesController(IConfiguration configuration, ILogger<DeliverablesController> logger, IActivityLoggingService activityLogger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException("Connection string not found");
            _logger = logger;
            _activityLogger = activityLogger;
        }

        private Guid GetCurrentUserId() =>
            Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value ?? throw new UnauthorizedAccessException());

        // GET: api/v1/projects/{projectId}/deliverables
        [HttpGet("projects/{projectId}/deliverables")]
        public async Task<ActionResult<List<DeliverableDto>>> GetDeliverables(Guid projectId)
        {
            try
            {
                var userId = GetCurrentUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId)) return Forbid();

                var query = @"SELECT * FROM deliverables WHERE project_id = @projectId ORDER BY order_index ASC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var deliverables = new List<DeliverableDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    deliverables.Add(MapDeliverable(reader));
                }

                return Ok(deliverables);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching deliverables for project {ProjectId}", projectId);
                return StatusCode(500, new { error = "Failed to fetch deliverables" });
            }
        }

        // GET: api/v1/deliverables/{id}
        [HttpGet("deliverables/{id}")]
        public async Task<ActionResult<DeliverableDto>> GetDeliverable(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = "SELECT * FROM deliverables WHERE id = @id";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return NotFound(new { error = "Deliverable not found" });

                return Ok(MapDeliverable(reader));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching deliverable {Id}", id);
                return StatusCode(500, new { error = "Failed to fetch deliverable" });
            }
        }

        // POST: api/v1/projects/{projectId}/deliverables
        [HttpPost("projects/{projectId}/deliverables")]
        public async Task<ActionResult<DeliverableDto>> CreateDeliverable(Guid projectId, [FromBody] CreateDeliverableDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId)) return Forbid();

                var id = Guid.NewGuid();
                var workflowsJson = dto.Workflows != null ? JsonConvert.SerializeObject(dto.Workflows) : "[\"editing\"]";
                var metadataJson = dto.Metadata != null ? JsonConvert.SerializeObject(dto.Metadata) : null;

                // Compute order index if not provided
                var orderIndex = dto.OrderIndex ?? 0;
                if (dto.OrderIndex == null)
                {
                    var countCmd = new SqlCommand("SELECT COUNT(*) FROM deliverables WHERE project_id = @projectId", conn);
                    countCmd.Parameters.AddWithValue("projectId", projectId);
                    orderIndex = (int)(await countCmd.ExecuteScalarAsync() ?? 0) + 1;
                }

                var insertQuery = @"
                    INSERT INTO deliverables (id, project_id, name, description, thumbnail, workflows, metadata, order_index, created_by, created_at, updated_at)
                    VALUES (@id, @projectId, @name, @description, @thumbnail, @workflows, @metadata, @orderIndex, @createdBy, GETUTCDATE(), GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("name", dto.Name);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("thumbnail", dto.Thumbnail ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("workflows", workflowsJson);
                cmd.Parameters.AddWithValue("metadata", metadataJson ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("orderIndex", orderIndex);
                cmd.Parameters.AddWithValue("createdBy", userId.ToString());
                await cmd.ExecuteNonQueryAsync();

                return await GetDeliverable(id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating deliverable");
                return StatusCode(500, new { error = "Failed to create deliverable" });
            }
        }

        // PUT: api/v1/deliverables/{id}
        [HttpPut("deliverables/{id}")]
        public async Task<ActionResult<DeliverableDto>> UpdateDeliverable(Guid id, [FromBody] UpdateDeliverableDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var workflowsJson = dto.Workflows != null ? JsonConvert.SerializeObject(dto.Workflows) : null;
                var metadataJson = dto.Metadata != null ? JsonConvert.SerializeObject(dto.Metadata) : null;

                var updateQuery = @"
                    UPDATE deliverables SET
                        name = COALESCE(@name, name),
                        description = COALESCE(@description, description),
                        status = COALESCE(@status, status),
                        thumbnail = COALESCE(@thumbnail, thumbnail),
                        workflows = COALESCE(@workflows, workflows),
                        metadata = COALESCE(@metadata, metadata),
                        order_index = COALESCE(@orderIndex, order_index),
                        updated_at = GETUTCDATE()
                    WHERE id = @id";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("name", dto.Name ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("status", dto.Status ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("thumbnail", dto.Thumbnail ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("workflows", workflowsJson ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("metadata", metadataJson ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("orderIndex", dto.OrderIndex ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return await GetDeliverable(id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating deliverable {Id}", id);
                return StatusCode(500, new { error = "Failed to update deliverable" });
            }
        }

        // DELETE: api/v1/deliverables/{id}
        [HttpDelete("deliverables/{id}")]
        public async Task<ActionResult> DeleteDeliverable(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                await using var cmd = new SqlCommand("DELETE FROM deliverables WHERE id = @id", conn);
                cmd.Parameters.AddWithValue("id", id);
                var rows = await cmd.ExecuteNonQueryAsync();

                if (rows == 0) return NotFound(new { error = "Deliverable not found" });
                return Ok(new { deleted = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting deliverable {Id}", id);
                return StatusCode(500, new { error = "Failed to delete deliverable" });
            }
        }

        private DeliverableDto MapDeliverable(SqlDataReader reader) => new()
        {
            Id = reader.GetGuid(reader.GetOrdinal("id")),
            ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
            OrganizationId = reader.IsDBNull(reader.GetOrdinal("organization_id")) ? null : reader.GetString(reader.GetOrdinal("organization_id")),
            Name = reader.GetString(reader.GetOrdinal("name")),
            Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
            Status = reader.GetString(reader.GetOrdinal("status")),
            Thumbnail = reader.IsDBNull(reader.GetOrdinal("thumbnail")) ? null : reader.GetString(reader.GetOrdinal("thumbnail")),
            Workflows = JsonConvert.DeserializeObject<List<string>>(reader.IsDBNull(reader.GetOrdinal("workflows")) ? "[]" : reader.GetString(reader.GetOrdinal("workflows"))),
            OrderIndex = reader.GetInt32(reader.GetOrdinal("order_index")),
            CreatedBy = reader.IsDBNull(reader.GetOrdinal("created_by")) ? null : reader.GetString(reader.GetOrdinal("created_by")),
            CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
            UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
        };

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }
}