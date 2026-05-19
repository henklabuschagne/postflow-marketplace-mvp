using Google.Apis.Auth.OAuth2;
using Google.Apis.Auth.OAuth2.Flows;
using Google.Apis.Auth.OAuth2.Responses;
using Google.Apis.Drive.v3;
using Google.Apis.Services;
using Microsoft.Data.SqlClient;
using PostFlow.API.Models.DTOs;
using PostFlow.API.Models.Entities;
using System.Data;

namespace PostFlow.API.Services
{
    public interface IGoogleDriveService
    {
        Task<string> GetAuthorizationUrl(int userId);
        Task<GoogleDriveAuthResponseDto> HandleOAuthCallback(string code, string state);
        Task<GoogleDriveFileDto> LinkFile(LinkGoogleDriveFileDto request);
        Task<Stream> GetFileStream(int fileId, int userId);
        Task<GoogleDriveFileDto> GetFileInfo(int fileId);
        Task<List<GoogleDriveFileDto>> GetVersionFiles(int versionId);
    }

    public class GoogleDriveService : IGoogleDriveService
    {
        private readonly IConfiguration _configuration;
        private readonly string _connectionString;
        private readonly string _clientId;
        private readonly string _clientSecret;
        private readonly string _redirectUri;
        private readonly string[] _scopes;

        public GoogleDriveService(IConfiguration configuration)
        {
            _configuration = configuration;
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _clientId = configuration["GoogleDrive:ClientId"];
            _clientSecret = configuration["GoogleDrive:ClientSecret"];
            _redirectUri = configuration["GoogleDrive:RedirectUri"];
            _scopes = configuration.GetSection("GoogleDrive:Scopes").Get<string[]>();
        }

        public async Task<string> GetAuthorizationUrl(int userId)
        {
            var flow = new GoogleAuthorizationCodeFlow(new GoogleAuthorizationCodeFlow.Initializer
            {
                ClientSecrets = new ClientSecrets
                {
                    ClientId = _clientId,
                    ClientSecret = _clientSecret
                },
                Scopes = _scopes
            });

            var authorizationUrl = flow.CreateAuthorizationCodeRequest(_redirectUri);
            authorizationUrl.State = userId.ToString(); // Pass userId as state

            return authorizationUrl.Build().ToString();
        }

        public async Task<GoogleDriveAuthResponseDto> HandleOAuthCallback(string code, string state)
        {
            try
            {
                var userId = int.Parse(state);

                var flow = new GoogleAuthorizationCodeFlow(new GoogleAuthorizationCodeFlow.Initializer
                {
                    ClientSecrets = new ClientSecrets
                    {
                        ClientId = _clientId,
                        ClientSecret = _clientSecret
                    },
                    Scopes = _scopes
                });

                var tokenResponse = await flow.ExchangeCodeForTokenAsync(
                    userId.ToString(),
                    code,
                    _redirectUri,
                    CancellationToken.None
                );

                // Save to database
                int connectionId = await SaveStorageConnection(
                    userId,
                    "GoogleDrive",
                    tokenResponse.AccessToken,
                    tokenResponse.RefreshToken,
                    tokenResponse.IssuedUtc.AddSeconds(tokenResponse.ExpiresInSeconds ?? 3600),
                    string.Join(" ", _scopes)
                );

                return new GoogleDriveAuthResponseDto
                {
                    ConnectionId = connectionId,
                    ProviderName = "GoogleDrive",
                    IsConnected = true,
                    ExpiresAt = tokenResponse.IssuedUtc.AddSeconds(tokenResponse.ExpiresInSeconds ?? 3600),
                    Message = "Successfully connected to Google Drive"
                };
            }
            catch (Exception ex)
            {
                return new GoogleDriveAuthResponseDto
                {
                    IsConnected = false,
                    Message = $"Failed to connect: {ex.Message}"
                };
            }
        }

        public async Task<GoogleDriveFileDto> LinkFile(LinkGoogleDriveFileDto request)
        {
            // Get user's Google Drive connection
            var connection = await GetUserConnection(request.UserId, "GoogleDrive");
            if (connection == null)
                throw new Exception("User not connected to Google Drive");

            // Get file metadata from Google Drive
            var driveService = await GetDriveService(connection);
            var fileRequest = driveService.Files.Get(request.GoogleDriveFileId);
            fileRequest.Fields = "id, name, mimeType, size, thumbnailLink, webViewLink, videoMediaMetadata";
            var file = await fileRequest.ExecuteAsync();

            // Extract duration for video files
            int? duration = null;
            if (file.VideoMediaMetadata != null && file.VideoMediaMetadata.DurationMillis.HasValue)
            {
                duration = (int)(file.VideoMediaMetadata.DurationMillis.Value / 1000);
            }

            // Save to database
            int fileId = await SaveProjectFile(
                request.ProjectId,
                request.VersionId,
                connection.ConnectionId,
                file.Id,
                file.Name,
                GetFileType(file.MimeType),
                file.Size,
                duration,
                file.ThumbnailLink,
                file.WebViewLink,
                file.MimeType,
                request.UserId
            );

            return new GoogleDriveFileDto
            {
                FileId = fileId,
                ExternalFileId = file.Id,
                FileName = file.Name,
                FileType = GetFileType(file.MimeType),
                MimeType = file.MimeType,
                FileSize = file.Size,
                Duration = duration,
                ThumbnailUrl = file.ThumbnailLink,
                WebViewLink = file.WebViewLink,
                StreamingUrl = $"/api/googledrive/stream/{fileId}",
                CreatedDate = DateTime.UtcNow
            };
        }

        public async Task<Stream> GetFileStream(int fileId, int userId)
        {
            // Get file info from database
            var fileInfo = await GetProjectFileFromDb(fileId);
            if (fileInfo == null)
                throw new Exception("File not found");

            // Get connection
            var connection = await GetUserConnectionById(fileInfo.ConnectionId);
            if (connection == null)
                throw new Exception("Storage connection not found");

            // Check if token needs refresh
            if (connection.TokenExpiresAt.HasValue && connection.TokenExpiresAt.Value <= DateTime.UtcNow.AddMinutes(5))
            {
                connection = await RefreshToken(connection);
            }

            // Get file stream from Google Drive
            var driveService = await GetDriveService(connection);
            var request = driveService.Files.Get(fileInfo.ExternalFileId);
            
            var stream = new MemoryStream();
            await request.DownloadAsync(stream);
            stream.Position = 0;

            // Log streaming activity
            await LogStreamingActivity(fileId, userId);

            return stream;
        }

        public async Task<GoogleDriveFileDto> GetFileInfo(int fileId)
        {
            var fileInfo = await GetProjectFileFromDb(fileId);
            if (fileInfo == null)
                return null;

            return new GoogleDriveFileDto
            {
                FileId = fileInfo.FileId,
                ExternalFileId = fileInfo.ExternalFileId,
                FileName = fileInfo.FileName,
                FileType = fileInfo.FileType,
                MimeType = fileInfo.MimeType,
                FileSize = fileInfo.FileSize,
                Duration = fileInfo.Duration,
                ThumbnailUrl = fileInfo.ThumbnailUrl,
                WebViewLink = fileInfo.WebViewLink,
                StreamingUrl = $"/api/googledrive/stream/{fileInfo.FileId}",
                CreatedDate = fileInfo.CreatedDate
            };
        }

        public async Task<List<GoogleDriveFileDto>> GetVersionFiles(int versionId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand("usp_GetVersionFiles", connection);
            command.CommandType = CommandType.StoredProcedure;
            command.Parameters.AddWithValue("@VersionId", versionId);

            await connection.OpenAsync();
            using var reader = await command.ExecuteReaderAsync();

            var files = new List<GoogleDriveFileDto>();
            while (await reader.ReadAsync())
            {
                files.Add(new GoogleDriveFileDto
                {
                    FileId = reader.GetInt32("FileId"),
                    ExternalFileId = reader.GetString("ExternalFileId"),
                    FileName = reader.GetString("FileName"),
                    FileType = reader.GetString("FileType"),
                    MimeType = reader.IsDBNull("MimeType") ? null : reader.GetString("MimeType"),
                    FileSize = reader.IsDBNull("FileSize") ? null : reader.GetInt64("FileSize"),
                    Duration = reader.IsDBNull("Duration") ? null : reader.GetInt32("Duration"),
                    ThumbnailUrl = reader.IsDBNull("ThumbnailUrl") ? null : reader.GetString("ThumbnailUrl"),
                    WebViewLink = reader.IsDBNull("WebViewLink") ? null : reader.GetString("WebViewLink"),
                    StreamingUrl = $"/api/googledrive/stream/{reader.GetInt32("FileId")}",
                    CreatedDate = reader.GetDateTime("CreatedDate")
                });
            }

            return files;
        }

        // Private helper methods

        private async Task<DriveService> GetDriveService(UserStorageConnection connection)
        {
            var credential = new UserCredential(
                new GoogleAuthorizationCodeFlow(new GoogleAuthorizationCodeFlow.Initializer
                {
                    ClientSecrets = new ClientSecrets
                    {
                        ClientId = _clientId,
                        ClientSecret = _clientSecret
                    }
                }),
                connection.UserId.ToString(),
                new TokenResponse
                {
                    AccessToken = connection.AccessToken,
                    RefreshToken = connection.RefreshToken,
                    ExpiresInSeconds = 3600
                }
            );

            return new DriveService(new BaseClientService.Initializer
            {
                HttpClientInitializer = credential,
                ApplicationName = "PostFlow"
            });
        }

        private async Task<UserStorageConnection> RefreshToken(UserStorageConnection connection)
        {
            var flow = new GoogleAuthorizationCodeFlow(new GoogleAuthorizationCodeFlow.Initializer
            {
                ClientSecrets = new ClientSecrets
                {
                    ClientId = _clientId,
                    ClientSecret = _clientSecret
                }
            });

            var tokenResponse = await flow.RefreshTokenAsync(
                connection.UserId.ToString(),
                connection.RefreshToken,
                CancellationToken.None
            );

            // Update database
            await SaveStorageConnection(
                connection.UserId,
                "GoogleDrive",
                tokenResponse.AccessToken,
                connection.RefreshToken,
                tokenResponse.IssuedUtc.AddSeconds(tokenResponse.ExpiresInSeconds ?? 3600),
                connection.Scope
            );

            connection.AccessToken = tokenResponse.AccessToken;
            connection.TokenExpiresAt = tokenResponse.IssuedUtc.AddSeconds(tokenResponse.ExpiresInSeconds ?? 3600);

            return connection;
        }

        private async Task<int> SaveStorageConnection(int userId, string providerName, string accessToken, 
            string refreshToken, DateTime? expiresAt, string scope)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand("usp_SaveUserStorageConnection", connection);
            command.CommandType = CommandType.StoredProcedure;

            command.Parameters.AddWithValue("@UserId", userId);
            command.Parameters.AddWithValue("@ProviderName", providerName);
            command.Parameters.AddWithValue("@AccessToken", accessToken);
            command.Parameters.AddWithValue("@RefreshToken", refreshToken ?? (object)DBNull.Value);
            command.Parameters.AddWithValue("@TokenExpiresAt", expiresAt ?? (object)DBNull.Value);
            command.Parameters.AddWithValue("@Scope", scope ?? (object)DBNull.Value);

            var connectionIdParam = new SqlParameter("@ConnectionId", SqlDbType.Int)
            {
                Direction = ParameterDirection.Output
            };
            command.Parameters.Add(connectionIdParam);

            await connection.OpenAsync();
            await command.ExecuteNonQueryAsync();

            return (int)connectionIdParam.Value;
        }

        private async Task<int> SaveProjectFile(int projectId, int versionId, int connectionId, 
            string externalFileId, string fileName, string fileType, long? fileSize, int? duration,
            string thumbnailUrl, string webViewLink, string mimeType, int uploadedBy)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand("usp_SaveProjectFile", connection);
            command.CommandType = CommandType.StoredProcedure;

            command.Parameters.AddWithValue("@ProjectId", projectId);
            command.Parameters.AddWithValue("@VersionId", versionId);
            command.Parameters.AddWithValue("@ConnectionId", connectionId);
            command.Parameters.AddWithValue("@ExternalFileId", externalFileId);
            command.Parameters.AddWithValue("@FileName", fileName);
            command.Parameters.AddWithValue("@FileType", fileType);
            command.Parameters.AddWithValue("@FileSize", fileSize ?? (object)DBNull.Value);
            command.Parameters.AddWithValue("@Duration", duration ?? (object)DBNull.Value);
            command.Parameters.AddWithValue("@ThumbnailUrl", thumbnailUrl ?? (object)DBNull.Value);
            command.Parameters.AddWithValue("@ExternalUrl", (object)DBNull.Value);
            command.Parameters.AddWithValue("@WebViewLink", webViewLink ?? (object)DBNull.Value);
            command.Parameters.AddWithValue("@MimeType", mimeType ?? (object)DBNull.Value);
            command.Parameters.AddWithValue("@UploadedBy", uploadedBy);

            var fileIdParam = new SqlParameter("@FileId", SqlDbType.Int)
            {
                Direction = ParameterDirection.Output
            };
            command.Parameters.Add(fileIdParam);

            await connection.OpenAsync();
            await command.ExecuteNonQueryAsync();

            return (int)fileIdParam.Value;
        }

        private async Task<UserStorageConnection> GetUserConnection(int userId, string providerName)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand("usp_GetUserStorageConnection", connection);
            command.CommandType = CommandType.StoredProcedure;
            command.Parameters.AddWithValue("@UserId", userId);
            command.Parameters.AddWithValue("@ProviderName", providerName);

            await connection.OpenAsync();
            using var reader = await command.ExecuteReaderAsync();

            if (await reader.ReadAsync())
            {
                return new UserStorageConnection
                {
                    ConnectionId = reader.GetInt32("ConnectionId"),
                    UserId = reader.GetInt32("UserId"),
                    ProviderId = reader.GetInt32("ProviderId"),
                    AccessToken = reader.GetString("AccessToken"),
                    RefreshToken = reader.IsDBNull("RefreshToken") ? null : reader.GetString("RefreshToken"),
                    TokenExpiresAt = reader.IsDBNull("TokenExpiresAt") ? null : reader.GetDateTime("TokenExpiresAt"),
                    Scope = reader.IsDBNull("Scope") ? null : reader.GetString("Scope")
                };
            }

            return null;
        }

        private async Task<UserStorageConnection> GetUserConnectionById(int connectionId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand(@"
                SELECT ConnectionId, UserId, ProviderId, AccessToken, RefreshToken, 
                       TokenExpiresAt, Scope, IsActive
                FROM UserStorageConnections 
                WHERE ConnectionId = @ConnectionId AND IsActive = 1", connection);
            
            command.Parameters.AddWithValue("@ConnectionId", connectionId);

            await connection.OpenAsync();
            using var reader = await command.ExecuteReaderAsync();

            if (await reader.ReadAsync())
            {
                return new UserStorageConnection
                {
                    ConnectionId = reader.GetInt32("ConnectionId"),
                    UserId = reader.GetInt32("UserId"),
                    ProviderId = reader.GetInt32("ProviderId"),
                    AccessToken = reader.GetString("AccessToken"),
                    RefreshToken = reader.IsDBNull("RefreshToken") ? null : reader.GetString("RefreshToken"),
                    TokenExpiresAt = reader.IsDBNull("TokenExpiresAt") ? null : reader.GetDateTime("TokenExpiresAt"),
                    Scope = reader.IsDBNull("Scope") ? null : reader.GetString("Scope")
                };
            }

            return null;
        }

        private async Task<ProjectFile> GetProjectFileFromDb(int fileId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand("usp_GetProjectFile", connection);
            command.CommandType = CommandType.StoredProcedure;
            command.Parameters.AddWithValue("@FileId", fileId);

            await connection.OpenAsync();
            using var reader = await command.ExecuteReaderAsync();

            if (await reader.ReadAsync())
            {
                return new ProjectFile
                {
                    FileId = reader.GetInt32("FileId"),
                    ProjectId = reader.GetInt32("ProjectId"),
                    VersionId = reader.GetInt32("VersionId"),
                    ConnectionId = reader.GetInt32("ConnectionId"),
                    ExternalFileId = reader.GetString("ExternalFileId"),
                    FileName = reader.GetString("FileName"),
                    FileType = reader.GetString("FileType"),
                    FileSize = reader.IsDBNull("FileSize") ? null : reader.GetInt64("FileSize"),
                    Duration = reader.IsDBNull("Duration") ? null : reader.GetInt32("Duration"),
                    ThumbnailUrl = reader.IsDBNull("ThumbnailUrl") ? null : reader.GetString("ThumbnailUrl"),
                    WebViewLink = reader.IsDBNull("WebViewLink") ? null : reader.GetString("WebViewLink"),
                    MimeType = reader.IsDBNull("MimeType") ? null : reader.GetString("MimeType"),
                    CreatedDate = reader.GetDateTime("CreatedDate")
                };
            }

            return null;
        }

        private async Task LogStreamingActivity(int fileId, int userId)
        {
            using var connection = new SqlConnection(_connectionString);
            using var command = new SqlCommand("usp_LogFileStreaming", connection);
            command.CommandType = CommandType.StoredProcedure;
            command.Parameters.AddWithValue("@FileId", fileId);
            command.Parameters.AddWithValue("@UserId", userId);

            await connection.OpenAsync();
            await command.ExecuteNonQueryAsync();
        }

        private string GetFileType(string mimeType)
        {
            if (mimeType == null) return "unknown";

            if (mimeType.StartsWith("video/")) return "video";
            if (mimeType.StartsWith("audio/")) return "audio";
            if (mimeType.StartsWith("image/")) return "image";

            return "other";
        }
    }
}
