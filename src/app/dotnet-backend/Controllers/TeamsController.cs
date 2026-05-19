using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/teams")]
    public class TeamsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<TeamsController> _logger;

        public TeamsController(IConfiguration configuration, ILogger<TeamsController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/projects/{projectId}/teams
        [HttpGet]
        public async Task<ActionResult<List<TeamDto>>> GetTeams(Guid projectId)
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
                    SELECT * FROM teams 
                    WHERE project_id = @projectId 
                    ORDER BY name";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var teams = new List<TeamDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    teams.Add(new TeamDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                        Name = reader.GetString(reader.GetOrdinal("name")),
                        Department = reader.IsDBNull(reader.GetOrdinal("department")) ? null : reader.GetString(reader.GetOrdinal("department")),
                        Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
                    });
                }
                await reader.CloseAsync();

                // Load members for each team
                foreach (var team in teams)
                {
                    team.Members = await GetTeamMembers(conn, team.Id);
                }

                return Ok(teams);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching teams for project {projectId}");
                return StatusCode(500, new { error = "Failed to fetch teams" });
            }
        }

        // GET: api/projects/{projectId}/teams/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<TeamDto>> GetTeam(Guid projectId, Guid id)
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

                var query = "SELECT * FROM teams WHERE id = @id AND project_id = @projectId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Team not found" });
                }

                var team = new TeamDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                    Name = reader.GetString(reader.GetOrdinal("name")),
                    Department = reader.IsDBNull(reader.GetOrdinal("department")) ? null : reader.GetString(reader.GetOrdinal("department")),
                    Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                    CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
                };
                await reader.CloseAsync();

                team.Members = await GetTeamMembers(conn, team.Id);

                return Ok(team);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching team {id}");
                return StatusCode(500, new { error = "Failed to fetch team" });
            }
        }

        // POST: api/projects/{projectId}/teams
        [HttpPost]
        public async Task<ActionResult<TeamDto>> CreateTeam(Guid projectId, [FromBody] CreateTeamDto dto)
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

                var teamId = Guid.NewGuid();

                var insertQuery = @"
                    INSERT INTO teams (id, project_id, name, department, description, created_at)
                    VALUES (@id, @projectId, @name, @department, @description, GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", teamId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("name", dto.Name);
                cmd.Parameters.AddWithValue("department", dto.Department ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return await GetTeam(projectId, teamId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating team");
                return StatusCode(500, new { error = "Failed to create team" });
            }
        }

        // PUT: api/projects/{projectId}/teams/{id}
        [HttpPut("{id}")]
        public async Task<ActionResult<TeamDto>> UpdateTeam(Guid projectId, Guid id, [FromBody] UpdateTeamDto dto)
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
                    UPDATE teams SET
                        name = COALESCE(@name, name),
                        department = COALESCE(@department, department),
                        description = COALESCE(@description, description)
                    WHERE id = @id AND project_id = @projectId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("name", dto.Name ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("department", dto.Department ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return await GetTeam(projectId, id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error updating team {id}");
                return StatusCode(500, new { error = "Failed to update team" });
            }
        }

        // DELETE: api/projects/{projectId}/teams/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteTeam(Guid projectId, Guid id)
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

                var deleteQuery = "DELETE FROM teams WHERE id = @id AND project_id = @projectId";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("projectId", projectId);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Team deleted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting team {id}");
                return StatusCode(500, new { error = "Failed to delete team" });
            }
        }

        // POST: api/projects/{projectId}/teams/{id}/members
        [HttpPost("{id}/members")]
        public async Task<ActionResult> AddMember(Guid projectId, Guid id, [FromBody] AddTeamMemberDto dto)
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

                var insertQuery = @"
                    IF NOT EXISTS (SELECT 1 FROM team_members WHERE team_id = @teamId AND user_id = @userId)
                    BEGIN
                        INSERT INTO team_members (id, team_id, user_id, role, added_at)
                        VALUES (@id, @teamId, @userId, @role, GETUTCDATE())
                    END";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", Guid.NewGuid());
                cmd.Parameters.AddWithValue("teamId", id);
                cmd.Parameters.AddWithValue("userId", dto.UserId);
                cmd.Parameters.AddWithValue("role", dto.Role ?? "member");

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Member added successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error adding team member");
                return StatusCode(500, new { error = "Failed to add team member" });
            }
        }

        // DELETE: api/projects/{projectId}/teams/{id}/members/{userId}
        [HttpDelete("{id}/members/{memberId}")]
        public async Task<ActionResult> RemoveMember(Guid projectId, Guid id, Guid memberId)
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

                var deleteQuery = "DELETE FROM team_members WHERE team_id = @teamId AND user_id = @memberId";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("teamId", id);
                cmd.Parameters.AddWithValue("memberId", memberId);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Member removed successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error removing team member");
                return StatusCode(500, new { error = "Failed to remove team member" });
            }
        }

        // Helper methods
        private async Task<List<TeamMemberDto>> GetTeamMembers(SqlConnection conn, Guid teamId)
        {
            var members = new List<TeamMemberDto>();

            var query = @"
                SELECT 
                    tm.*,
                    u.id as user_id, u.email, u.full_name, u.avatar_url, u.global_role
                FROM team_members tm
                INNER JOIN users u ON u.id = tm.user_id
                WHERE tm.team_id = @teamId";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("teamId", teamId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                members.Add(new TeamMemberDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    TeamId = reader.GetGuid(reader.GetOrdinal("team_id")),
                    UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                    Role = reader.GetString(reader.GetOrdinal("role")),
                    JoinedAt = reader.GetDateTime(reader.GetOrdinal("added_at")),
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

            return members;
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }
    }
}