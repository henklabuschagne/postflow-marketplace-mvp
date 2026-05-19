using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/approvals")]
    public class ApprovalsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<ApprovalsController> _logger;

        public ApprovalsController(IConfiguration configuration, ILogger<ApprovalsController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // ─── Global (cross-project) endpoints ──────────────────────────

        // GET: api/v1/approvals (cross-project, returns all approvals the user can see)
        [HttpGet("~/api/v1/approvals")]
        public async Task<ActionResult<List<ApprovalRequestDto>>> GetAllApprovalRequests(
            [FromQuery] string? status = null,
            [FromQuery] string? priority = null)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT DISTINCT ar.*,
                        u.id as requester_id, u.email as requester_email, 
                        u.full_name as requester_name, u.avatar_url as requester_avatar
                    FROM approval_requests ar
                    INNER JOIN projects p ON p.id = ar.project_id
                    INNER JOIN project_members pm ON pm.project_id = p.id
                    LEFT JOIN users u ON u.id = ar.requested_by
                    WHERE pm.user_id = @userId AND pm.invitation_accepted = 1
                    AND (@tenantId IS NULL OR p.company_id = @tenantId)";

                if (!string.IsNullOrEmpty(status))
                {
                    query += " AND ar.status = @status";
                }
                if (!string.IsNullOrEmpty(priority))
                {
                    query += " AND ar.priority = @priority";
                }

                query += " ORDER BY ar.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.AddTenantParameter(HttpContext);
                if (!string.IsNullOrEmpty(status))
                    cmd.Parameters.AddWithValue("status", status);
                if (!string.IsNullOrEmpty(priority))
                    cmd.Parameters.AddWithValue("priority", priority);

                var approvals = new List<ApprovalRequestDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    approvals.Add(MapApprovalRequestFromReader(reader));
                }

                return Ok(approvals);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching global approvals");
                return StatusCode(500, new { error = "Failed to fetch approvals" });
            }
        }

        // GET: api/v1/approvals/pending/count (cross-project pending count)
        [HttpGet("~/api/v1/approvals/pending/count")]
        public async Task<ActionResult> GetGlobalPendingCount()
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT COUNT(DISTINCT ar.id)
                    FROM approval_requests ar
                    INNER JOIN project_members pm ON pm.project_id = ar.project_id
                    INNER JOIN projects p ON p.id = ar.project_id
                    WHERE pm.user_id = @userId 
                      AND pm.invitation_accepted = 1
                      AND ar.status = 'pending'
                      AND (@tenantId IS NULL OR p.company_id = @tenantId)";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.AddTenantParameter(HttpContext);

                var count = Convert.ToInt32(await cmd.ExecuteScalarAsync());
                return Ok(new { count });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching global pending count");
                return StatusCode(500, new { error = "Failed to fetch pending count" });
            }
        }

        // ─── Project-scoped endpoints ───────────────────────────────────

        // GET: api/projects/{projectId}/approvals
        // Supports ?status=pending&priority=high&source_type=ai
        [HttpGet]
        public async Task<ActionResult<List<ApprovalRequestDto>>> GetApprovalRequests(
            Guid projectId,
            [FromQuery] string? status = null,
            [FromQuery] string? priority = null,
            [FromQuery] string? source_type = null)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                var query = @"
                    SELECT 
                        ar.*,
                        u.id as requester_id, u.email as requester_email, 
                        u.full_name as requester_name, u.avatar_url as requester_avatar
                    FROM approval_requests ar
                    LEFT JOIN users u ON u.id = ar.requested_by
                    WHERE ar.project_id = @projectId";

                if (!string.IsNullOrEmpty(status))
                {
                    query += " AND ar.status = @status";
                }
                if (!string.IsNullOrEmpty(priority))
                {
                    query += " AND ar.priority = @priority";
                }
                if (!string.IsNullOrEmpty(source_type))
                {
                    query += " AND ar.source_type = @sourceType";
                }

                query += " ORDER BY ar.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                if (!string.IsNullOrEmpty(status))
                {
                    cmd.Parameters.AddWithValue("status", status);
                }
                if (!string.IsNullOrEmpty(priority))
                {
                    cmd.Parameters.AddWithValue("priority", priority);
                }
                if (!string.IsNullOrEmpty(source_type))
                {
                    cmd.Parameters.AddWithValue("sourceType", source_type);
                }

                var requests = new List<ApprovalRequestDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    requests.Add(MapApprovalRequestFromReader(reader));
                }

                return Ok(requests);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching approval requests for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch approval requests" });
            }
        }

        // GET: api/projects/{projectId}/approvals/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<ApprovalRequestDto>> GetApprovalRequest(Guid projectId, Guid id)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                var query = @"
                    SELECT 
                        ar.*,
                        u.id as requester_id, u.email as requester_email, 
                        u.full_name as requester_name, u.avatar_url as requester_avatar
                    FROM approval_requests ar
                    LEFT JOIN users u ON u.id = ar.requested_by
                    WHERE ar.id = @id AND ar.project_id = @projectId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Approval request not found" });
                }

                var request = MapApprovalRequestFromReader(reader);
                await reader.CloseAsync();

                // Load stages with approvers
                request.Stages = await GetApprovalStages(conn, id);

                return Ok(request);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching approval request {id}");
                return StatusCode(500, new { error = "Failed to fetch approval request" });
            }
        }

        // GET: api/projects/{projectId}/deliverables/{deliverableId}/approvals
        [HttpGet("~/api/v1/projects/{projectId}/deliverables/{deliverableId}/approvals")]
        public async Task<ActionResult<List<ApprovalRequestDto>>> GetApprovalsByDeliverable(
            Guid projectId, Guid deliverableId,
            [FromQuery] string? status = null,
            [FromQuery] string? priority = null)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                // Approvals scoped to a deliverable via the shot→deliverable or direct deliverable_id FK
                var query = @"
                    SELECT 
                        ar.*,
                        u.id as requester_id, u.email as requester_email, 
                        u.full_name as requester_name, u.avatar_url as requester_avatar
                    FROM approval_requests ar
                    LEFT JOIN users u ON u.id = ar.requested_by
                    WHERE ar.project_id = @projectId
                      AND (ar.deliverable_id = @deliverableId
                           OR ar.shot_id IN (SELECT id FROM shots WHERE deliverable_id = @deliverableId))";

                if (!string.IsNullOrEmpty(status))
                {
                    query += " AND ar.status = @status";
                }
                if (!string.IsNullOrEmpty(priority))
                {
                    query += " AND ar.priority = @priority";
                }

                query += " ORDER BY ar.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("deliverableId", deliverableId);
                if (!string.IsNullOrEmpty(status))
                {
                    cmd.Parameters.AddWithValue("status", status);
                }
                if (!string.IsNullOrEmpty(priority))
                {
                    cmd.Parameters.AddWithValue("priority", priority);
                }

                var requests = new List<ApprovalRequestDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    requests.Add(MapApprovalRequestFromReader(reader));
                }

                return Ok(requests);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching approvals for deliverable {deliverableId}");
                return StatusCode(500, new { error = "Failed to fetch deliverable approvals" });
            }
        }

        // POST: api/projects/{projectId}/approvals
        [HttpPost]
        public async Task<ActionResult<ApprovalRequestDto>> CreateApprovalRequest(
            Guid projectId, [FromBody] CreateApprovalRequestDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                var requestId = Guid.NewGuid();
                var totalStages = dto.Stages?.Count ?? 1;

                // Serialize source metadata to JSON for storage
                string? sourceMetadataJson = dto.SourceMetadata != null
                    ? JsonConvert.SerializeObject(dto.SourceMetadata)
                    : null;

                var insertQuery = @"
                    INSERT INTO approval_requests (
                        id, project_id, title, description, request_type, shot_id, file_id,
                        version_id, qc_session_id, requires_qc_pass, qc_status, status, priority,
                        total_stages, current_stage, requested_by,
                        source_type, source_metadata, version_checksum, checksum_valid,
                        created_at
                    ) VALUES (
                        @id, @projectId, @title, @description, @requestType, @shotId, @fileId,
                        @versionId, @qcSessionId, @requiresQCPass, 'not_started', 'pending', @priority,
                        @totalStages, 1, @requestedBy,
                        @sourceType, @sourceMetadata, @versionChecksum, @checksumValid,
                        GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", requestId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("title", dto.Title);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("requestType", dto.RequestType);
                cmd.Parameters.AddWithValue("shotId", (object)dto.ShotId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("fileId", (object)dto.FileId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("versionId", (object)dto.VersionId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("qcSessionId", (object)dto.QCSessionId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("requiresQCPass", dto.RequiresQCPass);
                cmd.Parameters.AddWithValue("priority", dto.Priority);
                cmd.Parameters.AddWithValue("totalStages", totalStages);
                cmd.Parameters.AddWithValue("requestedBy", userId);
                cmd.Parameters.AddWithValue("sourceType", (object)dto.SourceType ?? DBNull.Value);
                cmd.Parameters.AddWithValue("sourceMetadata", (object)sourceMetadataJson ?? DBNull.Value);
                cmd.Parameters.AddWithValue("versionChecksum", (object)dto.VersionChecksum ?? DBNull.Value);
                cmd.Parameters.AddWithValue("checksumValid", dto.VersionChecksum != null ? true : (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                // Create approval stages and approvers
                if (dto.Stages != null && dto.Stages.Count > 0)
                {
                    foreach (var stage in dto.Stages)
                    {
                        await CreateApprovalStage(conn, requestId, stage);
                    }
                }

                return await GetApprovalRequest(projectId, requestId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating approval request");
                return StatusCode(500, new { error = "Failed to create approval request" });
            }
        }

        // POST: api/projects/{projectId}/approvals/{id}/stages/{stageId}/decision
        [HttpPost("{id}/stages/{stageId}/decision")]
        public async Task<ActionResult> SubmitDecision(
            Guid projectId, Guid id, Guid stageId, [FromBody] SubmitApprovalDecisionDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                // Find approver record
                var findApproverQuery = @"
                    SELECT id FROM approval_stage_approvers 
                    WHERE approval_stage_id = @stageId AND user_id = @userId AND delegated_to IS NULL";

                await using var findCmd = new SqlCommand(findApproverQuery, conn);
                findCmd.Parameters.AddWithValue("stageId", stageId);
                findCmd.Parameters.AddWithValue("userId", userId);

                var approverId = await findCmd.ExecuteScalarAsync();
                if (approverId == null)
                {
                    return NotFound(new { error = "Approver not found for this stage" });
                }

                // CONC-004 fix: Wrap approver decision + stage status + request status
                // updates in a transaction to prevent partial state on failure.
                await using var decisionTransaction = conn.BeginTransaction();
                try
                {
                    // Update approver decision
                    // SPA-005 fix: Only update if status is still 'pending' to prevent duplicate submissions
                    var updateQuery = @"
                        UPDATE approval_stage_approvers SET
                            status = 'completed',
                            decision = @decision,
                            notes = @notes,
                            decision_date = GETUTCDATE()
                        WHERE id = @approverId AND status = 'pending'";

                    await using var cmd = new SqlCommand(updateQuery, conn, decisionTransaction);
                    cmd.Parameters.AddWithValue("approverId", approverId);
                    cmd.Parameters.AddWithValue("decision", dto.Decision);
                    cmd.Parameters.AddWithValue("notes", dto.Notes ?? (object)DBNull.Value);

                    var rowsAffected = await cmd.ExecuteNonQueryAsync();
                    if (rowsAffected == 0)
                    {
                        await decisionTransaction.RollbackAsync();
                        return Conflict(new { error = "Decision already submitted for this approval stage" });
                    }

                    // Check if stage is complete and update status
                    await UpdateStageStatus(conn, stageId, decisionTransaction);
                    await UpdateApprovalRequestStatus(conn, id, decisionTransaction);

                    await decisionTransaction.CommitAsync();
                }
                catch
                {
                    await decisionTransaction.RollbackAsync();
                    throw;
                }

                return Ok(new { message = "Decision submitted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error submitting decision for approval {id}");
                return StatusCode(500, new { error = "Failed to submit decision" });
            }
        }

        // DELETE: api/projects/{projectId}/approvals/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> CancelApproval(
            Guid projectId, Guid id, [FromBody] CancelApprovalDto? dto = null)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                // Only the requester or an admin can cancel
                var checkQuery = @"
                    SELECT requested_by, status FROM approval_requests 
                    WHERE id = @id AND project_id = @projectId";

                await using var checkCmd = new SqlCommand(checkQuery, conn);
                checkCmd.Parameters.AddWithValue("id", id);
                checkCmd.Parameters.AddWithValue("projectId", projectId);

                await using var checkReader = await checkCmd.ExecuteReaderAsync();
                if (!await checkReader.ReadAsync())
                {
                    return NotFound(new { error = "Approval request not found" });
                }

                var requestedBy = checkReader.GetGuid(0);
                var currentStatus = checkReader.GetString(1);
                await checkReader.CloseAsync();

                // Cannot cancel already-approved or already-rejected approvals
                if (currentStatus == "approved" || currentStatus == "rejected")
                {
                    return BadRequest(new { error = $"Cannot cancel an approval that is already {currentStatus}" });
                }

                // Check if user is the requester or has admin role
                var isRequester = requestedBy == userId;
                var isAdmin = await CheckUserIsAdmin(conn, userId);
                if (!isRequester && !isAdmin)
                {
                    return Forbid();
                }

                // BL-003 fix: cancelled != rejected — don't set rejected_at
                // ADV-010 fix: Scope UPDATE to project_id for defense-in-depth
                var updateQuery = @"
                    UPDATE approval_requests SET 
                        status = 'cancelled'
                    WHERE id = @id AND project_id = @projectId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Approval request cancelled", reason = dto?.Reason });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error cancelling approval {id}");
                return StatusCode(500, new { error = "Failed to cancel approval request" });
            }
        }

        // POST: api/projects/{projectId}/approvals/{id}/delegate
        [HttpPost("{id}/delegate")]
        public async Task<ActionResult> DelegateApproval(
            Guid projectId, Guid id, [FromBody] DelegateApprovalDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                // Find approver record — either by explicit FromApproverId or by current user
                string findQuery;
                SqlCommand findCmd;

                if (dto.FromApproverId.HasValue)
                {
                    findQuery = @"
                        SELECT asa.id, asa.can_delegate 
                        FROM approval_stage_approvers asa
                        INNER JOIN approval_stages ast ON ast.id = asa.approval_stage_id
                        WHERE ast.approval_request_id = @requestId 
                        AND asa.id = @fromApproverId 
                        AND asa.status = 'pending'";

                    findCmd = new SqlCommand(findQuery, conn);
                    findCmd.Parameters.AddWithValue("requestId", id);
                    findCmd.Parameters.AddWithValue("fromApproverId", dto.FromApproverId.Value);
                }
                else
                {
                    findQuery = @"
                        SELECT asa.id, asa.can_delegate 
                        FROM approval_stage_approvers asa
                        INNER JOIN approval_stages ast ON ast.id = asa.approval_stage_id
                        WHERE ast.approval_request_id = @requestId 
                        AND asa.user_id = @userId 
                        AND asa.status = 'pending'";

                    findCmd = new SqlCommand(findQuery, conn);
                    findCmd.Parameters.AddWithValue("requestId", id);
                    findCmd.Parameters.AddWithValue("userId", userId);
                }

                Guid? approverId = null;
                bool canDelegate = false;

                await using (findCmd)
                {
                    await using var reader = await findCmd.ExecuteReaderAsync();
                    if (await reader.ReadAsync())
                    {
                        approverId = reader.GetGuid(0);
                        canDelegate = reader.GetBoolean(1);
                    }
                    await reader.CloseAsync();
                }

                if (!approverId.HasValue)
                {
                    return NotFound(new { error = "Approver record not found" });
                }

                if (!canDelegate)
                {
                    return BadRequest(new { error = "You do not have permission to delegate this approval" });
                }

                // Verify target user exists and has project access
                if (!await CheckProjectAccess(conn, projectId, dto.DelegateToUserId))
                {
                    return BadRequest(new { error = "Delegate target user does not have access to this project" });
                }

                // Update delegation
                var updateQuery = @"
                    UPDATE approval_stage_approvers SET
                        delegated_to = @delegatedTo,
                        status = 'delegated',
                        notes = @notes
                    WHERE id = @approverId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("approverId", approverId.Value);
                cmd.Parameters.AddWithValue("delegatedTo", dto.DelegateToUserId);
                cmd.Parameters.AddWithValue("notes", dto.Notes ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                // Create a new approver entry for the delegate
                var delegateStageQuery = @"
                    SELECT approval_stage_id FROM approval_stage_approvers WHERE id = @approverId";
                await using var stageCmd = new SqlCommand(delegateStageQuery, conn);
                stageCmd.Parameters.AddWithValue("approverId", approverId.Value);
                var stageId = (Guid)await stageCmd.ExecuteScalarAsync();

                var insertDelegateQuery = @"
                    INSERT INTO approval_stage_approvers (
                        id, approval_stage_id, user_id, role, status, can_delegate
                    ) VALUES (
                        @id, @stageId, @userId, 'approver', 'pending', 0
                    )";

                await using var insertCmd = new SqlCommand(insertDelegateQuery, conn);
                insertCmd.Parameters.AddWithValue("id", Guid.NewGuid());
                insertCmd.Parameters.AddWithValue("stageId", stageId);
                insertCmd.Parameters.AddWithValue("userId", dto.DelegateToUserId);

                await insertCmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Approval delegated successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error delegating approval {id}");
                return StatusCode(500, new { error = "Failed to delegate approval" });
            }
        }

        // POST: api/projects/{projectId}/approvals/{id}/validate-binding
        [HttpPost("{id}/validate-binding")]
        public async Task<ActionResult> ValidateApprovalBinding(Guid projectId, Guid id)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                // Get the approval's version_checksum and version_id
                var query = @"
                    SELECT ar.version_id, ar.version_checksum, ar.checksum_valid,
                           v.checksum as current_version_checksum
                    FROM approval_requests ar
                    LEFT JOIN versions v ON v.id = ar.version_id
                    WHERE ar.id = @id AND ar.project_id = @projectId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Approval request not found" });
                }

                var versionId = reader.IsDBNull(0) ? (Guid?)null : reader.GetGuid(0);
                var storedChecksum = reader.IsDBNull(1) ? null : reader.GetString(1);
                var currentValid = reader.IsDBNull(2) ? (bool?)null : reader.GetBoolean(2);
                var currentChecksum = reader.IsDBNull(3) ? null : reader.GetString(3);
                await reader.CloseAsync();

                // No binding to validate
                if (versionId == null || storedChecksum == null)
                {
                    return Ok(new { valid = true, reason = "No version binding" });
                }

                var isValid = storedChecksum == currentChecksum;

                // Update if validity changed
                if (currentValid != isValid)
                {
                    var updateQuery = "UPDATE approval_requests SET checksum_valid = @valid WHERE id = @id";
                    await using var updateCmd = new SqlCommand(updateQuery, conn);
                    updateCmd.Parameters.AddWithValue("valid", isValid);
                    updateCmd.Parameters.AddWithValue("id", id);
                    await updateCmd.ExecuteNonQueryAsync();
                }

                return Ok(new
                {
                    valid = isValid,
                    storedChecksum,
                    currentChecksum,
                    versionId
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error validating approval binding for {id}");
                return StatusCode(500, new { error = "Failed to validate binding" });
            }
        }

        // GET: api/projects/{projectId}/approvals/stats
        [HttpGet("stats")]
        public async Task<ActionResult<ApprovalStatsDto>> GetStats(Guid projectId)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                var stats = new ApprovalStatsDto
                {
                    ByStatus = new Dictionary<string, int>(),
                    ByPriority = new Dictionary<string, int>(),
                    BySource = new Dictionary<string, int>()
                };

                // Total count
                var countQuery = "SELECT COUNT(*) FROM approval_requests WHERE project_id = @projectId";
                await using var countCmd = new SqlCommand(countQuery, conn);
                countCmd.Parameters.AddWithValue("projectId", projectId);
                stats.TotalRequests = Convert.ToInt32(await countCmd.ExecuteScalarAsync());

                // By status
                var statusQuery = @"
                    SELECT status, COUNT(*) as count 
                    FROM approval_requests 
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

                // By priority
                var priorityQuery = @"
                    SELECT priority, COUNT(*) as count 
                    FROM approval_requests 
                    WHERE project_id = @projectId 
                    GROUP BY priority";
                await using var priorityCmd = new SqlCommand(priorityQuery, conn);
                priorityCmd.Parameters.AddWithValue("projectId", projectId);
                await using var priorityReader = await priorityCmd.ExecuteReaderAsync();
                while (await priorityReader.ReadAsync())
                {
                    stats.ByPriority[priorityReader.GetString(0)] = Convert.ToInt32(priorityReader.GetInt64(1));
                }
                await priorityReader.CloseAsync();

                // By source type
                var sourceQuery = @"
                    SELECT ISNULL(source_type, 'manual') as src, COUNT(*) as count 
                    FROM approval_requests 
                    WHERE project_id = @projectId 
                    GROUP BY source_type";
                await using var sourceCmd = new SqlCommand(sourceQuery, conn);
                sourceCmd.Parameters.AddWithValue("projectId", projectId);
                await using var sourceReader = await sourceCmd.ExecuteReaderAsync();
                while (await sourceReader.ReadAsync())
                {
                    stats.BySource[sourceReader.GetString(0)] = Convert.ToInt32(sourceReader.GetInt64(1));
                }
                await sourceReader.CloseAsync();

                // Pending approvals count
                var pendingQuery = "SELECT COUNT(*) FROM approval_requests WHERE project_id = @projectId AND status = 'pending'";
                await using var pendingCmd = new SqlCommand(pendingQuery, conn);
                pendingCmd.Parameters.AddWithValue("projectId", projectId);
                stats.PendingApprovals = Convert.ToInt32(await pendingCmd.ExecuteScalarAsync());

                return Ok(stats);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching approval stats for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch stats" });
            }
        }

        // ─── Workflow Lock Endpoints ────────────────────────────────────

        // GET: api/v1/projects/{projectId}/deliverables/{deliverableId}/workflow-locks
        [HttpGet("~/api/v1/projects/{projectId}/deliverables/{deliverableId}/workflow-locks")]
        public async Task<ActionResult<List<WorkflowLockDto>>> GetWorkflowLocks(
            Guid projectId, Guid deliverableId)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                var query = @"
                    SELECT wl.*, u.full_name as locked_by_name, u.email as locked_by_email, u.avatar_url as locked_by_avatar
                    FROM workflow_locks wl
                    LEFT JOIN users u ON u.id = wl.locked_by
                    WHERE wl.deliverable_id = @deliverableId AND wl.is_active = 1
                    ORDER BY wl.locked_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("deliverableId", deliverableId);

                var locks = new List<WorkflowLockDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    locks.Add(new WorkflowLockDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        DeliverableId = reader.GetGuid(reader.GetOrdinal("deliverable_id")),
                        WorkflowType = reader.GetString(reader.GetOrdinal("workflow_type")),
                        LockedBy = reader.GetGuid(reader.GetOrdinal("locked_by")),
                        LockedAt = reader.GetDateTime(reader.GetOrdinal("locked_at")),
                        Reason = reader.GetString(reader.GetOrdinal("reason")),
                        IsActive = reader.GetBoolean(reader.GetOrdinal("is_active")),
                        LockedByUser = new UserDto
                        {
                            Id = reader.GetGuid(reader.GetOrdinal("locked_by")),
                            FullName = reader.IsDBNull(reader.GetOrdinal("locked_by_name")) ? null : reader.GetString(reader.GetOrdinal("locked_by_name")),
                            Email = reader.IsDBNull(reader.GetOrdinal("locked_by_email")) ? null : reader.GetString(reader.GetOrdinal("locked_by_email")),
                            AvatarUrl = reader.IsDBNull(reader.GetOrdinal("locked_by_avatar")) ? null : reader.GetString(reader.GetOrdinal("locked_by_avatar"))
                        }
                    });
                }

                return Ok(locks);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching workflow locks for deliverable {deliverableId}");
                return StatusCode(500, new { error = "Failed to fetch workflow locks" });
            }
        }

        // POST: api/v1/projects/{projectId}/deliverables/{deliverableId}/workflow-locks
        [HttpPost("~/api/v1/projects/{projectId}/deliverables/{deliverableId}/workflow-locks")]
        public async Task<ActionResult<WorkflowLockDto>> CreateWorkflowLock(
            Guid projectId, Guid deliverableId, [FromBody] CreateWorkflowLockDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                // Check for existing active lock
                var existsQuery = @"
                    SELECT COUNT(*) FROM workflow_locks 
                    WHERE deliverable_id = @deliverableId 
                      AND workflow_type = @workflowType 
                      AND is_active = 1";

                await using var existsCmd = new SqlCommand(existsQuery, conn);
                existsCmd.Parameters.AddWithValue("deliverableId", deliverableId);
                existsCmd.Parameters.AddWithValue("workflowType", dto.WorkflowType);

                var existingCount = Convert.ToInt32(await existsCmd.ExecuteScalarAsync());
                if (existingCount > 0)
                {
                    return Conflict(new { error = $"Workflow '{dto.WorkflowType}' is already locked" });
                }

                var lockId = Guid.NewGuid();
                var insertQuery = @"
                    INSERT INTO workflow_locks (id, deliverable_id, workflow_type, locked_by, locked_at, reason, is_active)
                    VALUES (@id, @deliverableId, @workflowType, @lockedBy, GETUTCDATE(), @reason, 1)";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", lockId);
                cmd.Parameters.AddWithValue("deliverableId", deliverableId);
                cmd.Parameters.AddWithValue("workflowType", dto.WorkflowType);
                cmd.Parameters.AddWithValue("lockedBy", userId);
                cmd.Parameters.AddWithValue("reason", dto.Reason);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new WorkflowLockDto
                {
                    Id = lockId,
                    DeliverableId = deliverableId,
                    WorkflowType = dto.WorkflowType,
                    LockedBy = userId,
                    LockedAt = DateTime.UtcNow,
                    Reason = dto.Reason,
                    IsActive = true
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error creating workflow lock for deliverable {deliverableId}");
                return StatusCode(500, new { error = "Failed to create workflow lock" });
            }
        }

        // DELETE: api/v1/projects/{projectId}/deliverables/{deliverableId}/workflow-locks/{workflowType}
        [HttpDelete("~/api/v1/projects/{projectId}/deliverables/{deliverableId}/workflow-locks/{workflowType}")]
        public async Task<ActionResult> DeleteWorkflowLock(
            Guid projectId, Guid deliverableId, string workflowType)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                var updateQuery = @"
                    UPDATE workflow_locks SET is_active = 0 
                    WHERE deliverable_id = @deliverableId 
                      AND workflow_type = @workflowType 
                      AND is_active = 1";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("deliverableId", deliverableId);
                cmd.Parameters.AddWithValue("workflowType", workflowType);

                var affected = await cmd.ExecuteNonQueryAsync();
                if (affected == 0)
                {
                    return NotFound(new { error = "No active lock found for this workflow" });
                }

                return Ok(new { message = "Workflow lock removed" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error removing workflow lock for deliverable {deliverableId}");
                return StatusCode(500, new { error = "Failed to remove workflow lock" });
            }
        }

        // ─── EXG-002 fix: Additional endpoints for FE parity ────────────

        // POST: api/v1/approvals/submit-for-review (flat override — alias for CreateApprovalRequest)
        // EXG-002 fix: The FE submitForReview() calls this flat path.
        [HttpPost("~/api/v1/approvals/submit-for-review")]
        public async Task<ActionResult<ApprovalRequestDto>> SubmitForReview(
            [FromBody] CreateApprovalRequestDto dto)
        {
            try
            {
                if (dto.ProjectId == null || dto.ProjectId == Guid.Empty)
                {
                    return BadRequest(new { error = "ProjectId is required in the request body" });
                }
                return await CreateApprovalRequest(dto.ProjectId.Value, dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in submit-for-review");
                return StatusCode(500, new { error = "Failed to submit for review" });
            }
        }

        // PUT: api/v1/approvals/{id}/notes
        // EXG-002 fix: FE updateApprovalNotes() calls this flat path.
        [HttpPut("~/api/v1/approvals/{id}/notes")]
        public async Task<ActionResult> UpdateApprovalNotes(Guid id, [FromBody] UpdateNotesDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var findQuery = "SELECT project_id FROM approval_requests WHERE id = @id";
                await using var findCmd = new SqlCommand(findQuery, conn);
                findCmd.Parameters.AddWithValue("id", id);
                var projectIdObj = await findCmd.ExecuteScalarAsync();
                if (projectIdObj == null)
                {
                    return NotFound(new { error = "Approval request not found" });
                }

                var projectId = (Guid)projectIdObj;
                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                var updateQuery = "UPDATE approval_requests SET description = @notes WHERE id = @id";
                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("notes", dto.Notes ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { updated = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error updating approval notes {id}");
                return StatusCode(500, new { error = "Failed to update approval notes" });
            }
        }

        // POST: api/v1/approvals/{id}/chain-decision
        // EXG-002/008 fix: FE submitChainDecision() maps to stage-based decision.
        [HttpPost("~/api/v1/approvals/{id}/chain-decision")]
        public async Task<ActionResult> SubmitChainDecision(
            Guid id, [FromBody] ChainDecisionDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var findQuery = @"
                    SELECT ar.project_id, ar.current_stage, ar.total_stages, ar.status
                    FROM approval_requests ar WHERE ar.id = @id";
                await using var findCmd = new SqlCommand(findQuery, conn);
                findCmd.Parameters.AddWithValue("id", id);
                await using var findReader = await findCmd.ExecuteReaderAsync();
                if (!await findReader.ReadAsync())
                {
                    return NotFound(new { error = "Approval request not found" });
                }

                var projectId = findReader.GetGuid(0);
                var currentStage = findReader.GetInt32(1);
                var totalStages = findReader.GetInt32(2);
                var currentStatus = findReader.GetString(3);
                await findReader.CloseAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                if (currentStatus != "pending" && currentStatus != "in_progress")
                {
                    return BadRequest(new { error = "Approval is not in a decidable state" });
                }

                // Find the current stage ID
                var stageQuery = @"
                    SELECT id FROM approval_stages 
                    WHERE approval_request_id = @requestId AND stage_number = @stageNumber";
                await using var stageCmd = new SqlCommand(stageQuery, conn);
                stageCmd.Parameters.AddWithValue("requestId", id);
                stageCmd.Parameters.AddWithValue("stageNumber", currentStage);
                var stageIdObj = await stageCmd.ExecuteScalarAsync();

                if (stageIdObj == null)
                {
                    return NotFound(new { error = "Current approval stage not found" });
                }

                var stageId = (Guid)stageIdObj;

                // Record the decision
                var decisionQuery = @"
                    UPDATE approval_stage_approvers 
                    SET decision = @decision, decision_date = GETUTCDATE(), status = @status, notes = @notes
                    WHERE approval_stage_id = @stageId AND user_id = @userId";
                await using var decisionCmd = new SqlCommand(decisionQuery, conn);
                decisionCmd.Parameters.AddWithValue("stageId", stageId);
                decisionCmd.Parameters.AddWithValue("userId", dto.UserId ?? userId);
                decisionCmd.Parameters.AddWithValue("decision", dto.Decision);
                decisionCmd.Parameters.AddWithValue("status", dto.Decision);
                decisionCmd.Parameters.AddWithValue("notes", dto.Comment ?? (object)DBNull.Value);
                await decisionCmd.ExecuteNonQueryAsync();

                bool levelAdvanced = false;
                bool fullyApproved = false;
                bool rejected = dto.Decision == "rejected";

                if (rejected)
                {
                    var rejectQuery = "UPDATE approval_requests SET status = 'rejected', rejected_at = GETUTCDATE() WHERE id = @id";
                    await using var rejectCmd = new SqlCommand(rejectQuery, conn);
                    rejectCmd.Parameters.AddWithValue("id", id);
                    await rejectCmd.ExecuteNonQueryAsync();
                }
                else
                {
                    // Check if all approvers for this stage have decided
                    var pendingQuery = @"
                        SELECT COUNT(*) FROM approval_stage_approvers 
                        WHERE approval_stage_id = @stageId AND status = 'pending'";
                    await using var pendingCmd = new SqlCommand(pendingQuery, conn);
                    pendingCmd.Parameters.AddWithValue("stageId", stageId);
                    var pendingCount = (int)(await pendingCmd.ExecuteScalarAsync() ?? 0);

                    if (pendingCount == 0)
                    {
                        var completeStageQuery = "UPDATE approval_stages SET status = 'completed', completed_at = GETUTCDATE() WHERE id = @stageId";
                        await using var completeCmd = new SqlCommand(completeStageQuery, conn);
                        completeCmd.Parameters.AddWithValue("stageId", stageId);
                        await completeCmd.ExecuteNonQueryAsync();

                        if (currentStage >= totalStages)
                        {
                            var approveQuery = "UPDATE approval_requests SET status = 'approved', approved_at = GETUTCDATE() WHERE id = @id";
                            await using var approveCmd = new SqlCommand(approveQuery, conn);
                            approveCmd.Parameters.AddWithValue("id", id);
                            await approveCmd.ExecuteNonQueryAsync();
                            fullyApproved = true;
                        }
                        else
                        {
                            var advanceQuery = "UPDATE approval_requests SET current_stage = current_stage + 1 WHERE id = @id";
                            await using var advanceCmd = new SqlCommand(advanceQuery, conn);
                            advanceCmd.Parameters.AddWithValue("id", id);
                            await advanceCmd.ExecuteNonQueryAsync();
                            levelAdvanced = true;
                        }
                    }
                }

                return Ok(new { success = true, levelAdvanced, fullyApproved, rejected });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error processing chain decision for approval {id}");
                return StatusCode(500, new { error = "Failed to process chain decision" });
            }
        }

        // GET: api/v1/approvals/{id}/chain-progress
        // EXG-002 fix: FE getChainProgress() calls this flat path.
        [HttpGet("~/api/v1/approvals/{id}/chain-progress")]
        public async Task<ActionResult> GetChainProgress(Guid id)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var findQuery = @"
                    SELECT project_id, current_stage, total_stages 
                    FROM approval_requests WHERE id = @id";
                await using var findCmd = new SqlCommand(findQuery, conn);
                findCmd.Parameters.AddWithValue("id", id);
                await using var findReader = await findCmd.ExecuteReaderAsync();
                if (!await findReader.ReadAsync())
                {
                    return NotFound(new { error = "Approval request not found" });
                }

                var projectId = findReader.GetGuid(0);
                var currentLevel = findReader.GetInt32(1);
                var totalLevels = findReader.GetInt32(2);
                await findReader.CloseAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                var stages = await GetApprovalStages(conn, id);
                var isChainApproval = totalLevels > 1;

                return Ok(new
                {
                    currentLevel,
                    totalLevels,
                    isChainApproval,
                    levels = stages.Select(s => new
                    {
                        level = s.StageNumber,
                        label = s.StageName,
                        status = s.Status,
                        reviewers = s.Approvers?.Select(a => new
                        {
                            name = a.User?.FullName ?? "Unknown",
                            userId = a.UserId,
                            status = a.Status,
                            decision = a.Decision,
                            decisionDate = a.DecisionDate
                        })
                    })
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching chain progress for approval {id}");
                return StatusCode(500, new { error = "Failed to fetch chain progress" });
            }
        }

        // POST: api/v1/approvals/chain (flat alias for multi-stage approval creation)
        // EXG-002 fix: FE createChainApproval() calls this flat path.
        [HttpPost("~/api/v1/approvals/chain")]
        public async Task<ActionResult<ApprovalRequestDto>> CreateChainApproval(
            [FromBody] CreateApprovalRequestDto dto)
        {
            try
            {
                if (dto.ProjectId == null || dto.ProjectId == Guid.Empty)
                {
                    return BadRequest(new { error = "ProjectId is required in the request body" });
                }
                return await CreateApprovalRequest(dto.ProjectId.Value, dto);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating chain approval");
                return StatusCode(500, new { error = "Failed to create chain approval" });
            }
        }

        // ─── Helper methods ─────────────────────────────────────────────

        private Guid GetCurrentUserId()
        {
            return Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);
        }

        private ApprovalRequestDto MapApprovalRequestFromReader(SqlDataReader reader)
        {
            var dto = new ApprovalRequestDto
            {
                Id = reader.GetGuid(reader.GetOrdinal("id")),
                ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                Title = reader.GetString(reader.GetOrdinal("title")),
                Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                RequestType = reader.GetString(reader.GetOrdinal("request_type")),
                ShotId = reader.IsDBNull(reader.GetOrdinal("shot_id")) ? null : reader.GetGuid(reader.GetOrdinal("shot_id")),
                FileId = reader.IsDBNull(reader.GetOrdinal("file_id")) ? null : reader.GetGuid(reader.GetOrdinal("file_id")),
                VersionId = reader.IsDBNull(reader.GetOrdinal("version_id")) ? null : reader.GetGuid(reader.GetOrdinal("version_id")),
                QCSessionId = reader.IsDBNull(reader.GetOrdinal("qc_session_id")) ? null : reader.GetGuid(reader.GetOrdinal("qc_session_id")),
                RequiresQCPass = reader.GetBoolean(reader.GetOrdinal("requires_qc_pass")),
                QCStatus = reader.GetString(reader.GetOrdinal("qc_status")),
                Status = reader.GetString(reader.GetOrdinal("status")),
                Priority = reader.GetString(reader.GetOrdinal("priority")),
                TotalStages = reader.GetInt32(reader.GetOrdinal("total_stages")),
                CurrentStage = reader.GetInt32(reader.GetOrdinal("current_stage")),
                RequestedBy = reader.GetGuid(reader.GetOrdinal("requested_by")),
                RejectedAt = reader.IsDBNull(reader.GetOrdinal("rejected_at")) ? null : reader.GetDateTime(reader.GetOrdinal("rejected_at")),
                ApprovedAt = reader.IsDBNull(reader.GetOrdinal("approved_at")) ? null : reader.GetDateTime(reader.GetOrdinal("approved_at")),
                CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),

                // Source tracking columns
                SourceType = HasColumn(reader, "source_type") && !reader.IsDBNull(reader.GetOrdinal("source_type"))
                    ? reader.GetString(reader.GetOrdinal("source_type")) : null,
                SourceMetadata = HasColumn(reader, "source_metadata") && !reader.IsDBNull(reader.GetOrdinal("source_metadata"))
                    ? JsonConvert.DeserializeObject<Dictionary<string, string>>(reader.GetString(reader.GetOrdinal("source_metadata"))) : null,

                // Version binding columns
                VersionChecksum = HasColumn(reader, "version_checksum") && !reader.IsDBNull(reader.GetOrdinal("version_checksum"))
                    ? reader.GetString(reader.GetOrdinal("version_checksum")) : null,
                ChecksumValid = HasColumn(reader, "checksum_valid") && !reader.IsDBNull(reader.GetOrdinal("checksum_valid"))
                    ? reader.GetBoolean(reader.GetOrdinal("checksum_valid")) : null,

                // Deliverable ID (if present in the query)
                DeliverableId = HasColumn(reader, "deliverable_id") && !reader.IsDBNull(reader.GetOrdinal("deliverable_id"))
                    ? reader.GetGuid(reader.GetOrdinal("deliverable_id")) : null,

                RequestedByUser = new UserDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("requester_id")),
                    Email = reader.GetString(reader.GetOrdinal("requester_email")),
                    FullName = reader.GetString(reader.GetOrdinal("requester_name")),
                    AvatarUrl = reader.IsDBNull(reader.GetOrdinal("requester_avatar")) ? null : reader.GetString(reader.GetOrdinal("requester_avatar"))
                }
            };

            return dto;
        }

        /// <summary>
        /// Safely checks if a column exists in the reader (for backward compat with old schemas).
        /// </summary>
        private static bool HasColumn(SqlDataReader reader, string columnName)
        {
            try
            {
                return reader.GetOrdinal(columnName) >= 0;
            }
            catch (IndexOutOfRangeException)
            {
                return false;
            }
        }

        private async Task<List<ApprovalStageDetailDto>> GetApprovalStages(SqlConnection conn, Guid requestId)
        {
            var stages = new List<ApprovalStageDetailDto>();

            var query = @"
                SELECT * FROM approval_stages 
                WHERE approval_request_id = @requestId 
                ORDER BY stage_number";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("requestId", requestId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var stage = new ApprovalStageDetailDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    StageName = reader.GetString(reader.GetOrdinal("stage_name")),
                    StageNumber = reader.GetInt32(reader.GetOrdinal("stage_number")),
                    ApprovalType = reader.GetString(reader.GetOrdinal("approval_type")),
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    CompletedAt = reader.IsDBNull(reader.GetOrdinal("completed_at")) ? null : reader.GetDateTime(reader.GetOrdinal("completed_at"))
                };
                stages.Add(stage);
            }
            await reader.CloseAsync();

            // Load approvers for each stage
            foreach (var stage in stages)
            {
                stage.Approvers = await GetStageApprovers(conn, stage.Id);
            }

            return stages;
        }

        private async Task<List<ApprovalApproverDetailDto>> GetStageApprovers(SqlConnection conn, Guid stageId)
        {
            var approvers = new List<ApprovalApproverDetailDto>();

            var query = @"
                SELECT 
                    asa.*,
                    u.id as user_id, u.email, u.full_name, u.avatar_url, u.global_role,
                    d.id as delegate_id, d.email as delegate_email, d.full_name as delegate_name
                FROM approval_stage_approvers asa
                INNER JOIN users u ON u.id = asa.user_id
                LEFT JOIN users d ON d.id = asa.delegated_to
                WHERE asa.approval_stage_id = @stageId";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("stageId", stageId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var approver = new ApprovalApproverDetailDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                    Role = reader.GetString(reader.GetOrdinal("role")),
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    Decision = reader.IsDBNull(reader.GetOrdinal("decision")) ? null : reader.GetString(reader.GetOrdinal("decision")),
                    DecisionDate = reader.IsDBNull(reader.GetOrdinal("decision_date")) ? null : reader.GetDateTime(reader.GetOrdinal("decision_date")),
                    Notes = reader.IsDBNull(reader.GetOrdinal("notes")) ? null : reader.GetString(reader.GetOrdinal("notes")),
                    CanDelegate = reader.GetBoolean(reader.GetOrdinal("can_delegate")),
                    DelegatedTo = reader.IsDBNull(reader.GetOrdinal("delegated_to")) ? null : reader.GetGuid(reader.GetOrdinal("delegated_to")),
                    User = new UserDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("user_id")),
                        Email = reader.GetString(reader.GetOrdinal("email")),
                        FullName = reader.GetString(reader.GetOrdinal("full_name")),
                        AvatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url")),
                        GlobalRole = reader.GetString(reader.GetOrdinal("global_role"))
                    },
                    DelegatedToUser = reader.IsDBNull(reader.GetOrdinal("delegate_id")) ? null : new UserDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("delegate_id")),
                        Email = reader.GetString(reader.GetOrdinal("delegate_email")),
                        FullName = reader.GetString(reader.GetOrdinal("delegate_name"))
                    }
                };
                approvers.Add(approver);
            }

            return approvers;
        }

        private async Task CreateApprovalStage(SqlConnection conn, Guid requestId, ApprovalStageDto stage)
        {
            var stageId = Guid.NewGuid();

            var insertQuery = @"
                INSERT INTO approval_stages (
                    id, approval_request_id, stage_name, stage_number, approval_type, status
                ) VALUES (
                    @id, @requestId, @stageName, @stageNumber, @approvalType, 'pending'
                )";

            await using var cmd = new SqlCommand(insertQuery, conn);
            cmd.Parameters.AddWithValue("id", stageId);
            cmd.Parameters.AddWithValue("requestId", requestId);
            cmd.Parameters.AddWithValue("stageName", stage.StageName);
            cmd.Parameters.AddWithValue("stageNumber", stage.StageNumber);
            cmd.Parameters.AddWithValue("approvalType", stage.ApprovalType);

            await cmd.ExecuteNonQueryAsync();

            // Create approvers for this stage
            if (stage.Approvers != null && stage.Approvers.Count > 0)
            {
                foreach (var approver in stage.Approvers)
                {
                    await CreateStageApprover(conn, stageId, approver);
                }
            }
        }

        private async Task CreateStageApprover(SqlConnection conn, Guid stageId, ApproverDto approver)
        {
            var insertQuery = @"
                INSERT INTO approval_stage_approvers (
                    id, approval_stage_id, user_id, role, status, can_delegate
                ) VALUES (
                    @id, @stageId, @userId, @role, 'pending', @canDelegate
                )";

            await using var cmd = new SqlCommand(insertQuery, conn);
            cmd.Parameters.AddWithValue("id", Guid.NewGuid());
            cmd.Parameters.AddWithValue("stageId", stageId);
            cmd.Parameters.AddWithValue("userId", approver.UserId);
            cmd.Parameters.AddWithValue("role", approver.Role);
            cmd.Parameters.AddWithValue("canDelegate", approver.CanDelegate);

            await cmd.ExecuteNonQueryAsync();
        }

        // CONC-004 fix: Transaction-aware overload
        private async Task UpdateStageStatus(SqlConnection conn, Guid stageId, SqlTransaction transaction)
        {
            // Get stage details
            var stageQuery = "SELECT approval_type FROM approval_stages WHERE id = @id";
            await using var stageCmd = new SqlCommand(stageQuery, conn, transaction);
            stageCmd.Parameters.AddWithValue("id", stageId);
            var approvalType = await stageCmd.ExecuteScalarAsync() as string;

            // Get approver decisions
            var approversQuery = "SELECT decision FROM approval_stage_approvers WHERE approval_stage_id = @stageId AND status = 'completed'";
            await using var approversCmd = new SqlCommand(approversQuery, conn, transaction);
            approversCmd.Parameters.AddWithValue("stageId", stageId);

            var decisions = new List<string>();
            await using var reader = await approversCmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                if (!reader.IsDBNull(0))
                {
                    decisions.Add(reader.GetString(0));
                }
            }
            await reader.CloseAsync();

            bool stageComplete = false;
            bool rejected = decisions.Any(d => d == "rejected");
            bool changesRequested = decisions.Any(d => d == "changes_requested");

            if (rejected) { stageComplete = true; }
            else if (changesRequested) { stageComplete = true; }
            else if (approvalType == "all")
            {
                var totalQuery = "SELECT COUNT(*) FROM approval_stage_approvers WHERE approval_stage_id = @stageId AND status != 'delegated'";
                await using var totalCmd = new SqlCommand(totalQuery, conn, transaction);
                totalCmd.Parameters.AddWithValue("stageId", stageId);
                var total = Convert.ToInt32(await totalCmd.ExecuteScalarAsync());
                stageComplete = decisions.Count(d => d == "approved") == total;
            }
            else if (approvalType == "any")
            {
                stageComplete = decisions.Any(d => d == "approved");
            }
            else if (approvalType == "majority")
            {
                var totalQuery2 = "SELECT COUNT(*) FROM approval_stage_approvers WHERE approval_stage_id = @stageId2 AND status != 'delegated'";
                await using var totalCmd2 = new SqlCommand(totalQuery2, conn, transaction);
                totalCmd2.Parameters.AddWithValue("stageId2", stageId);
                var total2 = Convert.ToInt32(await totalCmd2.ExecuteScalarAsync());
                var approvedCount = decisions.Count(d => d == "approved");
                stageComplete = total2 > 0 && approvedCount > total2 / 2;
            }

            if (stageComplete)
            {
                var newStatus = rejected ? "rejected" : changesRequested ? "changes_requested" : "approved";
                var updateQuery = @"
                    UPDATE approval_stages SET 
                        status = @status, 
                        completed_at = GETUTCDATE() 
                    WHERE id = @id";
                await using var updateCmd = new SqlCommand(updateQuery, conn, transaction);
                updateCmd.Parameters.AddWithValue("status", newStatus);
                updateCmd.Parameters.AddWithValue("id", stageId);
                await updateCmd.ExecuteNonQueryAsync();
            }
        }

        // Original non-transactional overload (used by other code paths)
        private async Task UpdateStageStatus(SqlConnection conn, Guid stageId)
        {
            // Get stage details
            var stageQuery = "SELECT approval_type FROM approval_stages WHERE id = @id";
            await using var stageCmd = new SqlCommand(stageQuery, conn);
            stageCmd.Parameters.AddWithValue("id", stageId);
            var approvalType = await stageCmd.ExecuteScalarAsync() as string;

            // Get approver decisions
            var approversQuery = "SELECT decision FROM approval_stage_approvers WHERE approval_stage_id = @stageId AND status = 'completed'";
            await using var approversCmd = new SqlCommand(approversQuery, conn);
            approversCmd.Parameters.AddWithValue("stageId", stageId);

            var decisions = new List<string>();
            await using var reader = await approversCmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                if (!reader.IsDBNull(0))
                {
                    decisions.Add(reader.GetString(0));
                }
            }
            await reader.CloseAsync();

            bool stageComplete = false;
            bool rejected = decisions.Any(d => d == "rejected");
            // SM-001 fix: detect changes_requested decisions
            bool changesRequested = decisions.Any(d => d == "changes_requested");

            if (rejected)
            {
                stageComplete = true;
            }
            // SM-001 fix: if any approver requests changes, the stage is complete with changes_requested
            else if (changesRequested)
            {
                stageComplete = true;
            }
            else if (approvalType == "all")
            {
                var totalQuery = "SELECT COUNT(*) FROM approval_stage_approvers WHERE approval_stage_id = @stageId AND status != 'delegated'";
                await using var totalCmd = new SqlCommand(totalQuery, conn);
                totalCmd.Parameters.AddWithValue("stageId", stageId);
                var total = Convert.ToInt32(await totalCmd.ExecuteScalarAsync());
                
                stageComplete = decisions.Count(d => d == "approved") == total;
            }
            else if (approvalType == "any")
            {
                // BL-001 fix: "any" — stage completes when ANY approver approves
                stageComplete = decisions.Any(d => d == "approved");
            }
            else if (approvalType == "majority")
            {
                // BL-001 fix: "majority" — stage completes when >50% of approvers approve
                var totalQuery2 = "SELECT COUNT(*) FROM approval_stage_approvers WHERE approval_stage_id = @stageId2 AND status != 'delegated'";
                await using var totalCmd2 = new SqlCommand(totalQuery2, conn);
                totalCmd2.Parameters.AddWithValue("stageId2", stageId);
                var total2 = Convert.ToInt32(await totalCmd2.ExecuteScalarAsync());

                var approvedCount = decisions.Count(d => d == "approved");
                stageComplete = total2 > 0 && approvedCount > total2 / 2;
            }

            if (stageComplete)
            {
                // SM-001 fix: distinguish rejected, changes_requested, and approved stage outcomes
                var newStatus = rejected ? "rejected" : changesRequested ? "changes_requested" : "approved";
                var updateQuery = @"
                    UPDATE approval_stages SET 
                        status = @status, 
                        completed_at = GETUTCDATE() 
                    WHERE id = @id";

                await using var updateCmd = new SqlCommand(updateQuery, conn);
                updateCmd.Parameters.AddWithValue("status", newStatus);
                updateCmd.Parameters.AddWithValue("id", stageId);
                await updateCmd.ExecuteNonQueryAsync();
            }
        }

        // CONC-004 fix: Transaction-aware overload
        private async Task UpdateApprovalRequestStatus(SqlConnection conn, Guid requestId, SqlTransaction transaction)
        {
            var query = @"
                SELECT COUNT(*) as total, 
                       COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved,
                       COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected,
                       COUNT(CASE WHEN status = 'changes_requested' THEN 1 END) as changes_requested,
                       MAX(stage_number) as max_stage
                FROM approval_stages 
                WHERE approval_request_id = @requestId";

            await using var cmd = new SqlCommand(query, conn, transaction);
            cmd.Parameters.AddWithValue("requestId", requestId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return;

            var total = Convert.ToInt32(reader.GetInt64(0));
            var approved = Convert.ToInt32(reader.GetInt64(1));
            var rejected = Convert.ToInt32(reader.GetInt64(2));
            var changesRequested = Convert.ToInt32(reader.GetInt64(3));
            var maxStage = reader.GetInt32(4);
            await reader.CloseAsync();

            string newStatus = "pending";
            DateTime? approvedAt = null;
            DateTime? rejectedAt = null;

            if (rejected > 0) { newStatus = "rejected"; rejectedAt = DateTime.UtcNow; }
            else if (changesRequested > 0) { newStatus = "changes_requested"; }
            else if (approved == total) { newStatus = "approved"; approvedAt = DateTime.UtcNow; }
            else if (approved > 0 && approved < total) { newStatus = "in_progress"; }
            else
            {
                var anyDecisionQuery = @"
                    SELECT COUNT(*) FROM approval_stage_approvers asa
                    INNER JOIN approval_stages ast ON ast.id = asa.approval_stage_id
                    WHERE ast.approval_request_id = @reqId AND asa.status = 'completed'";
                await using var decisionCmd = new SqlCommand(anyDecisionQuery, conn, transaction);
                decisionCmd.Parameters.AddWithValue("reqId", requestId);
                var anyDecisions = Convert.ToInt32(await decisionCmd.ExecuteScalarAsync());
                if (anyDecisions > 0) { newStatus = "in_progress"; }
            }

            var nextStage = approved + 1;

            var updateQuery = @"
                UPDATE approval_requests SET 
                    status = @status,
                    approved_at = @approvedAt,
                    rejected_at = @rejectedAt,
                    current_stage = @currentStage
                WHERE id = @requestId";

            await using var updateCmd = new SqlCommand(updateQuery, conn, transaction);
            updateCmd.Parameters.AddWithValue("status", newStatus);
            updateCmd.Parameters.AddWithValue("approvedAt", (object)approvedAt ?? DBNull.Value);
            updateCmd.Parameters.AddWithValue("rejectedAt", (object)rejectedAt ?? DBNull.Value);
            updateCmd.Parameters.AddWithValue("currentStage", nextStage);
            updateCmd.Parameters.AddWithValue("requestId", requestId);
            await updateCmd.ExecuteNonQueryAsync();

            // Notify next stage approvers if advancing
            if ((newStatus == "in_progress") && approved > 0 && approved < total)
            {
                await NotifyNextStageApprovers(conn, requestId, nextStage);
            }
        }

        // Original non-transactional overload
        private async Task UpdateApprovalRequestStatus(SqlConnection conn, Guid requestId)
        {
            // SM-001/SM-006 fix: also count changes_requested stages and detect in_progress
            var query = @"
                SELECT COUNT(*) as total, 
                       COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved,
                       COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected,
                       COUNT(CASE WHEN status = 'changes_requested' THEN 1 END) as changes_requested,
                       MAX(stage_number) as max_stage
                FROM approval_stages 
                WHERE approval_request_id = @requestId";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("requestId", requestId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return;

            var total = Convert.ToInt32(reader.GetInt64(0));
            var approved = Convert.ToInt32(reader.GetInt64(1));
            var rejected = Convert.ToInt32(reader.GetInt64(2));
            var changesRequested = Convert.ToInt32(reader.GetInt64(3));
            var maxStage = reader.GetInt32(4);
            await reader.CloseAsync();

            string newStatus = "pending";
            DateTime? approvedAt = null;
            DateTime? rejectedAt = null;

            if (rejected > 0)
            {
                newStatus = "rejected";
                rejectedAt = DateTime.UtcNow;
            }
            // SM-001 fix: surface changes_requested as a first-class request status
            else if (changesRequested > 0)
            {
                newStatus = "changes_requested";
            }
            else if (approved == total)
            {
                newStatus = "approved";
                approvedAt = DateTime.UtcNow;
            }
            // SM-006 fix: set in_progress when at least one stage is complete but not all resolved
            else if (approved > 0 && approved < total)
            {
                newStatus = "in_progress";
            }
            else
            {
                // SM-006 fix: also check if any individual approver has submitted a decision
                // (stage not yet complete, but activity has started — transition from pending)
                var anyDecisionQuery = @"
                    SELECT COUNT(*) FROM approval_stage_approvers asa
                    INNER JOIN approval_stages ast ON ast.id = asa.approval_stage_id
                    WHERE ast.approval_request_id = @reqId AND asa.status = 'completed'";
                await using var decisionCmd = new SqlCommand(anyDecisionQuery, conn);
                decisionCmd.Parameters.AddWithValue("reqId", requestId);
                var anyDecisions = Convert.ToInt32(await decisionCmd.ExecuteScalarAsync());
                if (anyDecisions > 0)
                {
                    newStatus = "in_progress";
                }
            }

            var nextStage = approved + 1;

            var updateQuery = @"
                UPDATE approval_requests SET 
                    status = @status,
                    approved_at = @approvedAt,
                    rejected_at = @rejectedAt,
                    current_stage = @currentStage
                WHERE id = @requestId";

            await using var updateCmd = new SqlCommand(updateQuery, conn);
            updateCmd.Parameters.AddWithValue("status", newStatus);
            updateCmd.Parameters.AddWithValue("approvedAt", (object)approvedAt ?? DBNull.Value);
            updateCmd.Parameters.AddWithValue("rejectedAt", (object)rejectedAt ?? DBNull.Value);
            updateCmd.Parameters.AddWithValue("currentStage", nextStage);
            updateCmd.Parameters.AddWithValue("requestId", requestId);
            await updateCmd.ExecuteNonQueryAsync();

            // BL-002 fix: if a stage was approved and there are more stages, notify next stage approvers
            if ((newStatus == "in_progress") && approved > 0 && approved < total)
            {
                await NotifyNextStageApprovers(conn, requestId, nextStage);
            }
        }

        /// <summary>
        /// BL-002 fix: notify approvers of the next stage that it's their turn to act.
        /// Creates in-app notifications for each approver in the target stage.
        /// </summary>
        private async Task NotifyNextStageApprovers(SqlConnection conn, Guid requestId, int stageNumber)
        {
            try
            {
                // Get the approval request title and project for context
                var requestQuery = "SELECT title, project_id FROM approval_requests WHERE id = @reqId";
                await using var reqCmd = new SqlCommand(requestQuery, conn);
                reqCmd.Parameters.AddWithValue("reqId", requestId);
                string? title = null;
                Guid? projectId = null;
                await using (var reqReader = await reqCmd.ExecuteReaderAsync())
                {
                    if (await reqReader.ReadAsync())
                    {
                        title = reqReader.GetString(0);
                        projectId = reqReader.GetGuid(1);
                    }
                }

                // Find approvers for the next stage
                var approversQuery = @"
                    SELECT asa.user_id
                    FROM approval_stage_approvers asa
                    INNER JOIN approval_stages ast ON ast.id = asa.approval_stage_id
                    WHERE ast.approval_request_id = @reqId
                      AND ast.stage_number = @stageNumber
                      AND asa.status = 'pending'";

                await using var appCmd = new SqlCommand(approversQuery, conn);
                appCmd.Parameters.AddWithValue("reqId", requestId);
                appCmd.Parameters.AddWithValue("stageNumber", stageNumber);

                var approverIds = new List<Guid>();
                await using (var appReader = await appCmd.ExecuteReaderAsync())
                {
                    while (await appReader.ReadAsync())
                    {
                        approverIds.Add(appReader.GetGuid(0));
                    }
                }

                // Create notifications for each next-stage approver
                foreach (var approverId in approverIds)
                {
                    var notifId = Guid.NewGuid();
                    var notifQuery = @"
                        INSERT INTO notifications (id, user_id, type, title, message, 
                            project_id, entity_type, entity_id, action_url, is_read, created_at)
                        VALUES (@nid, @uid, 'approval_stage_ready', @ntitle, @nmsg,
                            @pid, 'approval', @eid, @url, 0, GETUTCDATE())";

                    await using var notifCmd = new SqlCommand(notifQuery, conn);
                    notifCmd.Parameters.AddWithValue("nid", notifId);
                    notifCmd.Parameters.AddWithValue("uid", approverId);
                    notifCmd.Parameters.AddWithValue("ntitle", $"Approval ready: {title ?? "Untitled"}");
                    notifCmd.Parameters.AddWithValue("nmsg", $"Stage {stageNumber} of approval \"{title}\" is ready for your review.");
                    notifCmd.Parameters.AddWithValue("pid", (object?)projectId ?? DBNull.Value);
                    notifCmd.Parameters.AddWithValue("eid", requestId);
                    notifCmd.Parameters.AddWithValue("url", $"/approvals/{requestId}");
                    await notifCmd.ExecuteNonQueryAsync();
                }
            }
            catch (Exception)
            {
                // Notification failure should not block the approval flow
            }
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }

        private async Task<bool> CheckUserIsAdmin(SqlConnection conn, Guid userId)
        {
            var query = "SELECT global_role FROM users WHERE id = @userId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("userId", userId);

            var role = await cmd.ExecuteScalarAsync() as string;
            return role == "admin" || role == "superadmin";
        }
    }
}
