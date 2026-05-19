using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using PostFlow.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/deliverables/{deliverableId}")]
    public class WorkflowStatusesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<WorkflowStatusesController> _logger;
        private readonly IUserContext _userContext;

        // Workflow status definitions — mirrors frontend workflowStatusStore.ts
        private static readonly Dictionary<string, WorkflowStatusInfo> StatusDefinitions = new()
        {
            ["not_started"] = new("Not Started", "#6B7280", "#9CA3AF"),
            ["waiting_for_assets"] = new("Waiting for Assets", "#F59E0B", "#FBBF24"),
            ["in_progress"] = new("In Progress", "#3B82F6", "#60A5FA"),
            ["internal_review"] = new("Internal Review", "#8B5CF6", "#A78BFA"),
            ["revisions_needed"] = new("Revisions Needed", "#EF4444", "#F87171"),
            ["client_review"] = new("Client Review", "#EC4899", "#F472B6"),
            ["approved"] = new("Approved", "#10B981", "#34D399"),
            ["final"] = new("Final", "#059669", "#6EE7B7"),
            ["delivered"] = new("Delivered", "#047857", "#A7F3D0"),
            ["on_hold"] = new("On Hold", "#F97316", "#FB923C"),
            ["cancelled"] = new("Cancelled", "#DC2626", "#FCA5A5"),
        };

        // Valid transitions map
        private static readonly Dictionary<string, string[]> ValidTransitions = new()
        {
            ["not_started"] = new[] { "waiting_for_assets", "in_progress", "on_hold", "cancelled" },
            ["waiting_for_assets"] = new[] { "in_progress", "on_hold", "cancelled" },
            ["in_progress"] = new[] { "internal_review", "revisions_needed", "on_hold", "cancelled" },
            ["internal_review"] = new[] { "revisions_needed", "client_review", "approved", "on_hold" },
            ["revisions_needed"] = new[] { "in_progress", "on_hold", "cancelled" },
            ["client_review"] = new[] { "revisions_needed", "approved", "on_hold" },
            ["approved"] = new[] { "final", "revisions_needed" },
            ["final"] = new[] { "delivered", "revisions_needed" },
            ["delivered"] = new[] { "revisions_needed" },
            ["on_hold"] = new[] { "not_started", "in_progress", "cancelled" },
            ["cancelled"] = new[] { "not_started" },
        };

        public WorkflowStatusesController(IConfiguration configuration, ILogger<WorkflowStatusesController> logger, IUserContext userContext)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
            _userContext = userContext;
        }

        // GET: api/v1/deliverables/{deliverableId}/workflow-statuses
        [HttpGet("workflow-statuses")]
        public async Task<ActionResult<List<WorkflowStatusDto>>> GetWorkflowStatuses(string deliverableId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Tenant-scoped through deliverables → projects
                var query = @"SELECT ws.* FROM workflow_statuses ws
                    INNER JOIN deliverables d ON d.id = ws.deliverable_id
                    INNER JOIN projects p ON p.id = d.project_id
                    WHERE ws.deliverable_id = @deliverableId AND (@tenantId IS NULL OR p.company_id = @tenantId)";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("deliverableId", deliverableId);
                cmd.AddTenantParameter(HttpContext);

                var statuses = new List<WorkflowStatusDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    var status = reader.GetString(reader.GetOrdinal("status"));
                    var info = StatusDefinitions.GetValueOrDefault(status, new WorkflowStatusInfo("Unknown", "#6B7280", "#9CA3AF"));

                    statuses.Add(new WorkflowStatusDto
                    {
                        DeliverableId = reader.GetString(reader.GetOrdinal("deliverable_id")),
                        WorkflowKey = reader.GetString(reader.GetOrdinal("workflow_key")),
                        Status = status,
                        StatusLabel = info.Label,
                        StatusColor = info.Color,
                        StatusDotColor = info.DotColor,
                        UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                    });
                }

                // If no statuses exist yet, return defaults based on deliverable's workflows
                if (statuses.Count == 0)
                {
                    statuses = await InitializeDefaultStatuses(conn, deliverableId);
                }

                return Ok(statuses);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching workflow statuses for deliverable {DeliverableId}", deliverableId);
                return StatusCode(500, new { error = "Failed to fetch workflow statuses" });
            }
        }

        // PUT: api/v1/deliverables/{deliverableId}/workflows/{workflowKey}/status
        [HttpPut("workflows/{workflowKey}/status")]
        public async Task<ActionResult<WorkflowStatusDto>> TransitionStatus(
            string deliverableId, string workflowKey, [FromBody] TransitionWorkflowStatusDto dto)
        {
            try
            {
                var newStatus = dto.NewStatus;

                // Validate target status exists
                if (!StatusDefinitions.ContainsKey(newStatus))
                    return BadRequest(new { error = $"Invalid status: {newStatus}" });

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get current status
                var currentQuery = "SELECT status FROM workflow_statuses WHERE deliverable_id = @deliverableId AND workflow_key = @workflowKey";
                await using var currentCmd = new SqlCommand(currentQuery, conn);
                currentCmd.Parameters.AddWithValue("deliverableId", deliverableId);
                currentCmd.Parameters.AddWithValue("workflowKey", workflowKey);
                var currentStatus = (string?)(await currentCmd.ExecuteScalarAsync()) ?? "not_started";

                // Validate transition
                if (ValidTransitions.TryGetValue(currentStatus, out var allowed))
                {
                    if (Array.IndexOf(allowed, newStatus) < 0)
                        return BadRequest(new { error = $"Invalid transition from '{currentStatus}' to '{newStatus}'", allowedTransitions = allowed });
                }

                // SPA-006 fix: Optimistic concurrency — MERGE checks current status in WHEN MATCHED
                // to prevent concurrent transitions from bypassing the state machine
                var upsertQuery = @"
                    MERGE INTO workflow_statuses AS target
                    USING (SELECT @deliverableId AS deliverable_id, @workflowKey AS workflow_key) AS source
                    ON target.deliverable_id = source.deliverable_id AND target.workflow_key = source.workflow_key
                    WHEN MATCHED AND target.status = @currentStatus THEN UPDATE SET status = @newStatus, updated_by = @updatedBy, updated_at = GETUTCDATE()
                    WHEN NOT MATCHED THEN INSERT (id, deliverable_id, workflow_key, status, updated_by, updated_at)
                        VALUES (NEWID(), @deliverableId, @workflowKey, @newStatus, @updatedBy, GETUTCDATE());";

                await using var cmd = new SqlCommand(upsertQuery, conn);
                cmd.Parameters.AddWithValue("deliverableId", deliverableId);
                cmd.Parameters.AddWithValue("workflowKey", workflowKey);
                cmd.Parameters.AddWithValue("currentStatus", currentStatus);
                cmd.Parameters.AddWithValue("newStatus", newStatus);
                cmd.Parameters.AddWithValue("updatedBy", _userContext.GetUserId()?.ToString() ?? "system");
                var mergeRows = await cmd.ExecuteNonQueryAsync();

                // SPA-006: If MERGE affected 0 rows (for existing record), status was concurrently changed
                if (mergeRows == 0)
                {
                    return Conflict(new { error = $"Concurrent status change detected. The workflow status was modified by another request. Please refresh and try again." });
                }

                var info = StatusDefinitions[newStatus];
                return Ok(new WorkflowStatusDto
                {
                    DeliverableId = deliverableId,
                    WorkflowKey = workflowKey,
                    Status = newStatus,
                    StatusLabel = info.Label,
                    StatusColor = info.Color,
                    StatusDotColor = info.DotColor,
                    UpdatedAt = DateTime.UtcNow,
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error transitioning workflow status");
                return StatusCode(500, new { error = "Failed to transition status" });
            }
        }

        // GET: api/v1/deliverables/{deliverableId}/workflows/{workflowKey}/transitions
        [HttpGet("workflows/{workflowKey}/transitions")]
        public async Task<ActionResult<List<ValidTransitionDto>>> GetValidTransitions(string deliverableId, string workflowKey)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = "SELECT status FROM workflow_statuses WHERE deliverable_id = @deliverableId AND workflow_key = @workflowKey";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("deliverableId", deliverableId);
                cmd.Parameters.AddWithValue("workflowKey", workflowKey);
                var currentStatus = (string?)(await cmd.ExecuteScalarAsync()) ?? "not_started";

                var transitions = new List<ValidTransitionDto>();
                if (ValidTransitions.TryGetValue(currentStatus, out var allowed))
                {
                    foreach (var status in allowed)
                    {
                        if (StatusDefinitions.TryGetValue(status, out var info))
                        {
                            transitions.Add(new ValidTransitionDto { Status = status, Label = info.Label, Color = info.Color });
                        }
                    }
                }

                return Ok(transitions);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching valid transitions");
                return StatusCode(500, new { error = "Failed to fetch transitions" });
            }
        }

        private async Task<List<WorkflowStatusDto>> InitializeDefaultStatuses(SqlConnection conn, string deliverableId)
        {
            // Look up the deliverable's workflows
            var delivQuery = "SELECT workflows FROM deliverables WHERE id = @id";
            await using var delivCmd = new SqlCommand(delivQuery, conn);
            delivCmd.Parameters.AddWithValue("id", Guid.TryParse(deliverableId, out var dId) ? dId : (object)DBNull.Value);

            var workflowsJson = (string?)(await delivCmd.ExecuteScalarAsync());
            var workflows = !string.IsNullOrEmpty(workflowsJson)
                ? Newtonsoft.Json.JsonConvert.DeserializeObject<List<string>>(workflowsJson) ?? new List<string> { "editing" }
                : new List<string> { "editing" };

            var statuses = new List<WorkflowStatusDto>();
            var defaultInfo = StatusDefinitions["not_started"];

            foreach (var wf in workflows)
            {
                // Insert default status
                var insertQuery = @"INSERT INTO workflow_statuses (id, deliverable_id, workflow_key, status, updated_at)
                    VALUES (NEWID(), @deliverableId, @wf, 'not_started', GETUTCDATE())";
                await using var insertCmd = new SqlCommand(insertQuery, conn);
                insertCmd.Parameters.AddWithValue("deliverableId", deliverableId);
                insertCmd.Parameters.AddWithValue("wf", wf);
                try { await insertCmd.ExecuteNonQueryAsync(); } catch { /* ignore duplicate */ }

                statuses.Add(new WorkflowStatusDto
                {
                    DeliverableId = deliverableId,
                    WorkflowKey = wf,
                    Status = "not_started",
                    StatusLabel = defaultInfo.Label,
                    StatusColor = defaultInfo.Color,
                    StatusDotColor = defaultInfo.DotColor,
                    UpdatedAt = DateTime.UtcNow,
                });
            }

            return statuses;
        }

        private record WorkflowStatusInfo(string Label, string Color, string DotColor);
    }
}