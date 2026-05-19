using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using PostFlow.API.Services;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/change-requests")]
    public class ChangeRequestsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<ChangeRequestsController> _logger;
        private readonly IUserContext _userContext;

        public ChangeRequestsController(IConfiguration configuration, ILogger<ChangeRequestsController> logger, IUserContext userContext)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
            _userContext = userContext;
        }

        [HttpGet]
        public async Task<ActionResult<List<ChangeRequestDto>>> GetAll()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                // DEP-017: Tenant-scoped query through schedule_tasks → projects
                var query = @"SELECT cr.* FROM change_requests cr
                    INNER JOIN schedule_tasks st ON st.id = cr.task_id
                    INNER JOIN projects p ON p.id = st.project_id
                    WHERE (@tenantId IS NULL OR p.company_id = @tenantId)
                    ORDER BY cr.created_at DESC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.AddTenantParameter(HttpContext);
                var items = new List<ChangeRequestDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    items.Add(new ChangeRequestDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        TaskId = reader.GetString(reader.GetOrdinal("task_id")),
                        TaskName = reader.GetString(reader.GetOrdinal("task_name")),
                        RequestedBy = reader.GetString(reader.GetOrdinal("requested_by")),
                        ChangeType = reader.GetString(reader.GetOrdinal("change_type")),
                        Reason = reader.GetString(reader.GetOrdinal("reason")),
                        ProposedChanges = reader.IsDBNull(reader.GetOrdinal("proposed_changes")) ? null : JsonConvert.DeserializeObject<Dictionary<string, object>>(reader.GetString(reader.GetOrdinal("proposed_changes"))),
                        Status = reader.GetString(reader.GetOrdinal("status")),
                        ReviewedBy = reader.IsDBNull(reader.GetOrdinal("reviewed_by")) ? null : reader.GetString(reader.GetOrdinal("reviewed_by")),
                        ReviewedAt = reader.IsDBNull(reader.GetOrdinal("reviewed_at")) ? null : reader.GetDateTime(reader.GetOrdinal("reviewed_at")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                    });
                }
                return Ok(items);
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in change requests"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        [HttpPost]
        public async Task<ActionResult> Create([FromBody] CreateChangeRequestDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                var id = Guid.NewGuid();
                var insertQuery = @"INSERT INTO change_requests (id, task_id, task_name, requested_by, change_type, reason, proposed_changes, created_at)
                    VALUES (@id, @taskId, @taskName, @requestedBy, @changeType, @reason, @proposedChanges, GETUTCDATE())";
                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("taskId", dto.TaskId);
                cmd.Parameters.AddWithValue("taskName", dto.TaskName);
                cmd.Parameters.AddWithValue("requestedBy", userId?.ToString() ?? "system");
                cmd.Parameters.AddWithValue("changeType", dto.ChangeType);
                cmd.Parameters.AddWithValue("reason", dto.Reason);
                cmd.Parameters.AddWithValue("proposedChanges", dto.ProposedChanges != null ? JsonConvert.SerializeObject(dto.ProposedChanges) : (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { id });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in change requests"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        [HttpPut("{id}/status")]
        public async Task<ActionResult> UpdateStatus(Guid id, [FromBody] UpdateChangeRequestStatusDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                var updateQuery = "UPDATE change_requests SET status = @status, reviewed_by = @reviewedBy, reviewed_at = GETUTCDATE() WHERE id = @id";
                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("status", dto.Status);
                cmd.Parameters.AddWithValue("reviewedBy", dto.ReviewedBy ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { updated = true });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in change requests"); return StatusCode(500, new { error = "Operation failed" }); }
        }
    }
}