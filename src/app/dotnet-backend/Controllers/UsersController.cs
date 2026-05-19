using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using PostFlow.API.DTOs;
using System;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/users")]
    public class UsersController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<UsersController> _logger;

        public UsersController(IConfiguration configuration, ILogger<UsersController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("DefaultConnection string is not configured");
            _logger = logger;
        }

        // GET: api/v1/users/me
        [HttpGet("me")]
        public async Task<ActionResult> GetCurrentUser()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);
                
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT 
                        u.id, u.email, u.full_name, u.avatar_url, u.global_role, 
                        u.created_at, u.updated_at, u.company_id,
                        c.name as company_name, c.logo_url as company_logo
                    FROM users u
                    LEFT JOIN companies c ON c.id = u.company_id
                    WHERE u.id = @userId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { success = false, error = "User not found" });
                }

                var user = new
                {
                    id = reader.GetGuid(reader.GetOrdinal("id")),
                    email = reader.GetString(reader.GetOrdinal("email")),
                    fullName = reader.IsDBNull(reader.GetOrdinal("full_name")) ? null : reader.GetString(reader.GetOrdinal("full_name")),
                    avatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url")),
                    globalRole = reader.GetString(reader.GetOrdinal("global_role")),
                    createdAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                    updatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                    companyId = reader.IsDBNull(reader.GetOrdinal("company_id")) ? (Guid?)null : reader.GetGuid(reader.GetOrdinal("company_id")),
                    company = !reader.IsDBNull(reader.GetOrdinal("company_name")) ? new
                    {
                        name = reader.GetString(reader.GetOrdinal("company_name")),
                        logoUrl = reader.IsDBNull(reader.GetOrdinal("company_logo")) ? null : reader.GetString(reader.GetOrdinal("company_logo"))
                    } : null
                };

                return Ok(new { success = true, user });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching current user");
                return StatusCode(500, new { success = false, error = "Failed to fetch user" });
            }
        }

        // PUT: api/v1/users/me
        [HttpPut("me")]
        public async Task<ActionResult> UpdateCurrentUser([FromBody] UpdateUserDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);
                
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Build dynamic update query
                var updates = new List<string>();
                var cmd = new SqlCommand { Connection = conn };

                if (!string.IsNullOrWhiteSpace(dto.FullName))
                {
                    updates.Add("full_name = @fullName");
                    cmd.Parameters.AddWithValue("fullName", dto.FullName);
                }

                if (!string.IsNullOrWhiteSpace(dto.AvatarUrl))
                {
                    updates.Add("avatar_url = @avatarUrl");
                    cmd.Parameters.AddWithValue("avatarUrl", dto.AvatarUrl);
                }

                if (!string.IsNullOrWhiteSpace(dto.Password))
                {
                    // Hash new password
                    var salt = GenerateSalt();
                    var hashedPassword = HashPassword(dto.Password, salt);
                    updates.Add("password_hash = @passwordHash, salt = @salt");
                    cmd.Parameters.AddWithValue("passwordHash", hashedPassword);
                    cmd.Parameters.AddWithValue("salt", salt);
                }

                if (updates.Count == 0)
                {
                    return BadRequest(new { success = false, error = "No fields to update" });
                }

                updates.Add("updated_at = GETUTCDATE()");

                var updateQuery = $@"
                    UPDATE users 
                    SET {string.Join(", ", updates)}
                    WHERE id = @userId";

                cmd.CommandText = updateQuery;
                cmd.Parameters.AddWithValue("userId", userId);

                await cmd.ExecuteNonQueryAsync();

                // Fetch updated user
                var selectQuery = @"
                    SELECT 
                        u.id, u.email, u.full_name, u.avatar_url, u.global_role, 
                        u.created_at, u.updated_at, u.company_id,
                        c.name as company_name, c.logo_url as company_logo
                    FROM users u
                    LEFT JOIN companies c ON c.id = u.company_id
                    WHERE u.id = @userId";

                await using var selectCmd = new SqlCommand(selectQuery, conn);
                selectCmd.Parameters.AddWithValue("userId", userId);

                await using var reader = await selectCmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { success = false, error = "User not found after update" });
                }

                var user = new
                {
                    id = reader.GetGuid(reader.GetOrdinal("id")),
                    email = reader.GetString(reader.GetOrdinal("email")),
                    fullName = reader.IsDBNull(reader.GetOrdinal("full_name")) ? null : reader.GetString(reader.GetOrdinal("full_name")),
                    avatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url")),
                    globalRole = reader.GetString(reader.GetOrdinal("global_role")),
                    createdAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                    updatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                    companyId = reader.IsDBNull(reader.GetOrdinal("company_id")) ? (Guid?)null : reader.GetGuid(reader.GetOrdinal("company_id")),
                    company = !reader.IsDBNull(reader.GetOrdinal("company_name")) ? new
                    {
                        name = reader.GetString(reader.GetOrdinal("company_name")),
                        logoUrl = reader.IsDBNull(reader.GetOrdinal("company_logo")) ? null : reader.GetString(reader.GetOrdinal("company_logo"))
                    } : null
                };

                return Ok(new { success = true, user });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating current user");
                return StatusCode(500, new { success = false, error = "Failed to update user" });
            }
        }

        // Helper methods for password hashing
        private static string GenerateSalt()
        {
            byte[] saltBytes = new byte[32];
            using (var rng = RandomNumberGenerator.Create())
            {
                rng.GetBytes(saltBytes);
            }
            return Convert.ToBase64String(saltBytes);
        }

        private static string HashPassword(string password, string salt)
        {
            using (var sha256 = SHA256.Create())
            {
                var combined = Encoding.UTF8.GetBytes(password + salt);
                var hash = sha256.ComputeHash(combined);
                return Convert.ToBase64String(hash);
            }
        }
    }
}