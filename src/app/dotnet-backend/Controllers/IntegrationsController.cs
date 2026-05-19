using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/integrations")]
    public class IntegrationsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<IntegrationsController> _logger;

        public IntegrationsController(IConfiguration configuration, ILogger<IntegrationsController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/integrations
        [HttpGet]
        public async Task<ActionResult<List<object>>> GetIntegrations()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = "SELECT TOP 500 * FROM integrations WHERE user_id = @userId ORDER BY created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);

                var integrations = new List<object>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    var configJson = reader["configuration"]?.ToString();
                    var config = !string.IsNullOrEmpty(configJson)
                        ? JsonConvert.DeserializeObject<object>(configJson)
                        : null;

                    integrations.Add(new
                    {
                        id = reader.GetGuid(reader.GetOrdinal("id")),
                        provider = reader.GetString(reader.GetOrdinal("provider")),
                        status = reader.GetString(reader.GetOrdinal("status")),
                        configuration = config,
                        createdAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
                    });
                }

                return Ok(integrations);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching integrations");
                return StatusCode(500, new { error = "Failed to fetch integrations" });
            }
        }

        // POST: api/integrations
        [HttpPost]
        public async Task<ActionResult> CreateIntegration([FromBody] CreateIntegrationDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var integrationId = Guid.NewGuid();
                var configJson = JsonConvert.SerializeObject(dto.Configuration);

                var insertQuery = @"
                    INSERT INTO integrations (
                        id, user_id, provider, status, configuration, created_at
                    ) VALUES (
                        @id, @userId, @provider, 'active', @config, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", integrationId);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("provider", dto.Provider);
                cmd.Parameters.AddWithValue("config", configJson);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { integrationId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating integration");
                return StatusCode(500, new { error = "Failed to create integration" });
            }
        }

        // DELETE: api/integrations/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteIntegration(Guid id)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var deleteQuery = "DELETE FROM integrations WHERE id = @id AND user_id = @userId";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("userId", userId);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Integration deleted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting integration {id}");
                return StatusCode(500, new { error = "Failed to delete integration" });
            }
        }
    }

    public class CreateIntegrationDto
    {
        public string Provider { get; set; }
        public object Configuration { get; set; }
    }
}