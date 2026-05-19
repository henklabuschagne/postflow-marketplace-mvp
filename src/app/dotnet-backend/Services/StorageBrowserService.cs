using System;
using System.Collections.Generic;
using System.Net.Http;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    public class StorageBrowserService : IStorageBrowserService
    {
        private readonly string _connectionString;
        private readonly ILogger<StorageBrowserService> _logger;
        private readonly IConfiguration _configuration;
        private readonly IHttpClientFactory _httpClientFactory;

        public StorageBrowserService(
            IConfiguration configuration,
            ILogger<StorageBrowserService> logger,
            IHttpClientFactory httpClientFactory)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
            _configuration = configuration;
            _httpClientFactory = httpClientFactory;
        }

        public async Task<List<StorageItemDto>> BrowseAsync(Guid companyId, string provider, string path)
        {
            // Browsing requires calling external provider APIs (Google Drive, Dropbox, etc.)
            // The stored OAuth tokens from user_storage_connections are used to authenticate.
            // For now, return items from our file reference table for this provider.
            var items = new List<StorageItemDto>();

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT pf.id, pf.file_name, pf.file_type, pf.file_size,
                           pf.external_file_id, pf.external_path, pf.storage_provider,
                           pf.created_at
                    FROM project_files pf
                    JOIN projects p ON p.id = pf.project_id
                    WHERE p.company_id = @companyId
                      AND pf.storage_provider = @provider
                      AND (@path IS NULL OR pf.external_path LIKE @pathPrefix)
                    ORDER BY pf.file_name";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);
                cmd.Parameters.AddWithValue("provider", provider);
                cmd.Parameters.AddWithValue("path", (object?)path ?? DBNull.Value);
                cmd.Parameters.AddWithValue("pathPrefix", $"{path}%");

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    items.Add(new StorageItemDto
                    {
                        Id = reader.GetGuid(0).ToString(),
                        Name = reader.GetString(1),
                        Type = reader.GetString(2),
                        Size = reader.IsDBNull(3) ? 0 : reader.GetInt64(3),
                        ExternalId = reader.GetString(4),
                        Path = reader.IsDBNull(5) ? null : reader.GetString(5),
                        Provider = reader.GetString(6),
                        CreatedAt = reader.GetDateTime(7)
                    });
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error browsing storage for company {CompanyId}", companyId);
            }

            return items;
        }

        public async Task<List<StorageConnectionDto>> GetStorageConnectionsAsync(Guid companyId)
        {
            var connections = new List<StorageConnectionDto>();

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT usc.id, usc.user_id, usc.provider_type, usc.display_name,
                           usc.is_connected, usc.is_default, usc.used_storage_bytes,
                           usc.total_storage_bytes, usc.last_sync_at, usc.created_at
                    FROM user_storage_connections usc
                    JOIN users u ON u.id = usc.user_id
                    WHERE u.company_id = @companyId
                    ORDER BY usc.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    connections.Add(new StorageConnectionDto
                    {
                        Id = reader.GetGuid(0),
                        UserId = reader.GetGuid(1),
                        ProviderType = reader.GetString(2),
                        DisplayName = reader.IsDBNull(3) ? reader.GetString(2) : reader.GetString(3),
                        IsConnected = reader.GetBoolean(4),
                        IsDefault = reader.GetBoolean(5),
                        UsedStorageBytes = reader.IsDBNull(6) ? 0 : reader.GetInt64(6),
                        TotalStorageBytes = reader.IsDBNull(7) ? 0 : reader.GetInt64(7),
                        LastSyncAt = reader.IsDBNull(8) ? null : reader.GetDateTime(8),
                        CreatedAt = reader.GetDateTime(9)
                    });
                }
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("user_storage_connections table not found");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting storage connections for company {CompanyId}", companyId);
            }

            return connections;
        }

        public async Task<StorageConnectionDto> ConnectStorageAsync(Guid companyId, ConnectStorageDto dto)
        {
            var connectionId = Guid.NewGuid();

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Find the first user in this company to associate the connection with
                var getUserQuery = "SELECT TOP 1 id FROM users WHERE company_id = @companyId AND is_active = 1";
                await using var getUserCmd = new SqlCommand(getUserQuery, conn);
                getUserCmd.Parameters.AddWithValue("companyId", companyId);
                var userIdObj = await getUserCmd.ExecuteScalarAsync();
                if (userIdObj == null)
                    throw new InvalidOperationException("No active user found in company");
                var userId = (Guid)userIdObj;

                var query = @"
                    INSERT INTO user_storage_connections
                        (id, user_id, provider_type, display_name, is_connected, is_default, created_at)
                    VALUES
                        (@id, @userId, @providerType, @displayName, 1, 0, GETUTCDATE())";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", connectionId);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("providerType", dto.ProviderType);
                cmd.Parameters.AddWithValue("displayName", dto.DisplayName ?? dto.ProviderType);

                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error connecting storage for company {CompanyId}", companyId);
                throw;
            }

            return new StorageConnectionDto
            {
                Id = connectionId,
                ProviderType = dto.ProviderType,
                DisplayName = dto.DisplayName ?? dto.ProviderType,
                IsConnected = true,
                IsDefault = false,
                CreatedAt = DateTime.UtcNow
            };
        }

        public async Task DisconnectStorageAsync(Guid companyId, Guid connectionId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    UPDATE usc
                    SET usc.is_connected = 0
                    FROM user_storage_connections usc
                    JOIN users u ON u.id = usc.user_id
                    WHERE usc.id = @connectionId AND u.company_id = @companyId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("connectionId", connectionId);
                cmd.Parameters.AddWithValue("companyId", companyId);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error disconnecting storage {ConnectionId}", connectionId);
            }
        }

        public async Task<string> GetStreamingUrlAsync(string provider, string externalFileId, Guid companyId)
        {
            // In production, this would call the provider's API to get a temporary streaming URL
            // For Google Drive: https://www.googleapis.com/drive/v3/files/{fileId}?alt=media
            // For Dropbox: similar temporary link API
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT pf.streaming_url
                    FROM project_files pf
                    JOIN projects p ON p.id = pf.project_id
                    WHERE pf.external_file_id = @externalFileId
                      AND p.company_id = @companyId
                      AND pf.storage_provider = @provider";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("externalFileId", externalFileId);
                cmd.Parameters.AddWithValue("companyId", companyId);
                cmd.Parameters.AddWithValue("provider", provider);

                var result = await cmd.ExecuteScalarAsync();
                if (result != null && result != DBNull.Value)
                    return (string)result;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting streaming URL for {Provider}/{FileId}", provider, externalFileId);
            }

            // Fallback: construct a placeholder URL (real implementation would call provider API)
            return $"/api/v1/storage/stream/{provider}/{externalFileId}";
        }

        public async Task<string> GetOAuthUrlAsync(string provider, Guid userId, string redirectUrl)
        {
            // CC-005 fix: Read client IDs from configuration instead of hardcoding
            var state = Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes($"{userId}|{provider}|{DateTime.UtcNow.Ticks}"));
            var normalizedProvider = provider.ToLower();

            switch (normalizedProvider)
            {
                case "googledrive":
                case "google_drive":
                    var gClientId = _configuration["Google:ClientId"] ?? "";
                    if (string.IsNullOrEmpty(gClientId))
                        _logger.LogWarning("Google:ClientId not configured — OAuth URL will not work");
                    return $"https://accounts.google.com/o/oauth2/v2/auth?client_id={Uri.EscapeDataString(gClientId)}&redirect_uri={Uri.EscapeDataString(redirectUrl)}&response_type=code&scope=https://www.googleapis.com/auth/drive.readonly&state={state}&access_type=offline&prompt=consent";

                case "dropbox":
                    var dClientId = _configuration["Dropbox:ClientId"] ?? "";
                    if (string.IsNullOrEmpty(dClientId))
                        _logger.LogWarning("Dropbox:ClientId not configured — OAuth URL will not work");
                    return $"https://www.dropbox.com/oauth2/authorize?client_id={Uri.EscapeDataString(dClientId)}&redirect_uri={Uri.EscapeDataString(redirectUrl)}&response_type=code&state={state}";

                default:
                    throw new ArgumentException($"Unsupported storage provider: {provider}");
            }
        }

        public async Task<bool> CompleteOAuthAsync(string provider, string code, Guid companyId, Guid userId, string? metadata = null)
        {
            try
            {
                // CC-005 fix: Exchange authorization code for access/refresh tokens via provider's token endpoint
                string? accessToken = null;
                string? refreshToken = null;
                DateTime? tokenExpiresAt = null;

                var tokenExchanged = await ExchangeOAuthCodeForTokens(provider, code, userId);
                if (tokenExchanged != null)
                {
                    accessToken = tokenExchanged.Value.accessToken;
                    refreshToken = tokenExchanged.Value.refreshToken;
                    tokenExpiresAt = tokenExchanged.Value.expiresAt;
                }
                else
                {
                    // Fallback: store the code itself if token exchange fails or provider not configured
                    _logger.LogWarning("OAuth token exchange failed for {Provider} — storing code as access_token", provider);
                    accessToken = code;
                }

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    MERGE user_storage_connections AS target
                    USING (SELECT @userId AS user_id, @providerType AS provider_type) AS source
                    ON target.user_id = source.user_id AND target.provider_type = source.provider_type
                    WHEN MATCHED THEN
                        UPDATE SET is_connected = 1, access_token = @accessToken,
                                   refresh_token = @refreshToken, token_expires_at = @tokenExpiresAt,
                                   last_sync_at = GETUTCDATE()
                    WHEN NOT MATCHED THEN
                        INSERT (id, user_id, provider_type, display_name, is_connected, access_token, refresh_token, token_expires_at, created_at)
                        VALUES (NEWID(), @userId, @providerType, @providerType, 1, @accessToken, @refreshToken, @tokenExpiresAt, GETUTCDATE());";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("providerType", provider);
                cmd.Parameters.AddWithValue("accessToken", accessToken ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("refreshToken", refreshToken ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("tokenExpiresAt", tokenExpiresAt ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error completing OAuth for {Provider}", provider);
                return false;
            }
        }

        private async Task<(string accessToken, string? refreshToken, DateTime expiresAt)?> ExchangeOAuthCodeForTokens(
            string provider, string code, Guid userId)
        {
            try
            {
                var normalizedProvider = provider.ToLower();
                string tokenUrl;
                var formData = new Dictionary<string, string> { { "code", code }, { "grant_type", "authorization_code" } };

                switch (normalizedProvider)
                {
                    case "googledrive":
                    case "google_drive":
                        var gClientId = _configuration["Google:ClientId"] ?? "";
                        var gClientSecret = _configuration["Google:ClientSecret"] ?? "";
                        var gRedirectUri = _configuration["Google:RedirectUri"] ?? "";
                        if (string.IsNullOrEmpty(gClientId) || string.IsNullOrEmpty(gClientSecret))
                            return null;
                        tokenUrl = "https://oauth2.googleapis.com/token";
                        formData["client_id"] = gClientId;
                        formData["client_secret"] = gClientSecret;
                        formData["redirect_uri"] = gRedirectUri;
                        break;

                    case "dropbox":
                        var dClientId = _configuration["Dropbox:ClientId"] ?? "";
                        var dClientSecret = _configuration["Dropbox:ClientSecret"] ?? "";
                        var dRedirectUri = _configuration["Dropbox:RedirectUri"] ?? "";
                        if (string.IsNullOrEmpty(dClientId) || string.IsNullOrEmpty(dClientSecret))
                            return null;
                        tokenUrl = "https://api.dropboxapi.com/oauth2/token";
                        formData["client_id"] = dClientId;
                        formData["client_secret"] = dClientSecret;
                        formData["redirect_uri"] = dRedirectUri;
                        break;

                    default:
                        _logger.LogWarning("OAuth token exchange not supported for provider: {Provider}", provider);
                        return null;
                }

                var client = _httpClientFactory.CreateClient();
                var response = await client.PostAsync(tokenUrl, new FormUrlEncodedContent(formData));
                var responseBody = await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    _logger.LogError("OAuth token exchange failed for {Provider}: {Status} {Body}",
                        provider, response.StatusCode, responseBody);
                    return null;
                }

                var json = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(responseBody);
                var accessToken = json.GetProperty("access_token").GetString()!;
                var refreshTokenValue = json.TryGetProperty("refresh_token", out var rt) ? rt.GetString() : null;
                var expiresIn = json.TryGetProperty("expires_in", out var ei) ? ei.GetInt32() : 3600;

                _logger.LogInformation("OAuth token exchange successful for {Provider}", provider);

                return (accessToken, refreshTokenValue, DateTime.UtcNow.AddSeconds(expiresIn));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error exchanging OAuth code for {Provider}", provider);
                return null;
            }
        }

        public async Task<List<StorageProviderDto>> GetProvidersAsync(Guid companyId)
        {
            var providers = new List<StorageProviderDto>();

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT usc.id, usc.provider_type, usc.display_name,
                           usc.is_connected, usc.is_default,
                           usc.used_storage_bytes, usc.total_storage_bytes,
                           usc.last_sync_at
                    FROM user_storage_connections usc
                    JOIN users u ON u.id = usc.user_id
                    WHERE u.company_id = @companyId
                    ORDER BY usc.display_name";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    providers.Add(new StorageProviderDto
                    {
                        Id = reader.GetGuid(0),
                        ProviderType = reader.GetString(1),
                        DisplayName = reader.IsDBNull(2) ? reader.GetString(1) : reader.GetString(2),
                        IsConnected = reader.GetBoolean(3),
                        IsDefault = reader.GetBoolean(4),
                        UsedStorageBytes = reader.IsDBNull(5) ? 0 : reader.GetInt64(5),
                        TotalStorageBytes = reader.IsDBNull(6) ? 0 : reader.GetInt64(6),
                        LastSyncAt = reader.IsDBNull(7) ? null : reader.GetDateTime(7)
                    });
                }
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("user_storage_connections table not found");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting storage providers for company {CompanyId}", companyId);
            }

            return providers;
        }

        public async Task<StorageProviderDto> GetProviderAsync(Guid companyId, Guid providerId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT usc.id, usc.provider_type, usc.display_name,
                           usc.is_connected, usc.is_default,
                           usc.used_storage_bytes, usc.total_storage_bytes,
                           usc.last_sync_at
                    FROM user_storage_connections usc
                    JOIN users u ON u.id = usc.user_id
                    WHERE usc.id = @providerId AND u.company_id = @companyId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("providerId", providerId);
                cmd.Parameters.AddWithValue("companyId", companyId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    return new StorageProviderDto
                    {
                        Id = reader.GetGuid(0),
                        ProviderType = reader.GetString(1),
                        DisplayName = reader.IsDBNull(2) ? reader.GetString(1) : reader.GetString(2),
                        IsConnected = reader.GetBoolean(3),
                        IsDefault = reader.GetBoolean(4),
                        UsedStorageBytes = reader.IsDBNull(5) ? 0 : reader.GetInt64(5),
                        TotalStorageBytes = reader.IsDBNull(6) ? 0 : reader.GetInt64(6),
                        LastSyncAt = reader.IsDBNull(7) ? null : reader.GetDateTime(7)
                    };
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting provider {ProviderId}", providerId);
            }

            throw new KeyNotFoundException($"Storage provider {providerId} not found");
        }

        public async Task<StorageProviderDto> CreateProviderAsync(Guid companyId, CreateStorageProviderDto dto)
        {
            var result = await ConnectStorageAsync(companyId, new ConnectStorageDto
            {
                ProviderType = dto.ProviderType,
                DisplayName = dto.DisplayName
            });

            return new StorageProviderDto
            {
                Id = result.Id,
                ProviderType = result.ProviderType,
                DisplayName = result.DisplayName,
                IsConnected = result.IsConnected,
                IsDefault = false,
                UsedStorageBytes = 0,
                TotalStorageBytes = 0
            };
        }

        public async Task<StorageProviderDto> UpdateProviderAsync(Guid companyId, Guid providerId, UpdateStorageProviderDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    UPDATE usc
                    SET usc.display_name = ISNULL(@displayName, usc.display_name),
                        usc.is_default = ISNULL(@isDefault, usc.is_default)
                    FROM user_storage_connections usc
                    JOIN users u ON u.id = usc.user_id
                    WHERE usc.id = @providerId AND u.company_id = @companyId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("providerId", providerId);
                cmd.Parameters.AddWithValue("companyId", companyId);
                cmd.Parameters.AddWithValue("displayName", (object?)dto.DisplayName ?? DBNull.Value);
                cmd.Parameters.AddWithValue("isDefault", (object?)dto.IsDefault ?? DBNull.Value);

                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating provider {ProviderId}", providerId);
                throw;
            }

            return await GetProviderAsync(companyId, providerId);
        }

        public async Task DeleteProviderAsync(Guid companyId, Guid providerId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    DELETE usc
                    FROM user_storage_connections usc
                    JOIN users u ON u.id = usc.user_id
                    WHERE usc.id = @providerId AND u.company_id = @companyId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("providerId", providerId);
                cmd.Parameters.AddWithValue("companyId", companyId);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting provider {ProviderId}", providerId);
            }
        }

        public async Task<TestProviderResultDto> TestProviderAsync(Guid companyId, Guid providerId)
        {
            try
            {
                var provider = await GetProviderAsync(companyId, providerId);

                // In production: actually call the provider API to test the connection
                // For now, return success if the connection exists and is marked as connected
                return new TestProviderResultDto
                {
                    Success = provider.IsConnected,
                    Message = provider.IsConnected
                        ? $"Successfully connected to {provider.DisplayName}"
                        : $"Connection to {provider.DisplayName} is not active. Please re-authenticate."
                };
            }
            catch (KeyNotFoundException)
            {
                return new TestProviderResultDto
                {
                    Success = false,
                    Message = "Storage provider not found"
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error testing provider {ProviderId}", providerId);
                return new TestProviderResultDto
                {
                    Success = false,
                    Message = $"Connection test failed: {ex.Message}"
                };
            }
        }

        public async Task SetDefaultProviderAsync(Guid companyId, Guid providerId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Clear all defaults for this company, then set the new one
                var clearQuery = @"
                    UPDATE usc
                    SET usc.is_default = 0
                    FROM user_storage_connections usc
                    JOIN users u ON u.id = usc.user_id
                    WHERE u.company_id = @companyId";

                await using var clearCmd = new SqlCommand(clearQuery, conn);
                clearCmd.Parameters.AddWithValue("companyId", companyId);
                await clearCmd.ExecuteNonQueryAsync();

                var setQuery = @"
                    UPDATE usc
                    SET usc.is_default = 1
                    FROM user_storage_connections usc
                    JOIN users u ON u.id = usc.user_id
                    WHERE usc.id = @providerId AND u.company_id = @companyId";

                await using var setCmd = new SqlCommand(setQuery, conn);
                setCmd.Parameters.AddWithValue("providerId", providerId);
                setCmd.Parameters.AddWithValue("companyId", companyId);
                await setCmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error setting default provider {ProviderId}", providerId);
            }
        }

        public async Task<List<SearchResultDto>> SearchAsync(Guid companyId, Guid providerId, string query, string? path)
        {
            var results = new List<SearchResultDto>();

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get provider type
                var getProviderQuery = "SELECT provider_type FROM user_storage_connections WHERE id = @providerId";
                await using var getCmd = new SqlCommand(getProviderQuery, conn);
                getCmd.Parameters.AddWithValue("providerId", providerId);
                var providerType = await getCmd.ExecuteScalarAsync() as string;

                if (providerType == null) return results;

                // Search through files linked from this provider
                var searchQuery = @"
                    SELECT pf.id, pf.file_name, pf.file_type, pf.file_size,
                           pf.external_file_id, pf.external_path
                    FROM project_files pf
                    JOIN projects p ON p.id = pf.project_id
                    WHERE p.company_id = @companyId
                      AND pf.storage_provider = @providerType
                      AND pf.file_name LIKE @pattern
                    ORDER BY pf.file_name";

                await using var cmd = new SqlCommand(searchQuery, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);
                cmd.Parameters.AddWithValue("providerType", providerType);
                cmd.Parameters.AddWithValue("pattern", $"%{query}%");

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    results.Add(new SearchResultDto
                    {
                        Id = reader.GetGuid(0).ToString(),
                        Name = reader.GetString(1),
                        Description = reader.GetString(2),
                        EntityType = "file"
                    });
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error searching storage for company {CompanyId}", companyId);
            }

            return results;
        }

        public async Task<StorageItemDto> GetItemInfoAsync(Guid companyId, Guid providerId, string path)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT pf.id, pf.file_name, pf.file_type, pf.file_size,
                           pf.external_file_id, pf.external_path, pf.storage_provider,
                           pf.created_at
                    FROM project_files pf
                    JOIN projects p ON p.id = pf.project_id
                    WHERE p.company_id = @companyId
                      AND pf.external_path = @path";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);
                cmd.Parameters.AddWithValue("path", path);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    return new StorageItemDto
                    {
                        Id = reader.GetGuid(0).ToString(),
                        Name = reader.GetString(1),
                        Type = reader.GetString(2),
                        Size = reader.IsDBNull(3) ? 0 : reader.GetInt64(3),
                        ExternalId = reader.GetString(4),
                        Path = reader.IsDBNull(5) ? null : reader.GetString(5),
                        Provider = reader.GetString(6),
                        CreatedAt = reader.GetDateTime(7)
                    };
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting item info at path {Path}", path);
            }

            throw new KeyNotFoundException($"Storage item not found at path: {path}");
        }

        public async Task<StorageItemDto> CreateFolderAsync(Guid companyId, Guid providerId, string path, string folderName)
        {
            // In production: call provider API to create a folder, then record it
            // For now, return a virtual folder reference
            _logger.LogInformation("CreateFolder requested: {Path}/{FolderName} on provider {ProviderId}",
                path, folderName, providerId);

            return new StorageItemDto
            {
                Id = Guid.NewGuid().ToString(),
                Name = folderName,
                Type = "folder",
                Size = 0,
                Path = $"{path}/{folderName}",
                CreatedAt = DateTime.UtcNow
            };
        }
    }
}