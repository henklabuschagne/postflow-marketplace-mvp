using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    /// <summary>
    /// User preferences controller.
    /// Stores per-user UI/notification preferences as a JSON blob on the users table
    /// (column: preferences NVARCHAR(MAX)).
    /// 
    /// If the column doesn't exist yet, the controller falls back to sensible defaults
    /// and logs a warning so the migration can be applied separately.
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/v1/preferences")]
    public class PreferencesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<PreferencesController> _logger;

        public PreferencesController(IConfiguration configuration, ILogger<PreferencesController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Connection string not found");
            _logger = logger;
        }

        // GET: api/v1/preferences
        [HttpGet]
        public async Task<ActionResult<UserPreferencesDto>> GetPreferences()
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var prefs = await LoadPreferences(conn, userId);
                return Ok(prefs);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching preferences");
                return StatusCode(500, new { error = "Failed to fetch preferences" });
            }
        }

        // PUT: api/v1/preferences
        [HttpPut]
        public async Task<ActionResult<UserPreferencesDto>> UpdatePreferences([FromBody] UserPreferencesDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var json = JsonConvert.SerializeObject(dto);

                var query = @"
                    UPDATE users SET preferences = @prefs, updated_at = GETUTCDATE()
                    WHERE id = @userId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("prefs", json);

                var rows = await cmd.ExecuteNonQueryAsync();
                if (rows == 0)
                {
                    return NotFound(new { error = "User not found" });
                }

                return Ok(dto);
            }
            catch (SqlException sqlEx) when (sqlEx.Message.Contains("Invalid column name 'preferences'"))
            {
                _logger.LogWarning("preferences column not yet added to users table — returning defaults");
                return Ok(DefaultPreferences());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating preferences");
                return StatusCode(500, new { error = "Failed to update preferences" });
            }
        }

        // PUT: api/v1/preferences/email/{key}
        [HttpPut("email/{key}")]
        public async Task<ActionResult<UserPreferencesDto>> UpdateEmailPref(string key, [FromBody] PrefValueDto body)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var prefs = await LoadPreferences(conn, userId);
                prefs.EmailNotifications[key] = body.Value;

                var json = JsonConvert.SerializeObject(prefs);

                var query = "UPDATE users SET preferences = @prefs, updated_at = GETUTCDATE() WHERE id = @userId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("prefs", json);
                await cmd.ExecuteNonQueryAsync();

                return Ok(prefs);
            }
            catch (SqlException sqlEx) when (sqlEx.Message.Contains("Invalid column name 'preferences'"))
            {
                _logger.LogWarning("preferences column not yet added to users table — returning defaults");
                return Ok(DefaultPreferences());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating email preference");
                return StatusCode(500, new { error = "Failed to update preference" });
            }
        }

        // PUT: api/v1/preferences/in-app/{key}
        [HttpPut("in-app/{key}")]
        public async Task<ActionResult<UserPreferencesDto>> UpdateInAppPref(string key, [FromBody] PrefValueDto body)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var prefs = await LoadPreferences(conn, userId);
                prefs.InAppNotifications[key] = body.Value;

                var json = JsonConvert.SerializeObject(prefs);

                var query = "UPDATE users SET preferences = @prefs, updated_at = GETUTCDATE() WHERE id = @userId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("prefs", json);
                await cmd.ExecuteNonQueryAsync();

                return Ok(prefs);
            }
            catch (SqlException sqlEx) when (sqlEx.Message.Contains("Invalid column name 'preferences'"))
            {
                _logger.LogWarning("preferences column not yet added to users table — returning defaults");
                return Ok(DefaultPreferences());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating in-app preference");
                return StatusCode(500, new { error = "Failed to update preference" });
            }
        }

        // PATCH: api/v1/preferences/theme
        [HttpPatch("theme")]
        public async Task<ActionResult<UserPreferencesDto>> UpdateTheme([FromBody] PrefValueDto body)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var prefs = await LoadPreferences(conn, userId);
                prefs.Theme = body.Value.ToString();

                var json = JsonConvert.SerializeObject(prefs);

                var query = "UPDATE users SET preferences = @prefs, updated_at = GETUTCDATE() WHERE id = @userId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("prefs", json);
                await cmd.ExecuteNonQueryAsync();

                return Ok(prefs);
            }
            catch (SqlException sqlEx) when (sqlEx.Message.Contains("Invalid column name 'preferences'"))
            {
                _logger.LogWarning("preferences column not yet added to users table — returning defaults");
                return Ok(DefaultPreferences());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating theme preference");
                return StatusCode(500, new { error = "Failed to update preference" });
            }
        }

        // ─── Helpers ────────────────────────────────────────────────────

        private Guid GetCurrentUserId()
        {
            var idStr = User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value;
            if (string.IsNullOrEmpty(idStr) || !Guid.TryParse(idStr, out var userId))
            {
                throw new UnauthorizedAccessException("User ID not found in token");
            }
            return userId;
        }

        private async Task<UserPreferencesDto> LoadPreferences(SqlConnection conn, Guid userId)
        {
            try
            {
                var query = "SELECT preferences FROM users WHERE id = @userId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);

                var result = await cmd.ExecuteScalarAsync();
                if (result == null || result == DBNull.Value || string.IsNullOrWhiteSpace(result.ToString()))
                {
                    return DefaultPreferences();
                }

                return JsonConvert.DeserializeObject<UserPreferencesDto>(result.ToString())
                    ?? DefaultPreferences();
            }
            catch (SqlException sqlEx) when (sqlEx.Message.Contains("Invalid column name 'preferences'"))
            {
                _logger.LogWarning("preferences column not yet added to users table — returning defaults");
                return DefaultPreferences();
            }
        }

        private static UserPreferencesDto DefaultPreferences()
        {
            return new UserPreferencesDto
            {
                Theme = "system",
                Language = "en",
                CompactMode = false,
                EmailNotifications = new Dictionary<string, bool>
                {
                    { "approvals", true },
                    { "comments", true },
                    { "mentions", true },
                    { "reviews", true },
                    { "system", true }
                },
                InAppNotifications = new Dictionary<string, bool>
                {
                    { "approvals", true },
                    { "comments", true },
                    { "mentions", true },
                    { "reviews", true },
                    { "system", true }
                }
            };
        }
    }

    // ─── DTOs ───────────────────────────────────────────────────────────

    public class UserPreferencesDto
    {
        public string Theme { get; set; } = "system";
        public string Language { get; set; } = "en";
        public bool CompactMode { get; set; }
        public Dictionary<string, bool> EmailNotifications { get; set; } = new();
        public Dictionary<string, bool> InAppNotifications { get; set; } = new();
    }

    public class PrefValueDto
    {
        public bool Value { get; set; }
    }
}