using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/user-availability")]
    public class UserAvailabilityController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<UserAvailabilityController> _logger;

        public UserAvailabilityController(IConfiguration configuration, ILogger<UserAvailabilityController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
        }

        [HttpGet]
        public async Task<ActionResult<List<UserAvailabilityDto>>> GetAll()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // MT-003 fix: only return availability for users in the same company
                var query = @"
                    SELECT ua.* FROM user_availability ua
                    INNER JOIN users u ON u.id = CAST(ua.user_id AS UNIQUEIDENTIFIER)
                    WHERE (@tenantId IS NULL OR u.company_id = @tenantId)
                    ORDER BY ua.start_date ASC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.AddTenantParameter(HttpContext);
                var items = new List<UserAvailabilityDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    items.Add(new UserAvailabilityDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        UserId = reader.GetString(reader.GetOrdinal("user_id")),
                        UserName = reader.GetString(reader.GetOrdinal("user_name")),
                        StartDate = reader.GetDateTime(reader.GetOrdinal("start_date")),
                        EndDate = reader.GetDateTime(reader.GetOrdinal("end_date")),
                        Type = reader.GetString(reader.GetOrdinal("availability_type")),
                        Notes = reader.IsDBNull(reader.GetOrdinal("notes")) ? null : reader.GetString(reader.GetOrdinal("notes")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                    });
                }
                return Ok(items);
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in user availability"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        [HttpPost]
        public async Task<ActionResult> Create([FromBody] CreateUserAvailabilityDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                var id = Guid.NewGuid();
                var insertQuery = @"INSERT INTO user_availability (id, user_id, user_name, start_date, end_date, availability_type, notes, created_at)
                    VALUES (@id, @userId, @userName, @startDate, @endDate, @type, @notes, GETUTCDATE())";
                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("userId", dto.UserId);
                cmd.Parameters.AddWithValue("userName", dto.UserName);
                cmd.Parameters.AddWithValue("startDate", dto.StartDate);
                cmd.Parameters.AddWithValue("endDate", dto.EndDate);
                cmd.Parameters.AddWithValue("type", dto.Type);
                cmd.Parameters.AddWithValue("notes", dto.Notes ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { id });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in user availability"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> Delete(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                await using var cmd = new SqlCommand("DELETE FROM user_availability WHERE id = @id", conn);
                cmd.Parameters.AddWithValue("id", id);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { deleted = true });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in user availability"); return StatusCode(500, new { error = "Operation failed" }); }
        }
    }
}