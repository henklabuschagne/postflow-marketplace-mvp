using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/dependencies")]
    public class DependenciesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<DependenciesController> _logger;

        public DependenciesController(IConfiguration configuration, ILogger<DependenciesController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/dependencies
        [HttpGet]
        public async Task<ActionResult<List<object>>> GetDependencies(Guid projectId)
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
                    SELECT TOP 500 * FROM shot_dependencies 
                    WHERE project_id = @projectId
                    ORDER BY created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var dependencies = new List<object>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    dependencies.Add(new
                    {
                        id = reader.GetGuid(reader.GetOrdinal("id")),
                        shotId = reader.GetGuid(reader.GetOrdinal("shot_id")),
                        dependsOnShotId = reader.GetGuid(reader.GetOrdinal("depends_on_shot_id")),
                        dependencyType = reader.GetString(reader.GetOrdinal("dependency_type")),
                        createdAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
                    });
                }

                return Ok(dependencies);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching dependencies for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch dependencies" });
            }
        }

        // POST: api/projects/{projectId}/dependencies
        [HttpPost]
        public async Task<ActionResult> CreateDependency(Guid projectId, [FromBody] CreateDependencyDto dto)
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

                var dependencyId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO shot_dependencies (
                        id, project_id, shot_id, depends_on_shot_id, dependency_type, created_at
                    ) VALUES (
                        @id, @projectId, @shotId, @dependsOnId, @type, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", dependencyId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("shotId", dto.ShotId);
                cmd.Parameters.AddWithValue("dependsOnId", dto.DependsOnShotId);
                cmd.Parameters.AddWithValue("type", dto.DependencyType ?? "blocking");

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { dependencyId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating dependency");
                return StatusCode(500, new { error = "Failed to create dependency" });
            }
        }

        // DELETE: api/projects/{projectId}/dependencies/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteDependency(Guid projectId, Guid id)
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

                var deleteQuery = "DELETE FROM shot_dependencies WHERE id = @id AND project_id = @projectId";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Dependency deleted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting dependency {id}");
                return StatusCode(500, new { error = "Failed to delete dependency" });
            }
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }

    public class CreateDependencyDto
    {
        public Guid ShotId { get; set; }
        public Guid DependsOnShotId { get; set; }
        public string DependencyType { get; set; }
    }
}