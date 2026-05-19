using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Caching.Memory;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Newtonsoft.Json;
using PostFlow.API.DTOs;

namespace PostFlow.API.Controllers
{
    [ApiController]
    [Route("api/v1/pricing")]
    public class PricingController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<PricingController> _logger;
        private readonly IMemoryCache _cache;
        private const string PricingTiersCacheKey = "pricing_tiers_active";

        public PricingController(IConfiguration configuration, ILogger<PricingController> logger, IMemoryCache cache)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("DefaultConnection string is not configured");
            _logger = logger;
            _cache = cache;
        }

        // GET: api/v1/pricing/tiers - Get all active pricing tiers (public for signup)
        // PERF-003 fix: Cached for 15 minutes — pricing data rarely changes
        [HttpGet("tiers")]
        [AllowAnonymous]
        public async Task<ActionResult<List<PricingTierDto>>> GetActiveTiers()
        {
            try
            {
                if (_cache.TryGetValue(PricingTiersCacheKey, out List<PricingTierDto>? cachedTiers) && cachedTiers != null)
                {
                    return Ok(cachedTiers);
                }

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT id, tier, name, description, 
                           price_monthly, price_yearly,
                           max_projects, max_users, max_storage_gb,
                           features, is_active
                    FROM pricing_tiers
                    WHERE is_active = 1
                    ORDER BY 
                        CASE WHEN price_monthly IS NULL THEN 0 ELSE 1 END, 
                        price_monthly";

                var tiers = new List<PricingTierDto>();

                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    // Parse features from JSON (could be object or array)
                    List<string> features = new List<string>();
                    if (!reader.IsDBNull(9))
                    {
                        var featuresJson = reader.GetString(9);
                        try
                        {
                            // Try to parse as array first
                            features = JsonConvert.DeserializeObject<List<string>>(featuresJson) ?? new List<string>();
                        }
                        catch
                        {
                            // If that fails, parse as object and extract keys where value is true
                            try
                            {
                                var featuresObj = JsonConvert.DeserializeObject<Dictionary<string, bool>>(featuresJson);
                                if (featuresObj != null)
                                {
                                    features = featuresObj.Where(kvp => kvp.Value).Select(kvp => kvp.Key).ToList();
                                }
                            }
                            catch
                            {
                                // If both fail, leave as empty list
                                _logger.LogWarning($"Could not parse features JSON: {featuresJson}");
                            }
                        }
                    }

                    tiers.Add(new PricingTierDto
                    {
                        Id = reader.GetGuid(0),
                        Tier = reader.GetString(1),
                        Name = reader.GetString(2),
                        Description = reader.IsDBNull(3) ? null : reader.GetString(3),
                        PriceMonthly = reader.IsDBNull(4) ? 0 : reader.GetDecimal(4),
                        PriceYearly = reader.IsDBNull(5) ? 0 : reader.GetDecimal(5),
                        MaxProjects = reader.IsDBNull(6) ? null : (int?)reader.GetInt32(6),
                        MaxUsers = reader.IsDBNull(7) ? null : (int?)reader.GetInt32(7),
                        MaxStorageGb = reader.IsDBNull(8) ? null : (int?)reader.GetInt32(8),
                        Features = features,
                        IsActive = reader.GetBoolean(10)
                    });
                }

                // Cache the result for 15 minutes
                _cache.Set(PricingTiersCacheKey, tiers, TimeSpan.FromMinutes(15));

                return Ok(tiers);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching pricing tiers");
                return StatusCode(500, new { error = "Failed to fetch pricing tiers" });
            }
        }

        // GET: api/v1/pricing/tiers/all - Get all tiers including inactive (admin only)
        [HttpGet("tiers/all")]
        [Authorize]
        public async Task<ActionResult<List<PricingTierDto>>> GetAllTiers()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check if user is super admin
                var isSuperAdmin = await IsSuperAdmin(conn, userId);
                if (!isSuperAdmin)
                {
                    return Forbid();
                }

                var query = @"
                    SELECT id, tier, name, description, 
                           price_monthly, price_yearly,
                           max_projects, max_users, max_storage_gb,
                           features, is_active, created_at, updated_at
                    FROM pricing_tiers
                    ORDER BY 
                        CASE tier
                            WHEN 'trial' THEN 1
                            WHEN 'per_project' THEN 2
                            WHEN 'professional' THEN 3
                            WHEN 'enterprise' THEN 4
                        END";

                var tiers = new List<PricingTierDto>();

                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    // Parse features from JSON (could be object or array)
                    List<string> features = new List<string>();
                    if (!reader.IsDBNull(9))
                    {
                        var featuresJson = reader.GetString(9);
                        try
                        {
                            // Try to parse as array first
                            features = JsonConvert.DeserializeObject<List<string>>(featuresJson) ?? new List<string>();
                        }
                        catch
                        {
                            // If that fails, parse as object and extract keys where value is true
                            try
                            {
                                var featuresObj = JsonConvert.DeserializeObject<Dictionary<string, bool>>(featuresJson);
                                if (featuresObj != null)
                                {
                                    features = featuresObj.Where(kvp => kvp.Value).Select(kvp => kvp.Key).ToList();
                                }
                            }
                            catch
                            {
                                // If both fail, leave as empty list
                                _logger.LogWarning($"Could not parse features JSON in GetAllTiers: {featuresJson}");
                            }
                        }
                    }

                    tiers.Add(new PricingTierDto
                    {
                        Id = reader.GetGuid(0),
                        Tier = reader.GetString(1),
                        Name = reader.GetString(2),
                        Description = reader.IsDBNull(3) ? null : reader.GetString(3),
                        PriceMonthly = reader.IsDBNull(4) ? 0 : reader.GetDecimal(4),
                        PriceYearly = reader.IsDBNull(5) ? 0 : reader.GetDecimal(5),
                        MaxProjects = reader.IsDBNull(6) ? null : (int?)reader.GetInt32(6),
                        MaxUsers = reader.IsDBNull(7) ? null : (int?)reader.GetInt32(7),
                        MaxStorageGb = reader.IsDBNull(8) ? null : (int?)reader.GetInt32(8),
                        Features = features,
                        IsActive = reader.GetBoolean(10),
                        CreatedAt = reader.GetDateTime(11),
                        UpdatedAt = reader.GetDateTime(12)
                    });
                }

                return Ok(tiers);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching all pricing tiers");
                return StatusCode(500, new { error = "Failed to fetch pricing tiers" });
            }
        }

        // POST: api/v1/pricing/tiers - Create or update pricing tier (admin only)
        [HttpPost("tiers")]
        [Authorize]
        public async Task<ActionResult<PricingTierDto>> UpsertTier([FromBody] UpsertPricingTierDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check if user is super admin
                var isSuperAdmin = await IsSuperAdmin(conn, userId);
                if (!isSuperAdmin)
                {
                    return Forbid();
                }

                // Check if tier exists
                var checkQuery = "SELECT id FROM pricing_tiers WHERE tier = @tier";
                await using var checkCmd = new SqlCommand(checkQuery, conn);
                checkCmd.Parameters.AddWithValue("tier", dto.Tier);
                var existingId = await checkCmd.ExecuteScalarAsync();

                if (existingId != null)
                {
                    // Update existing tier
                    var updateQuery = @"
                        UPDATE pricing_tiers
                        SET name = @name,
                            description = @description,
                            price_monthly = @priceMonthly,
                            price_yearly = @priceYearly,
                            max_projects = @maxProjects,
                            max_users = @maxUsers,
                            max_storage_gb = @maxStorageGb,
                            features = @features,
                            is_active = @isActive,
                            updated_at = GETUTCDATE()
                        WHERE tier = @tier;
                        SELECT id FROM pricing_tiers WHERE tier = @tier";

                    await using var updateCmd = new SqlCommand(updateQuery, conn);
                    updateCmd.Parameters.AddWithValue("tier", dto.Tier);
                    updateCmd.Parameters.AddWithValue("name", dto.Name);
                    updateCmd.Parameters.AddWithValue("description", (object)dto.Description ?? DBNull.Value);
                    updateCmd.Parameters.AddWithValue("priceMonthly", dto.PriceMonthly);
                    updateCmd.Parameters.AddWithValue("priceYearly", dto.PriceYearly);
                    updateCmd.Parameters.AddWithValue("maxProjects", (object)dto.MaxProjects ?? DBNull.Value);
                    updateCmd.Parameters.AddWithValue("maxUsers", (object)dto.MaxUsers ?? DBNull.Value);
                    updateCmd.Parameters.AddWithValue("maxStorageGb", (object)dto.MaxStorageGb ?? DBNull.Value);
                    updateCmd.Parameters.AddWithValue("features", JsonConvert.SerializeObject(dto.Features ?? new List<string>()));
                    updateCmd.Parameters.AddWithValue("isActive", dto.IsActive);

                    var tierIdResult = await updateCmd.ExecuteScalarAsync();
                    var tierId = tierIdResult != null ? (Guid)tierIdResult : Guid.Empty;

                    return Ok(new { id = tierId, message = "Pricing tier updated successfully" });
                }
                else
                {
                    // Insert new tier
                    var insertQuery = @"
                        INSERT INTO pricing_tiers (
                            tier, name, description,
                            price_monthly, price_yearly,
                            max_projects, max_users, max_storage_gb,
                            features, is_active
                        ) 
                        OUTPUT INSERTED.id
                        VALUES (
                            @tier, @name, @description,
                            @priceMonthly, @priceYearly,
                            @maxProjects, @maxUsers, @maxStorageGb,
                            @features, @isActive
                        )";

                    await using var insertCmd = new SqlCommand(insertQuery, conn);
                    insertCmd.Parameters.AddWithValue("tier", dto.Tier);
                    insertCmd.Parameters.AddWithValue("name", dto.Name);
                    insertCmd.Parameters.AddWithValue("description", (object)dto.Description ?? DBNull.Value);
                    insertCmd.Parameters.AddWithValue("priceMonthly", dto.PriceMonthly);
                    insertCmd.Parameters.AddWithValue("priceYearly", dto.PriceYearly);
                    insertCmd.Parameters.AddWithValue("maxProjects", (object)dto.MaxProjects ?? DBNull.Value);
                    insertCmd.Parameters.AddWithValue("maxUsers", (object)dto.MaxUsers ?? DBNull.Value);
                    insertCmd.Parameters.AddWithValue("maxStorageGb", (object)dto.MaxStorageGb ?? DBNull.Value);
                    insertCmd.Parameters.AddWithValue("features", JsonConvert.SerializeObject(dto.Features ?? new List<string>()));
                    insertCmd.Parameters.AddWithValue("isActive", dto.IsActive);

                    var tierIdResult = await insertCmd.ExecuteScalarAsync();
                    var tierId = tierIdResult != null ? (Guid)tierIdResult : Guid.Empty;

                    return Ok(new { id = tierId, message = "Pricing tier created successfully" });
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error upserting pricing tier");
                return StatusCode(500, new { error = "Failed to save pricing tier" });
            }
        }

        // DELETE: api/v1/pricing/tiers/{tier} - Deactivate tier (admin only)
        [HttpDelete("tiers/{tier}")]
        [Authorize]
        public async Task<ActionResult> DeactivateTier(string tier)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check if user is super admin
                var isSuperAdmin = await IsSuperAdmin(conn, userId);
                if (!isSuperAdmin)
                {
                    return Forbid();
                }

                var query = @"
                    UPDATE pricing_tiers
                    SET is_active = 0, updated_at = GETUTCDATE()
                    WHERE tier = @tier";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("tier", tier);

                var rowsAffected = await cmd.ExecuteNonQueryAsync();

                if (rowsAffected == 0)
                {
                    return NotFound(new { error = "Pricing tier not found" });
                }

                return Ok(new { message = "Pricing tier deactivated successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deactivating pricing tier");
                return StatusCode(500, new { error = "Failed to deactivate pricing tier" });
            }
        }

        // Helper Methods
        private async Task<bool> IsSuperAdmin(SqlConnection conn, Guid userId)
        {
            var query = @"
                SELECT COUNT(*) FROM users 
                WHERE id = @userId 
                AND global_role = 'super_admin'";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("userId", userId);

            var result = await cmd.ExecuteScalarAsync();
            var count = result != null ? (int)result : 0;
            return count > 0;
        }
    }
}