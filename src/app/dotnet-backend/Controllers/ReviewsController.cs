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
    [Route("api/v1/projects/{projectId}/reviews")]
    public class ReviewsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<ReviewsController> _logger;

        public ReviewsController(IConfiguration configuration, ILogger<ReviewsController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/reviews
        [HttpGet]
        public async Task<ActionResult<List<ReviewSessionDto>>> GetReviewSessions(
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
                        r.*,
                        u.id as creator_id, u.email as creator_email, 
                        u.full_name as creator_name, u.avatar_url as creator_avatar
                    FROM review_sessions r
                    LEFT JOIN users u ON u.id = r.created_by
                    WHERE r.project_id = @projectId";

                if (!string.IsNullOrEmpty(status))
                {
                    query += " AND r.status = @status";
                }

                query += " ORDER BY r.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                if (!string.IsNullOrEmpty(status))
                {
                    cmd.Parameters.AddWithValue("status", status);
                }

                var sessions = new List<ReviewSessionDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    sessions.Add(MapReviewSessionFromReader(reader));
                }

                return Ok(sessions);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching review sessions for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch review sessions" });
            }
        }

        // GET: api/projects/{projectId}/reviews/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<ReviewSessionDto>> GetReviewSession(Guid projectId, Guid id)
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
                        r.*,
                        u.id as creator_id, u.email as creator_email, 
                        u.full_name as creator_name, u.avatar_url as creator_avatar
                    FROM review_sessions r
                    LEFT JOIN users u ON u.id = r.created_by
                    WHERE r.id = @id AND r.project_id = @projectId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Review session not found" });
                }

                var session = MapReviewSessionFromReader(reader);
                await reader.CloseAsync();

                // Load related data
                session.Items = await GetReviewItems(conn, id);
                session.Approvers = await GetReviewApprovers(conn, id);

                return Ok(session);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching review session {id}");
                return StatusCode(500, new { error = "Failed to fetch review session" });
            }
        }

        // POST: api/projects/{projectId}/reviews
        [HttpPost]
        public async Task<ActionResult<ReviewSessionDto>> CreateReviewSession(
            Guid projectId, [FromBody] CreateReviewSessionDto dto)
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
                var totalStages = dto.Reviewers?.Max(r => r.StageNumber) ?? 1;

                var insertQuery = @"
                    INSERT INTO review_sessions (
                        id, project_id, title, description, workflow_type, approval_type,
                        status, due_date, total_stages, current_stage, created_by, created_at, updated_at
                    ) VALUES (
                        @id, @projectId, @title, @description, @workflowType, @approvalType,
                        'pending', @dueDate, @totalStages, 1, @createdBy, GETUTCDATE(), GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", sessionId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("title", dto.Title);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("workflowType", dto.WorkflowType);
                cmd.Parameters.AddWithValue("approvalType", dto.ApprovalType);
                cmd.Parameters.AddWithValue("dueDate", (object)dto.DueDate ?? DBNull.Value);
                cmd.Parameters.AddWithValue("totalStages", totalStages);
                cmd.Parameters.AddWithValue("createdBy", userId);

                await cmd.ExecuteNonQueryAsync();

                // Add review items (files)
                if (dto.FileIds != null && dto.FileIds.Count > 0)
                {
                    for (int i = 0; i < dto.FileIds.Count; i++)
                    {
                        await CreateReviewItem(conn, sessionId, dto.FileIds[i], i);
                    }
                }

                // Add reviewers/approvers
                if (dto.Reviewers != null && dto.Reviewers.Count > 0)
                {
                    foreach (var reviewer in dto.Reviewers)
                    {
                        await CreateReviewApprover(conn, sessionId, reviewer);
                    }
                }

                return await GetReviewSession(projectId, sessionId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating review session");
                return StatusCode(500, new { error = "Failed to create review session" });
            }
        }

        // PUT: api/projects/{projectId}/reviews/{id}
        [HttpPut("{id}")]
        public async Task<ActionResult<ReviewSessionDto>> UpdateReviewSession(
            Guid projectId, Guid id, [FromBody] UpdateReviewSessionDto dto)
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

                // BL-006 fix: validate review session status transitions
                if (dto.Status != null)
                {
                    var currentStatusQuery = "SELECT status FROM review_sessions WHERE id = @rid AND project_id = @pid";
                    await using var statusCmd = new SqlCommand(currentStatusQuery, conn);
                    statusCmd.Parameters.AddWithValue("rid", id);
                    statusCmd.Parameters.AddWithValue("pid", projectId);
                    var currentStatus = await statusCmd.ExecuteScalarAsync() as string;

                    if (currentStatus != null && !IsValidReviewTransition(currentStatus, dto.Status))
                    {
                        return BadRequest(new
                        {
                            error = $"Invalid status transition from '{currentStatus}' to '{dto.Status}'",
                            allowedTransitions = GetAllowedReviewTransitions(currentStatus)
                        });
                    }
                }

                var updateQuery = @"
                    UPDATE review_sessions SET
                        title = COALESCE(@title, title),
                        description = COALESCE(@description, description),
                        status = COALESCE(@status, status),
                        due_date = COALESCE(@dueDate, due_date),
                        updated_at = GETUTCDATE()
                    WHERE id = @id AND project_id = @projectId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("title", dto.Title ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("status", dto.Status ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("dueDate", (object)dto.DueDate ?? DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return await GetReviewSession(projectId, id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error updating review session {id}");
                return StatusCode(500, new { error = "Failed to update review session" });
            }
        }

        // DELETE: api/projects/{projectId}/reviews/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteReviewSession(Guid projectId, Guid id)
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

                var deleteQuery = "DELETE FROM review_sessions WHERE id = @id AND project_id = @projectId";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Review session deleted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting review session {id}");
                return StatusCode(500, new { error = "Failed to delete review session" });
            }
        }

        // POST: api/projects/{projectId}/reviews/{id}/submit-decision
        [HttpPost("{id}/submit-decision")]
        public async Task<ActionResult> SubmitDecision(
            Guid projectId, Guid id, [FromBody] SubmitReviewDecisionDto dto)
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

                // Update approver decision
                var updateQuery = @"
                    UPDATE review_approvers SET
                        status = @decision,
                        notes = @notes,
                        decision_date = GETUTCDATE()
                    WHERE session_id = @sessionId AND user_id = @userId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("sessionId", id);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("decision", dto.Decision);
                cmd.Parameters.AddWithValue("notes", dto.Notes ?? (object)DBNull.Value);

                var rowsAffected = await cmd.ExecuteNonQueryAsync();

                if (rowsAffected == 0)
                {
                    return NotFound(new { error = "Approver not found for this session" });
                }

                // Check if session should move to next stage or complete
                await UpdateSessionStatus(conn, id);

                return Ok(new { message = "Decision submitted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error submitting review decision for session {id}");
                return StatusCode(500, new { error = "Failed to submit decision" });
            }
        }

        // POST: api/projects/{projectId}/reviews/{id}/items/{itemId}/feedback
        [HttpPost("{id}/items/{itemId}/feedback")]
        public async Task<ActionResult<ReviewFeedbackDto>> CreateFeedback(
            Guid projectId, Guid id, Guid itemId, [FromBody] CreateReviewFeedbackDto dto)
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

                var feedbackId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO review_feedback (
                        id, review_item_id, user_id, feedback_type, severity,
                        timecode, description, suggested_action, is_resolved, created_at
                    ) VALUES (
                        @id, @itemId, @userId, @feedbackType, @severity,
                        @timecode, @description, @suggestedAction, 0, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", feedbackId);
                cmd.Parameters.AddWithValue("itemId", itemId);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("feedbackType", dto.FeedbackType);
                cmd.Parameters.AddWithValue("severity", dto.Severity);
                cmd.Parameters.AddWithValue("timecode", dto.Timecode ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("description", dto.Description);
                cmd.Parameters.AddWithValue("suggestedAction", dto.SuggestedAction ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { feedbackId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating review feedback");
                return StatusCode(500, new { error = "Failed to create feedback" });
            }
        }

        // GET: api/projects/{projectId}/reviews/stats
        [HttpGet("stats")]
        public async Task<ActionResult<ReviewStatsDto>> GetStats(Guid projectId)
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

                var stats = new ReviewStatsDto
                {
                    ByStatus = new Dictionary<string, int>(),
                    ByWorkflowType = new Dictionary<string, int>()
                };

                // Total count
                var countQuery = "SELECT COUNT(*) FROM review_sessions WHERE project_id = @projectId";
                await using var countCmd = new SqlCommand(countQuery, conn);
                countCmd.Parameters.AddWithValue("projectId", projectId);
                stats.TotalSessions = Convert.ToInt32(await countCmd.ExecuteScalarAsync());

                // By status
                var statusQuery = @"
                    SELECT status, COUNT(*) as count 
                    FROM review_sessions 
                    WHERE project_id = @projectId 
                    GROUP BY status";
                await using var statusCmd = new SqlCommand(statusQuery, conn);
                statusCmd.Parameters.AddWithValue("projectId", projectId);
                await using var statusReader = await statusCmd.ExecuteReaderAsync();
                while (await statusReader.ReadAsync())
                {
                    stats.ByStatus[statusReader.GetString(0)] = Convert.ToInt32(statusReader.GetInt64(1));
                }

                return Ok(stats);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching review stats for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch stats" });
            }
        }

        // Helper methods
        private ReviewSessionDto MapReviewSessionFromReader(SqlDataReader reader)
        {
            return new ReviewSessionDto
            {
                Id = reader.GetGuid(reader.GetOrdinal("id")),
                ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                Title = reader.GetString(reader.GetOrdinal("title")),
                Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                WorkflowType = reader.GetString(reader.GetOrdinal("workflow_type")),
                ApprovalType = reader.GetString(reader.GetOrdinal("approval_type")),
                Status = reader.GetString(reader.GetOrdinal("status")),
                DueDate = reader.IsDBNull(reader.GetOrdinal("due_date")) ? null : reader.GetDateTime(reader.GetOrdinal("due_date")),
                TotalStages = reader.GetInt32(reader.GetOrdinal("total_stages")),
                CurrentStage = reader.GetInt32(reader.GetOrdinal("current_stage")),
                CreatedBy = reader.GetGuid(reader.GetOrdinal("created_by")),
                CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                CreatedByUser = new UserDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("creator_id")),
                    Email = reader.GetString(reader.GetOrdinal("creator_email")),
                    FullName = reader.GetString(reader.GetOrdinal("creator_name")),
                    AvatarUrl = reader.IsDBNull(reader.GetOrdinal("creator_avatar")) ? null : reader.GetString(reader.GetOrdinal("creator_avatar"))
                }
            };
        }

        private async Task<List<ReviewItemDto>> GetReviewItems(SqlConnection conn, Guid sessionId)
        {
            var items = new List<ReviewItemDto>();

            var query = @"
                SELECT 
                    ri.*,
                    f.file_name, f.file_type, f.thumbnail_url
                FROM review_items ri
                LEFT JOIN project_files f ON f.id = ri.file_id
                WHERE ri.session_id = @sessionId
                ORDER BY ri.sequence_order";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("sessionId", sessionId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                items.Add(new ReviewItemDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    SessionId = reader.GetGuid(reader.GetOrdinal("session_id")),
                    FileId = reader.IsDBNull(reader.GetOrdinal("file_id")) ? null : reader.GetGuid(reader.GetOrdinal("file_id")),
                    VersionId = reader.IsDBNull(reader.GetOrdinal("version_id")) ? null : reader.GetGuid(reader.GetOrdinal("version_id")),
                    SequenceOrder = reader.GetInt32(reader.GetOrdinal("sequence_order"))
                });
            }

            return items;
        }

        private async Task<List<ReviewApproverDto>> GetReviewApprovers(SqlConnection conn, Guid sessionId)
        {
            var approvers = new List<ReviewApproverDto>();

            var query = @"
                SELECT 
                    ra.*,
                    u.id as user_id, u.email, u.full_name, u.avatar_url, u.global_role
                FROM review_approvers ra
                INNER JOIN users u ON u.id = ra.user_id
                WHERE ra.session_id = @sessionId
                ORDER BY ra.stage_number, ra.role";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("sessionId", sessionId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                approvers.Add(new ReviewApproverDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    SessionId = reader.GetGuid(reader.GetOrdinal("session_id")),
                    UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                    Role = reader.GetString(reader.GetOrdinal("role")),
                    StageNumber = reader.GetInt32(reader.GetOrdinal("stage_number")),
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    DecisionDate = reader.IsDBNull(reader.GetOrdinal("decision_date")) ? null : reader.GetDateTime(reader.GetOrdinal("decision_date")),
                    Notes = reader.IsDBNull(reader.GetOrdinal("notes")) ? null : reader.GetString(reader.GetOrdinal("notes")),
                    NotifiedAt = reader.IsDBNull(reader.GetOrdinal("notified_at")) ? null : reader.GetDateTime(reader.GetOrdinal("notified_at")),
                    User = new UserDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("user_id")),
                        Email = reader.GetString(reader.GetOrdinal("email")),
                        FullName = reader.GetString(reader.GetOrdinal("full_name")),
                        AvatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url")),
                        GlobalRole = reader.GetString(reader.GetOrdinal("global_role"))
                    }
                });
            }

            return approvers;
        }

        private async Task CreateReviewItem(SqlConnection conn, Guid sessionId, Guid fileId, int order)
        {
            var insertQuery = @"
                INSERT INTO review_items (id, session_id, file_id, sequence_order)
                VALUES (@id, @sessionId, @fileId, @order)";

            await using var cmd = new SqlCommand(insertQuery, conn);
            cmd.Parameters.AddWithValue("id", Guid.NewGuid());
            cmd.Parameters.AddWithValue("sessionId", sessionId);
            cmd.Parameters.AddWithValue("fileId", fileId);
            cmd.Parameters.AddWithValue("order", order);

            await cmd.ExecuteNonQueryAsync();
        }

        private async Task CreateReviewApprover(SqlConnection conn, Guid sessionId, ReviewerDto reviewer)
        {
            var insertQuery = @"
                INSERT INTO review_approvers (
                    id, session_id, user_id, role, stage_number, status, notified_at
                ) VALUES (
                    @id, @sessionId, @userId, @role, @stageNumber, 'pending', GETUTCDATE()
                )";

            await using var cmd = new SqlCommand(insertQuery, conn);
            cmd.Parameters.AddWithValue("id", Guid.NewGuid());
            cmd.Parameters.AddWithValue("sessionId", sessionId);
            cmd.Parameters.AddWithValue("userId", reviewer.UserId);
            cmd.Parameters.AddWithValue("role", reviewer.Role);
            cmd.Parameters.AddWithValue("stageNumber", reviewer.StageNumber);

            await cmd.ExecuteNonQueryAsync();
        }

        private async Task UpdateSessionStatus(SqlConnection conn, Guid sessionId)
        {
            // Get session details
            var sessionQuery = "SELECT approval_type, current_stage, total_stages FROM review_sessions WHERE id = @id";
            await using var sessionCmd = new SqlCommand(sessionQuery, conn);
            sessionCmd.Parameters.AddWithValue("id", sessionId);

            string approvalType = null;
            int currentStage = 1;
            int totalStages = 1;

            await using var sessionReader = await sessionCmd.ExecuteReaderAsync();
            if (await sessionReader.ReadAsync())
            {
                approvalType = sessionReader.GetString(0);
                currentStage = sessionReader.GetInt32(1);
                totalStages = sessionReader.GetInt32(2);
            }
            await sessionReader.CloseAsync();

            // Check approvers for current stage
            var approversQuery = @"
                SELECT status FROM review_approvers 
                WHERE session_id = @sessionId AND stage_number = @stageNumber";

            await using var approversCmd = new SqlCommand(approversQuery, conn);
            approversCmd.Parameters.AddWithValue("sessionId", sessionId);
            approversCmd.Parameters.AddWithValue("stageNumber", currentStage);

            var statuses = new List<string>();
            await using var approversReader = await approversCmd.ExecuteReaderAsync();
            while (await approversReader.ReadAsync())
            {
                statuses.Add(approversReader.GetString(0));
            }
            await approversReader.CloseAsync();

            // Determine if stage is complete
            bool stageComplete = false;
            bool rejected = statuses.Any(s => s == "rejected");

            if (rejected)
            {
                // Update session to rejected
                await UpdateReviewSessionStatus(conn, sessionId, "rejected");
                return;
            }

            if (approvalType == "all")
            {
                stageComplete = statuses.All(s => s == "approved");
            }
            else if (approvalType == "any")
            {
                stageComplete = statuses.Any(s => s == "approved");
            }

            if (stageComplete)
            {
                if (currentStage >= totalStages)
                {
                    // All stages complete - session approved
                    await UpdateReviewSessionStatus(conn, sessionId, "approved");
                }
                else
                {
                    // Move to next stage
                    var updateQuery = "UPDATE review_sessions SET current_stage = @stage WHERE id = @id";
                    await using var updateCmd = new SqlCommand(updateQuery, conn);
                    updateCmd.Parameters.AddWithValue("stage", currentStage + 1);
                    updateCmd.Parameters.AddWithValue("id", sessionId);
                    await updateCmd.ExecuteNonQueryAsync();
                }
            }
        }

        private async Task UpdateReviewSessionStatus(SqlConnection conn, Guid sessionId, string status)
        {
            var updateQuery = "UPDATE review_sessions SET status = @status, updated_at = GETUTCDATE() WHERE id = @id";
            await using var cmd = new SqlCommand(updateQuery, conn);
            cmd.Parameters.AddWithValue("status", status);
            cmd.Parameters.AddWithValue("id", sessionId);
            await cmd.ExecuteNonQueryAsync();
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }

        // BL-006 fix: validate review session status transitions
        private bool IsValidReviewTransition(string currentStatus, string newStatus)
        {
            var validTransitions = GetAllowedReviewTransitions(currentStatus);
            return validTransitions.Contains(newStatus);
        }

        private List<string> GetAllowedReviewTransitions(string currentStatus)
        {
            // Review session pipeline:
            //   pending → in_progress
            //   in_progress → approved, changes_requested, rejected
            //   changes_requested → in_progress (resubmission)
            //   approved → completed
            //   rejected → in_progress (re-open), completed
            //   completed → (terminal)
            var transitions = new Dictionary<string, List<string>>
            {
                { "pending", new List<string> { "in_progress" } },
                { "in_progress", new List<string> { "approved", "changes_requested", "rejected" } },
                { "changes_requested", new List<string> { "in_progress" } },
                { "approved", new List<string> { "completed" } },
                { "rejected", new List<string> { "in_progress", "completed" } },
            };

            return transitions.ContainsKey(currentStatus) ? transitions[currentStatus] : new List<string>();
        }
    }
}