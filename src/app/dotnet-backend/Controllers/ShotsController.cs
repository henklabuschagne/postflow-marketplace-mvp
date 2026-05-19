using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;
using PostFlow.API.Services;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/shots")]
    public class ShotsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<ShotsController> _logger;
        private readonly IActivityLoggingService _activityLogger;

        public ShotsController(
            IConfiguration configuration, 
            ILogger<ShotsController> logger,
            IActivityLoggingService activityLogger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
            _activityLogger = activityLogger;
        }

        // GET: api/projects/{projectId}/shots
        [HttpGet]
        public async Task<ActionResult<List<ShotDto>>> GetShots(Guid projectId, [FromQuery] string? sequence = null)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check project access
                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                var query = @"
                    SELECT 
                        s.*,
                        u.id as creator_id, u.email as creator_email, 
                        u.full_name as creator_name, u.avatar_url as creator_avatar
                    FROM shots s
                    LEFT JOIN users u ON u.id = s.created_by
                    WHERE s.project_id = @projectId";

                if (!string.IsNullOrEmpty(sequence))
                {
                    query += " AND s.sequence_name = @sequence";
                }

                query += " ORDER BY s.sequence_order ASC, s.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                if (!string.IsNullOrEmpty(sequence))
                {
                    cmd.Parameters.AddWithValue("sequence", sequence);
                }

                var shots = new List<ShotDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    shots.Add(MapShotFromReader(reader));
                }
                await reader.CloseAsync();

                // PERF-001 fix: Batch-load departments and tags for ALL shots in 2 queries (not 2N)
                if (shots.Count > 0)
                {
                    var shotIds = shots.Select(s => s.Id).ToList();
                    var departmentsByShot = await GetBatchShotDepartments(conn, shotIds);
                    var tagsByShot = await GetBatchShotTags(conn, shotIds);

                    foreach (var shot in shots)
                    {
                        shot.Departments = departmentsByShot.TryGetValue(shot.Id, out var depts) ? depts : new List<ShotDepartmentDto>();
                        shot.Tags = tagsByShot.TryGetValue(shot.Id, out var tags) ? tags : new List<ShotTagDto>();
                    }
                }

                return Ok(shots);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching shots for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch shots" });
            }
        }

        // GET: api/projects/{projectId}/shots/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<ShotDto>> GetShot(Guid projectId, Guid id)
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
                        s.*,
                        u.id as creator_id, u.email as creator_email, 
                        u.full_name as creator_name, u.avatar_url as creator_avatar
                    FROM shots s
                    LEFT JOIN users u ON u.id = s.created_by
                    WHERE s.id = @id AND s.project_id = @projectId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Shot not found" });
                }

                var shot = MapShotFromReader(reader);
                await reader.CloseAsync();

                shot.Departments = await GetShotDepartments(conn, shot.Id);
                shot.Tags = await GetShotTags(conn, shot.Id);

                return Ok(shot);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching shot {id}");
                return StatusCode(500, new { error = "Failed to fetch shot" });
            }
        }

        // POST: api/projects/{projectId}/shots
        [HttpPost]
        public async Task<ActionResult<ShotDto>> CreateShot(Guid projectId, [FromBody] CreateShotDto dto)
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

                var shotId = Guid.NewGuid();
                var insertQuery = @"
                    INSERT INTO shots (
                        id, project_id, shot_code, shot_name, sequence_name, scene_number,
                        description, duration_frames, frame_rate, priority, complexity, status,
                        due_date, sequence_order, notes, created_by, created_at, updated_at
                    ) VALUES (
                        @id, @projectId, @shotCode, @shotName, @sequenceName, @sceneNumber,
                        @description, @durationFrames, @frameRate, @priority, @complexity, 'not_started',
                        @dueDate, @sequenceOrder, @notes, @createdBy, GETUTCDATE(), GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", shotId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("shotCode", dto.ShotCode);
                cmd.Parameters.AddWithValue("shotName", dto.ShotName);
                cmd.Parameters.AddWithValue("sequenceName", dto.SequenceName ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("sceneNumber", dto.SceneNumber ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("durationFrames", (object)dto.DurationFrames ?? DBNull.Value);
                cmd.Parameters.AddWithValue("frameRate", dto.FrameRate);
                cmd.Parameters.AddWithValue("priority", dto.Priority);
                cmd.Parameters.AddWithValue("complexity", dto.Complexity);
                cmd.Parameters.AddWithValue("dueDate", (object)dto.DueDate ?? DBNull.Value);
                cmd.Parameters.AddWithValue("sequenceOrder", dto.SequenceOrder);
                cmd.Parameters.AddWithValue("notes", dto.Notes ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("createdBy", userId);

                await cmd.ExecuteNonQueryAsync();

                // Create departments
                if (dto.Departments != null && dto.Departments.Count > 0)
                {
                    foreach (var dept in dto.Departments)
                    {
                        await CreateShotDepartment(conn, shotId, dept);
                    }
                }

                // Log activity
                await _activityLogger.LogActivityAsync(
                    conn, projectId, userId,
                    EntityTypes.Shot, shotId,
                    ActionTypes.Created,
                    ActivityDescriptions.ShotCreated(dto.ShotName)
                );

                return await GetShot(projectId, shotId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating shot");
                return StatusCode(500, new { error = "Failed to create shot" });
            }
        }

        // PUT: api/projects/{projectId}/shots/{id}
        [HttpPut("{id}")]
        public async Task<ActionResult<ShotDto>> UpdateShot(Guid projectId, Guid id, [FromBody] UpdateShotDto dto)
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

                // BL-005 fix: validate shot status transitions
                if (dto.Status != null)
                {
                    var currentStatusQuery = "SELECT status FROM shots WHERE id = @sid AND project_id = @pid";
                    await using var statusCmd = new SqlCommand(currentStatusQuery, conn);
                    statusCmd.Parameters.AddWithValue("sid", id);
                    statusCmd.Parameters.AddWithValue("pid", projectId);
                    var currentStatus = await statusCmd.ExecuteScalarAsync() as string;

                    if (currentStatus != null && !IsValidShotTransition(currentStatus, dto.Status))
                    {
                        return BadRequest(new
                        {
                            error = $"Invalid status transition from '{currentStatus}' to '{dto.Status}'",
                            allowedTransitions = GetAllowedShotTransitions(currentStatus)
                        });
                    }
                }

                var updateQuery = @"
                    UPDATE shots SET
                        shot_name = COALESCE(@shotName, shot_name),
                        description = COALESCE(@description, description),
                        priority = COALESCE(@priority, priority),
                        status = COALESCE(@status, status),
                        due_date = COALESCE(@dueDate, due_date),
                        notes = COALESCE(@notes, notes),
                        updated_at = GETUTCDATE()
                    WHERE id = @id AND project_id = @projectId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("shotName", dto.ShotName ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("priority", dto.Priority ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("status", dto.Status ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("dueDate", (object)dto.DueDate ?? DBNull.Value);
                cmd.Parameters.AddWithValue("notes", dto.Notes ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                // Log activity
                var shotName = dto.ShotName ?? "Unknown";
                var statusChanged = dto.Status != null;
                
                if (statusChanged)
                {
                    await _activityLogger.LogActivityAsync(
                        conn, projectId, userId,
                        EntityTypes.Shot, id,
                        ActionTypes.StatusChanged,
                        ActivityDescriptions.ShotStatusChanged(shotName, dto.Status)
                    );
                }
                else
                {
                    await _activityLogger.LogActivityAsync(
                        conn, projectId, userId,
                        EntityTypes.Shot, id,
                        ActionTypes.Updated,
                        ActivityDescriptions.ShotUpdated(shotName)
                    );
                }

                return await GetShot(projectId, id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error updating shot {id}");
                return StatusCode(500, new { error = "Failed to update shot" });
            }
        }

        // DELETE: api/projects/{projectId}/shots/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteShot(Guid projectId, Guid id)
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

                // Get shot name before deleting
                var getShotQuery = "SELECT shot_name FROM shots WHERE id = @id AND project_id = @projectId";
                await using var getCmd = new SqlCommand(getShotQuery, conn);
                getCmd.Parameters.AddWithValue("id", id);
                getCmd.Parameters.AddWithValue("projectId", projectId);
                var shotName = (string)await getCmd.ExecuteScalarAsync();

                var deleteQuery = "DELETE FROM shots WHERE id = @id AND project_id = @projectId";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);
                await cmd.ExecuteNonQueryAsync();

                // Log activity
                if (!string.IsNullOrEmpty(shotName))
                {
                    await _activityLogger.LogActivityAsync(
                        conn, projectId, userId,
                        EntityTypes.Shot, id,
                        ActionTypes.Deleted,
                        ActivityDescriptions.ShotDeleted(shotName)
                    );
                }

                return Ok(new { message = "Shot deleted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting shot {id}");
                return StatusCode(500, new { error = "Failed to delete shot" });
            }
        }

        // POST: api/projects/{projectId}/shots/bulk
        [HttpPost("bulk")]
        public async Task<ActionResult<List<ShotDto>>> BulkCreateShots(Guid projectId, [FromBody] BulkCreateShotsDto dto)
        {
            try
            {
                var userIdClaim = User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value;
                if (string.IsNullOrEmpty(userIdClaim))
                {
                    return Unauthorized(new { error = "User ID not found in token" });
                }
                var userId = Guid.Parse(userIdClaim);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                if (!await CheckProjectAccess(conn, projectId, userId))
                {
                    return Forbid();
                }

                var createdShots = new List<ShotDto>();

                // PERF-008 fix: Wrap bulk operations in a single transaction for atomicity + reduced round-trips
                await using var transaction = conn.BeginTransaction();
                try
                {
                    foreach (var shot in dto.Shots)
                    {
                        var shotId = Guid.NewGuid();
                        var insertQuery = @"
                            INSERT INTO shots (
                                id, project_id, shot_code, shot_name, sequence_name, scene_number,
                                description, duration_frames, frame_rate, priority, complexity, status,
                                due_date, sequence_order, notes, created_by, created_at, updated_at
                            ) VALUES (
                                @id, @projectId, @shotCode, @shotName, @sequenceName, @sceneNumber,
                                @description, @durationFrames, @frameRate, @priority, @complexity, 'not_started',
                                @dueDate, @sequenceOrder, @notes, @createdBy, GETUTCDATE(), GETUTCDATE()
                            )";

                        await using var cmd = new SqlCommand(insertQuery, conn, transaction);
                        cmd.Parameters.AddWithValue("id", shotId);
                        cmd.Parameters.AddWithValue("projectId", projectId);
                        cmd.Parameters.AddWithValue("shotCode", shot.ShotCode);
                        cmd.Parameters.AddWithValue("shotName", shot.ShotName);
                        cmd.Parameters.AddWithValue("sequenceName", shot.SequenceName ?? (object)DBNull.Value);
                        cmd.Parameters.AddWithValue("sceneNumber", shot.SceneNumber ?? (object)DBNull.Value);
                        cmd.Parameters.AddWithValue("description", shot.Description ?? (object)DBNull.Value);
                        cmd.Parameters.AddWithValue("durationFrames", (object)shot.DurationFrames ?? DBNull.Value);
                        cmd.Parameters.AddWithValue("frameRate", shot.FrameRate);
                        cmd.Parameters.AddWithValue("priority", shot.Priority);
                        cmd.Parameters.AddWithValue("complexity", shot.Complexity);
                        cmd.Parameters.AddWithValue("dueDate", (object)shot.DueDate ?? DBNull.Value);
                        cmd.Parameters.AddWithValue("sequenceOrder", shot.SequenceOrder);
                        cmd.Parameters.AddWithValue("notes", shot.Notes ?? (object)DBNull.Value);
                        cmd.Parameters.AddWithValue("createdBy", userId);

                        await cmd.ExecuteNonQueryAsync();

                        if (shot.Departments != null)
                        {
                            foreach (var dept in shot.Departments)
                            {
                                var deptInsert = @"
                                    INSERT INTO shot_departments (id, shot_id, department, status, assigned_to)
                                    VALUES (@dId, @dShotId, @department, 'not_started', @assignedTo)";
                                await using var deptCmd = new SqlCommand(deptInsert, conn, transaction);
                                deptCmd.Parameters.AddWithValue("dId", Guid.NewGuid());
                                deptCmd.Parameters.AddWithValue("dShotId", shotId);
                                deptCmd.Parameters.AddWithValue("department", dept.Department);
                                deptCmd.Parameters.AddWithValue("assignedTo", (object)dept.AssignedTo ?? DBNull.Value);
                                await deptCmd.ExecuteNonQueryAsync();
                            }
                        }
                    }

                    await transaction.CommitAsync();
                }
                catch
                {
                    await transaction.RollbackAsync();
                    throw;
                }

                // Log bulk activity
                if (dto.Shots.Count > 0)
                {
                    await _activityLogger.LogActivityAsync(
                        conn, projectId, userId,
                        EntityTypes.Shot, Guid.NewGuid(),
                        ActionTypes.Created,
                        ActivityDescriptions.ShotBulkCreated(dto.Shots.Count)
                    );
                }

                return await GetShots(projectId, null);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error bulk creating shots");
                return StatusCode(500, new { error = "Failed to bulk create shots" });
            }
        }

        // GET: api/projects/{projectId}/shots/stats
        [HttpGet("stats")]
        public async Task<ActionResult<ShotStatsDto>> GetStats(Guid projectId)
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

                var stats = new ShotStatsDto
                {
                    ByStatus = new Dictionary<string, int>(),
                    ByPriority = new Dictionary<string, int>(),
                    BySequence = new Dictionary<string, int>(),
                    ByDepartment = new Dictionary<string, DepartmentStatsDto>()
                };

                // Total count
                var countQuery = "SELECT COUNT(*) FROM shots WHERE project_id = @projectId";
                await using var countCmd = new SqlCommand(countQuery, conn);
                countCmd.Parameters.AddWithValue("projectId", projectId);
                stats.Total = Convert.ToInt32(await countCmd.ExecuteScalarAsync());

                // By status
                var statusQuery = @"
                    SELECT status, COUNT(*) as count 
                    FROM shots 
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
                _logger.LogError(ex, $"Error fetching shot stats for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch stats" });
            }
        }

        // GET: api/projects/{projectId}/shots/progress
        // Phase 15 GAP-002 fix: percentage-based progress endpoint for FE shots.ts
        [HttpGet("progress")]
        public async Task<ActionResult> GetProgress(Guid projectId)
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
                        COUNT(*) as total,
                        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
                        SUM(CASE WHEN status = 'on_hold' THEN 1 ELSE 0 END) as on_hold,
                        SUM(CASE WHEN status = 'not_started' THEN 1 ELSE 0 END) as not_started
                    FROM shots 
                    WHERE project_id = @projectId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                await using var reader = await cmd.ExecuteReaderAsync();

                if (await reader.ReadAsync())
                {
                    var total = Convert.ToInt32(reader["total"]);
                    var completed = Convert.ToInt32(reader["completed"]);
                    var inProgress = Convert.ToInt32(reader["in_progress"]);
                    var onHold = Convert.ToInt32(reader["on_hold"]);
                    var notStarted = Convert.ToInt32(reader["not_started"]);

                    return Ok(new
                    {
                        total,
                        completed,
                        inProgress,
                        onHold,
                        notStarted,
                        percentComplete = total > 0 ? Math.Round((double)completed / total * 100, 1) : 0
                    });
                }

                return Ok(new { total = 0, completed = 0, inProgress = 0, onHold = 0, notStarted = 0, percentComplete = 0.0 });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching shot progress for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch progress" });
            }
        }

        // PUT: api/projects/{projectId}/shots/{shotId}/departments/{deptId}
        [HttpPut("{shotId}/departments/{deptId}")]
        public async Task<ActionResult<ShotDepartmentDto>> UpdateDepartment(
            Guid projectId, Guid shotId, Guid deptId, [FromBody] UpdateShotDepartmentDto dto)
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
                    UPDATE shot_departments SET
                        status = COALESCE(@status, status),
                        assigned_to = COALESCE(@assignedTo, assigned_to),
                        current_version_id = COALESCE(@currentVersionId, current_version_id),
                        approved_version_id = COALESCE(@approvedVersionId, approved_version_id),
                        completed_at = CASE WHEN @status = 'approved' THEN GETUTCDATE() ELSE completed_at END
                    WHERE id = @id AND shot_id = @shotId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", deptId);
                cmd.Parameters.AddWithValue("shotId", shotId);
                cmd.Parameters.AddWithValue("status", dto.Status ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("assignedTo", (object)dto.AssignedTo ?? DBNull.Value);
                cmd.Parameters.AddWithValue("currentVersionId", (object)dto.CurrentVersionId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("approvedVersionId", (object)dto.ApprovedVersionId ?? DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Department updated successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error updating shot department {deptId}");
                return StatusCode(500, new { error = "Failed to update department" });
            }
        }

        // Helper methods
        private ShotDto MapShotFromReader(SqlDataReader reader)
        {
            return new ShotDto
            {
                Id = reader.GetGuid(reader.GetOrdinal("id")),
                ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                ShotCode = reader.GetString(reader.GetOrdinal("shot_code")),
                ShotName = reader.GetString(reader.GetOrdinal("shot_name")),
                SequenceName = reader.IsDBNull(reader.GetOrdinal("sequence_name")) ? null : reader.GetString(reader.GetOrdinal("sequence_name")),
                SceneNumber = reader.IsDBNull(reader.GetOrdinal("scene_number")) ? null : reader.GetString(reader.GetOrdinal("scene_number")),
                Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                DurationFrames = reader.IsDBNull(reader.GetOrdinal("duration_frames")) ? null : reader.GetInt32(reader.GetOrdinal("duration_frames")),
                FrameRate = reader.GetDecimal(reader.GetOrdinal("frame_rate")),
                Priority = reader.GetString(reader.GetOrdinal("priority")),
                Complexity = reader.GetString(reader.GetOrdinal("complexity")),
                Status = reader.GetString(reader.GetOrdinal("status")),
                DueDate = reader.IsDBNull(reader.GetOrdinal("due_date")) ? null : reader.GetDateTime(reader.GetOrdinal("due_date")),
                SequenceOrder = reader.GetInt32(reader.GetOrdinal("sequence_order")),
                Notes = reader.IsDBNull(reader.GetOrdinal("notes")) ? null : reader.GetString(reader.GetOrdinal("notes")),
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

        private async Task<List<ShotDepartmentDto>> GetShotDepartments(SqlConnection conn, Guid shotId)
        {
            var departments = new List<ShotDepartmentDto>();

            var query = @"
                SELECT 
                    sd.*,
                    u.id as user_id, u.email, u.full_name, u.avatar_url
                FROM shot_departments sd
                LEFT JOIN users u ON u.id = sd.assigned_to
                WHERE sd.shot_id = @shotId
                ORDER BY sd.department";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("shotId", shotId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var depsJson = reader["dependencies"]?.ToString();
                var dependencies = !string.IsNullOrEmpty(depsJson)
                    ? JsonConvert.DeserializeObject<List<string>>(depsJson)
                    : new List<string>();

                departments.Add(new ShotDepartmentDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    ShotId = reader.GetGuid(reader.GetOrdinal("shot_id")),
                    Department = reader.GetString(reader.GetOrdinal("department")),
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    AssignedTo = reader.IsDBNull(reader.GetOrdinal("assigned_to")) ? null : reader.GetGuid(reader.GetOrdinal("assigned_to")),
                    CurrentVersionId = reader.IsDBNull(reader.GetOrdinal("current_version_id")) ? null : reader.GetGuid(reader.GetOrdinal("current_version_id")),
                    ApprovedVersionId = reader.IsDBNull(reader.GetOrdinal("approved_version_id")) ? null : reader.GetGuid(reader.GetOrdinal("approved_version_id")),
                    Dependencies = dependencies,
                    StartedAt = reader.IsDBNull(reader.GetOrdinal("started_at")) ? null : reader.GetDateTime(reader.GetOrdinal("started_at")),
                    CompletedAt = reader.IsDBNull(reader.GetOrdinal("completed_at")) ? null : reader.GetDateTime(reader.GetOrdinal("completed_at")),
                    AssignedUser = !reader.IsDBNull(reader.GetOrdinal("user_id")) ? new UserDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("user_id")),
                        Email = reader.GetString(reader.GetOrdinal("email")),
                        FullName = reader.GetString(reader.GetOrdinal("full_name")),
                        AvatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url"))
                    } : null
                });
            }

            return departments;
        }

        private async Task<List<ShotTagDto>> GetShotTags(SqlConnection conn, Guid shotId)
        {
            var tags = new List<ShotTagDto>();

            var query = "SELECT * FROM shot_tags WHERE shot_id = @shotId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("shotId", shotId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                tags.Add(new ShotTagDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    Tag = reader.GetString(reader.GetOrdinal("tag")),
                    Color = reader.IsDBNull(reader.GetOrdinal("color")) ? null : reader.GetString(reader.GetOrdinal("color"))
                });
            }

            return tags;
        }

        private async Task CreateShotDepartment(SqlConnection conn, Guid shotId, CreateShotDepartmentDto dto)
        {
            var insertQuery = @"
                INSERT INTO shot_departments (
                    id, shot_id, department, status, assigned_to
                ) VALUES (
                    @id, @shotId, @department, 'not_started', @assignedTo
                )";

            await using var cmd = new SqlCommand(insertQuery, conn);
            cmd.Parameters.AddWithValue("id", Guid.NewGuid());
            cmd.Parameters.AddWithValue("shotId", shotId);
            cmd.Parameters.AddWithValue("department", dto.Department);
            cmd.Parameters.AddWithValue("assignedTo", (object)dto.AssignedTo ?? DBNull.Value);

            await cmd.ExecuteNonQueryAsync();
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }

        // BL-005 fix: validate shot status transitions
        private bool IsValidShotTransition(string currentStatus, string newStatus)
        {
            var validTransitions = new Dictionary<string, List<string>>
            {
                { "not_started", new List<string> { "in_progress", "on_hold", "completed" } },
                { "in_progress", new List<string> { "on_hold", "completed" } },
                { "on_hold", new List<string> { "in_progress", "completed" } },
                { "completed", new List<string> { "not_started", "in_progress", "on_hold" } }
            };

            if (validTransitions.TryGetValue(currentStatus, out var allowedTransitions))
            {
                return allowedTransitions.Contains(newStatus);
            }

            return false;
        }

        private List<string> GetAllowedShotTransitions(string currentStatus)
        {
            var validTransitions = new Dictionary<string, List<string>>
            {
                { "not_started", new List<string> { "in_progress", "on_hold", "completed" } },
                { "in_progress", new List<string> { "on_hold", "completed" } },
                { "on_hold", new List<string> { "in_progress", "completed" } },
                { "completed", new List<string> { "not_started", "in_progress", "on_hold" } }
            };

            if (validTransitions.TryGetValue(currentStatus, out var allowedTransitions))
            {
                return allowedTransitions;
            }

            return new List<string>();
        }

        // PERF-001 fix: Batch-load departments and tags for ALL shots in 2 queries (not 2N)
        private async Task<Dictionary<Guid, List<ShotDepartmentDto>>> GetBatchShotDepartments(SqlConnection conn, List<Guid> shotIds)
        {
            var departmentsByShot = new Dictionary<Guid, List<ShotDepartmentDto>>();
            if (shotIds.Count == 0) return departmentsByShot;

            // Build parameterized IN clause: @sid0, @sid1, ...
            var paramNames = new List<string>();
            for (int i = 0; i < shotIds.Count; i++) paramNames.Add($"@sid{i}");

            var query = $@"
                SELECT 
                    sd.id, sd.shot_id, sd.department, sd.status, sd.assigned_to,
                    sd.current_version_id, sd.approved_version_id, sd.dependencies,
                    sd.started_at, sd.completed_at,
                    u.id as user_id, u.email, u.full_name, u.avatar_url
                FROM shot_departments sd
                LEFT JOIN users u ON u.id = sd.assigned_to
                WHERE sd.shot_id IN ({string.Join(",", paramNames)})
                ORDER BY sd.department";

            await using var cmd = new SqlCommand(query, conn);
            for (int i = 0; i < shotIds.Count; i++)
                cmd.Parameters.AddWithValue($"sid{i}", shotIds[i]);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var shotId = reader.GetGuid(reader.GetOrdinal("shot_id"));
                var depsJson = reader["dependencies"]?.ToString();
                var dependencies = !string.IsNullOrEmpty(depsJson)
                    ? JsonConvert.DeserializeObject<List<string>>(depsJson)
                    : new List<string>();

                var dept = new ShotDepartmentDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    ShotId = shotId,
                    Department = reader.GetString(reader.GetOrdinal("department")),
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    AssignedTo = reader.IsDBNull(reader.GetOrdinal("assigned_to")) ? null : reader.GetGuid(reader.GetOrdinal("assigned_to")),
                    CurrentVersionId = reader.IsDBNull(reader.GetOrdinal("current_version_id")) ? null : reader.GetGuid(reader.GetOrdinal("current_version_id")),
                    ApprovedVersionId = reader.IsDBNull(reader.GetOrdinal("approved_version_id")) ? null : reader.GetGuid(reader.GetOrdinal("approved_version_id")),
                    Dependencies = dependencies,
                    StartedAt = reader.IsDBNull(reader.GetOrdinal("started_at")) ? null : reader.GetDateTime(reader.GetOrdinal("started_at")),
                    CompletedAt = reader.IsDBNull(reader.GetOrdinal("completed_at")) ? null : reader.GetDateTime(reader.GetOrdinal("completed_at")),
                    AssignedUser = !reader.IsDBNull(reader.GetOrdinal("user_id")) ? new UserDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("user_id")),
                        Email = reader.GetString(reader.GetOrdinal("email")),
                        FullName = reader.GetString(reader.GetOrdinal("full_name")),
                        AvatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url"))
                    } : null
                };

                if (!departmentsByShot.ContainsKey(shotId))
                    departmentsByShot[shotId] = new List<ShotDepartmentDto>();
                departmentsByShot[shotId].Add(dept);
            }

            return departmentsByShot;
        }

        private async Task<Dictionary<Guid, List<ShotTagDto>>> GetBatchShotTags(SqlConnection conn, List<Guid> shotIds)
        {
            var tagsByShot = new Dictionary<Guid, List<ShotTagDto>>();
            if (shotIds.Count == 0) return tagsByShot;

            var paramNames = new List<string>();
            for (int i = 0; i < shotIds.Count; i++) paramNames.Add($"@sid{i}");

            var query = $"SELECT id, shot_id, tag, color FROM shot_tags WHERE shot_id IN ({string.Join(",", paramNames)})";
            await using var cmd = new SqlCommand(query, conn);
            for (int i = 0; i < shotIds.Count; i++)
                cmd.Parameters.AddWithValue($"sid{i}", shotIds[i]);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var shotId = reader.GetGuid(reader.GetOrdinal("shot_id"));
                var tag = new ShotTagDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    Tag = reader.GetString(reader.GetOrdinal("tag")),
                    Color = reader.IsDBNull(reader.GetOrdinal("color")) ? null : reader.GetString(reader.GetOrdinal("color"))
                };

                if (!tagsByShot.ContainsKey(shotId))
                    tagsByShot[shotId] = new List<ShotTagDto>();
                tagsByShot[shotId].Add(tag);
            }

            return tagsByShot;
        }
    }
}