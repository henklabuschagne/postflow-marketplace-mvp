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
    [Route("api/v1/projects/{projectId}/qc")]
    public class QCController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<QCController> _logger;

        public QCController(IConfiguration configuration, ILogger<QCController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/qc/sessions
        [HttpGet("sessions")]
        public async Task<ActionResult<List<QCSessionDto>>> GetSessions(
            Guid projectId, [FromQuery] string? status = null)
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
                        q.*,
                        u.id as creator_id, u.email as creator_email, 
                        u.full_name as creator_name, u.avatar_url as creator_avatar,
                        a.id as assigned_id, a.email as assigned_email,
                        a.full_name as assigned_name, a.avatar_url as assigned_avatar
                    FROM qc_sessions q
                    LEFT JOIN users u ON u.id = q.created_by
                    LEFT JOIN users a ON a.id = q.assigned_to
                    WHERE q.project_id = @projectId";

                if (!string.IsNullOrEmpty(status))
                {
                    query += " AND q.status = @status";
                }

                query += " ORDER BY q.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                if (!string.IsNullOrEmpty(status))
                {
                    cmd.Parameters.AddWithValue("status", status);
                }

                var sessions = new List<QCSessionDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    sessions.Add(MapQCSessionFromReader(reader));
                }

                return Ok(sessions);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching QC sessions for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch QC sessions" });
            }
        }

        // GET: api/projects/{projectId}/qc/sessions/{id}
        [HttpGet("sessions/{id}")]
        public async Task<ActionResult<QCSessionDto>> GetSession(Guid projectId, Guid id)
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
                        q.*,
                        u.id as creator_id, u.email as creator_email, 
                        u.full_name as creator_name, u.avatar_url as creator_avatar,
                        a.id as assigned_id, a.email as assigned_email,
                        a.full_name as assigned_name, a.avatar_url as assigned_avatar
                    FROM qc_sessions q
                    LEFT JOIN users u ON u.id = q.created_by
                    LEFT JOIN users a ON a.id = q.assigned_to
                    WHERE q.id = @id AND q.project_id = @projectId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "QC session not found" });
                }

                var session = MapQCSessionFromReader(reader);
                await reader.CloseAsync();

                // Load related data
                session.ChecklistItems = await GetChecklistItems(conn, id);
                session.Issues = await GetQCIssues(conn, id);

                return Ok(session);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching QC session {id}");
                return StatusCode(500, new { error = "Failed to fetch QC session" });
            }
        }

        // POST: api/projects/{projectId}/qc/sessions
        [HttpPost("sessions")]
        public async Task<ActionResult<QCSessionDto>> CreateSession(
            Guid projectId, [FromBody] CreateQCSessionDto dto)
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
                    INSERT INTO qc_sessions (
                        id, project_id, template_id, shot_id, file_id, version_id,
                        review_session_id, title, qc_type, priority, status,
                        assigned_to, created_by, created_at
                    ) VALUES (
                        @id, @projectId, @templateId, @shotId, @fileId, @versionId,
                        @reviewSessionId, @title, @qcType, @priority, 'not_started',
                        @assignedTo, @createdBy, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", sessionId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("templateId", (object)dto.TemplateId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("shotId", (object)dto.ShotId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("fileId", (object)dto.FileId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("versionId", (object)dto.VersionId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("reviewSessionId", (object)dto.ReviewSessionId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("title", dto.Title);
                cmd.Parameters.AddWithValue("qcType", dto.QCType);
                cmd.Parameters.AddWithValue("priority", dto.Priority);
                cmd.Parameters.AddWithValue("assignedTo", (object)dto.AssignedTo ?? DBNull.Value);
                cmd.Parameters.AddWithValue("createdBy", userId);

                await cmd.ExecuteNonQueryAsync();

                // If template is provided, copy checklist items
                if (dto.TemplateId.HasValue)
                {
                    await CopyChecklistItemsFromTemplate(conn, sessionId, dto.TemplateId.Value);
                }

                return await GetSession(projectId, sessionId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating QC session");
                return StatusCode(500, new { error = "Failed to create QC session" });
            }
        }

        // PUT: api/projects/{projectId}/qc/sessions/{id}/checklist/{itemId}
        [HttpPut("sessions/{id}/checklist/{itemId}")]
        public async Task<ActionResult> UpdateChecklistItem(
            Guid projectId, Guid id, Guid itemId, [FromBody] UpdateQCChecklistItemDto dto)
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

                // SM-005 fix: guard against modifying checklist items on terminal sessions
                var sessionStatusQuery = "SELECT status FROM qc_sessions WHERE id = @sid AND project_id = @pid";
                await using var statusCmd = new SqlCommand(sessionStatusQuery, conn);
                statusCmd.Parameters.AddWithValue("sid", id);
                statusCmd.Parameters.AddWithValue("pid", projectId);
                var sessionStatus = await statusCmd.ExecuteScalarAsync() as string;
                if (sessionStatus == "passed" || sessionStatus == "failed")
                {
                    return BadRequest(new { error = $"Cannot modify checklist items on a session that has already {sessionStatus}. Re-open the session first." });
                }

                var updateQuery = @"
                    UPDATE qc_checklist_items SET
                        status = COALESCE(@status, status),
                        notes = COALESCE(@notes, notes),
                        actual_value = COALESCE(@actualValue, actual_value),
                        checked_by = @checkedBy,
                        checked_at = GETUTCDATE()
                    WHERE id = @itemId AND session_id = @sessionId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("itemId", itemId);
                cmd.Parameters.AddWithValue("sessionId", id);
                cmd.Parameters.AddWithValue("status", dto.Status ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("notes", dto.Notes ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("actualValue", dto.ActualValue ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("checkedBy", userId);

                await cmd.ExecuteNonQueryAsync();

                // Check if all items are checked
                await UpdateSessionStatus(conn, id);

                return Ok(new { message = "Checklist item updated successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error updating checklist item {itemId}");
                return StatusCode(500, new { error = "Failed to update checklist item" });
            }
        }

        // POST: api/projects/{projectId}/qc/sessions/{id}/issues
        [HttpPost("sessions/{id}/issues")]
        public async Task<ActionResult<QCIssueDto>> CreateIssue(
            Guid projectId, Guid id, [FromBody] CreateQCIssueDto dto)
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

                // SM-005 fix: guard against creating issues on passed sessions
                var issueSessionStatusQuery = "SELECT status FROM qc_sessions WHERE id = @isid AND project_id = @ipid";
                await using var issueStatusCmd = new SqlCommand(issueSessionStatusQuery, conn);
                issueStatusCmd.Parameters.AddWithValue("isid", id);
                issueStatusCmd.Parameters.AddWithValue("ipid", projectId);
                var issueSessionStatus = await issueStatusCmd.ExecuteScalarAsync() as string;
                if (issueSessionStatus == "passed")
                {
                    return BadRequest(new { error = "Cannot add issues to a session that has already passed. Re-open the session first." });
                }

                var issueId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO qc_issues (
                        id, session_id, issue_type, severity, title, description,
                        timecode, frame_number, screenshot_url, status,
                        assigned_to, reported_by, created_at
                    ) VALUES (
                        @id, @sessionId, @issueType, @severity, @title, @description,
                        @timecode, @frameNumber, @screenshotUrl, 'open',
                        @assignedTo, @reportedBy, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", issueId);
                cmd.Parameters.AddWithValue("sessionId", id);
                cmd.Parameters.AddWithValue("issueType", dto.IssueType);
                cmd.Parameters.AddWithValue("severity", dto.Severity);
                cmd.Parameters.AddWithValue("title", dto.Title);
                cmd.Parameters.AddWithValue("description", dto.Description);
                cmd.Parameters.AddWithValue("timecode", dto.Timecode ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("frameNumber", (object)dto.FrameNumber ?? DBNull.Value);
                cmd.Parameters.AddWithValue("screenshotUrl", dto.ScreenshotUrl ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("assignedTo", (object)dto.AssignedTo ?? DBNull.Value);
                cmd.Parameters.AddWithValue("reportedBy", userId);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { issueId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating QC issue");
                return StatusCode(500, new { error = "Failed to create QC issue" });
            }
        }

        // POST: api/projects/{projectId}/qc/sessions/{id}/reopen
        // SM-005 fix: explicit re-open endpoint for terminal sessions
        [HttpPost("sessions/{id}/reopen")]
        public async Task<ActionResult> ReopenSession(Guid projectId, Guid id)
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

                // Only terminal sessions (passed/failed) can be re-opened
                var statusQuery = "SELECT status FROM qc_sessions WHERE id = @id AND project_id = @projectId";
                await using var statusCmd = new SqlCommand(statusQuery, conn);
                statusCmd.Parameters.AddWithValue("id", id);
                statusCmd.Parameters.AddWithValue("projectId", projectId);
                var currentStatus = await statusCmd.ExecuteScalarAsync() as string;

                if (currentStatus == null)
                {
                    return NotFound(new { error = "QC session not found" });
                }
                if (currentStatus != "passed" && currentStatus != "failed")
                {
                    return BadRequest(new { error = $"Only passed or failed sessions can be re-opened. Current status: {currentStatus}" });
                }

                // Reset session to in_progress and clear completed_at
                var updateQuery = @"
                    UPDATE qc_sessions SET 
                        status = 'in_progress',
                        completed_at = NULL
                    WHERE id = @id AND project_id = @projectId";
                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);
                await cmd.ExecuteNonQueryAsync();

                _logger.LogInformation("QC session {SessionId} re-opened by user {UserId} (was {OldStatus})", id, userId, currentStatus);

                return Ok(new { message = "QC session re-opened", previousStatus = currentStatus, newStatus = "in_progress" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error re-opening QC session {id}");
                return StatusCode(500, new { error = "Failed to re-open QC session" });
            }
        }

        // GET: api/projects/{projectId}/qc/templates
        [HttpGet("templates")]
        public async Task<ActionResult<List<QCTemplateDto>>> GetTemplates(Guid projectId)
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
                    SELECT * FROM qc_templates 
                    WHERE project_id = @projectId OR project_id IS NULL
                    ORDER BY is_default DESC, name ASC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var templates = new List<QCTemplateDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    var checklistJson = reader["checklist_items"]?.ToString();
                    var checklistItems = !string.IsNullOrEmpty(checklistJson)
                        ? JsonConvert.DeserializeObject<List<ChecklistItemDto>>(checklistJson)
                        : new List<ChecklistItemDto>();

                    var autoChecksJson = reader["auto_checks"]?.ToString();
                    var autoChecks = !string.IsNullOrEmpty(autoChecksJson)
                        ? JsonConvert.DeserializeObject<Dictionary<string, string>>(autoChecksJson)
                        : new Dictionary<string, string>();

                    templates.Add(new QCTemplateDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        ProjectId = reader.IsDBNull(reader.GetOrdinal("project_id")) 
                            ? Guid.Empty 
                            : reader.GetGuid(reader.GetOrdinal("project_id")),
                        Name = reader.GetString(reader.GetOrdinal("name")),
                        Category = reader.GetString(reader.GetOrdinal("category")),
                        ChecklistItems = checklistItems,
                        AutoChecks = autoChecks,
                        IsDefault = reader.GetBoolean(reader.GetOrdinal("is_default")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
                    });
                }

                return Ok(templates);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching QC templates for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch templates" });
            }
        }

        // POST: api/projects/{projectId}/qc/templates
        [HttpPost("templates")]
        public async Task<ActionResult<QCTemplateDto>> CreateTemplate(
            Guid projectId, [FromBody] CreateQCTemplateDto dto)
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

                var templateId = Guid.NewGuid();
                var checklistJson = JsonConvert.SerializeObject(dto.ChecklistItems ?? new List<ChecklistItemDto>());
                var autoChecksJson = JsonConvert.SerializeObject(dto.AutoChecks ?? new Dictionary<string, string>());

                var insertQuery = @"
                    INSERT INTO qc_templates (
                        id, project_id, name, category, checklist_items, auto_checks, is_default, created_at
                    ) VALUES (
                        @id, @projectId, @name, @category, @checklistItems, @autoChecks, @isDefault, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", templateId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("name", dto.Name);
                cmd.Parameters.AddWithValue("category", dto.Category);
                cmd.Parameters.AddWithValue("checklistItems", checklistJson);
                cmd.Parameters.AddWithValue("autoChecks", autoChecksJson);
                cmd.Parameters.AddWithValue("isDefault", dto.IsDefault);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { templateId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating QC template");
                return StatusCode(500, new { error = "Failed to create template" });
            }
        }

        // GET: api/projects/{projectId}/qc/stats
        [HttpGet("stats")]
        public async Task<ActionResult<QCStatsDto>> GetStats(Guid projectId)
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

                var stats = new QCStatsDto
                {
                    ByStatus = new Dictionary<string, int>(),
                    ByType = new Dictionary<string, int>(),
                    Issues = new QCIssueStatsDto
                    {
                        BySeverity = new Dictionary<string, int>()
                    }
                };

                // Total sessions
                var countQuery = "SELECT COUNT(*) FROM qc_sessions WHERE project_id = @projectId";
                await using var countCmd = new SqlCommand(countQuery, conn);
                countCmd.Parameters.AddWithValue("projectId", projectId);
                stats.TotalSessions = Convert.ToInt32(await countCmd.ExecuteScalarAsync());

                // By status
                var statusQuery = @"
                    SELECT status, COUNT(*) as count 
                    FROM qc_sessions 
                    WHERE project_id = @projectId 
                    GROUP BY status";
                await using var statusCmd = new SqlCommand(statusQuery, conn);
                statusCmd.Parameters.AddWithValue("projectId", projectId);
                await using var statusReader = await statusCmd.ExecuteReaderAsync();
                while (await statusReader.ReadAsync())
                {
                    stats.ByStatus[statusReader.GetString(0)] = Convert.ToInt32(statusReader.GetInt64(1));
                }
                await statusReader.CloseAsync();

                // Issues stats
                var issuesQuery = @"
                    SELECT 
                        COUNT(*) as total,
                        COUNT(CASE WHEN status = 'open' THEN 1 END) as open,
                        COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved
                    FROM qc_issues qi
                    INNER JOIN qc_sessions qs ON qs.id = qi.session_id
                    WHERE qs.project_id = @projectId";
                await using var issuesCmd = new SqlCommand(issuesQuery, conn);
                issuesCmd.Parameters.AddWithValue("projectId", projectId);
                await using var issuesReader = await issuesCmd.ExecuteReaderAsync();
                if (await issuesReader.ReadAsync())
                {
                    stats.Issues.Total = Convert.ToInt32(issuesReader.GetInt64(0));
                    stats.Issues.Open = Convert.ToInt32(issuesReader.GetInt64(1));
                    stats.Issues.Resolved = Convert.ToInt32(issuesReader.GetInt64(2));
                }

                return Ok(stats);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching QC stats for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch stats" });
            }
        }

        // Helper methods
        private QCSessionDto MapQCSessionFromReader(SqlDataReader reader)
        {
            return new QCSessionDto
            {
                Id = reader.GetGuid(reader.GetOrdinal("id")),
                ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                TemplateId = reader.IsDBNull(reader.GetOrdinal("template_id")) ? null : reader.GetGuid(reader.GetOrdinal("template_id")),
                ShotId = reader.IsDBNull(reader.GetOrdinal("shot_id")) ? null : reader.GetGuid(reader.GetOrdinal("shot_id")),
                FileId = reader.IsDBNull(reader.GetOrdinal("file_id")) ? null : reader.GetGuid(reader.GetOrdinal("file_id")),
                VersionId = reader.IsDBNull(reader.GetOrdinal("version_id")) ? null : reader.GetGuid(reader.GetOrdinal("version_id")),
                Title = reader.GetString(reader.GetOrdinal("title")),
                QCType = reader.GetString(reader.GetOrdinal("qc_type")),
                Priority = reader.GetString(reader.GetOrdinal("priority")),
                Status = reader.GetString(reader.GetOrdinal("status")),
                AssignedTo = reader.IsDBNull(reader.GetOrdinal("assigned_to")) ? null : reader.GetGuid(reader.GetOrdinal("assigned_to")),
                CreatedBy = reader.GetGuid(reader.GetOrdinal("created_by")),
                CompletedAt = reader.IsDBNull(reader.GetOrdinal("completed_at")) ? null : reader.GetDateTime(reader.GetOrdinal("completed_at")),
                CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                CreatedByUser = new UserDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("creator_id")),
                    Email = reader.GetString(reader.GetOrdinal("creator_email")),
                    FullName = reader.GetString(reader.GetOrdinal("creator_name")),
                    AvatarUrl = reader.IsDBNull(reader.GetOrdinal("creator_avatar")) ? null : reader.GetString(reader.GetOrdinal("creator_avatar"))
                },
                AssignedUser = !reader.IsDBNull(reader.GetOrdinal("assigned_id")) ? new UserDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("assigned_id")),
                    Email = reader.GetString(reader.GetOrdinal("assigned_email")),
                    FullName = reader.GetString(reader.GetOrdinal("assigned_name")),
                    AvatarUrl = reader.IsDBNull(reader.GetOrdinal("assigned_avatar")) ? null : reader.GetString(reader.GetOrdinal("assigned_avatar"))
                } : null
            };
        }

        private async Task<List<QCChecklistItemDto>> GetChecklistItems(SqlConnection conn, Guid sessionId)
        {
            var items = new List<QCChecklistItemDto>();

            // DB-010 fix: alias table columns name→item_name, category→item_category
            var query = @"
                SELECT id, session_id, 
                    name AS item_name, category AS item_category,
                    check_type, expected_value, actual_value, 
                    status, notes, sequence_order, checked_by, checked_at
                FROM qc_checklist_items 
                WHERE session_id = @sessionId 
                ORDER BY sequence_order";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("sessionId", sessionId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                items.Add(new QCChecklistItemDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    SessionId = reader.GetGuid(reader.GetOrdinal("session_id")),
                    ItemName = reader.GetString(reader.GetOrdinal("item_name")),
                    ItemCategory = reader.GetString(reader.GetOrdinal("item_category")),
                    CheckType = reader.GetString(reader.GetOrdinal("check_type")),
                    ExpectedValue = reader.IsDBNull(reader.GetOrdinal("expected_value")) ? null : reader.GetString(reader.GetOrdinal("expected_value")),
                    ActualValue = reader.IsDBNull(reader.GetOrdinal("actual_value")) ? null : reader.GetString(reader.GetOrdinal("actual_value")),
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    Notes = reader.IsDBNull(reader.GetOrdinal("notes")) ? null : reader.GetString(reader.GetOrdinal("notes")),
                    SequenceOrder = reader.GetInt32(reader.GetOrdinal("sequence_order")),
                    CheckedBy = reader.IsDBNull(reader.GetOrdinal("checked_by")) ? null : reader.GetGuid(reader.GetOrdinal("checked_by")),
                    CheckedAt = reader.IsDBNull(reader.GetOrdinal("checked_at")) ? null : reader.GetDateTime(reader.GetOrdinal("checked_at"))
                });
            }

            return items;
        }

        private async Task<List<QCIssueDto>> GetQCIssues(SqlConnection conn, Guid sessionId)
        {
            var issues = new List<QCIssueDto>();

            var query = @"
                SELECT 
                    i.*,
                    r.id as reporter_id, r.email as reporter_email, r.full_name as reporter_name, r.avatar_url as reporter_avatar,
                    a.id as assigned_user_id, a.email as assigned_email, a.full_name as assigned_name, a.avatar_url as assigned_avatar
                FROM qc_issues i
                LEFT JOIN users r ON r.id = i.reported_by
                LEFT JOIN users a ON a.id = i.assigned_to
                WHERE i.session_id = @sessionId
                ORDER BY i.created_at DESC";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("sessionId", sessionId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                issues.Add(new QCIssueDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    SessionId = reader.GetGuid(reader.GetOrdinal("session_id")),
                    IssueType = reader.GetString(reader.GetOrdinal("issue_type")),
                    Severity = reader.GetString(reader.GetOrdinal("severity")),
                    Title = reader.GetString(reader.GetOrdinal("title")),
                    Description = reader.GetString(reader.GetOrdinal("description")),
                    Timecode = reader.IsDBNull(reader.GetOrdinal("timecode")) ? null : reader.GetString(reader.GetOrdinal("timecode")),
                    FrameNumber = reader.IsDBNull(reader.GetOrdinal("frame_number")) ? null : reader.GetInt32(reader.GetOrdinal("frame_number")),
                    ScreenshotUrl = reader.IsDBNull(reader.GetOrdinal("screenshot_url")) ? null : reader.GetString(reader.GetOrdinal("screenshot_url")),
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    AssignedTo = reader.IsDBNull(reader.GetOrdinal("assigned_to")) ? null : reader.GetGuid(reader.GetOrdinal("assigned_to")),
                    ReportedBy = reader.GetGuid(reader.GetOrdinal("reported_by")),
                    ResolvedBy = reader.IsDBNull(reader.GetOrdinal("resolved_by")) ? null : reader.GetGuid(reader.GetOrdinal("resolved_by")),
                    ResolvedAt = reader.IsDBNull(reader.GetOrdinal("resolved_at")) ? null : reader.GetDateTime(reader.GetOrdinal("resolved_at")),
                    CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                    ReportedUser = new UserDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("reporter_id")),
                        Email = reader.GetString(reader.GetOrdinal("reporter_email")),
                        FullName = reader.GetString(reader.GetOrdinal("reporter_name")),
                        AvatarUrl = reader.IsDBNull(reader.GetOrdinal("reporter_avatar")) ? null : reader.GetString(reader.GetOrdinal("reporter_avatar"))
                    }
                });
            }

            return issues;
        }

        private async Task CopyChecklistItemsFromTemplate(SqlConnection conn, Guid sessionId, Guid templateId)
        {
            var query = "SELECT checklist_items FROM qc_templates WHERE id = @templateId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("templateId", templateId);

            var checklistJson = await cmd.ExecuteScalarAsync() as string;
            if (string.IsNullOrEmpty(checklistJson)) return;

            var items = JsonConvert.DeserializeObject<List<ChecklistItemDto>>(checklistJson);
            
            for (int i = 0; i < items.Count; i++)
            {
                var item = items[i];
                // DB-010 fix: use actual table column names (name, category) not aliases
                var insertQuery = @"
                    INSERT INTO qc_checklist_items (
                        id, session_id, name, category, check_type, expected_value, status, sequence_order
                    ) VALUES (
                        @id, @sessionId, @itemName, @itemCategory, @checkType, @expectedValue, 'pending', @order
                    )";

                await using var insertCmd = new SqlCommand(insertQuery, conn);
                insertCmd.Parameters.AddWithValue("id", Guid.NewGuid());
                insertCmd.Parameters.AddWithValue("sessionId", sessionId);
                insertCmd.Parameters.AddWithValue("itemName", item.Name);
                insertCmd.Parameters.AddWithValue("itemCategory", item.Category);
                insertCmd.Parameters.AddWithValue("checkType", item.CheckType);
                insertCmd.Parameters.AddWithValue("expectedValue", item.ExpectedValue ?? (object)DBNull.Value);
                insertCmd.Parameters.AddWithValue("order", i);

                await insertCmd.ExecuteNonQueryAsync();
            }
        }

        /// <summary>
        /// SM-005 fix: compute session status from checklist + issue state with proper transition rules.
        /// Valid state machine:
        ///   not_started → in_progress (first checklist update)
        ///   in_progress → passed (all items passed, no open critical/high issues)
        ///   in_progress → failed (any item failed)
        ///   in_progress → blocked (has open critical/high issues that prevent completion)
        ///   blocked → in_progress (issues resolved)
        ///   passed/failed → in_progress (only via explicit /reopen endpoint)
        /// </summary>
        private async Task UpdateSessionStatus(SqlConnection conn, Guid sessionId)
        {
            // SM-005 fix: don't auto-transition terminal sessions (requires explicit re-open)
            var currentStatusQuery = "SELECT status FROM qc_sessions WHERE id = @csid";
            await using var csCmd = new SqlCommand(currentStatusQuery, conn);
            csCmd.Parameters.AddWithValue("csid", sessionId);
            var currentStatus = await csCmd.ExecuteScalarAsync() as string;
            if (currentStatus == "passed" || currentStatus == "failed")
            {
                return; // Terminal — only /reopen can change this
            }

            var query = @"
                SELECT 
                    COUNT(*) as total,
                    COUNT(CASE WHEN status = 'passed' THEN 1 END) as passed,
                    COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed
                FROM qc_checklist_items 
                WHERE session_id = @sessionId";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("sessionId", sessionId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return;

            var total = Convert.ToInt32(reader.GetInt64(0));
            var passed = Convert.ToInt32(reader.GetInt64(1));
            var failed = Convert.ToInt32(reader.GetInt64(2));
            await reader.CloseAsync();

            // SM-005 fix: check for blocking issues (open critical/high severity)
            var blockingQuery = @"
                SELECT COUNT(*) FROM qc_issues 
                WHERE session_id = @bsid 
                  AND status = 'open' 
                  AND severity IN ('critical', 'high')";
            await using var blockCmd = new SqlCommand(blockingQuery, conn);
            blockCmd.Parameters.AddWithValue("bsid", sessionId);
            var blockingIssues = Convert.ToInt32(await blockCmd.ExecuteScalarAsync());

            string newStatus = "in_progress";
            if (blockingIssues > 0)
            {
                newStatus = "blocked";
            }
            else if (passed + failed == total && total > 0)
            {
                newStatus = failed > 0 ? "failed" : "passed";
            }

            var updateQuery = @"
                UPDATE qc_sessions SET 
                    status = @status,
                    completed_at = CASE WHEN @status IN ('passed', 'failed') THEN GETUTCDATE() ELSE completed_at END
                WHERE id = @sessionId";

            await using var updateCmd = new SqlCommand(updateQuery, conn);
            updateCmd.Parameters.AddWithValue("status", newStatus);
            updateCmd.Parameters.AddWithValue("sessionId", sessionId);
            await updateCmd.ExecuteNonQueryAsync();
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }
}