using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using PostFlow.API.Services;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/schedule")]
    public class ScheduleController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<ScheduleController> _logger;
        private readonly IUserContext _userContext;

        public ScheduleController(IConfiguration configuration, ILogger<ScheduleController> logger, IUserContext userContext)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
            _userContext = userContext;
        }

        // ─── TASKS ──────────────────────────────────────────────────────

        // GET: api/v1/schedule/tasks?projectId=...&status=...&priority=...
        [HttpGet("tasks")]
        public async Task<ActionResult<List<ScheduleTaskDto>>> GetTasks([FromQuery] GetTasksQuery query)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var whereClauses = new List<string>();
                var cmd = new SqlCommand { Connection = conn };

                if (!string.IsNullOrEmpty(query.ProjectId))
                {
                    whereClauses.Add("t.project_id = @projectId");
                    cmd.Parameters.AddWithValue("projectId", query.ProjectId);
                }
                if (!string.IsNullOrEmpty(query.DeliverableId))
                {
                    whereClauses.Add("t.deliverable_id = @deliverableId");
                    cmd.Parameters.AddWithValue("deliverableId", query.DeliverableId);
                }
                if (query.Status.HasValue)
                {
                    whereClauses.Add("t.status = @status");
                    cmd.Parameters.AddWithValue("status", query.Status.Value.ToString());
                }
                if (query.Priority.HasValue)
                {
                    whereClauses.Add("t.priority = @priority");
                    cmd.Parameters.AddWithValue("priority", query.Priority.Value.ToString());
                }
                if (!string.IsNullOrEmpty(query.WorkflowType))
                {
                    whereClauses.Add("t.workflow_type = @workflowType");
                    cmd.Parameters.AddWithValue("workflowType", query.WorkflowType);
                }
                if (!string.IsNullOrEmpty(query.AssignedTo))
                {
                    whereClauses.Add("t.assigned_to LIKE '%' + @assignedTo + '%'");
                    cmd.Parameters.AddWithValue("assignedTo", query.AssignedTo);
                }
                if (query.StartDateFrom.HasValue)
                {
                    whereClauses.Add("t.start_date >= @startFrom");
                    cmd.Parameters.AddWithValue("startFrom", query.StartDateFrom.Value);
                }
                if (query.StartDateTo.HasValue)
                {
                    whereClauses.Add("t.start_date <= @startTo");
                    cmd.Parameters.AddWithValue("startTo", query.StartDateTo.Value);
                }
                if (query.EndDateFrom.HasValue)
                {
                    whereClauses.Add("t.end_date >= @endFrom");
                    cmd.Parameters.AddWithValue("endFrom", query.EndDateFrom.Value);
                }
                if (query.EndDateTo.HasValue)
                {
                    whereClauses.Add("t.end_date <= @endTo");
                    cmd.Parameters.AddWithValue("endTo", query.EndDateTo.Value);
                }
                if (query.RequiresApproval.HasValue)
                {
                    whereClauses.Add("t.requires_approval = @reqApproval");
                    cmd.Parameters.AddWithValue("reqApproval", query.RequiresApproval.Value);
                }
                if (!string.IsNullOrEmpty(query.SourceType))
                {
                    whereClauses.Add("t.source_type = @sourceType");
                    cmd.Parameters.AddWithValue("sourceType", query.SourceType);
                }
                if (!string.IsNullOrEmpty(query.EntityType))
                {
                    whereClauses.Add("t.entity_type = @entityType");
                    cmd.Parameters.AddWithValue("entityType", query.EntityType);
                }

                // DEP-017: Add tenant isolation to task queries
                whereClauses.Add("(@tenantId IS NULL OR p.company_id = @tenantId)");
                cmd.AddTenantParameter(HttpContext);

                var whereClause = whereClauses.Count > 0 ? "WHERE " + string.Join(" AND ", whereClauses) : "";
                cmd.CommandText = $@"SELECT t.* FROM schedule_tasks t INNER JOIN projects p ON p.id = t.project_id {whereClause} ORDER BY t.start_date ASC";

                var tasks = new List<ScheduleTaskDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    tasks.Add(MapTask(reader));
                }
                return Ok(tasks);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching schedule tasks");
                return StatusCode(500, new { error = "Failed to fetch tasks" });
            }
        }

        // GET: api/v1/schedule/tasks/{taskId}
        [HttpGet("tasks/{taskId}")]
        public async Task<ActionResult<ScheduleTaskDto>> GetTask(string taskId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                await using var cmd = new SqlCommand(@"SELECT t.* FROM schedule_tasks t
                    INNER JOIN projects p ON p.id = t.project_id
                    WHERE t.id = @id AND (@tenantId IS NULL OR p.company_id = @tenantId)", conn);
                cmd.Parameters.AddWithValue("id", taskId);
                cmd.AddTenantParameter(HttpContext);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return NotFound(new { error = "Task not found" });

                return Ok(MapTask(reader));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching task {TaskId}", taskId);
                return StatusCode(500, new { error = "Failed to fetch task" });
            }
        }

        // POST: api/v1/schedule/tasks
        [HttpPost("tasks")]
        public async Task<ActionResult<ScheduleTaskDto>> CreateTask([FromBody] CreateTaskRequest request)
        {
            try
            {
                // BL-008 fix: validate StartDate <= EndDate
                if (request.EndDate < request.StartDate)
                {
                    return BadRequest(new { error = "EndDate cannot be before StartDate" });
                }

                var userId = _userContext.GetUserId();
                var taskId = Guid.NewGuid().ToString();
                var duration = (request.EndDate - request.StartDate).Days;

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify project belongs to tenant before creating task
                if (!await TenantGuard.VerifyProjectTenantAsync(conn, request.ProjectId, HttpContext))
                    return Forbid();

                string sourceMetadataJson = request.SourceMetadata != null
                    ? JsonConvert.SerializeObject(request.SourceMetadata)
                    : null;

                var insertQuery = @"
                    INSERT INTO schedule_tasks (
                        id, project_id, deliverable_id, name, description, status, priority,
                        workflow_type, workflow_color, start_date, end_date, duration, progress,
                        assigned_to, assigned_team, dependencies, blocked_by,
                        requires_approval, created_by, created_at, updated_at, notes,
                        source_type, source_metadata, entity_type, entity_id, department
                    ) VALUES (
                        @id, @projectId, @deliverableId, @name, @description, @status, @priority,
                        @workflowType, @workflowColor, @startDate, @endDate, @duration, 0,
                        @assignedTo, @assignedTeam, @dependencies, '[]',
                        @requiresApproval, @createdBy, GETUTCDATE(), GETUTCDATE(), @notes,
                        @sourceType, @sourceMetadata, @entityType, @entityId, @department
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", taskId);
                cmd.Parameters.AddWithValue("projectId", request.ProjectId);
                cmd.Parameters.AddWithValue("deliverableId", (object)request.DeliverableId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("name", request.Name);
                cmd.Parameters.AddWithValue("description", request.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("status", TaskStatus.NotStarted.ToString());
                cmd.Parameters.AddWithValue("priority", request.Priority.ToString());
                cmd.Parameters.AddWithValue("workflowType", request.WorkflowType ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("workflowColor", GetWorkflowColor(request.WorkflowType));
                cmd.Parameters.AddWithValue("startDate", request.StartDate);
                cmd.Parameters.AddWithValue("endDate", request.EndDate);
                cmd.Parameters.AddWithValue("duration", duration);
                cmd.Parameters.AddWithValue("assignedTo", JsonConvert.SerializeObject(request.AssignedTo ?? new List<string>()));
                cmd.Parameters.AddWithValue("assignedTeam", request.AssignedTeam ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("dependencies", JsonConvert.SerializeObject(request.Dependencies ?? new List<TaskDependencyDto>()));
                cmd.Parameters.AddWithValue("requiresApproval", request.RequiresApproval);
                cmd.Parameters.AddWithValue("createdBy", userId?.ToString() ?? "system");
                cmd.Parameters.AddWithValue("notes", request.Notes ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("sourceType", (object)request.SourceType ?? DBNull.Value);
                cmd.Parameters.AddWithValue("sourceMetadata", (object)sourceMetadataJson ?? DBNull.Value);
                cmd.Parameters.AddWithValue("entityType", (object)request.EntityType ?? DBNull.Value);
                cmd.Parameters.AddWithValue("entityId", (object)request.EntityId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("department", (object)request.Department ?? DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                // Resolve blocked-by from dependency graph
                await UpdateBlockedBy(conn, taskId);

                var task = new ScheduleTaskDto
                {
                    Id = taskId,
                    ProjectId = request.ProjectId,
                    DeliverableId = request.DeliverableId,
                    Name = request.Name,
                    Description = request.Description,
                    Status = TaskStatus.NotStarted,
                    Priority = request.Priority,
                    WorkflowType = request.WorkflowType,
                    WorkflowColor = GetWorkflowColor(request.WorkflowType),
                    StartDate = request.StartDate,
                    EndDate = request.EndDate,
                    Duration = duration,
                    Progress = 0,
                    AssignedTo = request.AssignedTo ?? new List<string>(),
                    AssignedTeam = request.AssignedTeam,
                    Dependencies = request.Dependencies ?? new List<TaskDependencyDto>(),
                    BlockedBy = new List<string>(),
                    RequiresApproval = request.RequiresApproval,
                    CreatedBy = userId?.ToString() ?? "system",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow,
                    Notes = request.Notes,
                    Attachments = new List<TaskAttachmentDto>(),
                    SourceType = request.SourceType,
                    SourceMetadata = request.SourceMetadata,
                    EntityType = request.EntityType,
                    EntityId = request.EntityId,
                    Department = request.Department,
                };

                return CreatedAtAction(nameof(GetTask), new { taskId = task.Id }, task);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating task");
                return StatusCode(500, new { error = "Failed to create task" });
            }
        }

        // PUT: api/v1/schedule/tasks/{taskId}
        [HttpPut("tasks/{taskId}")]
        public async Task<ActionResult<ScheduleTaskDto>> UpdateTask(string taskId, [FromBody] UpdateTaskRequest request)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check task exists
                await using var checkCmd = new SqlCommand("SELECT COUNT(*) FROM schedule_tasks WHERE id = @id", conn);
                checkCmd.Parameters.AddWithValue("id", taskId);
                if ((int)(await checkCmd.ExecuteScalarAsync() ?? 0) == 0)
                    return NotFound(new { error = "Task not found" });

                // Build dynamic update
                var setClauses = new List<string> { "updated_at = GETUTCDATE()" };
                var updateCmd = new SqlCommand { Connection = conn };

                if (request.Name != null) { setClauses.Add("name = @name"); updateCmd.Parameters.AddWithValue("name", request.Name); }
                if (request.Description != null) { setClauses.Add("description = @desc"); updateCmd.Parameters.AddWithValue("desc", request.Description); }
                if (request.Status.HasValue)
                {
                    // BL-007 fix: if task requires approval, verify approval is granted before completing
                    if (request.Status.Value == TaskStatus.Completed)
                    {
                        var approvalCheckQuery = @"
                            SELECT requires_approval, approval_id FROM schedule_tasks WHERE id = @checkId";
                        await using var approvalCheckCmd = new SqlCommand(approvalCheckQuery, conn);
                        approvalCheckCmd.Parameters.AddWithValue("checkId", taskId);
                        await using var approvalReader = await approvalCheckCmd.ExecuteReaderAsync();
                        if (await approvalReader.ReadAsync())
                        {
                            var requiresApproval = approvalReader.GetBoolean(0);
                            var approvalId = approvalReader.IsDBNull(1) ? null : approvalReader.GetString(1);
                            await approvalReader.CloseAsync();

                            if (requiresApproval && !string.IsNullOrEmpty(approvalId))
                            {
                                // Verify the linked approval is actually approved
                                var approvalStatusQuery = "SELECT status FROM approval_requests WHERE id = @aid";
                                await using var aCmd = new SqlCommand(approvalStatusQuery, conn);
                                aCmd.Parameters.AddWithValue("aid", Guid.Parse(approvalId));
                                var approvalStatus = await aCmd.ExecuteScalarAsync() as string;

                                if (approvalStatus != null && approvalStatus != "approved")
                                {
                                    return BadRequest(new { error = "Cannot complete task: linked approval is not yet approved", approvalStatus });
                                }
                            }
                            else if (requiresApproval && string.IsNullOrEmpty(approvalId))
                            {
                                return BadRequest(new { error = "Cannot complete task: approval is required but no approval request has been created" });
                            }
                        }
                        else
                        {
                            await approvalReader.CloseAsync();
                        }

                        setClauses.Add("completed_at = GETUTCDATE()");
                        setClauses.Add("progress = 100");
                    }

                    setClauses.Add("status = @status");
                    updateCmd.Parameters.AddWithValue("status", request.Status.Value.ToString());
                }
                if (request.Priority.HasValue) { setClauses.Add("priority = @priority"); updateCmd.Parameters.AddWithValue("priority", request.Priority.Value.ToString()); }
                if (request.StartDate.HasValue) { setClauses.Add("start_date = @startDate"); updateCmd.Parameters.AddWithValue("startDate", request.StartDate.Value); }
                if (request.EndDate.HasValue) { setClauses.Add("end_date = @endDate"); updateCmd.Parameters.AddWithValue("endDate", request.EndDate.Value); }
                if (request.StartDate.HasValue && request.EndDate.HasValue)
                {
                    setClauses.Add("duration = @duration");
                    updateCmd.Parameters.AddWithValue("duration", (request.EndDate.Value - request.StartDate.Value).Days);
                }
                if (request.Progress.HasValue) { setClauses.Add("progress = @progress"); updateCmd.Parameters.AddWithValue("progress", request.Progress.Value); }
                if (request.AssignedTo != null) { setClauses.Add("assigned_to = @assignedTo"); updateCmd.Parameters.AddWithValue("assignedTo", JsonConvert.SerializeObject(request.AssignedTo)); }
                if (request.AssignedTeam != null) { setClauses.Add("assigned_team = @assignedTeam"); updateCmd.Parameters.AddWithValue("assignedTeam", request.AssignedTeam); }
                if (request.Dependencies != null) { setClauses.Add("dependencies = @deps"); updateCmd.Parameters.AddWithValue("deps", JsonConvert.SerializeObject(request.Dependencies)); }
                if (request.RequiresApproval.HasValue) { setClauses.Add("requires_approval = @reqApproval"); updateCmd.Parameters.AddWithValue("reqApproval", request.RequiresApproval.Value); }
                if (request.ApprovalId != null) { setClauses.Add("approval_id = @approvalId"); updateCmd.Parameters.AddWithValue("approvalId", request.ApprovalId); }
                if (request.Notes != null) { setClauses.Add("notes = @notes"); updateCmd.Parameters.AddWithValue("notes", request.Notes); }
                if (request.EntityType != null) { setClauses.Add("entity_type = @entityType"); updateCmd.Parameters.AddWithValue("entityType", request.EntityType); }
                if (request.EntityId != null) { setClauses.Add("entity_id = @entityId"); updateCmd.Parameters.AddWithValue("entityId", request.EntityId); }
                if (request.Department != null) { setClauses.Add("department = @department"); updateCmd.Parameters.AddWithValue("department", request.Department); }

                updateCmd.CommandText = $"UPDATE schedule_tasks SET {string.Join(", ", setClauses)} WHERE id = @id";
                updateCmd.Parameters.AddWithValue("id", taskId);
                await updateCmd.ExecuteNonQueryAsync();

                // Re-fetch
                await using var fetchCmd = new SqlCommand("SELECT * FROM schedule_tasks WHERE id = @id", conn);
                fetchCmd.Parameters.AddWithValue("id", taskId);
                await using var reader = await fetchCmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return NotFound(new { error = "Task not found" });

                return Ok(MapTask(reader));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating task {TaskId}", taskId);
                return StatusCode(500, new { error = "Failed to update task" });
            }
        }

        // DELETE: api/v1/schedule/tasks/{taskId}
        [HttpDelete("tasks/{taskId}")]
        public async Task<ActionResult> DeleteTask(string taskId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Remove this task from any other task's dependencies and blocked_by
                // (would be done with a trigger or SP in production)
                await using var deleteCmd = new SqlCommand("DELETE FROM schedule_tasks WHERE id = @id", conn);
                deleteCmd.Parameters.AddWithValue("id", taskId);
                var rows = await deleteCmd.ExecuteNonQueryAsync();
                if (rows == 0) return NotFound(new { error = "Task not found" });

                return NoContent();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting task {TaskId}", taskId);
                return StatusCode(500, new { error = "Failed to delete task" });
            }
        }

        // ─── MILESTONES ─────────────────────────────────────────────────

        // GET: api/v1/schedule/milestones?projectId=...
        [HttpGet("milestones")]
        public async Task<ActionResult<List<ScheduleMilestoneDto>>> GetMilestones([FromQuery] string projectId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify project belongs to tenant
                if (!await TenantGuard.VerifyProjectTenantAsync(conn, projectId, HttpContext))
                    return Forbid();

                var query = "SELECT * FROM schedule_milestones WHERE project_id = @projectId ORDER BY date ASC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var milestones = new List<ScheduleMilestoneDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    milestones.Add(MapMilestone(reader));
                }
                return Ok(milestones);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching milestones");
                return StatusCode(500, new { error = "Failed to fetch milestones" });
            }
        }

        // GET: api/v1/schedule/milestones/{milestoneId}
        [HttpGet("milestones/{milestoneId}")]
        public async Task<ActionResult<ScheduleMilestoneDto>> GetMilestone(string milestoneId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                await using var cmd = new SqlCommand(@"SELECT m.* FROM schedule_milestones m
                    INNER JOIN projects p ON p.id = m.project_id
                    WHERE m.id = @id AND (@tenantId IS NULL OR p.company_id = @tenantId)", conn);
                cmd.Parameters.AddWithValue("id", milestoneId);
                cmd.AddTenantParameter(HttpContext);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return NotFound(new { error = "Milestone not found" });

                return Ok(MapMilestone(reader));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching milestone {Id}", milestoneId);
                return StatusCode(500, new { error = "Failed to fetch milestone" });
            }
        }

        // POST: api/v1/schedule/milestones
        [HttpPost("milestones")]
        public async Task<ActionResult<ScheduleMilestoneDto>> CreateMilestone([FromBody] CreateMilestoneRequest request)
        {
            try
            {
                var userId = _userContext.GetUserId();
                var milestoneId = Guid.NewGuid().ToString();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify project belongs to tenant before creating milestone
                if (!await TenantGuard.VerifyProjectTenantAsync(conn, request.ProjectId, HttpContext))
                    return Forbid();

                var insertQuery = @"
                    INSERT INTO schedule_milestones (id, project_id, name, description, date, completed,
                        task_ids, workflow_type, created_by, created_at, updated_at)
                    VALUES (@id, @projectId, @name, @description, @date, 0,
                        @taskIds, @workflowType, @createdBy, GETUTCDATE(), GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", milestoneId);
                cmd.Parameters.AddWithValue("projectId", request.ProjectId);
                cmd.Parameters.AddWithValue("name", request.Name);
                cmd.Parameters.AddWithValue("description", request.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("date", request.Date);
                cmd.Parameters.AddWithValue("taskIds", JsonConvert.SerializeObject(request.TaskIds ?? new List<string>()));
                cmd.Parameters.AddWithValue("workflowType", request.WorkflowType ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("createdBy", userId?.ToString() ?? "system");
                await cmd.ExecuteNonQueryAsync();

                var milestone = new ScheduleMilestoneDto
                {
                    Id = milestoneId,
                    ProjectId = request.ProjectId,
                    Name = request.Name,
                    Description = request.Description,
                    Date = request.Date,
                    Completed = false,
                    TaskIds = request.TaskIds ?? new List<string>(),
                    WorkflowType = request.WorkflowType,
                    CreatedBy = userId?.ToString() ?? "system",
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow,
                };

                return CreatedAtAction(nameof(GetMilestone), new { milestoneId = milestone.Id }, milestone);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating milestone");
                return StatusCode(500, new { error = "Failed to create milestone" });
            }
        }

        // PUT: api/v1/schedule/milestones/{milestoneId}
        [HttpPut("milestones/{milestoneId}")]
        public async Task<ActionResult<ScheduleMilestoneDto>> UpdateMilestone(string milestoneId, [FromBody] UpdateMilestoneRequest request)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var setClauses = new List<string> { "updated_at = GETUTCDATE()" };
                var cmd = new SqlCommand { Connection = conn };

                if (request.Name != null) { setClauses.Add("name = @name"); cmd.Parameters.AddWithValue("name", request.Name); }
                if (request.Description != null) { setClauses.Add("description = @desc"); cmd.Parameters.AddWithValue("desc", request.Description); }
                if (request.Date.HasValue) { setClauses.Add("date = @date"); cmd.Parameters.AddWithValue("date", request.Date.Value); }
                if (request.Completed.HasValue)
                {
                    setClauses.Add("completed = @completed");
                    cmd.Parameters.AddWithValue("completed", request.Completed.Value);
                    if (request.Completed.Value)
                        setClauses.Add("completed_at = GETUTCDATE()");
                    else
                        setClauses.Add("completed_at = NULL");
                }
                if (request.TaskIds != null) { setClauses.Add("task_ids = @taskIds"); cmd.Parameters.AddWithValue("taskIds", JsonConvert.SerializeObject(request.TaskIds)); }

                cmd.CommandText = $"UPDATE schedule_milestones SET {string.Join(", ", setClauses)} WHERE id = @id";
                cmd.Parameters.AddWithValue("id", milestoneId);
                var rows = await cmd.ExecuteNonQueryAsync();
                if (rows == 0) return NotFound(new { error = "Milestone not found" });

                // Re-fetch
                await using var fetchCmd = new SqlCommand("SELECT * FROM schedule_milestones WHERE id = @id", conn);
                fetchCmd.Parameters.AddWithValue("id", milestoneId);
                await using var reader = await fetchCmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return NotFound(new { error = "Milestone not found" });

                return Ok(MapMilestone(reader));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating milestone {Id}", milestoneId);
                return StatusCode(500, new { error = "Failed to update milestone" });
            }
        }

        // DELETE: api/v1/schedule/milestones/{milestoneId}
        [HttpDelete("milestones/{milestoneId}")]
        public async Task<ActionResult> DeleteMilestone(string milestoneId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                await using var cmd = new SqlCommand("DELETE FROM schedule_milestones WHERE id = @id", conn);
                cmd.Parameters.AddWithValue("id", milestoneId);
                var rows = await cmd.ExecuteNonQueryAsync();
                if (rows == 0) return NotFound(new { error = "Milestone not found" });

                return NoContent();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting milestone {Id}", milestoneId);
                return StatusCode(500, new { error = "Failed to delete milestone" });
            }
        }

        // ─── SUMMARY & ANALYTICS ────────────────────────────────────────

        // GET: api/v1/schedule/summary?projectId=...
        [HttpGet("summary")]
        public async Task<ActionResult<ScheduleSummaryDto>> GetScheduleSummary([FromQuery] string projectId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify project belongs to tenant
                if (!await TenantGuard.VerifyProjectTenantAsync(conn, projectId, HttpContext))
                    return Forbid();

                // Stats query — DB-011: use snake_case status values after migration
                var statsQuery = @"
                    SELECT
                        COUNT(*) AS total_tasks,
                        SUM(CASE WHEN status IN ('completed', 'Completed') THEN 1 ELSE 0 END) AS completed,
                        SUM(CASE WHEN status IN ('in_progress', 'InProgress') THEN 1 ELSE 0 END) AS in_progress,
                        SUM(CASE WHEN status IN ('blocked', 'Blocked') THEN 1 ELSE 0 END) AS blocked,
                        SUM(CASE WHEN status NOT IN ('completed', 'Completed', 'cancelled', 'Cancelled') AND end_date < GETUTCDATE() THEN 1 ELSE 0 END) AS overdue
                    FROM schedule_tasks WHERE project_id = @projectId";
                await using var statsCmd = new SqlCommand(statsQuery, conn);
                statsCmd.Parameters.AddWithValue("projectId", projectId);
                await using var statsReader = await statsCmd.ExecuteReaderAsync();
                int total = 0, completed = 0, inProgress = 0, blocked = 0, overdue = 0;
                if (await statsReader.ReadAsync())
                {
                    total = statsReader.GetInt32(0);
                    completed = statsReader.GetInt32(1);
                    inProgress = statsReader.GetInt32(2);
                    blocked = statsReader.GetInt32(3);
                    overdue = statsReader.GetInt32(4);
                }
                await statsReader.CloseAsync();

                // Upcoming deadlines (next 7 days, incomplete) — DB-011: accept both casing
                var deadlineQuery = @"SELECT TOP 5 * FROM schedule_tasks
                    WHERE project_id = @projectId
                    AND status NOT IN ('completed', 'Completed', 'cancelled', 'Cancelled')
                    AND end_date BETWEEN GETUTCDATE() AND DATEADD(DAY, 7, GETUTCDATE())
                    ORDER BY end_date ASC";
                await using var deadlineCmd = new SqlCommand(deadlineQuery, conn);
                deadlineCmd.Parameters.AddWithValue("projectId", projectId);
                var upcomingDeadlines = new List<ScheduleTaskDto>();
                await using var deadlineReader = await deadlineCmd.ExecuteReaderAsync();
                while (await deadlineReader.ReadAsync()) upcomingDeadlines.Add(MapTask(deadlineReader));
                await deadlineReader.CloseAsync();

                // Milestones
                var milestonesCmd = new SqlCommand("SELECT * FROM schedule_milestones WHERE project_id = @projectId ORDER BY date ASC", conn);
                milestonesCmd.Parameters.AddWithValue("projectId", projectId);
                var milestones = new List<ScheduleMilestoneDto>();
                await using var mReader = await milestonesCmd.ExecuteReaderAsync();
                while (await mReader.ReadAsync()) milestones.Add(MapMilestone(mReader));
                await mReader.CloseAsync();

                // Estimate completion
                var completionRate = total > 0 ? (double)completed / total : 0;
                var remainingDays = completionRate > 0 ? (int)((total - completed) / completionRate) : 90;

                // Health assessment
                string health;
                if (overdue == 0 && blocked == 0) health = "on-track";
                else if (overdue > total * 0.2 || blocked > total * 0.3) health = "delayed";
                else health = "at-risk";

                return Ok(new ScheduleSummaryDto
                {
                    ProjectId = projectId,
                    TotalTasks = total,
                    CompletedTasks = completed,
                    InProgressTasks = inProgress,
                    BlockedTasks = blocked,
                    OverdueTasks = overdue,
                    UpcomingDeadlines = upcomingDeadlines,
                    CriticalPath = new List<string>(), // Computed by critical-path endpoint
                    EstimatedCompletionDate = DateTime.UtcNow.AddDays(remainingDays),
                    Milestones = milestones,
                    Health = health,
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching schedule summary");
                return StatusCode(500, new { error = "Failed to fetch summary" });
            }
        }

        // GET: api/v1/schedule/conflicts?projectId=...
        [HttpGet("conflicts")]
        public async Task<ActionResult<List<ScheduleConflictDto>>> GetScheduleConflicts([FromQuery] string projectId)
        {
            try
            {
                var conflicts = new List<ScheduleConflictDto>();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify project belongs to tenant
                if (!await TenantGuard.VerifyProjectTenantAsync(conn, projectId, HttpContext))
                    return Forbid();

                // 1. Find overdue tasks
                var overdueQuery = @"SELECT id, name, end_date FROM schedule_tasks
                    WHERE project_id = @projectId
                    AND status NOT IN ('Completed', 'Cancelled')
                    AND end_date < GETUTCDATE()";
                await using var overdueCmd = new SqlCommand(overdueQuery, conn);
                overdueCmd.Parameters.AddWithValue("projectId", projectId);
                await using var overdueReader = await overdueCmd.ExecuteReaderAsync();
                while (await overdueReader.ReadAsync())
                {
                    conflicts.Add(new ScheduleConflictDto
                    {
                        Id = Guid.NewGuid().ToString(),
                        Type = "overdue",
                        Severity = "high",
                        Description = $"Task '{overdueReader.GetString(1)}' is past its deadline ({overdueReader.GetDateTime(2):yyyy-MM-dd})",
                        AffectedTasks = new List<string> { overdueReader.GetString(0) },
                        Suggestion = "Extend the deadline or increase resources",
                    });
                }
                await overdueReader.CloseAsync();

                // 2. Find resource overloads (user assigned to >3 concurrent tasks)
                var overloadQuery = @"
                    SELECT assigned_user, COUNT(*) as task_count
                    FROM (
                        SELECT value AS assigned_user
                        FROM schedule_tasks
                        CROSS APPLY OPENJSON(assigned_to) AS j
                        WHERE project_id = @projectId
                        AND status IN ('InProgress', 'NotStarted')
                    ) sub
                    GROUP BY assigned_user
                    HAVING COUNT(*) > 3";
                await using var overloadCmd = new SqlCommand(overloadQuery, conn);
                overloadCmd.Parameters.AddWithValue("projectId", projectId);
                try
                {
                    await using var overloadReader = await overloadCmd.ExecuteReaderAsync();
                    while (await overloadReader.ReadAsync())
                    {
                        conflicts.Add(new ScheduleConflictDto
                        {
                            Id = Guid.NewGuid().ToString(),
                            Type = "resource_overload",
                            Severity = "medium",
                            Description = $"User '{overloadReader.GetString(0)}' is assigned to {overloadReader.GetInt32(1)} concurrent tasks",
                            AffectedTasks = new List<string>(),
                            Suggestion = "Redistribute tasks or adjust timelines",
                        });
                    }
                }
                catch { /* OPENJSON not available on all SQL Server editions */ }

                return Ok(conflicts);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error detecting schedule conflicts");
                return StatusCode(500, new { error = "Failed to detect conflicts" });
            }
        }

        // POST: api/v1/schedule/critical-path?projectId=...
        [HttpPost("critical-path")]
        public async Task<ActionResult<List<string>>> CalculateCriticalPath([FromQuery] string projectId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify project belongs to tenant
                if (!await TenantGuard.VerifyProjectTenantAsync(conn, projectId, HttpContext))
                    return Forbid();

                // Fetch all tasks for this project
                var query = "SELECT id, dependencies, start_date, end_date, duration, status FROM schedule_tasks WHERE project_id = @projectId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var tasks = new Dictionary<string, (List<string> deps, int duration, string status)>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    var id = reader.GetString(reader.GetOrdinal("id"));
                    var depsJson = reader.IsDBNull(reader.GetOrdinal("dependencies")) ? "[]" : reader.GetString(reader.GetOrdinal("dependencies"));
                    var deps = JsonConvert.DeserializeObject<List<TaskDependencyDto>>(depsJson) ?? new List<TaskDependencyDto>();
                    var dur = reader.GetInt32(reader.GetOrdinal("duration"));
                    var status = reader.GetString(reader.GetOrdinal("status"));
                    tasks[id] = (deps.Select(d => d.TaskId).ToList(), dur, status);
                }

                // Simple CPM: find the longest path through dependency graph
                var criticalPath = new List<string>();
                if (tasks.Count > 0)
                {
                    // Find tasks with no dependents (end tasks)
                    var allDeps = tasks.Values.SelectMany(t => t.deps).ToHashSet();
                    var endTasks = tasks.Keys.Where(k => !allDeps.Contains(k) && tasks[k].status != "Completed").ToList();

                    // For each end task, trace back the longest path
                    int maxLength = 0;
                    foreach (var endTask in endTasks)
                    {
                        var path = TraceLongestPath(endTask, tasks);
                        if (path.Sum(id => tasks.ContainsKey(id) ? tasks[id].duration : 0) > maxLength)
                        {
                            maxLength = path.Sum(id => tasks.ContainsKey(id) ? tasks[id].duration : 0);
                            criticalPath = path;
                        }
                    }
                }

                return Ok(criticalPath);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error calculating critical path");
                return StatusCode(500, new { error = "Failed to calculate critical path" });
            }
        }

        // ─── HELPERS ────────────────────────────────────────────────────

        private List<string> TraceLongestPath(
            string taskId,
            Dictionary<string, (List<string> deps, int duration, string status)> tasks,
            HashSet<string>? visited = null)
        {
            visited ??= new HashSet<string>();
            if (visited.Contains(taskId) || !tasks.ContainsKey(taskId)) return new List<string>();
            visited.Add(taskId);

            var (deps, _, _) = tasks[taskId];
            if (deps.Count == 0) return new List<string> { taskId };

            List<string> longestSubPath = new();
            int maxDuration = 0;
            foreach (var dep in deps)
            {
                if (!tasks.ContainsKey(dep)) continue;
                var subPath = TraceLongestPath(dep, tasks, new HashSet<string>(visited));
                var subDuration = subPath.Sum(id => tasks.ContainsKey(id) ? tasks[id].duration : 0);
                if (subDuration > maxDuration)
                {
                    maxDuration = subDuration;
                    longestSubPath = subPath;
                }
            }

            longestSubPath.Add(taskId);
            return longestSubPath;
        }

        private async Task UpdateBlockedBy(SqlConnection conn, string taskId)
        {
            // Find tasks that this task depends on (finish-to-start) that aren't completed
            var query = @"
                SELECT t2.id FROM schedule_tasks t1
                CROSS APPLY OPENJSON(t1.dependencies) WITH (TaskId NVARCHAR(255) '$.TaskId', [Type] NVARCHAR(50) '$.Type') deps
                INNER JOIN schedule_tasks t2 ON t2.id = deps.TaskId
                WHERE t1.id = @taskId AND t2.status != 'Completed' AND deps.[Type] = 'FinishToStart'";
            try
            {
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("taskId", taskId);
                var blockers = new List<string>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync()) blockers.Add(reader.GetString(0));
                await reader.CloseAsync();

                await using var updateCmd = new SqlCommand("UPDATE schedule_tasks SET blocked_by = @blockedBy WHERE id = @id", conn);
                updateCmd.Parameters.AddWithValue("id", taskId);
                updateCmd.Parameters.AddWithValue("blockedBy", JsonConvert.SerializeObject(blockers));
                await updateCmd.ExecuteNonQueryAsync();
            }
            catch { /* OPENJSON may not be available */ }
        }

        private ScheduleTaskDto MapTask(SqlDataReader r)
        {
            // DB-011 fix: parse snake_case DB values (not_started, in_progress)
            // since Enum.TryParse doesn't respect [EnumMember] attributes
            var status = ParseTaskStatus(SafeGetString(r, "status"));
            var priority = ParseTaskPriority(SafeGetString(r, "priority"));

            var sourceMetaJson = SafeGetString(r, "source_metadata");
            Dictionary<string, string> sourceMeta = null;
            if (!string.IsNullOrEmpty(sourceMetaJson))
            {
                try { sourceMeta = JsonConvert.DeserializeObject<Dictionary<string, string>>(sourceMetaJson); }
                catch { /* ignore malformed JSON */ }
            }

            return new ScheduleTaskDto
            {
                Id = r.GetString(r.GetOrdinal("id")),
                ProjectId = SafeGetString(r, "project_id"),
                DeliverableId = SafeGetString(r, "deliverable_id"),
                Name = r.GetString(r.GetOrdinal("name")),
                Description = SafeGetString(r, "description"),
                Status = status,
                Priority = priority,
                WorkflowType = SafeGetString(r, "workflow_type"),
                WorkflowColor = SafeGetString(r, "workflow_color") ?? "#64748b",
                StartDate = r.GetDateTime(r.GetOrdinal("start_date")),
                EndDate = r.GetDateTime(r.GetOrdinal("end_date")),
                Duration = r.GetInt32(r.GetOrdinal("duration")),
                Progress = r.GetInt32(r.GetOrdinal("progress")),
                AssignedTo = JsonConvert.DeserializeObject<List<string>>(SafeGetString(r, "assigned_to") ?? "[]") ?? new(),
                AssignedTeam = SafeGetString(r, "assigned_team"),
                Dependencies = JsonConvert.DeserializeObject<List<TaskDependencyDto>>(SafeGetString(r, "dependencies") ?? "[]") ?? new(),
                BlockedBy = JsonConvert.DeserializeObject<List<string>>(SafeGetString(r, "blocked_by") ?? "[]") ?? new(),
                RequiresApproval = r.GetBoolean(r.GetOrdinal("requires_approval")),
                ApprovalId = SafeGetString(r, "approval_id"),
                CreatedBy = SafeGetString(r, "created_by") ?? "system",
                CreatedAt = r.GetDateTime(r.GetOrdinal("created_at")),
                UpdatedAt = r.GetDateTime(r.GetOrdinal("updated_at")),
                CompletedAt = r.IsDBNull(r.GetOrdinal("completed_at")) ? null : r.GetDateTime(r.GetOrdinal("completed_at")),
                Notes = SafeGetString(r, "notes"),
                Attachments = new List<TaskAttachmentDto>(),
                SourceType = SafeGetString(r, "source_type"),
                SourceMetadata = sourceMeta,
                EntityType = SafeGetString(r, "entity_type"),
                EntityId = SafeGetString(r, "entity_id"),
                Department = SafeGetString(r, "department"),
            };
        }

        private ScheduleMilestoneDto MapMilestone(SqlDataReader r) => new()
        {
            Id = r.GetString(r.GetOrdinal("id")),
            ProjectId = SafeGetString(r, "project_id"),
            Name = r.GetString(r.GetOrdinal("name")),
            Description = SafeGetString(r, "description"),
            Date = r.GetDateTime(r.GetOrdinal("date")),
            Completed = r.GetBoolean(r.GetOrdinal("completed")),
            CompletedAt = r.IsDBNull(r.GetOrdinal("completed_at")) ? null : r.GetDateTime(r.GetOrdinal("completed_at")),
            TaskIds = JsonConvert.DeserializeObject<List<string>>(SafeGetString(r, "task_ids") ?? "[]") ?? new(),
            WorkflowType = SafeGetString(r, "workflow_type"),
            CreatedBy = SafeGetString(r, "created_by") ?? "system",
            CreatedAt = r.GetDateTime(r.GetOrdinal("created_at")),
            UpdatedAt = r.GetDateTime(r.GetOrdinal("updated_at")),
        };

        private static string? SafeGetString(SqlDataReader r, string col)
        {
            var ordinal = r.GetOrdinal(col);
            return r.IsDBNull(ordinal) ? null : r.GetString(ordinal);
        }

        private string GetWorkflowColor(string? workflowType) => workflowType switch
        {
            "editing" => "#3b82f6",
            "color" => "#10b981",
            "vfx" => "#ec4899",
            "subtitles" or "adr" => "#8b5cf6",
            "foley" or "sound-design" => "#f59e0b",
            "music" => "#06b6d4",
            "qc" => "#ef4444",
            "delivery" => "#64748b",
            _ => "#64748b"
        };

        private TaskStatus ParseTaskStatus(string? status)
        {
            return status switch
            {
                "not_started" => TaskStatus.NotStarted,
                "in_progress" => TaskStatus.InProgress,
                _ => Enum.TryParse<TaskStatus>(status, true, out var parsedStatus) ? parsedStatus : TaskStatus.NotStarted
            };
        }

        private TaskPriority ParseTaskPriority(string? priority)
        {
            return priority switch
            {
                "low" => TaskPriority.Low,
                "medium" => TaskPriority.Medium,
                "high" => TaskPriority.High,
                _ => Enum.TryParse<TaskPriority>(priority, true, out var parsedPriority) ? parsedPriority : TaskPriority.Medium
            };
        }
    }
}