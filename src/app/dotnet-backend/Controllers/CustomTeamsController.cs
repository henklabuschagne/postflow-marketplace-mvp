using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/custom-teams")]
    public class CustomTeamsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<CustomTeamsController> _logger;

        public CustomTeamsController(IConfiguration configuration, ILogger<CustomTeamsController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
        }

        [HttpGet]
        public async Task<ActionResult<List<CustomTeamDto>>> GetAll()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Filter teams by tenant company_id
                var companyId = await TenantGuard.GetVerifiedCompanyIdAsync(conn, userId, HttpContext);
                if (companyId == Guid.Empty)
                    return Forbid();

                var query = "SELECT TOP 500 * FROM custom_teams WHERE company_id = @companyId ORDER BY name ASC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);
                var teams = new List<CustomTeamDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    teams.Add(new CustomTeamDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        Name = reader.GetString(reader.GetOrdinal("name")),
                        Color = reader.GetString(reader.GetOrdinal("color")),
                        Department = reader.IsDBNull(reader.GetOrdinal("department")) ? null : reader.GetString(reader.GetOrdinal("department")),
                        Members = reader.IsDBNull(reader.GetOrdinal("members")) ? null : JsonConvert.DeserializeObject<List<CustomTeamMemberDto>>(reader.GetString(reader.GetOrdinal("members"))),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                    });
                }
                return Ok(teams);
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in custom teams"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        [HttpPost]
        public async Task<ActionResult> Create([FromBody] CreateCustomTeamDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify tenant and scope team to company
                var companyId = await TenantGuard.GetVerifiedCompanyIdAsync(conn, userId, HttpContext);
                if (companyId == Guid.Empty)
                    return Forbid();

                var id = Guid.NewGuid();
                var insertQuery = @"INSERT INTO custom_teams (id, company_id, name, color, department, members, created_at, updated_at)
                    VALUES (@id, @companyId, @name, @color, @department, @members, GETUTCDATE(), GETUTCDATE())";
                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("companyId", companyId);
                cmd.Parameters.AddWithValue("name", dto.Name);
                cmd.Parameters.AddWithValue("color", dto.Color);
                cmd.Parameters.AddWithValue("department", dto.Department ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("members", dto.Members != null ? JsonConvert.SerializeObject(dto.Members) : (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { id });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in custom teams"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> Delete(Guid id)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Only delete teams belonging to user's company
                var companyId = await TenantGuard.GetVerifiedCompanyIdAsync(conn, userId, HttpContext);
                if (companyId == Guid.Empty)
                    return Forbid();

                await using var cmd = new SqlCommand("DELETE FROM custom_teams WHERE id = @id AND company_id = @companyId", conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("companyId", companyId);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { deleted = true });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in custom teams"); return StatusCode(500, new { error = "Operation failed" }); }
        }
    }
}