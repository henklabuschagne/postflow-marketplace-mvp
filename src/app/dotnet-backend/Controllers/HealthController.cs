using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System;
using System.IO;

namespace PostFlow.API.Controllers
{
    /// <summary>
    /// Health check endpoint for monitoring backend availability
    /// </summary>
    [ApiController]
    [Route("api/v1/health")]
    public class HealthController : ControllerBase
    {
        private readonly ILogger<HealthController> _logger;
        private readonly string _connectionString;

        public HealthController(ILogger<HealthController> logger, IConfiguration configuration)
        {
            _logger = logger;
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? "";
        }

        /// <summary>
        /// Basic health check endpoint
        /// Returns 200 OK if the service is running
        /// </summary>
        [HttpGet]
        public IActionResult Get()
        {
            return Ok(new
            {
                status = "healthy",
                message = "Backend is running and accepting connections",
                timestamp = DateTime.UtcNow,
                service = "PostFlow API",
                version = "1.0.0",
                endpoints = new
                {
                    health = "/api/v1/health",
                    swagger = "/swagger",
                    api = "/api/v1"
                }
            });
        }

        /// <summary>
        /// Detailed health check with dependency status
        /// </summary>
        [HttpGet("detailed")]
        public async Task<IActionResult> GetDetailed()
        {
            var health = new
            {
                status = "healthy",
                timestamp = DateTime.UtcNow,
                service = "PostFlow API",
                version = "1.0.0",
                checks = new
                {
                    database = await CheckDatabaseHealth(),
                    storage = CheckStorageHealth(),
                    memory = CheckMemoryHealth()
                }
            };

            return Ok(health);
        }

        /// <summary>
        /// Ping endpoint for quick connectivity test
        /// </summary>
        [HttpGet("ping")]
        public IActionResult Ping()
        {
            return Ok(new { message = "pong", timestamp = DateTime.UtcNow });
        }

        private async Task<object> CheckDatabaseHealth()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // RES-006 fix: Use short command timeout for health checks (fail fast)
                await using var cmd = new SqlCommand("SELECT 1", conn);
                cmd.CommandTimeout = 5;
                await cmd.ExecuteScalarAsync();

                // Also check table count to verify schema is deployed
                await using var tableCmd = new SqlCommand(
                    "SELECT COUNT(*) FROM sys.tables", conn);
                tableCmd.CommandTimeout = 5;
                var tableCount = (int)await tableCmd.ExecuteScalarAsync();

                return new
                {
                    status = "healthy",
                    message = $"Database connection successful ({tableCount} tables)",
                    tableCount
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Database health check failed");
                return new
                {
                    status = "unhealthy",
                    message = ex.Message
                };
            }
        }

        private object CheckStorageHealth()
        {
            try
            {
                // Storage health check: verify temp directory is accessible via write/read/delete
                var tempPath = Path.GetTempPath();
                var testFile = Path.Combine(tempPath, $"health_check_{Guid.NewGuid()}.tmp");
                
                System.IO.File.WriteAllText(testFile, "health check");
                System.IO.File.Delete(testFile);
                
                return new
                {
                    status = "healthy",
                    message = "Storage is accessible"
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Storage health check failed");
                return new
                {
                    status = "unhealthy",
                    message = ex.Message
                };
            }
        }

        private object CheckMemoryHealth()
        {
            try
            {
                var process = System.Diagnostics.Process.GetCurrentProcess();
                var memoryMB = process.WorkingSet64 / 1024 / 1024;
                
                return new
                {
                    status = "healthy",
                    memoryUsageMB = memoryMB,
                    message = $"Memory usage: {memoryMB} MB"
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Memory health check failed");
                return new
                {
                    status = "unhealthy",
                    message = ex.Message
                };
            }
        }
    }
}