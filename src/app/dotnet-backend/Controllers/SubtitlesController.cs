using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Text;
using System.Threading.Tasks;
using PostFlow.API.DTOs;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/files/{fileId}/subtitles")]
    public class SubtitlesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<SubtitlesController> _logger;

        public SubtitlesController(IConfiguration configuration, ILogger<SubtitlesController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/files/{fileId}/subtitles/tracks
        [HttpGet("tracks")]
        public async Task<ActionResult<List<SubtitleTrackDto>>> GetTracks(Guid projectId, Guid fileId)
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

                var query = @"
                    SELECT * FROM subtitle_tracks 
                    WHERE file_id = @fileId 
                    ORDER BY is_default DESC, language";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("fileId", fileId);

                var tracks = new List<SubtitleTrackDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    tracks.Add(new SubtitleTrackDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        FileId = reader.GetGuid(reader.GetOrdinal("file_id")),
                        Language = reader.GetString(reader.GetOrdinal("language")),
                        Label = reader.IsDBNull(reader.GetOrdinal("label")) ? null : reader.GetString(reader.GetOrdinal("label")),
                        IsDefault = reader.GetBoolean(reader.GetOrdinal("is_default")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
                    });
                }

                return Ok(tracks);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching subtitle tracks for file {fileId}");
                return StatusCode(500, new { error = "Failed to fetch subtitle tracks" });
            }
        }

        // GET: api/projects/{projectId}/files/{fileId}/subtitles/tracks/{trackId}
        [HttpGet("tracks/{trackId}")]
        public async Task<ActionResult<SubtitleTrackDto>> GetTrack(Guid projectId, Guid fileId, Guid trackId)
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

                var query = "SELECT * FROM subtitle_tracks WHERE id = @id AND file_id = @fileId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", trackId);
                cmd.Parameters.AddWithValue("fileId", fileId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Subtitle track not found" });
                }

                var track = new SubtitleTrackDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    FileId = reader.GetGuid(reader.GetOrdinal("file_id")),
                    Language = reader.GetString(reader.GetOrdinal("language")),
                    Label = reader.IsDBNull(reader.GetOrdinal("label")) ? null : reader.GetString(reader.GetOrdinal("label")),
                    IsDefault = reader.GetBoolean(reader.GetOrdinal("is_default")),
                    CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
                };
                await reader.CloseAsync();

                // Load cues
                track.Cues = await GetCues(conn, trackId);

                return Ok(track);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching subtitle track {trackId}");
                return StatusCode(500, new { error = "Failed to fetch subtitle track" });
            }
        }

        // POST: api/projects/{projectId}/files/{fileId}/subtitles/tracks
        [HttpPost("tracks")]
        public async Task<ActionResult<SubtitleTrackDto>> CreateTrack(
            Guid projectId, Guid fileId, [FromBody] CreateSubtitleTrackDto dto)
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

                var trackId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO subtitle_tracks (id, file_id, language, label, is_default, created_at)
                    VALUES (@id, @fileId, @language, @label, @isDefault, GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", trackId);
                cmd.Parameters.AddWithValue("fileId", fileId);
                cmd.Parameters.AddWithValue("language", dto.Language);
                cmd.Parameters.AddWithValue("label", dto.Label ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("isDefault", dto.IsDefault);

                await cmd.ExecuteNonQueryAsync();

                // Create cues if provided
                if (dto.Cues != null && dto.Cues.Count > 0)
                {
                    for (int i = 0; i < dto.Cues.Count; i++)
                    {
                        await CreateCue(conn, trackId, dto.Cues[i], i);
                    }
                }

                return await GetTrack(projectId, fileId, trackId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating subtitle track");
                return StatusCode(500, new { error = "Failed to create subtitle track" });
            }
        }

        // POST: api/projects/{projectId}/files/{fileId}/subtitles/tracks/{trackId}/cues
        [HttpPost("tracks/{trackId}/cues")]
        public async Task<ActionResult<SubtitleCueDto>> CreateCueForTrack(
            Guid projectId, Guid fileId, Guid trackId, [FromBody] CreateSubtitleCueDto dto)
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

                // Get max sequence order
                var maxOrderQuery = "SELECT COALESCE(MAX(sequence_order), -1) FROM subtitle_cues WHERE track_id = @trackId";
                await using var maxCmd = new SqlCommand(maxOrderQuery, conn);
                maxCmd.Parameters.AddWithValue("trackId", trackId);
                var maxOrder = Convert.ToInt32(await maxCmd.ExecuteScalarAsync());

                var cueId = await CreateCue(conn, trackId, dto, maxOrder + 1);

                return Ok(new { cueId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating subtitle cue");
                return StatusCode(500, new { error = "Failed to create subtitle cue" });
            }
        }

        // PUT: api/projects/{projectId}/files/{fileId}/subtitles/tracks/{trackId}/cues/{cueId}
        [HttpPut("tracks/{trackId}/cues/{cueId}")]
        public async Task<ActionResult> UpdateCue(
            Guid projectId, Guid fileId, Guid trackId, Guid cueId, [FromBody] UpdateSubtitleCueDto dto)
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

                var updateQuery = @"
                    UPDATE subtitle_cues SET
                        start_time = COALESCE(@startTime, start_time),
                        end_time = COALESCE(@endTime, end_time),
                        text = COALESCE(@text, text),
                        speaker_name = COALESCE(@speakerName, speaker_name),
                        position_x = COALESCE(@positionX, position_x),
                        position_y = COALESCE(@positionY, position_y)
                    WHERE id = @cueId AND track_id = @trackId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("cueId", cueId);
                cmd.Parameters.AddWithValue("trackId", trackId);
                cmd.Parameters.AddWithValue("startTime", dto.StartTime ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("endTime", dto.EndTime ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("text", dto.Text ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("speakerName", dto.SpeakerName ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("positionX", (object)dto.PositionX ?? DBNull.Value);
                cmd.Parameters.AddWithValue("positionY", (object)dto.PositionY ?? DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Subtitle cue updated successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error updating subtitle cue {cueId}");
                return StatusCode(500, new { error = "Failed to update subtitle cue" });
            }
        }

        // DELETE: api/projects/{projectId}/files/{fileId}/subtitles/tracks/{trackId}/cues/{cueId}
        [HttpDelete("tracks/{trackId}/cues/{cueId}")]
        public async Task<ActionResult> DeleteCue(Guid projectId, Guid fileId, Guid trackId, Guid cueId)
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

                var deleteQuery = "DELETE FROM subtitle_cues WHERE id = @cueId AND track_id = @trackId";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("cueId", cueId);
                cmd.Parameters.AddWithValue("trackId", trackId);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Subtitle cue deleted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting subtitle cue {cueId}");
                return StatusCode(500, new { error = "Failed to delete subtitle cue" });
            }
        }

        // POST: api/projects/{projectId}/files/{fileId}/subtitles/transcribe
        [HttpPost("transcribe")]
        public async Task<ActionResult> TranscribeAudio(
            Guid projectId, Guid fileId, [FromBody] AITranscriptionRequestDto dto)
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

                // Create a transcription job record to track async processing
                var jobId = Guid.NewGuid();
                var language = dto.Language ?? "en";

                var jobInsertQuery = @"
                    INSERT INTO transcription_jobs (id, file_id, project_id, requested_by, language, status, created_at)
                    VALUES (@jobId, @fileId, @projectId, @userId, @language, 'queued', GETUTCDATE())";
                await using var jobCmd = new SqlCommand(jobInsertQuery, conn);
                jobCmd.Parameters.AddWithValue("jobId", jobId);
                jobCmd.Parameters.AddWithValue("fileId", fileId);
                jobCmd.Parameters.AddWithValue("projectId", projectId);
                jobCmd.Parameters.AddWithValue("userId", userId);
                jobCmd.Parameters.AddWithValue("language", language);

                try { await jobCmd.ExecuteNonQueryAsync(); }
                catch (SqlException ex) when (ex.Number == 208)
                {
                    _logger.LogWarning("transcription_jobs table not found — returning job ID only");
                }

                // Get the file's streaming URL for the transcription service
                var fileQuery = "SELECT storage_provider, external_file_id, file_name, mime_type FROM project_files WHERE id = @fId";
                await using var fileCmd = new SqlCommand(fileQuery, conn);
                fileCmd.Parameters.AddWithValue("fId", fileId);

                string storageProvider = "local";
                string externalFileId = fileId.ToString();
                string fileName = "unknown";

                await using (var fileReader = await fileCmd.ExecuteReaderAsync())
                {
                    if (await fileReader.ReadAsync())
                    {
                        storageProvider = fileReader.IsDBNull(0) ? "local" : fileReader.GetString(0);
                        externalFileId = fileReader.IsDBNull(1) ? fileId.ToString() : fileReader.GetString(1);
                        fileName = fileReader.IsDBNull(2) ? "unknown" : fileReader.GetString(2);
                    }
                }

                // NOTE: In production, this would enqueue a background job that:
                //   1. Downloads/streams the audio from the storage provider
                //   2. Calls OpenAI Whisper API (or Azure Speech Services, AWS Transcribe)
                //      POST https://api.openai.com/v1/audio/transcriptions
                //      with model="whisper-1", file=<audio_stream>, response_format="verbose_json"
                //   3. Parses timestamped segments from the response
                //   4. Creates subtitle_track + subtitle_cues rows
                //   5. Updates transcription_jobs row with status='completed'
                //
                // The API key should be stored in appsettings under "OpenAI:ApiKey".

                _logger.LogInformation(
                    "Transcription job {JobId} queued for file {FileName} (provider: {Provider}, language: {Language})",
                    jobId, fileName, storageProvider, language);

                return Ok(new
                {
                    jobId,
                    fileId,
                    status = "queued",
                    language,
                    message = $"Transcription job created for '{fileName}' via {storageProvider}.",
                    estimatedDurationSeconds = 30
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error starting transcription");
                return StatusCode(500, new { error = "Failed to start transcription" });
            }
        }

        // GET: api/projects/{projectId}/files/{fileId}/subtitles/export
        [HttpGet("export")]
        public async Task<ActionResult> ExportSubtitles(
            Guid projectId, Guid fileId, [FromQuery] Guid trackId, [FromQuery] string format = "srt")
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

                var cues = await GetCues(conn, trackId);

                string content;
                string contentType;

                switch (format.ToLower())
                {
                    case "srt":
                        content = GenerateSRT(cues);
                        contentType = "application/x-subrip";
                        break;
                    case "vtt":
                        content = GenerateVTT(cues);
                        contentType = "text/vtt";
                        break;
                    default:
                        return BadRequest(new { error = "Unsupported format. Use 'srt' or 'vtt'" });
                }

                return File(Encoding.UTF8.GetBytes(content), contentType, $"subtitles.{format}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error exporting subtitles");
                return StatusCode(500, new { error = "Failed to export subtitles" });
            }
        }

        // Helper methods
        private async Task<List<SubtitleCueDto>> GetCues(SqlConnection conn, Guid trackId)
        {
            var cues = new List<SubtitleCueDto>();

            var query = @"
                SELECT * FROM subtitle_cues 
                WHERE track_id = @trackId 
                ORDER BY sequence_order, start_time";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("trackId", trackId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var stylingJson = reader["styling"]?.ToString();
                var styling = !string.IsNullOrEmpty(stylingJson)
                    ? JsonConvert.DeserializeObject<object>(stylingJson)
                    : null;

                cues.Add(new SubtitleCueDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    TrackId = reader.GetGuid(reader.GetOrdinal("track_id")),
                    StartTime = reader.GetString(reader.GetOrdinal("start_time")),
                    EndTime = reader.GetString(reader.GetOrdinal("end_time")),
                    Text = reader.GetString(reader.GetOrdinal("text")),
                    SpeakerName = reader.IsDBNull(reader.GetOrdinal("speaker_name")) ? null : reader.GetString(reader.GetOrdinal("speaker_name")),
                    PositionX = reader.IsDBNull(reader.GetOrdinal("position_x")) ? null : reader.GetDecimal(reader.GetOrdinal("position_x")),
                    PositionY = reader.IsDBNull(reader.GetOrdinal("position_y")) ? null : reader.GetDecimal(reader.GetOrdinal("position_y")),
                    Styling = styling,
                    SequenceOrder = reader.IsDBNull(reader.GetOrdinal("sequence_order")) ? null : reader.GetInt32(reader.GetOrdinal("sequence_order"))
                });
            }

            return cues;
        }

        private async Task<Guid> CreateCue(SqlConnection conn, Guid trackId, dynamic cueDto, int order)
        {
            var cueId = Guid.NewGuid();

            var insertQuery = @"
                INSERT INTO subtitle_cues (
                    id, track_id, start_time, end_time, text, speaker_name, sequence_order
                ) VALUES (
                    @id, @trackId, @startTime, @endTime, @text, @speakerName, @order
                )";

            await using var cmd = new SqlCommand(insertQuery, conn);
            cmd.Parameters.AddWithValue("id", cueId);
            cmd.Parameters.AddWithValue("trackId", trackId);
            cmd.Parameters.AddWithValue("startTime", cueDto.StartTime);
            cmd.Parameters.AddWithValue("endTime", cueDto.EndTime);
            cmd.Parameters.AddWithValue("text", cueDto.Text);
            cmd.Parameters.AddWithValue("speakerName", cueDto.SpeakerName ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("order", order);

            await cmd.ExecuteNonQueryAsync();

            return cueId;
        }

        private string GenerateSRT(List<SubtitleCueDto> cues)
        {
            var sb = new StringBuilder();

            for (int i = 0; i < cues.Count; i++)
            {
                var cue = cues[i];
                sb.AppendLine((i + 1).ToString());
                sb.AppendLine($"{cue.StartTime.Replace('.', ',')} --> {cue.EndTime.Replace('.', ',')}");
                sb.AppendLine(cue.Text);
                sb.AppendLine();
            }

            return sb.ToString();
        }

        private string GenerateVTT(List<SubtitleCueDto> cues)
        {
            var sb = new StringBuilder();
            sb.AppendLine("WEBVTT");
            sb.AppendLine();

            foreach (var cue in cues)
            {
                sb.AppendLine($"{cue.StartTime} --> {cue.EndTime}");
                sb.AppendLine(cue.Text);
                sb.AppendLine();
            }

            return sb.ToString();
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }
}