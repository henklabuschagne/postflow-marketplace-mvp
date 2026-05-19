using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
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
    [Route("api/v1/messaging")]
    public class MessagingController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<MessagingController> _logger;
        private readonly IUserContext _userContext;

        public MessagingController(IConfiguration configuration, ILogger<MessagingController> logger, IUserContext userContext)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
            _userContext = userContext;
        }

        // GET: api/v1/messaging/chats
        [HttpGet("chats")]
        public async Task<ActionResult<List<ChatDto>>> GetChats()
        {
            try
            {
                var userId = _userContext.GetUserId();
                if (!userId.HasValue) return Unauthorized();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // PERF-004 fix: Use OPENJSON for JSON containment instead of LIKE '%guid%' (full table scan)
                var query = @"
                    SELECT id, name, type, project_id, deliverable_id, participants,
                           created_by, is_muted, is_pinned, last_message_at, created_at, updated_at
                    FROM chats 
                    WHERE EXISTS (
                        SELECT 1 FROM OPENJSON(participants) j WHERE j.value = @userId
                    )
                    ORDER BY last_message_at DESC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId.ToString());

                var chats = new List<ChatDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync()) chats.Add(MapChat(reader));

                return Ok(chats);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching chats");
                return StatusCode(500, new { error = "Failed to fetch chats" });
            }
        }

        // GET: api/v1/messaging/messages/{chatId}
        [HttpGet("messages/{chatId}")]
        public async Task<ActionResult<List<MessageDto>>> GetMessages(Guid chatId)
        {
            try
            {
                var userId = _userContext.GetUserId();
                if (!userId.HasValue) return Unauthorized();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // MT-001 fix: verify user is a participant of this chat AND chat belongs to tenant
                if (!await VerifyChatAccess(conn, chatId, userId.Value))
                    return Forbid();

                var query = "SELECT * FROM messages WHERE chat_id = @chatId AND is_deleted = 0 ORDER BY created_at ASC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("chatId", chatId);

                var messages = new List<MessageDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync()) messages.Add(MapMessage(reader));

                return Ok(messages);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching messages for chat {ChatId}", chatId);
                return StatusCode(500, new { error = "Failed to fetch messages" });
            }
        }

        // POST: api/v1/messaging/messages
        [HttpPost("messages")]
        public async Task<ActionResult<MessageDto>> SendMessage([FromBody] SendMessageDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                if (!userId.HasValue) return Unauthorized();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // MT-002 fix: verify user has access to the target chat
                if (!await VerifyChatAccess(conn, dto.ChatId, userId.Value))
                    return Forbid();

                var id = Guid.NewGuid();
                var mentionsJson = dto.Mentions != null ? JsonConvert.SerializeObject(dto.Mentions) : null;
                var readByJson = JsonConvert.SerializeObject(new[] { userId.Value.ToString() });

                var insertQuery = @"
                    INSERT INTO messages (id, chat_id, sender_id, sender_name, content, type, reply_to, mentions, read_by,
                                          task_action, approval_action, deadline_action, comment_link_action, created_at, updated_at)
                    VALUES (@id, @chatId, @senderId, @senderName, @content, @type, @replyTo, @mentions, @readBy,
                            @taskAction, @approvalAction, @deadlineAction, @commentLinkAction, GETUTCDATE(), GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("chatId", dto.ChatId);
                cmd.Parameters.AddWithValue("senderId", userId.Value.ToString());
                cmd.Parameters.AddWithValue("senderName", ""); // Resolved from user table
                cmd.Parameters.AddWithValue("content", dto.Content);
                cmd.Parameters.AddWithValue("type", dto.Type ?? "text");
                cmd.Parameters.AddWithValue("replyTo", dto.ReplyTo ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("mentions", mentionsJson ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("readBy", readByJson);
                cmd.Parameters.AddWithValue("taskAction", dto.TaskAction != null ? JsonConvert.SerializeObject(dto.TaskAction) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("approvalAction", dto.ApprovalAction != null ? JsonConvert.SerializeObject(dto.ApprovalAction) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("deadlineAction", dto.DeadlineAction != null ? JsonConvert.SerializeObject(dto.DeadlineAction) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("commentLinkAction", dto.CommentLinkAction != null ? JsonConvert.SerializeObject(dto.CommentLinkAction) : (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                // Update chat's last_message_at
                await using var updateCmd = new SqlCommand("UPDATE chats SET last_message_at = GETUTCDATE(), updated_at = GETUTCDATE() WHERE id = @chatId", conn);
                updateCmd.Parameters.AddWithValue("chatId", dto.ChatId);
                await updateCmd.ExecuteNonQueryAsync();

                return CreatedAtAction(nameof(GetMessages), new { chatId = dto.ChatId }, new { id });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error sending message");
                return StatusCode(500, new { error = "Failed to send message" });
            }
        }

        // POST: api/v1/messaging/chats
        [HttpPost("chats")]
        public async Task<ActionResult<ChatDto>> CreateChat([FromBody] CreateChatDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                if (!userId.HasValue) return Unauthorized();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var id = Guid.NewGuid();
                var participantsJson = dto.Participants != null ? JsonConvert.SerializeObject(dto.Participants) : "[]";

                var insertQuery = @"
                    INSERT INTO chats (id, name, type, project_id, deliverable_id, participants, created_by, created_at, updated_at)
                    VALUES (@id, @name, @type, @projectId, @deliverableId, @participants, @createdBy, GETUTCDATE(), GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("name", dto.Name);
                cmd.Parameters.AddWithValue("type", dto.Type);
                cmd.Parameters.AddWithValue("projectId", dto.ProjectId ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("deliverableId", dto.DeliverableId ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("participants", participantsJson);
                cmd.Parameters.AddWithValue("createdBy", userId.Value.ToString());
                await cmd.ExecuteNonQueryAsync();

                return CreatedAtAction(nameof(GetChats), new { id });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating chat");
                return StatusCode(500, new { error = "Failed to create chat" });
            }
        }

        // PUT: api/v1/messaging/chats/{id}
        [HttpPut("chats/{id}")]
        public async Task<ActionResult<ChatDto>> UpdateChat(Guid id, [FromBody] UpdateChatDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                if (!userId.HasValue) return Unauthorized();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // MT-002 fix: verify user has access to the chat before modifying
                if (!await VerifyChatAccess(conn, id, userId.Value))
                    return Forbid();

                var participantsJson = dto.Participants != null ? JsonConvert.SerializeObject(dto.Participants) : null;

                var updateQuery = @"
                    UPDATE chats SET
                        name = COALESCE(@name, name),
                        is_muted = COALESCE(@isMuted, is_muted),
                        is_pinned = COALESCE(@isPinned, is_pinned),
                        participants = COALESCE(@participants, participants),
                        updated_at = GETUTCDATE()
                    WHERE id = @id";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("name", dto.Name ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("isMuted", dto.IsMuted.HasValue ? dto.IsMuted.Value : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("isPinned", dto.IsPinned.HasValue ? dto.IsPinned.Value : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("participants", participantsJson ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { updated = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating chat {Id}", id);
                return StatusCode(500, new { error = "Failed to update chat" });
            }
        }

        // PUT: api/v1/messaging/messages/{id}
        [HttpPut("messages/{id}")]
        public async Task<ActionResult> UpdateMessage(Guid id, [FromBody] UpdateMessageDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                if (!userId.HasValue) return Unauthorized();

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // MT-002 fix: verify message belongs to a chat the user can access, and sender check
                var msgCheckQuery = @"SELECT chat_id, sender_id FROM messages WHERE id = @id";
                await using var msgCheckCmd = new SqlCommand(msgCheckQuery, conn);
                msgCheckCmd.Parameters.AddWithValue("id", id);
                await using var msgReader = await msgCheckCmd.ExecuteReaderAsync();
                if (!await msgReader.ReadAsync()) return NotFound(new { error = "Message not found" });
                var chatId = msgReader.GetGuid(0);
                var senderId = msgReader.GetString(1);
                await msgReader.CloseAsync();

                if (senderId != userId.Value.ToString())
                    return Forbid(); // Only sender can edit their message

                if (!await VerifyChatAccess(conn, chatId, userId.Value))
                    return Forbid();

                var updateQuery = @"
                    UPDATE messages SET
                        content = COALESCE(@content, content),
                        is_edited = CASE WHEN @content IS NOT NULL THEN 1 ELSE is_edited END,
                        is_deleted = COALESCE(@isDeleted, is_deleted),
                        updated_at = GETUTCDATE()
                    WHERE id = @id";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("content", dto.Content ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("isDeleted", dto.IsDeleted.HasValue ? dto.IsDeleted.Value : (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { updated = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating message {Id}", id);
                return StatusCode(500, new { error = "Failed to update message" });
            }
        }

        // POST: api/v1/messaging/messages/add — adds a pre-constructed message (slash commands)
        [HttpPost("messages/add")]
        public async Task<ActionResult<MessageDto>> AddMessage([FromBody] MessageDto message)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var insertQuery = @"
                    INSERT INTO messages (id, chat_id, sender_id, sender_name, sender_avatar, content, type,
                                          reply_to, mentions, read_by, task_action, approval_action,
                                          deadline_action, comment_link_action, created_at, updated_at)
                    VALUES (@id, @chatId, @senderId, @senderName, @senderAvatar, @content, @type,
                            @replyTo, @mentions, @readBy, @taskAction, @approvalAction,
                            @deadlineAction, @commentLinkAction, @createdAt, @createdAt)";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", message.Id);
                cmd.Parameters.AddWithValue("chatId", message.ChatId);
                cmd.Parameters.AddWithValue("senderId", message.SenderId);
                cmd.Parameters.AddWithValue("senderName", message.SenderName);
                cmd.Parameters.AddWithValue("senderAvatar", message.SenderAvatar ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("content", message.Content);
                cmd.Parameters.AddWithValue("type", message.Type);
                cmd.Parameters.AddWithValue("replyTo", message.ReplyTo ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("mentions", message.Mentions != null ? JsonConvert.SerializeObject(message.Mentions) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("readBy", message.ReadBy != null ? JsonConvert.SerializeObject(message.ReadBy) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("taskAction", message.TaskAction != null ? JsonConvert.SerializeObject(message.TaskAction) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("approvalAction", message.ApprovalAction != null ? JsonConvert.SerializeObject(message.ApprovalAction) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("deadlineAction", message.DeadlineAction != null ? JsonConvert.SerializeObject(message.DeadlineAction) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("commentLinkAction", message.CommentLinkAction != null ? JsonConvert.SerializeObject(message.CommentLinkAction) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("createdAt", message.CreatedAt);
                await cmd.ExecuteNonQueryAsync();

                return Ok(message);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error adding message");
                return StatusCode(500, new { error = "Failed to add message" });
            }
        }

        private ChatDto MapChat(SqlDataReader r) => new()
        {
            Id = r.GetGuid(r.GetOrdinal("id")),
            Name = r.GetString(r.GetOrdinal("name")),
            Type = r.GetString(r.GetOrdinal("type")),
            ProjectId = r.IsDBNull(r.GetOrdinal("project_id")) ? null : r.GetString(r.GetOrdinal("project_id")),
            DeliverableId = r.IsDBNull(r.GetOrdinal("deliverable_id")) ? null : r.GetString(r.GetOrdinal("deliverable_id")),
            Participants = JsonConvert.DeserializeObject<List<string>>(r.IsDBNull(r.GetOrdinal("participants")) ? "[]" : r.GetString(r.GetOrdinal("participants"))),
            IsMuted = r.GetBoolean(r.GetOrdinal("is_muted")),
            IsPinned = r.GetBoolean(r.GetOrdinal("is_pinned")),
            LastMessageAt = r.IsDBNull(r.GetOrdinal("last_message_at")) ? null : r.GetDateTime(r.GetOrdinal("last_message_at")),
            CreatedAt = r.GetDateTime(r.GetOrdinal("created_at")),
            UpdatedAt = r.GetDateTime(r.GetOrdinal("updated_at")),
        };

        private MessageDto MapMessage(SqlDataReader r) => new()
        {
            Id = r.GetGuid(r.GetOrdinal("id")),
            ChatId = r.GetGuid(r.GetOrdinal("chat_id")),
            SenderId = r.GetString(r.GetOrdinal("sender_id")),
            SenderName = r.GetString(r.GetOrdinal("sender_name")),
            SenderAvatar = r.IsDBNull(r.GetOrdinal("sender_avatar")) ? null : r.GetString(r.GetOrdinal("sender_avatar")),
            Content = r.GetString(r.GetOrdinal("content")),
            Type = r.GetString(r.GetOrdinal("type")),
            ReplyTo = r.IsDBNull(r.GetOrdinal("reply_to")) ? null : r.GetString(r.GetOrdinal("reply_to")),
            Mentions = JsonConvert.DeserializeObject<List<string>>(r.IsDBNull(r.GetOrdinal("mentions")) ? "[]" : r.GetString(r.GetOrdinal("mentions"))),
            ReadBy = JsonConvert.DeserializeObject<List<string>>(r.IsDBNull(r.GetOrdinal("read_by")) ? "[]" : r.GetString(r.GetOrdinal("read_by"))),
            IsEdited = r.GetBoolean(r.GetOrdinal("is_edited")),
            IsDeleted = r.GetBoolean(r.GetOrdinal("is_deleted")),
            CreatedAt = r.GetDateTime(r.GetOrdinal("created_at")),
            UpdatedAt = r.GetDateTime(r.GetOrdinal("updated_at")),
        };

        private async Task<bool> VerifyChatAccess(SqlConnection conn, Guid chatId, Guid userId)
        {
            // MT-001 fix: verify user is participant AND chat's project belongs to user's tenant
            // Chats may have a project_id linking to projects with company_id for tenant isolation.
            // Also check user is in the participants JSON array.
            var query = @"
                SELECT COUNT(*)
                FROM chats c
                LEFT JOIN projects p ON p.id = CAST(c.project_id AS UNIQUEIDENTIFIER)
                WHERE c.id = @chatId
                  AND c.participants LIKE @userFilter
                  AND (@tenantId IS NULL OR p.company_id = @tenantId OR c.project_id IS NULL)";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("chatId", chatId);
            cmd.Parameters.AddWithValue("userFilter", $"%{userId}%");
            cmd.AddTenantParameter(HttpContext);

            return Convert.ToInt32(await cmd.ExecuteScalarAsync()) > 0;
        }
    }
}