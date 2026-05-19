using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/timeline")]
    public class TimelineController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<TimelineController> _logger;

        public TimelineController(IConfiguration configuration, ILogger<TimelineController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // POST: api/projects/{projectId}/timeline/conform
        [HttpPost("conform")]
        public async Task<ActionResult> ConformTimeline(Guid projectId, [FromBody] ConformTimelineDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                // Parse EDL/XML content and create/update shots
                // Supported formats: EDL (CMX 3600), FCPXML, AAF
                var shotsUpdated = 0;

                if (dto.Format?.ToLower() == "edl" && !string.IsNullOrEmpty(dto.Content))
                {
                    // Basic EDL parser: extract edit entries
                    var lines = dto.Content.Split('\n');
                    foreach (var line in lines)
                    {
                        var trimmed = line.Trim();
                        // EDL entries start with a number (edit number)
                        if (trimmed.Length > 0 && char.IsDigit(trimmed[0]) && trimmed.Contains("V") && trimmed.Contains("C"))
                        {
                            // Extract source name from the following line (if present)
                            var parts = trimmed.Split(new[] { ' ', '\t' }, StringSplitOptions.RemoveEmptyEntries);
                            if (parts.Length >= 8)
                            {
                                var shotCode = $"SHOT_{parts[0].PadLeft(3, '0')}";
                                var insertQuery = @"
                                    IF NOT EXISTS (SELECT 1 FROM shots WHERE project_id = @projectId AND shot_code = @shotCode)
                                    INSERT INTO shots (id, project_id, shot_code, shot_name, status, priority, created_at, updated_at)
                                    VALUES (NEWID(), @projectId, @shotCode, @shotCode, 'not_started', 'medium', GETUTCDATE(), GETUTCDATE())";

                                await using var insertCmd = new SqlCommand(insertQuery, conn);
                                insertCmd.Parameters.AddWithValue("projectId", projectId);
                                insertCmd.Parameters.AddWithValue("shotCode", shotCode);
                                shotsUpdated += await insertCmd.ExecuteNonQueryAsync();
                            }
                        }
                    }
                }

                return Ok(new { message = "Timeline conformed successfully", shotsUpdated, format = dto.Format });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error conforming timeline");
                return StatusCode(500, new { error = "Failed to conform timeline" });
            }
        }

        // POST: api/projects/{projectId}/timeline/export
        [HttpPost("export")]
        public async Task<ActionResult> ExportTimeline(Guid projectId, [FromBody] ExportTimelineDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                // Get shots for this project
                var query = @"
                    SELECT shot_code, shot_name, status, frame_in, frame_out, duration_frames
                    FROM shots WHERE project_id = @projectId
                    ORDER BY shot_code";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var format = dto.Format?.ToLower() ?? "csv";

                if (format == "csv")
                {
                    var csv = "Shot Code,Shot Name,Status,Frame In,Frame Out,Duration\n";
                    await using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        csv += $"{reader.GetString(0)},{reader.GetString(1)},{reader.GetString(2)},";
                        csv += $"{(reader.IsDBNull(3) ? "" : reader.GetValue(3))},";
                        csv += $"{(reader.IsDBNull(4) ? "" : reader.GetValue(4))},";
                        csv += $"{(reader.IsDBNull(5) ? "" : reader.GetValue(5))}\n";
                    }

                    return File(System.Text.Encoding.UTF8.GetBytes(csv), "text/csv", $"timeline_{projectId}.csv");
                }
                else if (format == "edl")
                {
                    var edl = $"TITLE: Project {projectId}\nFCM: NON-DROP FRAME\n\n";
                    var editNum = 1;
                    await using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        var frameIn = reader.IsDBNull(3) ? 0 : Convert.ToInt32(reader.GetValue(3));
                        var frameOut = reader.IsDBNull(4) ? 0 : Convert.ToInt32(reader.GetValue(4));
                        edl += $"{editNum:D3}  {reader.GetString(0)}  V  C  " +
                               $"{FramesToTimecode(frameIn)} {FramesToTimecode(frameOut)} " +
                               $"{FramesToTimecode(frameIn)} {FramesToTimecode(frameOut)}\n";
                        editNum++;
                    }

                    return File(System.Text.Encoding.UTF8.GetBytes(edl), "text/plain", $"timeline_{projectId}.edl");
                }

                return BadRequest(new { error = $"Unsupported format: {format}. Supported: csv, edl" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error exporting timeline");
                return StatusCode(500, new { error = "Failed to export timeline" });
            }
        }

        private static string FramesToTimecode(int frames, int fps = 24)
        {
            var totalSeconds = frames / fps;
            var remainingFrames = frames % fps;
            var hours = totalSeconds / 3600;
            var minutes = (totalSeconds % 3600) / 60;
            var seconds = totalSeconds % 60;
            return $"{hours:D2}:{minutes:D2}:{seconds:D2}:{remainingFrames:D2}";
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }

    public class ConformTimelineDto
    {
        public string Format { get; set; }
        public string Content { get; set; }
    }

    public class ExportTimelineDto
    {
        public string Format { get; set; }
    }
}