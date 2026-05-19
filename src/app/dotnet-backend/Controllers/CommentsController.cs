using PostFlow.API.DTOs;
using Newtonsoft.Json;
using System.Text.RegularExpressions;
using System.Net;
using PostFlow.API.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.AspNetCore.Mvc;
// IMPL-003 fix: Use Microsoft.Data.SqlClient consistently (was System.Data.SqlClient)
using Microsoft.Data.SqlClient;
using System.Threading.Tasks;
using System.Collections.Generic;
using System;
using System.Linq;
using System.Web;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/projects/{projectId}/files/{fileId}/comments")]
    public class CommentsController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<CommentsController> _logger;
        private readonly INotificationService _notificationService;

        public CommentsController(IConfiguration configuration, ILogger<CommentsController> logger, INotificationService notificationService)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
            _notificationService = notificationService;
        }

        // GET: api/projects/{projectId}/files/{fileId}/comments
        [HttpGet]
        public async Task<ActionResult<List<CommentDto>>> GetComments(Guid projectId, Guid fileId)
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
                        c.*,
                        u.id as user_id, u.email, u.full_name, u.avatar_url,
                        r.id as resolver_id, r.full_name as resolver_name
                    FROM file_comments c
                    LEFT JOIN users u ON u.id = c.user_id
                    LEFT JOIN users r ON r.id = c.resolved_by
                    WHERE c.file_id = @fileId AND c.parent_comment_id IS NULL
                    ORDER BY c.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("fileId", fileId);

                var comments = new List<CommentDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    comments.Add(MapCommentFromReader(reader));
                }
                await reader.CloseAsync();

                // PERF-002 fix: Batch-load all replies in ONE query, then group by parent
                if (comments.Count > 0)
                {
                    var parentIds = comments.Select(c => c.Id).ToList();
                    var repliesByParent = await GetBatchCommentReplies(conn, parentIds);
                    foreach (var comment in comments)
                    {
                        comment.Replies = repliesByParent.TryGetValue(comment.Id, out var replies) ? replies : new List<CommentDto>();
                    }
                }

                return Ok(comments);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching comments for file {fileId}");
                return StatusCode(500, new { error = "Failed to fetch comments" });
            }
        }

        // POST: api/projects/{projectId}/files/{fileId}/comments
        [HttpPost]
        public async Task<ActionResult<CommentDto>> CreateComment(
            Guid projectId, Guid fileId, [FromBody] CreateCommentDto dto)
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

                var commentId = Guid.NewGuid();
                var annotationJson = dto.AnnotationData != null 
                    ? JsonConvert.SerializeObject(dto.AnnotationData) 
                    : null;

                var insertQuery = @"
                    INSERT INTO file_comments (
                        id, file_id, user_id, parent_comment_id, timecode, frame_number,
                        comment_text, annotation_data, stem_id, is_resolved, created_at, updated_at
                    ) VALUES (
                        @id, @fileId, @userId, @parentCommentId, @timecode, @frameNumber,
                        @commentText, @annotationData, @stemId, 0, GETUTCDATE(), GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", commentId);
                cmd.Parameters.AddWithValue("fileId", fileId);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("parentCommentId", (object)dto.ParentCommentId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("timecode", dto.Timecode ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("frameNumber", (object)dto.FrameNumber ?? DBNull.Value);
                // SEC-005 fix: HTML-encode comment text for defense-in-depth (XSS prevention)
                cmd.Parameters.AddWithValue("commentText", SanitizeHtml(dto.CommentText));
                cmd.Parameters.AddWithValue("annotationData", annotationJson ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("stemId", dto.StemId ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                // Extract @mentions from comment text and send notifications
                await SendMentionNotifications(conn, userId, projectId, fileId, commentId, dto.CommentText);

                return await GetCommentById(conn, commentId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating comment");
                return StatusCode(500, new { error = "Failed to create comment" });
            }
        }

        // PUT: api/projects/{projectId}/files/{fileId}/comments/{id}
        [HttpPut("{id}")]
        public async Task<ActionResult<CommentDto>> UpdateComment(
            Guid projectId, Guid fileId, Guid id, [FromBody] UpdateCommentDto dto)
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

                // Check ownership
                if (!await IsCommentOwner(conn, id, userId))
                {
                    return Forbid();
                }

                var annotationJson = dto.AnnotationData != null 
                    ? JsonConvert.SerializeObject(dto.AnnotationData) 
                    : null;

                // ADV-011 fix: Add user_id constraint for defense-in-depth (prevents TOCTOU with ownership check)
                var updateQuery = @"
                    UPDATE file_comments SET
                        comment_text = COALESCE(@commentText, comment_text),
                        annotation_data = COALESCE(@annotationData, annotation_data),
                        updated_at = GETUTCDATE()
                    WHERE id = @id AND user_id = @userId";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("userId", userId);
                // SEC-005 fix: HTML-encode comment text for defense-in-depth (XSS prevention)
                cmd.Parameters.AddWithValue("commentText", dto.CommentText != null ? SanitizeHtml(dto.CommentText) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("annotationData", annotationJson ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                return await GetCommentById(conn, id);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error updating comment {id}");
                return StatusCode(500, new { error = "Failed to update comment" });
            }
        }

        // DELETE: api/projects/{projectId}/files/{fileId}/comments/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteComment(Guid projectId, Guid fileId, Guid id)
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

                // Check ownership
                if (!await IsCommentOwner(conn, id, userId))
                {
                    return Forbid();
                }

                // ADV-011 fix: Add user_id constraint for defense-in-depth (prevents TOCTOU with ownership check)
                var deleteQuery = "DELETE FROM file_comments WHERE id = @id AND user_id = @userId";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("userId", userId);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Comment deleted successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error deleting comment {id}");
                return StatusCode(500, new { error = "Failed to delete comment" });
            }
        }

        // POST: api/projects/{projectId}/files/{fileId}/comments/{id}/resolve
        [HttpPost("{id}/resolve")]
        public async Task<ActionResult> ResolveComment(Guid projectId, Guid fileId, Guid id)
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
                    UPDATE file_comments SET
                        is_resolved = 1,
                        resolved_by = @resolvedBy,
                        resolved_at = GETUTCDATE(),
                        updated_at = GETUTCDATE()
                    WHERE id = @id";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("resolvedBy", userId);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Comment resolved successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error resolving comment {id}");
                return StatusCode(500, new { error = "Failed to resolve comment" });
            }
        }

        // POST: api/projects/{projectId}/files/{fileId}/comments/{id}/unresolve
        [HttpPost("{id}/unresolve")]
        public async Task<ActionResult> UnresolveComment(Guid projectId, Guid fileId, Guid id)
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
                    UPDATE file_comments SET
                        is_resolved = 0,
                        resolved_by = NULL,
                        resolved_at = NULL,
                        updated_at = GETUTCDATE()
                    WHERE id = @id";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);

                await cmd.ExecuteNonQueryAsync();

                return Ok(new { message = "Comment unresolved successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error unresolving comment {id}");
                return StatusCode(500, new { error = "Failed to unresolve comment" });
            }
        }

        // Helper methods
        private CommentDto MapCommentFromReader(SqlDataReader reader)
        {
            var annotationJson = reader["annotation_data"]?.ToString();
            var annotationData = !string.IsNullOrEmpty(annotationJson)
                ? JsonConvert.DeserializeObject<object>(annotationJson)
                : null;

            return new CommentDto
            {
                Id = reader.GetGuid(reader.GetOrdinal("id")),
                FileId = reader.GetGuid(reader.GetOrdinal("file_id")),
                UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                ParentCommentId = reader.IsDBNull(reader.GetOrdinal("parent_comment_id")) 
                    ? null 
                    : reader.GetGuid(reader.GetOrdinal("parent_comment_id")),
                Timecode = reader.IsDBNull(reader.GetOrdinal("timecode")) 
                    ? null 
                    : reader.GetString(reader.GetOrdinal("timecode")),
                FrameNumber = reader.IsDBNull(reader.GetOrdinal("frame_number")) 
                    ? null 
                    : reader.GetInt32(reader.GetOrdinal("frame_number")),
                CommentText = reader.GetString(reader.GetOrdinal("comment_text")),
                AnnotationData = annotationData,
                StemId = reader.IsDBNull(reader.GetOrdinal("stem_id")) 
                    ? null 
                    : reader.GetString(reader.GetOrdinal("stem_id")),
                IsResolved = reader.GetBoolean(reader.GetOrdinal("is_resolved")),
                ResolvedBy = reader.IsDBNull(reader.GetOrdinal("resolved_by")) 
                    ? null 
                    : reader.GetGuid(reader.GetOrdinal("resolved_by")),
                ResolvedAt = reader.IsDBNull(reader.GetOrdinal("resolved_at")) 
                    ? null 
                    : reader.GetDateTime(reader.GetOrdinal("resolved_at")),
                CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                User = new UserDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("user_id")),
                    Email = reader.GetString(reader.GetOrdinal("email")),
                    FullName = reader.GetString(reader.GetOrdinal("full_name")),
                    AvatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) 
                        ? null 
                        : reader.GetString(reader.GetOrdinal("avatar_url"))
                }
            };
        }

        private async Task<Dictionary<Guid, List<CommentDto>>> GetBatchCommentReplies(SqlConnection conn, List<Guid> parentIds)
        {
            var repliesByParent = new Dictionary<Guid, List<CommentDto>>();
            if (parentIds.Count == 0) return repliesByParent;

            // Build parameterized IN clause
            var paramNames = new List<string>();
            for (int i = 0; i < parentIds.Count; i++) paramNames.Add($"@pid{i}");

            var query = $@"
                SELECT 
                    c.*,
                    u.id as user_id, u.email, u.full_name, u.avatar_url,
                    r.id as resolver_id, r.full_name as resolver_name
                FROM file_comments c
                LEFT JOIN users u ON u.id = c.user_id
                LEFT JOIN users r ON r.id = c.resolved_by
                WHERE c.parent_comment_id IN ({string.Join(",", paramNames)})
                ORDER BY c.created_at ASC";

            await using var cmd = new SqlCommand(query, conn);
            for (int i = 0; i < parentIds.Count; i++)
                cmd.Parameters.AddWithValue($"pid{i}", parentIds[i]);

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var reply = MapCommentFromReader(reader);
                var parentId = reply.ParentCommentId!.Value;
                if (!repliesByParent.ContainsKey(parentId))
                    repliesByParent[parentId] = new List<CommentDto>();
                repliesByParent[parentId].Add(reply);
            }

            return repliesByParent;
        }

        private async Task<CommentDto> GetCommentById(SqlConnection conn, Guid commentId)
        {
            var query = @"
                SELECT 
                    c.*,
                    u.id as user_id, u.email, u.full_name, u.avatar_url,
                    r.id as resolver_id, r.full_name as resolver_name
                FROM file_comments c
                LEFT JOIN users u ON u.id = c.user_id
                LEFT JOIN users r ON r.id = c.resolved_by
                WHERE c.id = @id";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("id", commentId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync()) return null;

            var comment = MapCommentFromReader(reader);
            await reader.CloseAsync();

            comment.Replies = await GetCommentReplies(conn, commentId);

            return comment;
        }

        private async Task<bool> IsCommentOwner(SqlConnection conn, Guid commentId, Guid userId)
        {
            var query = "SELECT COUNT(*) FROM file_comments WHERE id = @id AND user_id = @userId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("id", commentId);
            cmd.Parameters.AddWithValue("userId", userId);

            var count = (long)await cmd.ExecuteScalarAsync();
            return count > 0;
        }

        private async Task<bool> CheckProjectAccess(SqlConnection conn, Guid projectId, Guid userId)
        {
            return await PostFlow.API.Helpers.TenantGuard.CheckTenantProjectAccessAsync(conn, projectId, userId, HttpContext);
        }

        /// <summary>
        /// SEC-005 fix: Strip HTML tags from comment text for defense-in-depth.
        /// React already escapes output, but this prevents stored XSS if content
        /// is ever rendered in a non-React context (emails, exports, client portal).
        /// Preserves @mentions and plain text while removing script/HTML injection.
        /// </summary>
        private static string SanitizeHtml(string input)
        {
            if (string.IsNullOrEmpty(input)) return input;
            // HTML-encode dangerous characters, then allow @mentions to pass through
            var sanitized = WebUtility.HtmlEncode(input);
            return sanitized;
        }

        private async Task SendMentionNotifications(SqlConnection conn, Guid authorId, Guid projectId, Guid fileId, Guid commentId, string commentText)
        {
            try
            {
                // Extract @mentions (matches @username or @full.name patterns)
                var mentionRegex = new Regex(@"@([\w.\-]+)");
                var matches = mentionRegex.Matches(commentText);
                if (matches.Count == 0) return;

                // Get the author's display name
                var authorNameQuery = "SELECT full_name FROM users WHERE id = @userId";
                await using var authorCmd = new SqlCommand(authorNameQuery, conn);
                authorCmd.Parameters.AddWithValue("userId", authorId);
                var authorName = (string)(await authorCmd.ExecuteScalarAsync() ?? "Someone");

                // Resolve mentioned usernames to user IDs (match on email prefix or full_name)
                foreach (Match match in matches)
                {
                    var mentionHandle = match.Groups[1].Value;

                    var resolveQuery = @"
                        SELECT TOP 1 id FROM users
                        WHERE (email LIKE @pattern OR REPLACE(full_name, ' ', '.') = @handle)
                          AND id != @authorId";
                    await using var resolveCmd = new SqlCommand(resolveQuery, conn);
                    resolveCmd.Parameters.AddWithValue("pattern", mentionHandle + "%");
                    resolveCmd.Parameters.AddWithValue("handle", mentionHandle);
                    resolveCmd.Parameters.AddWithValue("authorId", authorId);

                    var mentionedUserId = await resolveCmd.ExecuteScalarAsync();
                    if (mentionedUserId is Guid targetUserId)
                    {
                        var snippet = commentText.Length > 100 ? commentText.Substring(0, 100) + "..." : commentText;
                        await _notificationService.CreateNotificationAsync(
                            targetUserId,
                            "mention",
                            $"{authorName} mentioned you in a comment",
                            snippet,
                            new Dictionary<string, object>
                            {
                                { "projectId", projectId },
                                { "fileId", fileId },
                                { "commentId", commentId }
                            }
                        );
                    }
                }
            }
            catch (Exception ex)
            {
                // Don't fail the comment creation if notifications fail
                _logger.LogError(ex, "Error sending mention notifications for comment {CommentId}", commentId);
            }
        }
    }
}