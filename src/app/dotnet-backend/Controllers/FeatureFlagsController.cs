using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Caching.Memory;
using PostFlow.API.Helpers;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    /// <summary>
    /// Tenant-scoped feature flag access.
    /// Returns the set of enabled/disabled flags for the authenticated user's company.
    ///
    /// For admin CRUD operations on feature flags, see AdminController
    /// (super_admin only, at /api/v1/admin/feature-flags).
    ///
    /// Endpoints:
    ///   GET /api/v1/feature-flags          → GetFlags()
    ///   GET /api/v1/feature-flags/{key}    → GetFlag(key)
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/v1/feature-flags")]
    public class FeatureFlagsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<FeatureFlagsController> _logger;
        private readonly IMemoryCache _cache;

        public FeatureFlagsController(IConfiguration configuration, ILogger<FeatureFlagsController> logger, IMemoryCache cache)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
            _cache = cache;
        }

        /// <summary>
        /// Get all feature flags visible to the current tenant.
        /// PERF-003 fix: Cached for 5 minutes per tenant.
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<List<object>>> GetFlags()
        {
            try
            {
                var tenantId = TenantGuard.GetTenantIdFromContext(HttpContext);
                var cacheKey = $"feature_flags_{tenantId ?? Guid.Empty}";

                if (_cache.TryGetValue(cacheKey, out List<object>? cachedFlags) && cachedFlags != null)
                {
                    return Ok(cachedFlags);
                }

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Tenant-scoped — return global flags + company overrides
                var query = @"
                    SELECT ff.key, ff.description, ff.scope,
                        COALESCE(cfo.enabled, ff.enabled) AS enabled
                    FROM feature_flags ff
                    LEFT JOIN company_feature_overrides cfo
                        ON cfo.flag_key = ff.key
                        AND (@tenantId IS NULL OR cfo.company_id = @tenantId)
                    WHERE ff.is_active = 1
                    ORDER BY ff.key";

                await using var cmd = new SqlCommand(query, conn);
                cmd.AddTenantParameter(HttpContext);

                var flags = new List<object>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    flags.Add(new
                    {
                        key = reader.GetString(reader.GetOrdinal("key")),
                        description = reader.IsDBNull(reader.GetOrdinal("description"))
                            ? null : reader.GetString(reader.GetOrdinal("description")),
                        scope = reader.GetString(reader.GetOrdinal("scope")),
                        enabled = reader.GetBoolean(reader.GetOrdinal("enabled")),
                    });
                }

                _cache.Set(cacheKey, flags, TimeSpan.FromMinutes(5));
                return Ok(flags);
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                // feature_flags or company_feature_overrides table doesn't exist yet
                _logger.LogWarning("Feature flags tables not found — returning empty list");
                return Ok(new List<object>());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching feature flags");
                return StatusCode(500, new { error = "Failed to fetch feature flags" });
            }
        }

        /// <summary>
        /// Get a single feature flag by key.
        /// </summary>
        [HttpGet("{key}")]
        public async Task<ActionResult> GetFlag(string key)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT ff.key, ff.description, ff.scope,
                        COALESCE(cfo.enabled, ff.enabled) AS enabled
                    FROM feature_flags ff
                    LEFT JOIN company_feature_overrides cfo
                        ON cfo.flag_key = ff.key
                        AND (@tenantId IS NULL OR cfo.company_id = @tenantId)
                    WHERE ff.key = @key AND ff.is_active = 1";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("key", key);
                cmd.AddTenantParameter(HttpContext);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    return Ok(new
                    {
                        key = reader.GetString(reader.GetOrdinal("key")),
                        description = reader.IsDBNull(reader.GetOrdinal("description"))
                            ? null : reader.GetString(reader.GetOrdinal("description")),
                        scope = reader.GetString(reader.GetOrdinal("scope")),
                        enabled = reader.GetBoolean(reader.GetOrdinal("enabled")),
                    });
                }

                return NotFound(new { error = $"Feature flag '{key}' not found" });
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                return NotFound(new { error = "Feature flags not configured" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching feature flag {Key}", key);
                return StatusCode(500, new { error = "Failed to fetch feature flag" });
            }
        }
    }
}