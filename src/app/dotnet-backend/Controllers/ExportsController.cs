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
    [Route("api/v1/exports")]
    public class ExportsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<ExportsController> _logger;
        private readonly IUserContext _userContext;

        public ExportsController(IConfiguration configuration, ILogger<ExportsController> logger, IUserContext userContext)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
            _userContext = userContext;
        }

        // POST: api/v1/exports
        [HttpPost]
        public async Task<ActionResult<ExportJobDto>> CreateExportJob([FromBody] CreateExportJobDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify project belongs to tenant
                if (!await TenantGuard.VerifyProjectTenantAsync(conn, dto.ProjectId, HttpContext))
                    return Forbid();

                var id = Guid.NewGuid();
                var insertQuery = @"
                    INSERT INTO export_jobs (id, project_id, deliverable_id, format, status, options, items, created_by, created_at)
                    VALUES (@id, @projectId, @deliverableId, @format, 'pending', @options, @items, @createdBy, GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", dto.ProjectId);
                cmd.Parameters.AddWithValue("deliverableId", dto.DeliverableId ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("format", dto.Format);
                cmd.Parameters.AddWithValue("options", dto.Options != null ? JsonConvert.SerializeObject(dto.Options) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("items", dto.Items != null ? JsonConvert.SerializeObject(dto.Items) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("createdBy", userId?.ToString() ?? "system");
                await cmd.ExecuteNonQueryAsync();

                // In production, this would queue a background job
                return Ok(new ExportJobDto
                {
                    Id = id,
                    ProjectId = dto.ProjectId,
                    DeliverableId = dto.DeliverableId,
                    Format = dto.Format,
                    Status = "pending",
                    Progress = 0,
                    CreatedBy = userId?.ToString() ?? "system",
                    CreatedAt = DateTime.UtcNow,
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating export job");
                return StatusCode(500, new { error = "Failed to create export job" });
            }
        }

        // GET: api/v1/exports
        [HttpGet]
        public async Task<ActionResult<List<ExportJobDto>>> GetExportJobs([FromQuery] string? projectId = null)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Filter export jobs to tenant's projects
                var query = @"SELECT e.* FROM export_jobs e
                    INNER JOIN projects p ON p.id = e.project_id
                    WHERE (@tenantId IS NULL OR p.company_id = @tenantId)";
                if (projectId != null) query += " AND e.project_id = @projectId";
                query += " ORDER BY e.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.AddTenantParameter(HttpContext);
                if (projectId != null) cmd.Parameters.AddWithValue("projectId", projectId);

                var jobs = new List<ExportJobDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    jobs.Add(MapExportJob(reader));
                }
                return Ok(jobs);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching export jobs");
                return StatusCode(500, new { error = "Failed to fetch export jobs" });
            }
        }

        // GET: api/v1/exports/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<ExportJobDto>> GetExportJob(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = "SELECT * FROM export_jobs WHERE id = @id";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return NotFound(new { error = "Export job not found" });

                return Ok(MapExportJob(reader));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching export job {Id}", id);
                return StatusCode(500, new { error = "Failed to fetch export job" });
            }
        }

        // DELETE: api/v1/exports/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> CancelExportJob(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Only cancel if pending or processing
                await using var cmd = new SqlCommand(
                    "UPDATE export_jobs SET status = 'cancelled' WHERE id = @id AND status IN ('pending', 'processing')", conn);
                cmd.Parameters.AddWithValue("id", id);
                var rows = await cmd.ExecuteNonQueryAsync();
                if (rows == 0) return BadRequest(new { error = "Export job cannot be cancelled" });

                return Ok(new { cancelled = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error cancelling export job {Id}", id);
                return StatusCode(500, new { error = "Failed to cancel export job" });
            }
        }

        private ExportJobDto MapExportJob(SqlDataReader r) => new()
        {
            Id = r.GetGuid(r.GetOrdinal("id")),
            ProjectId = r.GetString(r.GetOrdinal("project_id")),
            DeliverableId = r.IsDBNull(r.GetOrdinal("deliverable_id")) ? null : r.GetString(r.GetOrdinal("deliverable_id")),
            Format = r.GetString(r.GetOrdinal("format")),
            Status = r.GetString(r.GetOrdinal("status")),
            Progress = r.GetInt32(r.GetOrdinal("progress")),
            FileUrl = r.IsDBNull(r.GetOrdinal("file_url")) ? null : r.GetString(r.GetOrdinal("file_url")),
            FileSize = r.IsDBNull(r.GetOrdinal("file_size")) ? null : r.GetInt64(r.GetOrdinal("file_size")),
            ErrorMessage = r.IsDBNull(r.GetOrdinal("error_message")) ? null : r.GetString(r.GetOrdinal("error_message")),
            CreatedBy = r.GetString(r.GetOrdinal("created_by")),
            CreatedAt = r.GetDateTime(r.GetOrdinal("created_at")),
            CompletedAt = r.IsDBNull(r.GetOrdinal("completed_at")) ? null : r.GetDateTime(r.GetOrdinal("completed_at")),
        };
    }
}