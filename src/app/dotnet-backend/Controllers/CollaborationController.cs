using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/collaboration")]
    public class CollaborationController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<CollaborationController> _logger;

        public CollaborationController(IConfiguration configuration, ILogger<CollaborationController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/collaboration/sessions
        [HttpGet("sessions")]
        public async Task<ActionResult<List<CollaborationSessionDto>>> GetSessions(Guid projectId)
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
                    SELECT 
                        cs.*,
                        u.id as host_id, u.email as host_email, u.full_name as host_name, u.avatar_url as host_avatar
                    FROM collaboration_sessions cs
                    LEFT JOIN users u ON u.id = cs.host_user_id
                    WHERE cs.project_id = @projectId
                    ORDER BY cs.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var sessions = new List<CollaborationSessionDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    sessions.Add(new CollaborationSessionDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                        FileId = reader.IsDBNull(reader.GetOrdinal("file_id")) ? null : reader.GetGuid(reader.GetOrdinal("file_id")),
                        ShotId = reader.IsDBNull(reader.GetOrdinal("shot_id")) ? null : reader.GetGuid(reader.GetOrdinal("shot_id")),
                        SessionType = reader.GetString(reader.GetOrdinal("session_type")),
                        Status = reader.GetString(reader.GetOrdinal("status")),
                        ScheduledAt = reader.IsDBNull(reader.GetOrdinal("scheduled_at")) ? null : reader.GetDateTime(reader.GetOrdinal("scheduled_at")),
                        StartedAt = reader.IsDBNull(reader.GetOrdinal("started_at")) ? null : reader.GetDateTime(reader.GetOrdinal("started_at")),
                        EndedAt = reader.IsDBNull(reader.GetOrdinal("ended_at")) ? null : reader.GetDateTime(reader.GetOrdinal("ended_at")),
                        HostUserId = reader.GetGuid(reader.GetOrdinal("host_user_id")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        HostUser = new UserDto
                        {
                            Id = reader.GetGuid(reader.GetOrdinal("host_id")),
                            Email = reader.GetString(reader.GetOrdinal("host_email")),
                            FullName = reader.GetString(reader.GetOrdinal("host_name")),
                            AvatarUrl = reader.IsDBNull(reader.GetOrdinal("host_avatar")) ? null : reader.GetString(reader.GetOrdinal("host_avatar"))
                        }
                    });
                }

                return Ok(sessions);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching collaboration sessions for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch collaboration sessions" });
            }
        }

        // POST: api/projects/{projectId}/collaboration/sessions
        [HttpPost("sessions")]
        public async Task<ActionResult<CollaborationSessionDto>> CreateSession(
            Guid projectId, [FromBody] CreateCollaborationSessionDto dto)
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

                var sessionId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO collaboration_sessions (
                        id, project_id, file_id, shot_id, session_type, status,
                        scheduled_at, host_user_id, created_at
                    ) VALUES (
                        @id, @projectId, @fileId, @shotId, @sessionType, 'scheduled',
                        @scheduledAt, @hostUserId, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", sessionId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("fileId", (object)dto.FileId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("shotId", (object)dto.ShotId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("sessionType", dto.SessionType);
                cmd.Parameters.AddWithValue("scheduledAt", (object)dto.ScheduledAt ?? DBNull.Value);
                cmd.Parameters.AddWithValue("hostUserId", userId);

                await cmd.ExecuteNonQueryAsync();

                // Add participants
                if (dto.ParticipantIds != null && dto.ParticipantIds.Count > 0)
                {
                    foreach (var participantId in dto.ParticipantIds)
                    {
                        await AddParticipant(conn, sessionId, participantId, "participant");
                    }
                }

                return Ok(new { sessionId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating collaboration session");
                return StatusCode(500, new { error = "Failed to create collaboration session" });
            }
        }

        // GET: api/projects/{projectId}/collaboration/presence
        [HttpGet("presence")]
        public async Task<ActionResult<List<UserPresenceDto>>> GetPresence(Guid projectId)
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
                    SELECT 
                        up.*,
                        u.id as user_id, u.email, u.full_name, u.avatar_url
                    FROM user_presence up
                    INNER JOIN users u ON u.id = up.user_id
                    WHERE up.project_id = @projectId 
                    AND up.last_seen > DATEADD(MINUTE, -5, GETUTCDATE())
                    ORDER BY up.last_seen DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var presence = new List<UserPresenceDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    var cursorJson = reader["cursor_position"]?.ToString();
                    var cursor = !string.IsNullOrEmpty(cursorJson)
                        ? JsonConvert.DeserializeObject<object>(cursorJson)
                        : null;

                    presence.Add(new UserPresenceDto
                    {
                        UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                        ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                        Status = reader.GetString(reader.GetOrdinal("status")),
                        CurrentFileId = reader.IsDBNull(reader.GetOrdinal("current_file_id")) ? null : reader.GetGuid(reader.GetOrdinal("current_file_id")),
                        CurrentTimecode = reader.IsDBNull(reader.GetOrdinal("current_timecode")) ? null : reader.GetString(reader.GetOrdinal("current_timecode")),
                        CursorPosition = cursor,
                        LastSeen = reader.GetDateTime(reader.GetOrdinal("last_seen")),
                        User = new UserDto
                        {
                            Id = reader.GetGuid(reader.GetOrdinal("user_id")),
                            Email = reader.GetString(reader.GetOrdinal("email")),
                            FullName = reader.GetString(reader.GetOrdinal("full_name")),
                            AvatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url"))
                        }
                    });
                }

                return Ok(presence);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching presence for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch presence" });
            }
        }

        // PUT: api/projects/{projectId}/collaboration/presence
        [HttpPut("presence")]
        public async Task<ActionResult> UpdatePresence(Guid projectId, [FromBody] UpdatePresenceDto dto)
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

                var cursorJson = dto.CursorPosition != null 
                    ? JsonConvert.SerializeObject(dto.CursorPosition) 
                    : null;

                var upsertQuery = @"
                    MERGE INTO user_presence AS target
                    USING (SELECT @userId AS user_id, @projectId AS project_id) AS source
                    ON target.user_id = source.user_id AND target.project_id = source.project_id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            status = @status,
                            current_file_id = @fileId,
                            current_timecode = @timecode,
                            cursor_position = @cursor,
                            last_seen = GETUTCDATE()
                    WHEN NOT MATCHED THEN
                        INSERT (id, user_id, project_id, status, current_file_id, current_timecode, cursor_position, last_seen)
                        VALUES (@id, @userId, @projectId, @status, @fileId, @timecode, @cursor, GETUTCDATE());";

                await using var cmd = new SqlCommand(upsertQuery, conn);
                cmd.Parameters.AddWithValue("id", Guid.NewGuid());
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("status", dto.Status ?? "online");
                cmd.Parameters.AddWithValue("fileId", (object)dto.CurrentFileId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("timecode", dto.CurrentTimecode ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("cursor", cursorJson ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Presence updated" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating presence");
                return StatusCode(500, new { error = "Failed to update presence" });
            }
        }

        // POST: api/projects/{projectId}/collaboration/sessions/{sessionId}/annotations
        [HttpPost("sessions/{sessionId}/annotations")]
        public async Task<ActionResult> CreateAnnotation(
            Guid projectId, Guid sessionId, [FromBody] CreateAnnotationDto dto)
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

                var drawingJson = JsonConvert.SerializeObject(dto.DrawingData);

                var insertQuery = @"
                    INSERT INTO collaboration_annotations (
                        id, session_id, user_id, annotation_type, timecode, 
                        drawing_data, color, created_at
                    ) VALUES (
                        @id, @sessionId, @userId, @type, @timecode,
                        @drawing, @color, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", Guid.NewGuid());
                cmd.Parameters.AddWithValue("sessionId", sessionId);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("type", dto.AnnotationType);
                cmd.Parameters.AddWithValue("timecode", dto.Timecode ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("drawing", drawingJson);
                cmd.Parameters.AddWithValue("color", dto.Color ?? "#FF0000");

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Annotation created" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating annotation");
                return StatusCode(500, new { error = "Failed to create annotation" });
            }
        }

        // Helper methods
        private async Task AddParticipant(SqlConnection conn, Guid sessionId, Guid userId, string role)
        {
            var insertQuery = @"
                INSERT INTO collaboration_participants (id, session_id, user_id, role, is_present)
                VALUES (@id, @sessionId, @userId, @role, 0)";

            await using var cmd = new SqlCommand(insertQuery, conn);
            cmd.Parameters.AddWithValue("id", Guid.NewGuid());
            cmd.Parameters.AddWithValue("sessionId", sessionId);
            cmd.Parameters.AddWithValue("userId", userId);
            cmd.Parameters.AddWithValue("role", role);

            await cmd.ExecuteNonQueryAsync();
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }
}