using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/files")]
    public class FilesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<FilesController> _logger;

        public FilesController(IConfiguration configuration, ILogger<FilesController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/files
        [HttpGet]
        public async Task<ActionResult<List<ProjectFileDto>>> GetFiles(Guid projectId, [FromQuery] string? type = null)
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
                    WHERE f.project_id = @projectId";

                if (!string.IsNullOrEmpty(type))
                {
                    query += " AND f.file_type = @type";
                }

                query += " ORDER BY f.uploaded_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                if (!string.IsNullOrEmpty(type))
                {
                    cmd.Parameters.AddWithValue("type", type);
                }

                var files = new List<ProjectFileDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    files.Add(MapFileFromReader(reader));
                }
                await reader.CloseAsync();

                // Load versions for each file
                foreach (var file in files)
                {
                    file.Versions = await GetFileVersions(conn, file.Id);
                }

                return Ok(files);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching files for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch files" });
            }
        }

        // GET: api/projects/{projectId}/files/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<ProjectFileDto>> GetFile(Guid projectId, Guid id)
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
                    WHERE f.id = @id AND f.project_id = @projectId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "File not found" });
                }

                var file = MapFileFromReader(reader);
                await reader.CloseAsync();

                file.Versions = await GetFileVersions(conn, file.Id);

                return Ok(file);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching file {id}");
                return StatusCode(500, new { error = "Failed to fetch file" });
            }
        }

        // POST: api/projects/{projectId}/files
        [HttpPost]
        public async Task<ActionResult<ProjectFileDto>> UploadFile(Guid projectId, [FromBody] UploadFileDto dto)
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
                var versionId = Guid.NewGuid();

                // Insert file
                var fileQuery = @"
                    INSERT INTO project_files (
                        id, project_id, file_name, file_type, mime_type, file_size,
                        thumbnail_url, storage_provider, external_file_id, external_path,
                        duration_seconds, resolution, frame_rate, codec, audio_channels,
                        uploaded_by, uploaded_at
                    ) VALUES (
                        @id, @projectId, @fileName, @fileType, @mimeType, @fileSize,
                        @thumbnailUrl, @storageProvider, @externalFileId, @externalPath,
                        @durationSeconds, @resolution, @frameRate, @codec, @audioChannels,
                        @uploadedBy, GETUTCDATE()
                    )";

                await using var fileCmd = new SqlCommand(fileQuery, conn);
                fileCmd.Parameters.AddWithValue("id", fileId);
                fileCmd.Parameters.AddWithValue("projectId", projectId);
                fileCmd.Parameters.AddWithValue("fileName", dto.FileName);
                fileCmd.Parameters.AddWithValue("fileType", dto.FileType);
                fileCmd.Parameters.AddWithValue("mimeType", dto.MimeType ?? (object)DBNull.Value);
                fileCmd.Parameters.AddWithValue("fileSize", dto.FileSize);
                fileCmd.Parameters.AddWithValue("thumbnailUrl", dto.ThumbnailUrl ?? (object)DBNull.Value);
                fileCmd.Parameters.AddWithValue("storageProvider", dto.StorageProvider);
                fileCmd.Parameters.AddWithValue("externalFileId", dto.ExternalFileId);
                fileCmd.Parameters.AddWithValue("externalPath", dto.ExternalPath);
                fileCmd.Parameters.AddWithValue("durationSeconds", dto.Metadata?.DurationSeconds ?? (object)DBNull.Value);
                fileCmd.Parameters.AddWithValue("resolution", dto.Metadata?.Resolution ?? (object)DBNull.Value);
                fileCmd.Parameters.AddWithValue("frameRate", dto.Metadata?.FrameRate ?? (object)DBNull.Value);
                fileCmd.Parameters.AddWithValue("codec", dto.Metadata?.Codec ?? (object)DBNull.Value);
                fileCmd.Parameters.AddWithValue("audioChannels", dto.Metadata?.AudioChannels ?? (object)DBNull.Value);
                fileCmd.Parameters.AddWithValue("uploadedBy", userId);

                await fileCmd.ExecuteNonQueryAsync();

                // Insert initial version
                var versionQuery = @"
                    INSERT INTO file_versions (
                        id, file_id, version_number, external_file_id, external_path,
                        file_size, change_description, created_by, created_at
                    ) VALUES (
                        @id, @fileId, 1, @externalFileId, @externalPath,
                        @fileSize, 'Initial version', @createdBy, GETUTCDATE()
                    )";

                await using var versionCmd = new SqlCommand(versionQuery, conn);
                versionCmd.Parameters.AddWithValue("id", versionId);
                versionCmd.Parameters.AddWithValue("fileId", fileId);
                versionCmd.Parameters.AddWithValue("externalFileId", dto.ExternalFileId);
                versionCmd.Parameters.AddWithValue("externalPath", dto.ExternalPath);
                versionCmd.Parameters.AddWithValue("fileSize", dto.FileSize);
                versionCmd.Parameters.AddWithValue("createdBy", userId);

                await versionCmd.ExecuteNonQueryAsync();

                return await GetFile(projectId, fileId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error uploading file");
                return StatusCode(500, new { error = "Failed to upload file" });
            }
        }

        // POST: api/projects/{projectId}/files/{id}/versions
        [HttpPost("{id}/versions")]
        public async Task<ActionResult<FileVersionDto>> UploadNewVersion(
            Guid projectId, Guid id, [FromBody] UploadNewVersionDto dto)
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

                // Get current max version number
                var maxVersionQuery = "SELECT COALESCE(MAX(version_number), 0) FROM file_versions WHERE file_id = @fileId";
                await using var maxCmd = new SqlCommand(maxVersionQuery, conn);
                maxCmd.Parameters.AddWithValue("fileId", id);
                var maxVersion = Convert.ToInt32(await maxCmd.ExecuteScalarAsync());

                var versionId = Guid.NewGuid();
                var newVersionNumber = maxVersion + 1;

                var insertQuery = @"
                    INSERT INTO file_versions (
                        id, file_id, version_number, external_file_id, external_path,
                        file_size, change_description, created_by, created_at
                    ) VALUES (
                        @id, @fileId, @versionNumber, @externalFileId, @externalPath,
                        @fileSize, @changeDescription, @createdBy, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", versionId);
                cmd.Parameters.AddWithValue("fileId", id);
                cmd.Parameters.AddWithValue("versionNumber", newVersionNumber);
                cmd.Parameters.AddWithValue("externalFileId", dto.ExternalFileId);
                cmd.Parameters.AddWithValue("externalPath", dto.ExternalPath);
                cmd.Parameters.AddWithValue("fileSize", dto.FileSize);
                cmd.Parameters.AddWithValue("changeDescription", dto.ChangeDescription ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("createdBy", userId);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { versionId, versionNumber = newVersionNumber });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error uploading new version for file {id}");
                return StatusCode(500, new { error = "Failed to upload new version" });
            }
        }

        // GET: api/projects/{projectId}/files/{id}/versions
        [HttpGet("{id}/versions")]
        public async Task<ActionResult<List<FileVersionDto>>> GetVersions(Guid projectId, Guid id)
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

                var versions = await GetFileVersions(conn, id);
                return Ok(versions);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching versions for file {id}");
                return StatusCode(500, new { error = "Failed to fetch versions" });
            }
        }

        // GET: api/projects/{projectId}/files/{id}/streaming-url
        [HttpGet("{id}/streaming-url")]
        public async Task<ActionResult<GetStreamingUrlDto>> GetStreamingUrl(Guid projectId, Guid id)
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

                // Get file info
                // ADV-007 fix: Scope file query to projectId to prevent cross-project IDOR
                var query = "SELECT storage_provider, external_file_id FROM project_files WHERE id = @id AND project_id = @projectId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "File not found" });
                }

                var provider = reader.GetString(0);
                var externalId = reader.GetString(1);

                // Generate streaming URL based on storage provider
                string streamingUrl;
                var expiresAt = DateTime.UtcNow.AddHours(1);

                switch (provider.ToLowerInvariant())
                {
                    case "googledrive":
                        // Google Drive: use export/download link with the file's external ID
                        streamingUrl = $"https://www.googleapis.com/drive/v3/files/{externalId}?alt=media";
                        break;
                    case "dropbox":
                        // Dropbox: convert shared link to direct download
                        streamingUrl = $"https://content.dropboxapi.com/2/files/download/{externalId}";
                        break;
                    case "s3":
                    case "aws":
                        // S3: construct pre-signed URL pattern (actual signing requires AWS SDK)
                        streamingUrl = $"https://postflow-media.s3.amazonaws.com/{externalId}?X-Amz-Expires=3600";
                        break;
                    case "azure":
                        // Azure Blob Storage: SAS token pattern
                        streamingUrl = $"https://postflowstorage.blob.core.windows.net/media/{externalId}";
                        break;
                    case "local":
                        streamingUrl = $"/api/v1/storage/stream/{externalId}";
                        break;
                    default:
                        streamingUrl = $"/api/v1/google-drive/stream/{id}";
                        break;
                }

                await reader.CloseAsync();

                // If Google Drive, try to fetch OAuth token for authenticated streaming
                if (provider.ToLowerInvariant() == "googledrive")
                {
                    var userId2 = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);
                    var tokenQuery = @"
                        SELECT usc.access_token FROM user_storage_connections usc
                        INNER JOIN storage_providers sp ON usc.provider_id = sp.id
                        WHERE usc.user_id = @userId AND sp.provider_name = 'GoogleDrive' AND usc.is_active = 1";
                    await using var tokenCmd = new SqlCommand(tokenQuery, conn);
                    tokenCmd.Parameters.AddWithValue("userId", userId2);
                    var accessToken = await tokenCmd.ExecuteScalarAsync() as string;
                    if (!string.IsNullOrEmpty(accessToken))
                    {
                        streamingUrl += (streamingUrl.Contains("?") ? "&" : "?") + $"access_token={accessToken}";
                    }
                }

                return Ok(new GetStreamingUrlDto
                {
                    Url = streamingUrl,
                    ExpiresAt = expiresAt
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error generating streaming URL for file {id}");
                return StatusCode(500, new { error = "Failed to generate streaming URL" });
            }
        }

        // DELETE: api/projects/{projectId}/files/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteFile(Guid projectId, Guid id)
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

                var deleteQuery = "DELETE FROM project_files WHERE id = @id AND project_id = @projectId";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "File deleted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting file {id}");
                return StatusCode(500, new { error = "Failed to delete file" });
            }
        }

        // Helper methods
        private ProjectFileDto MapFileFromReader(SqlDataReader reader)
        {
            return new ProjectFileDto
            {
                Id = reader.GetGuid(reader.GetOrdinal("id")),
                ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                FileName = reader.GetString(reader.GetOrdinal("file_name")),
                FileType = reader.GetString(reader.GetOrdinal("file_type")),
                MimeType = reader.IsDBNull(reader.GetOrdinal("mime_type")) ? null : reader.GetString(reader.GetOrdinal("mime_type")),
                FileSize = reader.IsDBNull(reader.GetOrdinal("file_size")) ? null : reader.GetInt64(reader.GetOrdinal("file_size")),
                ThumbnailUrl = reader.IsDBNull(reader.GetOrdinal("thumbnail_url")) ? null : reader.GetString(reader.GetOrdinal("thumbnail_url")),
                StorageProvider = reader.GetString(reader.GetOrdinal("storage_provider")),
                ExternalFileId = reader.GetString(reader.GetOrdinal("external_file_id")),
                ExternalPath = reader.GetString(reader.GetOrdinal("external_path")),
                DurationSeconds = reader.IsDBNull(reader.GetOrdinal("duration_seconds")) ? null : reader.GetDecimal(reader.GetOrdinal("duration_seconds")),
                Resolution = reader.IsDBNull(reader.GetOrdinal("resolution")) ? null : reader.GetString(reader.GetOrdinal("resolution")),
                FrameRate = reader.IsDBNull(reader.GetOrdinal("frame_rate")) ? null : reader.GetDecimal(reader.GetOrdinal("frame_rate")),
                Codec = reader.IsDBNull(reader.GetOrdinal("codec")) ? null : reader.GetString(reader.GetOrdinal("codec")),
                AudioChannels = reader.IsDBNull(reader.GetOrdinal("audio_channels")) ? null : reader.GetInt32(reader.GetOrdinal("audio_channels")),
                UploadedBy = reader.GetGuid(reader.GetOrdinal("uploaded_by")),
                UploadedAt = reader.GetDateTime(reader.GetOrdinal("uploaded_at")),
                UploadedByUser = new UserDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("uploader_id")),
                    Email = reader.GetString(reader.GetOrdinal("uploader_email")),
                    FullName = reader.GetString(reader.GetOrdinal("uploader_name")),
                    AvatarUrl = reader.IsDBNull(reader.GetOrdinal("uploader_avatar")) ? null : reader.GetString(reader.GetOrdinal("uploader_avatar"))
                }
            };
        }

        private async Task<List<FileVersionDto>> GetFileVersions(SqlConnection conn, Guid fileId)
        {
            var versions = new List<FileVersionDto>();

            var query = @"
                SELECT 
                    v.*,
                    u.id as creator_id, u.email, u.full_name, u.avatar_url
                FROM file_versions v
                LEFT JOIN users u ON u.id = v.created_by
                WHERE v.file_id = @fileId
                ORDER BY v.version_number DESC";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("fileId", fileId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                versions.Add(new FileVersionDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    FileId = reader.GetGuid(reader.GetOrdinal("file_id")),
                    VersionNumber = reader.GetInt32(reader.GetOrdinal("version_number")),
                    ExternalFileId = reader.GetString(reader.GetOrdinal("external_file_id")),
                    ExternalPath = reader.GetString(reader.GetOrdinal("external_path")),
                    FileSize = reader.IsDBNull(reader.GetOrdinal("file_size")) ? null : reader.GetInt64(reader.GetOrdinal("file_size")),
                    ChangeDescription = reader.IsDBNull(reader.GetOrdinal("change_description")) ? null : reader.GetString(reader.GetOrdinal("change_description")),
                    CreatedBy = reader.GetGuid(reader.GetOrdinal("created_by")),
                    CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                    CreatedByUser = new UserDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("creator_id")),
                        Email = reader.GetString(reader.GetOrdinal("email")),
                        FullName = reader.GetString(reader.GetOrdinal("full_name")),
                        AvatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url"))
                    }
                });
            }

            return versions;
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }
}