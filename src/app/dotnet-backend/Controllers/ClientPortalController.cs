using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;

namespace PostFlow.API.Controllers
{
    [ApiController]
    [Route("api/v1/client-portal")]
    [EnableRateLimiting("client-portal")] // MT-004 fix: rate-limit anonymous client portal access
    public class ClientPortalController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<ClientPortalController> _logger;

        public ClientPortalController(IConfiguration configuration, ILogger<ClientPortalController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/client-portal/{token}/project
        [AllowAnonymous]
        [HttpGet("{token}/project")]
        public async Task<ActionResult<ProjectDto>> GetProject(string token)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Verify token and get project
                var query = @"
                    SELECT p.*, cp.expires_at, cp.permissions
                    FROM client_portal_access cp
                    INNER JOIN projects p ON p.id = cp.project_id
                    WHERE cp.token = @token 
                    AND cp.is_active = 1
                    AND (cp.expires_at IS NULL OR cp.expires_at > GETUTCDATE())";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("token", token);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Invalid or expired token" });
                }

                var project = new ProjectDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    Title = reader.GetString(reader.GetOrdinal("title")),
                    Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                    Type = reader.GetString(reader.GetOrdinal("type")),
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
                };

                return Ok(project);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching client portal project");
                return StatusCode(500, new { error = "Failed to fetch project" });
            }
        }

        // GET: api/client-portal/{token}/files
        [AllowAnonymous]
        [HttpGet("{token}/files")]
        public async Task<ActionResult<List<ProjectFileDto>>> GetFiles(string token)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get project ID from token
                var projectId = await GetProjectIdFromToken(conn, token);
                if (projectId == Guid.Empty)
                {
                    return NotFound(new { error = "Invalid or expired token" });
                }

                var query = @"
                    SELECT f.*
                    FROM project_files f
                    WHERE f.project_id = @projectId 
                    AND f.client_visible = 1
                    ORDER BY f.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var files = new List<ProjectFileDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    files.Add(new ProjectFileDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        FileName = reader.GetString(reader.GetOrdinal("file_name")),
                        FileType = reader.GetString(reader.GetOrdinal("file_type")),
                        ThumbnailUrl = reader.IsDBNull(reader.GetOrdinal("thumbnail_url")) ? null : reader.GetString(reader.GetOrdinal("thumbnail_url")),
                        StreamingUrl = reader.IsDBNull(reader.GetOrdinal("streaming_url")) ? null : reader.GetString(reader.GetOrdinal("streaming_url")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
                    });
                }

                return Ok(files);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching client portal files");
                return StatusCode(500, new { error = "Failed to fetch files" });
            }
        }

        // POST: api/client-portal/{token}/feedback
        [AllowAnonymous]
        [HttpPost("{token}/feedback")]
        public async Task<ActionResult> SubmitFeedback(string token, [FromBody] CreateCommentDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var projectId = await GetProjectIdFromToken(conn, token);
                if (projectId == Guid.Empty)
                {
                    return NotFound(new { error = "Invalid or expired token" });
                }

                var commentId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO comments (
                        id, project_id, file_id, content, comment_type,
                        author_name, created_at
                    ) VALUES (
                        @id, @projectId, @fileId, @content, 'client_feedback',
                        @authorName, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", commentId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("fileId", dto.FileId);
                cmd.Parameters.AddWithValue("content", dto.Content);
                cmd.Parameters.AddWithValue("authorName", dto.AuthorName ?? "Client");

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { commentId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error submitting client feedback");
                return StatusCode(500, new { error = "Failed to submit feedback" });
            }
        }

        // POST: api/projects/{projectId}/client-portal/generate-link
        [Authorize]
        [HttpPost("projects/{projectId}/generate-link")]
        public async Task<ActionResult> GenerateLink(Guid projectId, [FromBody] GenerateClientLinkDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var token = Guid.NewGuid().ToString();

                var insertQuery = @"
                    INSERT INTO client_portal_access (
                        id, project_id, token, client_email, client_name,
                        permissions, expires_at, is_active, created_by, created_at
                    ) VALUES (
                        @id, @projectId, @token, @email, @name,
                        @permissions, @expiresAt, 1, @createdBy, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", Guid.NewGuid());
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("token", token);
                cmd.Parameters.AddWithValue("email", dto.ClientEmail ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("name", dto.ClientName ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("permissions", "view_files,submit_feedback");
                cmd.Parameters.AddWithValue("expiresAt", (object)dto.ExpiresAt ?? DBNull.Value);
                cmd.Parameters.AddWithValue("createdBy", userId);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { token, url = $"/client-portal/{token}" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error generating client portal link");
                return StatusCode(500, new { error = "Failed to generate link" });
            }
        }

        private async Task<Guid> GetProjectIdFromToken(SqlConnection conn, string token)
        {
            var query = @"
                SELECT project_id FROM client_portal_access 
                WHERE token = @token 
                AND is_active = 1
                AND (expires_at IS NULL OR expires_at > GETUTCDATE())";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("token", token);

            var result = await cmd.ExecuteScalarAsync();
            return result != null ? (Guid)result : Guid.Empty;
        }
    }

    public class GenerateClientLinkDto
    {
        public string ClientEmail { get; set; }
        public string ClientName { get; set; }
        public DateTime? ExpiresAt { get; set; }
    }
}