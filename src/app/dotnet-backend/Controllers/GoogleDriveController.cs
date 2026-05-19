using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using PostFlow.API.DTOs;
using PostFlow.API.Services;
using System;
using System.Collections.Generic;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    /// <summary>
    /// Google Drive integration controller.
    /// Merged from legacy /backend/ folder; ported to snake_case tables and Guid IDs.
    /// 
    /// NOTE: Full Google Drive API integration requires the Google.Apis.Drive.v3 NuGet package
    /// and valid OAuth credentials in appsettings.json under "GoogleDrive:ClientId/ClientSecret/RedirectUri".
    /// The methods below use inline SQL against snake_case storage tables.
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/v1/google-drive")]
    public class GoogleDriveController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<GoogleDriveController> _logger;
        private readonly IUserContext _userContext;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly string _clientId;
        private readonly string _clientSecret;
        private readonly string _redirectUri;
        private readonly string _scopes;

        public GoogleDriveController(
            IConfiguration configuration,
            ILogger<GoogleDriveController> logger,
            IUserContext userContext,
            IHttpClientFactory httpClientFactory)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
            _userContext = userContext;
            _httpClientFactory = httpClientFactory;
            _clientId = configuration["Google:ClientId"] ?? "";
            _clientSecret = configuration["Google:ClientSecret"] ?? "";
            _redirectUri = configuration["Google:RedirectUri"] ?? "http://localhost:5000/api/v1/google-drive/auth/callback";
            _scopes = configuration["Google:Scopes"] ?? "https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/drive.file";
        }

        // GET: api/v1/google-drive/auth/url
        [HttpGet("auth/url")]
        public ActionResult GetAuthUrl()
        {
            var userId = _userContext.GetUserId();
            var authUrl = $"https://accounts.google.com/o/oauth2/v2/auth" +
                $"?client_id={Uri.EscapeDataString(_clientId)}" +
                $"&redirect_uri={Uri.EscapeDataString(_redirectUri)}" +
                $"&response_type=code" +
                $"&scope={Uri.EscapeDataString(_scopes)}" +
                $"&state={userId}" +
                $"&access_type=offline" +
                $"&prompt=consent";
            return Ok(new { authUrl });
        }

        // GET: api/v1/google-drive/auth/status
        [HttpGet("auth/status")]
        public async Task<ActionResult> GetConnectionStatus()
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"SELECT COUNT(*) FROM user_storage_connections usc
                    INNER JOIN storage_providers sp ON usc.provider_id = sp.id
                    WHERE usc.user_id = @userId AND sp.provider_name = 'GoogleDrive' AND usc.is_active = 1";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);

                var count = (int)(await cmd.ExecuteScalarAsync() ?? 0);
                return Ok(new { isConnected = count > 0, userId = userId?.ToString() });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking Google Drive connection status");
                return StatusCode(500, new { error = "Failed to check connection status" });
            }
        }

        // GET: api/v1/google-drive/auth/callback
        [AllowAnonymous]
        [HttpGet("auth/callback")]
        public async Task<IActionResult> HandleCallback(
            [FromQuery] string? code = null,
            [FromQuery] string? state = null,
            [FromQuery] string? error = null)
        {
            try
            {
                if (!string.IsNullOrEmpty(error))
                {
                    _logger.LogWarning("OAuth callback error: {Error}", error);
                    return Redirect($"/settings/integrations?error={error}");
                }

                if (string.IsNullOrEmpty(code) || string.IsNullOrEmpty(state))
                {
                    return Redirect("/settings/integrations?error=invalid_callback");
                }

                // Exchange authorization code for access/refresh tokens
                var userId = Guid.Parse(state);
                string accessToken;
                string refreshToken;
                DateTime expiresAt;

                try
                {
                    // Exchange code for tokens via Google's token endpoint
                    using var httpClient = _httpClientFactory.CreateClient();
                    var tokenResponse = await httpClient.PostAsync("https://oauth2.googleapis.com/token",
                        new FormUrlEncodedContent(new Dictionary<string, string>
                        {
                            { "code", code },
                            { "client_id", _clientId },
                            { "client_secret", _clientSecret },
                            { "redirect_uri", _redirectUri },
                            { "grant_type", "authorization_code" }
                        }));

                    var tokenJson = await tokenResponse.Content.ReadAsStringAsync();

                    if (!tokenResponse.IsSuccessStatusCode)
                    {
                        _logger.LogError("Token exchange failed: {Response}", tokenJson);
                        return Redirect($"/settings/integrations?error=token_exchange_failed");
                    }

                    var tokenData = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(tokenJson);
                    accessToken = tokenData.GetProperty("access_token").GetString() ?? "";
                    refreshToken = tokenData.TryGetProperty("refresh_token", out var rt) ? rt.GetString() ?? "" : "";
                    var expiresIn = tokenData.TryGetProperty("expires_in", out var ei) ? ei.GetInt32() : 3600;
                    expiresAt = DateTime.UtcNow.AddSeconds(expiresIn);
                }
                catch (Exception tokenEx)
                {
                    _logger.LogError(tokenEx, "Failed to exchange OAuth code for tokens");
                    return Redirect($"/settings/integrations?error=token_exchange_error");
                }

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get or create Google Drive provider
                var providerQuery = "SELECT id FROM storage_providers WHERE provider_name = 'GoogleDrive'";
                await using var providerCmd = new SqlCommand(providerQuery, conn);
                var providerId = await providerCmd.ExecuteScalarAsync();

                if (providerId == null)
                {
                    var insertProvider = @"INSERT INTO storage_providers (id, provider_name, display_name, is_active, created_at, updated_at)
                        VALUES (NEWID(), 'GoogleDrive', 'Google Drive', 1, GETUTCDATE(), GETUTCDATE());
                        SELECT id FROM storage_providers WHERE provider_name = 'GoogleDrive'";
                    await using var insertCmd = new SqlCommand(insertProvider, conn);
                    providerId = await insertCmd.ExecuteScalarAsync();
                }

                // Upsert connection with real tokens from Google OAuth exchange
                var upsertQuery = @"
                    MERGE INTO user_storage_connections AS target
                    USING (SELECT @userId AS user_id, @providerId AS provider_id) AS source
                    ON target.user_id = source.user_id AND target.provider_id = source.provider_id
                    WHEN MATCHED THEN UPDATE SET
                        access_token = @accessToken, refresh_token = @refreshToken,
                        token_expires_at = @expiresAt, is_connected = 1, updated_at = GETUTCDATE(), is_active = 1
                    WHEN NOT MATCHED THEN INSERT (id, user_id, provider_id, provider_type, display_name, access_token, refresh_token, token_expires_at, is_active, is_connected, created_at, updated_at)
                        VALUES (NEWID(), @userId, @providerId, 'GoogleDrive', 'Google Drive', @accessToken, @refreshToken, @expiresAt, 1, 1, GETUTCDATE(), GETUTCDATE());";

                await using var upsertCmd = new SqlCommand(upsertQuery, conn);
                upsertCmd.Parameters.AddWithValue("userId", userId);
                upsertCmd.Parameters.AddWithValue("providerId", providerId);
                upsertCmd.Parameters.AddWithValue("accessToken", accessToken);
                upsertCmd.Parameters.AddWithValue("refreshToken", refreshToken);
                upsertCmd.Parameters.AddWithValue("expiresAt", expiresAt);
                await upsertCmd.ExecuteNonQueryAsync();

                return Redirect("/settings/integrations?success=true&provider=googledrive");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error handling OAuth callback");
                return Redirect("/settings/integrations?error=server_error");
            }
        }

        // GET: api/v1/google-drive/browse
        [HttpGet("browse")]
        public async Task<ActionResult<List<GoogleDriveBrowseFileDto>>> BrowseFiles([FromQuery] string? folderId = null)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get user's stored OAuth tokens
                var tokenQuery = @"SELECT usc.access_token, usc.refresh_token, usc.token_expires_at
                    FROM user_storage_connections usc
                    INNER JOIN storage_providers sp ON usc.provider_id = sp.id
                    WHERE usc.user_id = @userId AND sp.provider_name = 'GoogleDrive' AND usc.is_active = 1";
                await using var tokenCmd = new SqlCommand(tokenQuery, conn);
                tokenCmd.Parameters.AddWithValue("userId", userId);

                string? accessToken = null;
                await using var tokenReader = await tokenCmd.ExecuteReaderAsync();
                if (await tokenReader.ReadAsync())
                {
                    accessToken = tokenReader.IsDBNull(0) ? null : tokenReader.GetString(0);
                }
                await tokenReader.CloseAsync();

                if (string.IsNullOrEmpty(accessToken) || accessToken.StartsWith("PLACEHOLDER"))
                {
                    return BadRequest(new { error = "Not connected to Google Drive. Please authenticate first.", authUrl = "/api/v1/google-drive/auth/url" });
                }

                // CC-006 fix: Call Google Drive Files API via HttpClient instead of using commented-out SDK code.
                // This lists files in the specified folder (or root) using the user's stored OAuth access token.
                var files = new List<GoogleDriveBrowseFileDto>();
                try
                {
                    using var httpClient = _httpClientFactory.CreateClient();
                    httpClient.DefaultRequestHeaders.Authorization =
                        new AuthenticationHeaderValue("Bearer", accessToken);

                    var q = folderId != null ? $"'{folderId}' in parents and trashed = false" : "'root' in parents and trashed = false";
                    var fieldsParam = "files(id,name,mimeType,size,modifiedTime,thumbnailLink)";
                    var driveUrl = $"https://www.googleapis.com/drive/v3/files?q={Uri.EscapeDataString(q)}&fields={Uri.EscapeDataString(fieldsParam)}&pageSize=100&orderBy=name";

                    var driveResponse = await httpClient.GetAsync(driveUrl);

                    if (driveResponse.IsSuccessStatusCode)
                    {
                        var driveJson = await driveResponse.Content.ReadAsStringAsync();
                        var driveData = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(driveJson);

                        if (driveData.TryGetProperty("files", out var fileArray))
                        {
                            foreach (var file in fileArray.EnumerateArray())
                            {
                                files.Add(new GoogleDriveBrowseFileDto
                                {
                                    Id = file.GetProperty("id").GetString()!,
                                    Name = file.GetProperty("name").GetString()!,
                                    MimeType = file.TryGetProperty("mimeType", out var mt) ? mt.GetString() ?? "application/octet-stream" : "application/octet-stream",
                                    Size = file.TryGetProperty("size", out var sz) && long.TryParse(sz.GetString(), out var sizeVal) ? sizeVal : null,
                                    ThumbnailUrl = file.TryGetProperty("thumbnailLink", out var th) ? th.GetString() : null,
                                    CreatedDate = file.TryGetProperty("modifiedTime", out var modTime) && DateTime.TryParse(modTime.GetString(), out var dt) ? dt : DateTime.UtcNow
                                });
                            }
                        }

                        return Ok(files);
                    }
                    else
                    {
                        var errorBody = await driveResponse.Content.ReadAsStringAsync();
                        _logger.LogWarning("Google Drive API returned {Status}: {Body}", driveResponse.StatusCode, errorBody);

                        // If 401, token may be expired — suggest re-auth
                        if (driveResponse.StatusCode == System.Net.HttpStatusCode.Unauthorized)
                        {
                            return Unauthorized(new { error = "Google Drive access token expired. Please reconnect.", authUrl = "/api/v1/google-drive/auth/url" });
                        }
                    }
                }
                catch (Exception apiEx)
                {
                    _logger.LogWarning(apiEx, "Google Drive API call failed — falling back to linked files from database");
                }

                // Fallback: return files we've already linked from Google Drive (DB-backed)
                var query = @"SELECT id, file_name, file_type, mime_type, file_size,
                    external_file_id, thumbnail_url, created_at
                    FROM project_files
                    WHERE storage_provider = 'GoogleDrive' AND uploaded_by = @userId
                    ORDER BY created_at DESC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);

                var dbFiles = new List<GoogleDriveBrowseFileDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    dbFiles.Add(new GoogleDriveBrowseFileDto
                    {
                        Id = reader.GetString(reader.GetOrdinal("external_file_id")),
                        Name = reader.GetString(reader.GetOrdinal("file_name")),
                        MimeType = reader.IsDBNull(reader.GetOrdinal("mime_type")) ? "application/octet-stream" : reader.GetString(reader.GetOrdinal("mime_type")),
                        Size = reader.IsDBNull(reader.GetOrdinal("file_size")) ? null : reader.GetInt64(reader.GetOrdinal("file_size")),
                        ThumbnailUrl = reader.IsDBNull(reader.GetOrdinal("thumbnail_url")) ? null : reader.GetString(reader.GetOrdinal("thumbnail_url")),
                        CreatedDate = reader.GetDateTime(reader.GetOrdinal("created_at"))
                    });
                }

                return Ok(dbFiles);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error browsing Google Drive files");
                return StatusCode(500, new { error = "Failed to browse Google Drive" });
            }
        }

        // POST: api/v1/google-drive/link
        [HttpPost("link")]
        public async Task<ActionResult<GoogleDriveFileDto>> LinkFile([FromBody] LinkGoogleDriveFileDto request)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get user's connection
                var connQuery = @"SELECT usc.id FROM user_storage_connections usc
                    INNER JOIN storage_providers sp ON usc.provider_id = sp.id
                    WHERE usc.user_id = @userId AND sp.provider_name = 'GoogleDrive' AND usc.is_active = 1";
                await using var connCmd = new SqlCommand(connQuery, conn);
                connCmd.Parameters.AddWithValue("userId", userId);
                var connectionId = await connCmd.ExecuteScalarAsync();
                if (connectionId == null) return BadRequest(new { error = "User not connected to Google Drive" });

                // Fetch metadata from Google Drive API using stored OAuth token
                var tokenQuery = @"SELECT usc.access_token FROM user_storage_connections usc
                    INNER JOIN storage_providers sp ON usc.provider_id = sp.id
                    WHERE usc.user_id = @tokenUserId AND sp.provider_name = 'GoogleDrive' AND usc.is_active = 1";
                await using var tokenCmd = new SqlCommand(tokenQuery, conn);
                tokenCmd.Parameters.AddWithValue("tokenUserId", userId);
                var accessToken = (await tokenCmd.ExecuteScalarAsync()) as string;

                string fileName = request.FileName ?? $"gdrive-{request.GoogleDriveFileId}";
                string mimeType = "video/mp4";
                string fileType = "video";
                long? fileSize = null;

                // Call Google Drive API to get real file metadata
                if (!string.IsNullOrEmpty(accessToken) && !accessToken.StartsWith("PLACEHOLDER"))
                {
                    try
                    {
                        using var httpClient = _httpClientFactory.CreateClient();
                        httpClient.DefaultRequestHeaders.Authorization =
                            new AuthenticationHeaderValue("Bearer", accessToken);
                        var metadataUrl = $"https://www.googleapis.com/drive/v3/files/{request.GoogleDriveFileId}?fields=name,mimeType,size,thumbnailLink";
                        var metaResponse = await httpClient.GetAsync(metadataUrl);
                        if (metaResponse.IsSuccessStatusCode)
                        {
                            var metaJson = await metaResponse.Content.ReadAsStringAsync();
                            var meta = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(metaJson);
                            fileName = meta.TryGetProperty("name", out var n) ? n.GetString() ?? fileName : fileName;
                            mimeType = meta.TryGetProperty("mimeType", out var m) ? m.GetString() ?? mimeType : mimeType;
                            fileSize = meta.TryGetProperty("size", out var s) && long.TryParse(s.GetString(), out var sz) ? sz : null;

                            // Infer file type from MIME type
                            if (mimeType.StartsWith("audio")) fileType = "audio";
                            else if (mimeType.StartsWith("image")) fileType = "image";
                            else if (mimeType.StartsWith("video")) fileType = "video";
                            else fileType = "document";
                        }
                        else
                        {
                            _logger.LogWarning("Google Drive metadata fetch returned {Status}", metaResponse.StatusCode);
                        }
                    }
                    catch (Exception metaEx)
                    {
                        _logger.LogWarning(metaEx, "Failed to fetch Google Drive metadata, using defaults");
                    }
                }

                var fileId = Guid.NewGuid();
                var insertQuery = @"INSERT INTO project_files (id, project_id, file_name, file_type, mime_type, file_size,
                    external_file_id, external_path, storage_provider, uploaded_by, uploaded_at, created_at)
                    VALUES (@id, @projectId, @fileName, @fileType, @mimeType, @fileSize,
                    @externalFileId, @externalFileId, 'GoogleDrive', @uploadedBy, GETUTCDATE(), GETUTCDATE())";

                await using var insertCmd = new SqlCommand(insertQuery, conn);
                insertCmd.Parameters.AddWithValue("id", fileId);
                insertCmd.Parameters.AddWithValue("projectId", Guid.Parse(request.ProjectId));
                insertCmd.Parameters.AddWithValue("fileName", fileName);
                insertCmd.Parameters.AddWithValue("fileType", fileType);
                insertCmd.Parameters.AddWithValue("mimeType", mimeType);
                insertCmd.Parameters.AddWithValue("fileSize", (object)fileSize ?? DBNull.Value);
                insertCmd.Parameters.AddWithValue("externalFileId", request.GoogleDriveFileId);
                insertCmd.Parameters.AddWithValue("uploadedBy", userId);
                await insertCmd.ExecuteNonQueryAsync();

                return Ok(new GoogleDriveFileDto
                {
                    FileId = fileId,
                    ExternalFileId = request.GoogleDriveFileId,
                    FileName = fileName,
                    FileType = fileType,
                    MimeType = mimeType,
                    FileSize = fileSize,
                    StreamingUrl = $"/api/v1/google-drive/stream/{fileId}",
                    CreatedDate = DateTime.UtcNow,
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error linking Google Drive file");
                return StatusCode(500, new { error = "Failed to link Google Drive file" });
            }
        }

        // GET: api/v1/google-drive/stream/{fileId}
        [HttpGet("stream/{fileId}")]
        public async Task<IActionResult> StreamFile(Guid fileId)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // 1. Get the file's external Google Drive ID
                var fileQuery = "SELECT external_file_id, mime_type FROM project_files WHERE id = @fileId AND storage_provider = 'GoogleDrive'";
                await using var fileCmd = new SqlCommand(fileQuery, conn);
                fileCmd.Parameters.AddWithValue("fileId", fileId);

                string externalFileId = null;
                string mimeType = "application/octet-stream";
                await using (var fileReader = await fileCmd.ExecuteReaderAsync())
                {
                    if (!await fileReader.ReadAsync())
                        return NotFound(new { error = "File not found or not a Google Drive file" });
                    externalFileId = fileReader.GetString(0);
                    mimeType = fileReader.IsDBNull(1) ? "application/octet-stream" : fileReader.GetString(1);
                }

                // 2. Get the user's OAuth access token
                var tokenQuery = @"SELECT usc.access_token, usc.refresh_token, usc.token_expires_at
                    FROM user_storage_connections usc
                    INNER JOIN storage_providers sp ON usc.provider_id = sp.id
                    WHERE usc.user_id = @userId AND sp.provider_name = 'GoogleDrive' AND usc.is_active = 1";
                await using var tokenCmd = new SqlCommand(tokenQuery, conn);
                tokenCmd.Parameters.AddWithValue("userId", userId);

                string accessToken = null;
                string refreshToken = null;
                DateTime? tokenExpiry = null;
                await using (var tokenReader = await tokenCmd.ExecuteReaderAsync())
                {
                    if (!await tokenReader.ReadAsync())
                        return Unauthorized(new { error = "Not connected to Google Drive" });
                    accessToken = tokenReader.IsDBNull(0) ? null : tokenReader.GetString(0);
                    refreshToken = tokenReader.IsDBNull(1) ? null : tokenReader.GetString(1);
                    tokenExpiry = tokenReader.IsDBNull(2) ? null : tokenReader.GetDateTime(2);
                }

                if (string.IsNullOrEmpty(accessToken) || accessToken.StartsWith("PLACEHOLDER"))
                    return Unauthorized(new { error = "Google Drive access token not available. Please reconnect." });

                // 3. If token is expired, attempt refresh
                if (tokenExpiry.HasValue && tokenExpiry.Value < DateTime.UtcNow && !string.IsNullOrEmpty(refreshToken))
                {
                    try
                    {
                        using var refreshClient = _httpClientFactory.CreateClient();
                        var refreshResponse = await refreshClient.PostAsync("https://oauth2.googleapis.com/token",
                            new FormUrlEncodedContent(new Dictionary<string, string>
                            {
                                { "client_id", _clientId },
                                { "client_secret", _clientSecret },
                                { "refresh_token", refreshToken },
                                { "grant_type", "refresh_token" }
                            }));

                        if (refreshResponse.IsSuccessStatusCode)
                        {
                            var refreshJson = await refreshResponse.Content.ReadAsStringAsync();
                            var refreshData = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(refreshJson);
                            accessToken = refreshData.GetProperty("access_token").GetString();
                            var expiresIn = refreshData.TryGetProperty("expires_in", out var ei) ? ei.GetInt32() : 3600;

                            // Update stored token
                            var updateToken = "UPDATE user_storage_connections SET access_token = @newToken, token_expires_at = @newExpiry WHERE user_id = @uid AND provider_id = (SELECT id FROM storage_providers WHERE provider_name = 'GoogleDrive')";
                            await using var updateCmd = new SqlCommand(updateToken, conn);
                            updateCmd.Parameters.AddWithValue("newToken", accessToken);
                            updateCmd.Parameters.AddWithValue("newExpiry", DateTime.UtcNow.AddSeconds(expiresIn));
                            updateCmd.Parameters.AddWithValue("uid", userId);
                            await updateCmd.ExecuteNonQueryAsync();
                        }
                    }
                    catch (Exception refreshEx)
                    {
                        _logger.LogWarning(refreshEx, "Token refresh failed");
                    }
                }

                // 4. Stream the file content from Google Drive
                using var httpClient = _httpClientFactory.CreateClient();
                httpClient.DefaultRequestHeaders.Authorization =
                    new AuthenticationHeaderValue("Bearer", accessToken);

                var driveUrl = $"https://www.googleapis.com/drive/v3/files/{externalFileId}?alt=media";
                var response = await httpClient.GetAsync(driveUrl, HttpCompletionOption.ResponseHeadersRead);

                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogWarning("Google Drive stream returned {Status} for file {FileId}", response.StatusCode, externalFileId);
                    return StatusCode((int)response.StatusCode, new { error = "Failed to stream from Google Drive" });
                }

                var stream = await response.Content.ReadAsStreamAsync();
                return File(stream, mimeType);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error streaming Google Drive file {FileId}", fileId);
                return StatusCode(500, new { error = "Failed to stream file" });
            }
        }

        // GET: api/v1/google-drive/file/{fileId}
        [HttpGet("file/{fileId}")]
        public async Task<ActionResult<GoogleDriveFileDto>> GetFileInfo(Guid fileId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"SELECT id, file_name, file_type, mime_type, file_size,
                    external_file_id, thumbnail_url, streaming_url, created_at
                    FROM project_files WHERE id = @fileId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("fileId", fileId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return NotFound(new { error = "File not found" });

                return Ok(new GoogleDriveFileDto
                {
                    FileId = reader.GetGuid(reader.GetOrdinal("id")),
                    ExternalFileId = reader.GetString(reader.GetOrdinal("external_file_id")),
                    FileName = reader.GetString(reader.GetOrdinal("file_name")),
                    FileType = reader.GetString(reader.GetOrdinal("file_type")),
                    MimeType = reader.IsDBNull(reader.GetOrdinal("mime_type")) ? null : reader.GetString(reader.GetOrdinal("mime_type")),
                    FileSize = reader.IsDBNull(reader.GetOrdinal("file_size")) ? null : reader.GetInt64(reader.GetOrdinal("file_size")),
                    ThumbnailUrl = reader.IsDBNull(reader.GetOrdinal("thumbnail_url")) ? null : reader.GetString(reader.GetOrdinal("thumbnail_url")),
                    StreamingUrl = $"/api/v1/google-drive/stream/{fileId}",
                    CreatedDate = reader.GetDateTime(reader.GetOrdinal("created_at")),
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting file info for {FileId}", fileId);
                return StatusCode(500, new { error = "Failed to get file information" });
            }
        }
    }
}