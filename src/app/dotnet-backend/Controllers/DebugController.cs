using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    // SEC-002 fix: Restrict debug endpoint to super_admin only.
    // Previously [AllowAnonymous] — exposed DB version, table names, connection string to unauthenticated users.
    [Authorize(Roles = "super_admin")]
    [ApiController]
    [Route("api/v1/debug")]
    public class DebugController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly IConfiguration _configuration;
        private readonly ILogger<DebugController> _logger;

        public DebugController(IConfiguration configuration, ILogger<DebugController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _configuration = configuration;
            _logger = logger;
        }

        // GET: api/v1/debug/status
        [HttpGet("status")]
        public async Task<ActionResult> GetStatus()
        {
            var results = new
            {
                timestamp = DateTime.UtcNow,
                backend = "running",
                database = await CheckDatabaseConnection(),
                tables = await CheckTables(),
                pricingTiers = await CheckPricingTiers()
            };

            _logger.LogInformation("Debug status check: {@Results}", results);

            return Ok(results);
        }

        private async Task<object> CheckDatabaseConnection()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                
                var cmd = new SqlCommand("SELECT @@VERSION", conn);
                var version = await cmd.ExecuteScalarAsync();
                
                return new
                {
                    connected = true,
                    version = version?.ToString(),
                    connectionString = MaskConnectionString(_connectionString)
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Database connection failed");
                return new
                {
                    connected = false,
                    error = ex.Message,
                    connectionString = MaskConnectionString(_connectionString)
                };
            }
        }

        private async Task<object> CheckTables()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var requiredTables = new[]
                {
                    "users", "companies", "company_subscriptions", "pricing_tiers",
                    "projects", "refresh_tokens"
                };

                var existingTables = new List<string>();
                var missingTables = new List<string>();

                foreach (var table in requiredTables)
                {
                    var query = @"
                        SELECT CASE WHEN EXISTS (
                            SELECT 1 FROM INFORMATION_SCHEMA.TABLES 
                            WHERE TABLE_NAME = @tableName
                        ) THEN 1 ELSE 0 END";
                    
                    await using var cmd = new SqlCommand(query, conn);
                    cmd.Parameters.AddWithValue("tableName", table);
                    
                    var exists = (int)(await cmd.ExecuteScalarAsync() ?? 0) == 1;
                    
                    if (exists)
                        existingTables.Add(table);
                    else
                        missingTables.Add(table);
                }

                return new
                {
                    allPresent = missingTables.Count == 0,
                    existing = existingTables,
                    missing = missingTables
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to check tables");
                return new
                {
                    error = ex.Message
                };
            }
        }

        private async Task<object> CheckPricingTiers()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // SEC-012 fix: corrected column names to match 01_CoreTables.sql schema
                var query = "SELECT tier, price_monthly, price_yearly FROM pricing_tiers ORDER BY tier";
                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();

                var tiers = new List<object>();
                while (await reader.ReadAsync())
                {
                    tiers.Add(new
                    {
                        name = reader.GetString(0),
                        monthlyPrice = reader.GetDecimal(1),
                        yearlyPrice = reader.GetDecimal(2)
                    });
                }

                var requiredTiers = new[] { "trial", "per_project", "professional", "enterprise" };
                var existingTierNames = tiers.Select(t => ((dynamic)t).name).ToList();
                var missingTiers = requiredTiers.Where(t => !existingTierNames.Contains(t)).ToList();

                return new
                {
                    allPresent = missingTiers.Count == 0,
                    tiers = tiers,
                    missing = missingTiers,
                    recommendation = missingTiers.Count > 0 
                        ? "Run the SQL script: /DATABASE_COMPLETE_SQLSERVER.sql to seed pricing tiers" 
                        : null
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to check pricing tiers");
                return new
                {
                    error = ex.Message,
                    recommendation = "Ensure pricing_tiers table exists and is populated"
                };
            }
        }

        private string MaskConnectionString(string connectionString)
        {
            if (string.IsNullOrEmpty(connectionString))
                return "Not configured";

            // Mask password in connection string
            var builder = new SqlConnectionStringBuilder(connectionString);
            builder.Password = "***";
            return builder.ToString();
        }
    }
}