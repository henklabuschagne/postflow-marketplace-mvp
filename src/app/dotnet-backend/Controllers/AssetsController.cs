using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/assets")]
    public class AssetsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<AssetsController> _logger;

        public AssetsController(IConfiguration configuration, ILogger<AssetsController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/assets
        [HttpGet]
        public async Task<ActionResult<List<ProjectFileDto>>> GetAssets(
            Guid projectId, 
            [FromQuery] string? category = null,
            [FromQuery] string? searchTerm = null)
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
                        f.*,
                        u.id as uploader_id, u.email as uploader_email, 
                        u.full_name as uploader_name, u.avatar_url as uploader_avatar
                    FROM project_files f
                    LEFT JOIN users u ON u.id = f.uploaded_by
                    WHERE f.project_id = @projectId 
                    AND f.asset_category IS NOT NULL";

                if (!string.IsNullOrEmpty(category))
                {
                    query += " AND f.asset_category = @category";
                }

                if (!string.IsNullOrEmpty(searchTerm))
                {
                    query += " AND f.file_name LIKE @searchTerm";
                }

                query += " ORDER BY f.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                if (!string.IsNullOrEmpty(category))
                {
                    cmd.Parameters.AddWithValue("category", category);
                }
                if (!string.IsNullOrEmpty(searchTerm))
                {
                    cmd.Parameters.AddWithValue("searchTerm", $"%{searchTerm}%");
                }

                var assets = new List<ProjectFileDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    assets.Add(new ProjectFileDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                        FileName = reader.GetString(reader.GetOrdinal("file_name")),
                        FileType = reader.GetString(reader.GetOrdinal("file_type")),
                        FileSize = reader.GetInt64(reader.GetOrdinal("file_size")),
                        StoragePath = reader.GetString(reader.GetOrdinal("storage_path")),
                        ThumbnailUrl = reader.IsDBNull(reader.GetOrdinal("thumbnail_url")) ? null : reader.GetString(reader.GetOrdinal("thumbnail_url")),
                        StreamingUrl = reader.IsDBNull(reader.GetOrdinal("streaming_url")) ? null : reader.GetString(reader.GetOrdinal("streaming_url")),
                        UploadedBy = reader.GetGuid(reader.GetOrdinal("uploaded_by")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        UploadedByUser = new UserDto
                        {
                            Id = reader.GetGuid(reader.GetOrdinal("uploader_id")),
                            Email = reader.GetString(reader.GetOrdinal("uploader_email")),
                            FullName = reader.GetString(reader.GetOrdinal("uploader_name")),
                            AvatarUrl = reader.IsDBNull(reader.GetOrdinal("uploader_avatar")) ? null : reader.GetString(reader.GetOrdinal("uploader_avatar"))
                        }
                    });
                }

                return Ok(assets);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching assets for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch assets" });
            }
        }

        // POST: api/projects/{projectId}/assets
        [HttpPost]
        public async Task<ActionResult> CreateAsset(Guid projectId, [FromBody] CreateProjectFileDto dto)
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

                var fileId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO project_files (
                        id, project_id, file_name, file_type, file_size,
                        storage_path, storage_provider, thumbnail_url, streaming_url,
                        asset_category, uploaded_by, created_at
                    ) VALUES (
                        @id, @projectId, @fileName, @fileType, @fileSize,
                        @storagePath, @storageProvider, @thumbnailUrl, @streamingUrl,
                        @assetCategory, @uploadedBy, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", fileId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("fileName", dto.FileName);
                cmd.Parameters.AddWithValue("fileType", dto.FileType);
                cmd.Parameters.AddWithValue("fileSize", dto.FileSize);
                cmd.Parameters.AddWithValue("storagePath", dto.StoragePath);
                cmd.Parameters.AddWithValue("storageProvider", dto.StorageProvider ?? "external");
                cmd.Parameters.AddWithValue("thumbnailUrl", dto.ThumbnailUrl ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("streamingUrl", dto.StreamingUrl ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("assetCategory", dto.AssetCategory ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("uploadedBy", userId);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { fileId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating asset");
                return StatusCode(500, new { error = "Failed to create asset" });
            }
        }

        // GET: api/projects/{projectId}/assets/categories
        [HttpGet("categories")]
        public async Task<ActionResult<Dictionary<string, int>>> GetCategories(Guid projectId)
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
                    SELECT asset_category, COUNT(*) as count
                    FROM project_files
                    WHERE project_id = @projectId AND asset_category IS NOT NULL
                    GROUP BY asset_category";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var categories = new Dictionary<string, int>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    categories[reader.GetString(0)] = Convert.ToInt32(reader.GetInt32(1));
                }

                return Ok(categories);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching asset categories for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch categories" });
            }
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }
}