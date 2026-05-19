using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1")]
    public class EpisodesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<EpisodesController> _logger;

        public EpisodesController(IConfiguration configuration, ILogger<EpisodesController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
        }

        // GET: api/v1/projects/{projectId}/episodes
        [HttpGet("projects/{projectId}/episodes")]
        public async Task<ActionResult<List<EpisodeDto>>> GetEpisodes(Guid projectId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify project belongs to tenant
                if (!await TenantGuard.VerifyProjectTenantAsync(conn, projectId, HttpContext))
                    return Forbid();

                var query = "SELECT * FROM episodes WHERE project_id = @projectId ORDER BY episode_number ASC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var episodes = new List<EpisodeDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    episodes.Add(new EpisodeDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                        Name = reader.GetString(reader.GetOrdinal("name")),
                        EpisodeNumber = reader.GetInt32(reader.GetOrdinal("episode_number")),
                        Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                        Status = reader.GetString(reader.GetOrdinal("status")),
                        AirDate = reader.IsDBNull(reader.GetOrdinal("air_date")) ? null : reader.GetDateTime(reader.GetOrdinal("air_date")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                    });
                }
                return Ok(episodes);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching episodes");
                return StatusCode(500, new { error = "Failed to fetch episodes" });
            }
        }

        // POST: api/v1/projects/{projectId}/episodes
        [HttpPost("projects/{projectId}/episodes")]
        public async Task<ActionResult<EpisodeDto>> CreateEpisode(Guid projectId, [FromBody] CreateEpisodeDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify project belongs to tenant
                if (!await TenantGuard.VerifyProjectTenantAsync(conn, projectId, HttpContext))
                    return Forbid();

                var id = Guid.NewGuid();
                var insertQuery = @"
                    INSERT INTO episodes (id, project_id, name, episode_number, description, air_date, duration_minutes, created_at, updated_at)
                    VALUES (@id, @projectId, @name, @episodeNumber, @description, @airDate, @durationMinutes, GETUTCDATE(), GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", dto.ProjectId != Guid.Empty ? dto.ProjectId : projectId);
                cmd.Parameters.AddWithValue("name", dto.Name);
                cmd.Parameters.AddWithValue("episodeNumber", dto.EpisodeNumber);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("airDate", dto.AirDate ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("durationMinutes", dto.DurationMinutes ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return CreatedAtAction(nameof(GetEpisodes), new { projectId }, new { id });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating episode");
                return StatusCode(500, new { error = "Failed to create episode" });
            }
        }

        // PUT: api/v1/episodes/{id}
        [HttpPut("episodes/{id}")]
        public async Task<ActionResult> UpdateEpisode(Guid id, [FromBody] UpdateEpisodeDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var updateQuery = @"
                    UPDATE episodes SET
                        name = COALESCE(@name, name),
                        description = COALESCE(@description, description),
                        status = COALESCE(@status, status),
                        air_date = COALESCE(@airDate, air_date),
                        updated_at = GETUTCDATE()
                    WHERE id = @id";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("name", dto.Name ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("status", dto.Status ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("airDate", dto.AirDate ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { updated = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating episode {Id}", id);
                return StatusCode(500, new { error = "Failed to update episode" });
            }
        }

        // DELETE: api/v1/episodes/{id}
        [HttpDelete("episodes/{id}")]
        public async Task<ActionResult> DeleteEpisode(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                await using var cmd = new SqlCommand("DELETE FROM episodes WHERE id = @id", conn);
                cmd.Parameters.AddWithValue("id", id);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { deleted = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting episode {Id}", id);
                return StatusCode(500, new { error = "Failed to delete episode" });
            }
        }
    }
}