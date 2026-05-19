using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using PostFlow.API.Services;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/share-links")]
    public class ShareLinksController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<ShareLinksController> _logger;
        private readonly IUserContext _userContext;

        public ShareLinksController(IConfiguration configuration, ILogger<ShareLinksController> logger, IUserContext userContext)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
            _userContext = userContext;
        }

        // POST: api/v1/share-links
        [HttpPost]
        public async Task<ActionResult<ShareLinkDto>> Create([FromBody] CreateShareLinkDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify project belongs to tenant before creating share link
                if (dto.ProjectId != null && !await TenantGuard.VerifyProjectTenantAsync(conn, dto.ProjectId, HttpContext))
                    return Forbid();

                var id = Guid.NewGuid();
                var token = Guid.NewGuid().ToString("N");
                var url = $"https://app.postflow.io/review/{token}";

                var insertQuery = @"INSERT INTO share_links (id, version_id, deliverable_id, project_id, token, url,
                    permissions, password_hash, expires_at, max_views, created_by, created_at, updated_at)
                    VALUES (@id, @versionId, @deliverableId, @projectId, @token, @url,
                    @permissions, @passwordHash, @expiresAt, @maxViews, @createdBy, GETUTCDATE(), GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("versionId", dto.VersionId);
                cmd.Parameters.AddWithValue("deliverableId", dto.DeliverableId ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("projectId", dto.ProjectId ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("token", token);
                cmd.Parameters.AddWithValue("url", url);
                cmd.Parameters.AddWithValue("permissions", dto.Permissions != null ? JsonConvert.SerializeObject(dto.Permissions) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("passwordHash", dto.Password != null ? BCryptHash(dto.Password) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("expiresAt", dto.ExpiresAt ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("maxViews", dto.MaxViews ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("createdBy", userId?.ToString() ?? "system");
                await cmd.ExecuteNonQueryAsync();

                return Ok(new ShareLinkDto { Id = id, Token = token, Url = url, VersionId = dto.VersionId, IsActive = true, CreatedAt = DateTime.UtcNow });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in share links"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // PATCH: api/v1/share-links/{linkId}
        [HttpPatch("{linkId}")]
        public async Task<ActionResult> Update(Guid linkId, [FromBody] UpdateShareLinkDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // MT-007 fix: verify share link belongs to the user's tenant
                if (!await VerifyShareLinkTenant(conn, linkId))
                    return Forbid();

                var updateQuery = @"UPDATE share_links SET
                    is_active = COALESCE(@isActive, is_active),
                    expires_at = COALESCE(@expiresAt, expires_at),
                    max_views = COALESCE(@maxViews, max_views),
                    permissions = COALESCE(@permissions, permissions),
                    updated_at = GETUTCDATE()
                    WHERE id = @id";
                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", linkId);
                cmd.Parameters.AddWithValue("isActive", dto.IsActive ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("expiresAt", dto.ExpiresAt ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("maxViews", dto.MaxViews ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("permissions", dto.Permissions != null ? JsonConvert.SerializeObject(dto.Permissions) : (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { updated = true });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in share links"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // DELETE: api/v1/share-links/{linkId}
        [HttpDelete("{linkId}")]
        public async Task<ActionResult> Revoke(Guid linkId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // MT-007 fix: verify share link belongs to the user's tenant
                if (!await VerifyShareLinkTenant(conn, linkId))
                    return Forbid();

                await using var cmd = new SqlCommand("UPDATE share_links SET is_active = 0, updated_at = GETUTCDATE() WHERE id = @id", conn);
                cmd.Parameters.AddWithValue("id", linkId);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { revoked = true });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in share links"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // GET: api/v1/share-links/{linkId}/analytics
        [HttpGet("{linkId}/analytics")]
        public async Task<ActionResult<ShareLinkAnalyticsDto>> GetAnalytics(Guid linkId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                var query = "SELECT * FROM share_link_access_logs WHERE share_link_id = @linkId ORDER BY accessed_at DESC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("linkId", linkId);

                var logs = new List<ShareLinkAccessDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    logs.Add(new ShareLinkAccessDto
                    {
                        AccessedAt = reader.GetDateTime(reader.GetOrdinal("accessed_at")),
                        AccessedBy = reader.IsDBNull(reader.GetOrdinal("accessed_by")) ? null : reader.GetString(reader.GetOrdinal("accessed_by")),
                        IpAddress = reader.IsDBNull(reader.GetOrdinal("ip_address")) ? null : reader.GetString(reader.GetOrdinal("ip_address")),
                    });
                }

                return Ok(new ShareLinkAnalyticsDto { LinkId = linkId, TotalViews = logs.Count, UniqueViewers = logs.Count, AccessLog = logs });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in share links"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // GET: api/v1/share-links/validate/{token} — public endpoint
        [AllowAnonymous]
        [HttpGet("validate/{token}")]
        public async Task<ActionResult> ValidateToken(string token)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                var query = "SELECT id, version_id, permissions, expires_at, max_views, view_count, is_active FROM share_links WHERE token = @token";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("token", token);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return NotFound(new { error = "Link not found" });

                var isActive = reader.GetBoolean(reader.GetOrdinal("is_active"));
                var expiresAt = reader.IsDBNull(reader.GetOrdinal("expires_at")) ? (DateTime?)null : reader.GetDateTime(reader.GetOrdinal("expires_at"));

                if (!isActive) return BadRequest(new { error = "Link has been revoked" });
                if (expiresAt.HasValue && expiresAt.Value < DateTime.UtcNow) return BadRequest(new { error = "Link has expired" });

                return Ok(new { valid = true, versionId = reader.GetString(reader.GetOrdinal("version_id")) });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in share links"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        private string BCryptHash(string password)
        {
            // CC-002 fix: Use PBKDF2-SHA256 (RFC 2898) with random salt — built-in, no NuGet needed.
            // Format: "{iterations}.{base64Salt}.{base64Hash}" — enables verification and future cost increase.
            const int iterations = 100_000;
            const int saltSize = 16;
            const int hashSize = 32;

            var salt = RandomNumberGenerator.GetBytes(saltSize);
            var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA256, hashSize);

            return $"{iterations}.{Convert.ToBase64String(salt)}.{Convert.ToBase64String(hash)}";
        }

        private bool VerifyPasswordHash(string password, string storedHash)
        {
            // Support verification of both new PBKDF2 format and legacy Base64 format
            var parts = storedHash.Split('.');
            if (parts.Length == 3 && int.TryParse(parts[0], out var iterations))
            {
                // New PBKDF2 format: "iterations.salt.hash"
                var salt = Convert.FromBase64String(parts[1]);
                var expectedHash = Convert.FromBase64String(parts[2]);
                var actualHash = Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA256, expectedHash.Length);
                return CryptographicOperations.FixedTimeEquals(actualHash, expectedHash);
            }

            // Legacy fallback: Base64-encoded plain text (migrates on next password set)
            var legacyHash = Convert.ToBase64String(System.Text.Encoding.UTF8.GetBytes(password));
            return string.Equals(storedHash, legacyHash, StringComparison.Ordinal);
        }

        private async Task<bool> VerifyShareLinkTenant(SqlConnection conn, Guid linkId)
        {
            var query = "SELECT project_id FROM share_links WHERE id = @linkId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("linkId", linkId);

            Guid? projectId = null;
            await using (var reader = await cmd.ExecuteReaderAsync())
            {
                if (!await reader.ReadAsync()) return false;
                projectId = reader.IsDBNull(reader.GetOrdinal("project_id")) ? (Guid?)null : reader.GetGuid(reader.GetOrdinal("project_id"));
            }
            // Reader is closed — safe to run another query on same connection

            if (projectId.HasValue && !await TenantGuard.VerifyProjectTenantAsync(conn, projectId.Value, HttpContext))
                return false;

            return true;
        }
    }
}