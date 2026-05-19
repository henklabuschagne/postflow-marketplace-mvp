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
    [Route("api/v1/projects/{projectId}/workflows")]
    public class WorkflowsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<WorkflowsController> _logger;

        public WorkflowsController(IConfiguration configuration, ILogger<WorkflowsController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/workflows/templates
        [HttpGet("templates")]
        public async Task<ActionResult<List<WorkflowTemplateDto>>> GetTemplates(Guid projectId)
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
                    SELECT * FROM workflow_templates 
                    WHERE project_id = @projectId OR project_id IS NULL
                    ORDER BY is_default DESC, name";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var templates = new List<WorkflowTemplateDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    var stagesJson = reader["stages"]?.ToString();
                    var stages = !string.IsNullOrEmpty(stagesJson)
                        ? JsonConvert.DeserializeObject<List<WorkflowStageDto>>(stagesJson)
                        : new List<WorkflowStageDto>();

                    var rulesJson = reader["automation_rules"]?.ToString();
                    var rules = !string.IsNullOrEmpty(rulesJson)
                        ? JsonConvert.DeserializeObject<object>(rulesJson)
                        : null;

                    templates.Add(new WorkflowTemplateDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        ProjectId = reader.IsDBNull(reader.GetOrdinal("project_id")) ? null : reader.GetGuid(reader.GetOrdinal("project_id")),
                        Name = reader.GetString(reader.GetOrdinal("name")),
                        Category = reader.GetString(reader.GetOrdinal("category")),
                        Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                        IsDefault = reader.GetBoolean(reader.GetOrdinal("is_default")),
                        Stages = stages,
                        AutomationRules = rules,
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
                    });
                }

                return Ok(templates);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching workflow templates for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch workflow templates" });
            }
        }

        // POST: api/projects/{projectId}/workflows/templates
        [HttpPost("templates")]
        public async Task<ActionResult> CreateTemplate(Guid projectId, [FromBody] CreateWorkflowTemplateDto dto)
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
                var stagesJson = JsonConvert.SerializeObject(dto.Stages ?? new List<WorkflowStageDto>());
                var rulesJson = dto.AutomationRules != null ? JsonConvert.SerializeObject(dto.AutomationRules) : null;

                var insertQuery = @"
                    INSERT INTO workflow_templates (
                        id, project_id, name, category, description, is_default,
                        stages, automation_rules, created_at
                    ) VALUES (
                        @id, @projectId, @name, @category, @description, @isDefault,
                        @stages, @rules, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", templateId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("name", dto.Name);
                cmd.Parameters.AddWithValue("category", dto.Category);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("isDefault", dto.IsDefault);
                cmd.Parameters.AddWithValue("stages", stagesJson);
                cmd.Parameters.AddWithValue("rules", rulesJson ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { templateId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating workflow template");
                return StatusCode(500, new { error = "Failed to create workflow template" });
            }
        }

        // GET: api/projects/{projectId}/workflows/instances
        [HttpGet("instances")]
        public async Task<ActionResult<List<WorkflowInstanceDto>>> GetInstances(Guid projectId)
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
                    SELECT * FROM workflow_instances 
                    WHERE project_id = @projectId
                    ORDER BY created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var instances = new List<WorkflowInstanceDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    instances.Add(new WorkflowInstanceDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                        TemplateId = reader.GetGuid(reader.GetOrdinal("template_id")),
                        ShotId = reader.IsDBNull(reader.GetOrdinal("shot_id")) ? null : reader.GetGuid(reader.GetOrdinal("shot_id")),
                        Status = reader.GetString(reader.GetOrdinal("status")),
                        CurrentStageIndex = reader.GetInt32(reader.GetOrdinal("current_stage_index")),
                        StartedAt = reader.IsDBNull(reader.GetOrdinal("started_at")) ? null : reader.GetDateTime(reader.GetOrdinal("started_at")),
                        CompletedAt = reader.IsDBNull(reader.GetOrdinal("completed_at")) ? null : reader.GetDateTime(reader.GetOrdinal("completed_at")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
                    });
                }

                return Ok(instances);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching workflow instances for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch workflow instances" });
            }
        }

        // POST: api/projects/{projectId}/workflows/instances
        [HttpPost("instances")]
        public async Task<ActionResult> CreateInstance(Guid projectId, [FromBody] CreateWorkflowInstanceDto dto)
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

                var instanceId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO workflow_instances (
                        id, project_id, template_id, shot_id, status,
                        current_stage_index, created_at
                    ) VALUES (
                        @id, @projectId, @templateId, @shotId, 'not_started',
                        0, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", instanceId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("templateId", dto.TemplateId);
                cmd.Parameters.AddWithValue("shotId", (object)dto.ShotId ?? DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { instanceId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating workflow instance");
                return StatusCode(500, new { error = "Failed to create workflow instance" });
            }
        }

        // PUT: api/projects/{projectId}/workflows/instances/{id}/advance
        [HttpPut("instances/{id}/advance")]
        public async Task<ActionResult> AdvanceStage(Guid projectId, Guid id)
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
                    UPDATE workflow_instances SET
                        current_stage_index = current_stage_index + 1,
                        status = 'in_progress'
                    WHERE id = @id AND project_id = @projectId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Workflow stage advanced" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error advancing workflow stage");
                return StatusCode(500, new { error = "Failed to advance workflow stage" });
            }
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }
}