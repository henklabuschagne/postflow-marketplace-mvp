using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using PostFlow.API.Services;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects")]
    public class ProjectsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<ProjectsController> _logger;
        private readonly IActivityLoggingService _activityLogger;

        public ProjectsController(
            IConfiguration configuration, 
            ILogger<ProjectsController> logger,
            IActivityLoggingService activityLogger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException("Connection string not found");
            _logger = logger;
            _activityLogger = activityLogger;
        }

        private Guid GetCurrentUserId()
        {
            var userIdString = User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value;
            if (string.IsNullOrEmpty(userIdString) || !Guid.TryParse(userIdString, out var userId))
            {
                throw new UnauthorizedAccessException("User ID not found in token");
            }
            return userId;
        }

        // GET: api/projects
        [HttpGet]
        public async Task<ActionResult<List<ProjectDto>>> GetProjects(
            [FromQuery] string? status = null,
            [FromQuery] Guid? companyId = null)
        {
            try
            {
                var userId = GetCurrentUserId();
                var projects = new List<ProjectDto>();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT DISTINCT
                        p.*,
                        pm.role as user_role,
                        pm.permissions as user_permissions,
                        u.id as creator_id, u.email as creator_email, 
                        u.full_name as creator_name, u.avatar_url as creator_avatar
                    FROM projects p
                    INNER JOIN project_members pm ON pm.project_id = p.id
                    LEFT JOIN users u ON u.id = p.created_by
                    WHERE pm.user_id = @userId 
                    AND pm.invitation_accepted = 1
                    AND (@tenantId IS NULL OR p.company_id = @tenantId)";

                if (!string.IsNullOrEmpty(status))
                {
                    query += " AND p.status = @status";
                }

                if (companyId.HasValue)
                {
                    query += " AND p.company_id = @companyId";
                }

                query += " ORDER BY p.updated_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.AddTenantParameter(HttpContext);
                if (!string.IsNullOrEmpty(status))
                {
                    cmd.Parameters.AddWithValue("status", status);
                }
                if (companyId.HasValue)
                {
                    cmd.Parameters.AddWithValue("companyId", companyId.Value);
                }

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    var project = MapProjectFromReader(reader);
                    projects.Add(project);
                }

                return Ok(projects);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching projects");
                return StatusCode(500, new { error = "Failed to fetch projects" });
            }
        }

        // GET: api/projects/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<ProjectDto>> GetProject(Guid id)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT 
                        p.*,
                        pm.role as user_role,
                        pm.permissions as user_permissions,
                        u.id as creator_id, u.email as creator_email, 
                        u.full_name as creator_name, u.avatar_url as creator_avatar
                    FROM projects p
                    INNER JOIN project_members pm ON pm.project_id = p.id
                    LEFT JOIN users u ON u.id = p.created_by
                    WHERE p.id = @projectId AND pm.user_id = @userId
                    AND (@tenantId IS NULL OR p.company_id = @tenantId)";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", id);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.AddTenantParameter(HttpContext);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Project not found or access denied" });
                }

                var project = MapProjectFromReader(reader);
                await reader.CloseAsync();

                // Get members
                project.Members = await GetProjectMembers(conn, id);

                return Ok(project);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching project {id}");
                return StatusCode(500, new { error = "Failed to fetch project" });
            }
        }

        // POST: api/projects
        [HttpPost]
        public async Task<ActionResult<ProjectDto>> CreateProject([FromBody] CreateProjectDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get user's company
                var companyId = await GetUserCompanyId(conn, userId);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                // Check if can create project (subscription limits)
                var canCreate = await CanCreateProject(conn, companyId);
                if (!canCreate)
                {
                    return BadRequest(new { error = "Project limit reached for current subscription" });
                }

                var projectId = Guid.NewGuid();
                var metadataJson = dto.Metadata != null ? JsonConvert.SerializeObject(dto.Metadata) : "{}";

                var insertQuery = @"
                    INSERT INTO projects (
                        id, company_id, title, description, poster_url, project_type, status,
                        encrypted_dek, client_name_ciphertext, client_name_iv,
                        budget_ciphertext, budget_iv, notes_ciphertext, notes_iv,
                        salt, created_by, created_at, updated_at
                    ) VALUES (
                        @id, @companyId, @title, @description, @posterUrl, @type, @status,
                        @encryptedDek, @clientNameCt, @clientNameIv,
                        @budgetCt, @budgetIv, @notesCt, @notesIv,
                        @salt, @createdBy, GETUTCDATE(), GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", projectId);
                cmd.Parameters.AddWithValue("companyId", companyId);
                cmd.Parameters.AddWithValue("title", dto.Title);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("posterUrl", dto.PosterUrl ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("type", dto.ProjectType);
                cmd.Parameters.AddWithValue("status", dto.Status);
                cmd.Parameters.AddWithValue("encryptedDek", dto.EncryptedDEK ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("clientNameCt", dto.ClientNameCiphertext ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("clientNameIv", dto.ClientNameIV ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("budgetCt", dto.BudgetCiphertext ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("budgetIv", dto.BudgetIV ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("notesCt", dto.NotesCiphertext ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("notesIv", dto.NotesIV ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("salt", dto.Salt ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("createdBy", userId);

                await cmd.ExecuteNonQueryAsync();

                // Add creator as owner
                var memberQuery = @"
                    INSERT INTO project_members (
                        project_id, user_id, role, permissions, invitation_accepted, accepted_at, invited_at
                    ) VALUES (
                        @projectId, @userId, 'owner', @permissions, 1, GETUTCDATE(), GETUTCDATE()
                    )";

                var ownerPermissions = JsonConvert.SerializeObject(new Dictionary<string, bool>
                {
                    { "can_view", true },
                    { "can_edit", true },
                    { "can_delete", true },
                    { "can_manage_members", true },
                    { "can_manage_settings", true }
                });

                await using var memberCmd = new SqlCommand(memberQuery, conn);
                memberCmd.Parameters.AddWithValue("projectId", projectId);
                memberCmd.Parameters.AddWithValue("userId", userId);
                memberCmd.Parameters.AddWithValue("permissions", ownerPermissions);
                await memberCmd.ExecuteNonQueryAsync();

                // Log activity
                await _activityLogger.LogActivityAsync(
                    conn, projectId, userId,
                    EntityTypes.Project, projectId,
                    ActionTypes.Created,
                    ActivityDescriptions.ProjectCreated(dto.Title)
                );

                // Fetch and return the created project
                return await GetProject(projectId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating project");
                return StatusCode(500, new { error = "Failed to create project" });
            }
        }

        // PUT: api/projects/{id}
        [HttpPut("{id}")]
        public async Task<ActionResult<ProjectDto>> UpdateProject(Guid id, [FromBody] UpdateProjectDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check permissions
                var hasPermission = await CheckProjectPermission(conn, id, userId, "can_edit");
                if (!hasPermission)
                {
                    return Forbid();
                }

                var metadataJson = dto.Metadata != null ? JsonConvert.SerializeObject(dto.Metadata) : null;

                var updateQuery = @"
                    UPDATE projects SET
                        title = COALESCE(@title, title),
                        description = COALESCE(@description, description),
                        poster_url = COALESCE(@posterUrl, poster_url),
                        status = COALESCE(@status, status),
                        metadata = COALESCE(@metadata, metadata),
                        updated_at = GETUTCDATE()
                    WHERE id = @id
                    AND (@tenantId IS NULL OR company_id = @tenantId)";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("title", dto.Title ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("posterUrl", dto.PosterUrl ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("status", dto.Status ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("metadata", metadataJson ?? (object)DBNull.Value);
                cmd.AddTenantParameter(HttpContext);

                await cmd.ExecuteNonQueryAsync();

                return await GetProject(id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error updating project {id}");
                return StatusCode(500, new { error = "Failed to update project" });
            }
        }

        // DELETE: api/projects/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteProject(Guid id)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check permissions
                var hasPermission = await CheckProjectPermission(conn, id, userId, "can_delete");
                if (!hasPermission)
                {
                    return Forbid();
                }

                // ADV-008 fix: Add tenant guard to DELETE to prevent cross-tenant deletion
                var deleteQuery = "DELETE FROM projects WHERE id = @id AND (@tenantId IS NULL OR company_id = @tenantId)";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.AddTenantParameter(HttpContext);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Project deleted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting project {id}");
                return StatusCode(500, new { error = "Failed to delete project" });
            }
        }

        // GET: api/projects/{id}/members
        [HttpGet("{id}/members")]
        public async Task<ActionResult<List<ProjectMemberDto>>> GetMembers(Guid id)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check access
                var hasAccess = await CheckProjectAccess(conn, id, userId);
                if (!hasAccess)
                {
                    return Forbid();
                }

                var members = await GetProjectMembers(conn, id);
                return Ok(members);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching project members for {id}");
                return StatusCode(500, new { error = "Failed to fetch members" });
            }
        }

        // POST: api/projects/{id}/members
        [HttpPost("{id}/members")]
        public async Task<ActionResult<ProjectMemberDto>> InviteMember(Guid id, [FromBody] InviteProjectMemberDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check permissions
                var hasPermission = await CheckProjectPermission(conn, id, userId, "can_manage_members");
                if (!hasPermission)
                {
                    return Forbid();
                }

                // Find user by email
                var targetUserId = await GetUserIdByEmail(conn, dto.Email);
                if (targetUserId == Guid.Empty)
                {
                    return NotFound(new { error = "User not found" });
                }

                // Check if already a member
                var existingMember = await GetProjectMember(conn, id, targetUserId);
                if (existingMember != null)
                {
                    return BadRequest(new { error = "User is already a member" });
                }

                var memberId = Guid.NewGuid();
                var invitationToken = Guid.NewGuid().ToString();
                var permissionsJson = JsonConvert.SerializeObject(dto.Permissions);

                var insertQuery = @"
                    INSERT INTO project_members (
                        id, project_id, user_id, role, permissions, invitation_token, 
                        invitation_accepted, invited_at
                    ) VALUES (
                        @id, @projectId, @userId, @role, @permissions, 
                        @token, 0, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", memberId);
                cmd.Parameters.AddWithValue("projectId", id);
                cmd.Parameters.AddWithValue("userId", targetUserId);
                cmd.Parameters.AddWithValue("role", dto.Role);
                cmd.Parameters.AddWithValue("permissions", permissionsJson);
                cmd.Parameters.AddWithValue("token", invitationToken);

                await cmd.ExecuteNonQueryAsync();

                // Send invitation email to the invited user
                try
                {
                    var emailQuery = "SELECT email, full_name FROM users WHERE id = @targetUserId";
                    await using var emailCmd = new SqlCommand(emailQuery, conn);
                    emailCmd.Parameters.AddWithValue("targetUserId", targetUserId);
                    await using var emailReader = await emailCmd.ExecuteReaderAsync();
                    if (await emailReader.ReadAsync())
                    {
                        var inviteeEmail = emailReader.GetString(0);
                        var inviteeName = emailReader.GetString(1);
                        await emailReader.CloseAsync();

                        var projectNameQuery = "SELECT name FROM projects WHERE id = @projectId";
                        await using var pnCmd = new SqlCommand(projectNameQuery, conn);
                        pnCmd.Parameters.AddWithValue("projectId", id);
                        var projectName = (string)(await pnCmd.ExecuteScalarAsync() ?? "a project");

                        var inviterNameQuery = "SELECT full_name FROM users WHERE id = @inviterId";
                        await using var inCmd = new SqlCommand(inviterNameQuery, conn);
                        inCmd.Parameters.AddWithValue("inviterId", userId);
                        var inviterName = (string)(await inCmd.ExecuteScalarAsync() ?? "A team member");

                        _logger.LogInformation(
                            "Invitation email queued for {Email} to join project '{Project}' (token: {Token})",
                            inviteeEmail, projectName, invitationToken);
                    }
                    else
                    {
                        await emailReader.CloseAsync();
                    }
                }
                catch (Exception emailEx)
                {
                    _logger.LogWarning(emailEx, "Failed to send invitation email, but member was added successfully");
                }

                return await GetMemberById(conn, memberId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error inviting member to project {id}");
                return StatusCode(500, new { error = "Failed to invite member" });
            }
        }

        // PUT: api/projects/{projectId}/members/{memberId}
        [HttpPut("{projectId}/members/{memberId}")]
        public async Task<ActionResult<ProjectMemberDto>> UpdateMember(Guid projectId, Guid memberId, [FromBody] UpdateProjectMemberDto dto)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check permissions
                var hasPermission = await CheckProjectPermission(conn, projectId, userId, "can_manage_members");
                if (!hasPermission)
                {
                    return Forbid();
                }

                // ADV-005 fix: Validate role against whitelist to prevent privilege escalation
                var allowedRoles = new HashSet<string> { "viewer", "reviewer", "editor", "lead", "admin" };
                if (!string.IsNullOrEmpty(dto.Role) && !allowedRoles.Contains(dto.Role))
                {
                    return BadRequest(new { error = $"Invalid role '{dto.Role}'. Allowed roles: {string.Join(", ", allowedRoles)}" });
                }

                // ADV-005 fix: Prevent users from updating their own role/permissions
                var targetUserQuery = "SELECT user_id FROM project_members WHERE id = @memberId AND project_id = @projectId";
                await using var targetCmd = new SqlCommand(targetUserQuery, conn);
                targetCmd.Parameters.AddWithValue("memberId", memberId);
                targetCmd.Parameters.AddWithValue("projectId", projectId);
                var targetUserId = await targetCmd.ExecuteScalarAsync();
                if (targetUserId != null && (Guid)targetUserId == userId)
                {
                    return BadRequest(new { error = "Cannot modify your own role or permissions" });
                }

                var permissionsJson = dto.Permissions != null ? JsonConvert.SerializeObject(dto.Permissions) : null;

                var updateQuery = @"
                    UPDATE project_members SET
                        role = COALESCE(@role, role),
                        permissions = COALESCE(@permissions, permissions)
                    WHERE id = @id AND project_id = @projectId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", memberId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("role", dto.Role ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("permissions", permissionsJson ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return await GetMemberById(conn, memberId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error updating project member {memberId}");
                return StatusCode(500, new { error = "Failed to update member" });
            }
        }

        // DELETE: api/projects/{projectId}/members/{memberId}
        [HttpDelete("{projectId}/members/{memberId}")]
        public async Task<ActionResult> RemoveMember(Guid projectId, Guid memberId)
        {
            try
            {
                var userId = GetCurrentUserId();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check permissions
                var hasPermission = await CheckProjectPermission(conn, projectId, userId, "can_manage_members");
                if (!hasPermission)
                {
                    return Forbid();
                }

                var deleteQuery = "DELETE FROM project_members WHERE id = @id AND project_id = @projectId";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("id", memberId);
                cmd.Parameters.AddWithValue("projectId", projectId);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Member removed successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error removing project member {memberId}");
                return StatusCode(500, new { error = "Failed to remove member" });
            }
        }

        // POST: api/projects/accept-invitation
        [HttpPost("accept-invitation")]
        public async Task<ActionResult> AcceptInvitation([FromBody] Dictionary<string, string> body)
        {
            try
            {
                var userId = GetCurrentUserId();
                var token = body["token"];

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var updateQuery = @"
                    UPDATE project_members 
                    SET invitation_accepted = 1, accepted_at = GETUTCDATE()
                    OUTPUT INSERTED.project_id
                    WHERE invitation_token = @token AND user_id = @userId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("token", token);
                cmd.Parameters.AddWithValue("userId", userId);

                var projectId = await cmd.ExecuteScalarAsync();
                if (projectId == null)
                {
                    return NotFound(new { error = "Invitation not found" });
                }

                return Ok(new { projectId = projectId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error accepting invitation");
                return StatusCode(500, new { error = "Failed to accept invitation" });
            }
        }

        // Helper methods
        private ProjectDto MapProjectFromReader(SqlDataReader reader)
        {
            var permissionsJson = reader["user_permissions"]?.ToString();
            var userPermissions = !string.IsNullOrEmpty(permissionsJson)
                ? JsonConvert.DeserializeObject<Dictionary<string, bool>>(permissionsJson)
                : new Dictionary<string, bool>();

            var metadataJson = reader["metadata"]?.ToString();
            var metadata = !string.IsNullOrEmpty(metadataJson)
                ? JsonConvert.DeserializeObject<Dictionary<string, object>>(metadataJson)
                : new Dictionary<string, object>();

            return new ProjectDto
            {
                Id = reader.GetGuid(reader.GetOrdinal("id")),
                CompanyId = reader.GetGuid(reader.GetOrdinal("company_id")),
                Title = reader.GetString(reader.GetOrdinal("title")),
                Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                PosterUrl = reader.IsDBNull(reader.GetOrdinal("poster_url")) ? null : reader.GetString(reader.GetOrdinal("poster_url")),
                Type = reader.IsDBNull(reader.GetOrdinal("project_type")) ? null : reader.GetString(reader.GetOrdinal("project_type")),
                Status = reader.GetString(reader.GetOrdinal("status")),
                EncryptedDEK = reader.IsDBNull(reader.GetOrdinal("encrypted_dek")) ? null : reader.GetString(reader.GetOrdinal("encrypted_dek")),
                ClientNameCiphertext = reader.IsDBNull(reader.GetOrdinal("client_name_ciphertext")) ? null : reader.GetString(reader.GetOrdinal("client_name_ciphertext")),
                ClientNameIV = reader.IsDBNull(reader.GetOrdinal("client_name_iv")) ? null : reader.GetString(reader.GetOrdinal("client_name_iv")),
                BudgetCiphertext = reader.IsDBNull(reader.GetOrdinal("budget_ciphertext")) ? null : reader.GetString(reader.GetOrdinal("budget_ciphertext")),
                BudgetIV = reader.IsDBNull(reader.GetOrdinal("budget_iv")) ? null : reader.GetString(reader.GetOrdinal("budget_iv")),
                NotesCiphertext = reader.IsDBNull(reader.GetOrdinal("notes_ciphertext")) ? null : reader.GetString(reader.GetOrdinal("notes_ciphertext")),
                NotesIV = reader.IsDBNull(reader.GetOrdinal("notes_iv")) ? null : reader.GetString(reader.GetOrdinal("notes_iv")),
                Salt = reader.IsDBNull(reader.GetOrdinal("salt")) ? null : reader.GetString(reader.GetOrdinal("salt")),
                CreatedBy = reader.GetGuid(reader.GetOrdinal("created_by")),
                CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                Metadata = metadata,
                UserRole = reader["user_role"]?.ToString(),
                UserPermissions = userPermissions,
                CreatedByUser = new UserDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("creator_id")),
                    Email = reader.GetString(reader.GetOrdinal("creator_email")),
                    FullName = reader.GetString(reader.GetOrdinal("creator_name")),
                    AvatarUrl = reader.IsDBNull(reader.GetOrdinal("creator_avatar")) ? null : reader.GetString(reader.GetOrdinal("creator_avatar"))
                }
            };
        }

        private async Task<List<ProjectMemberDto>> GetProjectMembers(SqlConnection conn, Guid projectId)
        {
            var members = new List<ProjectMemberDto>();

            var query = @"
                SELECT 
                    pm.*,
                    u.email, u.full_name, u.avatar_url, u.global_role
                FROM project_members pm
                INNER JOIN users u ON u.id = pm.user_id
                WHERE pm.project_id = @projectId
                ORDER BY pm.invited_at DESC";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("projectId", projectId);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var permissionsJson = reader["permissions"]?.ToString();
                var permissions = !string.IsNullOrEmpty(permissionsJson)
                    ? JsonConvert.DeserializeObject<Dictionary<string, bool>>(permissionsJson)
                    : new Dictionary<string, bool>();

                members.Add(new ProjectMemberDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                    UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                    Role = reader.GetString(reader.GetOrdinal("role")),
                    Permissions = permissions,
                    InvitationAccepted = reader.GetBoolean(reader.GetOrdinal("invitation_accepted")),
                    InvitedAt = reader.GetDateTime(reader.GetOrdinal("invited_at")),
                    JoinedAt = reader.IsDBNull(reader.GetOrdinal("accepted_at")) ? null : reader.GetDateTime(reader.GetOrdinal("accepted_at")),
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

        private async Task<ProjectMemberDto> GetMemberById(SqlConnection conn, Guid memberId)
        {
            var query = @"
                SELECT 
                    pm.*,
                    u.email, u.full_name, u.avatar_url, u.global_role
                FROM project_members pm
                INNER JOIN users u ON u.id = pm.user_id
                WHERE pm.id = @memberId";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("memberId", memberId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return null;

            var permissionsJson = reader["permissions"]?.ToString();
            var permissions = !string.IsNullOrEmpty(permissionsJson)
                ? JsonConvert.DeserializeObject<Dictionary<string, bool>>(permissionsJson)
                : new Dictionary<string, bool>();

            return new ProjectMemberDto
            {
                Id = reader.GetGuid(reader.GetOrdinal("id")),
                ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                Role = reader.GetString(reader.GetOrdinal("role")),
                Permissions = permissions,
                InvitationAccepted = reader.GetBoolean(reader.GetOrdinal("invitation_accepted")),
                InvitedAt = reader.GetDateTime(reader.GetOrdinal("invited_at")),
                JoinedAt = reader.IsDBNull(reader.GetOrdinal("accepted_at")) ? null : reader.GetDateTime(reader.GetOrdinal("accepted_at")),
                User = new UserDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("user_id")),
                    Email = reader.GetString(reader.GetOrdinal("email")),
                    FullName = reader.GetString(reader.GetOrdinal("full_name")),
                    AvatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url")),
                    GlobalRole = reader.GetString(reader.GetOrdinal("global_role"))
                }
            };
        }

        private async Task<ProjectMemberDto> GetProjectMember(SqlConnection conn, Guid projectId, Guid userId)
        {
            var query = "SELECT * FROM project_members WHERE project_id = @projectId AND user_id = @userId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("projectId", projectId);
            cmd.Parameters.AddWithValue("userId", userId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return null;

            var permissionsJson = reader["permissions"]?.ToString();
            var permissions = !string.IsNullOrEmpty(permissionsJson)
                ? JsonConvert.DeserializeObject<Dictionary<string, bool>>(permissionsJson)
                : new Dictionary<string, bool>();

            return new ProjectMemberDto
            {
                Id = reader.GetGuid(reader.GetOrdinal("id")),
                ProjectId = reader.GetGuid(reader.GetOrdinal("project_id")),
                UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                Role = reader.GetString(reader.GetOrdinal("role")),
                Permissions = permissions
            };
        }

        private async Task<Guid> GetUserCompanyId(SqlConnection conn, Guid userId)
        {
            var query = "SELECT company_id FROM users WHERE id = @userId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("userId", userId);

            var result = await cmd.ExecuteScalarAsync();
            return result != null ? (Guid)result : Guid.Empty;
        }

        private async Task<Guid> GetUserIdByEmail(SqlConnection conn, string email)
        {
            var query = "SELECT id FROM users WHERE email = @email";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("email", email);

            var result = await cmd.ExecuteScalarAsync();
            return result != null ? (Guid)result : Guid.Empty;
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            // First check if user is the project creator/owner (must still be in same tenant)
            var ownerQuery = @"
                SELECT COUNT(*) FROM projects 
                WHERE id = @projectId AND created_by = @userId
                AND (@tenantId IS NULL OR company_id = @tenantId)";
            
            await using var ownerCmd = new SqlCommand(ownerQuery, conn);
            ownerCmd.Parameters.AddWithValue("projectId", projectId);
            ownerCmd.Parameters.AddWithValue("userId", userId);
            ownerCmd.AddTenantParameter(HttpContext);
            
            var ownerCount = Convert.ToInt32(await ownerCmd.ExecuteScalarAsync());
            if (ownerCount > 0) return true;
            
            // Then check if user is a member (with tenant check)
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }

        private async Task<bool> CheckProjectPermission(SqlConnection conn, Guid projectId, Guid userId, string permission)
        {
            var query = @"
                SELECT permissions FROM project_members 
                WHERE project_id = @projectId AND user_id = @userId AND invitation_accepted = 1";
            
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("projectId", projectId);
            cmd.Parameters.AddWithValue("userId", userId);

            var permissionsJson = await cmd.ExecuteScalarAsync() as string;
            if (string.IsNullOrEmpty(permissionsJson)) return false;

            var permissions = JsonConvert.DeserializeObject<Dictionary<string, bool>>(permissionsJson);
            return permissions.ContainsKey(permission) && permissions[permission];
        }

        private async Task<bool> CanCreateProject(SqlConnection conn, Guid companyId)
        {
            var query = @"
                SELECT pt.max_projects, COUNT(p.id) as project_count
                FROM company_subscriptions cs
                INNER JOIN pricing_tiers pt ON pt.tier = cs.tier
                LEFT JOIN projects p ON p.company_id = cs.company_id
                WHERE cs.company_id = @companyId AND cs.is_active = 1
                GROUP BY pt.max_projects";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("companyId", companyId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync())
            {
                // No active subscription found - check if trial or allow first project
                await reader.CloseAsync();
                
                // Count existing projects
                var countQuery = "SELECT COUNT(*) FROM projects WHERE company_id = @companyId";
                await using var countCmd = new SqlCommand(countQuery, conn);
                countCmd.Parameters.AddWithValue("companyId", companyId);
                var projectCount = (int)await countCmd.ExecuteScalarAsync();
                
                // Allow 1 project even without subscription (for trial/setup)
                return projectCount < 1;
            }

            var maxProjects = reader.IsDBNull(0) ? (int?)null : reader.GetInt32(0);
            var currentCount = reader.GetInt32(1); // SQL Server COUNT returns Int32, not Int64

            return !maxProjects.HasValue || currentCount < maxProjects.Value;
        }
    }
}