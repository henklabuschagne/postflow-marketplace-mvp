using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    public class NotificationService : INotificationService
    {
        private readonly string _connectionString;
        private readonly ILogger<NotificationService> _logger;

        public NotificationService(IConfiguration configuration, ILogger<NotificationService> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
        }

        public async Task<List<NotificationDto>> GetUserNotificationsAsync(Guid userId, int limit = 50)
        {
            var notifications = new List<NotificationDto>();

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT TOP (@limit)
                        n.id, n.user_id, n.type, n.title, n.message,
                        n.is_read, n.read_at, n.created_at,
                        n.project_id, n.entity_type, n.entity_id, n.action_url
                    FROM notifications n
                    WHERE n.user_id = @userId
                    ORDER BY n.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("limit", limit);

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    notifications.Add(new NotificationDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                        Type = reader.GetString(reader.GetOrdinal("type")),
                        Title = reader.GetString(reader.GetOrdinal("title")),
                        Message = reader.GetString(reader.GetOrdinal("message")),
                        IsRead = reader.GetBoolean(reader.GetOrdinal("is_read")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        // DB-009 fix: map action_url → Link
                        ReadAt = reader.IsDBNull(reader.GetOrdinal("read_at")) ? null : reader.GetDateTime(reader.GetOrdinal("read_at")),
                        ProjectId = reader.IsDBNull(reader.GetOrdinal("project_id")) ? null : reader.GetGuid(reader.GetOrdinal("project_id")),
                        EntityType = reader.IsDBNull(reader.GetOrdinal("entity_type")) ? string.Empty : reader.GetString(reader.GetOrdinal("entity_type")),
                        EntityId = reader.IsDBNull(reader.GetOrdinal("entity_id")) ? null : reader.GetGuid(reader.GetOrdinal("entity_id")),
                        Link = reader.IsDBNull(reader.GetOrdinal("action_url")) ? null : reader.GetString(reader.GetOrdinal("action_url"))
                    });
                }
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("notifications table not found — returning empty list");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching notifications for user {UserId}", userId);
            }

            return notifications;
        }

        public async Task<NotificationDto> CreateNotificationAsync(
            Guid userId, string type, string title, string message,
            Dictionary<string, object>? metadata = null)
        {
            var notification = new NotificationDto
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Type = type,
                Title = title,
                Message = message,
                IsRead = false,
                CreatedAt = DateTime.UtcNow
            };

            // DB-009 fix: extract link from metadata if provided
            string? link = null;
            if (metadata != null)
            {
                if (metadata.TryGetValue("link", out var linkVal))
                    link = linkVal?.ToString();
                if (metadata.TryGetValue("entityType", out var etVal))
                    notification.EntityType = etVal?.ToString() ?? string.Empty;
                if (metadata.TryGetValue("entityId", out var eiVal) && Guid.TryParse(eiVal?.ToString(), out var eid))
                    notification.EntityId = eid;
                if (metadata.TryGetValue("projectId", out var piVal) && Guid.TryParse(piVal?.ToString(), out var pid))
                    notification.ProjectId = pid;
            }
            notification.Link = link;

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DB-009 fix: persist action_url, project_id, entity_type, entity_id
                var query = @"
                    INSERT INTO notifications (id, user_id, type, title, message, is_read, action_url,
                        project_id, entity_type, entity_id, created_at)
                    VALUES (@id, @userId, @type, @title, @message, 0, @actionUrl,
                        @projectId, @entityType, @entityId, GETUTCDATE())";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", notification.Id);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("type", type);
                cmd.Parameters.AddWithValue("title", title);
                cmd.Parameters.AddWithValue("message", message);
                cmd.Parameters.AddWithValue("actionUrl", (object?)link ?? DBNull.Value);
                cmd.Parameters.AddWithValue("projectId", (object?)notification.ProjectId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("entityType", (object?)notification.EntityType ?? DBNull.Value);
                cmd.Parameters.AddWithValue("entityId", (object?)notification.EntityId ?? DBNull.Value);

                await cmd.ExecuteNonQueryAsync();
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("notifications table not found — notification created in-memory only");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating notification for user {UserId}", userId);
            }

            return notification;
        }

        public async Task MarkAsReadAsync(Guid notificationId, Guid userId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    UPDATE notifications
                    SET is_read = 1, read_at = GETUTCDATE()
                    WHERE id = @id AND user_id = @userId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", notificationId);
                cmd.Parameters.AddWithValue("userId", userId);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("notifications table not found");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error marking notification {Id} as read", notificationId);
            }
        }

        public async Task MarkAllAsReadAsync(Guid userId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    UPDATE notifications
                    SET is_read = 1, read_at = GETUTCDATE()
                    WHERE user_id = @userId AND is_read = 0";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("notifications table not found");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error marking all notifications as read for user {UserId}", userId);
            }
        }

        public async Task MarkMultipleAsReadAsync(List<Guid> notificationIds, Guid userId)
        {
            if (notificationIds == null || notificationIds.Count == 0) return;

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Build parameterized IN clause
                var parameters = new List<string>();
                var cmd = new SqlCommand();
                cmd.Connection = conn;

                for (int i = 0; i < notificationIds.Count; i++)
                {
                    var paramName = $"@id{i}";
                    parameters.Add(paramName);
                    cmd.Parameters.AddWithValue(paramName, notificationIds[i]);
                }

                cmd.CommandText = $@"
                    UPDATE notifications
                    SET is_read = 1, read_at = GETUTCDATE()
                    WHERE user_id = @userId AND id IN ({string.Join(",", parameters)})";
                cmd.Parameters.AddWithValue("userId", userId);

                await cmd.ExecuteNonQueryAsync();
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("notifications table not found");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error marking multiple notifications as read");
            }
        }

        public async Task<int> GetUnreadCountAsync(Guid userId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = "SELECT COUNT(*) FROM notifications WHERE user_id = @userId AND is_read = 0";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                return (int)await cmd.ExecuteScalarAsync();
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                return 0;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting unread count for user {UserId}", userId);
                return 0;
            }
        }

        public async Task DeleteNotificationAsync(Guid notificationId, Guid userId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = "DELETE FROM notifications WHERE id = @id AND user_id = @userId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", notificationId);
                cmd.Parameters.AddWithValue("userId", userId);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("notifications table not found");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting notification {Id}", notificationId);
            }
        }

        public async Task<NotificationPreferencesDto> GetPreferencesAsync(Guid userId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = "SELECT * FROM notification_preferences WHERE user_id = @userId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    return new NotificationPreferencesDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        UserId = reader.GetGuid(reader.GetOrdinal("user_id")),
                        EmailNotifications = reader.GetBoolean(reader.GetOrdinal("email_notifications")),
                        PushNotifications = reader.GetBoolean(reader.GetOrdinal("push_notifications")),
                        CommentNotifications = reader.GetBoolean(reader.GetOrdinal("comment_notifications")),
                        MentionNotifications = reader.GetBoolean(reader.GetOrdinal("mention_notifications")),
                        ReviewNotifications = reader.GetBoolean(reader.GetOrdinal("review_notifications")),
                        QcNotifications = reader.GetBoolean(reader.GetOrdinal("qc_notifications")),
                        ApprovalNotifications = reader.GetBoolean(reader.GetOrdinal("approval_notifications")),
                        SystemNotifications = reader.GetBoolean(reader.GetOrdinal("system_notifications")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at"))
                    };
                }
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("notification_preferences table not found");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting notification preferences for user {UserId}", userId);
            }

            // Return defaults if no preferences found
            return new NotificationPreferencesDto
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                EmailNotifications = true,
                PushNotifications = true,
                CommentNotifications = true,
                MentionNotifications = true,
                ReviewNotifications = true,
                QcNotifications = true,
                ApprovalNotifications = true,
                SystemNotifications = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
        }

        public async Task<NotificationPreferencesDto> UpdatePreferencesAsync(Guid userId, UpdateNotificationPreferencesDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Upsert preferences
                var query = @"
                    MERGE notification_preferences AS target
                    USING (SELECT @userId AS user_id) AS source
                    ON target.user_id = source.user_id
                    WHEN MATCHED THEN
                        UPDATE SET
                            email_notifications = ISNULL(@email, target.email_notifications),
                            push_notifications = ISNULL(@push, target.push_notifications),
                            comment_notifications = ISNULL(@comment, target.comment_notifications),
                            mention_notifications = ISNULL(@mention, target.mention_notifications),
                            review_notifications = ISNULL(@review, target.review_notifications),
                            qc_notifications = ISNULL(@qc, target.qc_notifications),
                            approval_notifications = ISNULL(@approval, target.approval_notifications),
                            system_notifications = ISNULL(@system, target.system_notifications),
                            updated_at = GETUTCDATE()
                    WHEN NOT MATCHED THEN
                        INSERT (id, user_id, email_notifications, push_notifications,
                                comment_notifications, mention_notifications, review_notifications,
                                qc_notifications, approval_notifications, system_notifications,
                                created_at, updated_at)
                        VALUES (NEWID(), @userId, ISNULL(@email, 1), ISNULL(@push, 1),
                                ISNULL(@comment, 1), ISNULL(@mention, 1), ISNULL(@review, 1),
                                ISNULL(@qc, 1), ISNULL(@approval, 1), ISNULL(@system, 1),
                                GETUTCDATE(), GETUTCDATE());";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("email", (object?)dto.EmailNotifications ?? DBNull.Value);
                cmd.Parameters.AddWithValue("push", (object?)dto.PushNotifications ?? DBNull.Value);
                cmd.Parameters.AddWithValue("comment", (object?)dto.CommentNotifications ?? DBNull.Value);
                cmd.Parameters.AddWithValue("mention", (object?)dto.MentionNotifications ?? DBNull.Value);
                cmd.Parameters.AddWithValue("review", (object?)dto.ReviewNotifications ?? DBNull.Value);
                cmd.Parameters.AddWithValue("qc", (object?)dto.QcNotifications ?? DBNull.Value);
                cmd.Parameters.AddWithValue("approval", (object?)dto.ApprovalNotifications ?? DBNull.Value);
                cmd.Parameters.AddWithValue("system", (object?)dto.SystemNotifications ?? DBNull.Value);

                await cmd.ExecuteNonQueryAsync();
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("notification_preferences table not found");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating notification preferences for user {UserId}", userId);
            }

            return await GetPreferencesAsync(userId);
        }
    }
}