using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1")]
    public class SequencesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<SequencesController> _logger;

        public SequencesController(IConfiguration configuration, ILogger<SequencesController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
        }

        // GET: api/v1/episodes/{episodeId}/sequences
        [HttpGet("episodes/{episodeId}/sequences")]
        public async Task<ActionResult<List<SequenceDto>>> GetSequences(Guid episodeId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Tenant-scoped query through episodes → projects
                var query = @"SELECT s.* FROM sequences s
                    INNER JOIN episodes e ON e.id = s.episode_id
                    INNER JOIN projects p ON p.id = e.project_id
                    WHERE s.episode_id = @episodeId AND (@tenantId IS NULL OR p.company_id = @tenantId)
                    ORDER BY s.sequence_number ASC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("episodeId", episodeId);
                cmd.AddTenantParameter(HttpContext);

                var sequences = new List<SequenceDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    sequences.Add(new SequenceDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        EpisodeId = reader.GetGuid(reader.GetOrdinal("episode_id")),
                        Name = reader.GetString(reader.GetOrdinal("name")),
                        SequenceNumber = reader.GetInt32(reader.GetOrdinal("sequence_number")),
                        Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                        Status = reader.GetString(reader.GetOrdinal("status")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                    });
                }
                return Ok(sequences);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching sequences");
                return StatusCode(500, new { error = "Failed to fetch sequences" });
            }
        }

        // POST: api/v1/episodes/{episodeId}/sequences
        [HttpPost("episodes/{episodeId}/sequences")]
        public async Task<ActionResult> CreateSequence(Guid episodeId, [FromBody] CreateSequenceDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var id = Guid.NewGuid();
                var insertQuery = @"
                    INSERT INTO sequences (id, episode_id, name, sequence_number, description, created_at, updated_at)
                    VALUES (@id, @episodeId, @name, @sequenceNumber, @description, GETUTCDATE(), GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("episodeId", dto.EpisodeId != Guid.Empty ? dto.EpisodeId : episodeId);
                cmd.Parameters.AddWithValue("name", dto.Name);
                cmd.Parameters.AddWithValue("sequenceNumber", dto.SequenceNumber);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { id });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating sequence");
                return StatusCode(500, new { error = "Failed to create sequence" });
            }
        }

        // PUT: api/v1/sequences/{id}
        [HttpPut("sequences/{id}")]
        public async Task<ActionResult> UpdateSequence(Guid id, [FromBody] UpdateSequenceDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var updateQuery = @"UPDATE sequences SET name = COALESCE(@name, name), description = COALESCE(@description, description),
                    status = COALESCE(@status, status), updated_at = GETUTCDATE() WHERE id = @id";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("name", dto.Name ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("status", dto.Status ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { updated = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating sequence {Id}", id);
                return StatusCode(500, new { error = "Failed to update sequence" });
            }
        }

        // DELETE: api/v1/sequences/{id}
        [HttpDelete("sequences/{id}")]
        public async Task<ActionResult> DeleteSequence(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                await using var cmd = new SqlCommand("DELETE FROM sequences WHERE id = @id", conn);
                cmd.Parameters.AddWithValue("id", id);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { deleted = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting sequence {Id}", id);
                return StatusCode(500, new { error = "Failed to delete sequence" });
            }
        }
    }
}