using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using PostFlow.API.Services;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/events")]
    public class EventsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<EventsController> _logger;
        private readonly IUserContext _userContext;

        public EventsController(IConfiguration configuration, ILogger<EventsController> logger, IUserContext userContext)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
            _userContext = userContext;
        }

        // GET: api/v1/events
        [HttpGet]
        public async Task<ActionResult<List<DomainEventDto>>> GetEventLog([FromQuery] EventFilterDto? filter = null)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var whereClauses = new List<string>();
                var cmd = new SqlCommand { Connection = conn };

                if (filter?.EntityType != null)
                {
                    whereClauses.Add("entity_type = @entityType");
                    cmd.Parameters.AddWithValue("entityType", filter.EntityType);
                }
                if (filter?.EntityId != null)
                {
                    whereClauses.Add("entity_id = @entityId");
                    cmd.Parameters.AddWithValue("entityId", filter.EntityId);
                }
                if (filter?.EventType != null)
                {
                    whereClauses.Add("event_type = @eventType");
                    cmd.Parameters.AddWithValue("eventType", filter.EventType);
                }
                if (filter?.ProjectId != null)
                {
                    whereClauses.Add("project_id = @projectId");
                    cmd.Parameters.AddWithValue("projectId", filter.ProjectId);
                }
                if (filter?.ActorId != null)
                {
                    whereClauses.Add("actor_id = @actorId");
                    cmd.Parameters.AddWithValue("actorId", filter.ActorId);
                }
                if (filter?.Since != null)
                {
                    whereClauses.Add("created_at >= @since");
                    cmd.Parameters.AddWithValue("since", filter.Since.Value);
                }
                if (filter?.Until != null)
                {
                    whereClauses.Add("created_at <= @until");
                    cmd.Parameters.AddWithValue("until", filter.Until.Value);
                }

                // DEP-017: Add tenant isolation - filter events to tenant's projects
                whereClauses.Add("(@tenantId IS NULL OR project_id IN (SELECT id FROM projects WHERE company_id = @tenantId))");
                cmd.AddTenantParameter(HttpContext);

                var whereClause = whereClauses.Count > 0 ? "WHERE " + string.Join(" AND ", whereClauses) : "";
                var limit = filter?.Limit ?? 100;
                var offset = filter?.Offset ?? 0;

                cmd.CommandText = $@"SELECT * FROM domain_events {whereClause}
                    ORDER BY created_at DESC
                    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY";
                cmd.Parameters.AddWithValue("offset", offset);
                cmd.Parameters.AddWithValue("limit", limit);

                var events = new List<DomainEventDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    events.Add(MapEvent(reader));
                }
                return Ok(events);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching event log");
                return StatusCode(500, new { error = "Failed to fetch events" });
            }
        }

        // GET: api/v1/events/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<DomainEventDto>> GetEvent(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = "SELECT * FROM domain_events WHERE id = @id";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return NotFound(new { error = "Event not found" });

                return Ok(MapEvent(reader));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching event {Id}", id);
                return StatusCode(500, new { error = "Failed to fetch event" });
            }
        }

        // GET: api/v1/events/audit/{entityType}/{entityId}
        [HttpGet("audit/{entityType}/{entityId}")]
        public async Task<ActionResult<List<DomainEventDto>>> GetAuditTrail(string entityType, string entityId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = "SELECT * FROM domain_events WHERE entity_type = @entityType AND entity_id = @entityId ORDER BY created_at ASC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("entityType", entityType);
                cmd.Parameters.AddWithValue("entityId", entityId);

                var events = new List<DomainEventDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync()) events.Add(MapEvent(reader));
                return Ok(events);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching audit trail");
                return StatusCode(500, new { error = "Failed to fetch audit trail" });
            }
        }

        // GET: api/v1/events/timeline/{projectId}
        [HttpGet("timeline/{projectId}")]
        public async Task<ActionResult<List<DomainEventDto>>> GetActivityTimeline(string projectId, [FromQuery] int limit = 50)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Verify project belongs to tenant
                if (!await TenantGuard.VerifyProjectTenantAsync(conn, projectId, HttpContext))
                    return Forbid();

                var query = @"SELECT TOP (@limit) * FROM domain_events
                    WHERE project_id = @projectId ORDER BY created_at DESC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("limit", limit);

                var events = new List<DomainEventDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync()) events.Add(MapEvent(reader));
                return Ok(events);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching activity timeline");
                return StatusCode(500, new { error = "Failed to fetch timeline" });
            }
        }

        // GET: api/v1/events/stats
        [HttpGet("stats")]
        public async Task<ActionResult<EventStatsDto>> GetEventStats()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Scope stats to tenant's projects
                var tenantFilter = "WHERE (@tenantId IS NULL OR project_id IN (SELECT id FROM projects WHERE company_id = @tenantId))";

                var totalCmd = new SqlCommand($"SELECT COUNT(*) FROM domain_events {tenantFilter}", conn);
                totalCmd.AddTenantParameter(HttpContext);
                var total = (int)(await totalCmd.ExecuteScalarAsync() ?? 0);

                var last24hCmd = new SqlCommand($"SELECT COUNT(*) FROM domain_events {tenantFilter} AND created_at >= DATEADD(HOUR, -24, GETUTCDATE())", conn);
                last24hCmd.AddTenantParameter(HttpContext);
                var last24h = (int)(await last24hCmd.ExecuteScalarAsync() ?? 0);

                var last7dCmd = new SqlCommand($"SELECT COUNT(*) FROM domain_events {tenantFilter} AND created_at >= DATEADD(DAY, -7, GETUTCDATE())", conn);
                last7dCmd.AddTenantParameter(HttpContext);
                var last7d = (int)(await last7dCmd.ExecuteScalarAsync() ?? 0);

                // By type
                var byTypeCmd = new SqlCommand($"SELECT event_type, COUNT(*) as cnt FROM domain_events {tenantFilter} GROUP BY event_type", conn);
                byTypeCmd.AddTenantParameter(HttpContext);
                var byType = new Dictionary<string, int>();
                await using var typeReader = await byTypeCmd.ExecuteReaderAsync();
                while (await typeReader.ReadAsync())
                    byType[typeReader.GetString(0)] = typeReader.GetInt32(1);
                await typeReader.CloseAsync();

                // By entity
                var byEntityCmd = new SqlCommand($"SELECT entity_type, COUNT(*) as cnt FROM domain_events {tenantFilter} GROUP BY entity_type", conn);
                byEntityCmd.AddTenantParameter(HttpContext);
                var byEntity = new Dictionary<string, int>();
                await using var entityReader = await byEntityCmd.ExecuteReaderAsync();
                while (await entityReader.ReadAsync())
                    byEntity[entityReader.GetString(0)] = entityReader.GetInt32(1);

                return Ok(new EventStatsDto
                {
                    TotalEvents = total,
                    EventsLast24h = last24h,
                    EventsLast7d = last7d,
                    ByType = byType,
                    ByEntity = byEntity,
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching event stats");
                return StatusCode(500, new { error = "Failed to fetch event stats" });
            }
        }

        // POST: api/v1/events/subscribe
        [HttpPost("subscribe")]
        public async Task<ActionResult<EventSubscriptionDto>> Subscribe([FromBody] CreateEventSubscriptionDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var id = Guid.NewGuid();
                var insertQuery = @"INSERT INTO event_subscriptions (id, user_id, event_types, entity_filter, webhook_url, created_at)
                    VALUES (@id, @userId, @eventTypes, @entityFilter, @webhookUrl, GETUTCDATE())";
                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("userId", userId?.ToString() ?? "system");
                cmd.Parameters.AddWithValue("eventTypes", JsonConvert.SerializeObject(dto.EventTypes));
                cmd.Parameters.AddWithValue("entityFilter", dto.EntityFilter != null ? JsonConvert.SerializeObject(dto.EntityFilter) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("webhookUrl", dto.WebhookUrl ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { id });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating event subscription");
                return StatusCode(500, new { error = "Failed to create subscription" });
            }
        }

        // DELETE: api/v1/events/subscribe/{id}
        [HttpDelete("subscribe/{id}")]
        public async Task<ActionResult> Unsubscribe(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                await using var cmd = new SqlCommand("UPDATE event_subscriptions SET is_active = 0 WHERE id = @id", conn);
                cmd.Parameters.AddWithValue("id", id);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { unsubscribed = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error unsubscribing");
                return StatusCode(500, new { error = "Failed to unsubscribe" });
            }
        }

        // GET: api/v1/events/presence
        [HttpGet("presence")]
        public async Task<ActionResult<List<UserPresenceDto>>> GetPresence()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Filter presence to same-company users
                var query = @"SELECT up.user_id, u.full_name as user_name, u.avatar_url, up.status,
                    up.current_file_id as current_page, up.last_heartbeat as last_seen
                    FROM user_presence up
                    INNER JOIN users u ON u.id = up.user_id
                    WHERE up.last_heartbeat >= DATEADD(MINUTE, -5, GETUTCDATE())
                    AND (@tenantId IS NULL OR u.company_id = @tenantId)
                    ORDER BY up.last_heartbeat DESC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.AddTenantParameter(HttpContext);

                var presences = new List<UserPresenceDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    presences.Add(new UserPresenceDto
                    {
                        UserId = reader.GetGuid(reader.GetOrdinal("user_id")).ToString(),
                        UserName = reader.GetString(reader.GetOrdinal("user_name")),
                        AvatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url")),
                        Status = reader.GetString(reader.GetOrdinal("status")),
                        LastSeen = reader.GetDateTime(reader.GetOrdinal("last_seen")),
                    });
                }
                return Ok(presences);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching presence");
                return StatusCode(500, new { error = "Failed to fetch presence" });
            }
        }

        // PUT: api/v1/events/presence
        [HttpPut("presence")]
        public async Task<ActionResult> UpdatePresence([FromBody] UserPresenceDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var upsertQuery = @"
                    MERGE INTO user_presence AS target
                    USING (SELECT @userId AS user_id) AS source
                    ON target.user_id = source.user_id
                    WHEN MATCHED THEN UPDATE SET
                        status = @status,
                        current_file_id = @currentPage,
                        last_heartbeat = GETUTCDATE()
                    WHEN NOT MATCHED THEN INSERT (id, user_id, status, current_file_id, last_heartbeat)
                        VALUES (NEWID(), @userId, @status, @currentPage, GETUTCDATE());";

                await using var cmd = new SqlCommand(upsertQuery, conn);
                cmd.Parameters.AddWithValue("userId", Guid.Parse(dto.UserId));
                cmd.Parameters.AddWithValue("status", dto.Status);
                cmd.Parameters.AddWithValue("currentPage", dto.CurrentPage ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { updated = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating presence");
                return StatusCode(500, new { error = "Failed to update presence" });
            }
        }

        private DomainEventDto MapEvent(SqlDataReader r) => new()
        {
            Id = r.GetGuid(r.GetOrdinal("id")),
            EventType = r.GetString(r.GetOrdinal("event_type")),
            EntityType = r.GetString(r.GetOrdinal("entity_type")),
            EntityId = r.GetString(r.GetOrdinal("entity_id")),
            ActorId = r.IsDBNull(r.GetOrdinal("actor_id")) ? null : r.GetString(r.GetOrdinal("actor_id")),
            ActorName = r.IsDBNull(r.GetOrdinal("actor_name")) ? null : r.GetString(r.GetOrdinal("actor_name")),
            ProjectId = r.IsDBNull(r.GetOrdinal("project_id")) ? null : r.GetString(r.GetOrdinal("project_id")),
            DeliverableId = r.IsDBNull(r.GetOrdinal("deliverable_id")) ? null : r.GetString(r.GetOrdinal("deliverable_id")),
            Payload = r.IsDBNull(r.GetOrdinal("payload")) ? null : JsonConvert.DeserializeObject<Dictionary<string, object>>(r.GetString(r.GetOrdinal("payload"))),
            Metadata = r.IsDBNull(r.GetOrdinal("metadata")) ? null : JsonConvert.DeserializeObject<Dictionary<string, object>>(r.GetString(r.GetOrdinal("metadata"))),
            CreatedAt = r.GetDateTime(r.GetOrdinal("created_at")),
        };
    }
}